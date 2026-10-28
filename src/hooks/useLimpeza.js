import { getBasePath } from '../utils/firestorePaths';
import { CASA_TODA } from '../utils/limpeza';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Módulo Limpeza e organização (2026-10-27): users/{uid}/comodos — cada
// cômodo com as tarefas dentro ({id, nome, ultimaVez, historico}). A aba
// "Casa toda" (tarefas que não são de um cômodo) é o documento de id fixo
// CASA_TODA.id, criado na primeira tarefa. Regras: utils/limpeza.js.
const caminho = (user) => `${getBasePath(user)}/comodos`;

export const useLimpeza = () => {
  const { documentos, loading, criar, atualizar, excluir, definir } = useColecaoDoUsuario(caminho, 'cômodos');
  const casaToda = documentos.find((d) => d.id === CASA_TODA.id) || {
    id: CASA_TODA.id,
    nome: CASA_TODA.nome,
    icone: CASA_TODA.icone,
    casaToda: true,
    tarefas: [],
  };

  const salvarCasaToda = (dados) =>
    definir(CASA_TODA.id, { nome: CASA_TODA.nome, icone: CASA_TODA.icone, casaToda: true, ...dados });

  // Tarefas de qualquer cômodo, inclusive da Casa toda (aba Hoje, calendário).
  const salvarTarefasDe = (comodo, tarefas) =>
    comodo.id === CASA_TODA.id ? salvarCasaToda({ tarefas }) : atualizar(comodo.id, { tarefas });

  return {
    comodos: documentos.filter((d) => d.id !== CASA_TODA.id),
    casaToda,
    loading,
    salvarTarefasDe,
    criarComodo: criar,
    atualizarComodo: atualizar,
    excluirComodo: excluir,
    salvarCasaToda,
  };
};
