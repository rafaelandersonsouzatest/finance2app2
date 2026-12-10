import { View, Text, TouchableOpacity } from 'react-native';
import { globalStyles } from '../../styles/globalStyles';
import { ESTADOS, nomeDoEstado } from '../../data/estados';

// Estado onde a família mora (1.20.25): siglas em grade + "Prefiro não dizer".
// `valor`: 'MG' | null (prefere não dizer) | undefined (não respondeu).
// `aoEscolher(uf | null)`. Usado no primeiro acesso da Saúde e na EstadoModal.
// `familia` (1.21.3, estado de um membro): nome do estado da família — mostra
// "O mesmo da família", ativo quando `valor` é undefined (`aoEscolher(undefined)`).
export default function EscolherEstado({ valor, aoEscolher, familia }) {
  const chip = (chave, rotulo, ativo, aoTocar, largura) => (
    <TouchableOpacity
      key={chave}
      style={[globalStyles.mercadoChip, largura ? { width: largura } : { paddingHorizontal: 12 }, { alignItems: 'center', paddingVertical: 8 }, ativo && globalStyles.mercadoChipAtivo]}
      onPress={aoTocar}
    >
      <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{rotulo}</Text>
    </TouchableOpacity>
  );
  return (
    <View style={{ marginTop: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {ESTADOS.map((e) => chip(e.uf, e.uf, valor === e.uf, () => aoEscolher(e.uf), 52))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 8 }}>
        {familia !== undefined &&
          chip('familia', `O mesmo da família${familia ? ` (${familia})` : ''}`, valor === undefined, () => aoEscolher(undefined), undefined)}
        {chip('nenhum', 'Prefiro não dizer', valor === null, () => aoEscolher(null), undefined)}
        {!!nomeDoEstado(valor) && <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>{nomeDoEstado(valor)}</Text>}
      </View>
    </View>
  );
}
