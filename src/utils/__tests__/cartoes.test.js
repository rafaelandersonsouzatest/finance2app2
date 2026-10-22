import { faturaPorCartao, BANDEIRAS, resumoDoCartao } from '../cartoes';

describe('resumoDoCartao', () => {
  const parcelasDoMes = [
    { valor: 300, pago: true },
    { valor: 200, adiantada: true }, // antecipada conta como paga
    { valor: 750.8 },
  ];
  const todasParcelas = [
    ...parcelasDoMes,
    { valor: 350 }, // meses seguintes, ainda em aberto
    { valor: 350 },
    { valor: 100, pago: true }, // mês passado já pago: fora do "em aberto"
  ];

  it('este mês: fatura, pago e falta', () => {
    const r = resumoDoCartao({ parcelasDoMes, todasParcelas });
    expect(r.fatura).toBeCloseTo(1250.8);
    expect(r.paga).toBe(500);
    expect(r.falta).toBeCloseTo(750.8);
  });

  it('em aberto no cartão: só o que falta pagar, de qualquer mês', () => {
    const r = resumoDoCartao({ parcelasDoMes, todasParcelas });
    expect(r.emAberto).toBeCloseTo(1450.8);
    expect(r.parcelasEmAberto).toBe(3);
  });

  it('limite disponível só quando há limite cadastrado', () => {
    expect(resumoDoCartao({ parcelasDoMes, todasParcelas, limite: 5000 }).limiteDisponivel).toBeCloseTo(3549.2);
    expect(resumoDoCartao({ parcelasDoMes, todasParcelas }).limiteDisponivel).toBeNull();
  });
});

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
