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
// 🔹 Por que saiu a react-native-modal: abandonada (última versão em 2025) e
// usa o InteractionManager, removido no React Native 0.88 (Expo SDK 58) — as
// janelas dariam erro ao abrir/fechar.
//
// 🔹 Fica SEMPRE montada (só o `visivel` muda): desmontada ao fechar, o
// iPhone não avisa o fim da animação (ver CLAUDE.md, troca de modais).
//
// Uso:
//   <JanelaModal visivel={x} aoFechar={fechar} onDismiss={aoTerminarDeFechar}>
//     <View style={globalStyles.modalContainer}>...</View>
//   </JanelaModal>
// `posicao="centro"`: aviso no meio da tela (aparece suavemente).
// `aoFechar` ausente: o fundo e o "voltar" não fecham (ex.: salvando).
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { globalStyles } from '../styles/globalStyles';

export default function JanelaModal({
  visivel,
  aoFechar,
  onDismiss,
  posicao = 'base',
  estiloFundo,
  children,
}) {
  const noCentro = posicao === 'centro';
  return (
    <Modal
      visible={!!visivel}
      transparent
      animationType={noCentro ? 'fade' : 'slide'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => aoFechar?.()}
      onDismiss={onDismiss}
    >
      <View style={[noCentro ? globalStyles.modalOverlayCenter : globalStyles.modalOverlay, estiloFundo]}>
        {/* Fundo escuro tocável, por baixo do conteúdo */}
        <Pressable style={StyleSheet.absoluteFill} onPress={() => aoFechar?.()} />
        {children}
      </View>
    </Modal>
  );
}
