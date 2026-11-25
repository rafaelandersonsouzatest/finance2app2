import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AvatarRenderer from '../AvatarRenderer';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

// Saúde (2026-11-25): "Para quem?" — escolher o membro antes de anotar uma
// consulta/exame pelo calendário. `aoEscolher(membro)`.
export default function EscolherMembroModal({ visivel, membros, aoEscolher, aoFechar, onDismiss }) {
  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Para quem?</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView style={{ maxHeight: 420 }}>
          {membros.map((membro) => (
            <TouchableOpacity
              key={membro.id}
              style={[globalStyles.listItem, { flexDirection: 'row', alignItems: 'center' }]}
              onPress={() => aoEscolher(membro)}
            >
              <AvatarRenderer avatar={membro.avatar} nome={membro.nome} variante="mini" />
              <Text style={[globalStyles.listItemTitle, { marginLeft: 10, flex: 1 }]}>{membro.nome}</Text>
              <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </JanelaModal>
  );
}
