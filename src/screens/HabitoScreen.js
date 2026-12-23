import { useState, useEffect, useCallback, useLayoutEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { barraCor, fundoSuave } from '../styles/coresDoHabito';
import { useHabitos } from '../hooks/useHabitos';
import { pedirPermissaoSeNuncaPediu } from '../services/notificacoes';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import AlertaModal from '../components/AlertaModal';
import MapaDoHabito from '../components/habitos/MapaDoHabito';
import HabitoFormModal from '../components/habitos/HabitoFormModal';
import MarcarHabitoModal from '../components/habitos/MarcarHabitoModal';
import PausaModal from '../components/habitos/PausaModal';
import {
  isoDe, TIPOS, textoFrequencia, textoMeta, textoChama, chamaDoHabito, medalhas, percentualDoMes, variacoesDoMes,
  historico, textoDoRegistro, tituloDoDia, dataCurta, pausaAtualOuProxima, semPausaDeAgora, comPausa, comRegistro,
  habitoParaSalvar, dadosDeArquivar, dadosDeRetomar, habitoDoZero, proximaOrdem, textoArquivado, estaArquivado,
  diasDePausaRestantes, PAUSA_DIAS_POR_ANO, dadosDaEdicao, maiorJejum, textoHoras, estaConcluido, textoDoFim, dadosDeConcluir, resumoDoConcluido,
} from '../utils/habitos';

// Detalhe de um hábito (1.24.0): Chama atual e recorde, % do mês, medalhas dos
// marcos, pausa (de agora ou a próxima, com "Voltar agora"/"Cancelar"), o mapa
// dos últimos meses, os treinos (variações) do mês e o histórico — tocar num
// dia abre a marcação dele. O lápis do topo edita (e arquiva/exclui).
export default function HabitoScreen({ route, navigation }) {
  const { habitoId } = route.params;
  const { habitos, loading, criarHabito, atualizarHabito, excluirHabito } = useHabitos();
  const h = habitos.find((x) => x.id === habitoId) || null;

  const [hoje, setHoje] = useState(() => isoDe(new Date()));
  useFocusEffect(useCallback(() => setHoje(isoDe(new Date())), []));
  const [formVisivel, setFormVisivel] = useState(false);
  const [marcando, setMarcando] = useState({ visivel: false, dia: null });
  const [pausaVisivel, setPausaVisivel] = useState(false);
  const [erro, setErro] = useState('');
  const [confirmarConcluir, setConfirmarConcluir] = useState(false);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  const tentar = async (promessa) => {
    try {
      await promessa;
    } catch (e) {
      console.error('Erro no hábito:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    }
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      title: h?.nome || route.params.nome || 'Hábito',
      headerRight: () =>
        h ? (
          <TouchableOpacity onPress={() => setFormVisivel(true)} style={globalStyles.cabecalhoBotao} accessibilityLabel="Editar hábito">
            <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.textPrimary} />
          </TouchableOpacity>
        ) : null,
    });
  }, [navigation, h?.nome, !!h]);

  // Excluído (aqui ou em outro celular): volta para a lista.
  useEffect(() => {
    if (!loading && !h && navigation.canGoBack()) navigation.goBack();
  }, [loading, !!h]);

  if (loading || !h) {
    return (
      <View style={globalStyles.loadingContainer}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const ano = Number(hoje.slice(0, 4));
  const mes = Number(hoje.slice(5, 7));
  const { atual, melhor, unidade } = chamaDoHabito(h, hoje);
  const pct = percentualDoMes(h, ano, mes, hoje);
  const pausa = pausaAtualOuProxima(h, hoje);
  const variacoes = variacoesDoMes(h, ano, mes);
  const maxVariacao = Math.max(1, ...variacoes.map((v) => v.n));
  const concluido = estaConcluido(h);
  const arquivado = estaArquivado(h) && !concluido;
  const linhaDeCima = [TIPOS.find((t) => t.id === h.tipo)?.nome, h.meta ? `meta ${textoMeta(h)}` : h.tipo === 'jejum' ? textoMeta(h) : null, h.tipo !== 'parar' ? textoFrequencia(h) : null, h.lembrete ? `lembrete às ${h.lembrete.hora}` : null]
    .filter(Boolean)
    .join(' · ');

  const fecharForm = () => setFormVisivel(false);
  const salvarForm = async (dados) => {
    fecharForm();
    await tentar(atualizarHabito(h.id, dadosDaEdicao(h, dados, hoje)));
    if (dados.lembrete) pedirPermissaoSeNuncaPediu();
  };

  const Estatistica = ({ valor, rotulo, icone }) => (
    <View style={[globalStyles.habitoEstatistica, { flex: 1, padding: 10, gap: 2 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {icone}
        <Text style={globalStyles.habitoEstatisticaValor}>{valor}</Text>
      </View>
      <Text style={globalStyles.listItemSubtitle}>{rotulo}</Text>
    </View>
  );

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <View style={[globalStyles.habitoIcone, fundoSuave(h.cor)]}>
            <MaterialCommunityIcons name={h.icone} size={22} color={h.cor} />
          </View>
          <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>{linhaDeCima}</Text>
        </View>

        {concluido && (
          <View style={[globalStyles.card, globalStyles.habitoChegouAoFim, { padding: 14 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <MaterialCommunityIcons name="flag-checkered" size={20} color={colors.success} />
              <Text style={globalStyles.listItemTitle}>Concluído em {dataCurta(h.concluidoEm)}</Text>
            </View>
            <Text style={[globalStyles.listItemSubtitle, { marginTop: 4 }]}>
              {resumoDoConcluido(h, hoje).texto}
              {h.fim?.tipo === 'proposito' ? ` · ${textoDoFim(h, hoje)}` : ''}
            </Text>
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 10, paddingVertical: 10 }]}
              onPress={async () => {
                await tentar(criarHabito(habitoDoZero(h, hoje, proximaOrdem(habitos))));
                navigation.goBack();
              }}
            >
              <Text style={globalStyles.botaoContornoTexto}>Fazer de novo</Text>
            </TouchableOpacity>
          </View>
        )}

        {!!h.fim && !estaArquivado(h) && (
          <View style={[globalStyles.card, { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <MaterialCommunityIcons name="flag-checkered" size={22} color={colors.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.listItemTitle}>{textoDoFim(h, hoje)}</Text>
              <Text style={globalStyles.helperText}>Ao concluir, ele sai da lista e fica guardado em Concluídos.</Text>
            </View>
            <TouchableOpacity style={[globalStyles.saveButton, { paddingHorizontal: 14 }]} onPress={() => setConfirmarConcluir(true)}>
              <Text style={globalStyles.saveButtonText}>Concluir</Text>
            </TouchableOpacity>
          </View>
        )}

        {arquivado && (
          <View style={[globalStyles.card, { padding: 14 }]}>
            <Text style={globalStyles.listItemTitle}>Arquivado ({textoArquivado(h)})</Text>
            <Text style={globalStyles.helperText}>O histórico continua aqui. Para voltar a acompanhar:</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <TouchableOpacity
                style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]}
                onPress={() => tentar(atualizarHabito(h.id, { ...dadosDeRetomar(h, hoje), ordem: proximaOrdem(habitos) }))}
              >
                <Text style={globalStyles.botaoContornoTexto}>Retomar de onde parei</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]}
                onPress={async () => {
                  await tentar(criarHabito(habitoDoZero(h, hoje, proximaOrdem(habitos))));
                  navigation.goBack();
                }}
              >
                <Text style={globalStyles.botaoContornoTexto}>Começar do zero</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <Estatistica
            valor={textoChama(atual, unidade)}
            rotulo="chama"
            icone={<MaterialCommunityIcons name="fire" size={18} color={atual > 0 ? colors.habitFlame : colors.inactiveIcon} />}
          />
          <Estatistica valor={textoChama(melhor, unidade)} rotulo="recorde" />
          <Estatistica valor={pct === null ? '—' : `${pct}%`} rotulo="este mês" />
        </View>
        {h.tipo === 'jejum' && h.jejum?.modo === 'horas' && !estaArquivado(h) && (
          <TouchableOpacity style={[globalStyles.botaoContorno, { paddingVertical: 12, marginBottom: 12 }]} onPress={() => navigation.navigate('Jejum', { habitoId: h.id })}>
            <MaterialCommunityIcons name="timer-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={globalStyles.botaoContornoTexto}>Abrir o cronômetro</Text>
          </TouchableOpacity>
        )}
        {h.tipo === 'jejum' && h.jejum?.modo === 'horas' && maiorJejum(h, Date.now()) > 0 && (
          <Text style={[globalStyles.helperText, { marginTop: -4, marginBottom: 12, marginHorizontal: 4 }]}>
            Maior jejum: {textoHoras(maiorJejum(h, Date.now()))}
          </Text>
        )}

        <View style={[globalStyles.card, { padding: 14 }]}>
          <Text style={[globalStyles.listItemTitle, { marginBottom: 10 }]}>Marcos</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {medalhas(h, hoje).map((m) => (
              <View key={m.n} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
                <MaterialCommunityIcons name={m.ganhou ? 'medal' : 'medal-outline'} size={30} color={m.ganhou ? colors.habitFlame : colors.inactiveIcon} />
                <Text style={m.ganhou ? globalStyles.listItemTitle : globalStyles.listItemSubtitle}>{textoChama(m.n, m.unidade)}</Text>
              </View>
            ))}
          </View>
        </View>

        {!estaArquivado(h) && (
          <View style={[globalStyles.card, { padding: 14 }]}>
            {pausa ? (
              <>
                <Text style={globalStyles.listItemTitle}>
                  {pausa.de <= hoje ? 'Em pausa' : 'Pausa marcada'} · {pausa.motivo}
                </Text>
                <Text style={globalStyles.helperText}>
                  {dataCurta(pausa.de)} a {dataCurta(pausa.ate)}. A chama fica congelada nesses dias.
                </Text>
                <TouchableOpacity
                  style={[globalStyles.botaoContorno, { marginTop: 10, paddingVertical: 10 }]}
                  onPress={() => tentar(atualizarHabito(h.id, { pausas: semPausaDeAgora(h, hoje) }))}
                >
                  <Text style={globalStyles.botaoContornoTexto}>{pausa.de < hoje ? 'Voltar agora' : 'Cancelar a pausa'}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.listItemTitle}>Pausa</Text>
                  <Text style={globalStyles.helperText}>
                    Férias, doença, viagem… Sobram {diasDePausaRestantes(h, ano)} de {PAUSA_DIAS_POR_ANO} dias em {ano}.
                  </Text>
                </View>
                <TouchableOpacity style={[globalStyles.botaoContorno, { paddingVertical: 8, paddingHorizontal: 14 }]} onPress={() => setPausaVisivel(true)}>
                  <MaterialCommunityIcons name="pause" size={18} color={colors.primary} style={{ marginRight: 4 }} />
                  <Text style={globalStyles.botaoContornoTexto}>Pausar</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <View style={[globalStyles.card, { padding: 14 }]}>
          <Text style={[globalStyles.listItemTitle, { marginBottom: 10 }]}>Últimos meses</Text>
          <MapaDoHabito habito={h} hoje={hoje} />
          <Text style={[globalStyles.helperText, { marginTop: 8 }]}>
            {h.tipo === 'jejum' ? 'Cheio = conseguiu; vermelho = quebrou o jejum.' : h.tipo === 'intensidade' ? 'Mais forte = treino mais intenso.' : h.tipo === 'parar' ? 'Cada quadradinho é um dia sem escorregar; vermelho = escorregou.' : 'Mais forte = mais perto da meta.'}
          </Text>
        </View>

        {variacoes.length > 0 && (
          <View style={[globalStyles.card, { padding: 14 }]}>
            <Text style={[globalStyles.listItemTitle, { marginBottom: 10 }]}>{h.tipo === 'intensidade' ? 'Treinos deste mês' : 'Variações deste mês'}</Text>
            {variacoes.map((v) => (
              <View key={v.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Text style={[globalStyles.listItemSubtitle, { width: 90 }]} numberOfLines={1}>{v.nome}</Text>
                <View style={[globalStyles.progressBackground, { flex: 1 }]}>
                  <View style={[globalStyles.progressFill, barraCor(h.cor, (100 * v.n) / maxVariacao)]} />
                </View>
                <Text style={[globalStyles.listItemSubtitle, { width: 24 }]}>{v.n}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[globalStyles.card, { padding: 14, paddingBottom: 4 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>Histórico</Text>
            {!estaArquivado(h) && (
              <TouchableOpacity onPress={() => setMarcando({ visivel: true, dia: hoje })} style={{ padding: 6 }}>
                <Text style={globalStyles.textoAcaoPequena}>Marcar hoje</Text>
              </TouchableOpacity>
            )}
          </View>
          {historico(h, hoje).map(({ dia, reg, estado }) => (
            <TouchableOpacity
              key={dia}
              disabled={estaArquivado(h)}
              onPress={() => setMarcando({ visivel: true, dia })}
              style={[globalStyles.habitoLinhaHistorico, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }]}
            >
              <MaterialCommunityIcons
                name={estado === 'feito' ? 'check-circle' : estado === 'escorregou' ? 'close-circle' : estado === 'parcial' ? 'circle-slice-4' : 'circle-outline'}
                size={20}
                color={estado === 'feito' || estado === 'parcial' ? h.cor : estado === 'escorregou' ? colors.habitSlip : colors.inactiveIcon}
              />
              <View style={{ flex: 1 }}>
                <Text style={globalStyles.listItemTitle}>
                  {estado === 'escorregou' && h.tipo !== 'jejum' ? 'Escorregou' : reg.naoFez ? 'Não fez' : textoDoRegistro(h, reg) || (estado === 'feito' ? 'Feito' : '—')}
                </Text>
                {!!reg.nota && <Text style={globalStyles.listItemSubtitle}>{reg.nota}</Text>}
              </View>
              <Text style={globalStyles.listItemSubtitle}>{tituloDoDia(dia, hoje)}</Text>
            </TouchableOpacity>
          ))}
          {!historico(h, hoje).length && <Text style={[globalStyles.helperText, { marginBottom: 10 }]}>Nada marcado ainda.</Text>}
        </View>
      </ScrollView>

      <HabitoFormModal
        visivel={formVisivel}
        habito={h}
        habitos={habitos}
        aoSalvar={salvarForm}
        aoArquivar={(x) => {
          fecharForm();
          tentar(atualizarHabito(x.id, dadosDeArquivar(hoje)));
        }}
        aoExcluir={(x) => {
          fecharForm();
          // Sai da tela depois que a janela fechou (o detalhe some sem ela aberta).
          abrirDepoisDeFechar(() => tentar(excluirHabito(x.id)));
        }}
        aoFechar={fecharForm}
        onDismiss={aoTerminarDeFechar}
      />
      <MarcarHabitoModal
        visivel={marcando.visivel}
        habito={h}
        dia={marcando.dia || hoje}
        hoje={hoje}
        aoSalvar={(reg) => {
          setMarcando((m) => ({ ...m, visivel: false }));
          tentar(atualizarHabito(h.id, { registros: comRegistro(h, marcando.dia || hoje, reg) }));
        }}
        aoFechar={() => setMarcando((m) => ({ ...m, visivel: false }))}
      />
      <PausaModal
        visivel={pausaVisivel}
        habito={h}
        hoje={hoje}
        aoPausar={(de, ate, motivo) => {
          setPausaVisivel(false);
          tentar(atualizarHabito(h.id, { pausas: comPausa(h, de, ate, motivo) }));
        }}
        aoFechar={() => setPausaVisivel(false)}
      />
      <AlertaModal
        visible={confirmarConcluir}
        onClose={() => setConfirmarConcluir(false)}
        titulo={`Concluir ${h.nome}?`}
        mensagem={`${resumoDoConcluido({ ...h, ...dadosDeConcluir(h, hoje) }, hoje).texto}. Ele sai da lista, os lembretes param e fica guardado em Concluídos.`}
        icone="flag-checkered"
        corIcone={colors.success}
        botoes={[
          { texto: 'Ainda não', onPress: () => setConfirmarConcluir(false) },
          {
            texto: 'Concluí',
            onPress: () => {
              setConfirmarConcluir(false);
              tentar(atualizarHabito(h.id, dadosDeConcluir(h, hoje)));
            },
          },
        ]}
      />
      <AlertaModal visible={!!erro} onClose={() => setErro('')} titulo="Ops" mensagem={erro} icone="alert-circle-outline" corIcone={colors.error} textoBotao="Entendi" />
    </SafeAreaView>
  );
}
