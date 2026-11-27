// Referências clínicas do módulo Gestação (1.20.0). Fontes e decisões do
// usuário em PROPOSTA_GESTACAO.md (seção 4). Contas em utils/gestacao.js.

// ---------- Peso fetal estimado (Hadlock 1991) ----------
// Hadlock FP, Harrist RB, Martinez-Poyer J. Radiology 1991;181(1):129-133:
// ln(peso em g) = 0,578 + 0,332·IG − 0,00354·IG² (IG em semanas), DP 12,7%.
// A curva mais usada nos laudos brasileiros (decisão do usuário: padrão).
export const HADLOCK = { a: 0.578, b: 0.332, c: -0.00354, dp: 0.127, semanaMin: 10, semanaMax: 42 };

// ---------- Ganho de peso (Caderneta da Gestante 2026; Kac et al. 2021) ----------
// Por IMC de antes da gravidez: faixa de ganho (kg) até 13, 27 e 40 semanas.
// Entre os pontos, o app liga em linha reta — faixa APROXIMADA (a tabela
// semana a semana não é pública; o app avisa). Só para adulta com um bebê.
export const CATEGORIAS_IMC = [
  { id: 'baixo', rotulo: 'baixo peso', ate: 18.5, faixas: { 13: [0.2, 1.2], 27: [5.6, 7.2], 40: [9.7, 12.2] } },
  { id: 'adequado', rotulo: 'adequado', ate: 25, faixas: { 13: [-1.8, 0.7], 27: [3.1, 6.3], 40: [8, 12] } },
  { id: 'sobrepeso', rotulo: 'sobrepeso', ate: 30, faixas: { 13: [-1.6, -0.05], 27: [2.3, 3.7], 40: [7, 9] } },
  { id: 'obesidade', rotulo: 'obesidade', ate: Infinity, faixas: { 13: [-1.6, -0.05], 27: [1.1, 2.7], 40: [5, 7.2] } },
];
export const IDADE_MINIMA_FAIXA_PESO = 19; // anos: adolescente não tem faixa (não testada)

// ---------- Pressão na gestação (Caderneta 2026; FEBRASGO 2019) ----------
export const PRESSAO_GESTACAO = { alta: [140, 90], urgente: [160, 110] };

// ---------- Data provável do parto pelo ultrassom (ACOG CO 700) ----------
// Diferença (dias) a partir da qual o ultrassom passa a valer, pela idade
// gestacional no dia do exame (em dias). O app sugere; a pessoa decide.
export const LIMITES_ULTRASSOM = [
  { ateDias: 62, diferenca: 5 }, // até 8s6d
  { ateDias: 111, diferenca: 7 }, // 9s a 15s6d
  { ateDias: 153, diferenca: 10 }, // 16s a 21s6d
  { ateDias: 195, diferenca: 14 }, // 22s a 27s6d
  { ateDias: Infinity, diferenca: 21 }, // 28s ou mais
];

// ---------- Consultas (Caderneta 2026) ----------
export const CONSULTAS_RECOMENDADAS = 7;

// ---------- Exames por trimestre ----------
// `rotina`: Ministério da Saúde (Caderneta 2026, seção 4.2.1) — o app mostra o
// que falta. `podePedir`: comuns, fora da rotina do SUS — só sugestão, nunca
// pendência (decisão do usuário). `rh`: só para quem tem sangue Rh negativo
// (ou não sabe).
export const EXAMES_POR_TRIMESTRE = {
  1: {
    rotina: [
      'hemograma',
      'tipagem',
      { exame: 'coombs', rh: true },
      'eletroforeseHemoglobina',
      'glicemiaJejum',
      'sifilis',
      'hiv',
      'hepatiteB',
      'hepatiteC',
      'toxoplasmose',
      'htlv',
      'urina1',
      'urocultura',
      'usObstetrico',
    ],
    podePedir: ['usTranslucencia', 'tsh', 'papanicolau'],
  },
  2: {
    rotina: ['curvaGlicemica'],
    podePedir: ['usMorfologico'],
  },
  3: {
    rotina: ['hemograma', 'glicemiaJejum', { exame: 'coombs', rh: true }, 'sifilis', 'hiv', 'toxoplasmose', 'urina1', 'urocultura'],
    podePedir: ['estreptococoB', 'usObstetrico'],
  },
};

// Semanas de cada trimestre (inclusive): 1º até 13s6d, 2º 14s a 27s6d, 3º 28s em diante.
export const TRIMESTRES = [
  { numero: 1, de: 0, ate: 13 },
  { numero: 2, de: 14, ate: 27 },
  { numero: 3, de: 28, ate: 45 },
];
