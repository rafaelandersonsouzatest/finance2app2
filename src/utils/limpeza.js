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

// "Casa toda" (aba própria): tarefas que não são de um cômodo. Guardada como um
// cômodo especial, com id fixo, para reaproveitar tudo (data, histórico).
export const CASA_TODA = {
  id: 'casaToda',
  nome: 'Casa toda',
  icone: 'home-variant-outline',
  tarefas: ['Limpar os ralos', 'Trocar lâmpadas queimadas', 'Lavar e pendurar a roupa', 'Recolher e dobrar a roupa',
    'Trocar o filtro de água', 'Tirar o lixo', 'Regar as plantas', 'Limpar as janelas', 'Tirar teias de aranha'],
};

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
  const sugerido = comodo?.casaToda ? CASA_TODA : comodoSugerido(comodo?.nome);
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

// Histórico: datas sem repetir, a mais recente primeiro, só as 10 últimas.
const arrumarHistorico = (datas) => [...new Set(datas)].sort().reverse().slice(0, HISTORICO_MAXIMO);

// Feito num dia (hoje ou outro — "feito em outro dia"). A última vez é sempre
// a data mais recente: registrar terça depois de quinta não muda a última vez.
export const registrarFeita = (tarefa, data) => {
  const historico = arrumarHistorico([data, ...(tarefa.historico || [])]);
  return { ...tarefa, historico, ultimaVez: historico[0] || null };
};

// Apagar uma data do histórico (registrada por engano).
export const removerData = (tarefa, data) => {
  const historico = (tarefa.historico || []).filter((d) => d !== data);
  return { ...tarefa, historico, ultimaVez: historico[0] || null };
};

// Toque no círculo: feito hoje; tocar de novo no mesmo dia desfaz (foi engano).
export const alternarFeita = (tarefa, hoje) =>
  (tarefa.historico || []).includes(hoje) ? removerData(tarefa, hoje) : registrarFeita(tarefa, hoje);

// Cômodo inteiro feito num dia: as tarefas que ainda não têm essa data.
export const comodoInteiroFeito = (comodo, data) => ({
  tarefas: (comodo.tarefas || []).map((t) => ((t.historico || []).includes(data) ? t : registrarFeita(t, data))),
  ultimaVez: [comodo.ultimaVez, data].filter(Boolean).sort().pop(),
});

// "Desfazer" do cômodo inteiro: tira a data só das tarefas que não a tinham
// antes (`antes` = o cômodo no momento de marcar) e volta a última vez do
// cômodo. Parte do cômodo `atual`, para não perder o que mudou nesse meio-tempo.
export const desfazerComodoInteiro = (antes, atual, data) => {
  const tinham = new Set((antes.tarefas || []).filter((t) => (t.historico || []).includes(data)).map((t) => t.id));
  return {
    tarefas: (atual.tarefas || []).map((t) => (tinham.has(t.id) ? t : removerData(t, data))),
    ultimaVez: antes.ultimaVez || null,
  };
};

// "Desmarcar a última vez" do cômodo inteiro (segurar o ✓): tira a data de
// TODAS as tarefas, inclusive as marcadas sozinhas nesse dia (decisão do
// usuário, 2026-11-15). Se a última vez do cômodo era essa data, ela sai
// (a do cômodo passa a vir das tarefas).
export const desmarcarComodoInteiro = (comodo, data) => ({
  tarefas: (comodo.tarefas || []).map((t) => removerData(t, data)),
  ultimaVez: comodo.ultimaVez === data ? null : comodo.ultimaVez || null,
});

// "Desfazer" do desmarcar: devolve a data às tarefas que a tinham antes.
export const refazerComodoInteiro = (antes, atual, data) => {
  const tinham = new Set((antes.tarefas || []).filter((t) => (t.historico || []).includes(data)).map((t) => t.id));
  return {
    tarefas: (atual.tarefas || []).map((t) => (tinham.has(t.id) ? registrarFeita(t, data) : t)),
    ultimaVez: antes.ultimaVez || null,
  };
};

export const tudoFeitoHoje = (comodo, hoje) => {
  const tarefas = comodo.tarefas || [];
  if (tarefas.length === 0) return comodo.ultimaVez === hoje;
  return tarefas.every((t) => t.ultimaVez === hoje);
};

// ---------- Agenda: repetir e agendar (2026-10-27) ----------
// Na tarefa: `frequencia` = null | { tipo: 'dias', aCada: 7 } | { tipo: 'semana', dias: [1, 4] }
// (0 = domingo) e `agendadaPara` (um dia, uma vez só) + `agendadaEm` (quando foi agendada).

const paraUTC = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const deUTC = (data) =>
  `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, '0')}-${String(data.getUTCDate()).padStart(2, '0')}`;

export const somarDias = (iso, dias) => {
  const data = paraUTC(iso);
  data.setUTCDate(data.getUTCDate() + dias);
  return deUTC(data);
};

export const diaDaSemana = (iso) => paraUTC(iso).getUTCDay();

export const DIAS_DA_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// Próxima vez pela repetição: "a cada X dias" conta da última vez; "dias da
// semana" é o primeiro desses dias depois da última vez. Nunca feita: a partir
// de `frequencia.inicio` (dia escolhido ao criar pelo calendário) ou de hoje.
export const proximaPorFrequencia = (tarefa, hoje) => {
  const f = tarefa.frequencia;
  const comeco = f?.inicio || hoje;
  if (f?.tipo === 'dias' && f.aCada > 0) {
    return tarefa.ultimaVez ? somarDias(tarefa.ultimaVez, f.aCada) : comeco;
  }
  if (f?.tipo === 'semana' && f.dias?.length) {
    const inicio = tarefa.ultimaVez ? somarDias(tarefa.ultimaVez, 1) : comeco;
    for (let i = 0; i < 7; i++) {
      const dia = somarDias(inicio, i);
      if (f.dias.includes(diaDaSemana(dia))) return dia;
    }
  }
  return null;
};

// O agendamento vale até a tarefa ser feita: no dia agendado (ou depois) ou
// em qualquer dia depois de ter sido agendada (fez antes do dia). Calculado,
// não apagado: desfazer o "feito" traz o agendamento de volta.
export const agendamentoPendente = (tarefa) => {
  if (!tarefa.agendadaPara) return false;
  return !(tarefa.historico || []).some(
    (d) => d >= tarefa.agendadaPara || (tarefa.agendadaEm && d > tarefa.agendadaEm)
  );
};

// Próxima vez (a mais cedo entre a repetição e o agendamento), ou null.
export const proximaData = (tarefa, hoje) =>
  [proximaPorFrequencia(tarefa, hoje), agendamentoPendente(tarefa) ? tarefa.agendadaPara : null]
    .filter(Boolean)
    .sort()[0] || null;

// Dias até a próxima vez (negativo = atrasada), ou null se não tem agenda.
export const diasParaProxima = (tarefa, hoje) => {
  const proxima = proximaData(tarefa, hoje);
  return proxima ? diasEntre(hoje, proxima) : null;
};

export const textoProxima = (tarefa, hoje) => {
  const dias = diasParaProxima(tarefa, hoje);
  if (dias === null) return null;
  if (dias < 0) return dias === -1 ? 'Atrasada desde ontem' : `Atrasada há ${-dias} dias`;
  if (dias === 0) return 'Para hoje';
  if (dias === 1) return 'Amanhã';
  if (dias < 7) return `${DIAS_DA_SEMANA[diaDaSemana(proximaData(tarefa, hoje))]} (em ${dias} dias)`;
  return `Em ${dias} dias`;
};

export const textoFrequencia = (frequencia) => {
  if (frequencia?.tipo === 'dias' && frequencia.aCada > 0) {
    return frequencia.aCada === 1 ? 'Todo dia' : `A cada ${frequencia.aCada} dias`;
  }
  if (frequencia?.tipo === 'semana' && frequencia.dias?.length) {
    if (frequencia.dias.length === 7) return 'Todo dia';
    const nomes = [...frequencia.dias].sort().map((d) => DIAS_DA_SEMANA[d]);
    return nomes.length === 1 ? `Toda ${nomes[0].toLowerCase()}` : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
  }
  return null;
};

// Agenda da casa (aba Hoje): tarefas atrasadas, de hoje e dos próximos dias,
// de todos os cômodos e da Casa toda, da mais atrasada para a mais distante.
export const agendaDaCasa = (comodos, hoje, diasAFrente = 7) =>
  comodos
    .flatMap((comodo) =>
      (comodo.tarefas || []).map((tarefa) => ({ comodo, tarefa, dias: diasParaProxima(tarefa, hoje) }))
    )
    .filter((x) => x.dias !== null && x.dias <= diasAFrente)
    .sort((a, b) => a.dias - b.dias || a.tarefa.nome.localeCompare(b.tarefa.nome));

// Agenda escolhida para uma tarefa (pelo calendário): sem repetição, fica
// agendada para o dia; com repetição, a primeira vez é no dia.
export const aplicarAgenda = (tarefa, { data, frequencia }, hoje) =>
  frequencia
    ? { ...tarefa, frequencia: { ...frequencia, inicio: data } }
    : { ...tarefa, agendadaPara: data, agendadaEm: hoje };

// Tarefa com o mesmo nome (sem ligar para acento/maiúscula), se já existe.
export const tarefaComNome = (tarefas = [], nome) =>
  tarefas.find((t) => normalizarTexto(t.nome) === normalizarTexto(nome)) || null;

// Próxima vez pela repetição depois de um dia (para projetar o calendário).
const seguintePorFrequencia = (frequencia, dia) => {
  if (frequencia?.tipo === 'dias' && frequencia.aCada > 0) return somarDias(dia, frequencia.aCada);
  if (frequencia?.tipo === 'semana' && frequencia.dias?.length) {
    for (let i = 1; i <= 7; i++) {
      const proximo = somarDias(dia, i);
      if (frequencia.dias.includes(diaDaSemana(proximo))) return proximo;
    }
  }
  return null;
};

// Calendário da Limpeza (ícone 📅): para cada dia do mês (`mes` 1–12), o que
// foi feito (histórico) e o que está previsto (agendamento e repetições). Uma
// previsão atrasada fica no dia em que venceu (`atrasada`); as repetições
// seguintes contam como se ela fosse feita hoje.
export const agendaDoMes = (comodos, ano, mes, hoje) => {
  const prefixo = `${ano}-${String(mes).padStart(2, '0')}`;
  const fimDoMes = somarDias(`${mes === 12 ? ano + 1 : ano}-${String((mes % 12) + 1).padStart(2, '0')}-01`, -1);
  const dias = {};
  const doDia = (data) => {
    if (!dias[data]) dias[data] = { feitas: [], previstas: [] };
    return dias[data];
  };

  for (const comodo of comodos) {
    for (const tarefa of comodo.tarefas || []) {
      (tarefa.historico || [])
        .filter((d) => d.startsWith(prefixo))
        .forEach((d) => doDia(d).feitas.push({ comodo, tarefa }));

      const previstas = new Set();
      if (agendamentoPendente(tarefa)) previstas.add(tarefa.agendadaPara);
      let dia = proximaPorFrequencia(tarefa, hoje);
      if (dia) {
        previstas.add(dia);
        // Atrasada: as próximas contam a partir de hoje.
        let base = dia < hoje ? hoje : dia;
        for (let i = 0; i < 62 && base <= fimDoMes; i++) {
          base = seguintePorFrequencia(tarefa.frequencia, base);
          if (!base) break;
          previstas.add(base);
        }
      }
      [...previstas]
        .filter((d) => d.startsWith(prefixo))
        .forEach((d) => doDia(d).previstas.push({ comodo, tarefa, atrasada: d < hoje }));
    }
  }
  return dias;
};

export const atrasadasDoComodo = (comodo, hoje) =>
  (comodo.tarefas || []).filter((t) => (diasParaProxima(t, hoje) ?? 0) < 0).length;

// Última vez que algo foi feito no cômodo (o cômodo inteiro ou qualquer tarefa).
export const ultimaVezDoComodo = (comodo) =>
  [comodo.ultimaVez, ...(comodo.tarefas || []).map((t) => t.ultimaVez)]
    .filter(Boolean)
    .sort()
    .pop() || null;
