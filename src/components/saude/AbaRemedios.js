import { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../../utils/haptics';
import {
  situacaoDoRemedio,
  dosesDeHoje,
  comMarca,
  dadosDoComeco,
  textoIntervalo,
  textoHorarios,
  textoDuracao,
  textoPeriodo,
  paraDataHora,
  verbos,
} from '../../utils/remedios';
import { pedirPermissaoSeNuncaPediu } from '../../services/notificacoes';
import RemedioModal from './RemedioModal';
import ComecarRemedioModal from './ComecarRemedioModal';
import DoseRemedioModal from './DoseRemedioModal';

// Aba Remédios da pessoa (1.23.0): doses de hoje, em uso e histórico. Os
// dados vêm por prop da MembroSaudeScreen (dona do useRemedios). As três
// janelas abrem daqui, uma por vez, cada uma tocando na lista — nunca uma
// por cima da outra. Regras: utils/remedios.js.
export default function AbaRemedios({ membroId, proprio = true, remedios, aoCriar, aoAtualizar, aoExcluir, aoErro }) {
  const agora = new Date();
  const v = verbos(proprio);
  const emUso = remedios.filter((r) => ['naoComecou', 'emUso'].includes(situacaoDoRemedio(r, agora)));
  const historico = remedios
    .filter((r) => !emUso.includes(r))
    .sort((a, b) => (b.parouEm || b.inicio || '').localeCompare(a.parouEm || a.inicio || ''));
  const hoje = dosesDeHoje(emUso.filter((r) => situacaoDoRemedio(r, agora) === 'emUso'), agora);

  // Cada janela guarda o seu item enquanto fecha (sem piscar vazio).
  const [form, setForm] = useState({ visivel: false, remedio: null });
  const [comecar, setComecar] = useState({ visivel: false, remedio: null });
  const [dose, setDose] = useState({ visivel: false, dose: null });

  const tentar = async (fazer) => {
    try {
      await fazer();
      vibrarSucesso();
    } catch (e) {
      console.error('Erro ao salvar remédio:', e);
      aoErro('Não foi possível salvar. Confira a internet e tente de novo.');
    }
  };

  const salvarForm = (dados, { jaTomandoDesde }) => {
    const r = form.remedio;
    setForm((f) => ({ ...f, visivel: false }));
    tentar(async () => {
      if (r) {
        await aoAtualizar(r.id, dados);
        return;
      }
      await aoCriar({
        ...dados,
        membroId,
        inicio: jaTomandoDesde ? `${jaTomandoDesde}T00:00` : null,
        parouEm: null,
        consultaId: null,
        tomadas: {},
      });
      if (jaTomandoDesde) pedirPermissaoSeNuncaPediu();
    });
  };

  const parar = (r) => {
    setForm((f) => ({ ...f, visivel: false }));
    tentar(() => aoAtualizar(r.id, { parouEm: paraDataHora(new Date()) }));
  };
  const excluir = (r) => {
    setForm((f) => ({ ...f, visivel: false }));
    tentar(() => aoExcluir(r.id));
  };

  const confirmarComeco = (quando, seguir) => {
    const r = comecar.remedio;
    setComecar((c) => ({ ...c, visivel: false }));
    const d = dadosDoComeco(r, quando, seguir);
    tentar(async () => {
      await aoAtualizar(r.id, { ...d, tomadas: { ...(r.tomadas || {}), ...d.tomadas } });
      pedirPermissaoSeNuncaPediu();
    });
  };

  const marcar = (marca) => {
    const d = dose.dose;
    setDose((x) => ({ ...x, visivel: false }));
    tentar(() => aoAtualizar(d.remedio.id, { tomadas: comMarca(d.remedio, d.chave, marca, new Date()) }));
  };

  const linhaDose = (d) => {
    const passou = d.quando <= agora;
    const icone = d.marca?.em ? 'check-circle' : d.marca?.pulou ? 'close-circle-outline' : 'clock-outline';
    const cor = d.marca?.em ? colors.success : d.marca?.pulou || !passou ? colors.textSecondary : colors.pending;
    const sub = d.marca?.em
      ? `${v.tomei} às ${d.marca.em.slice(11)}${d.marca.em.slice(0, 10) !== d.chave.slice(0, 10) ? ` de ${d.marca.em.slice(8, 10)}/${d.marca.em.slice(5, 7)}` : ''}`
      : d.marca?.pulou
        ? v.pulei
        : passou
          ? 'Não marcada'
          : d.remedio.dose || 'Mais tarde';
    return (
      <TouchableOpacity
        key={`${d.remedio.id}-${d.chave}`}
        style={globalStyles.itemCard}
        onPress={() => {
          vibrarLeve();
          setDose({ visivel: true, dose: d });
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons name={icone} size={22} color={cor} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.itemCardTitle}>
              {d.hora} · {d.remedio.nome}
            </Text>
            <Text style={globalStyles.itemCardSubtitle}>{sub}</Text>
          </View>
          {!d.marca && passou && (
            <TouchableOpacity
              style={globalStyles.smallButton}
              onPress={() => {
                vibrarLeve();
                tentar(() => aoAtualizar(d.remedio.id, { tomadas: comMarca(d.remedio, d.chave, { em: paraDataHora(new Date()) }, new Date()) }));
              }}
            >
              <Text style={globalStyles.smallButtonText}>{v.tomei}</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const cartao = (r) => {
    const naoComecou = situacaoDoRemedio(r, agora) === 'naoComecou';
    const linha1 = [r.dose, r.intervalo && textoIntervalo(r.intervalo)].filter(Boolean).join(' · ');
    return (
      <TouchableOpacity
        key={r.id}
        style={globalStyles.itemCard}
        onPress={() => {
          vibrarLeve();
          setForm({ visivel: true, remedio: r });
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons name="pill" size={22} color={colors.primary} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.itemCardTitle}>{r.nome}</Text>
            {!!linha1 && <Text style={globalStyles.itemCardSubtitle}>{linha1}</Text>}
            <Text style={r.horarios?.length ? globalStyles.itemCardSubtitle : globalStyles.notificacoesAviso}>
              {r.horarios?.length ? textoHorarios(r.horarios) : 'Sem horários: toque para definir'}
            </Text>
            <Text style={globalStyles.itemCardSubtitle}>
              {naoComecou ? `${v.naoComecou} · ${textoDuracao(r)}` : `${textoDuracao(r)} · ${textoPeriodo(r)}`}
            </Text>
          </View>
          {naoComecou ? (
            <TouchableOpacity
              style={globalStyles.smallButton}
              onPress={() => {
                vibrarLeve();
                setComecar({ visivel: true, remedio: r });
              }}
            >
              <Text style={globalStyles.smallButtonText}>{v.comecei}</Text>
            </TouchableOpacity>
          ) : (
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <TouchableOpacity
        style={[globalStyles.botaoPrimarioLargo, { marginTop: 0, marginBottom: 16 }]}
        onPress={() => {
          vibrarLeve();
          setForm({ visivel: true, remedio: null });
        }}
      >
        <MaterialCommunityIcons name="plus" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
        <Text style={globalStyles.saveButtonText}>Remédio</Text>
      </TouchableOpacity>

      {remedios.length === 0 ? (
        <View style={globalStyles.emptyContainer}>
          <MaterialCommunityIcons name="pill" size={48} color={colors.textSecondary} />
          <Text style={globalStyles.noDataText}>Nenhum remédio</Text>
          <Text style={globalStyles.emptySubtext}>
            Cadastre o remédio com a dose e de quantas em quantas horas: o app sugere os horários e avisa na hora de
            cada dose. Os receitados no "Como foi?" da consulta entram aqui sozinhos.
          </Text>
        </View>
      ) : (
        <>
          {hoje.length > 0 && (
            <>
              <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>Hoje</Text>
              {hoje.map(linhaDose)}
            </>
          )}
          {emUso.length > 0 && (
            <>
              <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>Em uso</Text>
              {emUso.map(cartao)}
            </>
          )}
          {historico.length > 0 && (
            <>
              <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>Histórico</Text>
              {historico.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  style={globalStyles.itemCard}
                  onPress={() => {
                    vibrarLeve();
                    setForm({ visivel: true, remedio: r });
                  }}
                >
                  <Text style={globalStyles.itemCardTitle}>{r.nome}</Text>
                  <Text style={globalStyles.itemCardSubtitle}>
                    {[textoPeriodo(r), r.parouEm ? 'Parou' : 'Terminou'].filter(Boolean).join(' · ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </>
          )}
        </>
      )}

      <RemedioModal
        visivel={form.visivel}
        remedio={form.remedio}
        proprio={proprio}
        aoSalvar={salvarForm}
        aoParar={parar}
        aoExcluir={excluir}
        aoFechar={() => setForm((f) => ({ ...f, visivel: false }))}
      />
      <ComecarRemedioModal
        visivel={comecar.visivel}
        remedio={comecar.remedio}
        proprio={proprio}
        aoConfirmar={confirmarComeco}
        aoFechar={() => setComecar((c) => ({ ...c, visivel: false }))}
      />
      <DoseRemedioModal
        visivel={dose.visivel}
        dose={dose.dose}
        proprio={proprio}
        aoMarcar={marcar}
        aoFechar={() => setDose((x) => ({ ...x, visivel: false }))}
      />
    </>
  );
}
