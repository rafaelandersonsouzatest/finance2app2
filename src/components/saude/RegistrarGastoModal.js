import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarBRL } from '../../utils/formatarValor';
import { tipoSaude } from '../../utils/saude';

// Saúde (2026-11-25): consulta/exame salvo com valor → o app pergunta se vira
// lançamento em Finanças (regra do usuário), como o "Finalizar compra" do
// Mercado. `aoEscolher('gasto' | 'cartao' | 'nao')`; fechar no X não responde
// (pergunta de novo na próxima edição).
const OPCOES = [
  { id: 'gasto', icone: 'cash', titulo: 'À vista', descricao: 'Dinheiro, Pix ou débito: vira um gasto em Finanças.' },
  {
    id: 'cartao',
    icone: 'credit-card-outline',
    titulo: 'Cartão de crédito',
    descricao: 'Vira uma compra no cartão, à vista ou parcelada.',
  },
  { id: 'nao', icone: 'close-circle-outline', titulo: 'Não registrar em Finanças', descricao: 'Fica só aqui, no módulo Saúde.' },
];

export default function RegistrarGastoModal({ visivel, item, aoEscolher, aoFechar, onDismiss }) {
  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss} fecharAoTocarFora={false}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Registrar em Finanças?</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {!!item && (
          <View style={[globalStyles.rowBetween, { marginBottom: 16 }]}>
            <Text style={[globalStyles.textSecondary, { flex: 1, marginRight: 12 }]} numberOfLines={2}>
              {tipoSaude(item.tipo).rotulo} · {item.titulo}
            </Text>
            <Text style={globalStyles.mercadoRodapeTotal}>{formatarBRL(item.valor)}</Text>
          </View>
        )}

        <Text style={globalStyles.modalSectionTitle}>Como foi (ou vai ser) pago?</Text>
        {OPCOES.map((opcao) => (
          <TouchableOpacity
            key={opcao.id}
            style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10 }]}
            onPress={() => aoEscolher(opcao.id)}
          >
            <MaterialCommunityIcons name={opcao.icone} size={26} color={colors.primary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.mercadoOpcaoTitulo}>{opcao.titulo}</Text>
              <Text style={globalStyles.listItemSubtitle}>{opcao.descricao}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        ))}
      </View>
    </JanelaModal>
  );
}
