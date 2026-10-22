// Cartões de crédito cadastrados (Carteira). Testado em
// src/utils/__tests__/cartoes.test.js.

// Bandeira escolhida no cadastro (o app não guarda o número do cartão — só os
// 4 últimos dígitos —, então não dá para detectar pela numeração; decisão do
// usuário, 2026-10-21). O logo é desenhado no CartaoVisual.
export const BANDEIRAS = [
  { valor: 'visa', rotulo: 'Visa' },
  { valor: 'mastercard', rotulo: 'Mastercard' },
  { valor: 'elo', rotulo: 'Elo' },
  { valor: 'amex', rotulo: 'Amex' },
  { valor: 'hipercard', rotulo: 'Hipercard' },
  { valor: 'outra', rotulo: 'Outra' },
];

// Fatura do mês por cartão: soma das parcelas do mês de cada cartão
// cadastrado (`cartaoId`). Lançamentos sem cartão cadastrado ficam de fora.
export function faturaPorCartao(lancamentosDoMes = []) {
  return lancamentosDoMes.reduce((totais, l) => {
    if (!l.cartaoId) return totais;
    totais[l.cartaoId] = (totais[l.cartaoId] || 0) + (Number(l.valor) || 0);
    return totais;
  }, {});
}
