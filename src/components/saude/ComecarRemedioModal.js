import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import SeletorHora from '../SeletorHora';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { horarioMaisPerto, horariosAPartirDe, textoHorarios, verbos } from '../../utils/remedios';

// "Comecei" (1.23.0, regra do usuário): a hora da 1ª dose (hoje) marca o
// início — é dela que conta o fim do tratamento. Se não bate com os horários
// (mais de 30 min), a pessoa escolhe: seguir a partir dela ou manter.
// `aoConfirmar(quando: Date, seguir: bool)`.
const agoraHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function ComecarRemedioModal({ visivel, remedio, proprio = true, aoConfirmar, aoFechar, onDismiss }) {
  const [hora, setHora] = useState(agoraHHMM);
  useEffect(() => {
    if (visivel) setHora(agoraHHMM());
  }, [visivel]);

  const horarios = remedio?.horarios || [];
  const bate = horarioMaisPerto(horarios, hora);
  const podeSeguir = !!remedio?.intervalo;
  const quando = () => {
    const [h, m] = hora.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
  };

  const botao = (texto, seguir, principal = false) => (
    <TouchableOpacity
      key={texto}
      style={[principal ? globalStyles.botaoPrimarioLargo : globalStyles.botaoContorno, { marginTop: 10, paddingVertical: 12 }]}
      onPress={() => aoConfirmar(quando(), seguir)}
    >
      <Text style={principal ? globalStyles.saveButtonText : globalStyles.botaoContornoTexto}>{texto}</Text>
    </TouchableOpacity>
  );

  let opcoes;
  if (bate || (!horarios.length && !podeSeguir)) opcoes = [botao('Confirmar', false, true)];
  else if (!horarios.length) opcoes = [botao(`Confirmar (${textoHorarios(horariosAPartirDe(hora, remedio.intervalo))})`, true, true)];
  else
    opcoes = [
      podeSeguir && botao(`Seguir a partir de ${hora} (${textoHorarios(horariosAPartirDe(hora, remedio.intervalo))})`, true, true),
      botao(`Manter ${textoHorarios(horarios)}`, false, !podeSeguir),
    ].filter(Boolean);

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss} fecharAoTocarFora={false}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{verbos(proprio).comecei}: {remedio?.nome}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Text style={globalStyles.label}>A 1ª dose foi hoje, às</Text>
        <SeletorHora value={hora} onChange={(h) => h && setHora(h)} semHoraPermitido={false} minutoAMinuto />
        {!bate && horarios.length > 0 && (
          <Text style={[globalStyles.helperText, { marginTop: 10 }]}>
            Não bate com os horários ({textoHorarios(horarios)}). Como fica daqui para a frente?
          </Text>
        )}
        {!horarios.length && !podeSeguir && (
          <Text style={[globalStyles.helperText, { marginTop: 10 }]}>Sem horários, não há aviso: dá para definir em Editar.</Text>
        )}
        {opcoes}
      </View>
    </JanelaModal>
  );
}
