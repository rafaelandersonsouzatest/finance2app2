import { agruparPorPessoa, membroDoItem, contarItens } from '../porPessoa';

const membros = [
  { id: 'r', nome: 'Rafael', ehProprietario: true },
  { id: 'a', nome: 'Ana' },
  { id: 'b', nome: 'Bia' },
];

describe('membroDoItem', () => {
  it('acha pelo membroId', () => {
    expect(membroDoItem({ membroId: 'a' }, membros).nome).toBe('Ana');
  });
  it('lançamento antigo sem membroId: acha pelo nome guardado (sem diferença de acento/maiúscula)', () => {
    expect(membroDoItem({ membroNome: 'ana' }, membros).id).toBe('a');
    expect(membroDoItem({ pessoa: { nome: 'Bia' } }, membros).id).toBe('b');
    expect(membroDoItem({ membro: 'RAFAEL' }, membros).id).toBe('r');
  });
  it('pessoa de fora ou sem nome: null', () => {
    expect(membroDoItem({ pessoa: 'Carlos' }, membros)).toBeNull();
    expect(membroDoItem({}, membros)).toBeNull();
  });
});

describe('agruparPorPessoa', () => {
  const itens = [
    { id: 1, valor: 100, pago: true, pessoa: 'carlos' },
    { id: 2, valor: 640, pago: false, membroId: 'r' },
    { id: 3, valor: 150, pago: false, membroId: 'a' },
    { id: 4, valor: 85, pago: false, pessoa: 'Carlos' },
    { id: 5, valor: 30, pago: true },
    { id: 6, valor: 50, pago: true, pessoa: 'Beto' },
    { id: 7, valor: 10, pago: true, membroNome: 'Rafael' },
  ];

  it('ordem: membros na ordem da família, de fora em ordem alfabética, sem nome no fim', () => {
    const g = agruparPorPessoa(itens, membros, { rotuloSemNome: 'Sem nome' });
    expect(g.map((x) => x.nome)).toEqual(['Rafael', 'Ana', 'Beto', 'carlos', 'Sem nome']);
    expect(g.map((x) => x.tipo)).toEqual(['membro', 'membro', 'outro', 'outro', 'sem']);
  });

  it('junta o mesmo nome escrito diferente e o membro achado pelo nome', () => {
    const g = agruparPorPessoa(itens, membros);
    const carlos = g.find((x) => x.chave === 'o:carlos');
    expect(carlos.itens.map((i) => i.id)).toEqual([1, 4]);
    const rafael = g.find((x) => x.chave === 'm:r');
    expect(rafael.itens.map((i) => i.id)).toEqual([2, 7]);
  });

  it('total e aguardando de cada pessoa', () => {
    const g = agruparPorPessoa(itens, membros);
    const carlos = g.find((x) => x.chave === 'o:carlos');
    expect(carlos.total).toBe(185);
    expect(carlos.aguardando).toBe(85);
    const rafael = g.find((x) => x.chave === 'm:r');
    expect(rafael.total).toBe(650);
    expect(rafael.aguardando).toBe(640);
  });

  it('rótulo do bloco sem nome vem de quem chama (padrão: Sem cadastro)', () => {
    expect(agruparPorPessoa([{ valor: 1 }], membros).at(-1).nome).toBe('Sem cadastro');
  });

  it('valor e pago personalizáveis', () => {
    const g = agruparPorPessoa([{ v: '12.5', ok: 'nao', membroId: 'b' }], membros, {
      valorDe: (i) => Number(i.v),
      pagoDe: (i) => i.ok === 'sim',
    });
    expect(g[0].total).toBe(12.5);
    expect(g[0].aguardando).toBe(12.5);
  });

  it('lista vazia: nenhum bloco', () => {
    expect(agruparPorPessoa([], membros)).toEqual([]);
  });
});

describe('contarItens', () => {
  it('singular e plural', () => {
    expect(contarItens(1, 'compra', 'compras')).toBe('1 compra');
    expect(contarItens(3, 'entrada', 'entradas')).toBe('3 entradas');
  });
});
