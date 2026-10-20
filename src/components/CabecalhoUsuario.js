import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { useAuth } from '../auth/useAuth';
import { useUserMenu } from '../contexts/UserMenuContext';
import { useDivisaoDespesaContext } from '../contexts/DivisaoDespesaContext';
import { getNomeExibicao } from '../utils/perfil';

// Linha de identidade do topo: "Olá, Nome ▼" (abre o Menu do Usuário) +
// atalhos para a Central de Avisos e a Agenda Financeira (ver
// SPRINT3_DISCOVERY.md seção 6). Antes ficava dentro do TelaPadrao; virou
// componente para a tela inicial (InicioScreen) usar a mesma (2026-10-20).
//   - mostrarInicio: botão "⌂" que volta à tela inicial dos módulos (telas
//     de Finanças);
//   - mostrarAgenda: atalho da Agenda Financeira (é de Finanças — some na
//     tela inicial).
// Dados só de contextos globais (perfil, menu, pendências) — nenhum hook de
// dados próprio (ARQUITETURA.md seção 19).
export default function CabecalhoUsuario({ mostrarInicio = false, mostrarAgenda = true }) {
  const navigation = useNavigation();
  const { profile } = useAuth();
  const { open: abrirMenuUsuario } = useUserMenu();
  const { convitesPendentes, propostasPendentes, despesasComValorSemDestino } = useDivisaoDespesaContext();
  // Tudo que precisa de uma decisão do usuário sobre divisão de despesa
  // (seção 11.3): convite recebido, proposta de alteração recebida, ou valor
  // "sem destino" de um cancelamento anterior ainda não resolvido.
  const totalPendencias =
    convitesPendentes.length + propostasPendentes.length + despesasComValorSemDestino.length;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
      {mostrarInicio && (
        <TouchableOpacity
          onPress={() => {
            vibrarLeve();
            navigation.navigate('Inicio');
          }}
          style={{ marginRight: 10, padding: 2 }}
          accessibilityLabel="Voltar ao início"
        >
          <MaterialCommunityIcons name="home-outline" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        onPress={() => {
          vibrarLeve();
          abrirMenuUsuario();
        }}
        style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
      >
        <MaterialCommunityIcons
          name="account-circle-outline"
          size={16}
          color={colors.textSecondary}
          style={{ marginRight: 4 }}
        />
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          Olá, {getNomeExibicao(profile)}
        </Text>
        <MaterialCommunityIcons
          name="chevron-down"
          size={16}
          color={colors.textSecondary}
          style={{ marginLeft: 2 }}
        />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => {
          vibrarLeve();
          navigation.navigate('CentralAvisos');
        }}
        style={{ marginLeft: 12, padding: 2 }}
      >
        <MaterialCommunityIcons name="bell-outline" size={20} color={colors.textSecondary} />
        {totalPendencias > 0 && (
          <View
            style={{
              position: 'absolute',
              top: -2,
              right: -4,
              minWidth: 14,
              height: 14,
              borderRadius: 7,
              paddingHorizontal: 2,
              backgroundColor: colors.error,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: colors.textOnColor, fontSize: 9, fontWeight: '700' }}>
              {totalPendencias > 9 ? '9+' : totalPendencias}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {mostrarAgenda && (
        <TouchableOpacity
          onPress={() => {
            vibrarLeve();
            navigation.navigate('AgendaFinanceira');
          }}
          style={{ marginLeft: 12, padding: 2 }}
        >
          <MaterialCommunityIcons name="calendar-month-outline" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );
}
