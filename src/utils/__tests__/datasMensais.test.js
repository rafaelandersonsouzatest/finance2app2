import { dataNoMes, ultimoDiaDoMes } from '../datasMensais';
import { gerarDataComDia } from '../gerarDataComDia';

const br = (d) => d.toLocaleDateString('pt-BR');
const parcelas = (ano, mes, dia, n) =>
  Array.from({ length: n }, (_, i) => br(dataNoMes(ano, mes + i, dia)));

describe('dataNoMes — parcelas mensais', () => {
  it('começou no dia 31: fevereiro vira 28 e os seguintes voltam ao 31', () => {
    expect(parcelas(2026, 1, 31, 4)).toEqual(['31/01/2026', '28/02/2026', '31/03/2026', '30/04/2026']);
  });

  it('ano bissexto: fevereiro vira 29', () => {
    expect(parcelas(2028, 1, 30, 3)).toEqual(['30/01/2028', '29/02/2028', '30/03/2028']);
  });

  it('dia que existe em todos os meses não muda', () => {
    expect(parcelas(2026, 1, 10, 3)).toEqual(['10/01/2026', '10/02/2026', '10/03/2026']);
  });

  it('passa da virada do ano', () => {
    expect(parcelas(2026, 11, 31, 4)).toEqual(['30/11/2026', '31/12/2026', '31/01/2027', '28/02/2027']);
  });

  it('nunca repete nem pula mês (12 parcelas a partir do dia 31)', () => {
    const meses = Array.from({ length: 12 }, (_, i) => dataNoMes(2026, 1 + i, 31).getMonth());
    expect(meses).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
});

describe('ultimoDiaDoMes', () => {
  it('fevereiro comum e bissexto', () => {
    expect(ultimoDiaDoMes(2, 2026)).toBe(28);
    expect(ultimoDiaDoMes(2, 2028)).toBe(29);
  });
});

describe('gerarDataComDia — lançamento fixo de modelo', () => {
  it('modelo no dia 31 gerado em fevereiro vence em 28/02, não em 03/03', () => {
    expect(gerarDataComDia(31, 2, 2026)).toBe('2026-02-28');
  });

  it('dia normal continua igual', () => {
    expect(gerarDataComDia(5, 10, 2026)).toBe('2026-10-05');
  });
});
