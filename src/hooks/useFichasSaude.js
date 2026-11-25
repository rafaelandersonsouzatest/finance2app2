import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Saúde (2026-11-25): users/{uid}/fichasSaude/{membroId} — a ficha de cada
// membro (por enquanto, o plano de saúde). O documento existir = a pessoa já
// passou pelo primeiro acesso. Sai junto com o membro (useMembros) e com a
// conta. Regras e formato: utils/saude.js.
export const caminhoFichasSaude = (user) => `${getBasePath(user)}/fichasSaude`;

export const useFichasSaude = () => {
  const { documentos, loading, definir } = useColecaoDoUsuario(caminhoFichasSaude, 'fichas de saúde');
  const fichaDe = (membroId) => documentos.find((f) => f.id === membroId) || null;
  return { fichas: documentos, loading, fichaDe, salvarFicha: definir };
};
