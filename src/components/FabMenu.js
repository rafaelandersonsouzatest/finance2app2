import { useState, useEffect } from 'react';
import { View, TouchableOpacity, Text } from 'react-native';
import Animated, {
  ZoomIn,
  ZoomOut,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { useFabPosition } from '../hooks/useFabPosition';
import { colors } from '../styles/colors';

// As opções SÓ EXISTEM enquanto o menu está aberto: fechou, saem da tela de
// verdade — a animação de entrar/sair fica com o Reanimated (`entering`/
// `exiting`), que tira o elemento da árvore no fim. Antes as opções ficavam
// sempre montadas, só encolhidas e invisíveis, e uma animação que parava no
// meio as deixava pequenas no fundo bloqueando o toque nos cards; e as
// animações eram criadas uma vez com o nº de opções inicial — passar de 1
// opção (Cartões/Empréstimos) para 3 (Gastos) quebrava a tela (2026-10-20).
const FabMenuItem = ({ label, onPress, index }) => (
  <Animated.View
    style={globalStyles.fabMenuItemContainer}
    entering={ZoomIn.delay(index * 50).springify().damping(14)}
    exiting={ZoomOut.duration(150)}
  >
    <Text style={globalStyles.fabMenuItemLabel}>{label}</Text>
    <TouchableOpacity
      style={globalStyles.fabMenuItemButton}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <MaterialCommunityIcons name="plus" size={24} color={colors.textOnColor} />
    </TouchableOpacity>
  </Animated.View>
);

export default function FabMenu({ actions }) {
  // 🔹 `globalStyles.fabMenuContainer` tem sua própria fórmula de `bottom`,
  // fixa e sem considerar safe area — uma 3ª implementação independente da
  // mesma lógica que `TelaPadrao.js`/`CategoriasManager.js` já centralizaram
  // em `useFabPosition`. Sobrepomos aqui em vez de editar o estilo estático.
  const fabPosition = useFabPosition();
  const [isOpen, setIsOpen] = useState(false);

  // Giro do "+" (vira "x" aberto). Sempre acompanha `isOpen`: mesmo que uma
  // animação seja interrompida, o próximo render manda para o valor certo.
  const giro = useSharedValue(0);
  useEffect(() => {
    giro.value = withSpring(isOpen ? 1 : 0, { damping: 12 });
  }, [isOpen]);
  const estiloGiro = useAnimatedStyle(() => ({
    transform: [{ rotate: `${giro.value * 45}deg` }],
  }));

  return (
    <View style={[globalStyles.fabMenuContainer, fabPosition]} pointerEvents="box-none">
      <View style={globalStyles.fabItemsWrapper} pointerEvents="box-none">
        {isOpen &&
          actions.map((action, index) => (
            <FabMenuItem
              key={action.name}
              index={index}
              label={action.label}
              onPress={() => {
                setIsOpen(false);
                action.onPress();
              }}
            />
          ))}
      </View>

      {/* Botão principal renderizado DEPOIS para ficar por cima */}
      <TouchableOpacity
        style={globalStyles.fabPrimary}
        onPress={() => setIsOpen((aberto) => !aberto)}
        activeOpacity={1}
      >
        <Animated.View style={estiloGiro}>
          <MaterialCommunityIcons name="plus" size={30} color={colors.textOnColor} />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}
