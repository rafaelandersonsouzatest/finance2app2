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

const valorDe = (p) => Number(p.valor) || 0;
const quitada = (p) => p.pago || p.adiantada;

// Resumo da janela de detalhes de um cartão (Cartões → Por cartão).
//   - Este mês: fatura (parcelas do mês), quanto já foi pago e quanto falta;
//   - Em aberto no cartão: todas as parcelas ainda não pagas, de qualquer mês
//     (o que ainda vai cair na fatura) — e o limite disponível, se o cartão
//     tiver limite cadastrado.
export function resumoDoCartao({ parcelasDoMes = [], todasParcelas = [], limite = null }) {
  const fatura = parcelasDoMes.reduce((t, p) => t + valorDe(p), 0);
  const paga = parcelasDoMes.filter(quitada).reduce((t, p) => t + valorDe(p), 0);
  const emAbertoLista = todasParcelas.filter((p) => !quitada(p));
  const emAberto = emAbertoLista.reduce((t, p) => t + valorDe(p), 0);
  return {
    fatura,
    paga,
    falta: fatura - paga,
    emAberto,
    parcelasEmAberto: emAbertoLista.length,
    limiteDisponivel: Number(limite) > 0 ? Number(limite) - emAberto : null,
  };
}

// Cartão "antigo" (sem cadastro): compras feitas antes do cadastro de cartões
// guardam só o NOME do cartão. Ao cadastrar o cartão a partir dele, essas
// parcelas podem ser vinculadas ao cadastro (com confirmação do usuário).
// Só entram parcelas com aquele nome e SEM cartão cadastrado — nunca mexe em
// parcela que já aponta para outro cartão.
const nomeDoCartao = (p) => (typeof p.cartao === 'string' ? p.cartao : p.cartao?.nome || '');

export function parcelasParaVincular(parcelas = [], nomeCartao) {
  const nome = (nomeCartao || '').trim();
  const escolhidas = parcelas.filter((p) => !p.cartaoId && nome && nomeDoCartao(p).trim() === nome);
  return {
    ids: escolhidas.map((p) => p.id),
    compras: new Set(escolhidas.map((p) => p.idCompra || p.id)).size,
  };
}

// Campos que a parcela vinculada passa a ter — os mesmos de uma compra nova
// feita num cartão cadastrado (useCartoes.addCartao).
export function dadosDeVinculo(cartaoCadastrado) {
  return { cartaoId: cartaoCadastrado.id, cartao: cartaoCadastrado.nome, corCartao: cartaoCadastrado.cor };
}

// Fatura do mês por cartão: soma das parcelas do mês de cada cartão
// cadastrado (`cartaoId`). Lançamentos sem cartão cadastrado ficam de fora.
export function faturaPorCartao(lancamentosDoMes = []) {
  return lancamentosDoMes.reduce((totais, l) => {
    if (!l.cartaoId) return totais;
    totais[l.cartaoId] = (totais[l.cartaoId] || 0) + (Number(l.valor) || 0);
    return totais;
  }, {});
}
