// src/components/JanelaModal.js
// Janela padrão do app (substitui a biblioteca react-native-modal, 2026-10-25):
// o Modal do próprio React Native com as proteções que toda janela precisa:
//   - ocupa a tela inteira, barras do sistema inclusive (statusBarTranslucent
//     + navigationBarTranslucent — requisito do AreaFormulario);
//   - toque no fundo escuro fecha;
//   - "voltar" do Android fecha;
//   - `onDismiss` avisa quando terminou de fechar (iPhone) — usar com o
//     useTrocaDeModal para abrir outra janela depois.
//
// 🔹 Animação (pedido do usuário, 2026-10-25): o fundo escuro aparece NA HORA
// do toque, parado; só a janela sobe de baixo (ou aparece suavemente, no
// centro). Ao fechar, a janela desce e só então o Modal some — por isso o
// `montado` separado do `visivel`.
//
// 🔹 Por que saiu a react-native-modal: abandonada (última versão em 2025) e
// usa o InteractionManager, removido no React Native 0.88 (Expo SDK 58) — as
// janelas dariam erro ao abrir/fechar.
//
// 🔹 O componente fica SEMPRE montado (só o `visivel` muda): desmontado ao
// fechar, o iPhone não avisa o fim (ver CLAUDE.md, troca de modais).
//
// Uso:
//   <JanelaModal visivel={x} aoFechar={fechar} onDismiss={aoTerminarDeFechar}>
//     <View style={globalStyles.modalContainer}>...</View>
//   </JanelaModal>
// `posicao="centro"`: aviso no meio da tela.
// `aoFechar` ausente: o fundo e o "voltar" não fecham (ex.: salvando).
import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import { globalStyles } from '../styles/globalStyles';

const DURACAO_ABRIR_MS = 280;
const DURACAO_FECHAR_MS = 220;

export default function JanelaModal({
  visivel,
  aoFechar,
  onDismiss,
  posicao = 'base',
  estiloFundo,
  children,
}) {
  const noCentro = posicao === 'centro';
  const [montado, setMontado] = useState(!!visivel);
  // 0 = fechada, 1 = aberta. Sempre começa fechada: janela que já nasce
  // visível (ex.: detalhes das Entradas, montados na hora do toque) também
  // sobe — antes aparecia direto no lugar.
  const progresso = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visivel) {
      setMontado(true);
      Animated.timing(progresso, {
        toValue: 1,
        duration: DURACAO_ABRIR_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progresso, {
        toValue: 0,
        duration: DURACAO_FECHAR_MS,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
        // Interrompida (reaberta no meio) não esconde o Modal.
      }).start(({ finished }) => finished && setMontado(false));
    }
  }, [visivel, progresso]);

  const animacao = noCentro
    ? { opacity: progresso }
    : {
        transform: [
          {
            translateY: progresso.interpolate({
              inputRange: [0, 1],
              outputRange: [Dimensions.get('screen').height, 0],
            }),
          },
        ],
      };

  return (
    <Modal
      visible={montado}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => aoFechar?.()}
      onDismiss={onDismiss}
    >
      <View style={[noCentro ? globalStyles.modalOverlayCenter : globalStyles.modalOverlay, estiloFundo]}>
        {/* Fundo escuro tocável, por baixo do conteúdo */}
        <Pressable style={StyleSheet.absoluteFill} onPress={() => aoFechar?.()} />
        {/* box-none: o vazio em volta da janela deixa o toque chegar ao fundo */}
        <Animated.View
          pointerEvents="box-none"
          style={[
            { flex: 1, alignSelf: 'stretch', justifyContent: noCentro ? 'center' : 'flex-end' },
            noCentro && { alignItems: 'center' },
            animacao,
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}
