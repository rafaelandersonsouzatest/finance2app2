import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';

// Vacinas (1.19.0): vacina fora do calendário (viagem, raiva...) — nome livre,
// data opcional e onde. `outra` vazia = nova. `aoSalvar({ id?, nome, data, onde })`.
// 1.20.25: `outra` só com nome (sem id) = nova dose dessa vacina ("+ Registrar"
// no cartão dela) — o nome já vem preenchido.
export default function OutraVacinaModal({ visivel, outra, aoSalvar, aoExcluir, aoFechar, onDismiss }) {
  const [nome, setNome] = useState('');
  const [data, setData] = useState('');
  const [semData, setSemData] = useState(false);
  const [onde, setOnde] = useState(null);
  const editando = !!outra?.id;

  useEffect(() => {
    if (!visivel) return;
    setNome(outra?.nome || '');
    setData(formatarDataParaExibicao(outra?.data || normalizarParaISO(new Date())));
    setSemData(editando && !outra.data);
    setOnde(outra?.onde || null);
  }, [visivel]);

  const pronto = !!nome.trim();
  const salvar = () =>
    pronto && aoSalvar({ id: outra?.id, nome, data: semData ? null : normalizarParaISO(data), onde });

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{editando ? 'Editar vacina' : outra?.nome ? 'Nova dose' : 'Outra vacina'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {editando ? (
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
                <TouchableOpacity
                  style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]}
                  onPress={salvar}
                  disabled={!pronto}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.label}>Qual vacina?</Text>
          <TextInput
            style={globalStyles.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex: Raiva, Febre tifoide"
            placeholderTextColor={colors.textSecondary}
          />
          <Text style={[globalStyles.label, { marginTop: 16 }]}>Quando?</Text>
          {!semData && <SeletorData value={data} onChangeText={setData} />}
          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}
            onPress={() => setSemData((s) => !s)}
          >
            <MaterialCommunityIcons
              name={semData ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={22}
              color={semData ? colors.primary : colors.textSecondary}
              style={{ marginRight: 8 }}
            />
            <Text style={globalStyles.listItemTitle}>Não lembro a data</Text>
          </TouchableOpacity>
          <Text style={[globalStyles.label, { marginTop: 12 }]}>Onde?</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              { id: 'sus', rotulo: 'SUS' },
              { id: 'particular', rotulo: 'Particular' },
            ].map((o) => (
              <TouchableOpacity
                key={o.id}
                style={[globalStyles.mercadoChip, { paddingHorizontal: 14, paddingVertical: 8 }, onde === o.id && globalStyles.mercadoChipAtivo]}
                onPress={() => setOnde(onde === o.id ? null : o.id)}
              >
                <Text style={[globalStyles.modalOptionText, onde === o.id && globalStyles.modalOptionTextSelected]}>{o.rotulo}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
