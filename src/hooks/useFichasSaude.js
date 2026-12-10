import { deleteField } from 'firebase/firestore';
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
  // Estado de quem mora em outro estado (1.21.3, utils/vacinas.js ufDoMembro):
  // undefined = "o mesmo da família" (apaga o campo); null = prefere não dizer.
  const definirEstado = (membroId, uf) => definir(membroId, { uf: uf === undefined ? deleteField() : uf });
  return { fichas: documentos, loading, fichaDe, salvarFicha: definir, definirEstado };
};
