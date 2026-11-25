import { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import JanelaModal from './JanelaModal';
import { Roda } from './SeletorData';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';

// Hora opcional ("14:30" ou '') numa roleta igual à da data (2026-11-25):
// antes era digitada e "14" ou "930" davam hora inválida. Minutos de 5 em 5;
// "Sem hora" limpa. Mesmo visual do SeletorData, para os dois ficarem
// alinhados lado a lado.
const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTOS = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
const HORA_PADRAO = { h: 8, m: 0 };

// "14:32" → índices das rodas (minuto arredondado para o múltiplo de 5 mais perto).
function lerHora(valor) {
  const m = /^(\d{2}):(\d{2})$/.exec(valor || '');
  if (!m) return HORA_PADRAO;
  return { h: Math.min(Number(m[1]), 23), m: Math.min(Math.round(Number(m[2]) / 5), 11) };
}

export default function SeletorHora({ value, onChange, rotuloVazio = 'Sem hora' }) {
  const [aberto, setAberto] = useState(false);
  const [temp, setTemp] = useState(HORA_PADRAO);

  const abrir = () => {
    setTemp(lerHora(value));
    setAberto(true);
  };
  const escolher = (valor) => {
    onChange?.(valor);
    setAberto(false);
  };

  return (
    <View style={globalStyles.dataContainer}>
      <TouchableOpacity style={globalStyles.dataButton} onPress={abrir}>
        <MaterialCommunityIcons name="clock-outline" size={22} color={colors.primary} style={globalStyles.dataIcon} />
        <Text style={value ? globalStyles.dataValue : globalStyles.dataValueVazio}>{value || rotuloVazio}</Text>
      </TouchableOpacity>

      <JanelaModal
        posicao="centro"
        visivel={aberto}
        aoFechar={() => setAberto(false)}
        estiloFundo={globalStyles.dataModalOverlay}
      >
        <View style={[globalStyles.dataModalBox, { alignSelf: 'stretch' }]}>
          <Text style={globalStyles.seletorHoraTitulo}>
            Selecione a hora
          </Text>

          <View style={{ position: 'relative', overflow: 'hidden' }}>
            <LinearGradient
              colors={[colors.background, colors.background + 'CC', colors.background + '00']}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 60, zIndex: 3 }}
              pointerEvents="none"
            />
            <View style={globalStyles.scrollCenterLine} />
            <View style={globalStyles.datePickerRow}>
              <Roda itens={HORAS} indice={temp.h} onMudar={(i) => setTemp((t) => ({ ...t, h: i }))} />
              <Text style={globalStyles.seletorHoraSeparador}>:</Text>
              <Roda itens={MINUTOS} indice={temp.m} onMudar={(i) => setTemp((t) => ({ ...t, m: i }))} />
            </View>
            <LinearGradient
              colors={[colors.background + '00', colors.background + 'CC', colors.background]}
              style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, zIndex: 3 }}
              pointerEvents="none"
            />
          </View>

          <View style={[globalStyles.modalButtons, { justifyContent: 'space-between' }]}>
            <TouchableOpacity onPress={() => escolher('')}>
              <Text style={globalStyles.cancelButtonText}>{rotuloVazio}</Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity onPress={() => setAberto(false)}>
                <Text style={[globalStyles.cancelButtonText, { marginRight: 20 }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => escolher(`${HORAS[temp.h]}:${MINUTOS[temp.m]}`)}>
                <Text style={globalStyles.confirmButtonText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </JanelaModal>
    </View>
  );
}
