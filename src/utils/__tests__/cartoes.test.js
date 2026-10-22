import { faturaPorCartao, BANDEIRAS } from '../cartoes';

describe('faturaPorCartao', () => {
  it('soma as parcelas do mês de cada cartão cadastrado', () => {
    const lancamentos = [
      { cartaoId: 'nubank', valor: 100 },
      { cartaoId: 'nubank', valor: 50.25 },
      { cartaoId: 'inter', valor: 30 },
    ];
    expect(faturaPorCartao(lancamentos)).toEqual({ nubank: 150.25, inter: 30 });
  });

  it('ignora lançamento sem cartão cadastrado e valor inválido', () => {
    const lancamentos = [{ valor: 999 }, { cartaoId: 'inter', valor: 'abc' }, { cartaoId: 'inter', valor: 10 }];
    expect(faturaPorCartao(lancamentos)).toEqual({ inter: 10 });
  });

  it('mês vazio', () => {
    expect(faturaPorCartao([])).toEqual({});
  });
});

describe('BANDEIRAS', () => {
  it('sem valor repetido e com "outra" para o que não estiver na lista', () => {
    const valores = BANDEIRAS.map((b) => b.valor);
    expect(new Set(valores).size).toBe(valores.length);
    expect(valores).toContain('outra');
  });
});
