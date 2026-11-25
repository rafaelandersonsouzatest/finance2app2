import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';

// Gestação (1.19.0): registrar ou mudar a data prevista do parto. Com ela, o
// app calcula as semanas e mostra as vacinas da gestação na hora certa.
// `aoSalvar(dppISO)`.
export default function GestacaoModal({ visivel, dppAtual, aoSalvar, aoFechar, onDismiss }) {
  const [dpp, setDpp] = useState('');

  useEffect(() => {
    if (!visivel) return;
    setDpp(formatarDataParaExibicao(dppAtual || normalizarParaISO(new Date())));
  }, [visivel]);

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss} fecharAoTocarFora={false}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{dppAtual ? 'Data prevista do parto' : 'Registrar gestação'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Text style={globalStyles.helperText}>
          A data prevista do parto está no cartão do pré-natal ou no ultrassom. Com ela, o app calcula as semanas de
          gestação e mostra as vacinas da gestação na hora certa.
        </Text>
        <Text style={[globalStyles.label, { marginTop: 16 }]}>Data prevista do parto</Text>
        <SeletorData value={dpp} onChangeText={setDpp} />
        <View style={[globalStyles.buttonRow, { marginTop: 20 }]}>
          <View />
          <View style={globalStyles.rightButtons}>
            <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
              <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={globalStyles.saveButton} onPress={() => aoSalvar(normalizarParaISO(dpp))}>
              <Text style={globalStyles.saveButtonText}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </JanelaModal>
  );
}
