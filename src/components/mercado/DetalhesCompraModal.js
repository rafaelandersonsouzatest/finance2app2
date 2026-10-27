import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { useVisibility } from '../../contexts/VisibilityContext';
import { formatarDataParaExibicao } from '../../utils/formatarData';
import { centavosParaReais, formatarQuantidade, unidadeMercado } from '../../utils/mercado';

// Uma compra finalizada do Mercado (comprasMercado): onde, quando, como foi
// registrada em Finanças e o que foi comprado, com quantidade, preço e total.
// Só leitura — toque fora fecha. A compra continua montada enquanto a janela
// fecha (`visivel` separado de `compra`), para o conteúdo não sumir no meio.
const REGISTRO = {
  gasto: 'Registrada em Finanças como gasto à vista',
  cartao: 'Registrada em Finanças como compra no cartão',
};

export default function DetalhesCompraModal({ visivel, compra, aoFechar }) {
  const insets = useSafeAreaInsets();
  const { formatValue } = useVisibility();
  const itens = compra?.itens || [];

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar}>
      <View style={[globalStyles.modalContainer, { paddingBottom: 20 + insets.bottom }]}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{compra?.mercado || compra?.listaNome || 'Compra'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Text style={globalStyles.modalSubtitle}>
          {formatarDataParaExibicao(compra?.data || '').replace(/-/g, '/')}
          {compra?.mercado && compra?.listaNome ? ` · ${compra.listaNome}` : ''}
        </Text>
        <Text style={[globalStyles.listItemSubtitle, { marginBottom: 12 }]}>
          {REGISTRO[compra?.lancamento] || 'Não registrada em Finanças'}
        </Text>

        <ScrollView showsVerticalScrollIndicator={false}>
          {itens.map((item, i) => {
            const u = unidadeMercado(item.unidade);
            return (
              <View key={`${item.chave}-${i}`} style={[globalStyles.rowBetween, { paddingVertical: 8 }]}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={globalStyles.listItemTitle}>
                    {item.nome}
                    {item.tamanho ? <Text style={globalStyles.listItemSubtitle}> {item.tamanho}</Text> : null}
                  </Text>
                  <Text style={globalStyles.listItemSubtitle}>
                    {formatarQuantidade(item.quantidade)} {item.unidade}
                    {Number.isFinite(item.precoCentavos)
                      ? ` × ${formatValue(centavosParaReais(item.precoCentavos))}${u.precoPor !== item.unidade ? `/${u.precoPor}` : ''}`
                      : ''}
                  </Text>
                </View>
                <Text style={globalStyles.listItemAmount}>
                  {item.totalCentavos ? formatValue(centavosParaReais(item.totalCentavos)) : '—'}
                </Text>
              </View>
            );
          })}
        </ScrollView>

        <View style={[globalStyles.mercadoDivisoria, { marginTop: 8, paddingTop: 12 }]}>
          <View style={[globalStyles.mercadoCaixaTotal, globalStyles.rowBetween, { padding: 14 }]}>
            <Text style={globalStyles.mercadoTotalRotulo}>
              Total · {itens.length === 1 ? '1 item' : `${itens.length} itens`}
            </Text>
            <Text style={globalStyles.mercadoTotalValor}>{formatValue(centavosParaReais(compra?.totalCentavos))}</Text>
          </View>
        </View>
      </View>
    </JanelaModal>
  );
}
