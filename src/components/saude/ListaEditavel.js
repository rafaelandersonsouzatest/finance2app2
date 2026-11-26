import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

// Lista editável dos formulários da Saúde (alergias, remédios, tarefas,
// exames pedidos...): cada item com seus campos e um "x" para tirar;
// "+ Adicionar" no fim. Usada pela FichaSaudeModal e pela ComoFoiModal.
//   campos: [{ chave, exemplo, keyboardType? }] — o primeiro fica ao lado do "x"
//   antesDoItem(item, mudar): algo à esquerda do 1º campo (ex.: checkbox)
//   depoisDoItem(item, mudar): algo embaixo dos campos (ex.: chips de tipo)
export default function ListaEditavel({ itens, setItens, campos, rotuloAdicionar, antesDoItem, depoisDoItem }) {
  const entrada = (item, campo, mudar) => (
    <TextInput
      style={globalStyles.input}
      value={item[campo.chave] || ''}
      onChangeText={(v) => mudar(campo.chave, v)}
      placeholder={campo.exemplo}
      placeholderTextColor={colors.textSecondary}
      keyboardType={campo.keyboardType || 'default'}
    />
  );

  return (
    <>
      {itens.map((item, i) => {
        const mudar = (campo, valor) => setItens((l) => l.map((x, j) => (j === i ? { ...x, [campo]: valor } : x)));
        return (
          <View key={item.id || `novo-${i}`} style={[globalStyles.card, { marginTop: 8 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {antesDoItem?.(item, mudar)}
              <View style={{ flex: 1 }}>{entrada(item, campos[0], mudar)}</View>
              <TouchableOpacity
                onPress={() => setItens((l) => l.filter((_, j) => j !== i))}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Tirar da lista"
              >
                <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            {campos.slice(1).map((c) => (
              <View key={c.chave} style={{ marginTop: 8 }}>
                {entrada(item, c, mudar)}
              </View>
            ))}
            {depoisDoItem?.(item, mudar)}
          </View>
        );
      })}
      <TouchableOpacity
        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}
        onPress={() => setItens((l) => [...l, {}])}
      >
        <MaterialCommunityIcons name="plus-circle-outline" size={20} color={colors.primary} style={{ marginRight: 6 }} />
        <Text style={globalStyles.botaoContornoTexto}>{rotuloAdicionar}</Text>
      </TouchableOpacity>
    </>
  );
}
