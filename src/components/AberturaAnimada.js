import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing, useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { globalStyles } from '../styles/globalStyles';
import { quadrosDaAbertura, LADO_ICONE } from '../utils/aberturaAnimada';

// Abertura animada (1.20.21, pedido do usuário): ao abrir o app, os pedaços do
// ícone brigam pela tela e se montam (a conta fica em utils/aberturaAnimada.js).
// Ela fica por cima de tudo enquanto o app carrega por baixo, depois some
// suavemente e SAI da tela (nada fica montado invisível recebendo toque). Um
// toque pula a animação. Com "reduzir movimento" ligado no celular, não anima.
// Se algo der errado na conta, o app abre normal. E se a animação travar, ela
// some sozinha depois de um tempo de segurança.
const DURACAO = 2500;
// 1.20.23: o ícone montado fica parado um pouco antes de sumir. Antes sumia
// 150 ms depois do encaixe; no celular, com o app carregando por baixo (alguns
// quadros pulados), parecia que o app abria antes de as formas se acertarem.
const PAUSA_NO_ICONE = 900;
const SUMIR_EM = 350;
const SEGURANCA = DURACAO + PAUSA_NO_ICONE + SUMIR_EM + 1500;
const COR = [globalStyles.aberturaAzul, globalStyles.aberturaVerde, globalStyles.aberturaRoxo, globalStyles.aberturaLaranja];
const ANEL = [globalStyles.aberturaAnelAzul, globalStyles.aberturaAnelVerde, globalStyles.aberturaAnelRoxo, globalStyles.aberturaAnelLaranja];
const LADO_ANEL = LADO_ICONE * 1.1;

function Peca({ quadros, circulo, modulo, progresso }) {
  const estilo = useAnimatedStyle(() => {
    const n = quadros.length / 4 - 1;
    const f = Math.min(n, Math.max(0, progresso.value * n));
    const i = Math.floor(f);
    const j = Math.min(n, i + 1);
    const a = f - i;
    const v = (k) => quadros[i * 4 + k] + (quadros[j * 4 + k] - quadros[i * 4 + k]) * a;
    const escala = quadros[i * 4 + 3] && quadros[j * 4 + 3] ? v(3) : quadros[j * 4 + 3];
    return {
      transform: [
        { translateX: v(0) - LADO_ICONE / 2 },
        { translateY: v(1) - LADO_ICONE / 2 },
        { rotate: `${v(2)}rad` },
        { scale: escala },
      ],
    };
  });
  return (
    <Animated.View
      style={[globalStyles.aberturaPeca, circulo && globalStyles.aberturaPecaRedonda, COR[modulo], { width: LADO_ICONE, height: LADO_ICONE }, estilo]}
    />
  );
}

function Anel({ quadros, x, y, modulo, progresso }) {
  const estilo = useAnimatedStyle(() => {
    const n = quadros.length / 2 - 1;
    const i = Math.min(n, Math.round(Math.max(0, progresso.value * n)));
    return {
      opacity: quadros[i * 2 + 1],
      transform: [{ translateX: x - LADO_ANEL / 2 }, { translateY: y - LADO_ANEL / 2 }, { scale: quadros[i * 2] }],
    };
  });
  return <Animated.View style={[globalStyles.aberturaAnel, ANEL[modulo], { width: LADO_ANEL, height: LADO_ANEL }, estilo]} />;
}

export default function AberturaAnimada() {
  const { width, height } = useWindowDimensions();
  const reduzirMovimento = useReducedMotion();
  const [desenho, setDesenho] = useState(null);
  const [fim, setFim] = useState(false);
  const progresso = useSharedValue(0);
  const opacidade = useSharedValue(1);

  const sumir = (atraso = 0) => {
    opacidade.value = withDelay(
      atraso,
      withTiming(0, { duration: 300 }, (ok) => {
        if (ok) scheduleOnRN(setFim, true);
      })
    );
  };

  useEffect(() => {
    if (reduzirMovimento) {
      sumir();
      return undefined;
    }
    // A conta roda depois do primeiro quadro: enquanto isso a tela é o mesmo
    // fundo escuro da abertura nativa.
    const conta = setTimeout(() => {
      let d = null;
      try {
        d = quadrosDaAbertura({ largura: width, altura: height, semente: Math.floor(Math.random() * 1e9) });
      } catch (e) {
        d = null;
      }
      if (!d) return sumir();
      setDesenho(d);
    }, 0);
    return () => clearTimeout(conta);
  }, []);

  // 1.20.22: a animação (e o tempo de segurança) só começa quando as peças já
  // estão na tela. Antes, o tempo de segurança contava desde a abertura do app:
  // no celular, com o app ainda carregando, a conta começava atrasada e a
  // segurança tirava a animação antes de as formas se encaixarem.
  useEffect(() => {
    if (!desenho) return undefined;
    progresso.value = withTiming(1, { duration: DURACAO, easing: Easing.linear }, (ok) => {
      if (ok) {
        opacidade.value = withDelay(
          PAUSA_NO_ICONE,
          withTiming(0, { duration: SUMIR_EM }, (ok2) => {
            if (ok2) scheduleOnRN(setFim, true);
          })
        );
      }
    });
    const seguranca = setTimeout(() => setFim(true), SEGURANCA);
    return () => clearTimeout(seguranca);
  }, [desenho]);

  const estiloFundo = useAnimatedStyle(() => ({ opacity: opacidade.value }));

  if (fim) return null;
  return (
    <Animated.View style={[globalStyles.aberturaFundo, estiloFundo]}>
      <Pressable style={{ flex: 1 }} onPress={() => sumir()} accessibilityLabel="Pular abertura">
        {desenho?.pecas.map((p, i) => (
          <Peca key={i} quadros={p.quadros} circulo={p.circulo} modulo={p.modulo} progresso={progresso} />
        ))}
        {desenho?.aneis.map((r) => (
          <Anel key={`anel-${r.modulo}`} quadros={r.quadros} x={r.x} y={r.y} modulo={r.modulo} progresso={progresso} />
        ))}
      </Pressable>
    </Animated.View>
  );
}
