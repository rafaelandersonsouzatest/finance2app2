import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { useVisibility } from '../contexts/VisibilityContext';
import { useProximosEventos } from '../hooks/useEventosFinanceiros';
import { resumoDoMes, resumoDaSemana, itensParaHoje } from '../utils/resumoInicio';
import CabecalhoUsuario from '../components/CabecalhoUsuario';
import ItemEventoFinanceiro from '../components/agenda/ItemEventoFinanceiro';
import AlertaModal from '../components/AlertaModal';
import ModalEditorParcelas from '../components/ModalEditorParcelas';

// Tela inicial ("casa") do app de organização pessoal com módulos (ROADMAP.md,
// 2026-10-20): Finanças é o primeiro módulo; os outros aparecem como "Em
// breve", sem nome por enquanto (decisão do usuário). Planejados: hábitos,
// crianças (vacinas, consultas), lista de tarefas, compras — um card "Em
// breve" para cada.
//
// PRÉVIA (2026-10-20, para o usuário ver e decidir posição/ordem): destaque da
// semana, atalhos rápidos, resumo no card de Finanças e "Para hoje". É dona dos
// dados que mostra (useProximosEventos — a mesma busca da Central de Avisos);
// os atalhos só pedem para a tela de Finanças abrir o formulário dela
// (hooks/useAtalhoCriacao.js), sem duplicar a criação.
const MODULOS_EM_BREVE = 4;
const DIAS_DA_SEMANA = 7;

const ATALHOS = [
  { tipo: 'gasto', rotulo: 'Gasto', icone: 'cart-arrow-down', cor: colors.expense, aba: 'Saídas' },
  { tipo: 'entrada', rotulo: 'Entrada', icone: 'cash-plus', cor: colors.income, aba: 'Entradas' },
  { tipo: 'cartao', rotulo: 'Compra', icone: 'credit-card-plus-outline', cor: colors.primary, aba: 'Saídas' },
];

export default function InicioScreen({ navigation }) {
  const { formatValue } = useVisibility();
  const {
    vencidos,
    venceHoje,
    proximosDias,
    eventosDoMes,
    loading,
    toggleStatus,
    editar,
    confirmarExcluir,
    alertaExclusao,
    fecharAlertaExclusao,
    editorExclusao,
    fecharEditorExclusao,
    confirmarEditorExclusao,
  } = useProximosEventos(DIAS_DA_SEMANA);

  const mes = resumoDoMes(eventosDoMes);
  const semana = resumoDaSemana(proximosDias);
  const paraHoje = itensParaHoje(vencidos, venceHoje);

  const abrirAtalho = (atalho) => {
    vibrarLeve();
    navigation.navigate('Tabs', {
      screen: atalho.aba,
      params: { abrirCriacao: atalho.tipo, em: Date.now() },
    });
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {/* Cabeçalho grande: avatar, "Olá 👋" + nome e olho, agenda, avisos,
            configurações (mesma ordem de Finanças). */}
        <CabecalhoUsuario destaque />

        {/* Destaque: contas da semana (toque → Agenda). */}
        <TouchableOpacity
          style={globalStyles.destaqueCard}
          onPress={() => {
            vibrarLeve();
            navigation.navigate('AgendaFinanceira');
          }}
          activeOpacity={0.8}
        >
          <Text style={globalStyles.destaqueRotulo}>Próximos {DIAS_DA_SEMANA} dias</Text>
          <Text style={globalStyles.destaqueTexto}>
            {loading
              ? 'Carregando…'
              : semana.quantidade > 0
                ? `${semana.quantidade} ${semana.quantidade === 1 ? 'conta' : 'contas'} · ${formatValue(semana.total)}`
                : 'Semana tranquila ✨'}
          </Text>
          <Text style={globalStyles.helperText}>
            {semana.quantidade > 0 ? 'Toque para ver na agenda' : 'Nada para pagar nos próximos dias'}
          </Text>
        </TouchableOpacity>

        {/* Para hoje: vencidos + vencem hoje, com o botão de pago no próprio item. */}
        <View style={globalStyles.inicioSecaoCabecalho}>
          <Text style={globalStyles.inicioSecaoTitulo}>Para hoje</Text>
          <TouchableOpacity onPress={() => navigation.navigate('CentralAvisos')}>
            <Text style={globalStyles.linkText}>
              Ver todos{paraHoje.restantes > 0 ? ` (+${paraHoje.restantes})` : ''} ›
            </Text>
          </TouchableOpacity>
        </View>
        {loading ? (
          <Text style={globalStyles.helperText}>Carregando…</Text>
        ) : paraHoje.itens.length === 0 ? (
          <Text style={globalStyles.helperText}>Nada vencido nem para hoje. Tudo em dia ✅</Text>
        ) : (
          paraHoje.itens.map((evento) => (
            <ItemEventoFinanceiro
              key={evento.id}
              evento={evento}
              onToggleStatus={toggleStatus}
              onEditar={editar}
              onExcluir={confirmarExcluir}
            />
          ))
        )}

        {/* Atalhos rápidos (posição a decidir com o usuário). */}
        <View style={globalStyles.atalhosLinha}>
          {ATALHOS.map((atalho) => (
            <TouchableOpacity
              key={atalho.tipo}
              style={globalStyles.atalhoBotao}
              onPress={() => abrirAtalho(atalho)}
              accessibilityLabel={`Novo lançamento: ${atalho.rotulo}`}
            >
              <MaterialCommunityIcons name={atalho.icone} size={22} color={atalho.cor} />
              <Text style={globalStyles.atalhoTexto}>+ {atalho.rotulo}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[globalStyles.inicioSecaoTitulo, { marginTop: 24, marginBottom: 10 }]}>
          O que vamos organizar hoje?
        </Text>

        <View style={globalStyles.moduleGrid}>
          <TouchableOpacity
            style={[globalStyles.moduleCard, globalStyles.moduleCardFeatured]}
            onPress={() => {
              vibrarLeve();
              navigation.navigate('Tabs');
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="wallet-outline" size={32} color={colors.primary} />
            <Text style={globalStyles.moduleCardTitle}>Finanças</Text>
            {!loading && (
              <Text style={globalStyles.moduleCardResumo}>
                A pagar no mês: {formatValue(mes.aPagar)} · A receber: {formatValue(mes.aReceber)}
              </Text>
            )}
          </TouchableOpacity>

          {Array.from({ length: MODULOS_EM_BREVE }, (_, i) => (
            <View
              key={`em-breve-${i}`}
              style={[globalStyles.moduleCard, globalStyles.moduleCardSoon]}
              accessibilityLabel="Módulo em breve"
            >
              <MaterialCommunityIcons name="clock-outline" size={28} color={colors.textSecondary} />
              <Text style={globalStyles.moduleCardSoonText}>Em breve</Text>
            </View>
          ))}
        </View>

      </ScrollView>

      <AlertaModal visible={alertaExclusao.visivel} onClose={fecharAlertaExclusao} {...alertaExclusao} />
      <ModalEditorParcelas
        visivel={editorExclusao.visivel}
        aoFechar={fecharEditorExclusao}
        aoConfirmar={confirmarEditorExclusao}
        descricao={editorExclusao.descricao}
        totalParcelas={editorExclusao.valoresIniciais.length}
        valoresIniciais={editorExclusao.valoresIniciais}
        bloqueadas={editorExclusao.bloqueadas}
      />
    </SafeAreaView>
  );
}
