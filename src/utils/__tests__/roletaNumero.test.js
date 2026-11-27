import { lerNumero, rodasDaRoleta, indicesDoValor, textoDosIndices, textoParaRoleta } from '../roletaNumero';

const PESO = { min: 0, max: 250, casas: 1 };
const PESO_BEBE = { min: 0, max: 30, casas: 2 };
const GRAU = { min: -20, max: 20, passo: 0.25, casas: 2, comSinal: true };
const EIXO = { min: 0, max: 180, passo: 1, casas: 0 };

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
