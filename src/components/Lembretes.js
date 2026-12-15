import { useEffect } from 'react';
import { useLembretesSaude } from '../hooks/useLembretesSaude';
import { ouvirToques } from '../services/notificacoes';
import { navigationRef } from '../navigation/navigationRef';

// Lembretes do app (1.22.0): não desenha nada. Montado uma vez no App.js com
// a conta aberta — mantém os avisos agendados no celular e abre a tela certa
// quando a pessoa toca num aviso. Finanças (vencimentos) entra aqui depois,
// com o próprio hook e outro prefixo.

// Ao abrir pelo aviso com o app fechado, a navegação ainda está montando:
// tenta por até ~5 s.
function abrirQuandoPronto(abrir, tentativas = 25) {
  if (navigationRef.isReady()) abrir();
  else if (tentativas > 0) setTimeout(() => abrirQuandoPronto(abrir, tentativas - 1), 200);
}

export default function Lembretes() {
  useLembretesSaude();

  useEffect(
    () =>
      ouvirToques((dados) => {
        if (dados.modulo !== 'saude' || !dados.membroId) return;
        abrirQuandoPronto(() =>
          navigationRef.navigate('MembroSaude', { membroId: dados.membroId, abrirItemId: dados.itemId })
        );
      }),
    []
  );

  return null;
}
