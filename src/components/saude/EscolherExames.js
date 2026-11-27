import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { buscarExames, exameEscolhido } from '../../utils/saude';

// Escolher exames da lista (1.19.7 — data/exames.js; pedido do usuário: lista
// pronta, sem erro de grafia). Vários de uma vez: tocar marca/desmarca. Busca
// por nome ou sinônimo ("hmg", "rx"); "Outro" adiciona o nome digitado.
// A lista abre AQUI DENTRO (nada de janela por cima — iPhone).
//   `exames`: [{ id, exame, nome, itemId }] — `aoMudar(lista)`
//   `bloqueado(e)`: não pode tirar (pedido que já virou "a agendar")
//   `abertoInicial`: a lista já começa aberta (exame novo)
export default function EscolherExames({ exames, aoMudar, bloqueado = () => false, abertoInicial = false, rotulo = 'Escolher exames' }) {
  const [aberto, setAberto] = useState(abertoInicial);
  const [busca, setBusca] = useState('');
  const [outro, setOutro] = useState('');

  const marcado = (id) => exames.some((e) => e.exame === id);
  const alternar = (id) => {
    const atual = exames.find((e) => e.exame === id);
    if (atual && bloqueado(atual)) return;
    aoMudar(atual ? exames.filter((e) => e !== atual) : [...exames, exameEscolhido(id)]);
  };
  const adicionarOutro = () => {
    const nome = outro.trim();
    if (!nome) return;
    aoMudar([...exames, exameEscolhido(null, nome)]);
    setOutro('');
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

      <TouchableOpacity style={globalStyles.dataButton} onPress={() => setAberto((a) => !a)}>
        <MaterialCommunityIcons name="test-tube" size={22} color={colors.primary} style={globalStyles.dataIcon} />
        <Text style={[globalStyles.dataValueVazio, { flex: 1 }]}>{exames.length ? 'Adicionar mais' : rotulo}</Text>
        <MaterialCommunityIcons name={aberto ? 'chevron-up' : 'chevron-down'} size={22} color={colors.textSecondary} />
      </TouchableOpacity>

      {aberto && (
        <View style={[globalStyles.mercadoOpcao, { padding: 10, marginTop: 6 }]}>
          <TextInput
            style={globalStyles.input}
            value={busca}
            onChangeText={setBusca}
            placeholder="Buscar. Ex: hemograma, ultrassom"
            placeholderTextColor={colors.textSecondary}
          />
          {buscarExames(busca).map((grupo) => (
            <View key={grupo.id}>
              <Text style={[globalStyles.fichaRotulo, { marginTop: 10, marginBottom: 2 }]}>{grupo.rotulo}</Text>
              {grupo.itens.map((x) => {
                const ativo = marcado(x.id);
                return (
                  <TouchableOpacity
                    key={x.id}
                    onPress={() => alternar(x.id)}
                    style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}
                  >
                    <MaterialCommunityIcons
                      name={ativo ? 'checkbox-marked' : 'checkbox-blank-outline'}
                      size={22}
                      color={ativo ? colors.primary : colors.textSecondary}
                      style={{ marginRight: 10 }}
                    />
                    <Text style={[globalStyles.dataValue, ativo && globalStyles.modalOptionTextSelected, { flex: 1 }]}>{x.rotulo}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}

          <Text style={[globalStyles.fichaRotulo, { marginTop: 12, marginBottom: 4 }]}>Outro (não está na lista)</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TextInput
              style={[globalStyles.input, { flex: 1 }]}
              value={outro}
              onChangeText={setOutro}
              onSubmitEditing={adicionarOutro}
              placeholder="Digite o nome"
              placeholderTextColor={colors.textSecondary}
            />
            <TouchableOpacity onPress={adicionarOutro} style={{ paddingVertical: 10, paddingHorizontal: 6 }}>
              <Text style={globalStyles.botaoContornoTexto}>Adicionar</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => setAberto(false)} style={{ alignSelf: 'flex-end', paddingVertical: 10, marginTop: 6 }}>
            <Text style={globalStyles.botaoContornoTexto}>Pronto</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
