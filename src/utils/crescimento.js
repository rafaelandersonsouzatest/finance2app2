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

// Qual curva (menina/menino) usar para o membro (1.20.3). O sexo do cadastro
// vale primeiro. Quem marcou "Prefiro não informar" escolhe a curva nos
// gráficos e ela fica só na ficha (`ficha.sexoCurva`), sem mexer no cadastro
// (decisão do usuário). `soNosGraficos`: a tela mostra "Curva de ... · Trocar".
const ehSexoDaCurva = (s) => s === 'masculino' || s === 'feminino';
export function sexoDaCurva(membro, ficha) {
  if (ehSexoDaCurva(membro?.sexo)) return { sexo: membro.sexo, soNosGraficos: false };
  if (membro?.sexo === 'naoInformar' && ehSexoDaCurva(ficha?.sexoCurva)) return { sexo: ficha.sexoCurva, soNosGraficos: true };
  return { sexo: null, soNosGraficos: false };
}
// Onde guardar a escolha feita nos gráficos.
export const ondeSalvarSexoDaCurva = (membro) => (membro?.sexo === 'naoInformar' ? 'ficha' : 'membro');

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

// ---------- Pressão: referência de adulto (1.19.6) ----------
// Diretrizes Brasileiras de Hipertensão Arterial 2020 (SBC): normal até
// 120/80; pré-hipertensão 121–139 / 81–89; hipertensão 140/90 ou mais.
// Vale a pior das duas (máxima ou mínima). Só a partir de 18 anos — criança
// e adolescente têm tabela própria (idade, sexo e altura), fica com o
// pediatra. Pressão baixa não gera frase (é normal para muita gente), mas
// aparece no gráfico como qualquer medida. Frase neutra, sem diagnóstico.
export const REFERENCIA_PRESSAO = { normal: [120, 80], hipertensao: [140, 90] };
export const IDADE_ADULTO_PRESSAO = 216; // meses (18 anos)

export function situacaoDaPressao(sistolica, diastolica) {
  const s = Number(sistolica) || null;
  const d = Number(diastolica) || null;
  if (!s && !d) return null;
  const [sN, dN] = REFERENCIA_PRESSAO.normal;
  const [sH, dH] = REFERENCIA_PRESSAO.hipertensao;
  if ((s && s >= sH) || (d && d >= dH)) return 'acima';
  if ((s && s > sN) || (d && d > dN)) return 'umPoucoAcima';
  return 'dentro';
}

// Sem data de nascimento conta como adulto (a maioria de quem mede pressão).
export const usaReferenciaDePressao = (idadeMeses) => idadeMeses === null || idadeMeses >= IDADE_ADULTO_PRESSAO;

// Posição no eixo do tempo (dias) com a hora: manhã e noite do mesmo dia não
// ficam uma em cima da outra. Sem hora: meio-dia.
export function diaComHora(data, hora) {
  const dia = diaJuliano(data);
  const m = /^(\d{2}):(\d{2})$/.exec(hora || '');
  return dia + (m ? (Number(m[1]) * 60 + Number(m[2])) / 1440 : 0.5);
}

// ---------- Registros avulsos (ficha.medicoes) ----------
// Lista nova com o registro incluído ou trocado (mesmo id).
export const comMedicao = (lista, medicao) => {
  const outras = (lista || []).filter((m) => m.id !== medicao.id);
  return [...outras, medicao].sort((a, b) => b.data.localeCompare(a.data));
};
export const semMedicao = (lista, id) => (lista || []).filter((m) => m.id !== id);

// ---------- Roleta das medidas e "Confere?" (1.19.4) ----------
// Pedido do usuário: digitar peso dava erro de vírgula (124 em vez de 12,4).
// Peso, altura, cabeça e cintura viraram roleta; ela abre perto do valor
// certo: a medida da pessoa mais perto da data, ou a mediana da OMS para a
// idade, ou um valor comum de adulto. `historico`: { registros, sexo,
// nascimento } (registrosDoMembro + dados do membro).
const CAMPO_DO_INDICADOR = { peso: 'peso', altura: 'altura', perimetroCefalico: 'cabeca', cintura: 'cintura' };
const PADRAO_ADULTO = { peso: 70, altura: 170, perimetroCefalico: 56, cintura: 85 };
const sexoDaRoleta = (sexo) => (sexo === 'masculino' || sexo === 'feminino' ? sexo : 'feminino');
const diasEntre = (a, b) => Math.abs(diaJuliano(a) - diaJuliano(b));

// Registro com valor do campo mais perto da data (fora o de id `ignorar`).
function maisPerto(registros, campo, data, ignorar) {
  let melhor = null;
  (registros || []).forEach((r) => {
    const v = r.medidas?.[campo];
    if (r.id === ignorar || v === null || v === undefined || !r.data) return;
    if (!melhor || diasEntre(r.data, data) < diasEntre(melhor.data, data)) melhor = { data: r.data, valor: v };
  });
  return melhor;
}

// Mediana da OMS para a idade (peso depois dos 10 anos: IMC mediano × altura mediana²).
function medianaDaIdade(campo, sexo, meses) {
  if (meses === null || meses < 0) return null;
  const s = sexoDaRoleta(sexo);
  const lms = lmsNaIdade(CAMPO_DO_INDICADOR[campo], s, meses);
  if (lms) return valorNoZ(lms, 0);
  if (campo === 'peso') {
    const imc = lmsNaIdade('imc', s, meses);
    const alt = lmsNaIdade('altura', s, meses);
    if (imc && alt) return valorNoZ(imc, 0) * (valorNoZ(alt, 0) / 100) ** 2;
  }
  return null;
}

// Valores em que cada roleta abre quando o campo está vazio.
export function valoresIniciais(historico, data, ignorar = null) {
  const { registros = [], sexo = null, nascimento = null } = historico || {};
  const meses = mesesEntre(nascimento, data);
  const crianca = meses !== null && meses < 228;
  const r = {};
  Object.keys(PADRAO_ADULTO).forEach((campo) => {
    const perto = maisPerto(registros, campo, data, ignorar);
    const mediana = crianca ? medianaDaIdade(campo, sexo, meses) : null;
    r[campo] = arred(perto ? perto.valor : mediana ?? PADRAO_ADULTO[campo], campo === 'peso' ? 2 : 1);
  });
  return r;
}

// Avisos antes de salvar ("Confere?"): valor muito longe do esperado para a
// idade (criança, |escore-z| > 4), muito diferente da medida mais próxima
// (adulto; criança com mais de 2 anos), altura de criança que diminuiu, ou
// sinal fora do possível. `nova`: { data, medidas, sinais } já limpa.
// Só pergunta — a pessoa pode salvar assim mesmo.
export function avisosDaMedicao(nova, historico, ignorar = null) {
  if (!nova?.data) return [];
  const { registros = [], sexo = null, nascimento = null } = historico || {};
  const meses = mesesEntre(nascimento, nova.data);
  const crianca = meses !== null && meses < 228;
  const avisos = [];
  const m = nova.medidas || {};
  const texto = (campo, v) => textoDoValor(CAMPO_DO_INDICADOR[campo], { valor: v });
  const dataCurta = (iso) => iso.split('-').reverse().join('/');

  ['peso', 'altura', 'perimetroCefalico', 'cintura'].forEach((campo) => {
    const v = m[campo];
    if (!v) return;
    const lms = crianca && (sexo === 'masculino' || sexo === 'feminino') ? lmsNaIdade(CAMPO_DO_INDICADOR[campo], sexo, meses) : null;
    if (lms && Math.abs(zDoValor(lms, v, CAMPO_DO_INDICADOR[campo])) > 4) {
      avisos.push(`${texto(campo, v)} está muito longe do comum para a idade.`);
      return;
    }
    const perto = maisPerto(registros, campo, nova.data, ignorar);
    if (!perto) return;
    const antes = `A medida mais próxima (${dataCurta(perto.data)}) é ${texto(campo, perto.valor)}.`;
    if (crianca && campo === 'altura') {
      if (perto.data < nova.data && v < perto.valor - 2) avisos.push(`A altura diminuiu. ${antes}`);
      return;
    }
    if (crianca && meses < 24) return; // bebê cresce rápido: vale só o escore-z
    const limite = campo === 'altura' ? 0.03 : 0.2;
    if (diasEntre(perto.data, nova.data) <= 365 && Math.abs(v - perto.valor) / perto.valor > limite) {
      avisos.push(`${texto(campo, v)} é bem diferente. ${antes}`);
    }
  });

  const s = nova.sinais || {};
  const fora = (v, min, max) => v !== null && v !== undefined && (v < min || v > max);
  if (s.pressaoSistolica && s.pressaoDiastolica && s.pressaoSistolica <= s.pressaoDiastolica) {
    avisos.push('A pressão máxima está menor que a mínima.');
  } else if (fora(s.pressaoSistolica, 60, 260) || fora(s.pressaoDiastolica, 30, 160)) {
    avisos.push(`Pressão ${textoDoValor('pressao', { valor: s.pressaoSistolica, valor2: s.pressaoDiastolica })} é fora do comum.`);
  }
  if (fora(s.frequencia, 30, 230)) avisos.push(`Batimentos ${s.frequencia} bpm é fora do comum.`);
  if (fora(s.saturacao, 70, 100)) avisos.push(`Saturação ${s.saturacao}% é fora do comum.`);
  if (fora(s.glicemia, 20, 600)) avisos.push(`Glicemia ${s.glicemia} mg/dL é fora do comum.`);
  if (fora(m.gordura, 2, 70)) avisos.push(`Gordura ${String(m.gordura).replace('.', ',')}% é fora do comum.`);
  return avisos;
}
