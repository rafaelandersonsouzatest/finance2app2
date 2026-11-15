import { useState, useEffect } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  cancelAnimation,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve } from '../utils/haptics';
import {
  ordenarModulos,
  retanguloDaPosicao,
  alturaDaGrade,
  posicaoMaisProxima,
  moverNaLista,
  ALTURA_CARD_MODULO,
} from '../utils/gradeModulos';

// Grade de módulos da tela inicial que a pessoa reorganiza (2026-11-15):
// segurar um módulo → o modo de organizar liga (os módulos balançam) e já dá
// para arrastar; os outros abrem espaço; ao soltar, a nova ordem vai para
// `aoMudarOrdem(chaves)`. O primeiro da ordem ocupa a largura toda (destaque).
// Os "em breve" (`extras`) vêm depois e não se movem.
//
// Posições calculadas (utils/gradeModulos.js) e cards em posição absoluta:
// o card arrastado segue o dedo na thread de animação, sem passar pelo
// JavaScript. Os cards nunca saem da tela ao sair do modo de organizar — só o
// balanço para (cancelAnimation) e volta a 0°.
//
// `modulos`: [{ chave, rotulo, aoTocar, conteudo(destaque) }].

const GIRO_GRAUS = 1.3;
const DURACAO_GIRO = 110;
// Segurar antes de arrastar. Fixo de propósito: o modo de organizar liga no
// meio do primeiro arrastar, e mudar a configuração do gesto ativo podia
// cancelá-lo.
const TEMPO_SEGURAR_MS = 300;
const DURACAO_ENCAIXE = 180;

function CardModulo({
  modulo,
  indice,
  destaque,
  editando,
  largura,
  ordem,
  arrastando,
  emEdicao,
  aoComecarArrastar,
  aoMudarDurante,
  aoSoltar,
}) {
  const { chave } = modulo;
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const inicio = useSharedValue({ x: 0, y: 0, largura: 0 });
  const giro = useSharedValue(0);

  // Balanço do modo de organizar (fora de fase entre os cards, como no iPhone).
  useEffect(() => {
    if (editando) {
      giro.value = withDelay(
        (indice % 4) * 50,
        withRepeat(
          withSequence(
            withTiming(-GIRO_GRAUS, { duration: DURACAO_GIRO }),
            withTiming(GIRO_GRAUS, { duration: DURACAO_GIRO })
          ),
          -1,
          true
        )
      );
    } else {
      cancelAnimation(giro);
      giro.value = withTiming(0, { duration: DURACAO_GIRO });
    }
    return () => cancelAnimation(giro);
  }, [editando]);

  const pan = Gesture.Pan()
    .activateAfterLongPress(TEMPO_SEGURAR_MS)
    .onStart(() => {
      if (arrastando.value !== null) return; // um card por vez
      inicio.value = retanguloDaPosicao(ordem.value.indexOf(chave), largura.value);
      tx.value = 0;
      ty.value = 0;
      arrastando.value = chave;
      scheduleOnRN(aoComecarArrastar);
    })
    .onUpdate((e) => {
      if (arrastando.value !== chave) return;
      tx.value = e.translationX;
      ty.value = e.translationY;
      const cx = inicio.value.x + e.translationX + inicio.value.largura / 2;
      const cy = inicio.value.y + e.translationY + ALTURA_CARD_MODULO / 2;
      const alvo = posicaoMaisProxima(cx, cy, ordem.value.length, largura.value);
      const atual = ordem.value.indexOf(chave);
      if (alvo !== atual) {
        const nova = moverNaLista(ordem.value, atual, alvo);
        ordem.value = nova;
        scheduleOnRN(aoMudarDurante, nova);
      }
    })
    .onFinalize(() => {
      if (arrastando.value !== chave) return;
      arrastando.value = null;
      scheduleOnRN(aoSoltar, ordem.value);
    });

  // Só a função vai para a thread de animação (não o módulo com o conteúdo).
  const { aoTocar } = modulo;
  const tap = Gesture.Tap().onEnd((_e, sucesso) => {
    if (sucesso && !emEdicao.value) scheduleOnRN(aoTocar);
  });

  const gesto = Gesture.Exclusive(pan, tap);

  const estiloPosicao = useAnimatedStyle(() => {
    if (arrastando.value === chave) {
      return {
        left: inicio.value.x + tx.value,
        top: inicio.value.y + ty.value,
        width: inicio.value.largura,
        zIndex: 10,
        transform: [{ scale: 1.04 }, { rotate: '0deg' }],
      };
    }
    const r = retanguloDaPosicao(ordem.value.indexOf(chave), largura.value);
    // Só anima organizando (ou encaixando o que acabou de ser solto); fora
    // disso, a posição é direta — sem cards "voando" ao abrir a tela.
    const animar = emEdicao.value;
    return {
      left: animar ? withTiming(r.x, { duration: DURACAO_ENCAIXE }) : r.x,
      top: animar ? withTiming(r.y, { duration: DURACAO_ENCAIXE }) : r.y,
      width: animar ? withTiming(r.largura, { duration: DURACAO_ENCAIXE }) : r.largura,
      zIndex: 0,
      transform: [{ scale: 1 }, { rotate: `${giro.value}deg` }],
    };
  });

  return (
    <GestureDetector gesture={gesto}>
      <Animated.View
        style={[
          globalStyles.moduleCard,
          destaque && globalStyles.moduleCardFeatured,
          { position: 'absolute', height: ALTURA_CARD_MODULO },
          estiloPosicao,
        ]}
        accessible
        accessibilityRole="button"
        accessibilityLabel={modulo.rotulo}
        accessibilityHint={editando ? 'Arraste para mudar a ordem' : 'Segure para organizar os módulos'}
      >
        {modulo.conteudo(destaque)}
      </Animated.View>
    </GestureDetector>
  );
}

export default function GradeModulos({ modulos, ordemSalva, aoMudarOrdem, editando, aoEditar, extras = [] }) {
  const chaves = modulos.map((m) => m.chave);
  const ordemCalculada = ordenarModulos(chaves, ordemSalva);
  const chaveDaOrdem = ordemCalculada.join(',');

  // Ordem na thread de animação (o arrastar mexe nela direto) e uma cópia no
  // JavaScript, para saber quem está em destaque e posicionar os "em breve".
  const ordem = useSharedValue(ordemCalculada);
  const [ordemAtual, setOrdemAtual] = useState(ordemCalculada);
  const arrastando = useSharedValue(null);
  const emEdicao = useSharedValue(editando);
  const largura = useSharedValue(0);
  const [larguraGrade, setLarguraGrade] = useState(0);

  useEffect(() => {
    emEdicao.value = editando;
  }, [editando]);

  // Ordem salva mudou (perfil carregou, módulo liberado…): aplica, a não ser
  // no meio de um arrastar.
  useEffect(() => {
    if (arrastando.value !== null) return;
    ordem.value = ordemCalculada;
    setOrdemAtual(ordemCalculada);
  }, [chaveDaOrdem]);

  const aoComecarArrastar = () => {
    vibrarLeve();
    if (!editando) aoEditar(true);
  };

  const aoSoltar = (nova) => {
    setOrdemAtual(nova);
    if (nova.join(',') !== chaveDaOrdem) aoMudarOrdem(nova);
  };

  const totalPosicoes = modulos.length + extras.length;

  return (
    <View
      style={{ height: alturaDaGrade(totalPosicoes, larguraGrade) }}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        largura.value = w;
        setLarguraGrade(w);
      }}
    >
      {larguraGrade > 0 &&
        modulos.map((modulo) => (
          <CardModulo
            key={modulo.chave}
            modulo={modulo}
            indice={chaves.indexOf(modulo.chave)}
            destaque={ordemAtual[0] === modulo.chave}
            editando={editando}
            largura={largura}
            ordem={ordem}
            arrastando={arrastando}
            emEdicao={emEdicao}
            aoComecarArrastar={aoComecarArrastar}
            aoMudarDurante={setOrdemAtual}
            aoSoltar={aoSoltar}
          />
        ))}
      {larguraGrade > 0 &&
        extras.map((extra, i) => {
          const r = retanguloDaPosicao(modulos.length + i, larguraGrade);
          return (
            <View
              key={extra.key}
              style={{ position: 'absolute', left: r.x, top: r.y, width: r.largura, height: r.altura }}
            >
              {extra}
            </View>
          );
        })}
    </View>
  );
}
