import {
  lembretesDaSaude,
  assinaturaDosLembretes,
  PREFIXO_SAUDE,
  LIMITE_LEMBRETES,
  consultasDoSino,
  avisosDaConta,
  regrasValidas,
  ehPadrao,
  textoDaRegra,
  AVISOS_PADRAO,
  resumoDosAvisos,
  lembretesDeContas,
  avisosDeContasDaConta,
  contasEhPadrao,
  AVISOS_CONTAS_PADRAO,
  LIMITE_LEMBRETES_CONTAS,
} from '../lembretes';

const membros = [
  { id: 'm1', nome: 'Cecília', ativo: true },
  { id: 'm2', nome: 'Rafael', ativo: true },
  { id: 'arq', nome: 'Arquivado', ativo: false },
];

const consulta = (extra) => ({
  id: 'c1',
  membroId: 'm1',
  tipo: 'consulta',
  titulo: 'Pediatra',
  data: '2026-12-20',
  hora: '14:30',
  aAgendar: false,
  comparecimento: null,
  ...extra,
});

// 14/12/2026 10:00 no horário do celular
const agora = new Date(2026, 11, 14, 10, 0);

const local = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()];

describe('lembretesDaSaude', () => {
  test('com hora: véspera às 19h e 2 horas antes', () => {
    const lista = lembretesDaSaude([consulta()], membros, agora);
    expect(lista).toHaveLength(2);
    expect(lista[0].id).toBe('saude:c1:d1-1900');
    expect(local(lista[0].quando)).toEqual([2026, 12, 19, 19, 0]);
    expect(lista[0].titulo).toBe('Consulta amanhã às 14:30');
    expect(lista[0].corpo).toBe('Pediatra · Cecília');
    expect(lista[1].id).toBe('saude:c1:a120');
    expect(local(lista[1].quando)).toEqual([2026, 12, 20, 12, 30]);
    expect(lista[1].titulo).toBe('Consulta hoje às 14:30');
    expect(lista[1].dados).toEqual({ modulo: 'saude', membroId: 'm1', itemId: 'c1' });
  });

  test('sem hora: véspera às 19h e no dia às 8h', () => {
    const lista = lembretesDaSaude([consulta({ hora: null, tipo: 'exame', titulo: 'Hemograma' })], membros, agora);
    expect(lista.map((l) => l.id)).toEqual(['saude:c1:d1-1900', 'saude:c1:d0-0800']);
    expect(lista[0].titulo).toBe('Exame amanhã');
    expect(local(lista[1].quando)).toEqual([2026, 12, 20, 8, 0]);
    expect(lista[1].titulo).toBe('Exame hoje');
  });

  test('local entra no texto', () => {
    const [l] = lembretesDaSaude([consulta({ local: 'Clínica Sol' })], membros, agora);
    expect(l.corpo).toBe('Pediatra · Cecília · Clínica Sol');
  });

  test('véspera no dia 1º cai no último dia do mês anterior', () => {
    const [l] = lembretesDaSaude([consulta({ data: '2027-03-01' })], membros, agora);
    expect(local(l.quando)).toEqual([2027, 2, 28, 19, 0]);
  });

  test('aviso cuja hora já passou fica de fora', () => {
    // amanhã às 9h, criada hoje às 20h: a véspera (19h) já foi; sobra a de 2h antes
    const noite = new Date(2026, 11, 14, 20, 0);
    const lista = lembretesDaSaude([consulta({ data: '2026-12-15', hora: '09:00' })], membros, noite);
    expect(lista.map((l) => l.id)).toEqual(['saude:c1:a120']);
    // daqui a 1 hora: nada a avisar
    expect(lembretesDaSaude([consulta({ data: '2026-12-14', hora: '11:00' })], membros, agora)).toEqual([]);
    // consulta passada
    expect(lembretesDaSaude([consulta({ data: '2026-12-01' })], membros, agora)).toEqual([]);
  });

  test('a agendar, sem data, já respondida e de membro arquivado/excluído ficam de fora', () => {
    const itens = [
      consulta({ id: 'a', aAgendar: true, data: '2026-12-01' }),
      consulta({ id: 'b', data: null }),
      consulta({ id: 'c', comparecimento: 'cancelada' }),
      consulta({ id: 'd', comparecimento: 'naoFoi' }),
      consulta({ id: 'e', comparecimento: 'foi' }),
      consulta({ id: 'f', membroId: 'arq' }),
      consulta({ id: 'g', membroId: 'sumiu' }),
    ];
    expect(lembretesDaSaude(itens, membros, agora)).toEqual([]);
  });

  test('ids sempre com o prefixo da Saúde e iguais para a mesma consulta', () => {
    const a = lembretesDaSaude([consulta()], membros, agora);
    const b = lembretesDaSaude([consulta()], membros, agora);
    expect(a.every((l) => l.id.startsWith(PREFIXO_SAUDE))).toBe(true);
    expect(assinaturaDosLembretes(a)).toBe(assinaturaDosLembretes(b));
    const mudou = lembretesDaSaude([consulta({ hora: '15:00' })], membros, agora);
    expect(assinaturaDosLembretes(mudou)).not.toBe(assinaturaDosLembretes(a));
  });

  test('ordem do mais perto e limite de avisos', () => {
    const itens = Array.from({ length: 40 }, (_, n) => {
      const d = new Date(2027, 0, 1 + n);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return consulta({ id: `x${String(n).padStart(2, '0')}`, data: iso, membroId: n % 2 ? 'm1' : 'm2' });
    });
    const lista = lembretesDaSaude(itens.reverse(), membros, agora);
    expect(lista).toHaveLength(LIMITE_LEMBRETES);
    for (let i = 1; i < lista.length; i++) {
      expect(lista[i].quando.getTime()).toBeGreaterThanOrEqual(lista[i - 1].quando.getTime());
    }
    expect(lista[0].id).toBe('saude:x00:d1-1900');
  });
});

describe('consultasDoSino', () => {
  test('hoje e amanhã separados, por hora (sem hora no fim), com o nome', () => {
    const itens = [
      consulta({ id: 'a', data: '2026-12-14', hora: null, titulo: 'Dentista' }),
      consulta({ id: 'b', data: '2026-12-14', hora: '09:00', membroId: 'm2' }),
      consulta({ id: 'c', data: '2026-12-15', hora: '10:00' }),
      consulta({ id: 'd', data: '2026-12-16' }),
    ];
    const { hoje, amanha } = consultasDoSino(itens, membros, '2026-12-14', '2026-12-15');
    expect(hoje.map((i) => i.id)).toEqual(['b', 'a']);
    expect(hoje[0].nomeMembro).toBe('Rafael');
    expect(amanha.map((i) => i.id)).toEqual(['c']);
  });

  test('mesmos de fora dos avisos: respondida, a agendar, arquivado', () => {
    const itens = [
      consulta({ id: 'a', data: '2026-12-14', comparecimento: 'foi' }),
      consulta({ id: 'b', data: '2026-12-14', aAgendar: true }),
      consulta({ id: 'c', data: '2026-12-14', membroId: 'arq' }),
    ];
    expect(consultasDoSino(itens, membros, '2026-12-14', '2026-12-15')).toEqual({ hoje: [], amanha: [] });
  });
});

describe('avisos configuráveis (1.22.2)', () => {
  test('sem nada salvo, vale o padrão', () => {
    expect(avisosDaConta(undefined)).toEqual(AVISOS_PADRAO);
    expect(ehPadrao(avisosDaConta({}))).toBe(true);
  });

  test('lista vazia salva = nenhum aviso daquele tipo', () => {
    const avisos = avisosDaConta({ comHora: [], semHora: AVISOS_PADRAO.semHora });
    expect(avisos.comHora).toEqual([]);
    expect(lembretesDaSaude([consulta()], membros, agora, avisos)).toEqual([]);
    expect(ehPadrao(avisos)).toBe(false);
  });

  test('regras inválidas, repetidas e "tempo antes" sem hora saem; máximo 5; ordem do mais cedo', () => {
    const lista = [
      { tipo: 'antes', minutos: 30 },
      { tipo: 'dia', dias: 0, hora: '25:00' },
      { tipo: 'dia', dias: 1, hora: '19:00' },
      { tipo: 'dia', dias: 1, hora: '19:00' },
      { tipo: 'antes', minutos: 999 },
      { tipo: 'dia', dias: 7, hora: '09:00' },
      { tipo: 'antes', minutos: 120 },
      { tipo: 'dia', dias: 0, hora: '07:00' },
      { tipo: 'dia', dias: 2, hora: '10:00' },
      { tipo: 'dia', dias: 3, hora: '10:00' },
    ];
    expect(regrasValidas(lista, true).map(textoDaRegra)).toEqual([
      '1 semana antes, às 09:00',
      '3 dias antes, às 10:00',
      '2 dias antes, às 10:00',
      '1 dia antes, às 19:00',
      'No dia, às 07:00',
    ]);
    expect(regrasValidas([{ tipo: 'antes', minutos: 30 }], false)).toEqual([]);
  });

  test('aviso personalizado: título diz quando é a consulta', () => {
    const avisos = avisosDaConta({
      comHora: [
        { tipo: 'dia', dias: 3, hora: '10:00' },
        { tipo: 'antes', minutos: 30 },
      ],
      semHora: [],
    });
    const lista = lembretesDaSaude([consulta()], membros, agora, avisos);
    expect(lista.map((l) => l.id)).toEqual(['saude:c1:d3-1000', 'saude:c1:a30']);
    expect(local(lista[0].quando)).toEqual([2026, 12, 17, 10, 0]);
    expect(lista[0].titulo).toBe('Consulta dia 20/12 às 14:30');
    expect(local(lista[1].quando)).toEqual([2026, 12, 20, 14, 0]);
    expect(lista[1].titulo).toBe('Consulta hoje às 14:30');
  });

  test('"tempo antes" que cai no dia anterior diz amanhã; dois na mesma hora viram um', () => {
    const avisos = avisosDaConta({
      comHora: [
        { tipo: 'antes', minutos: 240 },
        { tipo: 'dia', dias: 1, hora: '22:00' },
      ],
      semHora: [],
    });
    const lista = lembretesDaSaude([consulta({ hora: '02:00' })], membros, agora, avisos);
    expect(lista).toHaveLength(1);
    expect(lista[0].titulo).toBe('Consulta amanhã às 02:00');
  });

  test('textos das regras', () => {
    expect(textoDaRegra({ tipo: 'antes', minutos: 15 })).toBe('15 minutos antes');
    expect(textoDaRegra({ tipo: 'antes', minutos: 60 })).toBe('1 hora antes');
    expect(textoDaRegra({ tipo: 'dia', dias: 0, hora: '08:00' })).toBe('No dia, às 08:00');
    expect(textoDaRegra({ tipo: 'dia', dias: 2, hora: '08:00' })).toBe('2 dias antes, às 08:00');
  });
});

describe('avisos só da consulta (1.22.3)', () => {
  test('a consulta com lista própria usa a dela; sem lista, a da conta', () => {
    const itens = [
      consulta({ id: 'p', lembretes: [{ tipo: 'antes', minutos: 30 }] }),
      consulta({ id: 'q', data: '2026-12-21' }),
    ];
    const ids = lembretesDaSaude(itens, membros, agora).map((l) => l.id);
    expect(ids).toEqual(['saude:p:a30', 'saude:q:d1-1900', 'saude:q:a120']);
  });

  test('lista própria vazia = sem aviso; "tempo antes" some se a consulta perdeu a hora', () => {
    expect(lembretesDaSaude([consulta({ lembretes: [] })], membros, agora)).toEqual([]);
    const semHora = consulta({ hora: null, lembretes: [{ tipo: 'antes', minutos: 30 }, { tipo: 'dia', dias: 0, hora: '07:00' }] });
    expect(lembretesDaSaude([semHora], membros, agora).map((l) => l.id)).toEqual(['saude:c1:d0-0700']);
  });

  test('resumo numa linha', () => {
    expect(resumoDosAvisos(AVISOS_PADRAO.comHora)).toBe('1 dia antes, às 19:00 · 2 horas antes');
    expect(resumoDosAvisos([])).toBe('Nenhum aviso');
  });
});

describe('lembretes de contas (1.22.4)', () => {
  const ev = (extra) => ({ tipo: 'gasto', descricao: 'Luz', data: '2026-12-20', pago: false, itemOriginal: {}, ...extra });

  test('um aviso por dia, no dia às 9h, juntando gasto, fatura (por cartão) e empréstimo; sem valor', () => {
    const eventos = [
      ev(),
      ev({ descricao: 'Água' }),
      ev({ tipo: 'cartao', descricao: 'Tênis', itemOriginal: { cartao: 'Nubank' } }),
      ev({ tipo: 'cartao', descricao: 'Mercado', itemOriginal: { cartao: 'Nubank' } }),
      ev({ tipo: 'emprestimo', descricao: 'Carro' }),
    ];
    const lista = lembretesDeContas(eventos, agora);
    expect(lista).toHaveLength(1);
    expect(lista[0].id).toBe('financas:2026-12-20:d0-0900');
    expect(local(lista[0].quando)).toEqual([2026, 12, 20, 9, 0]);
    expect(lista[0].titulo).toBe('4 contas vencem hoje');
    expect(lista[0].corpo).toBe('Luz, Água, Fatura Nubank e Carro');
    expect(lista[0].dados).toEqual({ modulo: 'financas', data: '2026-12-20' });
  });

  test('pagas, entradas, passadas e de hoje depois das 9h ficam de fora', () => {
    const eventos = [
      ev({ pago: true }),
      ev({ tipo: 'entrada', descricao: 'Salário' }),
      ev({ data: '2026-12-01' }),
      ev({ data: '2026-12-14' }), // hoje: 9h já passou (agora = 10h)
      ev({ data: null }),
    ];
    expect(lembretesDeContas(eventos, agora)).toEqual([]);
  });

  test('uma conta só; avisos da conta (1 dia antes) e muitos nomes', () => {
    const regras = avisosDeContasDaConta([{ tipo: 'dia', dias: 1, hora: '20:00' }, { tipo: 'antes', minutos: 30 }]);
    expect(regras).toEqual([{ tipo: 'dia', dias: 1, hora: '20:00' }]);
    const [um] = lembretesDeContas([ev()], agora, regras);
    expect(um.titulo).toBe('1 conta vence amanhã');
    expect(um.corpo).toBe('Luz');
    expect(local(um.quando)).toEqual([2026, 12, 19, 20, 0]);
    const nomes = ['A', 'B', 'C', 'D', 'E', 'F'].map((d) => ev({ descricao: d }));
    expect(lembretesDeContas(nomes, agora)[0].corpo).toBe('A, B, C, D e mais 2');
  });

  test('padrão, lista vazia e limite', () => {
    expect(avisosDeContasDaConta(undefined)).toEqual(AVISOS_CONTAS_PADRAO);
    expect(contasEhPadrao(avisosDeContasDaConta(undefined))).toBe(true);
    expect(lembretesDeContas([ev()], agora, avisosDeContasDaConta([]))).toEqual([]);
    const muitos = Array.from({ length: 30 }, (_, n) => ev({ data: `2027-01-${String(n + 1).padStart(2, '0')}` }));
    expect(lembretesDeContas(muitos, agora)).toHaveLength(LIMITE_LEMBRETES_CONTAS);
  });
});
