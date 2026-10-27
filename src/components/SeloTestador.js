import { View, Text } from 'react-native';
import { useAuth } from '../auth/useAuth';
import { mostrarSeloTestador } from '../config/recursosEmTeste';
import { globalStyles } from '../styles/globalStyles';

// Selo "Teste" nos lugares que só o testador acessa (pedido do usuário,
// 2026-10-26: fica fácil saber o que testar). Aparece só para o testador e só
// enquanto o recurso está em config/recursosEmTeste.js — liberou para todos,
// o selo some sem mexer aqui. `style`: posição (ex.: canto do card).
export default function SeloTestador({ recurso, style }) {
  const { profile } = useAuth();
  if (!mostrarSeloTestador(recurso, profile)) return null;
  return (
    <View
      style={[globalStyles.seloTestador, { paddingHorizontal: 7, paddingVertical: 2 }, style]}
      accessibilityLabel="Em teste: só testadores veem"
    >
      {/* 🧪: o mesmo desenho do "Modo testador ligado" no Sobre (pedido do usuário). */}
      <Text style={globalStyles.seloTestadorTexto}>🧪 Teste</Text>
    </View>
  );
}
