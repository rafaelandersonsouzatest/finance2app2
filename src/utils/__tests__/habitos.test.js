import {
  somarDiasISO, domingoDe, textoDaSemana, tituloDoDia,
  estadoDoDia, chamaDoHabito, marcoNovo, medalhas, percentualDoMes, percentualGeralDoMes, diasPerfeitos, resumoDeHoje,
  subtituloDoCard, comRegistro, somar, alternarFeito, erroDaPausa, comPausa, semPausaDeAgora, diasDePausaRestantes,
  pausaAtualOuProxima, dadosDeRetomar, habitoDoZero, arquivadoComMesmoNome, ordensDe, proximaOrdem, gruposPorPeriodo,
  mapaDoHabito, variacoesDoMes, historico, lembretesDeHabitos, registrosDoBotao, configHabitosDaConta,
  habitoParaSalvar, faltaNoFormulario, formularioDe, formularioDoHabito, habitoNovo, textoFrequencia, MODELOS,
  caminhoDoPedaco, posicaoDoNumero, raioDoAnel, PREFIXO_HABITOS, CATEGORIA_HABITO_FEITO, CATEGORIA_HABITO_MAIS,
  CATEGORIA_HABITO_META, LIMITE_LEMBRETES_HABITOS,
  duracaoDoJejum, estenderJejum, ajustarInicioJejum, erroDoHorario, passouDaMeta, textoRelogio, metaDoJejum,
  emAndamento, minutosDoJejum, jejumCumprido, jejumAtual, textoHoras, comecarJejum, terminarJejum, quebrarJejum, maiorJejum,
  isoDe, dadosDaEdicao, precisaPerguntarRetroativo, registroCumprido, registrosRetroativos,
  ativos, textoDoFim, chegouAoFim, dadosDeConcluir, resumoDoConcluido, soArquivados, concluidos as listaConcluidos,
} from '../habitos';
import { LIMITE_LEMBRETES, LIMITE_LEMBRETES_CONTAS, LIMITE_LEMBRETES_VACINAS } from '../lembretes';
import { LIMITE_LEMBRETES_REMEDIOS } from '../remedios';

// Hoje: terça, 22/12/2026 (a semana vai de dom 20 a sáb 26).
const HOJE = '2026-12-22';
const PALETA = ['#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777', '#888888'];
const base = (extra = {}) => ({
  id: 'h1', nome: 'Meditar', tipo: 'simNao', frequencia: { tipo: 'todoDia', dias: [], vezes: 7 },
  inicio: '2026-12-01', registros: {}, pausas: [], foraDoAr: [], marcosVistos: [], arquivadoEm: null, ordem: 1, ...extra,
});
const feitos = (dias) => Object.fromEntries(dias.map((d) => [d, { feito: true }]));
const doDia = (de, ate) => {
  const r = [];
  for (let d = de; d <= ate; d = somarDiasISO(d, 1)) r.push(d);
  return r;
};

describe('datas', () => {
  it('semana de domingo a sábado e textos', () => {
    expect(domingoDe(HOJE)).toBe('2026-12-20');
    expect(textoDaSemana('2026-12-20')).toBe('20 a 26/12');
    expect(textoDaSemana('2026-12-27')).toBe('27/12 a 02/01');
    expect(tituloDoDia(HOJE, HOJE)).toBe('Hoje');
    expect(tituloDoDia('2026-12-21', HOJE)).toBe('Ontem');
    expect(tituloDoDia('2026-12-19', HOJE)).toBe('Sáb, 19/12');
  });
});

describe('estado do dia', () => {
  it('sim/não: feito, faltou, pendente hoje, futuro e antes de começar', () => {
    const h = base({ registros: feitos(['2026-12-21']) });
    expect(estadoDoDia(h, '2026-12-21', HOJE)).toBe('feito');
    expect(estadoDoDia(h, '2026-12-20', HOJE)).toBe('faltou');
    expect(estadoDoDia(h, HOJE, HOJE)).toBe('pendente');
    expect(estadoDoDia(h, '2026-12-23', HOJE)).toBe('futuro');
    expect(estadoDoDia(h, '2026-11-30', HOJE)).toBe('antes');
  });
  it('"Não fiz" vale como falta até hoje', () => {
    expect(estadoDoDia(base({ registros: { [HOJE]: { naoFez: true } } }), HOJE, HOJE)).toBe('faltou');
  });
  it('quantidade: parte da meta é parcial; a meta é feito', () => {
    const h = base({ tipo: 'quantidade', meta: 8, unidade: 'copos', registros: { [HOJE]: { v: 5 }, '2026-12-21': { v: 8 } } });
    expect(estadoDoDia(h, HOJE, HOJE)).toBe('parcial');
    expect(estadoDoDia(h, '2026-12-21', HOJE)).toBe('feito');
  });
  it('dias da semana: os outros dias são folga', () => {
    const h = base({ frequencia: { tipo: 'diasDaSemana', dias: [1, 3, 5] } }); // seg, qua, sex
    expect(estadoDoDia(h, '2026-12-20', HOJE)).toBe('folga'); // domingo
    expect(estadoDoDia(h, '2026-12-21', HOJE)).toBe('faltou'); // segunda
    expect(estadoDoDia(h, HOJE, HOJE)).toBe('folga'); // terça
  });
  it('X vezes por semana: dia sem marcar é folga; hoje é pendente só se a semana não fechou', () => {
    const h = base({ tipo: 'intensidade', niveis: ['Leve', 'Forte'], frequencia: { tipo: 'vezesPorSemana', vezes: 1 } });
    expect(estadoDoDia(h, '2026-12-21', HOJE)).toBe('folga');
    expect(estadoDoDia(h, HOJE, HOJE)).toBe('pendente');
    const fechou = { ...h, registros: { '2026-12-21': { nivel: 'Forte' } } };
    expect(estadoDoDia(fechou, HOJE, HOJE)).toBe('folga');
  });
  it('parar: todo dia limpo é feito; o escorregão aparece', () => {
    const h = base({ tipo: 'parar', registros: { '2026-12-10': { escorregou: true } } });
    expect(estadoDoDia(h, '2026-12-10', HOJE)).toBe('escorregou');
    expect(estadoDoDia(h, HOJE, HOJE)).toBe('feito');
  });
  it('pausa e arquivado', () => {
    const h = base({ pausas: [{ de: '2026-12-21', ate: '2026-12-24', motivo: 'Doença' }], foraDoAr: [{ de: '2026-12-05', ate: '2026-12-06' }] });
    expect(estadoDoDia(h, '2026-12-21', HOJE)).toBe('pausa');
    expect(estadoDoDia(h, '2026-12-24', HOJE)).toBe('pausa'); // futuro dentro da pausa
    expect(estadoDoDia(h, '2026-12-05', HOJE)).toBe('arquivado');
    expect(estadoDoDia({ ...h, arquivadoEm: '2026-12-15' }, '2026-12-16', HOJE)).toBe('arquivado');
  });
});

describe('chama', () => {
  it('conta os dias seguidos; hoje em aberto não apaga', () => {
    const h = base({ registros: feitos(['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21']) });
    expect(chamaDoHabito(h, HOJE)).toEqual({ atual: 4, melhor: 4, unidade: 'dias' });
  });
  it('uma falta zera; a melhor fica guardada', () => {
    const h = base({ registros: feitos([...doDia('2026-12-01', '2026-12-10'), '2026-12-20', '2026-12-21']) });
    expect(chamaDoHabito(h, HOJE)).toMatchObject({ atual: 2, melhor: 10 });
  });
  it('pausa e folga não apagam a chama (fica congelada)', () => {
    const h = base({
      registros: feitos(['2026-12-15', '2026-12-16', '2026-12-21']),
      pausas: [{ de: '2026-12-17', ate: '2026-12-20', motivo: 'Viagem' }],
    });
    expect(chamaDoHabito(h, HOJE).atual).toBe(3);
  });
  it('parcial de um dia que já passou apaga; o de hoje não', () => {
    const h = base({ tipo: 'tempo', meta: 20, registros: { '2026-12-20': { v: 20 }, '2026-12-21': { v: 20 }, [HOJE]: { v: 5 } } });
    expect(chamaDoHabito(h, HOJE).atual).toBe(2);
    const ontemParcial = { ...h, registros: { '2026-12-20': { v: 20 }, '2026-12-21': { v: 5 } } };
    expect(chamaDoHabito(ontemParcial, HOJE).atual).toBe(0);
  });
  it('parar: dias desde o último escorregão, contando hoje; escorregar hoje zera', () => {
    const h = base({ tipo: 'parar', registros: { '2026-12-14': { escorregou: true } } });
    expect(chamaDoHabito(h, HOJE).atual).toBe(8);
    expect(chamaDoHabito({ ...h, registros: { [HOJE]: { escorregou: true } } }, HOJE).atual).toBe(0);
  });
  it('X vezes por semana: conta semanas; a semana de agora só soma quando fecha', () => {
    const h = base({
      tipo: 'intensidade', niveis: ['Forte'], inicio: '2026-11-29', frequencia: { tipo: 'vezesPorSemana', vezes: 2 },
      registros: {
        '2026-11-30': { nivel: 'Forte' }, '2026-12-02': { nivel: 'Forte' }, // semana 29/11
        '2026-12-07': { nivel: 'Forte' }, '2026-12-09': { nivel: 'Forte' }, // semana 06/12
        '2026-12-14': { nivel: 'Forte' }, '2026-12-16': { nivel: 'Forte' }, // semana 13/12
        '2026-12-21': { nivel: 'Forte' }, // semana 20/12 (1 de 2 até agora)
      },
    });
    expect(chamaDoHabito(h, HOJE)).toEqual({ atual: 3, melhor: 3, unidade: 'semanas' });
    const semana2Falhou = { ...h, registros: { ...h.registros, '2026-12-09': undefined } };
    delete semana2Falhou.registros['2026-12-09'];
    expect(chamaDoHabito(semana2Falhou, HOJE).atual).toBe(1);
  });
});

describe('marcos', () => {
  it('o maior marco alcançado e ainda não comemorado', () => {
    const h = base({ inicio: '2026-11-01', registros: feitos(doDia('2026-11-21', '2026-12-21')) }); // 31 dias
    expect(marcoNovo(h, HOJE)).toMatchObject({ n: 30, chave: '30d', chavesAte: ['7d', '30d'] });
    expect(marcoNovo({ ...h, marcosVistos: ['7d', '30d'] }, HOJE)).toBeNull();
    expect(medalhas(h, HOJE).map((m) => m.ganhou)).toEqual([true, true, false, false]);
  });
});

describe('% do mês e dias perfeitos', () => {
  it('sim/não: hoje só entra se já estiver feito', () => {
    const h = base({ inicio: '2026-12-13', registros: feitos(doDia('2026-12-13', '2026-12-17')) }); // 5 de 9
    expect(percentualDoMes(h, 2026, 12, HOJE)).toBe(56);
    expect(percentualDoMes({ ...h, registros: { ...h.registros, [HOJE]: { feito: true } } }, 2026, 12, HOJE)).toBe(60);
  });
  it('quantidade: dia parcial vale a fração', () => {
    const h = base({ tipo: 'quantidade', meta: 8, inicio: '2026-12-20', registros: { '2026-12-20': { v: 8 }, '2026-12-21': { v: 4 } } });
    expect(percentualDoMes(h, 2026, 12, HOJE)).toBe(75);
  });
  it('pausa não conta; mês sem dias valendo é null', () => {
    const h = base({ inicio: '2026-12-20', registros: feitos(['2026-12-20']), pausas: [{ de: '2026-12-21', ate: '2026-12-22', motivo: 'Doença' }] });
    expect(percentualDoMes(h, 2026, 12, HOJE)).toBe(100);
    expect(percentualDoMes(h, 2026, 11, HOJE)).toBeNull();
  });
  it('X vezes por semana: feitos sobre o esperado no período', () => {
    const h = base({ tipo: 'intensidade', niveis: ['Forte'], inicio: '2026-12-16', frequencia: { tipo: 'vezesPorSemana', vezes: 7 }, registros: { '2026-12-16': { nivel: 'Forte' } } });
    expect(percentualDoMes(h, 2026, 12, HOJE)).toBe(14); // 1 de 7 dias
  });
  it('geral (média) e dias perfeitos', () => {
    const a = base({ id: 'a', inicio: '2026-12-20', registros: feitos(['2026-12-20', '2026-12-21']) });
    const b = base({ id: 'b', inicio: '2026-12-20', registros: feitos(['2026-12-21']) });
    expect(percentualGeralDoMes([a, b], 2026, 12, HOJE)).toBe(75);
    expect(diasPerfeitos([a, b], 2026, 12, HOJE)).toBe(1);
  });
});

describe('hoje, card e marcar', () => {
  it('resumo de hoje conta só o que vale hoje', () => {
    const a = base({ id: 'a', registros: feitos([HOJE]) });
    const b = base({ id: 'b' });
    const c = base({ id: 'c', frequencia: { tipo: 'diasDaSemana', dias: [0] } }); // só domingo
    const d = base({ id: 'd', arquivadoEm: '2026-12-10' });
    expect(resumoDeHoje([a, b, c, d], HOJE)).toEqual({ feitos: 1, total: 2 });
  });
  it('subtítulo de cada tipo', () => {
    expect(subtituloDoCard(base({ tipo: 'quantidade', meta: 8, unidade: 'copos', registros: { [HOJE]: { v: 5 } } }), HOJE)).toBe('5 de 8 copos hoje');
    expect(subtituloDoCard(base({ tipo: 'tempo', meta: 20 }), HOJE)).toBe('0 de 20 min hoje');
    expect(subtituloDoCard(base({ registros: feitos([HOJE]) }), HOJE)).toBe('Feito hoje');
    expect(subtituloDoCard(base({ tipo: 'parar' }), HOJE)).toBe('Parar · 22 dias sem');
    expect(
      subtituloDoCard(
        base({ tipo: 'intensidade', niveis: ['Forte'], frequencia: { tipo: 'vezesPorSemana', vezes: 4 }, registros: { '2026-12-21': { variacao: 'Treino B', nivel: 'Forte', min: 50 } } }),
        HOJE
      )
    ).toBe('Treino B · Forte · 50 min (ontem) · 1 de 4 na semana');
    expect(subtituloDoCard(base({ pausas: [{ de: HOJE, ate: '2026-12-28', motivo: 'Férias' }] }), HOJE)).toBe('Em pausa até 28/12 · Férias');
  });
  it('+1, ✓ e campos vazios fora', () => {
    const h = base({ tipo: 'quantidade', meta: 8, registros: { [HOJE]: { naoFez: true } } });
    expect(somar(h, HOJE, 1)[HOJE]).toEqual({ v: 1 });
    expect(somar({ ...h, registros: { [HOJE]: { v: 1 } } }, HOJE, -1)[HOJE]).toBeUndefined();
    expect(alternarFeito(base(), HOJE)[HOJE]).toEqual({ feito: true });
    expect(alternarFeito(base({ registros: feitos([HOJE]) }), HOJE)[HOJE]).toBeUndefined();
    expect(comRegistro(base(), HOJE, { nivel: 'Leve', nota: '', variacao: undefined })[HOJE]).toEqual({ nivel: 'Leve' });
  });
});

describe('pausa', () => {
  const h = base();
  it('nunca para trás, no máximo 14 dias, sem cruzar outra', () => {
    expect(erroDaPausa(h, '2026-12-21', '2026-12-23', HOJE)).toMatch(/antes de hoje/);
    expect(erroDaPausa(h, HOJE, '2027-01-05', HOJE)).toMatch(/14 dias/);
    expect(erroDaPausa(h, HOJE, '2027-01-04', HOJE)).toBeNull(); // 14 dias
    expect(erroDaPausa(base({ pausas: [{ de: '2026-12-24', ate: '2026-12-25', motivo: 'Outro' }] }), HOJE, '2026-12-24', HOJE)).toMatch(/Já tem/);
    expect(erroDaPausa(base({ registros: feitos([HOJE]) }), HOJE, '2026-12-23', HOJE)).toMatch(/amanhã/);
  });
  it('30 dias por ano, por hábito', () => {
    const usado = base({ pausas: [{ de: '2026-03-01', ate: '2026-03-14', motivo: 'Férias' }, { de: '2026-07-01', ate: '2026-07-14', motivo: 'Férias' }] });
    expect(diasDePausaRestantes(usado, 2026)).toBe(2);
    expect(erroDaPausa(usado, HOJE, '2026-12-24', HOJE)).toMatch(/sobram só 2 dias/);
    expect(erroDaPausa(usado, HOJE, '2026-12-23', HOJE)).toBeNull();
    // a parte de janeiro conta no ano seguinte
    expect(erroDaPausa(usado, '2026-12-30', '2027-01-05', HOJE)).toBeNull();
  });
  it('voltar antes: a de agora acaba ontem; a que ainda não começou sai', () => {
    const atual = base({ pausas: comPausa(base(), '2026-12-20', '2026-12-26', 'Viagem') });
    expect(pausaAtualOuProxima(atual, HOJE)).toMatchObject({ de: '2026-12-20' });
    expect(semPausaDeAgora(atual, HOJE)).toEqual([{ de: '2026-12-20', ate: '2026-12-21', motivo: 'Viagem' }]);
    const futura = base({ pausas: [{ de: '2026-12-24', ate: '2026-12-26', motivo: 'Viagem' }] });
    expect(semPausaDeAgora(futura, HOJE)).toEqual([]);
  });
});

describe('arquivar e retomar', () => {
  const arquivado = base({ nome: 'Leitura', inicio: '2026-01-01', arquivadoEm: '2026-03-10', registros: feitos(['2026-03-01']), lembrete: { hora: '21:00' } });
  it('retomar: o tempo arquivado não vira falta', () => {
    const r = dadosDeRetomar(arquivado, HOJE);
    expect(r).toEqual({ arquivadoEm: null, foraDoAr: [{ de: '2026-03-10', ate: '2026-12-21' }] });
    expect(estadoDoDia({ ...arquivado, ...r }, '2026-06-01', HOJE)).toBe('arquivado');
  });
  it('do zero: mesma configuração, sem histórico', () => {
    const novo = habitoDoZero(arquivado, HOJE, 5);
    expect(novo).toMatchObject({ nome: 'Leitura', inicio: HOJE, ordem: 5, registros: {}, arquivadoEm: null, lembrete: { hora: '21:00' } });
  });
  it('acha o arquivado com o mesmo nome (sem acento e maiúscula)', () => {
    expect(arquivadoComMesmoNome([arquivado], ' leitura ')).toBe(arquivado);
    expect(arquivadoComMesmoNome([base({ nome: 'Leitura' })], 'Leitura')).toBeNull();
  });
  it('ordem', () => {
    expect(ordensDe(['b', 'a'])).toEqual({ b: 1, a: 2 });
    expect(proximaOrdem([base({ ordem: 3 }), base({ ordem: 1 })])).toBe(4);
  });
});

describe('agrupar, mapa, variações e histórico', () => {
  it('períodos: sem título quando é tudo do mesmo', () => {
    expect(gruposPorPeriodo([base({ periodo: 'manha' })])).toHaveLength(1);
    expect(gruposPorPeriodo([base({ periodo: 'noite' }), base({ periodo: 'manha' })]).map((g) => g.nome)).toEqual(['Manhã', 'Noite']);
  });
  it('mapa: intensidade mais forte pinta mais', () => {
    const h = base({ tipo: 'intensidade', niveis: ['Leve', 'Média', 'Forte'], registros: { '2026-12-20': { nivel: 'Leve' }, '2026-12-21': { nivel: 'Forte' } } });
    const mapa = mapaDoHabito(h, HOJE, 2);
    expect(mapa).toHaveLength(2);
    expect(mapa[1][0]).toMatchObject({ iso: '2026-12-20', forca: 0.35 });
    expect(mapa[1][1]).toMatchObject({ iso: '2026-12-21', forca: 1 });
  });
  it('treinos do mês e histórico', () => {
    const h = base({ tipo: 'intensidade', niveis: ['Forte'], registros: { '2026-12-01': { nivel: 'Forte', variacao: 'A' }, '2026-12-03': { nivel: 'Forte', variacao: 'A' }, '2026-12-05': { nivel: 'Forte', variacao: 'B' }, '2026-11-30': { nivel: 'Forte', variacao: 'B' } } });
    expect(variacoesDoMes(h, 2026, 12)).toEqual([{ nome: 'A', n: 2 }, { nome: 'B', n: 1 }]);
    expect(historico(h, HOJE, 2).map((x) => x.dia)).toEqual(['2026-12-05', '2026-12-03']);
  });
  it('roda: pedaços e números dentro do desenho', () => {
    expect(caminhoDoPedaco(1, 31, 56, 73, 179, 179)).toMatch(/^M[\d.]+ [\d.]+ A73 73 0 0 1 /);
    const n = posicaoDoNumero(1, 31, 165, 179, 179);
    expect(n.y).toBeLessThan(179);
    expect(raioDoAnel(4, 5, 358).r2).toBeLessThanOrEqual(179 - 24);
  });
});

describe('lembretes', () => {
  const agora = new Date(2026, 11, 22, 8, 0); // ter, 22/12, 8h
  const config = { ligado: false, hora: '21:00' };
  it('um aviso por horário nos próximos dias; já feito hoje não avisa', () => {
    const h = base({ lembrete: { hora: '07:30' }, registros: feitos([HOJE]) });
    const l = lembretesDeHabitos([h], agora, config);
    expect(l.map((x) => x.id)).toEqual([`${PREFIXO_HABITOS}2026-12-23T07:30`, `${PREFIXO_HABITOS}2026-12-24T07:30`]);
    expect(l[0]).toMatchObject({ titulo: 'Hora de: Meditar', categoria: CATEGORIA_HABITO_FEITO, dados: { modulo: 'habitos', habitoId: 'h1', dia: '2026-12-23' } });
  });
  it('botão do aviso pelo tipo; mesmo horário vira um aviso só, sem botão', () => {
    const agua = base({ id: 'a', nome: 'Água', tipo: 'quantidade', meta: 8, unidade: 'copos', lembrete: { hora: '10:00' } });
    const ler = base({ id: 'l', nome: 'Ler', tipo: 'tempo', meta: 20, lembrete: { hora: '22:00' } });
    const med = base({ id: 'm', nome: 'Meditar', lembrete: { hora: '10:00' } });
    const l = lembretesDeHabitos([agua, ler], agora, config);
    expect(l[0].categoria).toBe(CATEGORIA_HABITO_MAIS);
    expect(l[1]).toMatchObject({ categoria: CATEGORIA_HABITO_META, titulo: 'Ler: 20 min' });
    const juntos = lembretesDeHabitos([agua, med], agora, config)[0];
    expect(juntos).toMatchObject({ titulo: 'Hábitos: Água e Meditar', dados: { modulo: 'habitos', dia: HOJE } });
    expect(juntos.categoria).toBeUndefined();
  });
  it('X vezes por semana: só enquanto a semana não fechou; pausa não avisa', () => {
    const h = base({ tipo: 'intensidade', niveis: ['Forte'], frequencia: { tipo: 'vezesPorSemana', vezes: 1 }, lembrete: { hora: '18:00' } });
    expect(lembretesDeHabitos([h], agora, config)).toHaveLength(3);
    expect(lembretesDeHabitos([{ ...h, registros: { '2026-12-21': { nivel: 'Forte' } } }], agora, config)).toHaveLength(0);
    expect(lembretesDeHabitos([{ ...base({ lembrete: { hora: '18:00' } }), pausas: [{ de: HOJE, ate: '2026-12-24', motivo: 'Doença' }] }], agora, config)).toHaveLength(0);
  });
  it('resumo do fim do dia com o que falta (hoje e amanhã), sem o de parar', () => {
    const a = base({ id: 'a', nome: 'Ler' });
    const b = base({ id: 'b', nome: 'Meditar', registros: feitos([HOJE]) });
    const c = base({ id: 'c', nome: 'Sem refri', tipo: 'parar' });
    const l = lembretesDeHabitos([a, b, c], agora, configHabitosDaConta(undefined));
    expect(l.map((x) => x.titulo)).toEqual(['Falta 1 hábito hoje', 'Faltam 2 hábitos hoje']);
    expect(l[0].corpo).toBe('Ler. Ainda dá tempo!');
  });
  it('no máximo o limite, os mais perto primeiro', () => {
    const muitos = Array.from({ length: 6 }, (_, i) => base({ id: `x${i}`, nome: `H${i}`, lembrete: { hora: `1${i}:00` } }));
    const l = lembretesDeHabitos(muitos, agora, config);
    expect(l).toHaveLength(LIMITE_LEMBRETES_HABITOS);
    expect(l[0].quando < l[l.length - 1].quando).toBe(true);
  });
  it('botões: Feito, +1 e Fiz a meta', () => {
    expect(registrosDoBotao(base(), HOJE, 'feito')[HOJE]).toEqual({ feito: true });
    expect(registrosDoBotao(base({ registros: feitos([HOJE]) }), HOJE, 'feito')).toBeNull();
    expect(registrosDoBotao(base({ tipo: 'quantidade', meta: 8, registros: { [HOJE]: { v: 2 } } }), HOJE, 'mais')[HOJE]).toEqual({ v: 3 });
    expect(registrosDoBotao(base({ tipo: 'tempo', meta: 20, registros: { [HOJE]: { v: 5 } } }), HOJE, 'meta')[HOJE]).toEqual({ v: 20 });
  });
  it('os avisos de todos os módulos cabem nos 64 do iPhone', () => {
    expect(LIMITE_LEMBRETES + LIMITE_LEMBRETES_CONTAS + LIMITE_LEMBRETES_VACINAS + LIMITE_LEMBRETES_REMEDIOS + LIMITE_LEMBRETES_HABITOS).toBeLessThanOrEqual(64);
  });
  it('configuração do resumo: padrão ligado às 21:00', () => {
    expect(configHabitosDaConta(undefined)).toEqual({ ligado: true, hora: '21:00' });
    expect(configHabitosDaConta({ ligado: false, hora: '20:30' })).toEqual({ ligado: false, hora: '20:30' });
  });
});

describe('formulário', () => {
  it('modelo abre preenchido', () => {
    const f = formularioDe(MODELOS.find((m) => m.id === 'academia'), PALETA);
    expect(f).toMatchObject({ nome: 'Academia', tipo: 'intensidade', cor: '#111111', anotarTempo: true, frequencia: { tipo: 'vezesPorSemana', vezes: 4 } });
    expect(faltaNoFormulario(f)).toBeNull();
  });
  it('o que falta para salvar', () => {
    const f = formularioDe(null, PALETA);
    expect(faltaNoFormulario(f)).toMatch(/nome/);
    expect(faltaNoFormulario({ ...f, nome: 'Água', tipo: 'quantidade' })).toMatch(/meta/);
    expect(faltaNoFormulario({ ...f, nome: 'X', frequencia: { tipo: 'diasDaSemana', dias: [] } })).toMatch(/dias/);
  });
  it('grava só o que o tipo usa', () => {
    const f = { ...formularioDe(null, PALETA), nome: ' Água ', tipo: 'quantidade', meta: '8', unidade: 'copos', variacoes: ['', 'Com gás'], lembrete: { hora: '09:00' } };
    expect(habitoParaSalvar(f)).toMatchObject({ nome: 'Água', meta: 8, unidade: 'copos', niveis: null, variacoes: ['Com gás'], frequencia: { tipo: 'todoDia', vezes: 7 }, lembrete: { hora: '09:00' } });
    const parar = habitoParaSalvar({ ...f, tipo: 'parar' });
    expect(parar).toMatchObject({ meta: null, unidade: null, variacoes: [], frequencia: { tipo: 'todoDia' } });
    const novo = habitoNovo(f, HOJE, 2);
    expect(novo).toMatchObject({ inicio: HOJE, ordem: 2, registros: {}, pausas: [] });
    expect(formularioDoHabito(novo)).toMatchObject({ nome: 'Água', meta: '8', lembrete: { hora: '09:00' } });
  });
  it('texto da frequência', () => {
    expect(textoFrequencia(base({ frequencia: { tipo: 'diasDaSemana', dias: [1, 3, 5] } }))).toBe('Seg, qua e sex');
    expect(textoFrequencia(base({ frequencia: { tipo: 'vezesPorSemana', vezes: 4 } }))).toBe('4x por semana');
    expect(textoFrequencia(base())).toBe('Todo dia');
  });
});

describe('fim e concluir (1.24.1)', () => {
  const base = { id: 'j', nome: 'Sem açúcar', tipo: 'parar', inicio: '2026-12-01', registros: {} };
  it('fim por dias vira a data do último dia, a partir do início; e volta para o formulário', () => {
    const f = { ...formularioDe(null, ['#000']), nome: 'Ler', fim: { tipo: 'data', dias: '21' } };
    expect(habitoParaSalvar(f, '2026-12-01').fim).toEqual({ tipo: 'data', ate: '2026-12-21' });
    expect(formularioDoHabito({ ...base, fim: { tipo: 'data', ate: '2026-12-21' } }).fim).toEqual({ tipo: 'data', dias: '21' });
    expect(habitoParaSalvar({ ...f, fim: { tipo: 'proposito', texto: ' receber a resposta ' } }, HOJE).fim).toEqual({ tipo: 'proposito', texto: 'receber a resposta' });
    expect(habitoParaSalvar({ ...f, fim: null }, HOJE).fim).toBeNull();
  });
  it('formulário: fim precisa de dias ou do propósito', () => {
    const f = { ...formularioDe(null, ['#000']), nome: 'Ler' };
    expect(faltaNoFormulario({ ...f, fim: { tipo: 'data', dias: '' } })).toBe('Por quantos dias?');
    expect(faltaNoFormulario({ ...f, fim: { tipo: 'proposito', texto: '  ' } })).toMatch(/Até quando/);
    expect(faltaNoFormulario({ ...f, fim: { tipo: 'proposito', texto: 'x' } })).toBeNull();
  });
  it('texto do fim', () => {
    expect(textoDoFim({ ...base, fim: { tipo: 'data', ate: '2026-12-31' } }, HOJE)).toBe('Dia 22 de 31 · até 31/12');
    expect(textoDoFim({ ...base, fim: { tipo: 'proposito', texto: 'receber a resposta' } }, HOJE)).toBe('Até receber a resposta');
    expect(textoDoFim({ ...base, fim: { tipo: 'proposito', texto: 'até o Natal' } }, HOJE)).toBe('Até o Natal');
    expect(textoDoFim(base, HOJE)).toBeNull();
  });
  it('pergunta "Concluiu?" depois do último dia (ou no último, se já cumpriu); propósito nunca sozinho', () => {
    const ate = (d, extra = {}) => ({ ...base, tipo: 'simNao', fim: { tipo: 'data', ate: d }, ...extra });
    expect(chegouAoFim(ate('2026-12-21'), HOJE)).toBe(true);
    expect(chegouAoFim(ate(HOJE), HOJE)).toBe(false);
    expect(chegouAoFim(ate(HOJE, { registros: { [HOJE]: { feito: true } } }), HOJE)).toBe(true);
    expect(chegouAoFim(ate('2026-12-21', { arquivadoEm: HOJE }), HOJE)).toBe(false);
    expect(chegouAoFim({ ...base, fim: { tipo: 'proposito', texto: 'x' } }, HOJE)).toBe(false);
  });
  it('concluir: sai da lista; o último dia que conta é hoje ou o fim', () => {
    expect(dadosDeConcluir({ ...base, fim: { tipo: 'proposito', texto: 'x' } }, HOJE)).toEqual({ concluidoEm: HOJE, arquivadoEm: '2026-12-23' });
    expect(dadosDeConcluir({ ...base, fim: { tipo: 'data', ate: '2026-12-20' } }, HOJE)).toEqual({ concluidoEm: HOJE, arquivadoEm: '2026-12-21' });
    const hs = [{ id: 'a', arquivadoEm: '2026-12-10' }, { id: 'c', arquivadoEm: '2026-12-21', concluidoEm: HOJE }, { id: 'x' }];
    expect(soArquivados(hs).map((h) => h.id)).toEqual(['a']);
    expect(listaConcluidos(hs).map((h) => h.id)).toEqual(['c']);
    expect(ativos(hs).map((h) => h.id)).toEqual(['x']);
  });
  it('resumo do concluído', () => {
    const parar = { ...base, arquivadoEm: '2026-12-22', registros: { '2026-12-05': { escorregou: true } } };
    expect(resumoDoConcluido(parar, HOJE).texto).toBe('21 dias · 1 escorregão');
    expect(resumoDoConcluido({ ...base, arquivadoEm: '2026-12-22' }, HOJE).texto).toBe('21 dias sem escorregar');
    const ler = { ...base, tipo: 'simNao', arquivadoEm: '2026-12-04', registros: { '2026-12-01': { feito: true }, '2026-12-03': { feito: true } } };
    expect(resumoDoConcluido(ler, HOJE).texto).toBe('3 dias · cumpriu 2');
  });
  it('fazer de novo: mesma duração a partir de hoje', () => {
    const h = { ...base, fim: { tipo: 'data', ate: '2026-12-21' }, frequencia: { tipo: 'todoDia' } };
    expect(habitoDoZero(h, HOJE, 1).fim).toEqual({ tipo: 'data', ate: '2027-01-11' });
  });
});

describe('jejum / propósito (1.24.2)', () => {
  const ms = (iso, hh, mm = 0) => { const d = new Date(`${iso}T00:00:00`); d.setHours(hh, mm, 0, 0); return d.getTime(); };
  const base = { id: 'jj', nome: 'Sem comer', tipo: 'jejum', inicio: '2026-12-01', frequencia: { tipo: 'todoDia', dias: [] }, registros: {} };
  const dia = { ...base, nome: 'Sem açúcar', jejum: { modo: 'dia', horas: null } };
  const h16 = { ...base, jejum: { modo: 'horas', horas: 16 } };
  const livre = { ...base, jejum: { modo: 'horas', horas: null } };

  it('textos de horas', () => {
    expect(textoHoras(45)).toBe('45 min');
    expect(textoHoras(200)).toBe('3h20');
    expect(textoHoras(960)).toBe('16 h');
  });
  it('dia inteiro: só conta confirmando; quebrou = vermelho e zera a chama', () => {
    expect(estadoDoDia(dia, '2026-12-21', HOJE)).toBe('faltou');
    const r = { ...dia, registros: { '2026-12-20': { feito: true }, '2026-12-21': { quebrou: true } } };
    expect(estadoDoDia(r, '2026-12-20', HOJE)).toBe('feito');
    expect(estadoDoDia(r, '2026-12-21', HOJE)).toBe('escorregou');
    const ok = { ...dia, inicio: '2026-12-20', registros: { '2026-12-20': { feito: true }, '2026-12-21': { feito: true } } };
    expect(chamaDoHabito(ok, HOJE).atual).toBe(2);
  });
  it('com tempo marcado: conta sozinho quando completa; antes disso está em andamento', () => {
    const comecou = { inicio: ms('2026-12-21', 20) };
    expect(jejumCumprido(h16, comecou, ms(HOJE, 11))).toBe(false);
    expect(jejumCumprido(h16, comecou, ms(HOJE, 12))).toBe(true);
    expect(emAndamento(comecou)).toBe(true);
    expect(jejumAtual({ ...h16, registros: { '2026-12-21': comecou } }, ms(HOJE, 11))).toEqual({ dia: '2026-12-21', reg: comecou });
    // Depois da meta segue contando (até "Terminei"); esqueceu 12 h além da meta = vale o planejado.
    expect(jejumAtual({ ...h16, registros: { '2026-12-21': comecou } }, ms(HOJE, 13))).toEqual({ dia: '2026-12-21', reg: comecou });
    expect(jejumAtual({ ...h16, registros: { '2026-12-21': comecou } }, ms('2026-12-23', 1))).toBeNull();
    expect(duracaoDoJejum(h16, comecou, ms('2026-12-23', 1))).toBe(960);
    expect(duracaoDoJejum(h16, comecou, ms(HOJE, 14))).toBe(1080);
  });
  it('passou da meia-noite: conta no dia em que começou, e esse dia não é falta enquanto corre', () => {
    const r = comecarJejum(h16, ms('2026-12-21', 20));
    expect(Object.keys(r)).toEqual(['2026-12-21']);
    expect(estadoDoDia({ ...h16, registros: { '2026-12-21': { inicio: Date.now() - 3600000 } } }, '2026-12-21', HOJE)).toBe('pendente');
  });
  it('sem tempo marcado: conta ao terminar e guarda quanto durou', () => {
    const r = { ...livre, registros: { [HOJE]: { inicio: ms(HOJE, 8) } } };
    expect(jejumCumprido(livre, r.registros[HOJE], ms(HOJE, 20))).toBe(false);
    const fim = terminarJejum(r, HOJE, ms(HOJE, 20));
    expect(fim[HOJE]).toEqual({ inicio: ms(HOJE, 8), fim: ms(HOJE, 20) });
    expect(jejumCumprido(livre, fim[HOJE], ms(HOJE, 21))).toBe(true);
    expect(minutosDoJejum(fim[HOJE], 0)).toBe(720);
    expect(maiorJejum({ ...livre, registros: { ...fim, '2026-12-20': { feito: true, horas: 5 } } }, ms(HOJE, 21))).toBe(720);
  });
  it('quebrar: horas guarda até quando foi; dia inteiro só marca', () => {
    const r = { ...h16, registros: { [HOJE]: { inicio: ms(HOJE, 8) } } };
    expect(quebrarJejum(r, HOJE, ms(HOJE, 10))[HOJE]).toEqual({ inicio: ms(HOJE, 8), fim: ms(HOJE, 10), quebrou: true });
    expect(quebrarJejum(dia, HOJE, 0)[HOJE]).toEqual({ quebrou: true });
  });
  it('botões do aviso: Consegui, Quebrei, Comecei (não começa dois no mesmo dia)', () => {
    expect(registrosDoBotao(dia, HOJE, 'consegui')[HOJE]).toEqual({ feito: true });
    expect(registrosDoBotao(dia, HOJE, 'quebrei')[HOJE]).toEqual({ quebrou: true });
    const agora = ms(HOJE, 20);
    expect(registrosDoBotao(h16, HOJE, 'comecei', agora)[HOJE]).toEqual({ inicio: agora });
    expect(registrosDoBotao({ ...h16, registros: { [HOJE]: { inicio: agora } } }, HOJE, 'comecei', agora + 1000)).toBeNull();
  });
  it('avisos: dia inteiro pergunta "Conseguiu hoje?"; horas avisa a hora de começar e o "Jejum completo!"', () => {
    const agora = new Date(`${HOJE}T10:00:00`);
    const comLembrete = { ...dia, lembrete: { hora: '21:00' } };
    const a1 = lembretesDeHabitos([comLembrete], agora, { ligado: true, hora: '21:00' });
    expect(a1[0]).toMatchObject({ titulo: 'Sem açúcar', categoria: 'habitoJejumDia' });
    expect(a1.some((a) => a.id.includes('resumo'))).toBe(false);
    const correndo = { ...h16, lembrete: { hora: '20:00' }, registros: { [HOJE]: { inicio: ms(HOJE, 8) } } };
    const a2 = lembretesDeHabitos([correndo], agora, { ligado: false, hora: '21:00' });
    expect(a2[0]).toMatchObject({ titulo: 'Jejum completo!' });
    expect(a2[0].quando.getTime()).toBe(ms(HOJE, 24));
    expect(a2.some((a) => a.categoria === 'habitoComecei' && a.dados.dia === HOJE)).toBe(false);
    expect(a2.some((a) => a.categoria === 'habitoComecei' && a.dados.dia === '2026-12-23')).toBe(true);
  });
  it('formulário do jejum: horas só com tempo marcado; modelo vem pronto sem nome', () => {
    const f = { ...formularioDe(null, ['#000']), nome: 'Jejum', tipo: 'jejum', jejum: { modo: 'horas', comTempo: true, horas: '' } };
    expect(faltaNoFormulario(f)).toBe('Quantas horas de jejum?');
    expect(habitoParaSalvar({ ...f, jejum: { modo: 'horas', comTempo: true, horas: '16' } }, HOJE).jejum).toEqual({ modo: 'horas', horas: 16 });
    expect(habitoParaSalvar({ ...f, jejum: { modo: 'horas', comTempo: false, horas: '16' } }, HOJE).jejum).toEqual({ modo: 'horas', horas: null });
    expect(habitoParaSalvar({ ...f, tipo: 'simNao' }, HOJE).jejum).toBeNull();
    const m = formularioDe(MODELOS.find((x) => x.id === 'jejum'), ['#0', '#1', '#2']);
    expect(m).toMatchObject({ nome: '', tipo: 'jejum', fim: { tipo: 'proposito' }, lembrete: { hora: '21:00' } });
    expect(formularioDoHabito({ ...h16, frequencia: { tipo: 'todoDia' } }).jejum).toEqual({ modo: 'horas', comTempo: true, horas: '16' });
  });
  it('card do jejum', () => {
    expect(subtituloDoCard(dia, HOJE)).toBe('Dia inteiro · Todo dia');
    expect(subtituloDoCard({ ...dia, registros: { [HOJE]: { feito: true } } }, HOJE)).toBe('Conseguiu hoje');
    const agora = Date.now();
    expect(subtituloDoCard({ ...livre, registros: { [isoDe(new Date(agora))]: { inicio: agora - 125 * 60000 } } }, HOJE)).toBe('Em jejum há 2h05');
  });
});

describe('jejum: estender e ajustar horários (1.24.2)', () => {
  const ms = (iso, hh, mm = 0) => { const d = new Date(`${iso}T00:00:00`); d.setHours(hh, mm, 0, 0); return d.getTime(); };
  const h16 = { id: 'j', nome: 'Jejum', tipo: 'jejum', inicio: '2026-12-01', frequencia: { tipo: 'todoDia' }, jejum: { modo: 'horas', horas: 16 }, registros: {} };
  it('relógio da tela grande', () => {
    expect(textoRelogio((12 * 3600 + 34 * 60 + 5) * 1000)).toBe('12:34:05');
    expect(textoRelogio(-5)).toBe('0:00:00');
  });
  it('estender a meta só deste jejum: o "completo" passa para a nova meta e o aviso muda', () => {
    const r = { ...h16, registros: { [HOJE]: { inicio: ms(HOJE, 0) } } };
    const e = estenderJejum(r, HOJE, 2);
    expect(e[HOJE].meta).toBe(18);
    const h18 = { ...r, registros: e };
    expect(metaDoJejum(h18, e[HOJE])).toBe(18);
    expect(passouDaMeta(h18, e[HOJE], ms(HOJE, 17))).toBe(false);
    expect(jejumCumprido(h18, e[HOJE], ms(HOJE, 18))).toBe(true);
    expect(estenderJejum(h18, HOJE, 4)[HOJE].meta).toBe(22);
    const avisos = lembretesDeHabitos([h18], new Date(ms(HOJE, 10)), { ligado: false, hora: '21:00' });
    expect(avisos[0].quando.getTime()).toBe(ms(HOJE, 18));
    expect(avisos[0].dados.tela).toBe('jejum');
  });
  it('terminar em outro horário e ajustar o início (muda de dia se começou ontem)', () => {
    const r = { ...h16, registros: { [HOJE]: { inicio: ms(HOJE, 8) } } };
    expect(erroDoHorario(r, HOJE, 'fim', ms(HOJE, 7), ms(HOJE, 12))).toBe('O fim tem que ser depois do começo.');
    expect(erroDoHorario(r, HOJE, 'fim', ms(HOJE, 13), ms(HOJE, 12))).toBe('Não dá para terminar no futuro.');
    expect(erroDoHorario(r, HOJE, 'fim', ms(HOJE, 11), ms(HOJE, 12))).toBeNull();
    const ajustado = ajustarInicioJejum(r, HOJE, ms('2026-12-21', 20));
    expect(ajustado).toEqual({ '2026-12-21': { inicio: ms('2026-12-21', 20) } });
    const ocupado = { ...h16, registros: { ...r.registros, '2026-12-21': { feito: true } } };
    expect(erroDoHorario(ocupado, HOJE, 'inicio', ms('2026-12-21', 20), ms(HOJE, 12))).toBe('Nesse dia já tem um jejum marcado.');
    expect(erroDoHorario(r, HOJE, 'inicio', ms(HOJE, 13), ms(HOJE, 12))).toBe('Não dá para começar no futuro.');
  });
  it('card: meta batida segue contando', () => {
    const agora = Date.now();
    const r = { ...h16, registros: { [isoDe(new Date(agora))]: { inicio: agora - 17 * 3600000 } } };
    expect(subtituloDoCard(r, HOJE)).toBe('16 h feito · seguindo há 17 h');
  });
});

describe('começo retroativo (1.24.3)', () => {
  const base = { id: 'r', nome: 'Ler', tipo: 'simNao', inicio: '2026-12-01', frequencia: { tipo: 'todoDia', dias: [] }, registros: {} };
  it('formulário: data de começo no passado sim, no futuro não; editando, só para trás', () => {
    const f = { ...formularioDe(null, ['#000']), nome: 'Ler' };
    expect(f.inicio).toBe(isoDe(new Date()));
    expect(faltaNoFormulario({ ...f, inicio: '2020-01-01' })).toMatch(/cumpriu todos/);
    expect(faltaNoFormulario({ ...f, inicio: '2020-01-01', preencher: false })).toBeNull();
    expect(faltaNoFormulario({ ...f, tipo: 'parar', inicio: '2020-01-01' })).toBeNull();
    expect(faltaNoFormulario({ ...f, inicio: '2999-01-01' })).toMatch(/futuro/);
    const e = formularioDoHabito(base);
    expect(e).toMatchObject({ inicio: '2026-12-01', inicioOriginal: '2026-12-01' });
    expect(faltaNoFormulario({ ...e, inicio: '2026-11-01', preencher: true })).toBeNull();
    expect(faltaNoFormulario({ ...e, inicio: '2026-12-05' })).toMatch(/só pode ir para antes/);
  });
  it('pergunta "Cumpri todos?" só quando a data foi para trás (e nunca no Parar)', () => {
    expect(precisaPerguntarRetroativo({ tipo: 'simNao', inicio: '2026-11-01' }, HOJE)).toBe(true);
    expect(precisaPerguntarRetroativo({ tipo: 'simNao', inicio: HOJE }, HOJE)).toBe(false);
    expect(precisaPerguntarRetroativo({ tipo: 'parar', inicio: '2026-11-01' }, HOJE)).toBe(false);
  });
  it('dia cumprido de cada tipo', () => {
    expect(registroCumprido({ tipo: 'quantidade', meta: 8 })).toEqual({ v: 8 });
    expect(registroCumprido({ tipo: 'intensidade', niveis: ['Leve', 'Média', 'Forte'] })).toEqual({ nivel: 'Média' });
    expect(registroCumprido({ tipo: 'jejum', jejum: { modo: 'horas', horas: 16 } })).toEqual({ feito: true, horas: 16 });
    expect(registroCumprido({ tipo: 'jejum', jejum: { modo: 'dia' } })).toEqual({ feito: true });
    expect(registroCumprido({ tipo: 'parar' })).toBeNull();
  });
  it('"Cumpri todos": preenche sem mexer no que já estava marcado, nas pausas e nas folgas; a chama conta', () => {
    const h = { ...base, inicio: '2026-12-15', pausas: [{ de: '2026-12-17', ate: '2026-12-17', motivo: 'Viagem' }], registros: { '2026-12-16': { naoFez: true } } };
    const r = registrosRetroativos(h, '2026-12-15', '2026-12-21');
    expect(r['2026-12-15']).toEqual({ feito: true });
    expect(r['2026-12-16']).toEqual({ naoFez: true });
    expect(r['2026-12-17']).toBeUndefined();
    expect(Object.keys(r)).toHaveLength(6);
    const seg = { ...base, inicio: '2026-12-14', frequencia: { tipo: 'diasDaSemana', dias: [1] } };
    expect(Object.keys(registrosRetroativos(seg, '2026-12-14', '2026-12-21'))).toEqual(['2026-12-14', '2026-12-21']);
    const duas = { ...base, inicio: '2026-12-13', frequencia: { tipo: 'vezesPorSemana', vezes: 2 } };
    expect(Object.keys(registrosRetroativos(duas, '2026-12-13', '2026-12-19'))).toEqual(['2026-12-13', '2026-12-14']);
    const todos = { ...base, inicio: '2026-11-22', registros: registrosRetroativos({ ...base, inicio: '2026-11-22' }, '2026-11-22', '2026-12-21') };
    expect(chamaDoHabito(todos, HOJE).atual).toBe(30);
    expect(registrosRetroativos({ ...base, tipo: 'parar' }, '2026-11-01', '2026-11-05')).toEqual({});
  });
  it('editar: começo para trás grava o novo começo e preenche só os dias novos', () => {
    const h = { ...base, registros: { '2026-12-02': { naoFez: true } } };
    const form = { ...formularioDoHabito(h), inicio: '2026-11-28', preencher: true };
    const d = dadosDaEdicao(h, form, HOJE);
    expect(d.inicio).toBe('2026-11-28');
    expect(Object.keys(d.registros).sort()).toEqual(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-02']);
    expect(dadosDaEdicao(h, { ...form, preencher: false }, HOJE).registros).toEqual(h.registros);
    expect(dadosDaEdicao(h, formularioDoHabito(h), HOJE).inicio).toBeUndefined();
  });
});
