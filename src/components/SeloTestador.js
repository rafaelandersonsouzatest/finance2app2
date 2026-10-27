import { View, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../auth/useAuth';
import { mostrarSeloTestador } from '../config/recursosEmTeste';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';

// Selo "Teste" nos lugares que só o testador acessa (pedido do usuário,
// 2026-10-26: fica fácil saber o que testar). Aparece só para o testador e só
// enquanto o recurso está em config/recursosEmTeste.js — liberou para todos,
// o selo some sem mexer aqui. `style`: posição (ex.: canto do card).
export default function SeloTestador({ recurso, style }) {
  const { profile } = useAuth();
  if (!mostrarSeloTestador(recurso, profile)) return null;
  return (
    <View
      style={[globalStyles.seloTestador, { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 2 }, style]}
      accessibilityLabel="Em teste: só testadores veem"
    >
      <MaterialCommunityIcons name="flask-outline" size={12} color={colors.primary} />
      <Text style={globalStyles.seloTestadorTexto}>Teste</Text>
    </View>
  );
}
