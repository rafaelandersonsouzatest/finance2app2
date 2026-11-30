import { VACINAS, calendarioDoPais } from '../data/calendarioVacinal';
import { diasAte } from './saude';

// Vacinas (1.19.0, 2026-11-25). Regras puras: o estado de cada dose para a
// idade da pessoa e as alterações no registro dela. Conteúdo do calendário:
// data/calendarioVacinal.js. Dados: hooks/useVacinas.js.
//
// Registro de um membro (users/{uid}/vacinas/{membroId}):
//   doses:      { [chave]: { data|null, variante|null, onde: 'sus'|'particular'|null } }
//               — chave = id da dose; na gestação, `gest-<id>-<gestacaoId>`.
//               Uma dose vale para os dois calendários (SUS e particular): é
//               registrada uma vez só (regra do usuário).
//   naoTomou:   { [chave]: true } — respondeu "não tomei" num "Sem registro".
//   aplicacoes: [{ id, recorrente, data|null, variante, onde }] — gripe, COVID
//               60+, dT a cada 10 anos (uma por aplicação).
//   outras:     [{ id, nome, data|null, onde }] — fora do calendário.
//
// Estados (decisões do usuário): atrasada (rotina do SUS, passou da idade
// e ainda está no prazo) · agora · proxima · futura · semRegistro (o app não
// tem como saber — esquemas de adolescente/adulto) · paraTomar (respondeu
// "não tomei", ou o reforço venceu) · recomendada (só rede particular — nunca
// atrasada) · foraDaIdade (o prazo acabou: só para marcar se tomou) · tomada.
// Sem data de nascimento ("só registrar"): sem cálculo — `naoMarcada`.

export const registroVazio = () => ({ doses: {}, naoTomou: {}, aplicacoes: [], outras: [] });
const normalizar = (r) => ({ ...registroVazio(), ...(r || {}) });

// Meses completos de vida (nascimento e hoje em ISO).
export function idadeEmMeses(nascimento, hoje) {
  if (!nascimento) return null;
  const [a, m, d] = nascimento.split('-').map(Number);
  const [ha, hm, hd] = hoje.split('-').map(Number);
  return (ha - a) * 12 + (hm - m) - (hd < d ? 1 : 0);
}

// Data em que a pessoa completa `meses` (dia que não existe no mês → último).
export function dataComMeses(nascimento, meses) {
  const [a, m, d] = nascimento.split('-').map(Number);
  const total = m - 1 + meses;
  const ano = a + Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const ultimo = new Date(ano, mes, 0).getDate();
  return `${ano}-${String(mes).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`;
}

// "Ao nascer", "2 meses", "1 ano", "1 ano e 3 meses", "4 anos".
export function textoIdadeDose(meses) {
  if (meses === 0) return 'Ao nascer';
  if (meses < 12) return meses === 1 ? '1 mês' : `${meses} meses`;
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  const textoAnos = anos === 1 ? '1 ano' : `${anos} anos`;
  if (!resto) return textoAnos;
  return `${textoAnos} e ${resto === 1 ? '1 mês' : `${resto} meses`}`;
}

// Semana de gestação a partir da data prevista do parto (40 semanas).
export function semanasDeGestacao(dpp, hoje) {
  return Math.max(0, Math.floor((280 - diasAte(dpp, hoje)) / 7));
}

const somarMeses = (iso, meses) => dataComMeses(iso, meses);
const mesAno = (iso) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const dataBR = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const naFaixa = (faixas, meses) =>
  meses !== null && (faixas || []).some(([de, ate]) => meses >= de && (ate === null || meses <= ate));

export const campanhaAtiva = (campanhas, vacina, hoje) =>
  campanhas.find((c) => c.vacina === vacina && c.inicio <= hoje && hoje <= c.fim) || null;

// Última aplicação de uma vacina que se repete (sem data fica antes das datadas).
function ultimaAplicacao(registro, recorrenteId) {
  const doRecorrente = registro.aplicacoes.filter((a) => a.recorrente === recorrenteId);
  if (doRecorrente.length === 0) return null;
  return [...doRecorrente].sort((a, b) => (a.data || '').localeCompare(b.data || '')).pop();
}

// Estado de uma dose única.
function estadoDaDose(dose, meses, registro) {
  const tomada = registro.doses[dose.id];
  if (tomada) return { estado: 'tomada', registro: tomada };
  // Dose que depende da vacina escolhida (3ª do rotavírus só da pentavalente):
  // sem ela, não aparece; com ela, é cobrada como rotina.
  if (dose.soSe && !dose.soSe.doses.some((id) => registro.doses[id]?.variante === dose.soSe.variante)) return null;
  const rotina = dose.rede !== 'particular' || !!dose.soSe;
  if (meses === null) return rotina ? { estado: 'naoMarcada' } : null;

  const noPrazo = dose.limite === undefined || meses <= dose.limite;
  if (!rotina) {
    return meses >= dose.idade && noPrazo ? { estado: 'recomendada' } : null;
  }
  if (dose.tipo === 'semRegistro') {
    if (meses < dose.idade || !noPrazo) return null;
    return { estado: registro.naoTomou[dose.id] ? 'paraTomar' : 'semRegistro' };
  }
  if (meses < dose.idade) return { estado: dose.idade - meses <= 3 ? 'proxima' : 'futura' };
  if (!noPrazo) return { estado: 'foraDaIdade' };
  return { estado: meses < dose.idade + 1 ? 'agora' : 'atrasada' };
}

const somarDias = (iso, dias) => {
  const [a, m, d] = iso.split('-').map(Number);
  const x = new Date(a, m - 1, d + dias);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

// Criança que tomou a 1ª dose da vida há menos de um ano (1.20.7, gripe):
// falta a 2ª, 30 dias depois. Dose sem data ou antiga: o app não tem como
// saber se foi a primeira vez — segue a regra de 1 por ano.
function segundaDoseQueFalta(rec, meses, registro, hoje) {
  if (rec.duasDosesAte === undefined || meses === null || meses > rec.duasDosesAte) return null;
  const doRecorrente = registro.aplicacoes.filter((a) => a.recorrente === rec.id);
  if (doRecorrente.length !== 1 || !doRecorrente[0].data) return null;
  const primeira = doRecorrente[0];
  if (somarMeses(primeira.data, 12) <= hoje) return null;
  const aPartir = somarDias(primeira.data, 30);
  return {
    estado: aPartir <= hoje ? 'agora' : 'proxima',
    registro: primeira,
    quando: `2ª dose a partir de ${dataBR(aPartir)}`,
    segundaDose: true,
  };
}

// Estado de uma vacina que se repete.
function estadoDoRecorrente(rec, meses, registro, calendario, hoje) {
  const ultima = ultimaAplicacao(registro, rec.id);
  const sus = naFaixa(rec.faixas, meses);
  const particular = !sus && naFaixa(rec.faixasParticular, meses);
  if (meses === null) return { estado: ultima ? 'tomada' : 'naoMarcada', registro: ultima };
  if (!sus && !particular) return ultima ? { estado: 'tomada', registro: ultima } : null;
  const segunda = segundaDoseQueFalta(rec, meses, registro, hoje);
  if (segunda) return segunda;

  if (rec.porCampanha) {
    const anoAtual = hoje.slice(0, 4);
    if (ultima?.data?.startsWith(anoAtual)) return { estado: 'tomada', registro: ultima, quando: 'Tomada este ano' };
    if (particular) return { estado: 'recomendada', registro: ultima };
    const campanha = campanhaAtiva(calendario.campanhas, rec.vacina, hoje);
    return campanha
      ? { estado: 'agora', registro: ultima, quando: `Campanha até ${dataBR(campanha.fim)}` }
      : { estado: 'proxima', registro: ultima, quando: 'Na próxima campanha' };
  }

  if (!ultima) return { estado: 'semRegistro' };
  if (!ultima.data) return { estado: 'tomada', registro: ultima, quando: 'Data não lembrada' };
  const vence = somarMeses(ultima.data, rec.intervalo);
  return vence <= hoje
    ? { estado: 'paraTomar', registro: ultima, quando: `Venceu em ${mesAno(vence)}` }
    : { estado: 'tomada', registro: ultima, quando: `Próxima em ${mesAno(vence)}` };
}

// Todas as vacinas de um membro, já com o estado. Cada item:
//   { chave, tipo: 'dose'|'recorrente'|'gestacao', def, vacina, estado,
//     registro, quando, rede }
// `gestacao`: { id, dpp, ativa } da ficha (só conta se ativa).
export function vacinasDoMembro({ nascimento, hoje, registro: bruto, gestacao, pais }) {
  const calendario = calendarioDoPais(pais);
  const registro = normalizar(bruto);
  const meses = idadeEmMeses(nascimento, hoje);
  const itens = [];

  calendario.doses.forEach((dose) => {
    const r = estadoDaDose(dose, meses, registro);
    if (!r) return;
    const prevista = nascimento ? dataComMeses(nascimento, dose.idade) : null;
    itens.push({
      chave: dose.id,
      tipo: 'dose',
      def: dose,
      vacina: VACINAS[dose.vacina],
      rede: dose.rede,
      quando: dose.tipo === 'semRegistro' ? null : textoIdadeDose(dose.idade),
      prevista,
      ...r,
    });
  });

  calendario.recorrentes.forEach((rec) => {
    const r = estadoDoRecorrente(rec, meses, registro, calendario, hoje);
    if (!r) return;
    itens.push({
      chave: rec.id,
      tipo: 'recorrente',
      def: rec,
      vacina: VACINAS[rec.vacina],
      rede: r.estado === 'recomendada' ? 'particular' : 'sus',
      quando: rec.rotulo,
      // Nota só para quem ela vale (gripe: criança até 8 anos)
      nota: rec.notaCrianca && meses !== null && meses <= rec.duasDosesAte ? rec.notaCrianca : rec.nota,
      ...r,
    });
  });

  if (gestacao?.ativa && gestacao.dpp) {
    const semana = semanasDeGestacao(gestacao.dpp, hoje);
    calendario.gestacao.forEach((g) => {
      const chave = chaveGestacao(g.id, gestacao.id);
      const tomada = registro.doses[chave];
      itens.push({
        chave,
        tipo: 'gestacao',
        def: g,
        vacina: VACINAS[g.vacina],
        rede: 'sus',
        estado: tomada ? 'tomada' : semana >= g.semana ? 'agora' : 'proxima',
        registro: tomada,
        quando: g.semana ? `A partir da ${g.semana}ª semana` : 'Em qualquer fase',
      });
    });
  }
  return itens;
}

export const chaveGestacao = (doseId, gestacaoId) => `gest-${doseId}-${gestacaoId}`;

// Grupos da tela, na ordem. `recolhido`: começava fechado (até 1.20.3); desde
// a 1.20.4 a tela mostra um grupo por vez (filtros com `curto`) e abre no
// primeiro que não é recolhido (filtroInicial).
export const GRUPOS_VACINA = [
  { id: 'atrasada', titulo: 'Atrasadas', curto: 'Atrasadas', estados: ['atrasada'] },
  { id: 'agora', titulo: 'Para agora', curto: 'Para agora', estados: ['agora', 'paraTomar'] },
  { id: 'semRegistro', titulo: 'Sem registro', curto: 'Sem registro', estados: ['semRegistro'] },
  { id: 'proxima', titulo: 'Próximas', curto: 'Próximas', estados: ['proxima'] },
  { id: 'recomendada', titulo: 'Recomendadas na rede particular', curto: 'Particular', estados: ['recomendada'], recolhido: true },
  { id: 'tomada', titulo: 'Tomadas', curto: 'Tomadas', estados: ['tomada'], recolhido: true },
  { id: 'futura', titulo: 'Mais para frente', curto: 'Mais tarde', estados: ['futura'], recolhido: true },
  { id: 'foraDaIdade', titulo: 'Passaram da idade', curto: 'Passaram da idade', estados: ['foraDaIdade'], recolhido: true },
  { id: 'naoMarcada', titulo: 'Calendário do SUS', curto: 'Calendário do SUS', estados: ['naoMarcada'] },
];

export function agruparVacinas(itens) {
  return GRUPOS_VACINA.map((g) => ({ ...g, itens: itens.filter((i) => g.estados.includes(i.estado)) })).filter(
    (g) => g.itens.length > 0
  );
}

// Filtro marcado ao abrir (1.20.4): o escolhido, se ainda existe; senão o
// mais urgente (primeiro grupo não recolhido); senão o primeiro.
export function filtroInicial(grupos, escolhido = null) {
  if (escolhido && grupos.some((g) => g.id === escolhido)) return escolhido;
  return (grupos.find((g) => !g.recolhido) || grupos[0])?.id || null;
}

// Busca em todos os grupos (1.20.4): nome da vacina, o que previne, a dose,
// as variantes e (1.20.16) os nomes antigos/siglas (sem acento). Mantém a
// ordem dos grupos (o mais urgente primeiro).
const semAcentoVacina = (t) => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const outrosNomesDe = (v) => [...(v?.antigos || []), ...(v?.outrosNomes || [])];
const pelosNomes = (v, b) => [v?.nome, v?.previne, ...(v?.variantes || [])].some((t) => semAcentoVacina(t).includes(b));
const pelosOutrosNomes = (v, b) => outrosNomesDe(v).find((t) => semAcentoVacina(t).includes(b)) || null;
export function buscarVacinas(grupos, busca) {
  const b = semAcentoVacina(busca);
  if (!b) return [];
  return grupos
    .flatMap((g) => g.itens)
    .filter((i) => pelosNomes(i.vacina, b) || semAcentoVacina(i.def?.rotulo).includes(b) || !!pelosOutrosNomes(i.vacina, b));
}

// Busca por um nome que não é o do app (1.20.16, ideia do usuário): "Gotinha"
// era o nome antigo da Poliomielite; "SCR" é outro nome da Tríplice viral.
// Devolve [{ termo, vacina, antigo }] para a tela explicar — só das vacinas
// achadas por esse outro nome (não pelo nome de hoje). Vale para qualquer
// idade (a vacina pode nem estar na lista da pessoa).
export function outrosNomesNaBusca(busca) {
  const b = semAcentoVacina(busca);
  if (b.length < 2) return [];
  const achados = Object.values(VACINAS)
    .filter((v) => !pelosNomes(v, b))
    .map((v) => {
      const termo = outrosNomesDe(v).find((t) => semAcentoVacina(t) === b) || pelosOutrosNomes(v, b);
      return termo ? { termo, vacina: v.nome, antigo: (v.antigos || []).includes(termo) } : null;
    })
    .filter(Boolean);
  // Nome exato ganha: "SCR" é a Tríplice viral, não a SCRV (Tetraviral) da Varicela.
  const exatos = achados.filter((o) => semAcentoVacina(o.termo) === b);
  return exatos.length ? exatos : achados;
}

// "Na caderneta pode estar como: Gotinha, Sabin, Pólio" (janela da dose)
export const textoOutrosNomes = (v) => (outrosNomesDe(v).length ? `Na caderneta pode estar como: ${outrosNomesDe(v).join(', ')}.` : null);

// ---------- Alterações no registro (sempre devolvem um registro novo) ----------
const limpo = (dados) => ({
  data: dados?.data || null,
  variante: dados?.variante || null,
  onde: dados?.onde || null,
});

export function comDose(bruto, chave, dados) {
  const r = normalizar(bruto);
  const { [chave]: _ignorado, ...naoTomou } = r.naoTomou;
  return { ...r, doses: { ...r.doses, [chave]: limpo(dados) }, naoTomou };
}

export function semDose(bruto, chave) {
  const r = normalizar(bruto);
  const { [chave]: _d, ...doses } = r.doses;
  const { [chave]: _n, ...naoTomou } = r.naoTomou;
  return { ...r, doses, naoTomou };
}

export function comNaoTomou(bruto, chave) {
  const r = semDose(bruto, chave);
  return { ...r, naoTomou: { ...r.naoTomou, [chave]: true } };
}

// Marcar várias de uma vez (passar a carteirinha para o app): mesma data e
// mesmo lugar para todas.
export const comVariasDoses = (bruto, chaves, dados) => chaves.reduce((r, chave) => comDose(r, chave, dados), normalizar(bruto));

const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function comAplicacao(bruto, recorrente, dados) {
  const r = normalizar(bruto);
  return { ...r, aplicacoes: [...r.aplicacoes, { id: novoId(), recorrente, ...limpo(dados) }] };
}

export function semAplicacao(bruto, id) {
  const r = normalizar(bruto);
  return { ...r, aplicacoes: r.aplicacoes.filter((a) => a.id !== id) };
}

export function comOutra(bruto, outra) {
  const r = normalizar(bruto);
  const dados = { id: outra.id || novoId(), nome: (outra.nome || '').trim(), data: outra.data || null, onde: outra.onde || null };
  const existe = r.outras.some((o) => o.id === dados.id);
  return { ...r, outras: existe ? r.outras.map((o) => (o.id === dados.id ? dados : o)) : [...r.outras, dados] };
}

export function semOutra(bruto, id) {
  const r = normalizar(bruto);
  return { ...r, outras: r.outras.filter((o) => o.id !== id) };
}

// Aplicações de uma vacina que se repete, da mais recente para a mais antiga.
export const aplicacoesDe = (bruto, recorrente) =>
  normalizar(bruto)
    .aplicacoes.filter((a) => a.recorrente === recorrente)
    .sort((a, b) => (b.data || '').localeCompare(a.data || ''));

// Resumo de todas as doses de uma vacina que se repete (1.20.17, pedido do
// usuário): na lista, a gripe mostrava só o que falta e a dose registrada
// parecia ter sumido. `aplicacoes`: da aplicacoesDe (mais recente primeiro).
const dataCompleta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
export function resumoAplicacoes(aplicacoes) {
  const n = aplicacoes?.length || 0;
  if (!n) return 'Nenhuma dose registrada';
  const comData = aplicacoes.find((a) => a.data);
  if (n === 1) return comData ? `1 dose registrada · ${dataCompleta(comData.data)}` : '1 dose registrada (sem data)';
  return comData ? `${n} doses registradas · última em ${dataCompleta(comData.data)}` : `${n} doses registradas`;
}

// ---------- Visão "Por vacina" (1.20.18, pedido do usuário) ----------
// Como na caderneta: um cartão por vacina, um quadradinho por dose. Cartões
// na ordem do calendário (idade da 1ª dose); as que se repetem (gripe) e as
// da gestação vão para o fim. Dose da rede particular fica no cartão da
// própria vacina (opção A do usuário), em roxo, e não entra na contagem.
//   cartão: { id, vacina, celulas, resumo: { texto, tom } }
//   célula: { chave, item, rotulo, texto, detalhe, estado, particular, registrar? }
//   tom: 'atrasada' | 'agora' | 'ok' | 'particular' | 'neutro'
const dataCurta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
const TEXTO_CELULA = {
  atrasada: 'Atrasada',
  agora: 'Para agora',
  paraTomar: 'Para tomar',
  semRegistro: 'Sem registro',
  proxima: 'Próxima',
  recomendada: 'Recomendada',
  foraDaIdade: 'Passou da idade',
  naoMarcada: 'Não marcada',
};
const textoTomada = (r) => (r?.data ? `✓ ${dataCurta(r.data)}` : '✓ Tomada');
const detalheTomada = (r) => [r?.variante, r?.onde === 'particular' ? 'Particular' : null].filter(Boolean).join(' · ') || null;

function celulaDaDose(item) {
  const particular = item.rede === 'particular';
  if (item.estado === 'tomada') {
    return { chave: item.chave, item, rotulo: item.def.rotulo, texto: textoTomada(item.registro), detalhe: detalheTomada(item.registro), estado: 'tomada', particular };
  }
  if (item.estado === 'futura') return { chave: item.chave, item, rotulo: item.def.rotulo, texto: item.quando || 'Mais tarde', detalhe: null, estado: 'futura', particular };
  return {
    chave: item.chave,
    item,
    rotulo: item.def.rotulo,
    texto: TEXTO_CELULA[item.estado] || '',
    detalhe: item.estado === 'recomendada' ? 'Rede particular' : item.tipo === 'gestacao' ? item.quando : item.quando || null,
    estado: item.estado,
    particular,
  };
}

// A gripe: uma célula por dose registrada (todos os anos), a que falta (se
// falta) e "+ Registrar".
function celulasDoRecorrente(item, registro) {
  const aplicacoes = aplicacoesDe(registro, item.chave).reverse(); // mais antiga primeiro, como na caderneta
  const celulas = aplicacoes.map((a) => ({
    chave: `${item.chave}-${a.id}`,
    item,
    rotulo: a.data ? a.data.slice(0, 4) : 'Sem data',
    texto: textoTomada(a),
    detalhe: detalheTomada(a),
    estado: 'tomada',
    particular: false,
  }));
  if (item.estado !== 'tomada') {
    celulas.push({
      chave: `${item.chave}-falta`,
      item,
      rotulo: item.segundaDose ? '2ª dose' : item.def.rotulo,
      texto: TEXTO_CELULA[item.estado] || '',
      detalhe: item.estado === 'recomendada' ? 'Rede particular' : item.quando || null,
      estado: item.estado,
      particular: item.estado === 'recomendada',
    });
  }
  celulas.push({ chave: `${item.chave}-novo`, item, rotulo: '', texto: '+ Registrar', detalhe: null, estado: 'registrar', particular: false, registrar: true });
  return celulas;
}

function resumoDoCartao(celulas, soRecorrente) {
  const doses = celulas.filter((c) => !c.registrar);
  const tem = (estados) => doses.some((c) => estados.includes(c.estado));
  if (soRecorrente) {
    const n = doses.filter((c) => c.estado === 'tomada').length;
    const base = n === 0 ? 'Nenhuma dose' : n === 1 ? '1 dose' : `${n} doses`;
    if (tem(['atrasada'])) return { texto: `${base} · Atrasada`, tom: 'atrasada' };
    if (tem(['agora', 'paraTomar'])) return { texto: `${base} · Para agora`, tom: 'agora' };
    if (tem(['recomendada'])) return { texto: `${base} · Recomendada (particular)`, tom: 'particular' };
    if (tem(['proxima'])) return { texto: `${base} · Próxima`, tom: 'neutro' };
    return { texto: base, tom: n ? 'ok' : 'neutro' };
  }
  const recomendadas = doses.filter((c) => c.estado === 'recomendada').length;
  const contam = doses.filter((c) => !(c.particular && c.estado !== 'tomada'));
  const feitas = contam.filter((c) => c.estado === 'tomada').length;
  if (contam.every((c) => c.particular)) {
    return { texto: feitas ? `Rede particular · ${feitas} de ${doses.length}` : 'Só na rede particular', tom: 'particular' };
  }
  const extra = recomendadas ? ` · +${recomendadas} particular` : '';
  const conta = `${feitas} de ${contam.length}`;
  if (tem(['atrasada'])) return { texto: `${conta} · Atrasada`, tom: 'atrasada' };
  if (tem(['agora', 'paraTomar'])) return { texto: `${conta} · Para agora`, tom: 'agora' };
  if (feitas === contam.length) return { texto: `${conta} ✓${extra}`, tom: 'ok' };
  return { texto: `${conta}${extra}`, tom: 'neutro' };
}

export function vacinasPorVacina(itens, bruto) {
  const registro = normalizar(bruto);
  const cartoes = new Map();
  itens.forEach((item) => {
    const id = item.def.vacina;
    if (!cartoes.has(id)) cartoes.set(id, { id, vacina: item.vacina, itens: [] });
    cartoes.get(id).itens.push(item);
  });
  const ordem = (c) => {
    const idades = c.itens.filter((i) => i.tipo === 'dose').map((i) => i.def.idade);
    return idades.length ? Math.min(...idades) : Infinity; // gripe e gestação no fim
  };
  return [...cartoes.values()]
    .map((c, i) => ({ ...c, ordem: ordem(c), pos: i }))
    .sort((a, b) => a.ordem - b.ordem || a.pos - b.pos)
    .map((c) => {
      const doses = c.itens.filter((i) => i.tipo !== 'recorrente').sort((a, b) => (a.def.idade ?? 0) - (b.def.idade ?? 0));
      const recorrentes = c.itens.filter((i) => i.tipo === 'recorrente');
      const celulas = [...doses.map(celulaDaDose), ...recorrentes.flatMap((r) => celulasDoRecorrente(r, registro))];
      return { id: c.id, vacina: c.vacina, celulas, resumo: resumoDoCartao(celulas, doses.length === 0) };
    });
}

// Tem alguma dose roxa (recomendada na rede particular)? — para a legenda.
export const temRecomendadaParticular = (itens) => itens.some((i) => i.estado === 'recomendada');

// ---------- Calendário da saúde ----------
// Vacinas de um mês, por dia: tomadas (com data) e previstas do SUS ainda não
// tomadas (data em que a pessoa completa a idade, de hoje em diante).
// `pessoas`: [{ membro, registro }] (só membros ativos).
export function vacinasNoMes(pessoas, ano, mes, hoje, pais) {
  const prefixo = `${ano}-${String(mes).padStart(2, '0')}-`;
  const calendario = calendarioDoPais(pais);
  const dias = {};
  const por = (data, item) => {
    if (!data?.startsWith(prefixo)) return;
    (dias[data] = dias[data] || []).push(item);
  };
  pessoas.forEach(({ membro, registro: bruto }) => {
    const registro = normalizar(bruto);
    const base = { membroId: membro.id };
    Object.entries(registro.doses).forEach(([chave, dados]) => {
      const dose = calendario.doses.find((d) => d.id === chave);
      const daGestacao = !dose && calendario.gestacao.find((g) => chave.startsWith(`gest-${g.id}-`));
      const nome = dose
        ? `${VACINAS[dose.vacina].nome} · ${dose.rotulo}`
        : daGestacao
          ? `${VACINAS[daGestacao.vacina].nome} · gestação`
          : 'Vacina';
      por(dados.data, { ...base, chave, titulo: nome, tomada: true });
    });
    registro.aplicacoes.forEach((a) => {
      const rec = calendario.recorrentes.find((r) => r.id === a.recorrente);
      por(a.data, { ...base, chave: a.id, titulo: VACINAS[rec?.vacina]?.nome || 'Vacina', tomada: true });
    });
    registro.outras.forEach((o) => por(o.data, { ...base, chave: o.id, titulo: o.nome, tomada: true }));
    if (membro.dataNascimento) {
      calendario.doses
        .filter((d) => d.rede === 'sus' && d.tipo !== 'semRegistro' && !registro.doses[d.id])
        .forEach((d) => {
          const prevista = dataComMeses(membro.dataNascimento, d.idade);
          if (prevista >= hoje) {
            por(prevista, { ...base, chave: d.id, titulo: `${VACINAS[d.vacina].nome} · ${d.rotulo}`, tomada: false });
          }
        });
    }
  });
  return dias;
}
