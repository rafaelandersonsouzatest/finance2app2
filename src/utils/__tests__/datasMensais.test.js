import { dataNoMes, ultimoDiaDoMes, vencimentosDasParcelas } from '../datasMensais';
import { gerarDataComDia } from '../gerarDataComDia';
import { normalizarParaISO } from '../formatarData';

// Mesmo caminho do app: data digitada (dd-mm-aaaa) → ISO → Date local
// (useEmprestimos/useCartoes) → vencimentos → ISO salvo no Firestore.
const comoOApp = (digitada, quantidade, opcoes) => {
  const dataBase = new Date(normalizarParaISO(digitada) + 'T00:00:00');
  return vencimentosDasParcelas(dataBase, quantidade, opcoes).map(normalizarParaISO);
};

describe('vencimentosDasParcelas — o que o app grava', () => {
  it('empréstimo iniciado em 31/01/2027, 4 parcelas', () => {
    expect(comoOApp('31-01-2027', 4)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  });

  it('empréstimo de 12 parcelas a partir do dia 31: um vencimento por mês, sempre no 31 ou no último dia', () => {
    expect(comoOApp('31-01-2027', 12)).toEqual([
      '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31', '2027-06-30',
      '2027-07-31', '2027-08-31', '2027-09-30', '2027-10-31', '2027-11-30', '2027-12-31',
    ]);
  });

  it('compra no cartão em 31/01/2027, vencimento dia 10, depois do fechamento (1ª no mês seguinte)', () => {
    expect(comoOApp('31-01-2027', 3, { dia: 10, mesesDepois: 1 })).toEqual(['2027-02-10', '2027-03-10', '2027-04-10']);
  });

  it('cartão com vencimento no dia 31', () => {
    expect(comoOApp('15-01-2027', 3, { dia: 31 })).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
  });
});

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
