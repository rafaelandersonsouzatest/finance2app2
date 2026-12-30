import { useMemo } from 'react';
import { View, Text } from 'react-native';
import { globalStyles } from '../styles/globalStyles';
import { useVisibility } from '../contexts/VisibilityContext';
import { useMembros } from '../hooks/useMembros';
import { agruparPorPessoa } from '../utils/porPessoa';
import CabecalhoPessoa from './CabecalhoPessoa';

// Quadro "Cartões" do Resumo. 1.25.3 (decisão do usuário): SEMPRE separado por
// pessoa — rostinho (membro) ou bonequinho (de fora), total do mês e o que
// ainda está aguardando — para ver de quem cobrar. A lista por data continua
// na aba do Cartão. Membros: lidos do guardião único (useMembros), como o
// quadro de Entradas.
const nomeDoCartao = (c) => (typeof c === 'string' ? c : c?.nome || '');

const SecaoCartoes = ({ cartoes = [] }) => {
  const { formatValue } = useVisibility();
  const { membros } = useMembros();
  const grupos = useMemo(() => agruparPorPessoa(cartoes || [], membros, { rotuloSemNome: 'Sem nome' }), [cartoes, membros]);
  const totalGeral = grupos.reduce((soma, g) => soma + g.total, 0);

  if (!cartoes || cartoes.length === 0) {
    return (
      <View style={[globalStyles.card, globalStyles.summaryCard]}>
        <Text style={globalStyles.subtitle}>Cartões</Text>
        <Text style={globalStyles.noDataText}>Nenhum gasto no cartão neste mês.</Text>
      </View>
    );
  }

  return (
    <View style={[globalStyles.card, globalStyles.summaryCard]}>
      <Text style={globalStyles.subtitle}>Cartões</Text>

      <View style={globalStyles.gap12}>
        {grupos.map((g) => (
          <View key={g.chave}>
            <CabecalhoPessoa grupo={g} singular="compra" plural="compras" />
            <View style={globalStyles.gap12}>
              {g.itens.map((item, index) => {
                const pago = item.pago ?? false;
                return (
                  <View
                    key={`${item.id || 'cartao'}-${index}`}
                    style={[
                      globalStyles.investmentItem,
                      globalStyles.rowBetween,
                      globalStyles.alignCenter,
                      { paddingLeft: 40 },
                      !pago && globalStyles.itemPendente, // modo fantasma se não pago
                    ]}
                  >
                    <View style={globalStyles.flex1}>
                      <Text style={globalStyles.listItemTitle}>{item.descricao || 'Compra sem descrição'}</Text>
                      <Text style={[globalStyles.textSecondary, globalStyles.mt2]}>
                        {formatValue(item.valor)} · {nomeDoCartao(item.cartao)} • Parcela {item.parcelaAtual || 1}/{item.totalParcelas || 1}
                      </Text>
                    </View>
                    <View style={[globalStyles.statusBadge, pago ? globalStyles.statusBadgePaid : globalStyles.statusBadgePending]}>
                      <Text style={globalStyles.statusText}>{pago ? 'Pago' : 'Aguardando'}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        <View style={[globalStyles.rowBetween, globalStyles.alignCenter]}>
          <Text style={globalStyles.textSecondary}>Total no cartão</Text>
          <Text style={globalStyles.cabecalhoPessoaTotal}>{formatValue(totalGeral)}</Text>
        </View>
      </View>
    </View>
  );
};

export default SecaoCartoes;
