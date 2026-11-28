import { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import BuscaRapida from './BuscaRapida';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { buscaRapidaExames, exameEscolhido, exameDoId, EXAMES_COMUNS } from '../../utils/saude';

// Escolher exames da lista (1.19.7 — data/exames.js; pedido do usuário: lista
// pronta, sem erro de grafia). Vários de uma vez: tocar marca/desmarca. Busca
// por nome ou sinônimo ("hmg", "rx"); "Adicionar" põe o nome digitado.
// 1.20.4: busca + botões dos mais comuns, no lugar da lista inteira aberta.
// Tudo aqui dentro (nada de janela por cima — iPhone).
//   `exames`: [{ id, exame, nome, itemId }] — `aoMudar(lista)`
//   `bloqueado(e)`: não pode tirar (pedido que já virou "a agendar")
export default function EscolherExames({ exames, aoMudar, bloqueado = () => false }) {
  const [busca, setBusca] = useState('');

  const marcado = (id) => exames.some((e) => e.exame === id);
  const alternar = (id) => {
    const atual = exames.find((e) => e.exame === id);
    if (atual && bloqueado(atual)) return;
    aoMudar(atual ? exames.filter((e) => e !== atual) : [...exames, exameEscolhido(id)]);
  };
  const adicionarOutro = (nome) => {
    if (!nome) return;
    aoMudar([...exames, exameEscolhido(null, nome)]);
    setBusca('');
  };

  return (
    <View>
      {exames.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          {exames.map((e) => {
            const fixo = bloqueado(e);
            return (
              <TouchableOpacity
                key={e.id || e.nome}
                style={[globalStyles.mercadoChip, globalStyles.mercadoChipAtivo, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8 }]}
                onPress={() => !fixo && aoMudar(exames.filter((x) => x !== e))}
                activeOpacity={fixo ? 1 : 0.7}
              >
                <Text style={globalStyles.modalOptionTextSelected}>{e.nome}</Text>
                <MaterialCommunityIcons
                  name={fixo ? 'check' : 'close'}
                  size={16}
                  color={colors.primary}
                  style={{ marginLeft: 6 }}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <BuscaRapida
        busca={busca}
        aoBuscar={setBusca}
        placeholder={exames.length ? 'Adicionar mais. Ex: urina, ultrassom' : 'Buscar. Ex: hemograma, ultrassom'}
        comuns={EXAMES_COMUNS.map((id) => ({ id, rotulo: exameDoId(id).rotulo, ativo: marcado(id) }))}
        resultados={buscaRapidaExames(busca).map((x) => ({ id: x.id, rotulo: x.rotulo, ativo: marcado(x.id) }))}
        aoEscolher={alternar}
        multiplo
        rotuloOutro={(t) => `Adicionar "${t}"`}
        aoOutro={adicionarOutro}
      />
    </View>
  );
}
