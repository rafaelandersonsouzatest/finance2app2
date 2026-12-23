import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve } from '../utils/haptics';
import { useAuth } from '../auth/useAuth';
import { useUserMenu } from '../contexts/UserMenuContext';
import { useDivisaoDespesaContext } from '../contexts/DivisaoDespesaContext';
import { useAvisos } from '../hooks/useAvisos';
import { useLembretes } from '../contexts/LembretesContext';
import { getNomeExibicao } from '../utils/perfil';
import AvatarRenderer from './AvatarRenderer';
import ToggleVisibilidade from './ToggleVisibilidade';

// Bolinha vermelha com o número de pendências, no canto do sino.
function Contador({ total }) {
  if (!(total > 0)) return null;
  return (
    <View style={globalStyles.contadorPendencias}>
      <Text style={globalStyles.contadorPendenciasTexto}>{total > 9 ? '9+' : total}</Text>
    </View>
  );
}

// Linha do topo de todas as telas com cabeçalho (tela inicial e Finanças).
//   - Tela inicial (destaque): avatar (abre a Conta) + "Olá 👋 / Nome" (só
//     texto) e os ícones.
//   - Finanças (mostrarInicio + nomeModulo): ⌂ (volta à tela inicial) +
//     "Finanças" (só texto, para não confundir com o ⌂) e os ícones. Todos no
//     mesmo botão quadrado com bordinha (globalStyles.cabecalhoBotao).
// Os ícones são SEMPRE os mesmos e na mesma ordem — 👁 olho, 📅 agenda,
// 🔔 avisos, ⚙️ configurações (padrão pedido pelo usuário, 2026-10-21) —
// porque saem da mesma lista (`ICONES`) nas duas versões. A ⚙️ abre o Menu do
// Usuário (até 2026-10-20 ele abria tocando no nome). Antes esta linha ficava
// dentro do TelaPadrao (ver SPRINT3_DISCOVERY.md seção 6).
// Dados só de contextos globais (perfil, menu, pendências) — nenhum hook de
// dados próprio (ARQUITETURA.md seção 19), fora o useAvisos (1.21.5, pequeno).
// Os ícones da direita, sozinhos (1.24.4): usados também no cabeçalho dos outros módulos
// (components/CabecalhoDoModulo.js) — lá só 🔔 e ⚙️ (o 👁 esconde valores, coisa de Finanças, e o
// 📅 é a Agenda de Finanças).
export function IconesDoCabecalho({ modulo = false }) {
  return <CabecalhoUsuario apenasIcones modulo={modulo} />;
}

export default function CabecalhoUsuario({ mostrarInicio = false, nomeModulo, destaque = false, apenasIcones = false, modulo = false }) {
  const navigation = useNavigation();
  const { profile } = useAuth();
  const { open: abrirMenuUsuario } = useUserMenu();
  const { convitesPendentes, propostasPendentes, despesasComValorSemDestino } = useDivisaoDespesaContext();
  // Tudo que precisa de uma decisão do usuário sobre divisão de despesa
  // (seção 11.3): convite recebido, proposta de alteração recebida, ou valor
  // "sem destino" de um cancelamento anterior ainda não resolvido.
  // 1.21.5: + avisos guardados (correção das datas do cartão). Exceção à regra
  // "só contextos globais": useAvisos é um listener pequeno (poucos documentos),
  // não um hook de dados financeiros.
  const { avisos } = useAvisos();
  // 1.22.1 (decisão do usuário): consultas e exames de HOJE contam no sino
  // (os de amanhã só aparecem na Central). Vêm do LembretesContext.
  // 1.23.7 (decisão do usuário): + contas não pagas vencidas ou que vencem hoje.
  const { saudeHoje, vacinasParticulares, contasNoSino } = useLembretes();
  const totalPendencias =
    convitesPendentes.length +
    propostasPendentes.length +
    despesasComValorSemDestino.length +
    avisos.length +
    saudeHoje.length +
    vacinasParticulares.length +
    contasNoSino.length;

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

  // Mesmo botão em todas as telas: quadrado de 30 com bordinha e ícone de 16
  // (padronizado pelo usuário, 2026-10-21).
  const tamanho = 16;
  const estiloBotao = globalStyles.cabecalhoBotao;
  const corIcone = colors.textPrimary;

  const icones = ICONES.filter((item) => !modulo || item.chave === 'avisos' || item.chave === 'config').map((item) =>
    item.chave === 'olho' ? (
      <ToggleVisibilidade key={item.chave} size={tamanho} style={estiloBotao} />
    ) : (
      <TouchableOpacity key={item.chave} onPress={item.aoTocar} style={estiloBotao} accessibilityLabel={item.rotulo}>
        <MaterialCommunityIcons name={item.icone} size={tamanho} color={corIcone} />
        {item.contador !== undefined && <Contador total={item.contador} />}
      </TouchableOpacity>
    )
  );

  if (apenasIcones) return <View style={{ flexDirection: 'row', alignItems: 'center' }}>{icones}</View>;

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
        // "‹ ⌂" dentro do mesmo botão dos outros ícones, na cor do app — cinza
        // e solto passava despercebido (usuário, 2026-10-21).
        <TouchableOpacity
          onPress={ir('Inicio')}
          style={[globalStyles.cabecalhoBotao, globalStyles.botaoInicio]}
          accessibilityLabel="Voltar ao início"
        >
          <MaterialCommunityIcons name="chevron-left" size={tamanho} color={colors.primary} />
          <MaterialCommunityIcons name="home-outline" size={tamanho} color={colors.primary} />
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
