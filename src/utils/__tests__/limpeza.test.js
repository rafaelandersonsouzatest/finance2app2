import {
  novoComodo,
  tarefasSugeridas,
  diasEntre,
  textoUltimaVez,
  alternarFeita,
  registrarFeita,
  removerData,
  comodoInteiroFeito,
  desfazerComodoInteiro,
  desmarcarComodoInteiro,
  refazerComodoInteiro,
  tudoFeitoHoje,
  ultimaVezDoComodo,
  HISTORICO_MAXIMO,
  somarDias,
  diaDaSemana,
  proximaData,
  textoProxima,
  textoFrequencia,
  agendamentoPendente,
  agendaDaCasa,
  atrasadasDoComodo,
  agendaDoMes,
  aplicarAgenda,
  tarefaComNome,
} from '../limpeza';

const tarefa = (nome, historico = []) => ({ id: nome, nome, historico, ultimaVez: historico[0] || null });

describe('cômodos', () => {
  it('cômodo conhecido já vem com ícone e tarefas; outro, vazio', () => {
    const cozinha = novoComodo(' cozinha ');
    expect(cozinha.nome).toBe('cozinha');
    expect(cozinha.icone).toBe('stove');
    expect(cozinha.tarefas.length).toBeGreaterThan(3);
    expect(cozinha.tarefas[0]).toMatchObject({ ultimaVez: null, historico: [] });
    expect(novoComodo('Varanda')).toMatchObject({ icone: 'home-outline', tarefas: [] });
  });

  it('sugere só as tarefas que o cômodo ainda não tem', () => {
    const banheiro = { nome: 'Banheiro', tarefas: [tarefa('Lavar o vaso'), tarefa('Tirar o lixo')] };
    const sugeridas = tarefasSugeridas(banheiro);
    expect(sugeridas).not.toContain('Lavar o vaso');
    expect(sugeridas).toContain('Lavar o box');
    expect(tarefasSugeridas({ nome: 'Varanda', tarefas: [] })).toEqual([]);
  });
});

describe('última vez', () => {
  it('conta dias pelo calendário, inclusive virando o mês', () => {
    expect(diasEntre('2026-10-27', '2026-10-27')).toBe(0);
    expect(diasEntre('2026-09-30', '2026-10-01')).toBe(1);
    expect(diasEntre('2026-02-20', '2026-03-02')).toBe(10);
    expect(diasEntre(null, '2026-10-27')).toBeNull();
  });

  it('texto amigável', () => {
    expect(textoUltimaVez(null, '2026-10-27')).toBe('Nunca feito');
    expect(textoUltimaVez('2026-10-27', '2026-10-27')).toBe('Feito hoje');
    expect(textoUltimaVez('2026-10-26', '2026-10-27')).toBe('Feito ontem');
    expect(textoUltimaVez('2026-10-20', '2026-10-27')).toBe('Feito há 7 dias');
  });
});

describe('marcar como feito', () => {
  it('grava hoje no topo do histórico; tocar de novo no mesmo dia desfaz', () => {
    const t = tarefa('Varrer', ['2026-10-20']);
    const feita = alternarFeita(t, '2026-10-27');
    expect(feita.ultimaVez).toBe('2026-10-27');
    expect(feita.historico).toEqual(['2026-10-27', '2026-10-20']);
    const desfeita = alternarFeita(feita, '2026-10-27');
    expect(desfeita.ultimaVez).toBe('2026-10-20');
    expect(desfeita.historico).toEqual(['2026-10-20']);
    expect(alternarFeita(tarefa('Nova'), '2026-10-27').ultimaVez).toBe('2026-10-27');
    expect(alternarFeita(alternarFeita(tarefa('Nova'), '2026-10-27'), '2026-10-27').ultimaVez).toBeNull();
  });

  it('feito em outro dia: entra em ordem e não muda a última vez se for mais antigo', () => {
    const t = registrarFeita(tarefa('Varrer', ['2026-10-27']), '2026-10-24');
    expect(t.historico).toEqual(['2026-10-27', '2026-10-24']);
    expect(t.ultimaVez).toBe('2026-10-27');
    expect(registrarFeita(t, '2026-10-24').historico).toEqual(['2026-10-27', '2026-10-24']); // não repete
    const semHoje = removerData(t, '2026-10-27');
    expect(semHoje).toMatchObject({ historico: ['2026-10-24'], ultimaVez: '2026-10-24' });
    expect(removerData(semHoje, '2026-10-24')).toMatchObject({ historico: [], ultimaVez: null });
  });

  it('cômodo inteiro em outro dia não "volta" a última vez do cômodo', () => {
    const comodo = { nome: 'Sala', ultimaVez: '2026-10-27', tarefas: [tarefa('Varrer')] };
    const depois = comodoInteiroFeito(comodo, '2026-10-25');
    expect(depois.ultimaVez).toBe('2026-10-27');
    expect(depois.tarefas[0].ultimaVez).toBe('2026-10-25');
  });

  it('desfazer o cômodo inteiro tira a data só de quem não tinha e volta a última vez', () => {
    const antes = {
      nome: 'Sala',
      ultimaVez: '2026-10-20',
      tarefas: [tarefa('Tirar o pó', ['2026-10-27']), tarefa('Varrer', ['2026-10-01'])],
    };
    const marcado = { ...antes, ...comodoInteiroFeito(antes, '2026-10-27') };
    // Nesse meio-tempo, uma tarefa nova entrou: continua lá.
    const atual = { ...marcado, tarefas: [...marcado.tarefas, tarefa('Aspirar')] };
    const desfeito = desfazerComodoInteiro(antes, atual, '2026-10-27');
    expect(desfeito.ultimaVez).toBe('2026-10-20');
    expect(desfeito.tarefas.map((t) => t.historico)).toEqual([['2026-10-27'], ['2026-10-01'], []]);
    expect(desfeito.tarefas[1].ultimaVez).toBe('2026-10-01');
  });

  it('desmarcar o cômodo inteiro tira a data de todas as tarefas; desfazer devolve', () => {
    const antes = {
      nome: 'Sala',
      ultimaVez: '2026-10-27',
      tarefas: [tarefa('Tirar o pó', ['2026-10-27', '2026-10-20']), tarefa('Varrer', ['2026-10-01'])],
    };
    const desmarcado = { ...antes, ...desmarcarComodoInteiro(antes, '2026-10-27') };
    expect(desmarcado.ultimaVez).toBeNull();
    expect(desmarcado.tarefas.map((t) => t.ultimaVez)).toEqual(['2026-10-20', '2026-10-01']);
    expect(ultimaVezDoComodo(desmarcado)).toBe('2026-10-20');
    // Desfazer: só quem tinha a data a recebe de volta.
    const refeito = refazerComodoInteiro(antes, desmarcado, '2026-10-27');
    expect(refeito.ultimaVez).toBe('2026-10-27');
    expect(refeito.tarefas.map((t) => t.historico)).toEqual([['2026-10-27', '2026-10-20'], ['2026-10-01']]);
    // Última vez do cômodo diferente da data desmarcada continua.
    expect(desmarcarComodoInteiro({ ...antes, ultimaVez: '2026-10-28' }, '2026-10-27').ultimaVez).toBe('2026-10-28');
  });

  it('Casa toda tem as próprias sugestões', () => {
    expect(tarefasSugeridas({ casaToda: true, nome: 'Casa toda', tarefas: [] })).toContain('Limpar os ralos');
  });

  it(`guarda só as ${HISTORICO_MAXIMO} últimas vezes`, () => {
    const antigas = Array.from({ length: HISTORICO_MAXIMO }, (_, i) => `2026-09-${String(10 + i).padStart(2, '0')}`).reverse();
    const feita = alternarFeita(tarefa('Varrer', antigas), '2026-10-27');
    expect(feita.historico).toHaveLength(HISTORICO_MAXIMO);
    expect(feita.historico[0]).toBe('2026-10-27');
    expect(feita.historico).not.toContain('2026-09-10');
  });

  it('cômodo inteiro: marca o que falta, sem desfazer o que já foi feito hoje', () => {
    const comodo = { nome: 'Sala', tarefas: [tarefa('Tirar o pó', ['2026-10-27']), tarefa('Varrer', ['2026-10-01'])] };
    expect(tudoFeitoHoje(comodo, '2026-10-27')).toBe(false);
    const depois = { ...comodo, ...comodoInteiroFeito(comodo, '2026-10-27') };
    expect(depois.tarefas.map((t) => t.ultimaVez)).toEqual(['2026-10-27', '2026-10-27']);
    expect(depois.tarefas[0].historico).toEqual(['2026-10-27']); // não duplicou
    expect(depois.ultimaVez).toBe('2026-10-27');
    expect(tudoFeitoHoje(depois, '2026-10-27')).toBe(true);
    // cômodo sem tarefas também pode ser marcado
    const vazio = { nome: 'Varanda', tarefas: [] };
    expect(tudoFeitoHoje({ ...vazio, ...comodoInteiroFeito(vazio, '2026-10-27') }, '2026-10-27')).toBe(true);
  });

  it('última vez do cômodo é a mais recente entre ele e as tarefas', () => {
    expect(ultimaVezDoComodo({ ultimaVez: '2026-10-01', tarefas: [tarefa('a', ['2026-10-15']), tarefa('b')] })).toBe('2026-10-15');
    expect(ultimaVezDoComodo({ tarefas: [] })).toBeNull();
  });
});

describe('agenda: repetir e agendar', () => {
  // 2026-10-27 é uma terça (2).
  const HOJE = '2026-10-27';

  it('datas: somar dias e dia da semana', () => {
    expect(somarDias('2026-10-30', 3)).toBe('2026-11-02');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
    expect(diaDaSemana(HOJE)).toBe(2);
  });

  it('a cada X dias conta da última vez; nunca feita fica para hoje', () => {
    const t = { frequencia: { tipo: 'dias', aCada: 7 }, ultimaVez: '2026-10-25', historico: ['2026-10-25'] };
    expect(proximaData(t, HOJE)).toBe('2026-11-01');
    expect(textoProxima(t, HOJE)).toBe('Dom (em 5 dias)');
    expect(proximaData({ ...t, ultimaVez: null, historico: [] }, HOJE)).toBe(HOJE);
    expect(textoProxima({ ...t, ultimaVez: '2026-10-15' }, HOJE)).toBe('Atrasada há 5 dias');
  });

  it('dias da semana: o primeiro marcado depois da última vez', () => {
    const segQui = { tipo: 'semana', dias: [1, 4] };
    // feita na segunda 26 → quinta 29
    expect(proximaData({ frequencia: segQui, ultimaVez: '2026-10-26' }, HOJE)).toBe('2026-10-29');
    // feita na quinta 22 → segunda 26 (atrasada desde ontem)
    expect(textoProxima({ frequencia: segQui, ultimaVez: '2026-10-22' }, HOJE)).toBe('Atrasada desde ontem');
    // nunca feita → a partir de hoje: quinta 29
    expect(proximaData({ frequencia: segQui, ultimaVez: null }, HOJE)).toBe('2026-10-29');
    expect(textoFrequencia(segQui)).toBe('Seg e Qui');
    expect(textoFrequencia({ tipo: 'dias', aCada: 1 })).toBe('Todo dia');
    expect(textoFrequencia(null)).toBeNull();
  });

  it('agendamento some quando a tarefa é feita (no dia, depois ou antes do dia) e volta ao desfazer', () => {
    const t = { agendadaPara: '2026-10-31', agendadaEm: HOJE, historico: [] };
    expect(proximaData(t, HOJE)).toBe('2026-10-31');
    // feita hoje mesmo (dia em que agendou, antes do dia): continua agendada
    expect(agendamentoPendente({ ...t, historico: [HOJE] })).toBe(true);
    // feita na sexta 30 (antes do sábado): cumprida
    expect(agendamentoPendente({ ...t, historico: ['2026-10-30'] })).toBe(false);
    // agendada para hoje e feita hoje: cumprida
    expect(agendamentoPendente({ agendadaPara: HOJE, agendadaEm: HOJE, historico: [HOJE] })).toBe(false);
    // repetição + agendamento: vale a mais cedo
    expect(proximaData({ ...t, frequencia: { tipo: 'dias', aCada: 30 }, ultimaVez: '2026-10-20' }, HOJE)).toBe('2026-10-31');
  });

  it('agenda da casa: só o que tem data até 7 dias, da mais atrasada para a mais distante', () => {
    const comodos = [
      { id: 'c', nome: 'Cozinha', tarefas: [
        { id: '1', nome: 'Fogão', frequencia: { tipo: 'dias', aCada: 2 }, ultimaVez: '2026-10-20' },
        { id: '2', nome: 'Sem agenda', ultimaVez: '2026-10-01' },
        { id: '3', nome: 'Longe', agendadaPara: '2026-12-01', agendadaEm: HOJE },
      ] },
      { id: 'casaToda', nome: 'Casa toda', tarefas: [{ id: '4', nome: 'Ralos', agendadaPara: HOJE, agendadaEm: HOJE }] },
    ];
    expect(agendaDaCasa(comodos, HOJE).map((x) => [x.tarefa.id, x.dias])).toEqual([['1', -5], ['4', 0]]);
    expect(atrasadasDoComodo(comodos[0], HOJE)).toBe(1);
  });
});

describe('calendário do mês', () => {
  const HOJE = '2026-10-27'; // terça

  it('feitas no dia, previsão atrasada no dia em que venceu e repetições a partir de hoje', () => {
    const comodos = [
      { id: 'c', nome: 'Cozinha', tarefas: [
        // a cada 7 dias, feita em 15/10 → venceu 22/10 (atrasada); próximas: 03/11…
        { id: '1', nome: 'Fogão', frequencia: { tipo: 'dias', aCada: 7 }, ultimaVez: '2026-10-15', historico: ['2026-10-15', '2026-09-30'] },
        { id: '2', nome: 'Geladeira', agendadaPara: '2026-10-30', agendadaEm: HOJE, historico: [] },
      ] },
    ];
    const outubro = agendaDoMes(comodos, 2026, 10, HOJE);
    expect(outubro['2026-10-15'].feitas.map((x) => x.tarefa.id)).toEqual(['1']);
    expect(outubro['2026-09-30']).toBeUndefined();
    expect(outubro['2026-10-22'].previstas).toEqual([expect.objectContaining({ atrasada: true })]);
    expect(outubro['2026-10-30'].previstas.map((x) => x.tarefa.id)).toEqual(['2']);
    const novembro = agendaDoMes(comodos, 2026, 11, HOJE);
    expect(Object.keys(novembro).sort()).toEqual(['2026-11-03', '2026-11-10', '2026-11-17', '2026-11-24']);
  });

  it('dias da semana: todas as segundas e quintas do mês', () => {
    const comodos = [{ id: 'c', nome: 'Sala', tarefas: [
      { id: '1', nome: 'Aspirar', frequencia: { tipo: 'semana', dias: [1, 4] }, ultimaVez: '2026-10-26', historico: ['2026-10-26'] },
    ] }];
    const novembro = agendaDoMes(comodos, 2026, 11, HOJE);
    const dias = Object.keys(novembro).sort();
    expect(dias).toHaveLength(9); // novembro/2026: 5 segundas + 4 quintas
    expect(dias[0]).toBe('2026-11-02');
    expect(dias.every((d) => [1, 4].includes(diaDaSemana(d)))).toBe(true);
  });
});

describe('adicionar pelo calendário', () => {
  const HOJE = '2026-10-27'; // terça

  it('sem repetição: agenda para o dia; com repetição: começa no dia', () => {
    const t = { id: '1', nome: 'Limpar o sofá', historico: [], ultimaVez: null };
    const agendada = aplicarAgenda(t, { data: '2026-10-31', frequencia: null }, HOJE);
    expect(agendada).toMatchObject({ agendadaPara: '2026-10-31', agendadaEm: HOJE });
    expect(proximaData(agendada, HOJE)).toBe('2026-10-31');

    const aCada = aplicarAgenda(t, { data: '2026-11-05', frequencia: { tipo: 'dias', aCada: 15 } }, HOJE);
    expect(proximaData(aCada, HOJE)).toBe('2026-11-05');
    expect(Object.keys(agendaDoMes([{ id: 'c', tarefas: [aCada] }], 2026, 11, HOJE)).sort()).toEqual(['2026-11-05', '2026-11-20']);

    // dias da semana: o primeiro dia marcado a partir do dia escolhido
    const sabados = aplicarAgenda(t, { data: '2026-11-02', frequencia: { tipo: 'semana', dias: [6] } }, HOJE);
    expect(proximaData(sabados, HOJE)).toBe('2026-11-07');
  });

  it('acha tarefa com o mesmo nome', () => {
    expect(tarefaComNome([{ id: 'a', nome: 'Limpar os ralos' }], 'limpar os RALOS')?.id).toBe('a');
    expect(tarefaComNome([], 'x')).toBeNull();
  });
});
