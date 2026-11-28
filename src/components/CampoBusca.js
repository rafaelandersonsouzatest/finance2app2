import { View, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';

// Campo de busca com lupa e ✕ para limpar (1.20.4): especialidades, exames e
// vacinas. `aoMudar(texto)`.
export default function CampoBusca({ valor, aoMudar, placeholder, ativo = false }) {
  return (
    <View style={[globalStyles.campoBusca, ativo && globalStyles.campoBuscaAtivo, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 }]}>
      <MaterialCommunityIcons name="magnify" size={20} color={colors.textSecondary} style={{ marginRight: 8 }} />
      <TextInput
        style={[globalStyles.campoBuscaTexto, { flex: 1, paddingVertical: 12 }]}
        value={valor}
        onChangeText={aoMudar}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        autoCorrect={false}
      />
      {!!valor && (
        <TouchableOpacity onPress={() => aoMudar('')} accessibilityLabel="Limpar busca" style={{ padding: 4 }}>
          <MaterialCommunityIcons name="close" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );
}
