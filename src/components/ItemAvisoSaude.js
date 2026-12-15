// Consulta ou exame de hoje/amanhã na Central de Avisos (1.22.1, pedido do
// usuário: o lembrete também dentro do app). Tocar abre a consulta na tela da
// pessoa (MembroSaude com `abrirItemId`, o mesmo caminho do aviso do celular).
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve } from '../utils/haptics';
import { tipoSaude, textoQuando } from '../utils/saude';

export default function ItemAvisoSaude({ item, hoje, aoAbrir }) {
  const detalhes = [textoQuando(item, hoje), item.nomeMembro, item.local].filter(Boolean).join(' · ');
  return (
    <TouchableOpacity
      style={globalStyles.itemCard}
      onPress={() => {
        vibrarLeve();
        aoAbrir(item);
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <MaterialCommunityIcons
          name={tipoSaude(item.tipo).icone}
          size={22}
          color={colors.primary}
          style={{ marginRight: 10 }}
        />
        <View style={{ flex: 1 }}>
          <Text style={globalStyles.itemCardTitle}>{item.titulo}</Text>
          <Text style={globalStyles.itemCardSubtitle}>{detalhes}</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
      </View>
    </TouchableOpacity>
  );
}
