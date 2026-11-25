import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';

// Vacinas (1.19.0): marcar várias doses de uma vez — para passar a
// carteirinha de papel para o app. Mesma data (opcional) e mesmo lugar para
// todas; dá para ajustar cada uma depois. `doses`: itens da vacinasDoMembro
// ainda não tomados. `aoSalvar(chaves, { data, onde })`.
export default function MarcarVariasVacinasModal({ visivel, doses, aoSalvar, aoFechar, onDismiss }) {
  const [marcadas, setMarcadas] = useState([]);
  const [comData, setComData] = useState(false);
  const [data, setData] = useState('');
  const [onde, setOnde] = useState('sus');

  useEffect(() => {
    if (!visivel) return;
    setMarcadas([]);
    setComData(false);
    setData(formatarDataParaExibicao(normalizarParaISO(new Date())));
    setOnde('sus');
  }, [visivel]);

  const alternar = (chave) =>
    setMarcadas((l) => (l.includes(chave) ? l.filter((c) => c !== chave) : [...l, chave]));

  const salvar = () => aoSalvar(marcadas, { data: comData ? normalizarParaISO(data) : null, onde });

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Marcar várias</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Text style={globalStyles.helperText}>
          Marque as que já foram tomadas (olhando a carteirinha, por exemplo). Dá para ajustar a data de cada uma depois.
        </Text>

        <ScrollView style={{ maxHeight: 300, marginTop: 8 }}>
          {doses.map((item) => {
            const marcada = marcadas.includes(item.chave);
            return (
              <TouchableOpacity
                key={item.chave}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}
                onPress={() => alternar(item.chave)}
              >
                <MaterialCommunityIcons
                  name={marcada ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={22}
                  color={marcada ? colors.primary : colors.textSecondary}
                  style={{ marginRight: 10 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.listItemTitle}>
                    {item.vacina.nome} · {item.def.rotulo}
                  </Text>
                  {!!item.quando && <Text style={globalStyles.listItemSubtitle}>{item.quando}</Text>}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, marginTop: 8 }}
          onPress={() => setComData((c) => !c)}
        >
          <MaterialCommunityIcons
            name={comData ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={22}
            color={comData ? colors.primary : colors.textSecondary}
            style={{ marginRight: 8 }}
          />
          <Text style={globalStyles.listItemTitle}>Todas no mesmo dia</Text>
        </TouchableOpacity>
        {comData && <SeletorData value={data} onChangeText={setData} />}

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          {[
            { id: 'sus', rotulo: 'SUS' },
            { id: 'particular', rotulo: 'Particular' },
          ].map((o) => (
            <TouchableOpacity
              key={o.id}
              style={[globalStyles.mercadoChip, { paddingHorizontal: 14, paddingVertical: 8 }, onde === o.id && globalStyles.mercadoChipAtivo]}
              onPress={() => setOnde(o.id)}
            >
              <Text style={[globalStyles.modalOptionText, onde === o.id && globalStyles.modalOptionTextSelected]}>{o.rotulo}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[globalStyles.buttonRow, { marginTop: 16 }]}>
          <View />
          <View style={globalStyles.rightButtons}>
            <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
              <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[globalStyles.saveButton, marcadas.length === 0 && globalStyles.botaoDesabilitado]}
              onPress={salvar}
              disabled={marcadas.length === 0}
            >
              <Text style={globalStyles.saveButtonText}>
                {marcadas.length > 0 ? `Marcar ${marcadas.length}` : 'Marcar'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </JanelaModal>
  );
}
