import { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import '../config/calendarioPtBr'; // meses e dias da semana em português
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { normalizarParaISO } from '../utils/formatarData';
import { membrosAtivos } from '../utils/membros';
import { agendaSaudeDoMes } from '../utils/saude';
import { useMembros } from '../hooks/useMembros';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';
import EscolherMembroModal from '../components/saude/EscolherMembroModal';

// Calendário da saúde (1b, 2026-11-25 — 📅 no topo do módulo Saúde, como o da
// Limpeza): o mês com os dias que têm consulta/exame de quem está ativo; a
// marcação é igual para todos (decisão do usuário): fundo azul = agendado
// (hoje em diante), ponto cinza = já passou. Filtro por pessoa no topo.
// Tocar num item ou em "Adicionar neste dia" leva à tela do membro, que é a
// dona do formulário e do "vira gasto" (nada duplicado aqui).
// Cálculo: agendaSaudeDoMes (utils/saude.js). Vacinas entram aqui depois.

const LEGENDA = [
  { estilo: globalStyles.limpezaLegendaPrevista, texto: 'Agendado' },
  { estilo: globalStyles.saudeLegendaPassado, texto: 'Já passou' },
];

export default function AgendaSaudeScreen({ navigation }) {
  const { membros: todosMembros, loading: carregandoMembros } = useMembros();
  const membros = useMemo(() => membrosAtivos(todosMembros), [todosMembros]);
  const { itens, loading } = useConsultasExames();
  const hoje = normalizarParaISO(new Date());
  const [mes, setMes] = useState(Number(hoje.slice(5, 7)));
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [diaSelecionado, setDiaSelecionado] = useState(hoje);
  const [filtro, setFiltro] = useState(null); // null = todos
  const [escolherVisivel, setEscolherVisivel] = useState(false);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  const dias = useMemo(
    () => agendaSaudeDoMes(itens, membros, ano, mes, hoje, filtro),
    [itens, membros, ano, mes, hoje, filtro]
  );
  const nomeDe = (membroId) => membros.find((m) => m.id === membroId)?.nome;

  const marcados = useMemo(() => {
    const marcado = {};
    Object.entries(dias).forEach(([data, { agendado }]) => {
      marcado[data] = {
        customStyles: {
          container: agendado ? globalStyles.calendarioDiaAgendado : {},
          text: globalStyles.calendarioDiaTexto,
        },
        marked: !agendado,
        dotColor: colors.textSecondary,
      };
    });
    marcado[diaSelecionado] = {
      ...(marcado[diaSelecionado] || {}),
      customStyles: {
        container: { ...(marcado[diaSelecionado]?.customStyles?.container || {}), ...globalStyles.calendarioDiaSelecionado },
        text: globalStyles.calendarioDiaTexto,
      },
    };
    return marcado;
  }, [dias, diaSelecionado]);

  const doDia = dias[diaSelecionado]?.itens || [];

  const abrirItem = (item) => {
    vibrarLeve();
    navigation.navigate('MembroSaude', { membroId: item.membroId, abrirItemId: item.id });
  };

  // Nova consulta/exame no dia escolhido: abre o formulário na tela do membro.
  const novoPara = (membro) => navigation.navigate('MembroSaude', { membroId: membro.id, novaData: diaSelecionado });

  const adicionar = () => {
    vibrarLeve();
    const unico = filtro ? membros.find((m) => m.id === filtro) : membros.length === 1 ? membros[0] : null;
    if (unico) novoPara(unico);
    else setEscolherVisivel(true);
  };

  const escolheu = (membro) => {
    setEscolherVisivel(false);
    abrirDepoisDeFechar(() => novoPara(membro));
  };

  const tituloDia = new Date(`${diaSelecionado}T00:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  const chip = (chave, rotulo, ativo) => (
    <TouchableOpacity
      key={chave}
      style={[globalStyles.mercadoChip, { paddingHorizontal: 14, paddingVertical: 8 }, ativo && globalStyles.mercadoChipAtivo]}
      onPress={() => {
        vibrarLeve();
        setFiltro(chave);
      }}
    >
      <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{rotulo}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {membros.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 12 }}>
            {chip(null, 'Todos', filtro === null)}
            {membros.map((m) => chip(m.id, m.nome, filtro === m.id))}
          </ScrollView>
        )}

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

        {loading || carregandoMembros ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : (
          <>
            <View style={[globalStyles.rowBetween, { marginBottom: 10 }]}>
              <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{tituloDia}</Text>
              {membros.length > 0 && (
                <TouchableOpacity
                  onPress={adicionar}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <MaterialCommunityIcons name="plus-circle-outline" size={18} color={colors.primary} />
                  <Text style={[globalStyles.textoAcaoPequena, globalStyles.textAccent]}>Adicionar neste dia</Text>
                </TouchableOpacity>
              )}
            </View>

            {doDia.length === 0 ? (
              <View style={globalStyles.emptyContainer}>
                <Text style={globalStyles.noDataText}>Nada neste dia.</Text>
              </View>
            ) : (
              doDia.map((item) => (
                <LinhaConsultaExame
                  key={item.id}
                  item={item}
                  hoje={hoje}
                  nomeMembro={filtro ? null : nomeDe(item.membroId)}
                  aoTocar={() => abrirItem(item)}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      <EscolherMembroModal
        visivel={escolherVisivel}
        membros={membros}
        aoEscolher={escolheu}
        aoFechar={() => setEscolherVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />
    </SafeAreaView>
  );
}
