import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import CampoBusca from '../CampoBusca';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

// Busca no lugar da lista inteira aberta (1.20.4, pedido do usuário):
// especialidade da consulta e exames. Sem texto: botões dos mais comuns. Com
// texto: só os que combinam e, no fim, "Outra: <texto>".
//   `comuns` / `resultados`: [{ id, rotulo, ativo }] — `aoEscolher(id)`
//   `multiplo`: caixinha de marcar (exames, vários de uma vez)
//   `rotuloOutro(texto)` + `aoOutro(texto)`: o que não está na lista
export default function BuscaRapida({ busca, aoBuscar, placeholder, comuns, resultados, aoEscolher, multiplo = false, rotuloOutro, aoOutro }) {
  const texto = busca.trim();
  return (
    <View>
      <CampoBusca valor={busca} aoMudar={aoBuscar} placeholder={placeholder} ativo={!!texto} />

      {!texto ? (
        <>
          <Text style={[globalStyles.helperText, { marginTop: 8 }]}>Mais comuns</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            {comuns.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 8 }, c.ativo && globalStyles.mercadoChipAtivo]}
                onPress={() => aoEscolher(c.id)}
              >
                <Text style={[globalStyles.modalOptionText, c.ativo && globalStyles.modalOptionTextSelected]}>{c.rotulo}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      ) : (
        <View style={[globalStyles.buscaResultados, { marginTop: 6 }]}>
          {resultados.map((r, i) => (
            <TouchableOpacity
              key={r.id}
              style={[{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 }, i > 0 && globalStyles.buscaResultadoDivisoria]}
              onPress={() => aoEscolher(r.id)}
            >
              {multiplo && (
                <MaterialCommunityIcons
                  name={r.ativo ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={22}
                  color={r.ativo ? colors.primary : colors.textSecondary}
                  style={{ marginRight: 10 }}
                />
              )}
              <Text style={[globalStyles.dataValue, r.ativo && globalStyles.modalOptionTextSelected, { flex: 1 }]}>{r.rotulo}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[{ paddingHorizontal: 14, paddingVertical: 12 }, resultados.length > 0 && globalStyles.buscaResultadoDivisoria]}
            onPress={() => aoOutro(texto)}
          >
            <Text style={globalStyles.botaoContornoTexto}>{rotuloOutro(texto)}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
