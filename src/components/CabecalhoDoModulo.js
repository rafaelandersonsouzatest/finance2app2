import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import CabecalhoUsuario from './CabecalhoUsuario';

// Cabeçalho único das telas da pilha (1.25.0, padrão dos apps grandes — decisão
// do usuário). Um componente, dois tipos:
//   - "principal" (tela principal de um módulo): a MESMA linha de Finanças
//     (CabecalhoUsuario): ‹⌂ + nome do módulo + botões do módulo + 🔔 ⚙️.
//   - "interna" (telas de dentro): ‹ (volta uma tela) + título + os botões
//     daquela tela (no máximo 2–3), sem 🔔 ⚙️.
// Desenhado por nós (opção `header` do navegador), não pelo cabeçalho nativo:
// o nativo cortava a bolinha do 🔔 (1.24.4) e cada sistema o desenha de um
// jeito. Fica fora da rolagem e já começa abaixo da faixa da hora/bateria, então
// nenhuma tela precisa cuidar disso. O gesto de voltar do iPhone continua.
// Uso no MainStack: options={opcoesDoModulo('Mercado', 'mercado')} para a
// principal; as internas só dão `title` (e `headerRight`, por setOptions, para
// os botões da tela, dentro de <BotoesDaTela>, no botão quadrado cabecalhoBotao).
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

// Botões da direita de uma tela (lado a lado, no botão quadrado).
export function BotoesDaTela({ children }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center' }}>{children}</View>;
}

export function CabecalhoDaTela({ navigation, options, back }) {
  const insets = useSafeAreaInsets();
  const direita = options.headerRight ? options.headerRight({ tintColor: colors.textPrimary }) : null;
  return (
    <View style={[globalStyles.cabecalhoTela, { paddingTop: insets.top + 11 }]}>
      {options.cabecalho === 'principal' ? (
        <CabecalhoUsuario mostrarInicio nomeModulo={options.title} modulo recurso={options.recurso} acoes={direita} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          {(!!back || navigation.canGoBack()) && <BotaoVoltar />}
          <Text style={globalStyles.cabecalhoModuloNome} numberOfLines={1}>
            {options.title || ''}
          </Text>
          {direita}
        </View>
      )}
    </View>
  );
}

// `acoes`: botões do módulo (ficam antes do 🔔 ⚙️). Uma tela principal que
// troca os botões por setOptions (Hábitos) passa `headerRight` — mesmo lugar.
export const opcoesDoModulo = (titulo, recurso = null, acoes = null) => ({
  title: titulo,
  cabecalho: 'principal',
  recurso,
  ...(acoes ? { headerRight: acoes } : {}),
});
