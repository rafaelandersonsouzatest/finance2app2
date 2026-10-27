import { normalizarTexto } from './mercado';

// Módulo Limpeza e organização (2026-10-27): regras e cálculos, sem tela nem
// Firestore (testados em __tests__/limpeza.test.js). Cada cômodo tem tarefas;
// "feito" grava a data de hoje (não fica um check para desmarcar depois) e cada
// tarefa guarda as últimas vezes (decisões do usuário). Datas em yyyy-mm-dd.

export const HISTORICO_MAXIMO = 10;

// Cômodos sugeridos: ícone e tarefas que já vêm ao criar (dá para tirar e pôr).
export const COMODOS_SUGERIDOS = [
  {
    nome: 'Cozinha',
    icone: 'stove',
    tarefas: ['Lavar a louça', 'Limpar o fogão', 'Limpar a pia', 'Limpar a geladeira', 'Passar pano no chão', 'Tirar o lixo', 'Organizar os armários'],
  },
  {
    nome: 'Banheiro',
    icone: 'shower-head',
    tarefas: ['Lavar o vaso', 'Limpar a pia e o espelho', 'Lavar o box', 'Trocar as toalhas', 'Passar pano no chão', 'Tirar o lixo'],
  },
  {
    nome: 'Quarto',
    icone: 'bed-outline',
    tarefas: ['Trocar a roupa de cama', 'Tirar o pó', 'Varrer ou aspirar', 'Organizar o guarda-roupa'],
  },
  {
    nome: 'Sala',
    icone: 'sofa-outline',
    tarefas: ['Tirar o pó', 'Aspirar o sofá', 'Varrer ou aspirar', 'Passar pano no chão', 'Organizar a estante'],
  },
  {
    nome: 'Área de serviço',
    icone: 'washing-machine',
    tarefas: ['Lavar a roupa', 'Passar a roupa', 'Limpar o tanque', 'Organizar os produtos de limpeza'],
  },
  {
    nome: 'Quarto das crianças',
    icone: 'teddy-bear',
    tarefas: ['Organizar os brinquedos', 'Trocar a roupa de cama', 'Tirar o pó', 'Varrer ou aspirar'],
  },
  {
    nome: 'Escritório',
    icone: 'desk',
    tarefas: ['Organizar a mesa', 'Tirar o pó', 'Organizar os papéis'],
  },
  {
    nome: 'Garagem',
    icone: 'garage',
    tarefas: ['Varrer', 'Organizar as ferramentas'],
  },
  {
    nome: 'Quintal',
    icone: 'flower-outline',
    tarefas: ['Varrer', 'Regar as plantas', 'Lavar o chão'],
  },
];

const ICONE_PADRAO = 'home-outline';

export const comodoSugerido = (nome) =>
  COMODOS_SUGERIDOS.find((c) => normalizarTexto(c.nome) === normalizarTexto(nome)) || null;

export const novaTarefa = (nome) => ({
  id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
  nome: nome.trim(),
  ultimaVez: null,
  historico: [],
});

// Cômodo novo: nome conhecido já vem com ícone e tarefas sugeridas.
export const novoComodo = (nome) => {
  const sugerido = comodoSugerido(nome);
  return {
    nome: nome.trim(),
    icone: sugerido?.icone || ICONE_PADRAO,
    tarefas: (sugerido?.tarefas || []).map(novaTarefa),
    ultimaVez: null,
  };
};

// Tarefas sugeridas para o cômodo que ele ainda não tem.
export const tarefasSugeridas = (comodo) => {
  const sugerido = comodoSugerido(comodo?.nome);
  if (!sugerido) return [];
  const tem = new Set((comodo.tarefas || []).map((t) => normalizarTexto(t.nome)));
  return sugerido.tarefas.filter((t) => !tem.has(normalizarTexto(t)));
};

// Dias inteiros entre duas datas yyyy-mm-dd (pelo calendário, não por horas).
export const diasEntre = (deISO, ateISO) => {
  if (!deISO || !ateISO) return null;
  const [a, b] = [deISO, ateISO].map((iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  });
  return Math.round((b - a) / 86400000);
};

// "hoje", "ontem", "há 5 dias" ou "nunca".
export const textoDesde = (data, hoje) => {
  const dias = diasEntre(data, hoje);
  if (dias === null) return 'nunca';
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  return `há ${dias} dias`;
};

export const textoUltimaVez = (ultimaVez, hoje) =>
  ultimaVez ? `Feito ${textoDesde(ultimaVez, hoje)}` : 'Nunca feito';

// "Feito" numa tarefa: grava hoje no histórico (as 10 últimas, a mais recente
// primeiro). Tocar de novo no mesmo dia desfaz (foi engano).
export const alternarFeita = (tarefa, hoje) => {
  const historico = tarefa.historico || [];
  if (historico[0] === hoje) {
    const resto = historico.slice(1);
    return { ...tarefa, historico: resto, ultimaVez: resto[0] || null };
  }
  return { ...tarefa, historico: [hoje, ...historico].slice(0, HISTORICO_MAXIMO), ultimaVez: hoje };
};

// Cômodo inteiro feito hoje: todas as tarefas que ainda não foram feitas hoje.
export const comodoInteiroFeito = (comodo, hoje) => ({
  tarefas: (comodo.tarefas || []).map((t) => (t.ultimaVez === hoje ? t : alternarFeita(t, hoje))),
  ultimaVez: hoje,
});

export const tudoFeitoHoje = (comodo, hoje) => {
  const tarefas = comodo.tarefas || [];
  if (tarefas.length === 0) return comodo.ultimaVez === hoje;
  return tarefas.every((t) => t.ultimaVez === hoje);
};

// Última vez que algo foi feito no cômodo (o cômodo inteiro ou qualquer tarefa).
export const ultimaVezDoComodo = (comodo) =>
  [comodo.ultimaVez, ...(comodo.tarefas || []).map((t) => t.ultimaVez)]
    .filter(Boolean)
    .sort()
    .pop() || null;
