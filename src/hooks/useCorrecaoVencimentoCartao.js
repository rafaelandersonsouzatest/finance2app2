import { useEffect, useRef, useState } from 'react';
import { collection, doc, getDocs, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../auth/useAuth';
import { getBasePath } from '../utils/firestorePaths';
import {
  planoDeCorrecao,
  textoDoAviso,
  tituloDoAviso,
  CORRECAO_VENCIMENTO_CARTAO,
} from '../utils/corrigirVencimentosCartao';

// Correção única das parcelas de cartão um mês adiantadas (1.21.4 — regras em
// utils/corrigirVencimentosCartao.js). Roda uma vez por conta, ao abrir a
// tela inicial: lê parcelas e cartões, grava em lotes, marca
// `correcoesFeitas` no perfil e devolve o aviso único (ou null).
// Falhou (sem internet): não marca — tenta de novo na próxima abertura.
const LOTE = 400;

export function useCorrecaoVencimentoCartao() {
  const { user, profile, atualizarPerfil } = useAuth();
  const [aviso, setAviso] = useState(null);
  const rodou = useRef(false);

  useEffect(() => {
    if (rodou.current || !user?.uid || !profile) return;
    const feitas = Array.isArray(profile.correcoesFeitas) ? profile.correcoesFeitas : [];
    if (feitas.includes(CORRECAO_VENCIMENTO_CARTAO)) return;
    rodou.current = true;

    (async () => {
      try {
        const basePath = getBasePath(user);
        const [snapParcelas, snapCarteira] = await Promise.all([
          getDocs(collection(db, `${basePath}/cartoes`)),
          getDocs(collection(db, `${basePath}/carteira`)),
        ]);
        const plano = planoDeCorrecao(
          snapParcelas.docs.map((d) => ({ id: d.id, ...d.data() })),
          snapCarteira.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
        const atualizacoes = plano.corrigir.flatMap((c) => c.atualizacoes);
        for (let i = 0; i < atualizacoes.length; i += LOTE) {
          const lote = writeBatch(db);
          atualizacoes
            .slice(i, i + LOTE)
            .forEach(({ id, dados }) => lote.update(doc(db, `${basePath}/cartoes`, id), { ...dados, atualizadoEm: serverTimestamp() }));
          await lote.commit();
        }
        await atualizarPerfil({ correcoesFeitas: [...feitas, CORRECAO_VENCIMENTO_CARTAO] });
        const mensagem = textoDoAviso(plano);
        if (mensagem) setAviso({ titulo: tituloDoAviso(plano), mensagem });
      } catch (e) {
        console.warn('Correção das parcelas de cartão não concluída:', e?.message);
      }
    })();
  }, [user?.uid, profile]);

  return { aviso, fecharAviso: () => setAviso(null) };
}
