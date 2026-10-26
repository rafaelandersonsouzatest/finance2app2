import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarBRL } from '../../utils/formatarValor';
import { centavosParaReais } from '../../utils/mercado';

// "Finalizar compra" do Mercado: confirma onde a compra foi feita e pergunta
// se ela vai para Finanças e como foi paga (regra do usuário, 2026-10-26: o
// app pergunta tudo). A escolha volta para a tela em `aoEscolher(opcao,
// mercado)`: 'gasto' (à vista), 'cartao' (crédito) ou 'nenhum'.
const OPCOES = [
  {
    id: 'gasto',
    icone: 'cash',
    titulo: 'À vista',
    descricao: 'Dinheiro, Pix ou débito: vira um gasto pago em Finanças.',
  },
  {
    id: 'cartao',
    icone: 'credit-card-outline',
    titulo: 'Cartão de crédito',
    descricao: 'Vira uma compra no cartão, à vista ou parcelada.',
  },
  {
    id: 'nenhum',
    icone: 'cart-check',
    titulo: 'Não registrar em Finanças',
    descricao: 'Só guarda a compra e os preços para comparar depois.',
  },
];

export default function FinalizarCompraModal({
  visivel,
  totalCentavos,
  itensNoCarrinho,
  mercadoInicial,
  mercadosSugeridos = [],
  aoEscolher,
  aoFechar,
  onDismiss,
}) {
  const [mercado, setMercado] = useState('');

  useEffect(() => {
    if (visivel) setMercado(mercadoInicial || '');
  }, [visivel]);

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Finalizar compra</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario>
          <View style={[globalStyles.rowBetween, { marginBottom: 16 }]}>
            <Text style={globalStyles.textSecondary}>
              {itensNoCarrinho === 1 ? '1 item no carrinho' : `${itensNoCarrinho} itens no carrinho`}
            </Text>
            <Text style={globalStyles.mercadoRodapeTotal}>{formatarBRL(centavosParaReais(totalCentavos)) || 'R$ 0,00'}</Text>
          </View>

          <Text style={globalStyles.label}>Onde você comprou? (opcional)</Text>
          <TextInput
            style={globalStyles.input}
            value={mercado}
            onChangeText={setMercado}
            placeholder="Ex: Assaí, Carrefour"
            placeholderTextColor={colors.textSecondary}
          />
          {mercadosSugeridos.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {mercadosSugeridos.slice(0, 6).map((nome) => (
                <TouchableOpacity
                  key={nome}
                  style={[
                    globalStyles.mercadoChip,
                    { paddingVertical: 6, paddingHorizontal: 12 },
                    mercado === nome && globalStyles.mercadoChipAtivo,
                  ]}
                  onPress={() => setMercado(nome)}
                >
                  <Text style={[globalStyles.modalOptionText, mercado === nome && globalStyles.modalOptionTextSelected]}>
                    {nome}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={[globalStyles.modalSectionTitle, { marginTop: 20 }]}>Como foi pago?</Text>
          {OPCOES.map((opcao) => (
            <TouchableOpacity
              key={opcao.id}
              style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10 }]}
              onPress={() => aoEscolher(opcao.id, mercado.trim())}
            >
              <MaterialCommunityIcons name={opcao.icone} size={26} color={colors.primary} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={globalStyles.mercadoOpcaoTitulo}>{opcao.titulo}</Text>
                <Text style={globalStyles.listItemSubtitle}>{opcao.descricao}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          ))}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
