// Datas que se repetem todo mês (parcelas, lançamentos fixos de modelos).
// Testado em src/utils/__tests__/datasMensais.test.js.
//
// Regra (confirmada pelo usuário em 2026-10-20): o dia que não existe no mês
// vira o último dia dele, e os meses seguintes voltam ao dia original —
// começou em 31/01: 31/01, 28/02, 31/03, 30/04. Antes, somar meses com
// `setMonth` sobre o dia 31 transbordava (31/02 → 03/03): fevereiro ficava
// sem parcela e março com duas.

// Último dia do mês (mes 1–12): fevereiro de ano bissexto → 29.
export function ultimoDiaDoMes(mes, ano) {
  return new Date(ano, mes, 0).getDate();
}

// Data no `dia` do mês indicado, segurando no último dia se o mês for curto.
// `mes` é 1–12 mas pode passar de 12 (ou ficar abaixo de 1): 13/2026 =
// janeiro/2027 — é o que permite somar "mês base + i".
export function dataNoMes(ano, mes, dia) {
  const primeiro = new Date(ano, mes - 1, 1);
  const anoReal = primeiro.getFullYear();
  const mesReal = primeiro.getMonth() + 1;
  return new Date(anoReal, mesReal - 1, Math.min(dia, ultimoDiaDoMes(mesReal, anoReal)));
}

// Vencimentos de `quantidade` parcelas mensais a partir de `dataBase` (Date).
// `dia`: dia de vencimento (padrão: o dia da data base — empréstimo); o cartão
// passa o dia de vencimento do cartão. `mesesDepois`: a 1ª parcela cai tantos
// meses depois da data base (cartão: compra depois do fechamento → mês seguinte).
export function vencimentosDasParcelas(dataBase, quantidade, { dia = dataBase.getDate(), mesesDepois = 0 } = {}) {
  return Array.from({ length: quantidade }, (_, i) =>
    dataNoMes(dataBase.getFullYear(), dataBase.getMonth() + 1 + mesesDepois + i, dia)
  );
}

// Cartão: quantos meses depois do mês da compra vence a 1ª parcela (2026-12-10,
// bug encontrado pelo usuário: cartão que fecha 26 e vence 3 tinha a 1ª
// parcela de uma compra de 20/10 vencendo em 03/10 — antes da compra; tudo um
// mês adiantado). Regra (decisão do usuário: como na maioria dos bancos):
//   1. a compra entra na fatura que fecha no próximo dia de fechamento —
//      compra ANTES do dia do fechamento fecha neste mês; NO dia do fechamento
//      ou depois, no mês seguinte (o "melhor dia de compra" é o do fechamento);
//   2. a fatura vence no primeiro dia de vencimento depois do fechamento:
//      no mesmo mês se o vencimento for depois do fechamento (fecha 8, vence
//      15), no mês seguinte se não (fecha 26, vence 3).
// Fechamento que não existe no mês (31 em fevereiro) vira o último dia dele.
// `diaFechamento` ≤ 0 (estimativa "vencimento − 7" de cartão sem cadastro,
// com vencimento até o dia 7) = dias antes do fim do mês anterior: vira
// `diaFechamento + 30`.
export function mesesAteOPrimeiroVencimento(dataCompra, diaFechamento, diaVencimento) {
  const fechamento = diaFechamento > 0 ? diaFechamento : diaFechamento + 30;
  const ano = dataCompra.getFullYear();
  const mes = dataCompra.getMonth() + 1;
  const fechaNesteMes = dataCompra.getDate() < Math.min(fechamento, ultimoDiaDoMes(mes, ano));
  const venceNoMesSeguinteAoFechamento = diaVencimento <= fechamento;
  return (fechaNesteMes ? 0 : 1) + (venceNoMesSeguinteAoFechamento ? 1 : 0);
}
