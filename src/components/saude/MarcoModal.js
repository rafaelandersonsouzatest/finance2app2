import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { ESTADOS_MARCO, registroDoMarco } from '../../utils/desenvolvimento';

// Marcar um marco do desenvolvimento (1.20.15): "Já faz" (desde quando —
// pode ser data antiga, ou "não lembro") ou "Ainda não". Mostra como observar,
// do jeito da caderneta. `aoSalvar(registro | null)` — null desmarca.
export default function MarcoModal({ visivel, marco, hoje, dataNascimento, ocupado = false, aoSalvar, aoFechar, onDismiss }) {
  const [estado, setEstado] = useState(null);
  const [data, setData] = useState('');
  const [semData, setSemData] = useState(false);

  useEffect(() => {
    if (!visivel) return;
    const r = marco?.registro;
    setEstado(r?.estado || null);
    setData(formatarDataParaExibicao(r?.data || hoje));
    setSemData(r?.estado === 'faz' && !r?.data);
  }, [visivel]);

  const dataIso = estado === 'faz' && !semData && data ? normalizarParaISO(data) : null;
  const dataForaDoLimite = !!dataIso && (dataIso > hoje || (!!dataNascimento && dataIso < dataNascimento));
  const pronto = !!estado && !dataForaDoLimite && !ocupado;
  const salvar = () => pronto && aoSalvar(registroDoMarco(estado, dataIso));

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={[globalStyles.modalTitle, { flex: 1 }]} numberOfLines={3}>
            {marco?.nome}
          </Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {marco?.registro ? (
                <TouchableOpacity style={globalStyles.deleteButton} onPress={() => !ocupado && aoSalvar(null)}>
                  <Text style={globalStyles.deleteButtonText}>Desmarcar</Text>
                </TouchableOpacity>
              ) : (
                <View />
              )}
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]} onPress={salvar} disabled={!pronto}>
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.label}>Como observar</Text>
          <Text style={globalStyles.helperText}>{marco?.como}</Text>

          <Text style={[globalStyles.label, { marginTop: 16 }]}>Já faz isso?</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {ESTADOS_MARCO.map((o) => {
              const ativo = estado === o.id;
              return (
                <TouchableOpacity
                  key={o.id}
                  style={[globalStyles.mercadoChip, { flex: 1, alignItems: 'center', paddingVertical: 10 }, ativo && globalStyles.mercadoChipAtivo]}
                  onPress={() => setEstado(o.id)}
                >
                  <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{o.rotulo}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {estado === 'faz' && (
            <>
              <Text style={[globalStyles.label, { marginTop: 16 }]}>Desde quando?</Text>
              {!semData && <SeletorData value={data} onChangeText={setData} />}
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }} onPress={() => setSemData((s) => !s)}>
                <MaterialCommunityIcons
                  name={semData ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={22}
                  color={semData ? colors.primary : colors.textSecondary}
                  style={{ marginRight: 8 }}
                />
                <Text style={globalStyles.listItemTitle}>Não lembro quando</Text>
              </TouchableOpacity>
              {dataForaDoLimite && <Text style={globalStyles.fichaAviso}>A data tem que ser entre o nascimento e hoje.</Text>}
            </>
          )}
          {estado === 'naoFaz' && (
            <Text style={[globalStyles.helperText, { marginTop: 12 }]}>
              Tudo bem: cada criança tem seu ritmo dentro da fase. Se a fase terminar e ainda não fizer, a caderneta orienta conversar com o pediatra.
            </Text>
          )}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
