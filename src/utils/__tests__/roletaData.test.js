import { ultimoDiaDoMes, indiceNoCentro, lerData, formatarData } from '../roletaData';

describe('ultimoDiaDoMes', () => {
  it('meses de 31, 30 e fevereiro', () => {
    expect(ultimoDiaDoMes(1, 2026)).toBe(31);
    expect(ultimoDiaDoMes(4, 2026)).toBe(30);
    expect(ultimoDiaDoMes(2, 2026)).toBe(28);
  });

  it('fevereiro de ano bissexto', () => {
    expect(ultimoDiaDoMes(2, 2028)).toBe(29);
    expect(ultimoDiaDoMes(2, 2100)).toBe(28); // múltiplo de 100 não é bissexto
    expect(ultimoDiaDoMes(2, 2000)).toBe(29); // múltiplo de 400 é
  });
});

describe('indiceNoCentro', () => {
  const ALTURA = 44;

  it('parado exatamente num item', () => {
    expect(indiceNoCentro(0, ALTURA, 31)).toBe(0);
    expect(indiceNoCentro(44 * 9, ALTURA, 31)).toBe(9);
  });

  it('parado entre dois itens vale o mais próximo', () => {
    expect(indiceNoCentro(44 * 9 + 21, ALTURA, 31)).toBe(9);
    expect(indiceNoCentro(44 * 9 + 23, ALTURA, 31)).toBe(10);
  });

  it('puxão além do começo ou do fim fica no limite', () => {
    expect(indiceNoCentro(-80, ALTURA, 31)).toBe(0);
    expect(indiceNoCentro(44 * 40, ALTURA, 31)).toBe(30);
  });
});

describe('lerData / formatarData', () => {
  it('lê dd-mm-aaaa', () => {
    expect(lerData('05-03-2026')).toEqual({ dia: 5, mes: 3, ano: 2026 });
  });

  it('ida e volta mantém o texto', () => {
    expect(formatarData(lerData('29-02-2028'))).toBe('29-02-2028');
    expect(formatarData({ dia: 1, mes: 9, ano: 2026 })).toBe('01-09-2026');
  });

  it('vazio, outro formato ou data impossível → hoje', () => {
    const hoje = new Date();
    const esperado = { dia: hoje.getDate(), mes: hoje.getMonth() + 1, ano: hoje.getFullYear() };
    expect(lerData('')).toEqual(esperado);
    expect(lerData('09-2026')).toEqual(esperado);
    expect(lerData('2026-03-05')).toEqual(esperado);
    expect(lerData('31-02-2026')).toEqual(esperado);
  });
});
