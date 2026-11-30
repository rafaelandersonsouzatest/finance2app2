import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';

// Vacinas (1.20.20, pedido do usuário): dose extra de campanha de uma vacina
// (campanha da pólio, "dose zero" do sarampo, reforço fora do calendário).
// Fica anotada no cartão da vacina, mas não conta no esquema e não muda o que
// o app cobra. `campanha` vazia = nova. `aoSalvar({ id?, data, nome })`.
export default function CampanhaVacinaModal({ visivel, nomeVacina, campanha, aoSalvar, aoExcluir, aoFechar, onDismiss }) {
  const [data, setData] = useState('');
  const [semData, setSemData] = useState(false);
  const [nome, setNome] = useState('');

  useEffect(() => {
    if (!visivel) return;
    setData(formatarDataParaExibicao(campanha?.data || normalizarParaISO(new Date())));
    setSemData(!!campanha && !campanha.data);
    setNome(campanha?.nome || '');
  }, [visivel]);

  const salvar = () => aoSalvar({ id: campanha?.id, data: semData ? null : normalizarParaISO(data), nome });

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={[globalStyles.modalTitle, { flex: 1 }]} numberOfLines={2}>
            {nomeVacina} · dose de campanha
          </Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {campanha ? (
                <TouchableOpacity style={globalStyles.deleteButton} onPress={aoExcluir}>
                  <Text style={globalStyles.deleteButtonText}>Excluir</Text>
                </TouchableOpacity>
              ) : (
                <View />
              )}
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={globalStyles.saveButton} onPress={salvar}>
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.helperText}>
            Dose extra, fora do calendário. Fica anotada no cartão, mas não conta no esquema e não muda o que o app pede.
          </Text>
          <Text style={[globalStyles.label, { marginTop: 16 }]}>Quando?</Text>
          {!semData && <SeletorData value={data} onChangeText={setData} />}
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }} onPress={() => setSemData((s) => !s)}>
            <MaterialCommunityIcons
              name={semData ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={22}
              color={semData ? colors.primary : colors.textSecondary}
              style={{ marginRight: 8 }}
            />
            <Text style={globalStyles.listItemTitle}>Não lembro a data</Text>
          </TouchableOpacity>
          <Text style={[globalStyles.label, { marginTop: 12 }]}>Qual campanha? (opcional)</Text>
          <TextInput
            style={globalStyles.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex: Multivacinação, dose zero"
            placeholderTextColor={colors.textSecondary}
          />
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
