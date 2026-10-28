import {
  novoComodo,
  tarefasSugeridas,
  diasEntre,
  textoUltimaVez,
  alternarFeita,
  registrarFeita,
  removerData,
  comodoInteiroFeito,
  tudoFeitoHoje,
  ultimaVezDoComodo,
  HISTORICO_MAXIMO,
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
