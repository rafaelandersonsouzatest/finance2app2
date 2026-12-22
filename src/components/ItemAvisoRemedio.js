// Remédios na Central de Avisos (1.23.6): um card por pessoa com dose dos
// últimos 7 dias sem marcar. Tocar abre a aba Remédios da pessoa, onde dá
// para marcar (semana). Regras: utils/remedios.js (remediosDoSino).
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve } from '../utils/haptics';

export default function ItemAvisoRemedio({ item, aoAbrir }) {
  return (
    <TouchableOpacity
      style={globalStyles.itemCard}
      onPress={() => {
        vibrarLeve();
        aoAbrir(item);
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <MaterialCommunityIcons name="pill" size={22} color={colors.pending} style={{ marginRight: 10 }} />
        <View style={{ flex: 1 }}>
          <Text style={globalStyles.itemCardTitle}>Remédios · {item.nomeMembro}</Text>
          <Text style={globalStyles.itemCardSubtitle}>{item.texto}</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
      </View>
    </TouchableOpacity>
  );
}
