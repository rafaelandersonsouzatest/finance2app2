import { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import '../config/calendarioPtBr'; // meses e dias da semana em português
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO } from '../utils/formatarData';
import {
  agendaDoMes,
  alternarFeita,
  registrarFeita,
  novaTarefa,
  aplicarAgenda,
  tarefaComNome,
  CASA_TODA,
} from '../utils/limpeza';
import { useLimpeza } from '../hooks/useLimpeza';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { useAvisoDesfazer } from '../hooks/useAvisoDesfazer';
import { useDesfazerFeito } from '../hooks/useDesfazerFeito';
import LinhaTarefa from '../components/limpeza/LinhaTarefa';
import NovaTarefaAgendaModal from '../components/limpeza/NovaTarefaAgendaModal';
import DataFeitoModal from '../components/limpeza/DataFeitoModal';
import AlertaModal from '../components/AlertaModal';
import AvisoDesfazer from '../components/AvisoDesfazer';

// Calendário da Limpeza (2026-10-27, ícone 📅 no topo da Limpeza — mesmo jeito
// da Agenda de Finanças, mas só com as tarefas da casa): o mês com os dias que
// têm tarefa prevista (fundo), atrasada (ponto vermelho) ou feita (ponto verde);
// tocar no dia mostra o previsto (dá para marcar como feito) e o que foi feito.
// "Adicionar neste dia" cria (ou agenda) uma tarefa num cômodo ou na Casa toda.
// Cálculo: agendaDoMes (utils/limpeza.js).

const LEGENDA = [
  { estilo: globalStyles.limpezaLegendaPrevista, texto: 'Tarefa prevista' },
  { estilo: globalStyles.limpezaLegendaAtrasada, texto: 'Atrasada' },
  { estilo: globalStyles.limpezaLegendaFeita, texto: 'Feita' },
];

export default function AgendaLimpezaScreen({ navigation }) {
  const { comodos, casaToda, loading, salvarTarefasDe } = useLimpeza();
  const hoje = normalizarParaISO(new Date());
  const [mes, setMes] = useState(Number(hoje.slice(5, 7)));
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [diaSelecionado, setDiaSelecionado] = useState(hoje);
  const [dataVisivel, setDataVisivel] = useState(false);
  const [alvoDaData, setAlvoDaData] = useState(null);
  const [novaVisivel, setNovaVisivel] = useState(false);
  const [erro, setErro] = useState(null);
  // O aviso de erro só abre depois que a janela terminou de fechar (iPhone).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  const todos = useMemo(() => [...comodos, casaToda], [comodos, casaToda]);
  const dias = useMemo(() => agendaDoMes(todos, ano, mes, hoje), [todos, ano, mes, hoje]);

  const marcados = useMemo(() => {
    const marcado = {};
    Object.entries(dias).forEach(([data, { feitas, previstas }]) => {
      const atrasada = previstas.some((p) => p.atrasada);
      marcado[data] = {
        customStyles: {
          container: previstas.length ? { backgroundColor: `${colors.primary}18`, borderRadius: 6 } : {},
          text: { color: colors.textPrimary },
        },
        marked: atrasada || feitas.length > 0,
        dotColor: atrasada ? colors.error : colors.balance,
      };
    });
    marcado[diaSelecionado] = {
      ...(marcado[diaSelecionado] || {}),
      customStyles: {
        container: {
          ...(marcado[diaSelecionado]?.customStyles?.container || {}),
          borderWidth: 2,
          borderColor: colors.primary,
          borderRadius: 6,
        },
        text: { color: colors.textPrimary },
      },
    };
    return marcado;
  }, [dias, diaSelecionado]);

  const doDia = dias[diaSelecionado] || { feitas: [], previstas: [] };
  // Previsto no dia que já foi feito naquele dia não se repete na lista.
  const previstas = doDia.previstas.filter((p) => !(p.tarefa.historico || []).includes(diaSelecionado));

  const trocarTarefa = (comodo, editada) => {
    const tarefas = (comodo.tarefas || []).map((t) => (t.id === editada.id ? editada : t));
    salvarTarefasDe(comodo, tarefas).catch(() => setErro('Não foi possível salvar. Confira a internet e tente de novo.'));
  };
  const { aviso, mostrarAviso, fecharAviso } = useAvisoDesfazer();
  const { avisarFeito, desmarcarUltima: desmarcarUltimaVez } = useDesfazerFeito({
    locais: todos,
    trocarTarefa,
    hoje,
    mostrarAviso,
  });

  const alternar = (comodo, tarefa) => {
    const feita = alternarFeita(tarefa, hoje);
    if (feita.ultimaVez === hoje) {
      vibrarSucesso();
      avisarFeito(comodo, tarefa, hoje);
    } else vibrarLeve();
    trocarTarefa(comodo, feita);
  };

  const escolherDia = (comodo, tarefa) => {
    vibrarLeve();
    setAlvoDaData({ comodo, tarefa });
    setDataVisivel(true);
  };

  const registrarDia = (data) => {
    setDataVisivel(false);
    vibrarSucesso();
    const { comodo, tarefa } = alvoDaData;
    if (!(tarefa.historico || []).includes(data)) avisarFeito(comodo, tarefa, data);
    trocarTarefa(comodo, registrarFeita(tarefa, data));
  };

  // Segurou o círculo e escolheu "Desmarcar a última vez".
  const desmarcarUltima = () => {
    setDataVisivel(false);
    desmarcarUltimaVez(alvoDaData.comodo, alvoDaData.tarefa);
  };

  // "Adicionar neste dia": tarefa nova no lugar escolhido ou, se o lugar já
  // tem uma com esse nome, só agenda a existente (não duplica).
  const adicionar = ({ comodo, nome, data, frequencia }) => {
    setNovaVisivel(false);
    vibrarSucesso();
    const existente = tarefaComNome(comodo.tarefas, nome);
    const agendada = aplicarAgenda(existente || novaTarefa(nome), { data, frequencia }, hoje);
    const tarefas = existente
      ? comodo.tarefas.map((t) => (t.id === existente.id ? agendada : t))
      : [...(comodo.tarefas || []), agendada];
    setDiaSelecionado(data);
    salvarTarefasDe(comodo, tarefas).catch(() =>
      abrirDepoisDeFechar(() => setErro('Não foi possível salvar. Confira a internet e tente de novo.'))
    );
  };

  const abrirOndeEsta = (comodo) => {
    vibrarLeve();
    if (comodo.id === CASA_TODA.id) navigation.goBack();
    else navigation.navigate('Comodo', { comodoId: comodo.id, nome: comodo.nome });
  };

  const tituloDia = new Date(`${diaSelecionado}T00:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Calendar
          current={`${ano}-${String(mes).padStart(2, '0')}-01`}
          onMonthChange={(m) => {
            setMes(m.month);
            setAno(m.year);
          }}
          onDayPress={(dia) => setDiaSelecionado(dia.dateString)}
          markingType="custom"
          markedDates={marcados}
          firstDay={0}
          theme={{
            backgroundColor: colors.background,
            calendarBackground: colors.background,
            dayTextColor: colors.textPrimary,
            monthTextColor: colors.textPrimary,
            textSectionTitleColor: colors.textSecondary,
            textDisabledColor: colors.textSecondary,
            arrowColor: colors.primary,
            todayTextColor: colors.primary,
          }}
        />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12 }}>
          {LEGENDA.map((item) => (
            <View key={item.texto} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={item.estilo} />
              <Text style={globalStyles.estatisticaLegenda}>{item.texto}</Text>
            </View>
          ))}
        </View>

        <View style={globalStyles.divisoriaSecao} />

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : (
          <>
            <View style={[globalStyles.rowBetween, { marginBottom: 10 }]}>
              <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{tituloDia}</Text>
              <TouchableOpacity
                onPress={() => setNovaVisivel(true)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <MaterialCommunityIcons name="plus-circle-outline" size={18} color={colors.primary} />
                <Text style={[globalStyles.textoAcaoPequena, globalStyles.textAccent]}>Adicionar neste dia</Text>
              </TouchableOpacity>
            </View>

            {previstas.length === 0 && doDia.feitas.length === 0 && (
              <View style={globalStyles.emptyContainer}>
                <Text style={globalStyles.noDataText}>Nada neste dia.</Text>
              </View>
            )}

            {previstas.length > 0 && (
              <View style={{ marginBottom: 12 }}>
                <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>Previsto</Text>
                {previstas.map(({ comodo, tarefa }) => (
                  <LinhaTarefa
                    key={`${comodo.id}-${tarefa.id}`}
                    tarefa={tarefa}
                    hoje={hoje}
                    onde={comodo.nome}
                    aoAlternar={() => alternar(comodo, tarefa)}
                    aoSegurar={() => escolherDia(comodo, tarefa)}
                    aoTocar={() => abrirOndeEsta(comodo)}
                  />
                ))}
              </View>
            )}

            {doDia.feitas.length > 0 && (
              <View>
                <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>Feito neste dia</Text>
                {doDia.feitas.map(({ comodo, tarefa }) => (
                  <TouchableOpacity
                    key={`${comodo.id}-${tarefa.id}`}
                    style={globalStyles.listItem}
                    onPress={() => abrirOndeEsta(comodo)}
                  >
                    <View style={globalStyles.listItemContent}>
                      <MaterialCommunityIcons name="check-circle" size={26} color={colors.balance} style={{ marginRight: 12 }} />
                      <View style={globalStyles.listItemInfo}>
                        <Text style={globalStyles.listItemTitle}>{tarefa.nome}</Text>
                        <Text style={globalStyles.listItemSubtitle}>{comodo.nome}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <DataFeitoModal
        visivel={dataVisivel}
        nome={alvoDaData?.tarefa?.nome}
        ultimaVez={alvoDaData?.tarefa?.ultimaVez}
        aoEscolher={registrarDia}
        aoDesmarcar={desmarcarUltima}
        aoFechar={() => setDataVisivel(false)}
      />

      <NovaTarefaAgendaModal
        visivel={novaVisivel}
        dia={diaSelecionado}
        comodos={[casaToda, ...comodos]}
        aoSalvar={adicionar}
        aoFechar={() => setNovaVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />

      <AvisoDesfazer aviso={aviso} aoFechar={fecharAviso} />
    </SafeAreaView>
  );
}
