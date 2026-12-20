import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Remédios (1.23.0, aba Remédios da Saúde): users/{uid}/remedios/{id} — um
// por remédio, com membroId e as doses marcadas dentro (formato e regras em
// utils/remedios.js). Sai junto com o membro (useMembros) e com a conta. A
// regra genérica de subcoleções do firestore.rules já cobre (sem deploy).
export const caminhoRemedios = (user) => `${getBasePath(user)}/remedios`;

export const useRemedios = () => {
  const { documentos, loading, criar, atualizar, excluir, definir } = useColecaoDoUsuario(caminhoRemedios, 'remédios');
  const doMembro = (membroId) => documentos.filter((r) => r.membroId === membroId);
  return {
    remedios: documentos,
    loading,
    doMembro,
    criarRemedio: criar,
    atualizarRemedio: atualizar,
    excluirRemedio: excluir,
    definirRemedio: definir,
  };
};
