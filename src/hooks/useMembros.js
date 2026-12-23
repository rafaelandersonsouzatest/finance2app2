import { useState, useEffect, useMemo, createContext, useContext, createElement } from 'react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
  getDocs,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../auth/useAuth';
import { getBasePath } from '../utils/firestorePaths';
import { isMembroProprietario, ordenarMembros, DADOS_DO_MEMBRO, contarRegistros } from '../utils/membros';
import { gerarAvatarPadrao } from '../utils/avatar';

// =========================================================
// 🔹 MEMBROS — fonte única. Guardião único (1.25.1, decisão do usuário):
// a lista é ouvida UMA vez, no MembrosProvider (App.js, logo abaixo do
// AuthProvider), e todas as telas leem dela — o nome aparece na hora em
// qualquer tela (antes cada uma buscava ao abrir e o topo mostrava "Saúde"
// de relance) e o Firestore recebe uma consulta em vez de uma por tela.
// `useMembros()` tem a mesma cara de antes (membros, loading, error e as
// funções de gravar), então nenhuma tela mudou. Sem o Provider (não deveria
// acontecer), o hook volta a ouvir sozinho — nada quebra.
// Troca de conta: a lista acompanha o `user.uid` (sem usuário, vazia).
// =========================================================
function useListaDeMembros(user, ligado) {
  const [membros, setMembros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (!ligado) return undefined;
    if (!user?.uid) {
      setMembros([]);
      setLoading(false);
      return;
    }

    // Conta nova (troca de usuário): volta a "carregando" — a lista vazia por
    // um instante não pode parecer "sem membros" (ex.: primeiro acesso da Saúde).
    setMembros([]);
    setLoading(true);
    setErro(null);
    const ref = collection(db, `${getBasePath(user)}/membros`);
    const q = query(ref, orderBy('criadoEm', 'asc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const lista = snapshot.docs.map((d) => ({
          id: d.id,
          nome: d.data().nome || 'Sem nome',
          ativo: d.data().ativo !== false,
          // 🔹 Avatar vetorial (DiceBear) — ver SPRINT5_DISCOVERY.md e
          // utils/avatar.js. Gerado automaticamente na criação do membro.
          avatar: d.data().avatar || null,
          // 🔹 Identidade (Sprint 5, ver SPRINT5_DISCOVERY.md seção 12):
          // `ehProprietario` marca o membro-espelho do dono da conta (não
          // pode ser excluído); `uid`, quando preenchido, vincula este
          // membro a uma conta real (o próprio dono, ou futuramente outro
          // usuário no Modo Família).
          ehProprietario: d.data().ehProprietario || false,
          uid: d.data().uid || null,
          // 🔹 Data de nascimento (ISO, opcional — Saúde, 2026-11-25): define
          // a ordem dos membros em todo o app (ver ordenarMembros).
          dataNascimento: d.data().dataNascimento || null,
          // 🔹 Sexo (1.19.4, opcional): 'feminino' | 'masculino' |
          // 'naoInformar' | null — curvas de crescimento e gestação na Saúde.
          sexo: d.data().sexo || null,
        }));
        // Dono primeiro, depois do mais velho ao mais novo — ver ordenarMembros.
        setMembros(ordenarMembros(lista));
        setLoading(false);
      },
      (err) => {
        console.error('Erro ao carregar membros:', err);
        setErro(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid, ligado]);

  return useMemo(() => ({ membros, loading, error: erro }), [membros, loading, erro]);
}

const MembrosContext = createContext(null);

export function MembrosProvider({ children }) {
  const { user } = useAuth();
  const estado = useListaDeMembros(user, true);
  return createElement(MembrosContext.Provider, { value: estado }, children);
}

export const useMembros = () => {
  const { user } = useAuth();
  const doGuardiao = useContext(MembrosContext);
  const proprio = useListaDeMembros(user, !doGuardiao);
  const { membros, loading, error: erroDaLista } = doGuardiao || proprio;
  // Erro ao gravar (desta tela); o da lista vem do guardião.
  const [erroAoGravar, setError] = useState(null);
  const error = erroAoGravar || erroDaLista;

  // `extras` (1.20.0, nascimento na Gestação): dataNascimento e sexo já no
  // cadastro. Devolve o id do membro novo.
  const adicionarMembro = async (nome, extras = {}) => {
    if (!user?.uid) throw new Error('Usuário não autenticado.');
    const nomeTrim = (nome || '').trim();
    if (!nomeTrim) throw new Error('Digite um nome antes de adicionar.');

    const duplicado = membros.some(
      (m) => m.nome.toLowerCase() === nomeTrim.toLowerCase()
    );
    if (duplicado) throw new Error('Já existe um membro com esse nome.');

    try {
      const basePath = getBasePath(user);
      const ref = doc(collection(db, `${basePath}/membros`));
      await setDoc(ref, {
        nome: nomeTrim,
        ativo: true,
        avatar: gerarAvatarPadrao(ref.id),
        ...(extras.dataNascimento ? { dataNascimento: extras.dataNascimento } : {}),
        ...(extras.sexo ? { sexo: extras.sexo } : {}),
        criadoEm: serverTimestamp(),
      });
      return ref.id;
    } catch (err) {
      console.error('Erro ao adicionar membro:', err);
      setError(err.message);
      throw err;
    }
  };

  const atualizarMembro = async (id, dados) => {
    if (!user?.uid) throw new Error('Usuário não autenticado.');
    try {
      const basePath = getBasePath(user);
      await updateDoc(doc(db, `${basePath}/membros`, id), {
        ...dados,
        atualizadoEm: serverTimestamp(),
      });
    } catch (err) {
      console.error('Erro ao atualizar membro:', err);
      setError(err.message);
      throw err;
    }
  };

  // 🔹 Arquivar (2026-11-25): o membro sai dos seletores e da Saúde, mas tudo
  // dele continua (ex.: filha que casou e mudou de família). Reversível —
  // mesmo padrão de arquivar cartão (useCarteira).
  const arquivarMembro = (id) => {
    if (isMembroProprietario(membros.find((m) => m.id === id))) {
      throw new Error('Não é possível arquivar o proprietário da conta.');
    }
    return atualizarMembro(id, { ativo: false });
  };
  const reativarMembro = (id) => atualizarMembro(id, { ativo: true });

  // Documentos do membro numa coleção (consulta por `membroId`; sem
  // orderBy, então não precisa de índice).
  const documentosDoMembro = async (colecao, id) => {
    const basePath = getBasePath(user);
    const snap = await getDocs(query(collection(db, `${basePath}/${colecao}`), where('membroId', '==', id)));
    return snap.docs;
  };

  // Quanto há de cada tipo de Finanças no nome do membro (para a pessoa
  // escolher o que apaga) e quantas consultas/exames (saem sempre).
  const contarDadosDoMembro = async (id) => {
    const [financas, saude] = await Promise.all([
      Promise.all(
        DADOS_DO_MEMBRO.map(async (tipo) => {
          const docs = await documentosDoMembro(tipo.colecao, id);
          return { ...tipo, quantidade: contarRegistros(tipo, docs.map((d) => ({ id: d.id, ...d.data() }))) };
        })
      ),
      documentosDoMembro('consultasExames', id),
    ]);
    return { financas, consultas: saude.length };
  };

  // Exclui o membro (2026-11-25). `apagar`: coleções de Finanças
  // (DADOS_DO_MEMBRO) cujos registros dele saem junto — o resto fica, com o
  // nome guardado. A Saúde (consultas, exames, ficha) sai sempre. O membro é
  // apagado por último: se algo falhar no meio, ele continua na lista e dá
  // para tentar de novo.
  const excluirMembro = async (id, { apagar = [] } = {}) => {
    if (!user?.uid) throw new Error('Usuário não autenticado.');

    // 🔹 O membro-espelho do dono da conta não pode ser excluído aqui —
    // excluir a conta em si é um fluxo diferente (ver ContaScreen.js).
    const membro = membros.find((m) => m.id === id);
    if (isMembroProprietario(membro)) {
      throw new Error('Não é possível excluir o proprietário da conta.');
    }

    try {
      const basePath = getBasePath(user);
      const colecoes = [...DADOS_DO_MEMBRO.map((t) => t.colecao).filter((c) => apagar.includes(c)), 'consultasExames', 'gestacoes', 'remedios'];
      const refs = (await Promise.all(colecoes.map((c) => documentosDoMembro(c, id)))).flat().map((d) => d.ref);
      refs.push(doc(db, `${basePath}/fichasSaude`, id), doc(db, `${basePath}/vacinas`, id));
      // Limite do Firestore: 500 operações por lote; fica uma folga.
      for (let i = 0; i < refs.length; i += 400) {
        const lote = writeBatch(db);
        refs.slice(i, i + 400).forEach((ref) => lote.delete(ref));
        await lote.commit();
      }
      const loteFinal = writeBatch(db);
      loteFinal.delete(doc(db, `${basePath}/membros`, id));
      await loteFinal.commit();
    } catch (err) {
      console.error('Erro ao excluir membro:', err);
      setError(err.message);
      throw err;
    }
  };

  return {
    membros,
    loading,
    error,
    adicionarMembro,
    atualizarMembro,
    arquivarMembro,
    reativarMembro,
    contarDadosDoMembro,
    excluirMembro,
  };
};
