// Vacinas na Central de Avisos (1.22.5). Dois tipos de card, um por pessoa:
//   - pendências (atrasadas, para tomar agora, doses da semana): tocar abre a
//     aba Vacinas da pessoa;
//   - recomendadas da rede particular (decisão do usuário: lembrar UMA vez,
//     sem cobrar): "Ok, entendi" tira o card para sempre; "Ver" abre a aba.
// Regras: utils/lembretes.js (vacinasDoSino).
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve } from '../utils/haptics';

export default function ItemAvisoVacina({ item, particular = false, aoAbrir, aoDispensar }) {
  const abrir = () => {
    vibrarLeve();
    aoAbrir(item);
  };

  if (!particular) {
    return (
      <TouchableOpacity style={globalStyles.itemCard} onPress={abrir}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons
            name="needle"
            size={22}
            color={item.atrasada ? colors.pending : colors.primary}
            style={{ marginRight: 10 }}
          />
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.itemCardTitle}>Vacinas · {item.nomeMembro}</Text>
            <Text style={globalStyles.itemCardSubtitle}>{item.texto}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={globalStyles.itemCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <MaterialCommunityIcons name="needle" size={22} color={colors.primary} style={{ marginRight: 10 }} />
        <View style={{ flex: 1 }}>
          <Text style={globalStyles.itemCardTitle}>Recomendadas na rede particular · {item.nomeMembro}</Text>
          <Text style={globalStyles.itemCardSubtitle}>{item.texto}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <TouchableOpacity
          style={globalStyles.smallButtonGhost}
          onPress={() => {
            vibrarLeve();
            aoDispensar(item.chaves);
          }}
        >
          <Text style={globalStyles.cancelButtonText}>Ok, entendi</Text>
        </TouchableOpacity>
        <TouchableOpacity style={globalStyles.smallButton} onPress={abrir}>
          <Text style={globalStyles.smallButtonText}>Ver</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
