import { View, Text, TouchableOpacity } from 'react-native';
import Animated, { ZoomIn, FadeOut } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { textoChama } from '../../utils/habitos';

// Comemoração de um marco da Chama (7, 30, 100, 365 dias; 4, 12, 26, 52
// semanas), no topo da tela Hábitos (1.24.0). Fica na tela (não é janela) de
// propósito: aparece logo depois de marcar, quando a janela da marcação ainda
// está fechando — duas janelas ao mesmo tempo travam o iPhone (CLAUDE.md).
// Sai da tela ao fechar (entering/exiting), nunca fica escondida montada.
const FRASES = {
  7: 'Primeira semana inteira. O começo é a parte mais difícil!',
  30: 'Um mês seguido: já virou rotina.',
  100: 'Cem dias! Isso já é parte de quem você é.',
  365: 'Um ano inteiro. Que orgulho!',
  4: 'Um mês de semanas completas.',
  12: 'Três meses sem falhar uma semana.',
  26: 'Meio ano de semanas completas!',
  52: 'Um ano inteiro de semanas completas!',
};

export default function ComemoracaoMarco({ marco, nome, aoFechar }) {
  return (
    <Animated.View entering={ZoomIn.springify().damping(14)} exiting={FadeOut} style={[globalStyles.card, globalStyles.habitoMarco, { padding: 16 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <MaterialCommunityIcons name="fire" size={40} color={colors.habitFlame} />
        <View style={{ flex: 1 }}>
          <Text style={globalStyles.habitoMarcoTitulo}>
            {textoChama(marco.n, marco.unidade)} de chama em {nome}!
          </Text>
          <Text style={globalStyles.listItemSubtitle}>{FRASES[marco.n]}</Text>
        </View>
      </View>
      <TouchableOpacity onPress={aoFechar} style={{ alignSelf: 'flex-end', paddingVertical: 6, paddingLeft: 16, marginTop: 4 }}>
        <Text style={globalStyles.inicioBotaoTexto}>Legal!</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}
