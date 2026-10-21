import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve } from '../utils/haptics';
import { useAuth } from '../auth/useAuth';
import { useUserMenu } from '../contexts/UserMenuContext';
import { useDivisaoDespesaContext } from '../contexts/DivisaoDespesaContext';
import { getNomeExibicao } from '../utils/perfil';
import AvatarRenderer from './AvatarRenderer';
import ToggleVisibilidade from './ToggleVisibilidade';

// Bolinha vermelha com o número de pendências, no canto do sino.
function Contador({ total }) {
  if (!(total > 0)) return null;
  return (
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
        {total > 9 ? '9+' : total}
      </Text>
    </View>
  );
}

// Linha de identidade do topo: "Olá, Nome" (na tela inicial, o avatar abre a Conta) + atalhos
// para a Central de Avisos, a Agenda Financeira e o ⚙️ do Menu do Usuário
// (configurações) — ver SPRINT3_DISCOVERY.md seção 6. Até 2026-10-20 o menu
// abria tocando no nome; agora o nome/avatar leva ao perfil e a engrenagem às
// configurações (padrão dos apps, decisão do usuário). Antes ficava dentro do TelaPadrao; virou
// componente para a tela inicial (InicioScreen) usar a mesma (2026-10-20).
//   - mostrarInicio: botão "⌂" que volta à tela inicial dos módulos (telas
//     de Finanças);
//   - mostrarAgenda: atalho da Agenda Financeira (é de Finanças — some na
//     tela inicial);
//   - destaque: versão grande da tela inicial — avatar, "Olá 👋" + nome em
//     destaque e, em botões quadrados, o olho (ocultar valores), a engrenagem
//     e o sino (2026-10-20).
// Dados só de contextos globais (perfil, menu, pendências) — nenhum hook de
// dados próprio (ARQUITETURA.md seção 19).
export default function CabecalhoUsuario({ mostrarInicio = false, mostrarAgenda = true, destaque = false }) {
  const navigation = useNavigation();
  const { profile } = useAuth();
  const { open: abrirMenuUsuario } = useUserMenu();
  const { convitesPendentes, propostasPendentes, despesasComValorSemDestino } = useDivisaoDespesaContext();
  // Tudo que precisa de uma decisão do usuário sobre divisão de despesa
  // (seção 11.3): convite recebido, proposta de alteração recebida, ou valor
  // "sem destino" de um cancelamento anterior ainda não resolvido.
  const totalPendencias =
    convitesPendentes.length + propostasPendentes.length + despesasComValorSemDestino.length;

  const abrirMenu = () => {
    vibrarLeve();
    abrirMenuUsuario();
  };
  const abrirConta = () => {
    vibrarLeve();
    navigation.navigate('Conta');
  };
  const abrirAvisos = () => {
    vibrarLeve();
    navigation.navigate('CentralAvisos');
  };

  if (destaque) {
    return (
      <View style={globalStyles.cabecalhoDestaque}>
        {/* Só o avatar leva à Conta; a saudação é só texto (tocar no nome
            sem querer abria a Conta — decisão do usuário, 2026-10-21). */}
        <View style={globalStyles.cabecalhoDestaqueIdentidade}>
          <TouchableOpacity onPress={abrirConta} accessibilityLabel="Abrir minha conta">
            <AvatarRenderer avatar={profile?.avatarUrl} nome={getNomeExibicao(profile)} tamanho={52} />
          </TouchableOpacity>
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={globalStyles.cabecalhoDestaqueSaudacao}>Olá 👋</Text>
            <Text style={globalStyles.cabecalhoDestaqueNome} numberOfLines={1}>
              {getNomeExibicao(profile)}
            </Text>
          </View>
        </View>

        {/* Olho de mostrar/ocultar valores (mesmo do topo de Finanças). */}
        <ToggleVisibilidade size={22} style={globalStyles.cabecalhoDestaqueBotao} />

        <TouchableOpacity onPress={abrirMenu} style={globalStyles.cabecalhoDestaqueBotao} accessibilityLabel="Configurações">
          <MaterialCommunityIcons name="cog-outline" size={22} color={colors.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity onPress={abrirAvisos} style={globalStyles.cabecalhoDestaqueBotao} accessibilityLabel="Avisos">
          <MaterialCommunityIcons name="bell-outline" size={22} color={colors.textPrimary} />
          <Contador total={totalPendencias} />
        </TouchableOpacity>
      </View>
    );
  }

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

      {/* Só texto aqui (Finanças): levar à Conta pelo nome ficou só na tela
          inicial — decisão do usuário, 2026-10-20. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        <MaterialCommunityIcons
          name="account-circle-outline"
          size={16}
          color={colors.textSecondary}
          style={{ marginRight: 4 }}
        />
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          Olá, {getNomeExibicao(profile)}
        </Text>
      </View>

      <TouchableOpacity onPress={abrirAvisos} style={{ marginLeft: 12, padding: 2 }}>
        <MaterialCommunityIcons name="bell-outline" size={20} color={colors.textSecondary} />
        <Contador total={totalPendencias} />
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

      <TouchableOpacity onPress={abrirMenu} style={{ marginLeft: 12, padding: 2 }} accessibilityLabel="Configurações">
        <MaterialCommunityIcons name="cog-outline" size={20} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}
