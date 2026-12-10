import { useEffect, useRef, useState } from 'react';
import { collection, doc, getDocs, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../auth/useAuth';
import { getBasePath } from '../utils/firestorePaths';
import { registrarEvento } from '../utils/registrarEvento';
import {
  planoDeCorrecao,
  reconstruirCorrecao,
  eventoDaCorrecao,
  avisosDaCorrecao,
  textoDoAviso,
  tituloDoAviso,
  CORRECAO_VENCIMENTO_CARTAO,
  CORRECAO_VENCIMENTO_REGISTRO,
} from '../utils/corrigirVencimentosCartao';

// Correção única das parcelas de cartão um mês adiantadas (1.21.4 — regras em
// utils/corrigirVencimentosCartao.js). Roda uma vez por conta, ao abrir a
// tela inicial: lê parcelas e cartões, grava em lotes, marca
// `correcoesFeitas` no perfil e devolve o aviso único (ou null).
// 1.21.5: grava também "Datas corrigidas" na Linha do Tempo de cada compra e
// os avisos da Central de Avisos (users/{uid}/avisos). Quem já tinha corrigido
// na 1.21.4 passa uma vez pela reconstrução (o que foi corrigido é recalculado
// pelas compras) e vê só um lembrete de que pode rever em Avisos.
// Falhou (sem internet): não marca — tenta de novo na próxima abertura.
const LOTE = 400;

async function gravarEmLotes(gravacoes) {
  for (let i = 0; i < gravacoes.length; i += LOTE) {
    const lote = writeBatch(db);
    gravacoes.slice(i, i + LOTE).forEach((gravar) => gravar(lote));
    await lote.commit();
  }
}

export function useCorrecaoVencimentoCartao() {
  const { user, profile, atualizarPerfil } = useAuth();
  const [aviso, setAviso] = useState(null);
  const rodou = useRef(false);

  useEffect(() => {
    if (rodou.current || !user?.uid || !profile) return;
    const feitas = Array.isArray(profile.correcoesFeitas) ? profile.correcoesFeitas : [];
    if (feitas.includes(CORRECAO_VENCIMENTO_REGISTRO)) return;
    rodou.current = true;
    const jaCorrigiu = feitas.includes(CORRECAO_VENCIMENTO_CARTAO);

    (async () => {
      try {
        const basePath = getBasePath(user);
        const [snapParcelas, snapCarteira] = await Promise.all([
          getDocs(collection(db, `${basePath}/cartoes`)),
          getDocs(collection(db, `${basePath}/carteira`)),
        ]);
        const parcelas = snapParcelas.docs.map((d) => {
          const dados = d.data();
          return { id: d.id, ...dados, criadoEm: dados.criadoEm?.toMillis?.() ?? null };
        });
        const cadastrados = snapCarteira.docs.map((d) => ({ id: d.id, ...d.data() }));
        const plano = jaCorrigiu ? reconstruirCorrecao(parcelas, cadastrados) : planoDeCorrecao(parcelas, cadastrados);

        // 1) as datas (só na primeira vez)
        if (!jaCorrigiu) {
          await gravarEmLotes(
            plano.corrigir
              .flatMap((c) => c.atualizacoes)
              .map(({ id, dados }) => (lote) =>
                lote.update(doc(db, `${basePath}/cartoes`, id), { ...dados, atualizadoEm: serverTimestamp() })
              )
          );
          // Marca já: se o resto falhar, a próxima abertura reconstrói os avisos
          // e o histórico pelas compras (sem mexer de novo nas datas).
          await atualizarPerfil({ correcoesFeitas: [...new Set([...feitas, CORRECAO_VENCIMENTO_CARTAO])] });
        }
        // 2) os avisos para rever depois (id fixo: gravar de novo não duplica)
        await gravarEmLotes(
          avisosDaCorrecao(plano).map(({ id, dados }) => (lote) =>
            lote.set(doc(db, `${basePath}/avisos`, id), { ...dados, criadoEm: serverTimestamp() })
          )
        );
        // 3) "Datas corrigidas" no histórico de cada compra
        await Promise.all(
          plano.corrigir.map((c) => registrarEvento(basePath, { ...eventoDaCorrecao(c), usuarioId: user.uid }))
        );
        await atualizarPerfil({
          correcoesFeitas: [...new Set([...feitas, CORRECAO_VENCIMENTO_CARTAO, CORRECAO_VENCIMENTO_REGISTRO])],
        });

        if (jaCorrigiu) {
          if (plano.corrigir.length || plano.conferir.length) {
            setAviso({
              titulo: 'Correções do cartão em Avisos',
              mensagem:
                'As compras no cartão que tiveram as datas corrigidas (e as que ficaram para você conferir) agora estão em Avisos (o sino), com "Ver a compra". No histórico de cada compra aparece "Datas corrigidas".',
            });
          }
        } else {
          const mensagem = textoDoAviso(plano);
          if (mensagem) setAviso({ titulo: tituloDoAviso(plano), mensagem });
        }
      } catch (e) {
        console.warn('Correção das parcelas de cartão não concluída:', e?.message);
      }
    })();
  }, [user?.uid, profile]);

  return { aviso, fecharAviso: () => setAviso(null) };
}
