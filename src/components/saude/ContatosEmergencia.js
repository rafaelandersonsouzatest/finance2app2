import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { telefoneArrumado } from '../../utils/telefone';

// Contatos de emergência em cards (1.20.2, pedido do usuário), com o card
// pontilhado "Adicionar" no fim. Usado na Ficha de Saúde (toque edita) e na
// Gestação (toque liga, segurar edita). `icone`: o do canto do card.
export default function ContatosEmergencia({ contatos, aoTocar, aoSegurar, aoAdicionar, icone = 'account-outline', dica }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
        {contatos.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[globalStyles.contatoCard, { width: '48%', minHeight: 92, padding: 12 }]}
            onPress={() => aoTocar(c)}
            onLongPress={aoSegurar ? () => aoSegurar(c) : undefined}
            accessibilityLabel={c.nome}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialCommunityIcons name={icone} size={18} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={[globalStyles.contatoCardNome, { flexShrink: 1 }]} numberOfLines={1}>
                {c.nome}
              </Text>
            </View>
            {!!c.relacao && <Text style={[globalStyles.contatoCardTexto, { marginTop: 4 }]}>{c.relacao}</Text>}
            {!!c.telefone && <Text style={[globalStyles.contatoCardTelefone, { marginTop: 4 }]}>{telefoneArrumado(c.telefone)}</Text>}
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={[globalStyles.contatoCardNovo, { width: '48%', minHeight: 92 }]}
          onPress={aoAdicionar}
          accessibilityLabel="Adicionar contato de emergência"
        >
          <MaterialCommunityIcons name="plus" size={22} color={colors.textSecondary} />
          <Text style={[globalStyles.contatoCardTexto, { marginTop: 4 }]}>Adicionar</Text>
        </TouchableOpacity>
      </View>
      {contatos.length > 0 && !!dica && <Text style={[globalStyles.helperText, { marginTop: 8 }]}>{dica}</Text>}
    </View>
  );
}
