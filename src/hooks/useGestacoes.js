import { useEffect, useRef } from 'react';
import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';
import { gestacaoParaMigrar, gestacaoAtivaDoMembro } from '../utils/gestacao';

// Módulo Gestação (1.20.0): users/{uid}/gestacoes/{id} — uma por gestação,
// com ultrassons, movimentos, contrações e contatos dentro. Formato e regras:
// utils/gestacao.js. Sai junto com o membro (useMembros) e com a conta.
// A regra genérica de subcoleções do firestore.rules já cobre (sem deploy).
export const caminhoGestacoes = (user) => `${getBasePath(user)}/gestacoes`;

// `fichas` (opcional): passa as fichas para copiar sozinho a gestação que
// ainda só existe na Ficha (1.19.0) para a coleção, mantendo o id.
export const useGestacoes = (fichas = null) => {
  const { documentos, loading, definir, atualizar } = useColecaoDoUsuario(caminhoGestacoes, 'gestações');
  const copiadas = useRef(new Set());

  useEffect(() => {
    if (loading || !fichas) return;
    fichas.forEach((ficha) => {
      const m = gestacaoParaMigrar(ficha, documentos, ficha.id);
      if (!m || copiadas.current.has(m.id)) return;
      copiadas.current.add(m.id);
      definir(m.id, m.dados).catch((e) => {
        copiadas.current.delete(m.id);
        console.warn('Gestação da ficha não copiada:', e?.message);
      });
    });
  }, [loading, fichas, documentos]);

  const ativaDe = (membroId, ficha = null) => gestacaoAtivaDoMembro(documentos, ficha, membroId);
  const ativas = documentos.filter((g) => g.ativa);
  const daPessoa = (membroId) => documentos.filter((g) => g.membroId === membroId);

  // Id novo, no mesmo formato do 1.19.0 (as vacinas usam o id na chave).
  const criarGestacao = async (dados) => {
    const id = Date.now().toString(36);
    await definir(id, dados);
    return id;
  };

  return {
    gestacoes: documentos,
    ativas,
    loading,
    ativaDe,
    daPessoa,
    criarGestacao,
    atualizarGestacao: atualizar,
  };
};
