import {
  ordenarModulos,
  retanguloDaPosicao,
  alturaDaGrade,
  posicaoMaisProxima,
  moverNaLista,
  ALTURA_CARD_MODULO,
  ESPACO_GRADE,
} from '../gradeModulos';

const LINHA = ALTURA_CARD_MODULO + ESPACO_GRADE;

describe('ordem dos módulos', () => {
  const disponiveis = ['financas', 'mercado', 'limpeza', 'malas'];

  it('sem ordem salva, fica a padrão', () => {
    expect(ordenarModulos(disponiveis, undefined)).toEqual(disponiveis);
    expect(ordenarModulos(disponiveis, [])).toEqual(disponiveis);
  });

  it('aplica a ordem salva', () => {
    expect(ordenarModulos(disponiveis, ['malas', 'financas', 'limpeza', 'mercado'])).toEqual([
      'malas', 'financas', 'limpeza', 'mercado',
    ]);
  });

  it('módulo novo (fora da ordem salva) vai para o fim', () => {
    expect(ordenarModulos([...disponiveis, 'saude'], ['malas', 'financas', 'limpeza', 'mercado'])).toEqual([
      'malas', 'financas', 'limpeza', 'mercado', 'saude',
    ]);
    // salvo antes de existir Malas
    expect(ordenarModulos(disponiveis, ['mercado', 'financas', 'limpeza'])).toEqual([
      'mercado', 'financas', 'limpeza', 'malas',
    ]);
  });

  it('módulo que não existe mais (ou não liberado) é ignorado; repetido conta uma vez', () => {
    expect(ordenarModulos(['financas', 'mercado'], ['limpeza', 'mercado', 'mercado', 'financas'])).toEqual([
      'mercado', 'financas',
    ]);
    expect(ordenarModulos(['financas'], 'lixo')).toEqual(['financas']);
  });

  it('move um item de posição sem alterar a lista original', () => {
    const lista = ['a', 'b', 'c', 'd'];
    expect(moverNaLista(lista, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(moverNaLista(lista, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(lista).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('geometria da grade (primeira posição na largura toda, depois 2 colunas)', () => {
  const L = 400;

  it('posição 0 ocupa a largura toda', () => {
    expect(retanguloDaPosicao(0, L)).toEqual({ x: 0, y: 0, largura: 400, altura: ALTURA_CARD_MODULO });
  });

  it('as demais em duas colunas, linha a linha', () => {
    expect(retanguloDaPosicao(1, L)).toMatchObject({ x: 0, y: LINHA, largura: 192 });
    expect(retanguloDaPosicao(2, L)).toMatchObject({ x: 208, y: LINHA, largura: 192 });
    expect(retanguloDaPosicao(3, L)).toMatchObject({ x: 0, y: 2 * LINHA });
    expect(retanguloDaPosicao(4, L)).toMatchObject({ x: 208, y: 2 * LINHA });
  });

  it('altura total da grade', () => {
    expect(alturaDaGrade(0, L)).toBe(0);
    expect(alturaDaGrade(1, L)).toBe(ALTURA_CARD_MODULO);
    expect(alturaDaGrade(3, L)).toBe(LINHA + ALTURA_CARD_MODULO);
    expect(alturaDaGrade(4, L)).toBe(2 * LINHA + ALTURA_CARD_MODULO);
  });

  it('o dedo cai na posição mais próxima', () => {
    expect(posicaoMaisProxima(390, 10, 4, L)).toBe(0); // em cima, mesmo na direita
    expect(posicaoMaisProxima(50, LINHA + 60, 4, L)).toBe(1);
    expect(posicaoMaisProxima(350, LINHA + 60, 4, L)).toBe(2);
    expect(posicaoMaisProxima(100, 2 * LINHA + 60, 4, L)).toBe(3);
    // arrastado para baixo do fim: fica na última posição dos ativos
    expect(posicaoMaisProxima(350, 10 * LINHA, 4, L)).toBe(3);
  });
});
