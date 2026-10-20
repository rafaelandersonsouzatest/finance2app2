import { normalizarParaISO, formatarDataParaExibicao } from '../formatarData';

describe('normalizarParaISO', () => {
  it('usa o dia do celular, não o de UTC (23h30 continua sendo hoje)', () => {
    expect(normalizarParaISO(new Date(2026, 9, 20, 23, 30))).toBe('2026-10-20');
    expect(normalizarParaISO(new Date(2026, 9, 20, 0, 5))).toBe('2026-10-20');
  });

  it('virada de mês e de ano', () => {
    expect(normalizarParaISO(new Date(2026, 9, 31, 23, 59))).toBe('2026-10-31');
    expect(normalizarParaISO(new Date(2026, 11, 31, 22, 0))).toBe('2026-12-31');
  });

  it('dd-mm-aaaa e ISO', () => {
    expect(normalizarParaISO('05-03-2026')).toBe('2026-03-05');
    expect(normalizarParaISO('2026-03-05')).toBe('2026-03-05');
    expect(normalizarParaISO('')).toBeNull();
  });
});

describe('formatarDataParaExibicao', () => {
  it('ISO → dd-mm-aaaa, e dd-mm-aaaa fica igual', () => {
    expect(formatarDataParaExibicao('2026-03-05')).toBe('05-03-2026');
    expect(formatarDataParaExibicao('05-03-2026')).toBe('05-03-2026');
  });
});
