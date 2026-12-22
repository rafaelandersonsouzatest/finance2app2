import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Hábitos (1.24.0): users/{uid}/habitos/{id} — um por hábito, com as marcações
// de cada dia dentro (formato e regras em utils/habitos.js). Só do usuário
// principal (decisão de 2026-12-22). Sai junto com a conta. A regra genérica
// de subcoleções do firestore.rules já cobre (sem deploy).
export const caminhoHabitos = (user) => `${getBasePath(user)}/habitos`;

export const useHabitos = () => {
  const { documentos, loading, criar, atualizar, excluir } = useColecaoDoUsuario(caminhoHabitos, 'hábitos');
  return { habitos: documentos, loading, criarHabito: criar, atualizarHabito: atualizar, excluirHabito: excluir };
};
