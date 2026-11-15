import { useState, useRef, useEffect, useCallback } from 'react';

// Aviso "Feito hoje · Desfazer" que some sozinho (components/AvisoDesfazer.js).
// `mostrarAviso(texto, aoDesfazer)` troca o aviso anterior pelo novo. Quem
// mostra o aviso passa um `aoDesfazer` que relê os dados atuais na hora (não o
// que estava na tela ao marcar), para não apagar o que mudou nesse meio-tempo.
export const DURACAO_AVISO_MS = 5000;

export function useAvisoDesfazer() {
  const [aviso, setAviso] = useState(null);
  const temporizador = useRef(null);

  const fecharAviso = useCallback(() => {
    clearTimeout(temporizador.current);
    setAviso(null);
  }, []);

  const mostrarAviso = useCallback((texto, aoDesfazer) => {
    clearTimeout(temporizador.current);
    setAviso({ id: Date.now(), texto, aoDesfazer });
    temporizador.current = setTimeout(() => setAviso(null), DURACAO_AVISO_MS);
  }, []);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  return { aviso, mostrarAviso, fecharAviso };
}
