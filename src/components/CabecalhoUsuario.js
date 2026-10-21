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

// Linha do topo. Tela inicial: avatar (abre a Conta) + "Olá 👋 / Nome" (só
// texto) + olho, ⚙️ e sino. Finanças: ⌂ (volta à tela inicial) + "Finanças" (só
// texto) + sino, agenda, olho e ⚙️, sem saudação. A ⚙️ abre o Menu do Usuário
// (configurações) — até 2026-10-20 ele abria tocando no nome. Ver
// SPRINT3_DISCOVERY.md seção 6. Antes ficava dentro do TelaPadrao; virou
// componente para a tela inicial (InicioScreen) usar a mesma (2026-10-20).
//   - mostrarInicio: botão "⌂" que volta à tela inicial dos módulos (telas
//     de Finanças);
//   - nomeModulo: nome do módulo ao lado do ⌂ (só texto);
//   - mostrarOlho: olho de ocultar valores ao lado da ⚙️;
//   - mostrarAgenda: atalho da Agenda Financeira (é de Finanças — some na
//     tela inicial);
//   - destaque: versão grande da tela inicial — avatar, "Olá 👋" + nome em
//     destaque e, em botões quadrados, o olho (ocultar valores), a engrenagem
//     e o sino (2026-10-20).
// Dados só de contextos globais (perfil, menu, pendências) — nenhum hook de
// dados próprio (ARQUITETURA.md seção 19).
export default function CabecalhoUsuario({
  mostrarInicio = false,
  mostrarAgenda = true,
  mostrarOlho = false,
  nomeModulo,
  destaque = false,
}) {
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

      {/* Nome do módulo ao lado do ⌂ — só texto (o ⌂ é que volta ao início),
          para não confundir. Sem "Olá, Nome" aqui: a saudação já está na tela
          inicial (decisões do usuário, 2026-10-21). Ocupa o espaço que
          empurra os ícones à direita. */}
      <Text style={globalStyles.cabecalhoModuloNome} numberOfLines={1}>
        {nomeModulo || ''}
      </Text>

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

      {/* Olho de mostrar/ocultar valores, ao lado da ⚙️ (como na tela inicial). */}
      {mostrarOlho && <ToggleVisibilidade size={20} style={{ marginLeft: 12, padding: 2 }} />}

      <TouchableOpacity onPress={abrirMenu} style={{ marginLeft: 12, padding: 2 }} accessibilityLabel="Configurações">
        <MaterialCommunityIcons name="cog-outline" size={20} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}
