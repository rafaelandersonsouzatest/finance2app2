import { useState, useMemo, useLayoutEffect } from 'react';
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
import { useVacinas } from '../hooks/useVacinas';
import { vacinasNoMes, campanhasNoMes, fimDaCampanha, ufDoMembro } from '../utils/vacinas';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useAuth } from '../auth/useAuth';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';
import EscolherMembroModal from '../components/saude/EscolherMembroModal';

// Calendário da saúde (1b, 2026-11-25 — 📅 no topo do módulo Saúde, como o da
// Limpeza): o mês com os dias que têm consulta/exame de quem está ativo; a
// marcação é igual para todos (decisão do usuário): fundo azul = agendado
// (hoje em diante), ponto cinza = já passou. Filtro por pessoa no topo.
// Tocar num item ou em "Adicionar neste dia" leva à tela do membro, que é a
// dona do formulário e do "vira gasto" (nada duplicado aqui).
// Vacinas (1.19.0): as tomadas no dia da aplicação e as previstas do SUS no
// dia em que a pessoa completa a idade (vacinasNoMes, utils/vacinas.js).
// Cálculo das consultas: agendaSaudeDoMes (utils/saude.js).
// Gestação (1.20.0, decisão do usuário: o mesmo calendário nos dois módulos):
// com `gestacaoId` nos parâmetros, mostra só a gestante e o que é do pré-natal
// dessa gestação; "Adicionar neste dia" já marca "pré-natal".
// 1.20.25 (pedido do usuário): o período das campanhas de vacinação da região
// (estado do perfil) — linha verde-azulada embaixo dos dias e a campanha no dia
// tocado; campanha sem data certa (só o mês) vira um aviso no mês.

const LEGENDA = [
  { estilo: globalStyles.limpezaLegendaPrevista, texto: 'Agendado' },
  { estilo: globalStyles.saudeLegendaPassado, texto: 'Já passou' },
];
const LEGENDA_CAMPANHA = { estilo: globalStyles.saudeLegendaCampanha, texto: 'Campanha de vacinação' };
const diaMes = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export default function AgendaSaudeScreen({ navigation, route }) {
  const { gestacaoId = null, membroId: gestante = null } = route?.params || {};
  const { membros: todosMembros, loading: carregandoMembros } = useMembros();
  const membros = useMemo(() => membrosAtivos(todosMembros), [todosMembros]);
  const { itens: todosItens, loading } = useConsultasExames();
  const itens = useMemo(
    () => (gestacaoId ? todosItens.filter((i) => i.preNatal && i.gestacaoId === gestacaoId) : todosItens),
    [todosItens, gestacaoId]
  );
  const { registros, registroDe } = useVacinas();
  const { profile } = useAuth();
  const uf = profile?.uf;
  const hoje = normalizarParaISO(new Date());
  const [mes, setMes] = useState(Number(hoje.slice(5, 7)));
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [diaSelecionado, setDiaSelecionado] = useState(hoje);
  const [filtro, setFiltro] = useState(gestacaoId ? gestante : null); // null = todos
  useLayoutEffect(() => {
    if (gestacaoId) navigation.setOptions({ title: 'Calendário do pré-natal' });
  }, [gestacaoId]);
  const [escolherVisivel, setEscolherVisivel] = useState(false);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  const dias = useMemo(
    () => agendaSaudeDoMes(itens, membros, ano, mes, hoje, filtro),
    [itens, membros, ano, mes, hoje, filtro]
  );
  const nomeDe = (membroId) => membros.find((m) => m.id === membroId)?.nome;
  const vacinas = useMemo(
    () =>
      vacinasNoMes(
        membros.filter((m) => !filtro || m.id === filtro).map((membro) => ({ membro, registro: registroDe(membro.id) })),
        ano,
        mes,
        hoje
      ),
    [membros, filtro, ano, mes, hoje, registros]
  );
  // 1.21.3: estado de cada um (ficha ou família). Filtrado por uma pessoa, as
  // campanhas da região dela; em "Todos", as de todas as regiões da família.
  const { fichas, fichaDe } = useFichasSaude();
  const ufs = useMemo(() => {
    const quem = membros.filter((m) => !filtro || m.id === filtro);
    return quem.length ? quem.map((m) => ufDoMembro(uf, fichaDe(m.id))) : [uf];
  }, [membros, filtro, uf, fichas]);
  const campanhas = useMemo(() => campanhasNoMes(ano, mes, ufs), [ano, mes, ufs]);

  const marcados = useMemo(() => {
    const marcado = {};
    const datas = new Set([...Object.keys(dias), ...Object.keys(vacinas), ...Object.keys(campanhas.dias)]);
    datas.forEach((data) => {
      // Agendado: consulta de hoje em diante ou vacina prevista.
      const agendado = !!dias[data]?.agendado || (vacinas[data] || []).some((v) => !v.tomada);
      const temAlgo = !!dias[data] || !!vacinas[data];
      marcado[data] = {
        customStyles: {
          container: {
            ...(agendado ? globalStyles.calendarioDiaAgendado : {}),
            ...(campanhas.dias[data] ? globalStyles.calendarioDiaCampanha : {}),
          },
          text: globalStyles.calendarioDiaTexto,
        },
        marked: temAlgo && !agendado,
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
  }, [dias, vacinas, campanhas, diaSelecionado]);
  const campanhasDoDia = campanhas.dias[diaSelecionado] || [];
  const temCampanhaNoMes = Object.keys(campanhas.dias).length > 0;

  const doDia = dias[diaSelecionado]?.itens || [];
  // A agendar (1.19.2): retorno pedido para este mês, ainda sem dia.
  const prefixoMes = `${ano}-${String(mes).padStart(2, '0')}-`;
  const aAgendarDoMes = itens.filter(
    (i) =>
      i.aAgendar &&
      i.data?.startsWith(prefixoMes) &&
      membros.some((m) => m.id === i.membroId) &&
      (!filtro || i.membroId === filtro)
  );
  const vacinasDoDia = vacinas[diaSelecionado] || [];

  const abrirItem = (item) => {
    vibrarLeve();
    navigation.navigate('MembroSaude', { membroId: item.membroId, abrirItemId: item.id });
  };

  // Nova consulta/exame no dia escolhido: abre o formulário na tela do membro.
  const novoPara = (membro) =>
    navigation.navigate('MembroSaude', { membroId: membro.id, novaData: diaSelecionado, novoPreNatal: gestacaoId || undefined });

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
        {membros.length > 1 && !gestacaoId && (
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
          {[...LEGENDA, ...(temCampanhaNoMes ? [LEGENDA_CAMPANHA] : [])].map((item) => (
            <View key={item.texto} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={item.estilo} />
              <Text style={globalStyles.estatisticaLegenda}>{item.texto}</Text>
            </View>
          ))}
        </View>

        {/* Campanha sem data certa (só o mês): aviso, sem dias marcados */}
        {campanhas.aproximadas.map((c) => (
          <View key={c.id} style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 12, marginTop: 12 }]}>
            <MaterialCommunityIcons name="bullhorn-outline" size={22} color={colors.campaign} style={{ marginRight: 10 }} />
            <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>
              {c.nome}. {c.onde}
            </Text>
          </View>
        ))}

        {aAgendarDoMes.length > 0 && (
          <View style={{ marginTop: 16 }}>
            <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>A agendar neste mês</Text>
            {aAgendarDoMes.map((item) => (
              <LinhaConsultaExame
                key={item.id}
                item={item}
                hoje={hoje}
                nomeMembro={filtro ? null : nomeDe(item.membroId)}
                aoTocar={() => abrirItem(item)}
              />
            ))}
          </View>
        )}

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

            {campanhasDoDia.map((c) => (
              <View key={c.id} style={globalStyles.listItem}>
                <View style={globalStyles.listItemContent}>
                  <MaterialCommunityIcons name="bullhorn-outline" size={24} color={colors.campaign} style={globalStyles.listItemIcon} />
                  <View style={globalStyles.listItemInfo}>
                    <Text style={globalStyles.listItemTitle} numberOfLines={1}>
                      {c.nome}
                    </Text>
                    <Text style={globalStyles.listItemSubtitle}>
                      De {diaMes(c.inicio)} a {fimDaCampanha(c)} · {c.onde}
                    </Text>
                  </View>
                </View>
              </View>
            ))}

            {vacinasDoDia.map((v) => (
              <TouchableOpacity
                key={`${v.membroId}-${v.chave}`}
                style={globalStyles.listItem}
                onPress={() => {
                  vibrarLeve();
                  navigation.navigate('MembroSaude', { membroId: v.membroId, aba: 'vacinas' });
                }}
                activeOpacity={0.8}
              >
                <View style={globalStyles.listItemContent}>
                  <MaterialCommunityIcons
                    name={v.tomada ? 'check-circle' : 'needle'}
                    size={24}
                    color={v.tomada ? colors.success : colors.primary}
                    style={globalStyles.listItemIcon}
                  />
                  <View style={globalStyles.listItemInfo}>
                    <Text style={globalStyles.listItemTitle} numberOfLines={1}>
                      {filtro ? v.titulo : `${nomeDe(v.membroId)} · ${v.titulo}`}
                    </Text>
                    <Text style={globalStyles.listItemSubtitle}>{v.tomada ? 'Vacina tomada' : 'Vacina prevista para a idade'}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}

            {doDia.length === 0 && vacinasDoDia.length === 0 && campanhasDoDia.length === 0 ? (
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
