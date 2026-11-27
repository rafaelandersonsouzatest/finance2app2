// Referências clínicas do módulo Gestação (1.20.0). Fontes e decisões do
// usuário em PROPOSTA_GESTACAO.md (seção 4). Contas em utils/gestacao.js.

// ---------- Peso fetal estimado (Hadlock 1991) ----------
// Hadlock FP, Harrist RB, Martinez-Poyer J. Radiology 1991;181(1):129-133:
// ln(peso em g) = 0,578 + 0,332·IG − 0,00354·IG² (IG em semanas), DP 12,7%.
// A curva mais usada nos laudos brasileiros (decisão do usuário: padrão).
export const HADLOCK = { a: 0.578, b: 0.332, c: -0.00354, dp: 0.127, semanaMin: 10, semanaMax: 42 };

// ---------- Peso fetal estimado (OMS 2017) ----------
// Kiserud T et al. The World Health Organization Fetal Growth Charts. PLoS Med
// 2017;14(1):e1002220, Tabela 11 ("Estimated Fetal Weight (g) by Percentile",
// os dois sexos juntos), transcrita da tabela publicada
// (doi:10.1371/journal.pmed.1002220.t011). Opção do gráfico (decisão do usuário).
export const OMS_PERCENTIS = [2.5, 5, 10, 25, 50, 75, 90, 95, 97.5];
export const OMS_PFE = {
  14: [70, 73, 78, 83, 90, 98, 104, 109, 113],
  15: [89, 93, 99, 106, 114, 124, 132, 138, 144],
  16: [113, 117, 124, 133, 144, 155, 166, 174, 181],
  17: [141, 146, 155, 166, 179, 193, 207, 217, 225],
  18: [174, 181, 192, 206, 222, 239, 255, 268, 278],
  19: [214, 223, 235, 252, 272, 292, 313, 328, 340],
  20: [260, 271, 286, 307, 330, 355, 380, 399, 413],
  21: [314, 327, 345, 370, 398, 428, 458, 481, 497],
  22: [375, 392, 412, 443, 476, 512, 548, 575, 595],
  23: [445, 465, 489, 525, 565, 608, 650, 682, 705],
  24: [523, 548, 576, 618, 665, 715, 765, 803, 830],
  25: [611, 641, 673, 723, 778, 836, 894, 938, 970],
  26: [707, 743, 780, 838, 902, 971, 1038, 1087, 1125],
  27: [813, 855, 898, 964, 1039, 1118, 1196, 1251, 1295],
  28: [929, 977, 1026, 1102, 1189, 1279, 1368, 1429, 1481],
  29: [1053, 1108, 1165, 1251, 1350, 1453, 1554, 1622, 1682],
  30: [1185, 1247, 1313, 1410, 1523, 1640, 1753, 1828, 1897],
  31: [1326, 1394, 1470, 1579, 1707, 1838, 1964, 2046, 2126],
  32: [1473, 1548, 1635, 1757, 1901, 2047, 2187, 2276, 2367],
  33: [1626, 1708, 1807, 1942, 2103, 2266, 2419, 2516, 2619],
  34: [1785, 1872, 1985, 2134, 2312, 2492, 2659, 2764, 2880],
  35: [1948, 2038, 2167, 2330, 2527, 2723, 2904, 3018, 3148],
  36: [2113, 2205, 2352, 2531, 2745, 2959, 3153, 3277, 3422],
  37: [2280, 2372, 2537, 2733, 2966, 3195, 3403, 3538, 3697],
  38: [2446, 2536, 2723, 2935, 3186, 3432, 3652, 3799, 3973],
  39: [2612, 2696, 2905, 3135, 3403, 3664, 3897, 4058, 4247],
  40: [2775, 2849, 3084, 3333, 3617, 3892, 4135, 4312, 4515],
};

// Curvas do gráfico de ultrassons: Hadlock (padrão) ou OMS.
export const CURVAS_PFE = {
  hadlock: { id: 'hadlock', rotulo: 'Hadlock', semanaMin: 10, semanaMax: 42 },
  oms: { id: 'oms', rotulo: 'OMS', semanaMin: 14, semanaMax: 40 },
};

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
