import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao } from '../../utils/formatarData';
import { tipoSaude } from '../../utils/saude';

// Consulta/exame de hoje ou que já passou (1.19.2, pedido do usuário): antes
// de registrar "como foi", confirmar o que aconteceu — pode ter sido
// cancelada, adiada ou a pessoa não conseguiu ir.
// `aoEscolher('foi' | 'remarcada' | 'cancelada' | 'naoFoi')`.
const OPCOES = [
  { id: 'foi', icone: 'check-circle-outline', titulo: 'Fui', descricao: 'Registrar o que foi dito, o que fazer e o retorno.' },
  { id: 'remarcada', icone: 'calendar-refresh', titulo: 'Foi remarcada ou adiada', descricao: 'Escolher a nova data.' },
  { id: 'cancelada', icone: 'close-circle-outline', titulo: 'Foi cancelada', descricao: 'Fica no histórico como cancelada.' },
  { id: 'naoFoi', icone: 'account-cancel-outline', titulo: 'Não consegui ir', descricao: 'Fica no histórico como não comparecida.' },
];

export default function ConfirmarComparecimentoModal({ visivel, item, aoEscolher, aoFechar, onDismiss }) {
  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss} fecharAoTocarFora={false}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[globalStyles.modalTitle, { flex: 0 }]}>Como ficou?</Text>
            {!!item && (
              <Text style={[globalStyles.listItemSubtitle, { marginTop: 4 }]} numberOfLines={2}>
                {tipoSaude(item.tipo).rotulo} · {item.titulo} ·{' '}
                {formatarDataParaExibicao(item.data).replace(/-/g, '/')}
              </Text>
            )}
          </View>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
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
