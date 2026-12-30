// src/components/GastoCartaoCard.js
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { RostoDaPessoa } from './CabecalhoPessoa';

// Visual todo no globalStyles (gastoCartao*, 2026-10-21 — antes era um
// StyleSheet próprio). Só a cor do cartão fica direto: é dado (vem do
// cadastro de cada cartão), não estilo do app — exceção registrada no
// estilosDiretos.test.js.
const GastoCartaoCard = ({
  transacao,
  corCartao = colors.byInstitution.Default,
  onToggleStatus,
  onAdiantar,
  onPressItem,
  // 1.25.3: o membro de quem comprou (CartoesScreen resolve) — mostra o
  // rostinho; quem não é membro (cartão emprestado) continua com o bonequinho.
  membro = null,
}) => {
  const parcelas = transacao.totalParcelas || 1;
  const progressoParcelas = parcelas ? ((transacao.parcelaAtual || 0) / parcelas) * 100 : 0;

  const valorParcela = Number(transacao.valor || 0);
  const valorTotalCompra = Number(transacao.valorTotal || valorParcela * parcelas);

  const dataCompraFormatada = transacao.dataCompra
    ? new Date(transacao.dataCompra + 'T00:00:00').toLocaleDateString('pt-BR')
    : '';

  const isParcelaUnica = parcelas === 1;
  const dataVencimentoFormatada = transacao.dataVencimento
    ? new Date(transacao.dataVencimento + 'T00:00:00').toLocaleDateString('pt-BR')
    : '';

  const nomeCartao = typeof transacao.cartao === 'string'
    ? transacao.cartao
    : transacao.cartao?.nome || '';

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => onPressItem?.(transacao)}>
      <View style={[globalStyles.gastoCartaoCard, { borderLeftColor: corCartao }]}>
        <View style={[globalStyles.rowBetween, globalStyles.alignCenter, { marginBottom: 12 }]}>
          <View style={[globalStyles.row, globalStyles.alignCenter]}>
            <MaterialCommunityIcons name="credit-card-outline" size={16} color={corCartao} />
            <Text style={[globalStyles.gastoCartaoNome, { color: corCartao }]}>{nomeCartao}</Text>
          </View>
        </View>

        <Text style={globalStyles.gastoCartaoDescricao} numberOfLines={2}>{transacao.descricao}</Text>

        <View style={[globalStyles.rowBetween, globalStyles.alignCenter, { marginBottom: 12 }]}>
          <View style={[globalStyles.row, globalStyles.alignCenter, globalStyles.flex1]}>
            {membro ? (
              <RostoDaPessoa membro={membro} tamanho={22} />
            ) : (
              <MaterialCommunityIcons name="face-man" size={16} color={colors.textSecondary} />
            )}
              <Text style={[globalStyles.gastoCartaoPessoa, { marginLeft: membro ? 8 : 6 }]}>
                {transacao.pessoa && typeof transacao.pessoa === 'object'
                  ? transacao.pessoa?.nome
                  : transacao.pessoa}
              </Text>
          </View>

          <View style={{ alignItems: 'flex-end' }}>
            <Text style={globalStyles.gastoCartaoValor}>R$ {valorParcela.toFixed(2)}</Text>
            {!isParcelaUnica && <Text style={globalStyles.textSecondary}>de R$ {valorTotalCompra.toFixed(2)}</Text>}
          </View>
        </View>

        {!isParcelaUnica && (
          <View style={{ marginBottom: 12 }}>
            <View style={[globalStyles.rowBetween, globalStyles.alignCenter, { marginBottom: 8 }]}>
              <Text style={[globalStyles.text, globalStyles.textSemibold]}>Parcela {transacao.parcelaAtual} de {transacao.totalParcelas}</Text>
              <Text style={globalStyles.textSecondary}>{progressoParcelas.toFixed(0)}% concluído</Text>
            </View>
            <View style={globalStyles.gastoCartaoProgresso}>
              <View style={[globalStyles.gastoCartaoProgressoFill, { width: `${progressoParcelas}%`, backgroundColor: corCartao }]} />
            </View>
          </View>
        )}

        <View style={globalStyles.gastoCartaoVencimento}>
          <View style={[globalStyles.row, globalStyles.alignCenter]}>
            <MaterialCommunityIcons name="calendar-outline" size={16} color={colors.primary} />
            <Text style={globalStyles.gastoCartaoVencimentoLabel}>Vencimento desta parcela:</Text>
          </View>
          <Text style={globalStyles.gastoCartaoVencimentoValor}>{dataVencimentoFormatada}</Text>
        </View>

        <View style={globalStyles.gastoCartaoRodape}>
          <View style={[globalStyles.row, globalStyles.alignCenter]}>
            <MaterialCommunityIcons name="shopping-outline" size={14} color={colors.textSecondary} />
            <Text style={[globalStyles.textSecondary, { marginLeft: 6 }]}>Compra em {dataCompraFormatada}</Text>
          </View>

          <View style={{ flexDirection: 'row' }}>
            {!isParcelaUnica && !transacao.pago && onAdiantar && (
              <TouchableOpacity
                style={[globalStyles.iconButton, globalStyles.iconButtonWarning, { marginRight: 8 }]}
                onPress={(e) => { e.stopPropagation(); vibrarLeve(); onAdiantar?.(transacao); }} // <-- passamos a transacao inteira
              >
                <MaterialCommunityIcons name="rocket-launch-outline" size={16} color={colors.pending} />
              </TouchableOpacity>
            )}

            {transacao.adiantada ? (
              <View style={[globalStyles.gastoCartaoStatusBotao, globalStyles.fundoSuaveEarlyPayment]}>
                <MaterialCommunityIcons name="rocket-launch-outline" size={18} color={colors.earlyPayment} />
                <Text style={[globalStyles.textSmallBold, globalStyles.textEarlyPayment, { marginLeft: 6 }]}>Antecipada</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  globalStyles.gastoCartaoStatusBotao,
                  transacao.pago ? globalStyles.fundoSuavePositive : globalStyles.fundoSuavePending,
                ]}
                onPress={(e) => { e.stopPropagation(); vibrarSucesso(); onToggleStatus?.(transacao.id, transacao.pago); }}
              >
                <MaterialCommunityIcons name={transacao.pago ? 'check-circle' : 'calendar-clock-outline'} size={16} color={transacao.pago ? colors.balance : colors.pending} />
                <Text
                  style={[
                    globalStyles.textSmallBold,
                    transacao.pago ? globalStyles.textPositive : globalStyles.textPending,
                    { marginLeft: 6 },
                  ]}
                >
                  {transacao.pago ? 'Pago' : 'Aguardando'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default GastoCartaoCard;
