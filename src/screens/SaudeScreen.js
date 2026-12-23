import { useMemo, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { normalizarParaISO } from '../utils/formatarData';
import {
  separarProximosEHistorico,
  proximosDaJanela,
  DIAS_PROXIMOS,
  deMembrosExistentes,
  resumoDoMembro,
  consentiuSaude,
  membrosSemFicha,
  fichaPendente,
  assinaturaPendenciasSaude,
} from '../utils/saude';
import { membrosAtivos } from '../utils/membros';
import { membrosEmOutroEstado, estadosParaSalvar, mudancasAoMudarFamilia, estadoPendente } from '../utils/vacinas';
import { dicaPendente, comDicaVista, DICA_PERGUNTAR_ESTADO } from '../utils/dicas';
import { nomeDoEstado } from '../data/estados';
import { resumoDesenvolvimento } from '../utils/desenvolvimento';
import { useAuth } from '../auth/useAuth';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useMembros } from '../hooks/useMembros';
import { useConsultasExames } from '../hooks/useConsultasExames';
import AvatarRenderer from '../components/AvatarRenderer';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';
import EstadoModal from '../components/saude/EstadoModal';
import AlertaModal from '../components/AlertaModal';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { useRemedios } from '../hooks/useRemedios';
import { temDoseSemMarcar } from '../utils/remedios';

// Módulo Saúde (2026-11-25, entrega 1: consultas e exames). Um card por
// membro (abre a MembroSaudeScreen) e "Cadastrar membro" (leva à tela de
// Membros); embaixo, os próximos de todos os membros (1.20.14).
// Regras: utils/saude.js; dados: hooks/useConsultasExames.js.
// Primeiro acesso (consentimento LGPD, nascimento, plano): abre sozinho a
// ConfigurarSaudeScreen uma vez ao entrar, se falta algo; se a pessoa voltar
// sem terminar, um card aqui leva de volta. Sem consentimento, nada de saúde
// aparece. Membros arquivados não aparecem.

// 1.20.14 (pedido do usuário): "Próximos" embaixo da Família (com muitos
// membros, os cards não descem), só os dos próximos 45 dias, 5 de cada vez —
// "Ver todos" abre o resto da janela aqui mesmo.
// 1.21.3 (pedido do usuário): estado da família à vista ("Campanhas de
// vacinação: Minas Gerais · Mudar", com quem mora em outro estado) e, para
// quem já usava a Saúde e não respondeu, a pergunta UMA vez ao entrar
// (dicasVistas), com "Todos moram em X?". Depois, só a Ficha e o "Mudar".
const MAXIMO_PROXIMOS = 5;

export default function SaudeScreen({ navigation }) {
  const { profile, atualizarPerfil } = useAuth();
  const { membros: todosMembros, loading: carregandoMembros } = useMembros();
  const membros = useMemo(() => membrosAtivos(todosMembros), [todosMembros]);
  const { itens, loading } = useConsultasExames();
  const { fichas, loading: carregandoFichas, fichaDe, definirEstado } = useFichasSaude();
  // Bolinha no card da pessoa também por dose de remédio sem marcar (1.23.4).
  const { doMembro: remediosDe } = useRemedios();
  const hoje = normalizarParaISO(new Date());
  const consentiu = consentiuSaude(profile);
  const faltam = carregandoMembros || carregandoFichas ? [] : membrosSemFicha(membros, fichas);
  const precisaConfigurar = !carregandoMembros && !carregandoFichas && (!consentiu || faltam.length > 0);
  const existentes = useMemo(() => deMembrosExistentes(itens, membros), [itens, membros]);
  const { proximos: todosProximos } = useMemo(() => separarProximosEHistorico(existentes, hoje), [existentes, hoje]);
  const proximos = useMemo(() => proximosDaJanela(todosProximos, hoje), [todosProximos, hoje]);
  const depoisDaJanela = todosProximos.length - proximos.length;
  const [verTodos, setVerTodos] = useState(false);
  const nomeDe = (membroId) => membros.find((m) => m.id === membroId)?.nome;

  // Entrou no módulo: as pendências de agora contam como vistas e a bolinha
  // do card na tela inicial some (volta só com pendência nova).
  useEffect(() => {
    if (carregandoMembros || carregandoFichas) return;
    const assinatura = assinaturaPendenciasSaude(membros, fichas, consentiu);
    if (assinatura !== (profile?.saudeAvisoVisto || '')) {
      atualizarPerfil({ saudeAvisoVisto: assinatura }).catch((e) => console.warn('Aviso da Saúde não marcado:', e?.message));
    }
  }, [carregandoMembros, carregandoFichas, membros, fichas, consentiu]);

  // Abre o primeiro acesso sozinho, uma vez por visita à tela.
  const jaAbriu = useRef(false);
  useEffect(() => {
    if (precisaConfigurar && !jaAbriu.current) {
      jaAbriu.current = true;
      navigation.navigate('ConfigurarSaude');
    }
  }, [precisaConfigurar]);

  // Estado (1.21.3): `estado` = null (fechada) | 'pergunta' (a única vez) | 'mudar'.
  const ufFamilia = profile?.uf;
  const [estado, setEstado] = useState(null);
  const [erro, setErro] = useState(null);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const emOutroEstado = membrosEmOutroEstado(membros, fichas, ufFamilia);
  const perguntou = useRef(false);
  useEffect(() => {
    if (perguntou.current || carregandoMembros || carregandoFichas || !consentiu || precisaConfigurar) return;
    if (ufFamilia !== undefined || !dicaPendente(profile, DICA_PERGUNTAR_ESTADO)) return;
    perguntou.current = true;
    setEstado('pergunta');
    // Conta como perguntado já ao abrir: "Agora não" também não pergunta de novo.
    atualizarPerfil({ dicasVistas: comDicaVista(profile?.dicasVistas, DICA_PERGUNTAR_ESTADO) }).catch((e) =>
      console.warn('Pergunta do estado não marcada:', e?.message)
    );
  }, [carregandoMembros, carregandoFichas, consentiu, precisaConfigurar, ufFamilia, profile]);

  const salvarEstado = async ({ uf, todos, outros, vaoJunto }) => {
    setEstado(null);
    try {
      await atualizarPerfil({ uf });
      const mudancas =
        todos !== null ? estadosParaSalvar(membros, fichas, uf, todos, outros) : mudancasAoMudarFamilia(membros, fichas, uf, vaoJunto);
      await Promise.all(mudancas.map((m) => definirEstado(m.membroId, m.uf)));
    } catch (e) {
      console.error('Erro ao salvar o estado:', e);
      abrirDepoisDeFechar(() => setErro('Não foi possível salvar o estado. Confira a internet e tente de novo.'));
    }
  };

  const configurar = () => {
    vibrarLeve();
    navigation.navigate('ConfigurarSaude');
  };

  if (!carregandoMembros && !consentiu) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <View style={globalStyles.emptyContainer}>
          <MaterialCommunityIcons name="shield-lock-outline" size={48} color={colors.primary} />
          <Text style={globalStyles.noDataText}>Vamos configurar o módulo Saúde</Text>
          <Text style={[globalStyles.emptySubtext, { marginBottom: 20 }]}>
            Antes de guardar dados de saúde da família, precisamos da sua autorização (LGPD). Leva um minutinho.
          </Text>
          <TouchableOpacity style={[globalStyles.botaoPrimarioLargo, { alignSelf: 'stretch' }]} onPress={configurar}>
            <Text style={globalStyles.saveButtonText}>Começar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const abrirMembro = (membroId, abrirItemId) => {
    vibrarLeve();
    navigation.navigate('MembroSaude', { membroId, abrirItemId });
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 2, paddingBottom: 32 }}>
        {faltam.length > 0 && (
          <TouchableOpacity
            style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 16 }]}
            onPress={configurar}
          >
            <MaterialCommunityIcons name="account-heart-outline" size={26} color={colors.primary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.mercadoOpcaoTitulo}>Complete os dados de saúde</Text>
              <Text style={globalStyles.listItemSubtitle}>
                Nascimento e plano de {faltam.map((m) => m.nome).join(', ')}.
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
        {/* 1º título da tela: sem a margem de cima das seções do meio (1.25.1); títulos centralizados (1.25.2, teste do usuário) */}
        <Text style={[globalStyles.inicioSecaoTitulo, globalStyles.textCenter, { marginTop: 0 }]}>Família</Text>
        <View style={globalStyles.moduleGrid}>
          {membros.map((membro) => (
            <TouchableOpacity
              key={membro.id}
              style={globalStyles.moduleCard}
              onPress={() => abrirMembro(membro.id)}
              activeOpacity={0.8}
            >
              {(fichaPendente(fichaDe(membro.id)) || temDoseSemMarcar(remediosDe(membro.id), new Date())) && (
                <View style={globalStyles.pontoPendenteCard} />
              )}
              <AvatarRenderer avatar={membro.avatar} nome={membro.nome} tamanho={44} />
              <Text style={globalStyles.moduleCardTitle} numberOfLines={1}>
                {membro.nome}
              </Text>
              <Text style={globalStyles.moduleCardResumo} numberOfLines={2}>
                {resumoDoMembro(existentes, membro.id, hoje)}
              </Text>
              {/* 1.20.15: marcos do desenvolvimento (criança até 6 anos) */}
              {!!resumoDesenvolvimento(fichaDe(membro.id), membro.dataNascimento, hoje) && (
                <Text style={globalStyles.moduleCardResumo} numberOfLines={1}>
                  {resumoDesenvolvimento(fichaDe(membro.id), membro.dataNascimento, hoje)}
                </Text>
              )}
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[globalStyles.moduleCard, globalStyles.moduleCardEmBreve]}
            onPress={() => {
              vibrarLeve();
              navigation.navigate('Membros');
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="account-plus-outline" size={28} color={colors.primary} />
            <Text style={globalStyles.moduleCardTitle}>Cadastrar membro</Text>
            <Text style={globalStyles.moduleCardResumo}>Quem mais da família</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => {
            vibrarLeve();
            setEstado('mudar');
          }}
          style={{ marginTop: 10 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {estadoPendente(ufFamilia, null) && <View style={globalStyles.pontoPendente} />}
          <Text style={[globalStyles.helperText, { flex: 1 }]}>
            Campanhas de vacinação: {nomeDoEstado(ufFamilia) || 'estado não informado'}
            {emOutroEstado.length > 0 &&
              ` (${emOutroEstado.map((m) => `${m.nome}: ${nomeDoEstado(fichaDe(m.id)?.uf) || 'não informado'}`).join(', ')})`}{' '}
            · <Text style={globalStyles.textAccent}>{ufFamilia === undefined ? 'Escolher' : 'Mudar'}</Text>
          </Text>
          </View>
        </TouchableOpacity>

        <Text style={[globalStyles.inicioSecaoTitulo, globalStyles.textCenter, { marginTop: 16 }]}>Próximos {DIAS_PROXIMOS} dias</Text>
        {loading || carregandoMembros ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : proximos.length === 0 ? (
          <Text style={globalStyles.emptySubtext}>
            {depoisDaJanela > 0
              ? 'Nada marcado para os próximos dias. O que vem depois está na tela de cada um.'
              : 'Nenhuma consulta ou exame marcado. Toque em alguém da família para anotar.'}
          </Text>
        ) : (
          <View>
            {(verTodos ? proximos : proximos.slice(0, MAXIMO_PROXIMOS)).map((item) => (
              <LinhaConsultaExame
                key={item.id}
                item={item}
                hoje={hoje}
                nomeMembro={nomeDe(item.membroId)}
                aoTocar={() => abrirMembro(item.membroId, item.id)}
              />
            ))}
            {proximos.length > MAXIMO_PROXIMOS && (
              <TouchableOpacity
                style={{ paddingVertical: 10, alignSelf: 'flex-start' }}
                onPress={() => {
                  vibrarLeve();
                  setVerTodos((v) => !v);
                }}
              >
                <Text style={globalStyles.botaoContornoTexto}>{verTodos ? 'Mostrar menos' : `Ver todos (${proximos.length})`}</Text>
              </TouchableOpacity>
            )}
            {depoisDaJanela > 0 && (
              <Text style={globalStyles.listItemSubtitle}>
                {depoisDaJanela === 1 ? 'Mais 1 depois disso' : `Mais ${depoisDaJanela} depois disso`}, na tela de cada um.
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      <EstadoModal
        visivel={!!estado}
        titulo={estado === 'pergunta' ? 'Em que estado vocês moram?' : 'Estado da família'}
        valor={ufFamilia}
        confirmar={estado === 'pergunta' ? 'todos' : 'mudanca'}
        membros={membros}
        fichas={fichas}
        textoFechar={estado === 'pergunta' ? 'Agora não' : 'Cancelar'}
        aoSalvar={salvarEstado}
        aoFechar={() => setEstado(null)}
        onDismiss={aoTerminarDeFechar}
      />
      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />
    </SafeAreaView>
  );
}
