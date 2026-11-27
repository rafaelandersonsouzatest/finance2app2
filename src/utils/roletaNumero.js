// Contas da roleta de números (SeletorNumero.js — 1.19.4), separadas da tela
// para serem testadas: o valor salvo tem que ser exatamente o do centro.
// Dois jeitos:
//   - inteiro + decimais (peso, altura...): { min, max, casas } → duas rodas
//     ("12" e "4" = "12,4"); casas = quantas casas depois da vírgula;
//   - passo (grau dos óculos, de 0,25 em 0,25; eixo, de 1 em 1):
//     { min, max, passo, casas, comSinal } → uma roda só ("-2,50").

const clamp = (n, a, b) => Math.min(Math.max(n, a), b);

// "12,4", "-2,50", "+1,25", "−0,75" → número (ou null).
export function lerNumero(texto) {
  const t = String(texto ?? '')
    .trim()
    .replace(/[−–]/g, '-')
    .replace(',', '.')
    .replace(/^\+/, '');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const comVirgula = (n, casas) => n.toFixed(casas).replace('.', ',');
export const textoDoPasso = (v, { casas = 0, comSinal = false }) =>
  (comSinal && v > 0 ? '+' : '') + comVirgula(Math.abs(v) < 1e-9 ? 0 : v, casas);

// Itens de cada roda.
export function rodasDaRoleta(cfg) {
  if (cfg.passo) {
    const total = Math.round((cfg.max - cfg.min) / cfg.passo) + 1;
    return [Array.from({ length: total }, (_, i) => textoDoPasso(cfg.min + i * cfg.passo, cfg))];
  }
  const inteiros = Array.from({ length: cfg.max - cfg.min + 1 }, (_, i) => String(cfg.min + i));
  const decimais = Array.from({ length: 10 ** cfg.casas }, (_, i) => String(i).padStart(cfg.casas, '0'));
  return [inteiros, decimais];
}

// Valor → posição de cada roda (fora da faixa: o limite).
export function indicesDoValor(valor, cfg) {
  if (cfg.passo) {
    const total = Math.round((cfg.max - cfg.min) / cfg.passo) + 1;
    return [clamp(Math.round((valor - cfg.min) / cfg.passo), 0, total - 1)];
  }
  const escala = 10 ** cfg.casas;
  let centesimos = Math.round(clamp(valor, cfg.min, cfg.max + (escala - 1) / escala) * escala);
  const inteiro = Math.floor(centesimos / escala);
  centesimos -= inteiro * escala;
  return [clamp(inteiro - cfg.min, 0, cfg.max - cfg.min), centesimos];
}

// Posição das rodas → texto do campo ("12,4", "3,25", "-2,50", "180").
export function textoDosIndices(indices, cfg) {
  if (cfg.passo) return textoDoPasso(cfg.min + indices[0] * cfg.passo, cfg);
  const inteiro = cfg.min + indices[0];
  return cfg.casas ? `${inteiro},${String(indices[1]).padStart(cfg.casas, '0')}` : String(inteiro);
}

// Texto salvo com mais casas do que a roda mostra: arredonda para a roda.
export const textoParaRoleta = (texto, cfg) => {
  const n = lerNumero(texto);
  return n === null ? '' : textoDosIndices(indicesDoValor(n, cfg), cfg);
};
