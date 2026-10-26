import { useState, useEffect } from 'react';
import {
  collection,
  addDoc,
  doc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  orderBy,
  query,
  runTransaction,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../auth/useAuth';
import { getBasePath } from '../utils/firestorePaths';
import { registrarEvento } from '../utils/registrarEvento';
import { detectarAlteracoes } from '../utils/linhaDoTempoConfig';

// ================================
// 🔹 Funções utilitárias
// ================================

// Converte string "10,50" ou "10.50" em número seguro
const parseNumber = (raw) => {
  if (raw === undefined || raw === null) return 0;
  const s = String(raw).trim().replace(/\s/g, '').replace(',', '.');
  const n = Number(s);
  return isNaN(n) ? 0 : n;
};

// 🔹 Regra de negócio: o saldo de um investimento nunca pode ficar negativo.
// calcSaldoReal calcula o valor sem esconder nada — é essa versão que as
// operações abaixo usam para DECIDIR se podem prosseguir. calcValorAtual
// (com Math.max) é só a rede de segurança visual para exibir dados antigos
// que porventura já estejam inconsistentes; não é mais a fonte da regra.
const calcSaldoReal = (valorInicial, movimentacoes = []) => {
  const base = parseNumber(valorInicial);
  return movimentacoes.reduce((acc, mov) => {
    const v = parseNumber(mov.valor ?? 0);
    return acc + (mov.tipo === 'Aporte' ? v : -v);
  }, base);
};

// Recalcula o valor atual de um investimento (para exibição)
const calcValorAtual = (valorInicial, movimentacoes = []) =>
  Math.max(0, calcSaldoReal(valorInicial, movimentacoes));

// ================================
// 🔹 HOOK PRINCIPAL
// ================================
export const useInvestimentos = () => {
  const [investimentos, setInvestimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  // ================================
  // 🔹 Carregar investimentos (tempo real)
  // ================================
  useEffect(() => {
    if (!user) {
      setInvestimentos([]);
      setLoading(false);
      return;
    }

    const basePath = getBasePath(user);
    const ref = collection(db, `${basePath}/investimentos`);
    // Ordem de criação: mais antigo em cima, mais novo embaixo (regra do
    // usuário, 2026-10-20 — antes era o mais recente em cima).
    const q = query(ref, orderBy('criadoEm', 'asc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((d) => {
          const docData = d.data();
          const valorInicial = parseNumber(docData.valorInicial ?? 0);
          const movimentacoes = Array.isArray(docData.movimentacoes)
            ? docData.movimentacoes
            : [];
          const valorAtual = calcValorAtual(valorInicial, movimentacoes);

          return {
            id: d.id,
            ...docData,
            valorInicial,
            valorAtual,
            meta: parseNumber(docData.meta ?? 0),
            movimentacoes,
          };
        });
        setInvestimentos(data);
        setLoading(false);
      },
      (err) => {
        console.error('Erro no snapshot de investimentos:', err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // ================================
  // ➕ Criar investimento
  // ================================
  const addInvestment = async (investment) => {
    if (!user) throw new Error('Usuário não autenticado.');
    try {
      const basePath = getBasePath(user);
      const valorInicial = parseNumber(
        investment.valorInicial ?? investment.valorAtual ?? 0
      );
      const novo = {
        nome: investment.nome || 'Sem nome',
        instituicao: investment.instituicao || '',
        valorInicial,
        valorAtual: valorInicial,
        meta: parseNumber(investment.meta ?? 0),
        movimentacoes: [],
        criadoEm: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, `${basePath}/investimentos`), novo);

      await registrarEvento(basePath, {
        acao: 'criado',
        entidade: 'investimento',
        entidadeId: docRef.id,
        origem: { agente: 'usuario', canal: 'criacao' },
        usuarioId: user.uid,
      });
    } catch (err) {
      console.error('Erro ao adicionar investimento:', err);
      setError(err.message);
      throw err;
    }
  };

  // ================================
  // ✏️ Atualizar investimento
  // ================================
  const updateInvestment = async (id, dadosAtualizados) => {
    if (!user) throw new Error('Usuário não autenticado.');
    try {
      const basePath = getBasePath(user);
      const investmentRef = doc(db, `${basePath}/investimentos`, id);

      // 🔹 Calculado dentro da transação (só lá temos o `atual` correto),
      // mas o evento só é registrado depois dela terminar — uma transação
      // pode ser reexecutada pelo Firestore em caso de conflito, e
      // `registrarEvento` não é uma operação de transação (tx.get/tx.set/
      // tx.update/tx.delete), então não pode entrar ali dentro sem risco de
      // duplicar em cada nova tentativa.
      let alteracoesCampos = {};

      // 🔹 `runTransaction` em vez de getDoc+updateDoc: se dois dispositivos
      // editarem o mesmo investimento ao mesmo tempo, o Firestore reexecuta
      // esta função automaticamente com os dados mais recentes em vez de um
      // simplesmente sobrescrever o outro (ver ARQUITETURA.md seção 20).
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(investmentRef);
        if (!snap.exists()) throw new Error('Investimento não encontrado.');

        const atual = snap.data();
        alteracoesCampos = detectarAlteracoes('investimento', atual, dadosAtualizados);

        const movs = atual.movimentacoes || [];
        const novoValorInicial = parseNumber(
          dadosAtualizados.valorInicial ?? atual.valorInicial ?? 0
        );

        const saldoReal = calcSaldoReal(novoValorInicial, movs);
        if (saldoReal < 0) {
          throw new Error(
            'Esse valor inicial deixaria o saldo do investimento negativo, considerando as movimentações já registradas.'
          );
        }

        tx.update(investmentRef, {
          nome: dadosAtualizados.nome || atual.nome || 'Sem nome',
          // Opcional: apagar o campo na edição tem que valer (por isso `??`).
          instituicao: dadosAtualizados.instituicao ?? atual.instituicao ?? '',
          valorInicial: novoValorInicial,
          valorAtual: saldoReal,
          meta: parseNumber(dadosAtualizados.meta ?? atual.meta ?? 0),
          atualizadoEm: serverTimestamp(),
        });
      });

      if (Object.keys(alteracoesCampos).length > 0) {
        await registrarEvento(basePath, {
          acao: 'editado',
          entidade: 'investimento',
          entidadeId: id,
          alteracoes: alteracoesCampos,
          origem: { agente: 'usuario', canal: 'edicao' },
          usuarioId: user.uid,
        });
      }
    } catch (err) {
      console.error('Erro ao atualizar investimento:', err);
      setError(err.message);
      throw err;
    }
  };

  // ================================
  // ❌ Deletar investimento
  // ================================
  const deleteInvestment = async (id) => {
    if (!user) throw new Error('Usuário não autenticado.');
    try {
      const basePath = getBasePath(user);
      await deleteDoc(doc(db, `${basePath}/investimentos`, id));
      await registrarEvento(basePath, {
        acao: 'excluido',
        entidade: 'investimento',
        entidadeId: id,
        origem: { agente: 'usuario', canal: 'exclusao' },
        usuarioId: user.uid,
      });
    } catch (err) {
      console.error('Erro ao deletar investimento:', err);
      setError(err.message);
      throw err;
    }
  };

  // ================================
  // ➕ Adicionar movimentação
  // ================================
  const addTransaction = async (investmentId, transaction) => {
    if (!user) throw new Error('Usuário não autenticado.');
    try {
      const basePath = getBasePath(user);
      const investmentRef = doc(db, `${basePath}/investimentos`, investmentId);

      // 🔹 `runTransaction` — ver comentário em updateInvestment. Aqui
      // importa ainda mais: duas retiradas simultâneas em dispositivos
      // diferentes, cada uma vendo o saldo sem a outra, poderiam aprovar as
      // duas mesmo sem saldo suficiente para as duas juntas.
      await runTransaction(db, async (tx) => {
        const docSnap = await tx.get(investmentRef);
        if (!docSnap.exists()) throw new Error('Investimento não encontrado.');
        const data = docSnap.data();
        const movs = data.movimentacoes || [];

        const novaMov = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          tipo: transaction.tipo || 'Aporte',
          descricao: transaction.descricao || '',
          valor: parseNumber(transaction.valor ?? 0),
          data: transaction.data || new Date().toISOString(),
        };

        const novasMovs = [...movs, novaMov];
        const saldoReal = calcSaldoReal(data.valorInicial, novasMovs);
        if (saldoReal < 0) {
          throw new Error('Saldo insuficiente para essa retirada.');
        }

        tx.update(investmentRef, {
          movimentacoes: novasMovs,
          valorAtual: saldoReal,
          atualizadoEm: serverTimestamp(),
        });
      });
    } catch (err) {
      console.error('Erro ao adicionar movimentação:', err);
      setError(err.message);
      throw err;
    }
  };

  // ================================
  // ✏️ Editar movimentação
  // ================================
  const updateTransaction = async (
    investmentId,
    transactionId,
    updatedTransaction
  ) => {
    if (!user) throw new Error('Usuário não autenticado.');
    try {
      const basePath = getBasePath(user);
      const investmentRef = doc(db, `${basePath}/investimentos`, investmentId);

      // 🔹 `runTransaction` — ver comentário em updateInvestment.
      await runTransaction(db, async (tx) => {
        const docSnap = await tx.get(investmentRef);
        if (!docSnap.exists()) throw new Error('Investimento não encontrado.');
        const data = docSnap.data();
        const movs = data.movimentacoes || [];

        const novasMovs = movs.map((mov) =>
          mov.id === transactionId
            ? {
                ...mov,
                ...updatedTransaction,
                valor: parseNumber(updatedTransaction.valor ?? mov.valor ?? 0),
              }
            : mov
        );

        const saldoReal = calcSaldoReal(data.valorInicial, novasMovs);
        if (saldoReal < 0) {
          throw new Error(
            'Essa alteração deixaria o saldo do investimento negativo.'
          );
        }

        tx.update(investmentRef, {
          movimentacoes: novasMovs,
          valorAtual: saldoReal,
          atualizadoEm: serverTimestamp(),
        });
      });
    } catch (err) {
      console.error('Erro ao editar movimentação:', err);
      setError(err.message);
      throw err;
    }
  };

  // ================================
  // ❌ Deletar movimentação
  // ================================
  const deleteTransaction = async (investmentId, transactionId) => {
    if (!user) throw new Error('Usuário não autenticado.');
    try {
      const basePath = getBasePath(user);
      const investmentRef = doc(db, `${basePath}/investimentos`, investmentId);

      // 🔹 `runTransaction` — ver comentário em updateInvestment.
      await runTransaction(db, async (tx) => {
        const docSnap = await tx.get(investmentRef);
        if (!docSnap.exists()) throw new Error('Investimento não encontrado.');
        const data = docSnap.data();
        const movs = data.movimentacoes || [];

        const novasMovs = movs.filter((mov) => mov.id !== transactionId);

        const saldoReal = calcSaldoReal(data.valorInicial, novasMovs);
        if (saldoReal < 0) {
          throw new Error(
            'Não é possível excluir: essa movimentação deixaria o saldo do investimento negativo (provavelmente há uma retirada registrada que depende dela).'
          );
        }

        tx.update(investmentRef, {
          movimentacoes: novasMovs,
          valorAtual: saldoReal,
          atualizadoEm: serverTimestamp(),
        });
      });
    } catch (err) {
      console.error('Erro ao deletar movimentação:', err);
      setError(err.message);
      throw err;
    }
  };

  return {
    investimentos,
    loading,
    error,
    addInvestment,
    updateInvestment,
    deleteInvestment,
    addTransaction,
    updateTransaction,
    deleteTransaction,
  };
};
