import { ordenarMembros } from '../membros';

const m = (id, extra = {}) => ({ id, ...extra });

describe('ordenarMembros', () => {
  it('dono primeiro; depois nascimento (mais velho antes); sem data na ordem de cadastro', () => {
    const lista = [
      m('semData1'),
      m('filho', { dataNascimento: '2015-03-10' }),
      m('dono', { ehProprietario: true, dataNascimento: '1990-01-01' }),
      m('semData2'),
      m('avo', { dataNascimento: '1950-07-20' }),
    ];
    expect(ordenarMembros(lista).map((x) => x.id)).toEqual(['dono', 'avo', 'filho', 'semData1', 'semData2']);
  });

  it('sem nenhuma data: dono primeiro e o resto na ordem de cadastro', () => {
    const lista = [m('a'), m('b'), m('dono', { ehProprietario: true }), m('c')];
    expect(ordenarMembros(lista).map((x) => x.id)).toEqual(['dono', 'a', 'b', 'c']);
  });

  it('não altera a lista recebida', () => {
    const lista = [m('a'), m('dono', { ehProprietario: true })];
    ordenarMembros(lista);
    expect(lista.map((x) => x.id)).toEqual(['a', 'dono']);
  });
});

describe('dados do membro', () => {
  const { membrosAtivos, contarRegistros, textoQuantidade, DADOS_DO_MEMBRO } = require('../membros');
  const cartao = DADOS_DO_MEMBRO.find((t) => t.colecao === 'cartoes');
  const entradas = DADOS_DO_MEMBRO.find((t) => t.colecao === 'entradas');

  it('arquivados saem da lista de escolha', () => {
    expect(membrosAtivos([{ id: 'a' }, { id: 'b', ativo: false }, { id: 'c', ativo: true }]).map((m) => m.id)).toEqual([
      'a',
      'c',
    ]);
  });

  it('cartão conta compras (não parcelas); os outros contam documentos', () => {
    const parcelas = [{ id: '1', idCompra: 'x' }, { id: '2', idCompra: 'x' }, { id: '3', idCompra: 'y' }];
    expect(contarRegistros(cartao, parcelas)).toBe(2);
    expect(contarRegistros(entradas, parcelas)).toBe(3);
    expect(textoQuantidade(cartao, 1)).toBe('1 compra no cartão');
    expect(textoQuantidade(entradas, 4)).toBe('4 entradas');
  });
});
