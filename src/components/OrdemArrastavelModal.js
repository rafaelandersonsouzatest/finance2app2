import { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, PanResponder, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from './JanelaModal';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { moverParaPosicao } from '../utils/mercado';

// Mudar a ordem de uma lista arrastando (era a "Ordem dos corredores" do
// Mercado; genérica desde a 1.24.0, para os Hábitos também): segurar a alça (☰)
// de uma linha e arrastar até o lugar; as outras abrem espaço e, ao soltar, a
// nova ordem vai para `aoMudar(ids)`. Perto da borda de cima/de baixo a lista
// rola sozinha. `itens`: [{ id, nome, icone, cor? }] na ordem atual.
// Feito com o PanResponder do React Native (e não o gesture-handler) porque
// funciona dentro do Modal sem ajuste próprio no Android.

const ALTURA_LINHA = 44;
const ESPACO = 8;
const PASSO = ALTURA_LINHA + ESPACO; // distância entre o topo de duas linhas
const BORDA_ROLAGEM = 60;
const VELOCIDADE_ROLAGEM = 8;

export default function OrdemArrastavelModal({ visivel, titulo, texto, itens, aoMudar, aoFechar, onDismiss }) {
  const insets = useSafeAreaInsets();
  const [ids, setIds] = useState([]);
  // Índice da seção levantada e a posição onde ela cairia se soltasse agora.
  const [levantada, setLevantada] = useState(null);
  const [alvo, setAlvo] = useState(null);
  const deslocamento = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef(null);
  // Estado do gesto em andamento: em ref porque os responders são criados uma vez só.
  const g = useRef({
    de: null, alvo: null, dy: 0, dedoY: 0,
    rolagem: 0, rolagemInicio: 0, alturaVisivel: 0, alturaConteudo: 0,
    caixaY: 0, quadro: null,
  }).current;
  g.ids = ids;
  g.aoMudar = aoMudar;

  useEffect(() => {
    if (visivel) setIds((itens || []).map((s) => s.id));
  }, [visivel]);

  const itensPorId = Object.fromEntries((itens || []).map((s) => [s.id, s]));

  // Move a linha levantada junto com o dedo (somando o que a lista rolou) e
  // recalcula onde ela cairia.
  const acompanharDedo = () => {
    const desloc = g.dy + (g.rolagem - g.rolagemInicio);
    deslocamento.setValue(desloc);
    const novo = Math.max(0, Math.min(g.ids.length - 1, Math.round(g.de + desloc / PASSO)));
    if (novo !== g.alvo) {
      g.alvo = novo;
      setAlvo(novo);
      vibrarLeve();
    }
  };

  const rolarSozinho = () => {
    g.quadro = null;
    if (g.de === null) return;
    let passo = 0;
    if (g.dedoY < g.caixaY + BORDA_ROLAGEM) passo = -VELOCIDADE_ROLAGEM;
    else if (g.dedoY > g.caixaY + g.alturaVisivel - BORDA_ROLAGEM) passo = VELOCIDADE_ROLAGEM;
    const maxima = Math.max(0, g.alturaConteudo - g.alturaVisivel);
    const nova = Math.max(0, Math.min(maxima, g.rolagem + passo));
    if (nova === g.rolagem) return;
    g.rolagem = nova;
    scrollRef.current?.scrollTo({ y: nova, animated: false });
    acompanharDedo();
    g.quadro = requestAnimationFrame(rolarSozinho);
  };

  const soltar = () => {
    if (g.quadro) cancelAnimationFrame(g.quadro);
    g.quadro = null;
    const { de, alvo: para } = g;
    g.de = null;
    if (de === null) return;
    setLevantada(null);
    setAlvo(null);
    if (para !== de) {
      const novos = moverParaPosicao(g.ids, de, para);
      setIds(novos);
      g.aoMudar(novos);
    }
  };

  // Um responder por posição, criado uma vez: recriar no meio do gesto
  // perderia a posição do dedo.
  const responders = useRef({}).current;
  const responderDa = (indice) => {
    if (!responders[indice]) {
      responders[indice] = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (_, gesto) => {
          g.de = indice;
          g.alvo = indice;
          g.dy = 0;
          g.dedoY = gesto.y0;
          g.rolagemInicio = g.rolagem;
          deslocamento.setValue(0);
          scrollRef.current?.measureInWindow((x, y) => {
            g.caixaY = y;
          });
          setLevantada(indice);
          setAlvo(indice);
          vibrarLeve();
        },
        onPanResponderMove: (_, gesto) => {
          g.dy = gesto.dy;
          g.dedoY = gesto.moveY;
          acompanharDedo();
          if (!g.quadro) g.quadro = requestAnimationFrame(rolarSozinho);
        },
        onPanResponderRelease: soltar,
        onPanResponderTerminate: soltar,
      });
    }
    return responders[indice];
  };

  // As outras linhas abrem espaço para onde a levantada vai cair.
  const deslocamentoDa = (i) => {
    if (levantada === null || i === levantada) return 0;
    if (levantada < alvo && i > levantada && i <= alvo) return -PASSO;
    if (alvo < levantada && i >= alvo && i < levantada) return PASSO;
    return 0;
  };

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={[globalStyles.modalContainer, { paddingBottom: 20 + insets.bottom }]}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{titulo}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Text style={[globalStyles.textSecondary, { marginBottom: 12 }]}>{texto}</Text>
        <ScrollView
          ref={scrollRef}
          scrollEnabled={levantada === null}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => {
            if (g.de === null) g.rolagem = e.nativeEvent.contentOffset.y;
          }}
          onLayout={(e) => {
            g.alturaVisivel = e.nativeEvent.layout.height;
          }}
          onContentSizeChange={(_, altura) => {
            g.alturaConteudo = altura;
          }}
        >
          {ids.map((id, i) => {
            const secao = itensPorId[id];
            if (!secao) return null;
            const ehLevantada = i === levantada;
            return (
              <Animated.View
                key={id}
                style={[
                  globalStyles.listItem,
                  { height: ALTURA_LINHA, marginBottom: ESPACO, paddingVertical: 0, paddingRight: 0 },
                  ehLevantada && globalStyles.mercadoSecaoLevantada,
                  ehLevantada
                    ? { zIndex: 10, transform: [{ translateY: deslocamento }] }
                    : { transform: [{ translateY: deslocamentoDa(i) }] },
                ]}
              >
                <View style={[globalStyles.listItemContent, { gap: 10 }]}>
                  <MaterialCommunityIcons name={secao.icone} size={20} color={secao.cor || colors.textSecondary} />
                  <Text style={globalStyles.listItemTitle}>{secao.nome}</Text>
                </View>
                <View
                  {...responderDa(i).panHandlers}
                  style={{ height: ALTURA_LINHA, paddingHorizontal: 16, justifyContent: 'center' }}
                  accessibilityLabel={`Arrastar ${secao.nome}`}
                >
                  <MaterialCommunityIcons
                    name="reorder-horizontal"
                    size={24}
                    color={ehLevantada ? colors.primary : colors.textSecondary}
                  />
                </View>
              </Animated.View>
            );
          })}
        </ScrollView>
      </View>
    </JanelaModal>
  );
}
