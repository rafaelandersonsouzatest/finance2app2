import { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../../utils/haptics';
import {
  situacaoDoRemedio,
  dosesDoDia,
  inicioDaSemana,
  diasDaSemana,
  somarSemanas,
  diaNoAlcance,
  podeVoltarSemana,
  podeAvancarSemana,
  diaFuturo,
  resumoDoDia,
  letraDoDia,
  tituloDoDia,
  textoDaSemana,
  comMarca,
  dadosDoComeco,
  textoIntervalo,
  textoHorarios,
  textoDuracao,
  textoPeriodo,
  paraDataHora,
  deDataHora,
  numeroDaDose,
  horariosAntesDaMudanca,
  textoResumoDoTratamento,
  dadosDaCorrecao,
  tomadasAteAgora,
  verbos,
} from '../../utils/remedios';
import { normalizarParaISO } from '../../utils/formatarData';
import { pedirPermissaoSeNuncaPediu } from '../../services/notificacoes';
import RemedioModal from './RemedioModal';
import ComecarRemedioModal from './ComecarRemedioModal';
import DoseRemedioModal from './DoseRemedioModal';

// Aba Remédios da pessoa (1.23.0): semana (1.23.3, domingo a sábado: tocar
// num dia mostra as doses dele, para marcar depois), em uso e histórico. Os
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
  const comDoses = remedios.filter((r) => r.inicio && r.horarios?.length);

  // Semana mostrada (domingo) e dia escolhido; começa em hoje.
  const [semana, setSemana] = useState(() => inicioDaSemana(new Date()));
  const [diaIso, setDiaIso] = useState(() => normalizarParaISO(new Date()));
  const dias = diasDaSemana(semana);
  const diaEscolhido = dias.find((d) => normalizarParaISO(d) === diaIso) || agora;
  const ehHoje = normalizarParaISO(diaEscolhido) === normalizarParaISO(agora);
  const doses = dosesDoDia(comDoses, diaEscolhido);
  const futuro = diaFuturo(diaEscolhido, agora);

  // Trocar de semana mantém o dia da semana, sem passar do limite (90 dias).
  const irParaSemana = (n) => {
    vibrarLeve();
    const nova = somarSemanas(semana, n);
    const mesmoDia = diasDaSemana(nova)[diaEscolhido.getDay()];
    const alcance = diasDaSemana(nova).filter((d) => diaNoAlcance(d, new Date()));
    const dia = diaNoAlcance(mesmoDia, new Date()) ? mesmoDia : n > 0 ? alcance[alcance.length - 1] : alcance[0];
    setSemana(nova);
    setDiaIso(normalizarParaISO(dia || new Date()));
  };
  const voltarParaHoje = () => {
    vibrarLeve();
    setSemana(inicioDaSemana(new Date()));
    setDiaIso(normalizarParaISO(new Date()));
  };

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
        // Horários mudados no meio do tratamento: os de antes valem até agora.
        const horariosAntes = horariosAntesDaMudanca(r, dados.horarios, new Date());
        await aoAtualizar(r.id, horariosAntes ? { ...dados, horariosAntes } : dados);
        return;
      }
      // Já tomando: começa na 1ª dose informada (marca-a se cai num horário;
      // se não, ela conta como uma das doses — mesma regra do "Comecei").
      // As doses que já passaram entram como tomadas (tomadasAteAgora).
      const comeco = jaTomandoDesde ? dadosDoComeco(dados, deDataHora(jaTomandoDesde), false) : null;
      const novo = {
        ...dados,
        membroId,
        inicio: null,
        parouEm: null,
        consultaId: null,
        tomadas: {},
        ...(comeco && (dados.continuo || !dados.horarios.length ? { inicio: jaTomandoDesde } : comeco)),
      };
      await aoCriar({ ...novo, tomadas: tomadasAteAgora(novo, new Date()) });
      if (jaTomandoDesde) pedirPermissaoSeNuncaPediu();
    });
  };

  const parar = (r) => {
    setForm((f) => ({ ...f, visivel: false }));
    tentar(() => aoAtualizar(r.id, { parouEm: paraDataHora(new Date()) }));
  };
  // "Corrigir 1ª dose" (1.23.8): refaz o começo e a contagem.
  const corrigirInicio = (r, quando) => {
    setForm((f) => ({ ...f, visivel: false }));
    tentar(() => aoAtualizar(r.id, dadosDaCorrecao(r, quando, new Date())));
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
          : d.remedio.dose || (futuro ? 'Prevista' : 'Mais tarde');
    const numero = numeroDaDose(d.remedio, d.chave);
    return (
      <TouchableOpacity
        key={`${d.remedio.id}-${d.chave}`}
        style={globalStyles.itemCard}
        disabled={futuro}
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
            <Text style={globalStyles.itemCardSubtitle}>
              {numero ? `Dose ${numero.n} de ${numero.total}${numero.n === numero.total ? ' (última)' : ''} · ${sub}` : sub}
            </Text>
          </View>
          {!d.marca && passou && (
            <TouchableOpacity
              style={globalStyles.smallButton}
              onPress={() => {
                vibrarLeve();
                // Num dia que já passou, marca no horário previsto da dose.
                const em = ehHoje ? paraDataHora(new Date()) : d.chave;
                tentar(() => aoAtualizar(d.remedio.id, { tomadas: comMarca(d.remedio, d.chave, { em }, new Date()) }));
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
          {comDoses.length > 0 && (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <TouchableOpacity
                  disabled={!podeVoltarSemana(semana, agora)}
                  onPress={() => irParaSemana(-1)}
                  style={[{ padding: 4 }, !podeVoltarSemana(semana, agora) && globalStyles.remediosSetaInativa]}
                >
                  <MaterialCommunityIcons name="chevron-left" size={26} color={colors.textSecondary} />
                </TouchableOpacity>
                <Text style={[globalStyles.remediosSemanaTexto, { flex: 1 }]}>{textoDaSemana(semana)}</Text>
                {!ehHoje && (
                  <TouchableOpacity onPress={voltarParaHoje} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                    <Text style={globalStyles.gestacaoLink}>Hoje</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  disabled={!podeAvancarSemana(semana, agora)}
                  onPress={() => irParaSemana(1)}
                  style={[{ padding: 4 }, !podeAvancarSemana(semana, agora) && globalStyles.remediosSetaInativa]}
                >
                  <MaterialCommunityIcons name="chevron-right" size={26} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', marginBottom: 16 }}>
                {dias.map((dia) => {
                  const iso = normalizarParaISO(dia);
                  const ativo = diaNoAlcance(dia, agora);
                  const resumo = ativo ? resumoDoDia(dosesDoDia(comDoses, dia), agora) : null;
                  const escolhido = iso === normalizarParaISO(diaEscolhido);
                  return (
                    <TouchableOpacity
                      key={iso}
                      disabled={!ativo}
                      onPress={() => {
                        vibrarLeve();
                        setDiaIso(iso);
                      }}
                      style={[
                        globalStyles.remediosDia,
                        resumo === 'ok' && globalStyles.remediosDiaOk,
                        resumo === 'faltou' && globalStyles.remediosDiaFaltou,
                        escolhido && globalStyles.remediosDiaEscolhido,
                        !ativo && globalStyles.remediosDiaInativo,
                        { flex: 1, marginHorizontal: 2, paddingVertical: 6 },
                      ]}
                    >
                      <Text style={globalStyles.remediosDiaLetra}>{letraDoDia(dia)}</Text>
                      <Text style={globalStyles.remediosDiaNumero}>{dia.getDate()}</Text>
                      {/* Pontinho: tem dose ainda por vir (dá para ver quando o remédio acaba) */}
                      <View style={[globalStyles.remediosDiaPonto, resumo !== 'aVir' && globalStyles.remediosDiaPontoVazio]} />
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>{tituloDoDia(diaEscolhido, agora)}</Text>
              {doses.length > 0 ? (
                doses.map(linhaDose)
              ) : (
                <Text style={[globalStyles.itemCardSubtitle, { marginBottom: 16 }]}>Nenhuma dose neste dia.</Text>
              )}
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
                  {!!textoResumoDoTratamento(r, proprio) && (
                    <Text style={globalStyles.itemCardSubtitle}>{textoResumoDoTratamento(r, proprio)}</Text>
                  )}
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
        aoCorrigirInicio={corrigirInicio}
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
