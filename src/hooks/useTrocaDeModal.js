// src/hooks/useTrocaDeModal.js
// Troca segura de um modal por outro (ex.: formulário fecha → aviso "Sucesso!").
//
// 🔹 Por quê: o iPhone só apresenta UMA janela modal por vez a partir da tela.
// Se um segundo modal é aberto enquanto o primeiro ainda está aberto ou
// fechando, o iOS recusa em silêncio e sobra uma camada invisível por cima da
// tela — o app continua vivo (dados atualizam), mas nenhum toque funciona
// (diagnosticado no aparelho em 2026-10-15, ver PROJECT_STATUS.md seção 25).
// O Android aceita vários ao mesmo tempo, então lá a troca é imediata.
//
// Uso:
//   const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
//   <ModalA ... onDismiss={aoTerminarDeFechar} />      // modal que vai fechar
//   setModalAVisivel(false);
//   abrirDepoisDeFechar(() => setModalBVisivel(true)); // abre B só depois
//
// Modal desenhado DENTRO de outro (filho na árvore) não precisa disto — o iOS
// aceita modal sobre modal quando um está dentro do outro.
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

// Rede de segurança: se o iOS não avisar que o modal fechou (onDismiss), o
// próximo abre mesmo assim depois deste tempo — nunca fica "pendurado".
// Precisa ser BEM maior que a animação de saída: medido no iPhone em
// 2026-10-22, um modal deslizando para baixo leva ~600 ms para avisar. Com
// 600 ms de espera, a próxima janela chegou a abrir antes de a anterior
// terminar de sair (risco da camada invisível) — voltou para 1000 ms.
const ESPERA_MAXIMA_MS = 1000;

export function useTrocaDeModal() {
  const pendenteRef = useRef(null);
  const timerRef = useRef(null);
  const inicioRef = useRef(0);

  // `origem` só serve para o diagnóstico do modo de desenvolvimento: diz se o
  // próximo modal abriu pelo aviso do iOS (onDismiss) ou pela rede de
  // segurança (tempo esgotado), e quanto demorou.
  const abrirPendente = useCallback((origem) => {
    clearTimeout(timerRef.current);
    const abrir = pendenteRef.current;
    pendenteRef.current = null;
    if (abrir && __DEV__) {
      console.log(`[troca de modal] abriu por ${origem} em ${Date.now() - inicioRef.current} ms`);
    }
    abrir?.();
  }, []);

  const aoTerminarDeFechar = useCallback(() => abrirPendente('onDismiss'), [abrirPendente]);

  const abrirDepoisDeFechar = useCallback(
    (abrir) => {
      if (Platform.OS !== 'ios') {
        abrir();
        return;
      }
      pendenteRef.current = abrir;
      inicioRef.current = Date.now();
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => abrirPendente('tempo de segurança'), ESPERA_MAXIMA_MS);
    },
    [abrirPendente]
  );

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return { abrirDepoisDeFechar, aoTerminarDeFechar };
}
