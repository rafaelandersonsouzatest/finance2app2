import { useState, useEffect } from 'react';
import { collection, addDoc, doc, setDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../auth/useAuth';

// Listener + CRUD de uma coleção simples do usuário, em ordem de criação (a
// mais antiga em cima; ordenado no cliente, sem índice no Firestore). Base dos
// módulos Limpeza (useLimpeza) e Malas (useMalas), em que cada documento já
// traz a sua lista dentro (tarefas do cômodo, itens da mala).
// `caminhoDa(user)`: escrito por extenso em quem usa (`${getBasePath(user)}/comodos`)
// para o guardião da exclusão de conta enxergar a coleção.
export const useColecaoDoUsuario = (caminhoDa, rotulo) => {
  const { user } = useAuth();
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setDocumentos([]);
      setLoading(false);
      return;
    }
    return onSnapshot(
      collection(db, caminhoDa(user)),
      (snap) => {
        const dados = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        dados.sort((a, b) => (a.criadoEm?.seconds ?? Infinity) - (b.criadoEm?.seconds ?? Infinity));
        setDocumentos(dados);
        setLoading(false);
      },
      (err) => {
        console.error(`Erro ao carregar ${rotulo}:`, err);
        setLoading(false);
      }
    );
  }, [user]);

  const criar = async (dados) => {
    const ref = await addDoc(collection(db, caminhoDa(user)), {
      ...dados,
      criadoEm: serverTimestamp(),
      atualizadoEm: serverTimestamp(),
    });
    return ref.id;
  };

  const atualizar = (id, dados) =>
    updateDoc(doc(db, caminhoDa(user), id), { ...dados, atualizadoEm: serverTimestamp() });

  const excluir = (id) => deleteDoc(doc(db, caminhoDa(user), id));

  // Documento de id fixo: cria na primeira gravação, depois só atualiza.
  const definir = (id, dados) =>
    setDoc(doc(db, caminhoDa(user), id), { ...dados, atualizadoEm: serverTimestamp() }, { merge: true });

  return { documentos, loading, criar, atualizar, excluir, definir };
};
