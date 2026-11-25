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
