import { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
// Rolagem do gesture-handler: quando o arrastar de um módulo começa, a rolagem
// desiste (components/GradeModulos.js).
import { ScrollView } from 'react-native-gesture-handler';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { useVisibility } from '../contexts/VisibilityContext';
import { useProximosEventos } from '../hooks/useEventosFinanceiros';
import { resumoDoMes } from '../utils/resumoInicio';
import CabecalhoUsuario from '../components/CabecalhoUsuario';
import AlertaModal from '../components/AlertaModal';
import { useCorrecaoVencimentoCartao } from '../hooks/useCorrecaoVencimentoCartao';
import { useAuth } from '../auth/useAuth';
import { recursoLiberado } from '../config/recursosEmTeste';
import SeloTestador from '../components/SeloTestador';
import GradeModulos from '../components/GradeModulos';
import { useMembros } from '../hooks/useMembros';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { assinaturaPendenciasSaude, avisoSaudeNovo, consentiuSaude } from '../utils/saude';
import { dicaPendente, comDicaVista, DICA_ORGANIZAR_MODULOS } from '../utils/dicas';

// Tela inicial ("casa") do app de organização pessoal com módulos (ROADMAP.md,
// 2026-10-20): Finanças é o primeiro módulo; Mercado, o segundo (2026-10-26). Saúde e Hábitos aparecem
// como "Em breve" com nome e, ao tocar, uma frase do que vão fazer (um
// "gostinho" — usuário, 2026-10-22); um card sem nome sugere que vem mais.
//
// PRÉVIA (2026-10-20, para o usuário ver e decidir posição/ordem): atalhos
// rápidos e resumo no card de Finanças ("Para hoje" e o destaque "Próximos
// 7 dias" saíram em 2026-10-21: o 📅 do topo já leva à Agenda). É dona dos
// dados que mostra (useProximosEventos — a mesma busca da Central de Avisos);
// os atalhos só pedem para a tela de Finanças abrir o formulário dela
// (hooks/useAtalhoCriacao.js), sem duplicar a criação.
// Organizar (2026-11-15): segurar um módulo liga o modo de organizar e arrasta
// (components/GradeModulos.js); a ordem fica no perfil (`ordemModulos`).
// Módulos funcionando além de Finanças — para todos desde a 1.15.0
// (2026-11-15). Um módulo novo pode entrar em teste antes (só o testador vê):
// é só pôr a chave em config/recursosEmTeste.js.
const MODULOS_ATIVOS = [
  { chave: 'mercado', nome: 'Mercado', icone: 'cart-outline', resumo: 'Listas de compras', rota: 'Mercado' },
  { chave: 'limpeza', nome: 'Limpeza', icone: 'broom', resumo: 'Cômodos e tarefas da casa', rota: 'Limpeza' },
  { chave: 'malas', nome: 'Malas', icone: 'bag-suitcase-outline', resumo: 'O que levar na viagem', rota: 'Malas' },
  { chave: 'saude', nome: 'Saúde', icone: 'heart-pulse', resumo: 'Consultas, exames e vacinas da família', rota: 'Saude' },
  // 1.20.0: aparece sempre (decisão do usuário: quem vê descobre o módulo);
  // sem gestação ativa, a tela convida a começar.
  { chave: 'gestacao', nome: 'Gestação', icone: 'human-pregnant', resumo: 'Semana a semana do bebê', rota: 'Gestacao' },
  // 1.24.0: para todos de uma vez (decisão do usuário).
  { chave: 'habitos', nome: 'Hábitos', icone: 'calendar-check-outline', resumo: 'Metas do dia e a sua chama', rota: 'Habitos' },
];
// Próximos módulos — textos aprovados pelo usuário (2026-10-22).
const MODULOS_EM_BREVE = [
  {
    chave: 'saude',
    nome: 'Saúde',
    icone: 'heart-pulse',
    descricao: 'Consultas, exames, vacinas e remédios da família num só lugar, com lembretes.',
  },
  {
    chave: 'habitos',
    nome: 'Hábitos',
    icone: 'calendar-check-outline',
    descricao:
      'Acompanhe hábitos do dia a dia, como beber água, ler e se exercitar, com metas e a sequência de dias seguidos.',
  },
];
// Cards "Em breve" sem nome (completam a grade e sugerem que vem mais).
const MODULOS_SEM_NOME = 1;

const ATALHOS = [
  { tipo: 'gasto', rotulo: 'Gasto', icone: 'cart-arrow-down', cor: colors.expense, aba: 'Saídas' },
  { tipo: 'entrada', rotulo: 'Entrada', icone: 'cash-plus', cor: colors.income, aba: 'Entradas' },
  { tipo: 'cartao', rotulo: 'Compra', icone: 'credit-card-plus-outline', cor: colors.primary, aba: 'Saídas' },
];

export default function InicioScreen({ navigation }) {
  const { formatValue } = useVisibility();
  const { eventosDoMes, loading } = useProximosEventos();

  const mes = resumoDoMes(eventosDoMes);
  const { profile, atualizarPerfil } = useAuth();
  const modulosAtivos = MODULOS_ATIVOS.filter((m) => recursoLiberado(m.chave, profile));
  // Bolinha no card Saúde: pendência nova desde a última visita ao módulo
  // (regra em utils/saude.js — assinaturaPendenciasSaude).
  const { membros, loading: carregandoMembros } = useMembros();
  const { fichas, loading: carregandoFichas } = useFichasSaude();
  const pontoSaude =
    !carregandoMembros &&
    !carregandoFichas &&
    avisoSaudeNovo(assinaturaPendenciasSaude(membros, fichas, consentiuSaude(profile)), profile);
  // 1.21.4: correção única das parcelas de cartão um mês adiantadas + aviso.
  const { aviso: avisoCorrecao, fecharAviso: fecharAvisoCorrecao } = useCorrecaoVencimentoCartao();
  // Módulo "em breve" tocado: mostra a frase do que ele vai fazer.
  const [previa, setPrevia] = useState(null);
  // Modo de organizar os módulos (segurar um módulo liga; "Pronto" desliga).
  const [organizando, setOrganizando] = useState(false);

  // Saiu da tela: o modo de organizar desliga.
  useFocusEffect(useCallback(() => () => setOrganizando(false), []));

  // Dica "toque e segure um módulo para mudar a ordem": aparece sozinha uma
  // vez (utils/dicas.js) e de novo sempre que a pessoa toca na lâmpada ao
  // lado do título. Some ao tocar em "Entendi" ou ao organizar (já
  // descobriu). `dicaFechada`: esconde na hora, mesmo sem internet (o perfil
  // só muda quando o Firestore confirma).
  const [dicaFechada, setDicaFechada] = useState(false);
  const [dicaAberta, setDicaAberta] = useState(false);
  const dicaAindaPendente = !dicaFechada && dicaPendente(profile, DICA_ORGANIZAR_MODULOS);
  const mostrarDica = (dicaAindaPendente || dicaAberta) && !organizando;
  const fecharDica = () => {
    setDicaAberta(false);
    marcarDicaVista();
  };
  const marcarDicaVista = () => {
    if (!dicaAindaPendente) return;
    setDicaFechada(true);
    atualizarPerfil({ dicasVistas: comDicaVista(profile?.dicasVistas, DICA_ORGANIZAR_MODULOS) }).catch((e) =>
      console.warn('Não foi possível guardar a dica como vista:', e?.message)
    );
  };

  const ligarOrganizar = (ligar) => {
    setOrganizando(ligar);
    if (ligar) fecharDica();
  };

  const salvarOrdem = (chaves) => {
    atualizarPerfil({ ordemModulos: chaves }).catch((e) =>
      console.warn('Não foi possível salvar a ordem dos módulos:', e?.message)
    );
  };

  // Finanças e os módulos funcionando (por enquanto, além de Finanças, só para
  // testador) — todos podem mudar de lugar; o primeiro ocupa a largura toda.
  const modulosDaGrade = [
    {
      chave: 'financas',
      rotulo: 'Finanças',
      aoTocar: () => {
        vibrarLeve();
        navigation.navigate('Tabs');
      },
      conteudo: (destaque) => (
        <>
          <MaterialCommunityIcons name="wallet-outline" size={destaque ? 32 : 28} color={colors.primary} />
          <Text style={globalStyles.moduleCardTitle}>Finanças</Text>
          {!loading && (
            <Text style={globalStyles.moduleCardResumo} numberOfLines={2}>
              {destaque
                ? `A pagar no mês: ${formatValue(mes.aPagar)} · A receber: ${formatValue(mes.aReceber)}`
                : `A pagar: ${formatValue(mes.aPagar)}`}
            </Text>
          )}
        </>
      ),
    },
    ...modulosAtivos.map((modulo) => ({
      chave: modulo.chave,
      rotulo: modulo.nome,
      aoTocar: () => {
        vibrarLeve();
        navigation.navigate(modulo.rota);
      },
      conteudo: (destaque) => (
        <>
          <MaterialCommunityIcons name={modulo.icone} size={destaque ? 32 : 28} color={colors.primary} />
          <Text style={globalStyles.moduleCardTitle}>{modulo.nome}</Text>
          <Text style={globalStyles.moduleCardResumo} numberOfLines={2}>{modulo.resumo}</Text>
          {modulo.chave === 'saude' && pontoSaude && <View style={globalStyles.pontoPendenteInicio} />}
          <SeloTestador recurso={modulo.chave} style={{ position: 'absolute', top: 10, right: 10 }} />
        </>
      ),
    })),
  ];

  // "Em breve": depois dos funcionando, parados (não mudam de lugar).
  const cardsEmBreve = [
    // Módulo em teste (ex.: Saúde) continua "Em breve" para quem não é testador.
    ...MODULOS_EM_BREVE.filter((m) => !modulosAtivos.some((a) => a.chave === m.chave)).map((modulo) => (
      <TouchableOpacity
        key={modulo.chave}
        style={[globalStyles.moduleCard, globalStyles.moduleCardEmBreve, { width: '100%', height: '100%' }]}
        onPress={() => {
          if (organizando) return;
          vibrarLeve();
          setPrevia(modulo);
        }}
        activeOpacity={0.8}
        accessibilityLabel={`${modulo.nome}, em breve`}
      >
        <MaterialCommunityIcons name={modulo.icone} size={28} color={colors.primary} />
        <Text style={globalStyles.moduleCardTitle}>{modulo.nome}</Text>
        <Text style={globalStyles.moduleCardResumo}>Em breve</Text>
      </TouchableOpacity>
    )),
    ...Array.from({ length: MODULOS_SEM_NOME }, (_, i) => (
      <View
        key={`em-breve-${i}`}
        style={[globalStyles.moduleCard, globalStyles.moduleCardSoon, { width: '100%', height: '100%' }]}
        accessibilityLabel="Módulo em breve"
      >
        <MaterialCommunityIcons name="clock-outline" size={28} color={colors.textSecondary} />
        <Text style={globalStyles.moduleCardSoonText}>Em breve</Text>
      </View>
    )),
  ];

  const abrirAtalho = (atalho) => {
    vibrarLeve();
    navigation.navigate('Tabs', {
      screen: atalho.aba,
      params: { abrirCriacao: atalho.tipo, em: Date.now() },
    });
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {/* Cabeçalho grande: avatar, "Olá 👋" + nome e olho, agenda, avisos,
            configurações (mesma ordem de Finanças). */}
        <CabecalhoUsuario destaque />

        {/* Atalhos rápidos (posição a decidir com o usuário). */}
        <Text style={globalStyles.inicioSecaoTitulo}>Atalhos</Text>
        <View style={globalStyles.atalhosLinha}>
          {ATALHOS.map((atalho) => (
            <TouchableOpacity
              key={atalho.tipo}
              style={globalStyles.atalhoBotao}
              onPress={() => abrirAtalho(atalho)}
              accessibilityLabel={`Novo lançamento: ${atalho.rotulo}`}
            >
              <MaterialCommunityIcons name={atalho.icone} size={22} color={atalho.cor} />
              <Text style={globalStyles.atalhoTexto}>+ {atalho.rotulo}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[globalStyles.inicioSecaoTitulo, { flex: 1 }]}>
            {organizando ? 'Arraste para organizar' : 'O que vamos organizar hoje?'}
          </Text>
          {organizando ? (
            <TouchableOpacity
              onPress={() => {
                vibrarLeve();
                setOrganizando(false);
              }}
              style={{ paddingVertical: 8, paddingLeft: 16, marginTop: 14 }}
              accessibilityRole="button"
            >
              <Text style={globalStyles.inicioBotaoTexto}>Pronto</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => {
                vibrarLeve();
                if (mostrarDica) fecharDica();
                else setDicaAberta(true);
              }}
              style={{ paddingVertical: 8, paddingLeft: 16, marginTop: 14 }}
              accessibilityRole="button"
              accessibilityLabel="Dica: como organizar os módulos"
            >
              <MaterialCommunityIcons name="lightbulb-on-outline" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {mostrarDica && (
          <View
            style={[
              globalStyles.inicioDica,
              { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginBottom: 12 },
            ]}
          >
            <MaterialCommunityIcons name="lightbulb-on-outline" size={22} color={colors.primary} />
            <Text style={[globalStyles.inicioDicaTexto, { flex: 1 }]}>
              Dica: toque e segure um módulo para mudar a ordem.
            </Text>
            <TouchableOpacity onPress={fecharDica} style={{ paddingVertical: 6, paddingLeft: 6 }} accessibilityRole="button">
              <Text style={globalStyles.inicioBotaoTexto}>Entendi</Text>
            </TouchableOpacity>
          </View>
        )}

        <GradeModulos
          modulos={modulosDaGrade}
          ordemSalva={profile?.ordemModulos}
          aoMudarOrdem={salvarOrdem}
          editando={organizando}
          aoEditar={ligarOrganizar}
          extras={cardsEmBreve}
        />
      </ScrollView>

      <AlertaModal
        visible={!!previa}
        onClose={() => setPrevia(null)}
        titulo={previa ? `${previa.nome} · em breve` : ''}
        mensagem={previa?.descricao}
        icone={previa?.icone}
        corIcone={colors.primary}
        textoBotao="Legal!"
      />
      <AlertaModal
        visible={!!avisoCorrecao && !previa}
        onClose={fecharAvisoCorrecao}
        titulo={avisoCorrecao?.titulo || ''}
        mensagem={avisoCorrecao?.mensagem || ''}
        icone="credit-card-check-outline"
        corIcone={colors.primary}
        textoBotao="Entendi"
      />
    </SafeAreaView>
  );
}
