import { CURVAS_OMS } from '../data/curvasOMS';

// Medidas e crescimento (1.19.4, 2026-11-27). Decisões do usuário: linhas em
// escore-z (−3, −2, 0, +2, +3), como na Caderneta da Criança; frase neutra
// sobre o último ponto ("dentro/fora da faixa esperada"), sem diagnóstico;
// medidas vêm das consultas E de registros avulsos (ficha.medicoes, com data
// livre — para copiar o histórico da caderneta ou medir em casa); adultos
// veem o gráfico ao longo do tempo, sem curva (a OMS não tem para adulto).
// Curvas: data/curvasOMS.js.

const DIAS_POR_MES = 30.4375;

// ---------- Indicadores ----------
// `curva`: até que idade (meses) a OMS tem curva. `faixaEsperada`: escore-z
// considerado adequado pelo Ministério da Saúde (SISVAN/Caderneta) —
// estatura alta não é problema; no IMC, acima de +1 já é sobrepeso.
// `grupo`: o que se marca no "Adicionar medida".
export const INDICADORES = [
  { id: 'peso', rotulo: 'Peso', unidade: 'kg', curva: 120, faixaEsperada: [-2, 2], grupo: 'corpo' },
  { id: 'altura', rotulo: 'Altura', unidade: 'cm', curva: 228, faixaEsperada: [-2, Infinity], grupo: 'corpo' },
  { id: 'imc', rotulo: 'IMC', unidade: '', curva: 228, faixaEsperada: [-2, 1], grupo: 'corpo' },
  { id: 'cabeca', rotulo: 'Cabeça', unidade: 'cm', curva: 60, faixaEsperada: [-2, 2], grupo: 'corpo' },
  { id: 'cintura', rotulo: 'Cintura', unidade: 'cm', grupo: 'cintura' },
  { id: 'gordura', rotulo: 'Gordura', unidade: '%', grupo: 'cintura' },
  { id: 'pressao', rotulo: 'Pressão', unidade: '', grupo: 'pressao' },
  { id: 'frequencia', rotulo: 'Batimentos', unidade: 'bpm', grupo: 'batimentos' },
  { id: 'saturacao', rotulo: 'Saturação', unidade: '%', grupo: 'batimentos' },
  { id: 'glicemia', rotulo: 'Glicemia', unidade: 'mg/dL', grupo: 'glicemia' },
  { id: 'grau', rotulo: 'Grau', unidade: '', grupo: 'grau' },
];
export const indicadorPorId = (id) => INDICADORES.find((i) => i.id === id) || null;

// ---------- Idade ----------
const diaJuliano = (iso) => {
  const [a, m, d] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, d) / 86400000;
};

// Idade em meses com fração (para o eixo do gráfico), na data `data`.
export function mesesEntre(nascimento, data) {
  if (!nascimento || !data) return null;
  return (diaJuliano(data) - diaJuliano(nascimento)) / DIAS_POR_MES;
}

// ---------- LMS (método da OMS) ----------
// Parâmetros na idade (meses, com fração): média entre os meses vizinhos.
export function lmsNaIdade(indicador, sexo, meses) {
  const tabela = CURVAS_OMS[indicador]?.[sexo];
  if (!tabela || meses === null || meses < 0 || meses > tabela.length - 1) return null;
  const m0 = Math.floor(meses);
  const f = meses - m0;
  const a = tabela[m0];
  const b = tabela[Math.min(m0 + 1, tabela.length - 1)];
  return a.map((v, i) => v + (b[i] - v) * f);
}

// Valor da linha de escore-z `z`.
export function valorNoZ([L, M, S], z) {
  if (Math.abs(L) < 1e-7) return M * Math.exp(S * z);
  return M * Math.pow(1 + L * S * z, 1 / L);
}

// Escore-z de um valor. Peso e IMC (curvas assimétricas): acima de +3 ou
// abaixo de −3 a OMS usa a distância entre as linhas 2 e 3 (ajuste oficial).
export function zDoValor(lms, valor, indicador) {
  const [L, M, S] = lms;
  let z = Math.abs(L) < 1e-7 ? Math.log(valor / M) / S : (Math.pow(valor / M, L) - 1) / (L * S);
  if ((indicador === 'peso' || indicador === 'imc') && Math.abs(z) > 3) {
    const lado = z > 0 ? 1 : -1;
    const sd3 = valorNoZ(lms, 3 * lado);
    const sd23 = Math.abs(sd3 - valorNoZ(lms, 2 * lado));
    z = lado * 3 + (valor - sd3) / sd23;
  }
  return Math.round(z * 100) / 100;
}

// ---------- Faixas de idade do gráfico (como as páginas da Caderneta) ----------
export const FAIXAS = [
  { id: '0-2', rotulo: '0 a 2 anos', de: 0, ate: 24 },
  { id: '2-5', rotulo: '2 a 5 anos', de: 24, ate: 60 },
  { id: '5-10', rotulo: '5 a 10 anos', de: 60, ate: 120 },
  { id: '10-19', rotulo: '10 a 19 anos', de: 120, ate: 228 },
];

export const faixasDoIndicador = (indicador) => {
  const fim = indicadorPorId(indicador)?.curva || 0;
  return FAIXAS.filter((f) => f.de < fim);
};

// A faixa onde cai a idade (a última, se passou de todas).
export function faixaDaIdade(indicador, meses) {
  const faixas = faixasDoIndicador(indicador);
  if (!faixas.length) return null;
  return faixas.find((f) => meses !== null && meses < f.ate) || faixas[faixas.length - 1];
}

export const linhasZ = (indicador) => (indicador === 'imc' ? [-3, -2, 0, 1, 2, 3] : [-3, -2, 0, 2, 3]);

// Linhas da curva dentro da faixa: { z: [[meses, valor], ...] }.
export function curvaNaFaixa(indicador, sexo, faixa, passo = 0.5) {
  const linhas = {};
  linhasZ(indicador).forEach((z) => {
    const pts = [];
    for (let m = faixa.de; m <= faixa.ate + 1e-9; m += passo) {
      const lms = lmsNaIdade(indicador, sexo, m);
      if (lms) pts.push([m, valorNoZ(lms, z)]);
    }
    linhas[z] = pts;
  });
  return linhas;
}

// Tem curva para essa pessoa nesse indicador? (idade dentro da curva e sexo)
export const temCurva = (indicador, sexo, meses) =>
  !!indicadorPorId(indicador)?.curva && (sexo === 'masculino' || sexo === 'feminino') && meses !== null && meses <= indicadorPorId(indicador).curva;

// Frase neutra sobre um ponto (decisão do usuário: sem diagnóstico).
export function situacaoDoPonto(indicador, z) {
  const [min, max] = indicadorPorId(indicador)?.faixaEsperada || [-2, 2];
  return z >= min && z <= max ? 'dentro' : 'fora';
}

// ---------- Registros (consultas + avulsos) ----------
// Tudo que tem alguma medida, do mais recente para o mais antigo:
// { id, data, hora, origem: 'consulta' | 'avulsa', titulo, medidas, sinais, grau }.
export function registrosDoMembro(itens, ficha, membroId) {
  const temAlgo = (r) => r.medidas || r.sinais || r.grau;
  const consultas = (itens || [])
    .filter((i) => i.membroId === membroId && !i.aAgendar && i.data && temAlgo(i))
    .map((i) => ({
      id: i.id,
      data: i.data,
      hora: i.hora || null,
      origem: 'consulta',
      titulo: i.titulo,
      medidas: i.medidas || null,
      sinais: i.sinais || null,
      grau: i.grau || null,
    }));
  const avulsas = (ficha?.medicoes || []).filter((m) => m.data && temAlgo(m)).map((m) => ({ ...m, origem: 'avulsa' }));
  return [...consultas, ...avulsas].sort(
    (a, b) => b.data.localeCompare(a.data) || (b.hora || '').localeCompare(a.hora || '')
  );
}

const arred = (n, casas = 1) => Math.round(n * 10 ** casas) / 10 ** casas;

// Valor(es) de um indicador num registro: { valor, valor2? } ou null.
// Pressão: máxima e mínima; grau: esférico do olho direito e do esquerdo.
export function valorDoRegistro(registro, indicador) {
  const m = registro.medidas || {};
  const s = registro.sinais || {};
  const tem = (v) => v !== null && v !== undefined;
  switch (indicador) {
    case 'peso':
    case 'altura':
      return tem(m[indicador]) ? { valor: m[indicador] } : null;
    case 'cabeca':
      return tem(m.perimetroCefalico) ? { valor: m.perimetroCefalico } : null;
    case 'cintura':
    case 'gordura':
      return tem(m[indicador]) ? { valor: m[indicador] } : null;
    case 'imc':
      return m.peso && m.altura ? { valor: arred(m.peso / (m.altura / 100) ** 2) } : null;
    case 'pressao':
      return s.pressaoSistolica || s.pressaoDiastolica
        ? { valor: s.pressaoSistolica || null, valor2: s.pressaoDiastolica || null }
        : null;
    case 'frequencia':
    case 'saturacao':
    case 'glicemia':
      return tem(s[indicador]) ? { valor: s[indicador] } : null;
    case 'grau': {
      const od = registro.grau?.od?.esferico;
      const oe = registro.grau?.oe?.esferico;
      return tem(od) || tem(oe) ? { valor: tem(od) ? od : null, valor2: tem(oe) ? oe : null } : null;
    }
    default:
      return null;
  }
}

// Pontos de um indicador, do mais antigo para o mais recente (para o gráfico).
export const serieDoIndicador = (registros, indicador) =>
  registros
    .map((r) => ({ registro: r, ...valorDoRegistro(r, indicador) }))
    .filter((p) => p.valor !== undefined)
    .sort((a, b) => a.registro.data.localeCompare(b.registro.data) || (a.registro.hora || '').localeCompare(b.registro.hora || ''));

// Indicadores com pelo menos um valor, na ordem da lista.
export const indicadoresComDados = (registros) =>
  INDICADORES.filter((i) => registros.some((r) => valorDoRegistro(r, i.id))).map((i) => i.id);

// "12,4 kg", "12 por 8", "OD -2,50 · OE -2,25", "IMC 16,2"
export function textoDoValor(indicador, v) {
  if (!v) return '';
  const num = (n) => String(n).replace('.', ',');
  const grau = (n) => (n > 0 ? '+' : '') + n.toFixed(2).replace('.', ',');
  if (indicador === 'pressao') {
    const fala = (n) => (n ? num(n / 10) : '?');
    return `${fala(v.valor)} por ${fala(v.valor2)}`;
  }
  if (indicador === 'grau') {
    return [v.valor !== null && `OD ${grau(v.valor)}`, v.valor2 !== null && `OE ${grau(v.valor2)}`].filter(Boolean).join(' · ');
  }
  const ind = indicadorPorId(indicador);
  return ind?.unidade ? `${num(v.valor)} ${ind.unidade}` : num(v.valor);
}

// "1 ano e 3 meses", "8 meses", "15 dias" — idade na data do registro.
// Meses de calendário completos (10/02 → 12/05 = 3), como se fala a idade.
export function textoIdadeNaData(nascimento, data) {
  if (!nascimento || !data || data < nascimento) return '';
  const [a, m, d] = nascimento.split('-').map(Number);
  const [a2, m2, d2] = data.split('-').map(Number);
  const total = (a2 - a) * 12 + (m2 - m) - (d2 < d ? 1 : 0);
  if (total < 1) {
    const dias = Math.round(diaJuliano(data) - diaJuliano(nascimento));
    return dias === 1 ? '1 dia' : `${dias} dias`;
  }
  const anos = Math.floor(total / 12);
  const resto = total % 12;
  const txtMeses = resto === 1 ? '1 mês' : `${resto} meses`;
  if (anos === 0) return txtMeses;
  const txtAnos = anos === 1 ? '1 ano' : `${anos} anos`;
  return resto ? `${txtAnos} e ${txtMeses}` : txtAnos;
}

// ---------- Registros avulsos (ficha.medicoes) ----------
// Lista nova com o registro incluído ou trocado (mesmo id).
export const comMedicao = (lista, medicao) => {
  const outras = (lista || []).filter((m) => m.id !== medicao.id);
  return [...outras, medicao].sort((a, b) => b.data.localeCompare(a.data));
};
export const semMedicao = (lista, id) => (lista || []).filter((m) => m.id !== id);
