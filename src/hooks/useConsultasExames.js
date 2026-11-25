import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Módulo Saúde (2026-11-25): users/{uid}/consultasExames — uma consulta ou um
// exame por documento, com o `membroId` de quem é. Regras: utils/saude.js.
// Ao excluir um membro, os dele vão junto (MembrosScreen → useMembros).
export const caminhoConsultasExames = (user) => `${getBasePath(user)}/consultasExames`;

export const useConsultasExames = () => {
  const { documentos, loading, criar, atualizar, excluir } = useColecaoDoUsuario(
    caminhoConsultasExames,
    'consultas e exames'
  );
  return { itens: documentos, loading, criarItem: criar, atualizarItem: atualizar, excluirItem: excluir };
};
