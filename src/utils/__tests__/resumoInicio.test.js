import { resumoDoMes, resumoDaSemana } from '../resumoInicio';

const evento = (tipo, valor, pago = false, data = '2026-10-20') => ({ tipo, valor, pago, data });

describe('resumoDoMes', () => {
  it('soma só o que falta: saídas a pagar e entradas a receber', () => {
    const eventos = [
      evento('gasto', 100),
      evento('cartao', 50.5),
      evento('emprestimo', 200, true), // já pago: fora
      evento('entrada', 3000),
      evento('entrada', 500, true), // já recebida: fora
    ];
    expect(resumoDoMes(eventos)).toEqual({ aPagar: 150.5, aReceber: 3000 });
  });

  it('mês vazio', () => {
    expect(resumoDoMes([])).toEqual({ aPagar: 0, aReceber: 0 });
  });
});

describe('resumoDaSemana', () => {
  it('conta só saídas não pagas', () => {
    const eventos = [evento('gasto', 100), evento('cartao', 20), evento('entrada', 999), evento('gasto', 5, true)];
    expect(resumoDaSemana(eventos)).toEqual({ quantidade: 2, total: 120 });
  });
});
