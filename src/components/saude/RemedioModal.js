import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import AlertaModal from '../AlertaModal';
import SeletorHora from '../SeletorHora';
import SeletorData from '../SeletorData';
import EscolhaEmChips from '../EscolhaEmChips';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { INTERVALOS, textoIntervalo, horariosSugeridos, horariosAPartirDe, textoHorarios, remedioParaSalvar, totalDeDoses, primeiroPadrao, primeiroHorarioDe, deDataHora, verbos } from '../../utils/remedios';

// Cadastro/edição de um remédio (1.23.0). De quantas em quantas horas → o app
// sugere os horários; mudar o primeiro leva os outros junto. Novo: "Ainda não
// comecei" (o remédio começa no "Comecei", na aba) ou "Já estou tomando"
// (desde quando). Editar: "Parei de usar" e "Excluir" (confirmação desenhada
// dentro desta janela). `aoSalvar(dados, { jaTomandoDesde })`: 'aaaa-mm-ddThh:mm'
// — por tempo, a hora da 1ª dose (1.23.4: o fim conta as doses a partir dela);
// contínuo, meia-noite do dia.
// `primeiro` (1.23.8): o horário escolhido para começar — é ele que o campo
// mostra (antes mostrava o 1º da lista em ordem do dia: 22:30 virava 10:30).
const vazio = () => ({ nome: '', dose: '', intervalo: 12, horarios: horariosSugeridos(12), primeiro: primeiroPadrao(12), continuo: false, dias: '', mostrarNome: true });

export default function RemedioModal({ visivel, remedio = null, proprio = true, aoSalvar, aoParar, aoExcluir, aoCorrigirInicio, aoFechar, onDismiss }) {
  const [form, setForm] = useState(vazio);
  const v = verbos(proprio);
  const [jaTomando, setJaTomando] = useState(false);
  const [desde, setDesde] = useState('');
  const [horaPrimeira, setHoraPrimeira] = useState(null); // null = 1º horário do remédio
  const [confirmar, setConfirmar] = useState(null); // 'parar' | 'excluir'
  // "Corrigir 1ª dose" (1.23.8): dia e hora em que o remédio começou de verdade.
  const [corrigir, setCorrigir] = useState(false);
  const [corrDia, setCorrDia] = useState('');
  const [corrHora, setCorrHora] = useState('09:00');

  useEffect(() => {
    if (!visivel) return;
    setForm(
      remedio
        ? {
            nome: remedio.nome || '',
            dose: remedio.dose || '',
            intervalo: remedio.intervalo || null,
            horarios: remedio.horarios || [],
            primeiro: primeiroHorarioDe(remedio),
            continuo: !!remedio.continuo,
            dias: remedio.dias ? String(remedio.dias) : '',
            mostrarNome: remedio.mostrarNome !== false,
          }
        : vazio()
    );
    setJaTomando(false);
    setHoraPrimeira(null);
    setDesde(formatarDataParaExibicao(normalizarParaISO(new Date())));
    setConfirmar(null);
    setCorrigir(false);
    if (remedio?.inicio) {
      setCorrDia(formatarDataParaExibicao(remedio.inicio.slice(0, 10)));
      setCorrHora(primeiroHorarioDe(remedio) || remedio.inicio.slice(11));
    }
  }, [visivel]);

  const mudar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  // Trocar o intervalo mantém o horário de começo escolhido.
  const escolherIntervalo = (h) =>
    setForm((f) => {
      const primeiro = f.primeiro || primeiroPadrao(h);
      return { ...f, intervalo: h, primeiro, horarios: horariosAPartirDe(primeiro, h) };
    });
  const mudarPrimeiro = (hora) => hora && setForm((f) => ({ ...f, primeiro: hora, horarios: horariosAPartirDe(hora, f.intervalo) }));

  const dados = remedioParaSalvar(form);
  const pronto = !!dados.nome && (dados.continuo || !!dados.dias);
  const total = totalDeDoses(dados);
  const pedeHora = !dados.continuo && dados.horarios.length > 0;
  const horaDaPrimeira = horaPrimeira || dados.primeiroHorario || '09:00';
  const salvar = () =>
    aoSalvar(dados, {
      jaTomandoDesde: !remedio && jaTomando ? `${normalizarParaISO(desde)}T${pedeHora ? horaDaPrimeira : '00:00'}` : null,
    });

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{remedio ? 'Editar remédio' : 'Novo remédio'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {remedio ? (
                <TouchableOpacity style={globalStyles.deleteButton} onPress={() => setConfirmar('excluir')}>
                  <Text style={globalStyles.deleteButtonText}>Excluir</Text>
                </TouchableOpacity>
              ) : (
                <View />
              )}
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]}
                  disabled={!pronto}
                  onPress={salvar}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.label}>Remédio</Text>
          <TextInput
            style={globalStyles.input}
            value={form.nome}
            onChangeText={(v) => mudar('nome', v)}
            placeholder="Ex: Amoxicilina 500 mg"
            placeholderTextColor={colors.textSecondary}
          />

          <Text style={globalStyles.label}>Dose</Text>
          <TextInput
            style={globalStyles.input}
            value={form.dose}
            onChangeText={(v) => mudar('dose', v)}
            placeholder="Ex: 1 comprimido, 5 ml"
            placeholderTextColor={colors.textSecondary}
          />

          <Text style={globalStyles.label}>De quantas em quantas horas</Text>
          <EscolhaEmChips
            opcoes={INTERVALOS.map((h) => ({ id: h, rotulo: textoIntervalo(h) }))}
            marcado={(h) => form.intervalo === h}
            aoTocar={escolherIntervalo}
          />

          {!!form.intervalo && (
            <>
              {/* 1.23.1: uma vez por dia é "Horário", não "primeiro horário" */}
              <Text style={globalStyles.label}>{form.intervalo === 24 ? 'Horário' : 'Começando às'}</Text>
              <SeletorHora value={form.primeiro || form.horarios[0]} onChange={mudarPrimeiro} semHoraPermitido={false} />
              {form.horarios.length > 1 && (
                <Text style={[globalStyles.helperText, { marginTop: 6 }]}>Horários: {textoHorarios(form.horarios)}</Text>
              )}
            </>
          )}

          <Text style={globalStyles.label}>Por quanto tempo</Text>
          <EscolhaEmChips
            opcoes={[
              { id: 'tempo', rotulo: 'Por alguns dias' },
              { id: 'continuo', rotulo: 'Uso contínuo' },
            ]}
            marcado={(id) => (id === 'continuo') === form.continuo}
            aoTocar={(id) => mudar('continuo', id === 'continuo')}
          />
          {!form.continuo && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TextInput
                style={[globalStyles.input, { width: 90 }]}
                value={form.dias}
                onChangeText={(v) => mudar('dias', v.replace(/\D/g, ''))}
                keyboardType="number-pad"
                placeholder="7"
                placeholderTextColor={colors.textSecondary}
              />
              <Text style={globalStyles.listItemSubtitle}>dias</Text>
              {!!total && <Text style={globalStyles.helperText}>= {total} {total === 1 ? 'dose' : 'doses'}</Text>}
            </View>
          )}

          {!remedio && (
            <>
              <Text style={globalStyles.label}>Já começou?</Text>
              <EscolhaEmChips
                opcoes={[
                  { id: false, rotulo: v.naoComecou },
                  { id: true, rotulo: v.jaTomando },
                ]}
                marcado={(id) => id === jaTomando}
                aoTocar={setJaTomando}
              />
              {jaTomando ? (
                <>
                  <Text style={globalStyles.helperText}>Desde quando?</Text>
                  <SeletorData value={desde} onChangeText={setDesde} />
                  {pedeHora && (
                    <>
                      <Text style={globalStyles.helperText}>A 1ª dose foi às</Text>
                      <SeletorHora value={horaDaPrimeira} onChange={(h) => h && setHoraPrimeira(h)} semHoraPermitido={false} minutoAMinuto />
                      <Text style={globalStyles.helperText}>As {total} doses contam a partir dela.</Text>
                    </>
                  )}
                </>
              ) : (
                <Text style={globalStyles.helperText}>
                  Quando tomar a 1ª dose, toque em "{v.comecei}" na lista: o fim e os avisos contam a partir dela.
                </Text>
              )}
            </>
          )}

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={globalStyles.listItemTitle}>Mostrar o nome do remédio no aviso</Text>
              <Text style={globalStyles.helperText}>Desligado, o aviso diz só "hora do remédio".</Text>
            </View>
            <Switch
              value={form.mostrarNome}
              onValueChange={(v) => mudar('mostrarNome', v)}
              trackColor={{ false: colors.surface, true: colors.primary }}
              thumbColor={colors.textOnColor}
            />
          </View>

          {remedio?.inicio && !remedio.parouEm && !corrigir && aoCorrigirInicio && (
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 20, paddingVertical: 10 }]}
              onPress={() => setCorrigir(true)}
            >
              <MaterialCommunityIcons name="calendar-edit" size={18} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={globalStyles.botaoContornoTexto}>Corrigir 1ª dose</Text>
            </TouchableOpacity>
          )}
          {remedio?.inicio && corrigir && (() => {
            const iso = normalizarParaISO(corrDia);
            const quando = iso ? deDataHora(`${iso}T${corrHora}`) : null;
            const futuro = !quando || quando > new Date();
            return (
              <View style={[globalStyles.card, { marginTop: 20 }]}>
                <Text style={globalStyles.listItemTitle}>Corrigir 1ª dose</Text>
                <Text style={globalStyles.helperText}>
                  Hoje está {formatarDataParaExibicao(remedio.inicio.slice(0, 10))} às {remedio.inicio.slice(11)}. As doses passam a
                  contar da 1ª certa; marcações de antes dela saem.
                </Text>
                <Text style={globalStyles.label}>Dia da 1ª dose</Text>
                <SeletorData value={corrDia} onChangeText={setCorrDia} />
                <Text style={globalStyles.label}>Hora da 1ª dose</Text>
                <SeletorHora value={corrHora} onChange={(h) => h && setCorrHora(h)} semHoraPermitido={false} minutoAMinuto />
                {futuro && <Text style={globalStyles.notificacoesAviso}>A 1ª dose não pode ser depois de agora.</Text>}
                <View style={[globalStyles.rightButtons, { marginTop: 12 }]}>
                  <TouchableOpacity style={globalStyles.cancelButton} onPress={() => setCorrigir(false)}>
                    <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[globalStyles.saveButton, futuro && globalStyles.botaoDesabilitado]}
                    disabled={futuro}
                    onPress={() => aoCorrigirInicio(remedio, quando)}
                  >
                    <Text style={globalStyles.saveButtonText}>Corrigir</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })()}

          {remedio && !remedio.parouEm && (
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 20, paddingVertical: 10 }]}
              onPress={() => setConfirmar('parar')}
            >
              <MaterialCommunityIcons name="stop-circle-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={globalStyles.botaoContornoTexto}>{v.parei}</Text>
            </TouchableOpacity>
          )}
        </AreaFormulario>

        <AlertaModal
          visible={!!confirmar}
          onClose={() => setConfirmar(null)}
          titulo={confirmar === 'excluir' ? 'Excluir remédio?' : 'Parou de usar?'}
          mensagem={
            confirmar === 'excluir'
              ? `${remedio?.nome || 'O remédio'} sai da lista e do histórico, com as doses marcadas.`
              : `${remedio?.nome || 'O remédio'} vai para o histórico e os avisos param.`
          }
          icone={confirmar === 'excluir' ? 'trash-can-outline' : 'stop-circle-outline'}
          corIcone={confirmar === 'excluir' ? colors.error : colors.primary}
          botoes={[
            { texto: 'Cancelar', onPress: () => setConfirmar(null) },
            {
              texto: confirmar === 'excluir' ? 'Excluir' : v.parouConfirma,
              style: confirmar === 'excluir' ? 'destructive' : undefined,
              onPress: () => {
                const acao = confirmar;
                setConfirmar(null);
                if (acao === 'excluir') aoExcluir(remedio);
                else aoParar(remedio);
              },
            },
          ]}
        />
      </View>
    </JanelaModal>
  );
}
