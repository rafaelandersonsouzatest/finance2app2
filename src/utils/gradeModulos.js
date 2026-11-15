// Grade de módulos da tela inicial (2026-11-15): ordem escolhida pela pessoa e
// a geometria da grade (onde fica cada posição), usada pelo arrastar de
// components/GradeModulos.js. A primeira posição ocupa a largura toda (o
// módulo em destaque); as demais, duas colunas.
//
// As funções marcadas com 'worklet' também rodam na thread de animação (o
// arrastar acompanha o dedo sem passar pelo JavaScript); são funções puras,
// testadas em utils/__tests__/gradeModulos.test.js.

export const ALTURA_CARD_MODULO = 136;
export const ESPACO_GRADE = 12;
// Largura de cada coluna (o resto é o espaço entre as duas).
const FRACAO_COLUNA = 0.48;

// Ordem salva no perfil (`ordemModulos`) aplicada aos módulos disponíveis:
// os que estão na ordem salva primeiro, nessa ordem; os que não estão (módulo
// lançado depois) no fim, na ordem padrão; os que não existem mais, ignorados.
export const ordenarModulos = (chaves = [], ordemSalva = []) => {
  const salvas = Array.isArray(ordemSalva) ? ordemSalva : [];
  const naOrdem = salvas.filter((c, i) => chaves.includes(c) && salvas.indexOf(c) === i);
  return [...naOrdem, ...chaves.filter((c) => !naOrdem.includes(c))];
};

// Retângulo da posição `i` numa grade de largura `largura`.
export function retanguloDaPosicao(i, largura) {
  'worklet';
  if (i <= 0) return { x: 0, y: 0, largura, altura: ALTURA_CARD_MODULO };
  const j = i - 1;
  const coluna = j % 2;
  const linha = Math.floor(j / 2) + 1;
  return {
    x: coluna === 0 ? 0 : largura * (1 - FRACAO_COLUNA),
    y: linha * (ALTURA_CARD_MODULO + ESPACO_GRADE),
    largura: largura * FRACAO_COLUNA,
    altura: ALTURA_CARD_MODULO,
  };
}

// Altura total da grade com `total` posições.
export const alturaDaGrade = (total, largura) =>
  total > 0 ? retanguloDaPosicao(total - 1, largura).y + ALTURA_CARD_MODULO : 0;

// Posição (entre 0 e total-1) cujo centro está mais perto do ponto (x, y).
export function posicaoMaisProxima(x, y, total, largura) {
  'worklet';
  let melhor = 0;
  let menorDistancia = Infinity;
  for (let i = 0; i < total; i++) {
    const r = retanguloDaPosicao(i, largura);
    const dx = r.x + r.largura / 2 - x;
    const dy = r.y + r.altura / 2 - y;
    const distancia = dx * dx + dy * dy;
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      melhor = i;
    }
  }
  return melhor;
}

// Cópia da lista com o item da posição `de` levado para a posição `para`.
export function moverNaLista(lista, de, para) {
  'worklet';
  const copia = lista.slice();
  const [movido] = copia.splice(de, 1);
  copia.splice(Math.max(0, Math.min(para, copia.length)), 0, movido);
  return copia;
}
