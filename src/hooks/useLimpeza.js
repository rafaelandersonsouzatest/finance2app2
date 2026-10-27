import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Módulo Limpeza e organização (2026-10-27): users/{uid}/comodos — cada
// cômodo com as tarefas dentro ({id, nome, ultimaVez, historico}). Regras:
// utils/limpeza.js.
const caminho = (user) => `${getBasePath(user)}/comodos`;

export const useLimpeza = () => {
  const { documentos, loading, criar, atualizar, excluir } = useColecaoDoUsuario(caminho, 'cômodos');
  return { comodos: documentos, loading, criarComodo: criar, atualizarComodo: atualizar, excluirComodo: excluir };
};
