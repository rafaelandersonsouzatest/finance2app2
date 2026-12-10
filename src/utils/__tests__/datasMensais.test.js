import { dataNoMes, ultimoDiaDoMes, vencimentosDasParcelas, mesesAteOPrimeiroVencimento } from '../datasMensais';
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

describe('mesesAteOPrimeiroVencimento — 1ª parcela do cartão (2026-12-10)', () => {
  const d = (iso) => new Date(`${iso}T00:00:00`);
  const primeiras = (compra, fecha, vence, n = 3) =>
    vencimentosDasParcelas(d(compra), n, { dia: vence, mesesDepois: mesesAteOPrimeiroVencimento(d(compra), fecha, vence) }).map(
      (x) => `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`
    );

  it('caso do usuário: fecha 26, vence 3, compra 20/10 → 1ª em 03/11 (não 03/10)', () => {
    expect(primeiras('2026-10-20', 26, 3)).toEqual(['03/11/2026', '03/12/2026', '03/01/2027']);
  });
  it('fecha 26, vence 3, compra depois do fechamento → fatura de novembro, vence 03/12', () => {
    expect(primeiras('2026-10-28', 26, 3, 1)).toEqual(['03/12/2026']);
  });
  it('compra no dia do fechamento vai para a fatura seguinte (como na maioria dos bancos)', () => {
    expect(primeiras('2026-10-26', 26, 3, 1)).toEqual(['03/12/2026']);
    expect(primeiras('2026-10-25', 26, 3, 1)).toEqual(['03/11/2026']);
    expect(primeiras('2026-10-08', 8, 15, 1)).toEqual(['15/11/2026']);
  });
  it('vencimento depois do fechamento no mesmo mês (fecha 8, vence 15) continua como antes', () => {
    expect(primeiras('2026-10-05', 8, 15, 1)).toEqual(['15/10/2026']);
    expect(primeiras('2026-10-20', 8, 15, 1)).toEqual(['15/11/2026']);
  });
  it('virada de ano: compra em dezembro', () => {
    expect(primeiras('2026-12-20', 26, 3, 2)).toEqual(['03/01/2027', '03/02/2027']);
    expect(primeiras('2026-12-27', 26, 3, 1)).toEqual(['03/02/2027']);
  });
  it('fechamento no dia 31: em fevereiro vira o último dia', () => {
    expect(primeiras('2027-02-27', 31, 10, 1)).toEqual(['10/03/2027']);
    expect(primeiras('2027-02-28', 31, 10, 1)).toEqual(['10/04/2027']);
  });
  it('vencimento no dia 31 depois de fechar no 24: segura no último dia do mês', () => {
    expect(primeiras('2027-01-20', 24, 31, 2)).toEqual(['31/01/2027', '28/02/2027']);
  });
  it('cartão sem cadastro (fechamento estimado = vencimento − 7, pode dar ≤ 0)', () => {
    // vence 3 → fecha ~26 do mês anterior
    expect(primeiras('2026-10-20', 3 - 7, 3, 1)).toEqual(['03/11/2026']);
    expect(primeiras('2026-10-28', 3 - 7, 3, 1)).toEqual(['03/12/2026']);
    // vence 15 → fecha 8
    expect(primeiras('2026-10-05', 15 - 7, 15, 1)).toEqual(['15/10/2026']);
  });
});
