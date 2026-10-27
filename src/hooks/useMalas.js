import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Módulo Malas (2026-10-27): users/{uid}/malas — uma por viagem, com os itens
// dentro ({id, nome, categoria, naMala}). Regras: utils/malas.js.
const caminho = (user) => `${getBasePath(user)}/malas`;

export const useMalas = () => {
  const { documentos, loading, criar, atualizar, excluir } = useColecaoDoUsuario(caminho, 'malas');
  return { malas: documentos, loading, criarMala: criar, atualizarMala: atualizar, excluirMala: excluir };
};
