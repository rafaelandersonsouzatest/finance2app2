import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../auth/useAuth';
import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Vacinas (1.19.0, 2026-11-25): users/{uid}/vacinas/{membroId} — um documento
// por membro com as doses tomadas, "não tomei", aplicações e outras vacinas
// (formato e regras em utils/vacinas.js). Sai junto com o membro
// (useMembros) e com a conta.
export const caminhoVacinas = (user) => `${getBasePath(user)}/vacinas`;

export const useVacinas = () => {
  const { user } = useAuth();
  const { documentos, loading } = useColecaoDoUsuario(caminhoVacinas, 'vacinas');
  const registroDe = (membroId) => documentos.find((d) => d.id === membroId) || null;

  // Grava o registro inteiro (sem merge): tirar uma dose precisa apagar a
  // chave, e o merge do Firestore manteria as antigas.
  const salvarRegistro = (membroId, registro) => {
    const { id: _id, criadoEm: _c, atualizadoEm: _a, ...dados } = registro;
    return setDoc(doc(db, caminhoVacinas(user), membroId), { ...dados, atualizadoEm: serverTimestamp() });
  };

  return { registros: documentos, loading, registroDe, salvarRegistro };
};
