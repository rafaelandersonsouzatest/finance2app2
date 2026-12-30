// src/screens/CartoesScreen.js
import { useMemo, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCarteira } from '../hooks/useCarteira';
import GastoCartaoCard from '../components/GastoCartaoCard';
import CartaoCard from '../components/CartaoCard';
import CarteiraEmpilhada from '../components/carteira/CarteiraEmpilhada';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import ModernTabs from '../components/ModernTabs';
import { useMembros } from '../hooks/useMembros';
import { agruparPorPessoa, membroDoItem } from '../utils/porPessoa';
import CabecalhoPessoa from '../components/CabecalhoPessoa';

// =========================================================
// 🔹 Componente de apresentação pura para os gastos do mês (`cartoes`,
// `onToggleStatus`, `onDeleteItem`, `onAdiantarParcelas`, `buscarParcelasDoCartao`
// vêm de SaidasScreen.js, única fonte de verdade de dados/ações — ver
// ARQUITETURA.md seção 19, Sprint de Saneamento). `useCarteira()` continua
// chamado aqui: é uma necessidade própria e única desta tela (metadados dos
// cartões cadastrados para o agrupamento "Por Cartão"), não uma duplicação —
// nenhum outro lugar da árvore usa esse hook. `onDeleteItem` aciona o mesmo
// mecanismo único de exclusão usado por ModalEdicao (ver ARQUITETURA.md
// seção 20) — o ícone de excluir na linha agora funciona.
// =========================================================
export default function CartoesScreen({
  cartoes: cartoesData = [],
  onPressItem,
  onToggleStatus,
  onDeleteItem,
  onAdiantarParcelas,
  buscarParcelasDoCartao,
  vincularParcelasAoCartao,
}) {
  const { cartoesCadastrados } = useCarteira();
  // 1.25.3: rostinho de quem comprou (membro) e a aba "Por pessoa". A lista
  // de membros vem do guardião único (useMembros lê do MembrosProvider).
  const { membros } = useMembros();

  const [abaInterna, setAbaInterna] = useState('mes');

  // Já vem ordenado de useCartoes (vencimento → data da compra → nome,
  // utils/ordenarLancamentos.js) — a mesma ordem do Resumo.
  const sortedCartoes = cartoesData;

  // 🔹 Agrupa por cartaoId quando o lançamento referencia um cartão
  // cadastrado (Sprint 6) — usa o cadastro (cor/banco/últimos dígitos) para
  // o resumo visual; cai para o nome (string) só para cartão informal ou
  // lançamentos antigos, sem cartaoId, mesmo critério de antes.
  const agrupadoPorCartao = useMemo(() => {
    const grupos = {};
    sortedCartoes.forEach((item) => {
      const nome =
        typeof item.cartao === 'string'
          ? item.cartao
          : item.cartao?.nome || 'Outro';
      const chave = item.cartaoId || nome;
      if (!grupos[chave]) {
        const cadastro = item.cartaoId
          ? cartoesCadastrados.find((c) => c.id === item.cartaoId)
          : null;
        grupos[chave] = {
          cartao: cadastro || { nome, cor: item.corCartao || colors.byInstitution.Default },
          gastos: [],
        };
      }
      grupos[chave].gastos.push(item);
    });
    return Object.values(grupos);
  }, [sortedCartoes, cartoesCadastrados]);

  // "Quem comprou" é obrigatório no cartão; sem nome só em compra muito antiga.
  const porPessoa = useMemo(
    () => agruparPorPessoa(sortedCartoes, membros, { rotuloSemNome: 'Sem nome' }),
    [sortedCartoes, membros]
  );
  const cardDaCompra = (item) => (
    <GastoCartaoCard
      key={item.id}
      transacao={item}
      membro={membroDoItem(item, membros)}
      corCartao={item.corCartao || colors.byInstitution.Default}
      onPressItem={() => onPressItem?.(item)}
      onToggleStatus={() => onToggleStatus?.(item.id, item.pago)}
      onAdiantar={() => onAdiantarParcelas?.(item)}
      onDelete={() => onDeleteItem?.(item)}
    />
  );

  // Carteira empilhada: na frente, o cartão MAIS USADO no mês (mais compras;
  // empate → maior fatura) — decisão do usuário, 2026-10-23.
  const itensCarteira = agrupadoPorCartao.map((grupo) => ({
    chave: grupo.cartao.id || grupo.cartao.nome,
    cartao: grupo.cartao,
    grupo,
  }));
  const chaveMaisUsado = useMemo(() => {
    const uso = (g) => ({
      compras: new Set(g.gastos.map((x) => x.idCompra || x.id)).size,
      fatura: g.gastos.reduce((t, x) => t + (Number(x.valor) || 0), 0),
    });
    let melhor = null;
    agrupadoPorCartao.forEach((g) => {
      const u = uso(g);
      if (!melhor || u.compras > melhor.compras || (u.compras === melhor.compras && u.fatura > melhor.fatura)) {
        melhor = { ...u, chave: g.cartao.id || g.cartao.nome };
      }
    });
    return melhor?.chave;
  }, [agrupadoPorCartao]);

  return (
    <View style={{ flex: 1 }}>
      <ModernTabs
        tabs={[
          { key: 'mes', label: 'Gastos do mês', icon: 'calendar-month-outline' },
          { key: 'cartoes', label: 'Por Cartão', icon: 'credit-card-multiple-outline' },
          { key: 'pessoa', label: 'Por pessoa', icon: 'account-multiple-outline' },
        ]}
        activeTab={abaInterna}
        setActiveTab={setAbaInterna}
      >
        {/* 🔹 Aba: Gastos do mês */}
        <ScrollView
          tabKey="mes"
          style={{ flex: 1, paddingHorizontal: 12, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {sortedCartoes.length === 0 ? (
            <View style={globalStyles.emptyContainer}>
              <MaterialCommunityIcons
                name="credit-card-off-outline"
                size={48}
                color={colors.textEmptySecondary}
              />
              <Text style={globalStyles.noDataText}>
                Nenhuma compra encontrada neste mês.
              </Text>
            </View>
          ) : (
            sortedCartoes.map(cardDaCompra)
          )}
        </ScrollView>

        {/* 🔹 Aba: Por Cartão */}
        <ScrollView
          tabKey="cartoes"
          style={{ flex: 1, paddingHorizontal: 12, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {agrupadoPorCartao.length === 0 ? (
            <View style={globalStyles.emptyContainer}>
              <MaterialCommunityIcons
                name="credit-card-multiple-outline"
                size={48}
                color={colors.textEmptySecondary}
              />
              <Text style={globalStyles.noDataText}>
                Nenhum cartão encontrado.
              </Text>
            </View>
          ) : (
            <CarteiraEmpilhada
              itens={itensCarteira}
              chaveInicial={chaveMaisUsado}
              renderCartao={({ grupo }, { atras, selecionado, trazerParaFrente }) => (
                <CartaoCard
                  atras={atras}
                  aoSelecionar={trazerParaFrente}
                  selecionado={selecionado}
                  cartao={grupo.cartao}
                  gastos={grupo.gastos}
                  onPressItem={onPressItem}
                  onAdiantarParcelas={onAdiantarParcelas}
                  membros={membros}
                  buscarParcelasDoCartao={buscarParcelasDoCartao}
                  vincularParcelasAoCartao={vincularParcelasAoCartao}
                />
              )}
            />
          )}
        </ScrollView>

        {/* 🔹 Aba: Por pessoa (1.25.3) — quanto cada um gastou no cartão */}
        <ScrollView
          tabKey="pessoa"
          style={{ flex: 1, paddingHorizontal: 12, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {porPessoa.length === 0 ? (
            <View style={globalStyles.emptyContainer}>
              <MaterialCommunityIcons name="account-multiple-outline" size={48} color={colors.textEmptySecondary} />
              <Text style={globalStyles.noDataText}>Nenhuma compra encontrada neste mês.</Text>
            </View>
          ) : (
            porPessoa.map((g) => (
              <View key={g.chave}>
                <CabecalhoPessoa grupo={g} singular="compra" plural="compras" />
                {g.itens.map(cardDaCompra)}
              </View>
            ))
          )}
        </ScrollView>
      </ModernTabs>
    </View>
  );
}
