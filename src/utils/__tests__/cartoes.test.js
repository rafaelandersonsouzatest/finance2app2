import { faturaPorCartao, BANDEIRAS, resumoDoCartao, parcelasParaVincular, dadosDeVinculo } from '../cartoes';

describe('parcelasParaVincular (cartão antigo → cadastrado)', () => {
  const parcelas = [
    { id: 'p1', idCompra: 'notebook', cartao: 'Nubank' },
    { id: 'p2', idCompra: 'notebook', cartao: 'Nubank' },
    { id: 'p3', idCompra: 'mercado', cartao: 'Nubank', cartaoId: null },
    { id: 'p4', idCompra: 'tenis', cartao: 'Nubank', cartaoId: 'outro-cartao' }, // já cadastrado: não mexe
    { id: 'p5', idCompra: 'livro', cartao: 'Inter' }, // outro nome: não mexe
    { id: 'p6', idCompra: 'fone', cartao: { nome: 'Nubank' } }, // nome em objeto (dado antigo)
  ];

  it('só parcelas com aquele nome e sem cartão cadastrado', () => {
    expect(parcelasParaVincular(parcelas, 'Nubank').ids).toEqual(['p1', 'p2', 'p3', 'p6']);
  });

  it('conta compras, não parcelas', () => {
    expect(parcelasParaVincular(parcelas, 'Nubank').compras).toBe(3);
  });

  it('sem nome ou sem nada para vincular: lista vazia', () => {
    expect(parcelasParaVincular(parcelas, '')).toEqual({ ids: [], compras: 0 });
    expect(parcelasParaVincular(parcelas, 'Itaú')).toEqual({ ids: [], compras: 0 });
  });

  it('dados gravados são os de uma compra nova no cartão cadastrado', () => {
    expect(dadosDeVinculo({ id: 'c1', nome: 'Nubank', cor: '#8A05BE', banco: 'Nu' })).toEqual({
      cartaoId: 'c1',
      cartao: 'Nubank',
      corCartao: '#8A05BE',
    });
  });
});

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
