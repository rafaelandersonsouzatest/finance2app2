import { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { useAuth } from '../auth/useAuth';
import { dividirValorIgualmente } from '../utils/parcelamento';
import { useLinhaDoTempo } from '../hooks/useLinhaDoTempo';
import LinhaDoTempoEventos from './LinhaDoTempoEventos';
import ModernTabs from './ModernTabs';

// ==========================================================
// 🧩 COMPONENTE: LINHA DE PARCELA INDIVIDUAL
// ==========================================================
const ParcelaItem = ({ item }) => {
  const isPago = item.pago;
  const isAdiantada = item.adiantada;

  let statusIcon = 'calendar-clock-outline';
  let statusColor = colors.pending;
  let statusText = 'Pendente';
  // Cor do texto do status e da faixa à esquerda, por estilo com nome.
  let statusEstiloTexto = globalStyles.textPending;
  let statusEstiloBorda = globalStyles.borderLeftPending;
  let dateText = `Vence em: ${
    item.dataVencimento
      ? new Date(item.dataVencimento + 'T00:00:00').toLocaleDateString('pt-BR')
      : 'Data não informada'
  }`;

  if (isAdiantada) {
    statusIcon = 'rocket-launch-outline';
    // earlyPayment = cor oficial de "antecipado" (mesmo tom do decorativePurple
    // de antes; unificado em 2026-10-21).
    statusColor = colors.earlyPayment;
    statusText = 'Antecipada';
    statusEstiloTexto = globalStyles.textEarlyPayment;
    statusEstiloBorda = globalStyles.borderLeftEarlyPayment;
    dateText = `Paga em: ${
      item.dataPagamento
        ? new Date(item.dataPagamento + 'T00:00:00').toLocaleDateString('pt-BR')
        : 'Data não registrada'
    }`;
  } else if (isPago) {
    statusIcon = 'check-circle-outline';
    statusColor = colors.balance;
    statusText = 'Paga';
    statusEstiloTexto = globalStyles.textPositive;
    statusEstiloBorda = globalStyles.borderLeftPositive;
    dateText = `Paga em: ${
      item.dataPagamento
        ? new Date(item.dataPagamento + 'T00:00:00').toLocaleDateString('pt-BR')
        : 'Data não registrada'
    }`;
  }

  const valorOriginal = Number(item.valorOriginal ?? item.valor ?? 0);
  const valorPago = Number(item.valorPago ?? item.valor ?? 0);
  const desconto = valorOriginal - valorPago;
  const descontoPercentual =
    valorOriginal > 0 ? (desconto / valorOriginal) * 100 : 0;

  return (
    <View
      style={[globalStyles.listItem, globalStyles.parcelaCard, statusEstiloBorda, { marginBottom: 6 }]}
    >
      <View style={globalStyles.listItemInfo}>
        <Text style={globalStyles.listItemTitle}>
          Parcela {item.parcelaAtual}/{item.totalParcelas}
        </Text>
        <Text style={globalStyles.listItemSubtitle}>{dateText}</Text>

        {desconto > 0 ? (
          <>
            <Text
              style={[globalStyles.text, { marginTop: 2 }]}
            >
              Valor Original: R${' '}
              {valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </Text>
            <Text
              style={[globalStyles.text, globalStyles.textPositive, { marginTop: 1 }]}
            >
              Pago com Desconto: R${' '}
              {valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (-
              {descontoPercentual.toLocaleString('pt-BR', {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
              %)
            </Text>
          </>
        ) : (
          <Text
            style={[globalStyles.text, { marginTop: 2 }]}
          >
            Valor: R$ {valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </Text>
        )}

        {item.alterada && (
          <Text
            style={[globalStyles.text, globalStyles.textPending, globalStyles.textSmallBold, { marginTop: 2 }]}
          >
            ✏️ Valor personalizado
          </Text>
        )}
      </View>

      <View
        style={[globalStyles.listItemActions, { alignItems: 'center' }]}
      >
        <MaterialCommunityIcons
          name={statusIcon}
          size={20}
          color={statusColor}
        />
        <Text
          style={[globalStyles.listItemStatus, statusEstiloTexto, { marginTop: 4 }]}
        >
          {statusText}
        </Text>
      </View>
    </View>
  );
};

// ==========================================================
// 💰 COMPONENTE: RESUMO FINANCEIRO
// ==========================================================
const ResumoFinanceiro = ({
  ehEmprestimo,
  totalPago,
  totalReal,
  totalDescontos,
  parcelasPagas,
  totalParcelas,
}) => {
  // 🔹 Empréstimo: totalReal é o valor contratado (fixo) — a barra precisa
  // medir contra o que de fato será pago (contratado menos economia), senão
  // nunca chega a 100% havendo desconto. Cartão: totalReal já é a soma ao
  // vivo das parcelas (já reflete desconto), não subtraímos de novo.
  const valorReferencia = ehEmprestimo ? totalReal - totalDescontos : totalReal;
  const progresso =
    valorReferencia > 0 ? Math.min((totalPago / valorReferencia) * 100, 100) : 0;
  const quitado = totalParcelas > 0 && parcelasPagas === totalParcelas;

  return (
    <View
      style={[
        globalStyles.resumoFinanceiroContainer,
        { marginVertical: 5, paddingVertical: 8 },
      ]}
    >
      <View style={globalStyles.rowBetween}>
        <Text style={globalStyles.resumoFinanceiroLabel}>Pago</Text>
        <Text style={globalStyles.resumoFinanceiroLabel}>Total</Text>
      </View>

      <View style={globalStyles.rowBetween}>
        <Text style={globalStyles.resumoFinanceiroValor}>
          R$ {totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </Text>
        <Text style={globalStyles.resumoFinanceiroValor}>
          R$ {totalReal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </Text>
      </View>

      <View
        style={[globalStyles.progressBackground, { marginTop: 6 }]}
      >
        <View
          style={[globalStyles.progressFill, globalStyles.backgroundPositive, { width: `${progresso}%` }]}
        />
      </View>

      <Text
        style={[globalStyles.resumoFinanceiroLabel, globalStyles.resumoFinanceiroDetalhe, { marginTop: 2 }]}
      >
        {parcelasPagas}/{totalParcelas} pagas
      </Text>

      {quitado && (
        <Text
          style={[globalStyles.resumoFinanceiroDetalhe, globalStyles.textPositive, globalStyles.textSemibold, { marginTop: 3 }]}
        >
          ✅ {ehEmprestimo ? 'Empréstimo quitado' : 'Compra quitada'}
        </Text>
      )}

      {totalDescontos > 0 && (
        <Text
          style={[
            globalStyles.resumoFinanceiroLabel,
            globalStyles.resumoFinanceiroDetalhe,
            globalStyles.textPositive,
            { marginTop: 3 },
          ]}
        >
          Descontos: R${' '}
          {totalDescontos.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
          })}
        </Text>
      )}
    </View>
  );
};

// 🔹 Título por entidade avulsa (sem parcelas/idCompra) — gasto, entrada e
// investimento reaproveitam este mesmo modal só para a aba de Linha do
// Tempo (ver comentário em `ehAgrupado` abaixo).
const TITULO_POR_ENTIDADE_AVULSA = {
  gasto: 'Histórico do Gasto',
  entrada: 'Histórico da Entrada',
  investimento: 'Histórico do Investimento',
};

// ==========================================================
// 📦 MODAL PRINCIPAL COM RESUMO E HISTÓRICO
// ==========================================================
export default function ModalHistoricoParcelas({ visible, onClose, item }) {
  // Recuo da barra de navegação do sistema: o modal é translúcido e vai até
  // a borda de baixo da tela (mesma regra do AreaFormulario/UserMenu).
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { buscarEventosDaCompra, buscarEventosDoItem } = useLinhaDoTempo();
  // 🔹 Cartão/empréstimo são compras agrupadas (várias parcelas com o mesmo
  // `idCompra`) — só esses têm a aba "Parcelas" e a consulta por idCompra.
  // Gasto/entrada/investimento são itens avulsos: `item.idCompra` nunca
  // existe para eles, então caem automaticamente no modo avulso abaixo, sem
  // precisar de uma flag separada.
  const ehAgrupado = !!item?.idCompra;
  const [parcelas, setParcelas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState('parcelas');
  const [eventos, setEventos] = useState([]);
  const [carregandoEventos, setCarregandoEventos] = useState(false);
  const [resumo, setResumo] = useState({
    totalPago: 0,
    totalReal: 0,
    totalDescontos: 0,
    parcelasPagas: 0,
    totalParcelas: 0,
    ehEmprestimo: false,
  });

  useEffect(() => {
    const fetchParcelas = async () => {
      if (!visible || !item?.idCompra || !item?.collectionName || !user) return;

      setLoading(true);
      setError(null);
      setParcelas([]);

      try {
        const path = `users/${user.uid}/${item.collectionName}`;
        const ref = collection(db, path);
        const q = query(
          ref,
          where('idCompra', '==', item.idCompra),
          orderBy('parcelaAtual', 'asc')
        );
        const querySnapshot = await getDocs(q);

        const dados = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const ehEmprestimo = item.collectionName === 'emprestimos';
        const temCamposNovos =
          ehEmprestimo && dados.some((p) => p.valorContratado !== undefined);

        // 🔹 Valor efetivamente pago: soma das parcelas realmente pagas (ou
        // antecipadas), já refletindo o desconto de cada uma — vale igual
        // para empréstimo e cartão, com ou sem os campos novos do A3.
        const totalPago = dados.reduce(
          (acc, p) =>
            acc +
            ((p.pago === true || p.adiantada === true
              ? parseFloat(p.valor)
              : 0) || 0),
          0
        );

        let totalReal, totalDescontos;

        if (temCamposNovos) {
          // 🔹 Regra de negócio: valor contratado nunca muda; economia é
          // derivada dele (ver useEmprestimos.js).
          totalReal = dados[0].valorContratado || 0;
          totalDescontos = dados[0].economiaTotal || 0;
        } else {
          // Fallback por soma — cobre cartões e empréstimos antigos sem os
          // campos novos.
          totalReal = dados.reduce(
            (acc, p) => acc + (parseFloat(p.valorOriginal || p.valor) || 0),
            0
          );
          totalDescontos = dados.reduce(
            (acc, p) => acc + (parseFloat(p.descontoAplicado) || 0),
            0
          );
        }

        const parcelasPagas = dados.filter((p) => p.pago || p.adiantada).length;

        // 🔹 Destaca parcelas com valor personalizado: compara o valor
        // original de cada parcela (antes de qualquer desconto de
        // antecipação) contra uma divisão igual do total — só faz sentido
        // para cartão, empréstimo não suporta personalização (ver
        // ARQUITETURA.md seção 15.8).
        if (!ehEmprestimo) {
          const valorEsperadoIgual = dividirValorIgualmente(totalReal, dados.length);
          dados.forEach((p, indice) => {
            const valorOriginalDaParcela = Number(p.valorOriginal ?? p.valor ?? 0);
            p.alterada = Math.abs(valorOriginalDaParcela - valorEsperadoIgual[indice]) > 0.01;
          });
        }

        setResumo({
          totalPago,
          totalReal,
          totalDescontos,
          parcelasPagas,
          totalParcelas: dados.length,
          ehEmprestimo,
        });
        setParcelas(dados);
      } catch (err) {
        console.error('❌ Erro ao carregar histórico de parcelas:', err);
        setError('Erro ao carregar histórico.');
      } finally {
        setLoading(false);
      }
    };

    fetchParcelas();
  }, [visible, item, user]);

  // 🔹 Aba "Linha do Tempo" (ver ARQUITETURA.md seção 18) — busca sob
  // demanda, sem listener (histórico é append-only, não precisa de tempo
  // real). Independente da aba ativa, para não recarregar ao alternar.
  useEffect(() => {
    const fetchEventos = async () => {
      if (!visible || (!item?.idCompra && !item?.entidadeId)) return;
      setCarregandoEventos(true);
      try {
        const dados = ehAgrupado
          ? await buscarEventosDaCompra(item.idCompra)
          : await buscarEventosDoItem(item.entidadeId);
        setEventos(dados);
      } catch (err) {
        console.error('❌ Erro ao carregar linha do tempo:', err);
        setEventos([]);
      } finally {
        setCarregandoEventos(false);
      }
    };

    fetchEventos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, item]);

  const renderContent = () => {
    if (loading)
      return (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={{ marginVertical: 40 }}
        />
      );
    if (error) return <Text style={globalStyles.noDataText}>{error}</Text>;
    if (parcelas.length === 0)
      return (
        <Text style={globalStyles.noDataText}>
          Nenhuma parcela encontrada.
        </Text>
      );

    return (
      <FlatList
        data={parcelas}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ParcelaItem item={item} />}
        ListHeaderComponent={<ResumoFinanceiro {...resumo} />}
        showsVerticalScrollIndicator={false}
      />
    );
  };

  return (
    <Modal statusBarTranslucent navigationBarTranslucent visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={globalStyles.modalOverlay}>
        {/* 🔹 `height` fixo, não `maxHeight` (diferente de todo outro modal do
            app) — `ModernTabs` precisa de um pai com altura CONCRETA pra seu
            `flex:1` interno funcionar; com `maxHeight` (encolhe até caber o
            conteúdo), o `flex:1` não tem espaço nenhum pra distribuir e a
            aba fica com ~0px de altura (achado real, ver ARQUITETURA.md
            seção 19.8). Não trocar de volta para `maxHeight`. */}
        <View style={[globalStyles.modalContainer, { height: '85%' }, { paddingBottom: 20 + insets.bottom }]}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>
              {ehAgrupado
                ? item?.collectionName === 'emprestimos'
                  ? 'Histórico do Empréstimo'
                  : 'Histórico da Compra'
                : TITULO_POR_ENTIDADE_AVULSA[item?.entidade] || 'Histórico'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons
                name="close-circle"
                size={32}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          </View>

          <Text
            style={[
              globalStyles.modalSubtitle,
              { marginTop: -10, marginBottom: 10 },
            ]}
          >
            {item?.descricao || ''}
          </Text>

          {ehAgrupado ? (
            <ModernTabs
              tabs={[
                { key: 'parcelas', label: 'Parcelas', icon: 'format-list-bulleted' },
                { key: 'linhaDoTempo', label: 'Linha do Tempo', icon: 'timeline-clock-outline' },
              ]}
              activeTab={abaAtiva}
              setActiveTab={setAbaAtiva}
            >
              <View tabKey="parcelas" style={{ flex: 1 }}>
                {renderContent()}
              </View>
              <ScrollView tabKey="linhaDoTempo" showsVerticalScrollIndicator={false}>
                <LinhaDoTempoEventos eventos={eventos} carregando={carregandoEventos} meuUid={user?.uid} />
              </ScrollView>
            </ModernTabs>
          ) : (
            // 🔹 Gasto/entrada/investimento não têm parcelas — só a Linha do
            // Tempo faz sentido, então nem entram no ModernTabs (que exige
            // altura fixa do pai, ver ARQUITETURA.md seção 19.8, sem
            // necessidade aqui já que é conteúdo único).
            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
              <LinhaDoTempoEventos eventos={eventos} carregando={carregandoEventos} meuUid={user?.uid} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}
