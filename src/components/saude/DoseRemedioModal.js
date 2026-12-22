import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import SeletorHora from '../SeletorHora';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { paraDataHora, verbos } from '../../utils/remedios';
import { normalizarParaISO } from '../../utils/formatarData';

// Uma dose do dia (1.23.0): "Tomei agora", "Tomei às…" (esqueceu de marcar na
// hora — o horário do remédio não muda, só anota quando tomou), "Pulei esta
// dose" e, se já marcada, "Desmarcar". `aoMarcar(marca | null)`:
// { em: 'aaaa-mm-ddThh:mm' } | { pulou: true } | null.
// Dose de um dia que já passou (semana da aba, 1.23.3): sem "agora" — o
// horário escolhido fica no dia da dose, começando no horário previsto.
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function DoseRemedioModal({ visivel, dose, proprio = true, aoMarcar, aoFechar, onDismiss }) {
  const [outra, setOutra] = useState(false);
  const [hora, setHora] = useState(() => hhmm(new Date()));
  const dia = dose?.chave?.slice(0, 10);
  const diaPassado = !!dia && dia < normalizarParaISO(new Date());
  useEffect(() => {
    if (!visivel) return;
    setOutra(false);
    setHora(diaPassado ? dose.hora : hhmm(new Date()));
  }, [visivel]);

  const v = verbos(proprio);
  const botao = (texto, marca, principal = false) => (
    <TouchableOpacity
      style={[principal ? globalStyles.botaoPrimarioLargo : globalStyles.botaoContorno, { marginTop: 10, paddingVertical: 12 }]}
      onPress={() => aoMarcar(marca)}
    >
      <Text style={principal ? globalStyles.saveButtonText : globalStyles.botaoContornoTexto}>{texto}</Text>
    </TouchableOpacity>
  );
  const agora = new Date();

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss} fecharAoTocarFora={false}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>
            {dose?.remedio?.nome} · {dose?.hora}
          </Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        {!!dose?.remedio?.dose && <Text style={globalStyles.listItemSubtitle}>{dose.remedio.dose}</Text>}

        {outra ? (
          <>
            <Text style={globalStyles.label}>Tomou às</Text>
            <SeletorHora value={hora} onChange={(h) => h && setHora(h)} semHoraPermitido={false} minutoAMinuto />
            {botao('Salvar', { em: `${dia}T${hora}` }, true)}
          </>
        ) : (
          <>
            {diaPassado ? (
              botao(`${v.tomei} às ${dose.hora}`, { em: dose.chave }, true)
            ) : (
              botao(`${v.tomei} agora`, { em: paraDataHora(agora) }, true)
            )}
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 10, paddingVertical: 12 }]}
              onPress={() => setOutra(true)}
            >
              <Text style={globalStyles.botaoContornoTexto}>{v.tomei} em outro horário</Text>
            </TouchableOpacity>
            {botao(`${v.pulei} esta dose`, { pulou: true })}
            {!!dose?.marca && botao('Desmarcar', null)}
          </>
        )}
      </View>
    </JanelaModal>
  );
}

