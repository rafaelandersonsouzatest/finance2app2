import { View, Text, TouchableOpacity } from 'react-native';
import { globalStyles } from '../styles/globalStyles';

// Botões de escolha lado a lado (1.22.5; compartilhado desde a 1.23.0).
// `marcado(id)` diz se a opção está escolhida — serve para uma ou várias.
export default function EscolhaEmChips({ opcoes, marcado, aoTocar }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
      {opcoes.map((o) => (
        <TouchableOpacity
          key={String(o.id)}
          style={[globalStyles.mercadoChip, marcado(o.id) && globalStyles.mercadoChipAtivo, { paddingHorizontal: 14, paddingVertical: 8 }]}
          onPress={() => aoTocar(o.id)}
        >
          <Text style={marcado(o.id) ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{o.rotulo}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
