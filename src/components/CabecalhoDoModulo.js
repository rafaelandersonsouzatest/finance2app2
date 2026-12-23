import { View, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import SeloTestador from './SeloTestador';
import { IconesDoCabecalho } from './CabecalhoUsuario';

// Cabeçalho no padrão do app (1.24.4, pedido do usuário): o mesmo de Finanças
// (CabecalhoUsuario) nos outros módulos, montado no cabeçalho da navegação.
//   - Tela principal de um módulo: ‹⌂ (volta ao início) + nome + os botões do
//     módulo + 🔔 ⚙️ — tudo no botão quadrado com bordinha (cabecalhoBotao).
//   - Telas de dentro: só ‹ (volta uma tela), no mesmo botão quadrado.
// Uso no MainStack: options={opcoesDoModulo('Mercado', 'mercado')}; uma tela
// que muda os botões da direita usa <DireitaDoModulo> para manter 🔔 ⚙️.
export function BotaoInicio() {
  const navigation = useNavigation();
  return (
    <TouchableOpacity
      onPress={() => {
        vibrarLeve();
        navigation.navigate('Inicio');
      }}
      style={[globalStyles.cabecalhoBotao, globalStyles.botaoInicio]}
      accessibilityLabel="Voltar ao início"
    >
      <MaterialCommunityIcons name="chevron-left" size={16} color={colors.primary} />
      <MaterialCommunityIcons name="home-outline" size={16} color={colors.primary} />
    </TouchableOpacity>
  );
}

export function BotaoVoltar() {
  const navigation = useNavigation();
  return (
    <TouchableOpacity
      onPress={() => {
        vibrarLeve();
        navigation.goBack();
      }}
      style={[globalStyles.cabecalhoBotao, globalStyles.botaoVoltar]}
      accessibilityLabel="Voltar"
      hitSlop={8}
    >
      <MaterialCommunityIcons name="chevron-left" size={20} color={colors.textPrimary} />
    </TouchableOpacity>
  );
}

export function DireitaDoModulo({ recurso = null, children = null }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {!!recurso && <SeloTestador recurso={recurso} />}
      {children}
      <IconesDoCabecalho modulo />
    </View>
  );
}

export const opcoesDoModulo = (titulo, recurso = null, acoes = null) => ({
  title: titulo,
  headerLeft: () => <BotaoInicio />,
  headerRight: () => <DireitaDoModulo recurso={recurso}>{acoes ? acoes() : null}</DireitaDoModulo>,
});
