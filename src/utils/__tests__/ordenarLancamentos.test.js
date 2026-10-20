import { ordenarPorDataENome, ordenarCartoes } from '../ordenarLancamentos';

const nomes = (lista) => lista.map((i) => i.descricao);

describe('ordenarPorDataENome (gastos, empréstimos, entradas)', () => {
  it('data mais próxima primeiro', () => {
    const lista = [
      { descricao: 'Luz', dataVencimento: '2026-10-20' },
      { descricao: 'Aluguel', dataVencimento: '2026-10-05' },
    ];
    expect(nomes(ordenarPorDataENome(lista, 'dataVencimento'))).toEqual(['Aluguel', 'Luz']);
  });

  it('mesma data: nome em ordem alfabética, sem ligar para maiúscula ou acento', () => {
    const lista = [
      { descricao: 'internet', dataVencimento: '2026-10-10' },
      { descricao: 'Água', dataVencimento: '2026-10-10' },
      { descricao: 'Academia', dataVencimento: '2026-10-10' },
    ];
    expect(nomes(ordenarPorDataENome(lista, 'dataVencimento'))).toEqual(['Academia', 'Água', 'internet']);
  });

  it('data no formato antigo dd-mm-aaaa entra na ordem certa', () => {
    const lista = [
      { descricao: 'B', data: '2026-10-15' },
      { descricao: 'A', data: '03-10-2026' },
    ];
    expect(nomes(ordenarPorDataENome(lista, 'data'))).toEqual(['A', 'B']);
  });

  it('sem data vai para o fim', () => {
    const lista = [{ descricao: 'Sem data' }, { descricao: 'Com data', data: '2026-10-01' }];
    expect(nomes(ordenarPorDataENome(lista, 'data'))).toEqual(['Com data', 'Sem data']);
  });

  it('não altera a lista recebida', () => {
    const lista = [{ descricao: 'B', data: '2026-10-02' }, { descricao: 'A', data: '2026-10-01' }];
    ordenarPorDataENome(lista, 'data');
    expect(nomes(lista)).toEqual(['B', 'A']);
  });
});

describe('ordenarCartoes', () => {
  it('mesmo vencimento: compra mais antiga em cima', () => {
    const lista = [
      { descricao: 'Mercado', dataVencimento: '2026-11-10', dataCompra: '2026-10-15' },
      { descricao: 'Farmácia', dataVencimento: '2026-11-10', dataCompra: '2026-10-02' },
      { descricao: 'Posto', dataVencimento: '2026-11-10', dataCompra: '2026-10-08' },
    ];
    expect(nomes(ordenarCartoes(lista))).toEqual(['Farmácia', 'Posto', 'Mercado']);
  });

  it('vencimento manda antes da data da compra', () => {
    const lista = [
      { descricao: 'Cartão B', dataVencimento: '2026-11-15', dataCompra: '2026-09-01' },
      { descricao: 'Cartão A', dataVencimento: '2026-11-05', dataCompra: '2026-10-20' },
    ];
    expect(nomes(ordenarCartoes(lista))).toEqual(['Cartão A', 'Cartão B']);
  });

  it('mesmo vencimento e mesma compra: nome', () => {
    const lista = [
      { descricao: 'Zara', dataVencimento: '2026-11-10', dataCompra: '2026-10-02' },
      { descricao: 'Amazon', dataVencimento: '2026-11-10', dataCompra: '2026-10-02' },
    ];
    expect(nomes(ordenarCartoes(lista))).toEqual(['Amazon', 'Zara']);
  });
});
