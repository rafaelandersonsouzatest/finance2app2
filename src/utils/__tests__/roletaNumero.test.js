import { lerNumero, rodasDaRoleta, indicesDoValor, indicesDasPartes, textoDosIndices, textoParaRoleta } from '../roletaNumero';

const PESO = { min: 0, max: 250, casas: 1 };
const PESO_BEBE = { min: 0, max: 30, casas: 2 };
const GRAU = { min: -20, max: 20, passo: 0.25, casas: 2, comSinal: true };
const EIXO = { min: 0, max: 180, passo: 1, casas: 0 };

describe('roleta por casa e por partes (1.20.10)', () => {
  const BEBE3 = { min: 0, max: 30, casas: 3, digitos: true };
  const SEMANAS = { partes: [[20, 45], [0, 6]], separador: '+' };

  it('peso de bebê: uma roda por casa, 3,420', () => {
    const rodas = rodasDaRoleta(BEBE3);
    expect(rodas).toHaveLength(4);
    expect(rodas[1]).toHaveLength(10);
    expect(indicesDoValor(3.42, BEBE3)).toEqual([3, 4, 2, 0]);
    expect(textoDosIndices([3, 4, 2, 0], BEBE3)).toBe('3,420');
    expect(textoDosIndices(indicesDoValor(3.005, BEBE3), BEBE3)).toBe('3,005');
    expect(lerNumero('3,420')).toBe(3.42);
  });

  it('semanas + dias: "39+3"', () => {
    expect(rodasDaRoleta(SEMANAS)[1]).toEqual(['0', '1', '2', '3', '4', '5', '6']);
    expect(indicesDasPartes('39+3', SEMANAS)).toEqual([19, 3]);
    expect(textoDosIndices([19, 3], SEMANAS)).toBe('39+3');
    expect(indicesDasPartes('', SEMANAS, '39+0')).toEqual([19, 0]);
    expect(indicesDasPartes('50+9', SEMANAS)).toEqual([25, 6]);
  });
});

describe('roleta de números', () => {
  it('lê o que estava no campo (vírgula, sinal de menos do iPhone, +)', () => {
    expect(lerNumero('12,4')).toBe(12.4);
    expect(lerNumero('−2,50')).toBe(-2.5);
    expect(lerNumero('+1,25')).toBe(1.25);
    expect(lerNumero('')).toBeNull();
    expect(lerNumero('abc')).toBeNull();
  });

  it('peso: inteiro + decimal — o que está no centro é o que é salvo', () => {
    const [inteiros, decimais] = rodasDaRoleta(PESO);
    expect(inteiros).toHaveLength(251);
    expect(decimais).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
    expect(indicesDoValor(12.4, PESO)).toEqual([12, 4]);
    expect(textoDosIndices([12, 4], PESO)).toBe('12,4');
    expect(textoDosIndices(indicesDoValor(70, PESO), PESO)).toBe('70,0');
  });

  it('bebê: 2 casas; arredonda sem virar 3,100 (9,99 → 10,00)', () => {
    expect(textoDosIndices(indicesDoValor(3.25, PESO_BEBE), PESO_BEBE)).toBe('3,25');
    expect(textoDosIndices(indicesDoValor(9.999, PESO_BEBE), PESO_BEBE)).toBe('10,00');
    expect(textoDosIndices(indicesDoValor(3.346, PESO_BEBE), PESO_BEBE)).toBe('3,35');
  });

  it('fora da faixa fica no limite', () => {
    expect(textoDosIndices(indicesDoValor(-5, PESO), PESO)).toBe('0,0');
    expect(textoDosIndices(indicesDoValor(999, PESO), PESO)).toBe('250,9');
  });

  it('grau: uma roda de 0,25 em 0,25, com sinal; eixo de 1 em 1', () => {
    const [itens] = rodasDaRoleta(GRAU);
    expect(itens).toHaveLength(161);
    expect(itens[0]).toBe('-20,00');
    expect(itens[80]).toBe('0,00');
    expect(itens[81]).toBe('+0,25');
    expect(textoDosIndices(indicesDoValor(-2.5, GRAU), GRAU)).toBe('-2,50');
    expect(textoDosIndices(indicesDoValor(-2.6, GRAU), GRAU)).toBe('-2,50');
    expect(textoDosIndices(indicesDoValor(180, EIXO), EIXO)).toBe('180');
    expect(textoParaRoleta('+1,3', GRAU)).toBe('+1,25');
    expect(textoParaRoleta('', GRAU)).toBe('');
  });
});
