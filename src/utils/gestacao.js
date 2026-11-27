// Módulo Gestação (1.20.0) — regras puras (sem Firebase), testadas em
// utils/__tests__/gestacao.test.js. Proposta aprovada: PROPOSTA_GESTACAO.md.
//
// Dados: users/{uid}/gestacoes/{id} (hooks/useGestacoes.js):
//   { membroId, ativa, inicio, dum|null, dpp, dppPor: 'dum'|'ultrassom'|'informada',
//     pesoAntes|null, altura|null, ultrassons: [], movimentos: [], contracoes: [],
//     contatos: [], encerradaEm|null, desfecho: 'nascimento'|'encerrada'|null,
//     bebeMembroId|null }
// O id é o mesmo da gestação que já existia na Ficha (ficha.gestacao, 1.19.0):
// as consultas de pré-natal (gestacaoId) e as vacinas (chave gest-…-id)
// continuam ligadas sem regravar nada.
// Consultas e exames continuam em consultasExames (um lugar só, mostrado nos
// dois módulos); as medidas da gestante em ficha.medicoes.
import { semanaDaTabela, SEMANA_MAXIMA } from '../data/gestacaoSemanas';
import {
  HADLOCK,
  OMS_PFE,
  OMS_PERCENTIS,
  CURVAS_PFE,
  CATEGORIAS_IMC,
  IDADE_MINIMA_FAIXA_PESO,
  PRESSAO_GESTACAO,
  LIMITES_ULTRASSOM,
  EXAMES_POR_TRIMESTRE,
  TRIMESTRES,
} from '../data/gestacaoReferencias';
import { examesDoItem, exameDoId, ehLaboratorio, tituloDosExames, limparExames } from './saude';

// ---------- Datas ----------
const dia = (iso) => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000);
// Número do dia → texto. Conta em UTC dos dois lados de propósito (dia puro,
// sem hora): nada de fuso aqui.
const iso = (n) => {
  const d = new Date(n * 86400000);
  const p = (v) => String(v).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
};
export const somarDias = (data, n) => iso(dia(data) + n);
export const diasEntre = (de, ate) => dia(ate) - dia(de);
export const DURACAO = 280; // dias: DUM → data provável do parto (regra de Naegele)

export const dppDaDum = (dum) => somarDias(dum, DURACAO);
export const dumDaDpp = (dpp) => somarDias(dpp, -DURACAO);

// Idade gestacional num dia: { semanas, dias, total } (total em dias, pode
// ser negativo antes da DUM).
export function idadeGestacional(dpp, hoje) {
  const total = DURACAO - diasEntre(hoje, dpp);
  return { semanas: Math.floor(total / 7), dias: ((total % 7) + 7) % 7, total };
}

export function textoIdade({ semanas, dias }) {
  const s = semanas === 1 ? '1 semana' : `${semanas} semanas`;
  if (!dias) return s;
  return `${s} e ${dias === 1 ? '1 dia' : `${dias} dias`}`;
}

export const trimestreDaSemana = (semanas) => (TRIMESTRES.find((t) => semanas <= t.ate) || TRIMESTRES[2]).numero;

// Dias que faltam para a data provável (0 no dia; negativo depois).
export const diasParaODpp = (dpp, hoje) => diasEntre(hoje, dpp);

// Semana a mostrar na tela (tabela vai de 4 a 42).
export const semanaParaMostrar = (semanas) => semanaDaTabela(semanas);

// ---------- DPP pelo ultrassom ----------
// IG do laudo no dia do exame → DPP. `igDias` total (semanas*7 + dias).
export const dppDoUltrassom = (dataExame, igDias) => somarDias(dataExame, DURACAO - igDias);

// Sugerir trocar a DPP pela do ultrassom? (o app sugere; a pessoa decide)
export function sugestaoDoUltrassom(dppAtual, dataExame, igDias) {
  if (!dppAtual || !dataExame || !Number.isFinite(igDias) || igDias <= 0) return null;
  const nova = dppDoUltrassom(dataExame, igDias);
  const diferenca = Math.abs(diasEntre(dppAtual, nova));
  const limite = LIMITES_ULTRASSOM.find((l) => igDias <= l.ateDias).diferenca;
  return diferenca > limite ? { dpp: nova, diferenca, limite } : null;
}

// ---------- Peso fetal estimado (Hadlock) ----------
export function pesoMedianoHadlock(igSemanas) {
  if (!Number.isFinite(igSemanas) || igSemanas < HADLOCK.semanaMin || igSemanas > HADLOCK.semanaMax) return null;
  return Math.exp(HADLOCK.a + HADLOCK.b * igSemanas + HADLOCK.c * igSemanas ** 2);
}

// Função de distribuição normal padrão (aproximação de Abramowitz-Stegun).
function normal(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

// ---------- Curva da OMS (2017): tabela por semana e percentil ----------
const Z_OMS = [-1.96, -1.6449, -1.2816, -0.6745, 0, 0.6745, 1.2816, 1.6449, 1.96];
// Linha da tabela numa semana decimal (interpolada entre as semanas inteiras).
function linhaOms(igSemanas) {
  const c = CURVAS_PFE.oms;
  if (!Number.isFinite(igSemanas) || igSemanas < c.semanaMin || igSemanas > c.semanaMax) return null;
  const s0 = Math.floor(igSemanas);
  const s1 = Math.min(c.semanaMax, s0 + 1);
  const t = igSemanas - s0;
  return OMS_PFE[s0].map((v, i) => v + (OMS_PFE[s1][i] - v) * t);
}

// Percentil (1 a 99) do peso estimado na idade gestacional (dias totais), na
// curva escolhida ('hadlock' padrão, ou 'oms'). Na OMS, entre duas colunas da
// tabela a conta é feita no escore-z (em log do peso); fora da tabela, segue
// a inclinação das duas colunas da ponta.
export function percentilDoPeso(pesoG, igDias, curva = 'hadlock') {
  if (!(pesoG > 0)) return null;
  if (curva === 'oms') {
    const linha = linhaOms(igDias / 7);
    if (!linha) return null;
    const lp = Math.log(pesoG);
    const l = linha.map(Math.log);
    let i = l.findIndex((v) => v >= lp);
    if (i === -1) i = l.length - 1;
    if (i === 0) i = 1;
    const z = Z_OMS[i - 1] + ((lp - l[i - 1]) / (l[i] - l[i - 1])) * (Z_OMS[i] - Z_OMS[i - 1]);
    return Math.min(99, Math.max(1, Math.round(normal(z) * 100)));
  }
  const mediana = pesoMedianoHadlock(igDias / 7);
  if (!mediana) return null;
  const z = (pesoG / mediana - 1) / HADLOCK.dp;
  return Math.min(99, Math.max(1, Math.round(normal(z) * 100)));
}

// Peso no percentil p (10, 50, 90...) na semana, na curva escolhida (gráfico).
const Z_DO_PERCENTIL = { 3: -1.8808, 10: -1.2816, 50: 0, 90: 1.2816, 97: 1.8808 };
export function pesoNoPercentil(igSemanas, p, curva = 'hadlock') {
  if (curva === 'oms') {
    const linha = linhaOms(igSemanas);
    const col = OMS_PERCENTIS.indexOf(p);
    return linha && col >= 0 ? linha[col] : null;
  }
  const m = pesoMedianoHadlock(igSemanas);
  return m === null ? null : m * (1 + Z_DO_PERCENTIL[p] * HADLOCK.dp);
}

export function fraseDoPercentil(p) {
  if (p === null || p === undefined) return null;
  if (p < 10) return 'O peso estimado está abaixo da faixa mais comum para a idade. O médico costuma acompanhar mais de perto — converse com quem acompanha seu pré-natal.';
  if (p > 90) return 'O peso estimado está acima da faixa mais comum para a idade. O médico costuma acompanhar mais de perto — converse com quem acompanha seu pré-natal.';
  return 'O peso estimado está na faixa mais comum para a idade.';
}
export const avisoPesoUltrassom = (curva = 'hadlock') =>
  `O peso pelo ultrassom tem margem de erro de 10 a 15%, e o percentil depende da curva usada (aqui, ${CURVAS_PFE[curva]?.rotulo || 'Hadlock'}).`;

// ---------- Ganho de peso da gestante ----------
export const imcDe = (pesoKg, alturaCm) =>
  pesoKg > 0 && alturaCm > 0 ? Math.round((pesoKg / (alturaCm / 100) ** 2) * 10) / 10 : null;
export const categoriaDoImc = (imc) => (imc === null ? null : CATEGORIAS_IMC.find((c) => imc < c.ate));

// Faixa recomendada [min, max] de ganho (kg) numa semana (0 a 40), ligando os
// pontos oficiais em linha reta (aproximada).
export function faixaDeGanho(categoria, semana) {
  if (!categoria) return null;
  const pontos = [[0, [0, 0]], [13, categoria.faixas[13]], [27, categoria.faixas[27]], [40, categoria.faixas[40]]];
  const s = Math.max(0, Math.min(40, semana));
  for (let i = 1; i < pontos.length; i++) {
    const [s0, f0] = pontos[i - 1];
    const [s1, f1] = pontos[i];
    if (s <= s1) {
      const t = (s - s0) / (s1 - s0);
      return [f0[0] + (f1[0] - f0[0]) * t, f0[1] + (f1[1] - f0[1]) * t].map((v) => Math.round(v * 100) / 100);
    }
  }
  return categoria.faixas[40];
}

// Tem faixa? Adulta (19+ anos ou sem data de nascimento) com um bebê.
export const temFaixaDeGanho = (idadeAnos, gemeos = false) => !gemeos && (idadeAnos === null || idadeAnos >= IDADE_MINIMA_FAIXA_PESO);

// 'dentro' | 'abaixo' | 'acima' | null
export function situacaoDoGanho(categoria, semana, ganhoKg) {
  const faixa = faixaDeGanho(categoria, semana);
  if (!faixa || !Number.isFinite(ganhoKg)) return null;
  if (ganhoKg < faixa[0]) return 'abaixo';
  if (ganhoKg > faixa[1]) return 'acima';
  return 'dentro';
}

export const FRASE_GANHO = {
  dentro: 'Dentro da faixa recomendada para o seu IMC de antes da gravidez.',
  abaixo: 'Abaixo da faixa recomendada para o seu IMC. Vale conversar sobre isso na próxima consulta.',
  acima: 'Acima da faixa recomendada para o seu IMC. Vale conversar sobre isso na próxima consulta — não é para fazer dieta por conta própria.',
};

// Pontos de ganho de peso da gestação: registros com peso (registrosDoMembro)
// entre o começo e o fim da gestação → [{ data, semana (decimal), ganho }].
export function pontosDeGanho(registros, gestacao, pesoAntes) {
  if (!(pesoAntes > 0)) return [];
  const fim = gestacao.encerradaEm || somarDias(gestacao.dpp, 21);
  const dum = dumDaDpp(gestacao.dpp);
  return (registros || [])
    .filter((r) => r.medidas?.peso > 0 && r.data >= dum && r.data <= fim)
    .map((r) => ({
      id: r.id,
      data: r.data,
      semana: diasEntre(dum, r.data) / 7,
      ganho: Math.round((r.medidas.peso - pesoAntes) * 10) / 10,
      peso: r.medidas.peso,
    }))
    .sort((a, b) => a.data.localeCompare(b.data));
}

// ---------- Pressão na gestação ----------
// 'normal' | 'alta' (14 por 9 ou mais) | 'urgente' (16 por 11 ou mais) | null
export function situacaoDaPressaoNaGestacao(sistolica, diastolica) {
  const s = Number(sistolica) || 0;
  const d = Number(diastolica) || 0;
  if (!s && !d) return null;
  const [su, du] = PRESSAO_GESTACAO.urgente;
  const [sa, da] = PRESSAO_GESTACAO.alta;
  if (s >= su || d >= du) return 'urgente';
  if (s >= sa || d >= da) return 'alta';
  return 'normal';
}
export const FRASE_PRESSAO_GESTACAO = {
  normal: 'Abaixo de 14 por 9: o esperado na gestação.',
  alta: '14 por 9 ou mais: avise quem acompanha seu pré-natal. Se vier com dor de cabeça forte, visão embaçada ou inchaço repentino, procure atendimento.',
  urgente: '16 por 11 ou mais: procure atendimento agora.',
};

// ---------- Consultas e exames ----------
const daGestacao = (item, gestacao) => item.membroId === gestacao.membroId && item.preNatal && item.gestacaoId === gestacao.id;
const aconteceu = (item, hoje) =>
  !item.aAgendar && item.data && item.data <= hoje && item.comparecimento !== 'naoFoi' && item.comparecimento !== 'cancelada';

// Itens de pré-natal desta gestação (consultas e exames marcados "pré-natal").
export const itensDoPreNatal = (itens, gestacao) => (itens || []).filter((i) => daGestacao(i, gestacao));

// Consultas de pré-natal feitas: as que a pessoa foi (ou passadas, sem resposta
// — registros antigos, antes do "Você foi?").
export const consultasFeitas = (itens, gestacao, hoje) =>
  itensDoPreNatal(itens, gestacao).filter((i) => i.tipo === 'consulta' && aconteceu(i, hoje)).length;

// Período (datas) de um trimestre desta gestação.
export function periodoDoTrimestre(gestacao, numero) {
  const t = TRIMESTRES.find((x) => x.numero === numero);
  const dum = dumDaDpp(gestacao.dpp);
  return { de: somarDias(dum, t.de * 7), ate: somarDias(dum, t.ate * 7 + 6) };
}

const precisaDoRh = (tipoSanguineo) => !tipoSanguineo || tipoSanguineo === 'naoSei' || String(tipoSanguineo).endsWith('-');

// Exames de um trimestre com a situação de cada um:
//   [{ exame, nome, grupo: 'rotina'|'podePedir', estado: 'feito'|'agendado'|'aAgendar'|'falta', item }]
// Conta qualquer exame da pessoa no período do trimestre (mesmo sem "pré-natal"
// marcado) e os "a agendar" ligados a esta gestação.
export function examesDoTrimestre(itens, gestacao, numero, hoje, tipoSanguineo = null) {
  const lista = EXAMES_POR_TRIMESTRE[numero];
  const { de, ate } = periodoDoTrimestre(gestacao, numero);
  const daPessoa = (itens || []).filter((i) => i.membroId === gestacao.membroId && i.tipo === 'exame');
  const estadoDe = (exame) => {
    const comEle = daPessoa.filter((i) => examesDoItem(i).some((e) => e.exame === exame));
    const noPeriodo = comEle.filter((i) => i.data && i.data >= de && i.data <= ate && !['naoFoi', 'cancelada'].includes(i.comparecimento));
    const feito = noPeriodo.find((i) => aconteceu(i, hoje));
    if (feito) return { estado: 'feito', item: feito };
    const agendado = noPeriodo.find((i) => !i.aAgendar && i.data > hoje);
    if (agendado) return { estado: 'agendado', item: agendado };
    const aAgendar = comEle.find((i) => i.aAgendar && i.gestacaoId === gestacao.id);
    if (aAgendar) return { estado: 'aAgendar', item: aAgendar };
    return { estado: 'falta', item: null };
  };
  const montar = (grupo) => (def) => {
    const exame = typeof def === 'string' ? def : def.exame;
    if (typeof def !== 'string' && def.rh && !precisaDoRh(tipoSanguineo)) return null;
    return { exame, nome: exameDoId(exame)?.rotulo || exame, grupo, ...estadoDe(exame) };
  };
  return [...lista.rotina.map(montar('rotina')), ...lista.podePedir.map(montar('podePedir'))].filter(Boolean);
}

// Os da rotina que ainda faltam (nem feitos, nem agendados).
export const examesQueFaltam = (exames) => exames.filter((e) => e.grupo === 'rotina' && e.estado === 'falta');

// "Agendar os que faltam": itens "a agendar" de pré-natal para os exames
// escolhidos — os de laboratório juntos num item só (como no Como foi,
// 1.19.7), os outros um cada. `exames`: [{ exame, nome }].
export function itensParaAgendar(gestacao, exames, atendimento = 'particular') {
  const base = {
    membroId: gestacao.membroId,
    tipo: 'exame',
    especialidade: null,
    motivo: null,
    data: null,
    aAgendar: true,
    hora: null,
    profissional: null,
    local: null,
    observacoes: null,
    valor: null,
    atendimento,
    preNatal: true,
    gestacaoId: gestacao.id,
  };
  const item = (lista) => ({ ...base, titulo: tituloDosExames(lista), exames: limparExames(lista) });
  const lab = exames.filter(ehLaboratorio);
  return [...(lab.length ? [item(lab)] : []), ...exames.filter((e) => !ehLaboratorio(e)).map((e) => item([e]))];
}

// ---------- Gestação na ficha (1.19.0) → coleção gestacoes ----------
// A gestação que ainda só existe na ficha (ou null). Mantém o id.
export function gestacaoParaMigrar(ficha, gestacoes, membroId) {
  const g = ficha?.gestacao;
  if (!g?.id || !g.dpp) return null;
  if ((gestacoes || []).some((x) => x.id === g.id)) return null;
  return {
    id: g.id,
    dados: novaGestacaoCompleta({ membroId, dpp: g.dpp, dppPor: 'informada', inicio: g.inicio || null, ativa: g.ativa !== false, encerradaEm: g.encerradaEm || null }),
  };
}

export function novaGestacaoCompleta({ membroId, dum = null, dpp, dppPor, inicio = null, pesoAntes = null, altura = null, ativa = true, encerradaEm = null }) {
  return {
    membroId,
    ativa,
    inicio,
    dum,
    dpp,
    dppPor,
    pesoAntes,
    altura,
    ultrassons: [],
    movimentos: [],
    contracoes: [],
    contatos: [],
    encerradaEm,
    desfecho: ativa ? null : 'encerrada',
    bebeMembroId: null,
  };
}

// Gestação ativa de um membro: a da coleção; senão a da ficha que ainda não
// foi copiada (na primeira abertura, antes da cópia terminar).
export function gestacaoAtivaDoMembro(gestacoes, ficha, membroId) {
  const daColecao = (gestacoes || []).find((g) => g.membroId === membroId && g.ativa);
  if (daColecao) return daColecao;
  const g = ficha?.gestacao;
  if (g?.ativa && g.dpp && !(gestacoes || []).some((x) => x.id === g.id)) return { ...g, membroId };
  return null;
}

// ---------- Nascimento ----------
// Dados do formulário "O bebê nasceu" → { membro, medicao } prontos para
// gravar. Peso em kg, comprimento e cabeça em cm.
export function dadosDoNascimento(form) {
  const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);
  const medidas = { peso: num(form.peso), altura: num(form.comprimento), perimetroCefalico: num(form.cabeca) };
  const temMedida = Object.values(medidas).some((v) => v !== null);
  return {
    membro: {
      nome: (form.nome || '').trim(),
      dataNascimento: form.data,
      sexo: ['feminino', 'masculino'].includes(form.sexo) ? form.sexo : null,
    },
    medicao: temMedida ? { id: `nasc-${form.data}`, data: form.data, hora: form.hora || null, medidas } : null,
    parto: ['normal', 'cesarea'].includes(form.tipoParto) ? form.tipoParto : null,
  };
}

// ---------- Contrações ----------
// Lista [{ id, inicio, fim }] (ISO data-hora) → resumo das da última hora.
export function resumoDasContracoes(contracoes, agoraMs) {
  const prontas = (contracoes || []).filter((c) => c.inicio && c.fim).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const recentes = prontas.filter((c) => agoraMs - Date.parse(c.inicio) <= 60 * 60 * 1000);
  if (!recentes.length) return null;
  const duracoes = recentes.map((c) => (Date.parse(c.fim) - Date.parse(c.inicio)) / 1000);
  const intervalos = recentes.slice(1).map((c, i) => (Date.parse(c.inicio) - Date.parse(recentes[i].inicio)) / 60000);
  const media = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
  return {
    quantidade: recentes.length,
    duracaoMedia: Math.round(media(duracoes)), // segundos
    intervaloMedio: intervalos.length ? Math.round(media(intervalos) * 10) / 10 : null, // minutos
  };
}

// Intervalo (min) entre uma contração e a anterior da lista ordenada.
export function intervalosDasContracoes(contracoes) {
  const l = [...(contracoes || [])].filter((c) => c.inicio).sort((a, b) => b.inicio.localeCompare(a.inicio));
  return l.map((c, i) => ({
    ...c,
    duracao: c.fim ? Math.round((Date.parse(c.fim) - Date.parse(c.inicio)) / 1000) : null,
    intervalo: l[i + 1] ? Math.round((Date.parse(c.inicio) - Date.parse(l[i + 1].inicio)) / 6000) / 10 : null,
  }));
}

// ---------- Contatos de emergência ----------
export const telefoneParaLigar = (t) => (t || '').replace(/[^\d+]/g, '');
export const contatoValido = (c) => !!(c?.nome?.trim() && telefoneParaLigar(c.telefone).length >= 3);

// ---------- Resumo para a tela principal ----------
export function resumoDaGestacao(gestacao, hoje) {
  const ig = idadeGestacional(gestacao.dpp, hoje);
  const semana = semanaParaMostrar(ig.semanas);
  return {
    ig,
    texto: textoIdade(ig),
    trimestre: trimestreDaSemana(ig.semanas),
    faltam: diasParaODpp(gestacao.dpp, hoje),
    progresso: Math.max(0, Math.min(1, ig.total / DURACAO)),
    semana,
    passouDoFim: ig.semanas > SEMANA_MAXIMA,
  };
}
