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

// Linha do topo de todas as telas com cabeçalho (tela inicial e Finanças).
//   - Tela inicial (destaque): avatar (abre a Conta) + "Olá 👋 / Nome" (só
//     texto) e os ícones em botões quadrados.
//   - Finanças (mostrarInicio + nomeModulo): ⌂ (volta à tela inicial) +
//     "Finanças" (só texto, para não confundir com o ⌂) e os ícones pequenos.
// Os ícones são SEMPRE os mesmos e na mesma ordem — 👁 olho, 📅 agenda,
// 🔔 avisos, ⚙️ configurações (padrão pedido pelo usuário, 2026-10-21) —
// porque saem da mesma lista (`ICONES`) nas duas versões. A ⚙️ abre o Menu do
// Usuário (até 2026-10-20 ele abria tocando no nome). Antes esta linha ficava
// dentro do TelaPadrao (ver SPRINT3_DISCOVERY.md seção 6).
// Dados só de contextos globais (perfil, menu, pendências) — nenhum hook de
// dados próprio (ARQUITETURA.md seção 19).
export default function CabecalhoUsuario({ mostrarInicio = false, nomeModulo, destaque = false }) {
  const navigation = useNavigation();
  const { profile } = useAuth();
  const { open: abrirMenuUsuario } = useUserMenu();
  const { convitesPendentes, propostasPendentes, despesasComValorSemDestino } = useDivisaoDespesaContext();
  // Tudo que precisa de uma decisão do usuário sobre divisão de despesa
  // (seção 11.3): convite recebido, proposta de alteração recebida, ou valor
  // "sem destino" de um cancelamento anterior ainda não resolvido.
  const totalPendencias =
    convitesPendentes.length + propostasPendentes.length + despesasComValorSemDestino.length;

  const ir = (rota) => () => {
    vibrarLeve();
    navigation.navigate(rota);
  };

  // A ordem desta lista é a ordem na tela, em todas as telas.
  const ICONES = [
    { chave: 'olho' },
    { chave: 'agenda', icone: 'calendar-month-outline', rotulo: 'Agenda', aoTocar: ir('AgendaFinanceira') },
    { chave: 'avisos', icone: 'bell-outline', rotulo: 'Avisos', aoTocar: ir('CentralAvisos'), contador: totalPendencias },
    {
      chave: 'config',
      icone: 'cog-outline',
      rotulo: 'Configurações',
      aoTocar: () => {
        vibrarLeve();
        abrirMenuUsuario();
      },
    },
  ];

  // Tela inicial: ícone 16 dentro do botão quadrado de 30; Finanças: 20.
  const tamanho = destaque ? 16 : 20;
  const estiloBotao = destaque ? globalStyles.cabecalhoDestaqueBotao : { marginLeft: 12, padding: 2 };
  const corIcone = destaque ? colors.textPrimary : colors.textSecondary;

  const icones = ICONES.map((item) =>
    item.chave === 'olho' ? (
      <ToggleVisibilidade key={item.chave} size={tamanho} style={estiloBotao} />
    ) : (
      <TouchableOpacity key={item.chave} onPress={item.aoTocar} style={estiloBotao} accessibilityLabel={item.rotulo}>
        <MaterialCommunityIcons name={item.icone} size={tamanho} color={corIcone} />
        {item.contador !== undefined && <Contador total={item.contador} />}
      </TouchableOpacity>
    )
  );

  if (destaque) {
    return (
      <View style={globalStyles.cabecalhoDestaque}>
        {/* Só o avatar leva à Conta; a saudação é só texto (tocar no nome
            sem querer abria a Conta — decisão do usuário, 2026-10-21). */}
        <View style={globalStyles.cabecalhoDestaqueIdentidade}>
          <TouchableOpacity onPress={ir('Conta')} accessibilityLabel="Abrir minha conta">
            <AvatarRenderer avatar={profile?.avatarUrl} nome={getNomeExibicao(profile)} tamanho={52} />
          </TouchableOpacity>
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={globalStyles.cabecalhoDestaqueSaudacao}>Olá 👋</Text>
            <Text style={globalStyles.cabecalhoDestaqueNome} numberOfLines={1}>
              {getNomeExibicao(profile)}
            </Text>
          </View>
        </View>
        {icones}
      </View>
    );
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
      {mostrarInicio && (
        // Botão quadrado na cor do app, para ter cara de botão (cinza como os
        // outros ícones passava despercebido — usuário, 2026-10-21).
        <TouchableOpacity onPress={ir('Inicio')} style={globalStyles.botaoInicio} accessibilityLabel="Voltar ao início">
          <MaterialCommunityIcons name="home-outline" size={18} color={colors.primary} />
        </TouchableOpacity>
      )}

      {/* Nome do módulo — só texto (o ⌂ é que volta ao início). Ocupa o espaço
          que empurra os ícones à direita. */}
      <Text style={globalStyles.cabecalhoModuloNome} numberOfLines={1}>
        {nomeModulo || ''}
      </Text>

      {icones}
    </View>
  );
}
