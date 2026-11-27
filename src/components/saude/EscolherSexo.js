import { View, Text, TouchableOpacity } from 'react-native';
import { globalStyles } from '../../styles/globalStyles';
import { SEXOS } from '../../utils/saude';

// Sexo do membro (1.19.4): Feminino · Masculino · Prefiro não informar.
// Tocar no já escolhido desmarca (volta a "não respondido"). Usado no
// primeiro acesso da Saúde, na Ficha e no Editar membro.
// `opcoes`: outra lista (a tela de Medidas usa só menina/menino, sem salvar).
export default function EscolherSexo({ valor, aoEscolher, opcoes = SEXOS }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
      {opcoes.map((o) => {
        const ativo = valor === o.id;
        return (
          <TouchableOpacity
            key={o.id}
            style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 8 }, ativo && globalStyles.mercadoChipAtivo]}
            onPress={() => aoEscolher(ativo ? null : o.id)}
          >
            <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{o.rotulo}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
