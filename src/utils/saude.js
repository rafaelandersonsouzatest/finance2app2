import { normalizarParaISO } from './formatarData';
import { ESPECIALIDADES, ESPECIALIDADE_OUTRA, GRUPOS_ESPECIALIDADE } from '../data/especialidades';
import { EXAMES, GRUPOS_EXAME } from '../data/exames';
import { lerNumero } from './roletaNumero';

// Módulo Saúde (2026-11-25) — entrega 1: consultas e exames de cada membro.
// Regras do usuário: data passada vai sozinha para o histórico (o dia de hoje
// inteiro ainda conta como "próximo"); valor é opcional e, informado, o app
// pergunta se vira gasto em Finanças. Dados: hooks/useConsultasExames.js.

export const TIPOS_SAUDE = {
  consulta: { id: 'consulta', rotulo: 'Consulta', icone: 'stethoscope', exemplo: 'Ex: Pediatra, Dentista' },
  exame: { id: 'exame', rotulo: 'Exame', icone: 'test-tube', exemplo: 'Ex: Hemograma, Raio-X' },
};

export const tipoSaude = (id) => TIPOS_SAUDE[id] || TIPOS_SAUDE.consulta;

// Como foi o atendimento (2026-11-25). Só o particular tem valor (e pode virar
// gasto); coparticipação do plano fica de fora — normalmente já vem
// descontada no contracheque (decisão do usuário).
export const ATENDIMENTOS = {
  plano: { id: 'plano', rotulo: 'Plano' },
  particular: { id: 'particular', rotulo: 'Particular' },
  sus: { id: 'sus', rotulo: 'SUS' },
};

// Atendimento que o formulário já traz marcado: o que está salvo; numa
// consulta antiga (antes do campo), particular se tem valor; numa nova,
// Plano para quem tem plano e SUS para quem não tem (regra do usuário).
export function atendimentoInicial(item, ficha) {
  if (item?.atendimento && ATENDIMENTOS[item.atendimento]) return item.atendimento;
  if (item && Number(item.valor) > 0) return 'particular';
  return ficha?.temPlano ? 'plano' : 'sus';
}

// Dias de `hoje` até `data` (ISO yyyy-mm-dd); negativo = passou. Em UTC só
// para a conta não sofrer com horário de verão — as datas já são do celular.
export function diasAte(data, hoje) {
  const emDias = (iso) => {
    const [a, m, d] = iso.split('-').map(Number);
    return Date.UTC(a, m - 1, d) / 86400000;
  };
  return Math.round(emDias(data) - emDias(hoje));
}

// Data, depois hora (sem hora fica por último no dia), depois nome.
function compararCrescente(a, b) {
  if (a.data !== b.data) return a.data < b.data ? -1 : 1;
  const ha = a.hora || '99:99';
  const hb = b.hora || '99:99';
  if (ha !== hb) return ha < hb ? -1 : 1;
  return (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR');
}

// Próximos (de hoje em diante, o mais perto em cima) e histórico (o mais
// recente em cima).
// "A agendar" (1.19.2 — retorno sem dia, exame pedido): fica nos próximos
// até ganhar data, mesmo que o mês passe; sem mês, vai para o fim.
export function separarProximosEHistorico(itens, hoje) {
  const aAgendar = itens
    .filter((i) => i.aAgendar)
    .sort(
      (a, b) =>
        (a.data || '9999').localeCompare(b.data || '9999') || (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR')
    );
  const ordenados = [...itens].filter((i) => i.data && !i.aAgendar).sort(compararCrescente);
  const agendados = ordenados.filter((i) => i.data >= hoje);
  return {
    // 1.20.19 (pedido do usuário): na tela do membro, "Agendados" só com dia
    // marcado; os sem dia (só o mês, ou nada) ficam em "Precisa agendar".
    // `proximos` continua com os dois juntos (tela inicial da Saúde, resumo).
    agendados,
    aAgendar,
    proximos: [...agendados, ...aAgendar],
    historico: ordenados.filter((i) => i.data < hoje).reverse(),
  };
}

// Já aconteceu (histórico): tem dia marcado e o dia passou.
export const jaPassou = (item, hoje) => !item.aAgendar && !!item.data && item.data < hoje;

// Próximos da tela inicial da Saúde (1.20.14, pedido do usuário): só os dos
// próximos 45 dias; "a agendar" sem mês entra (falta marcar), com mês só se o
// mês começa dentro da janela. O resto fica na tela de cada membro.
export const DIAS_PROXIMOS = 45;
export const proximosDaJanela = (proximos, hoje, dias = DIAS_PROXIMOS) =>
  proximos.filter((i) => (i.aAgendar && !i.data) || (i.data && diasAte(i.data, hoje) <= dias));

// Só os de membros que existem (o de um membro excluído não aparece).
export const deMembrosExistentes = (itens, membros) => {
  const ids = new Set(membros.map((m) => m.id));
  return itens.filter((i) => ids.has(i.membroId));
};

export const doMembro = (itens, membroId) => itens.filter((i) => i.membroId === membroId);

// "Hoje às 14:30", "Amanhã", "03/12", "03/12/2027" (outro ano).
export function textoQuando(item, hoje) {
  if (item.aAgendar) return item.data ? `${textoMes(item.data.slice(0, 7), hoje)} · a agendar` : 'A agendar';
  const dias = diasAte(item.data, hoje);
  const [a, m, d] = item.data.split('-');
  let texto;
  if (dias === 0) texto = 'Hoje';
  else if (dias === 1) texto = 'Amanhã';
  else if (dias === -1) texto = 'Ontem';
  else texto = a === hoje.slice(0, 4) ? `${d}/${m}` : `${d}/${m}/${a}`;
  return item.hora ? `${texto} às ${item.hora}` : texto;
}

// Linha do card do membro na tela Saúde.
export function resumoDoMembro(itens, membroId, hoje) {
  const { proximos } = separarProximosEHistorico(doMembro(itens, membroId), hoje);
  if (proximos.length === 0) return 'Nada agendado';
  const proximo = proximos[0];
  const quando = textoQuando({ ...proximo, hora: null }, hoje);
  return `Próximo: ${proximo.titulo} · ${minusculaNoMeio(quando)}`;
}
// "Hoje"/"Amanhã" em minúscula no meio da frase; data fica como está.
const minusculaNoMeio = (texto) => (/^[A-Z][a-z]/.test(texto) ? texto.toLowerCase() : texto);

// Hora completa e possível (00:00 a 23:59).
export function horaValida(hora) {
  const m = /^(\d{2}):(\d{2})$/.exec(hora || '');
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
}

// ---------- Especialidades (1.19.3, 2026-11-26) ----------
// Consulta: `especialidade` (id da lista em data/especialidades.js ou 'outra')
// + `motivo` (texto livre, opcional). `titulo` continua salvo — é o nome da
// especialidade (ou o texto de "Outra") — e é o que listas, calendário e
// Finanças mostram. Exame: só `titulo` (texto livre).
// Consultas antigas (só texto) são reconhecidas pelo nome na hora de mostrar
// (`especialidadeDoItem`), sem regravar nada.

export const especialidadePorId = (id) => ESPECIALIDADES.find((e) => e.id === id) || null;

const escaparRegex = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Texto livre → id da especialidade (palavra inteira, sem acento; o sinônimo
// mais comprido ganha: "cirurgia plástica" é Cirurgião plástico, não geral).
export function reconhecerEspecialidade(texto) {
  const t = semAcento(texto);
  if (!t) return null;
  let melhor = null;
  ESPECIALIDADES.forEach((e) =>
    e.sinonimos.forEach((s) => {
      if (new RegExp(`(^|[^a-z])${escaparRegex(s)}([^a-z]|$)`).test(t) && (!melhor || s.length > melhor.tamanho)) {
        melhor = { id: e.id, tamanho: s.length };
      }
    })
  );
  return melhor?.id || null;
}

// Especialidade de uma consulta (salva ou reconhecida pelo nome); 'outra'
// quando não reconhece; null para exame.
export function especialidadeDoItem(item) {
  if (!item || item.tipo === 'exame') return null;
  if (item.especialidade && (item.especialidade === ESPECIALIDADE_OUTRA || especialidadePorId(item.especialidade))) {
    return item.especialidade;
  }
  return reconhecerEspecialidade(item.titulo) || ESPECIALIDADE_OUTRA;
}

// Campos do formulário de agendamento para uma consulta já salva: as antigas
// reconhecidas guardam o texto original no motivo (se era mais que o nome).
export function especialidadeParaFormulario(item) {
  const id = especialidadeDoItem(item);
  if (!id) return { especialidade: null, outra: '', motivo: '' };
  if (id === ESPECIALIDADE_OUTRA) return { especialidade: id, outra: item.titulo || '', motivo: item.motivo || '' };
  if (item.especialidade) return { especialidade: id, outra: '', motivo: item.motivo || '' };
  const esp = especialidadePorId(id);
  const soONome = [semAcento(esp.rotulo), ...esp.sinonimos].includes(semAcento(item.titulo));
  return { especialidade: id, outra: '', motivo: soONome ? '' : item.titulo || '' };
}

// titulo/especialidade/motivo a salvar. Sem `especialidade` no formulário
// (exame, ou chamada antiga) vale o `titulo` digitado.
function tituloEEspecialidade(form) {
  const texto = (v) => (v || '').trim() || null;
  if (tipoSaude(form.tipo).id === 'exame') {
    // 1.19.7: exames escolhidos na lista (um ou vários) → título montado.
    const exames = limparExames(form.exames);
    if (exames.length > 0) return { titulo: tituloDosExames(exames), exames, especialidade: null, motivo: null };
    return { titulo: (form.titulo || '').trim(), exames: null, especialidade: null, motivo: null };
  }
  if (!form.especialidade) {
    return { titulo: (form.titulo || '').trim(), especialidade: null, motivo: null };
  }
  const esp = especialidadePorId(form.especialidade);
  return esp
    ? { titulo: esp.rotulo, especialidade: esp.id, motivo: texto(form.motivo) }
    : { titulo: (form.outra || '').trim(), especialidade: ESPECIALIDADE_OUTRA, motivo: texto(form.motivo) };
}

// Lista para escolher, já filtrada pela busca (nome ou sinônimo, sem acento),
// em grupos: [{ grupo, rotulo, itens }]. "Outra" fica sempre no fim.
export function buscarEspecialidades(busca) {
  const b = semAcento(busca);
  const passa = (e) => !b || semAcento(e.rotulo).includes(b) || e.sinonimos.some((s) => s.includes(b));
  return GRUPOS_ESPECIALIDADE.map((g) => ({
    ...g,
    itens: ESPECIALIDADES.filter((e) => e.grupo === g.id && passa(e)),
  })).filter((g) => g.itens.length > 0);
}

// ---------- Exames (1.19.7, 2026-11-27) ----------
// Exame: `exames` [{ exame: id da lista (data/exames.js) | null, nome }] —
// um ou vários (laboratório coleta vários numa ida) — e `titulo` montado
// (tituloDosExames), que listas, calendário e Finanças mostram. Exames
// antigos (só texto) viram um item com o nome digitado (examesDoItem).

export const exameDoId = (id) => EXAMES.find((x) => x.id === id) || null;

// Texto → id do exame só quando é exatamente o nome ou um sinônimo ("HMG",
// "rx"). Texto com mais coisa ("hemograma e glicemia") fica como digitado.
export function reconhecerExame(texto) {
  const t = semAcento(texto);
  if (!t) return null;
  const achado = EXAMES.find((x) => semAcento(x.rotulo) === t || x.sinonimos.includes(t));
  return achado?.id || null;
}

// Coletado no laboratório (sangue, urina, fezes) — os pedidos juntos viram um item só.
export function ehLaboratorio(e) {
  const x = exameDoId(e?.exame) || exameDoId(reconhecerExame(e?.nome));
  return !!x && !!GRUPOS_EXAME.find((g) => g.id === x.grupo)?.laboratorio;
}

// Lista limpa: id válido ou null, nome sem espaços; sem repetidos.
export function limparExames(lista) {
  const vistos = new Set();
  return (lista || [])
    .map((e) => {
      const x = exameDoId(e?.exame);
      const nome = x ? x.rotulo : (e?.nome || '').trim();
      return nome ? { exame: x ? x.id : null, nome } : null;
    })
    .filter((e) => e && !vistos.has(semAcento(e.nome)) && vistos.add(semAcento(e.nome)));
}

// "Hemograma"; vários do laboratório: "Exames de laboratório"; misturados:
// "Raio-X e mais 2".
export function tituloDosExames(lista) {
  const exames = limparExames(lista);
  if (exames.length === 0) return '';
  if (exames.length === 1) return exames[0].nome;
  if (exames.every(ehLaboratorio)) return 'Exames de laboratório';
  return `${exames[0].nome} e mais ${exames.length - 1}`;
}

// Exames de um item salvo (os antigos, só com título, viram um exame).
export function examesDoItem(item) {
  if (!item || item.tipo !== 'exame') return [];
  if (Array.isArray(item.exames) && item.exames.length > 0) return limparExames(item.exames);
  const id = reconhecerExame(item.titulo);
  if (id) return [{ exame: id, nome: exameDoId(id).rotulo }];
  return (item.titulo || '').trim() ? [{ exame: null, nome: item.titulo.trim() }] : [];
}

// Nomes para mostrar embaixo do título quando são vários.
export const textoDosExames = (item) => {
  const exames = examesDoItem(item);
  return exames.length > 1 ? exames.map((e) => e.nome).join(', ') : null;
};

// Lista para escolher, filtrada pela busca (nome ou sinônimo, sem acento),
// em grupos: [{ id, rotulo, itens }].
export function buscarExames(busca) {
  const b = semAcento(busca);
  const passa = (x) => !b || semAcento(x.rotulo).includes(b) || x.sinonimos.some((s) => s.includes(b));
  return GRUPOS_EXAME.map((g) => ({ ...g, itens: EXAMES.filter((x) => x.grupo === g.id && passa(x)) })).filter(
    (g) => g.itens.length > 0
  );
}

// ---------- Busca rápida (1.20.4, pedido do usuário) ----------
// No lugar da lista inteira aberta: um campo de busca e alguns botões dos mais
// comuns. Busca: lista simples, no máximo `max`; quem começa com o texto vem
// primeiro; sem texto, nada (a tela mostra os comuns).
export const ESPECIALIDADES_COMUNS = ['clinicoGeral', 'pediatra', 'dentista', 'ginecologista', 'oftalmologista', 'dermatologista'];
export const EXAMES_COMUNS = ['hemograma', 'glicemiaJejum', 'colesterol', 'urina1', 'usAbdome', 'raioX'];

// 1.20.12: por último, os que têm todas as palavras digitadas em qualquer
// ordem ("joelho raio x", "raio-x do joelho").
const LIGACOES = ['de', 'da', 'do', 'das', 'dos', 'e'];
const palavras = (t) =>
  semAcento(t)
    .replace(/[-/(),.]/g, ' ')
    .split(/\s+/)
    .filter((p) => p && !LIGACOES.includes(p));
function buscaRapida(lista, busca, max) {
  const b = semAcento(busca);
  if (!b) return [];
  const digitadas = palavras(b);
  const comeca = [];
  const contem = [];
  const todasAsPalavras = [];
  lista.forEach((x) => {
    const nome = semAcento(x.rotulo);
    if (nome.startsWith(b) || x.sinonimos.some((s) => s.startsWith(b))) comeca.push(x);
    else if (nome.includes(b) || x.sinonimos.some((s) => s.includes(b))) contem.push(x);
    else if (digitadas.length) {
      const doItem = palavras([x.rotulo, ...x.sinonimos].join(' '));
      if (digitadas.every((d) => doItem.some((p) => p.startsWith(d)))) todasAsPalavras.push(x);
    }
  });
  return [...comeca, ...contem, ...todasAsPalavras].slice(0, max);
}
export const buscaRapidaEspecialidades = (busca, max = 8) => buscaRapida(ESPECIALIDADES, busca, max);
// Exames: até 40 — "raio x" mostra todas as regiões (1.20.12).
export const buscaRapidaExames = (busca, max = 40) => buscaRapida(EXAMES, busca, max);

// Novo exame escolhido (com id — no "Como foi" cada pedido tem o seu).
export const exameEscolhido = (exameId, nome) => {
  const x = exameDoId(exameId);
  return { id: idNovo(), exame: x ? x.id : null, nome: x ? x.rotulo : (nome || '').trim(), itemId: null };
};

// Pode salvar o nome: exame com texto; consulta com especialidade (e texto, se "Outra").
export function nomeCompleto(form) {
  if (tipoSaude(form.tipo).id === 'exame') return limparExames(form.exames).length > 0 || !!(form.titulo || '').trim();
  if (!form.especialidade) return false;
  return form.especialidade !== ESPECIALIDADE_OUTRA || !!(form.outra || '').trim();
}

// O que o "Como foi" pede a mais (data/especialidades.js → `campos`).
// Pré-natal: peso, pressão, altura uterina e batimentos do bebê. Cabeça só
// até 3 anos. `extraMedidas`: a pessoa tocou em "+ Registrar peso e altura".
export function camposDaConsulta(item, { idadeMeses = null, extraMedidas = false } = {}) {
  const lista = new Set(especialidadePorId(especialidadeDoItem(item))?.campos || []);
  const c = {
    peso: lista.has('medidas') || extraMedidas,
    altura: lista.has('medidas') || extraMedidas,
    perimetroCefalico: false,
    cintura: lista.has('cintura'),
    gordura: lista.has('gordura'),
    pressao: lista.has('pressao'),
    frequencia: lista.has('frequencia'),
    saturacao: lista.has('saturacao'),
    glicemia: lista.has('glicemia'),
    grau: lista.has('grau'),
    alturaUterina: false,
    bcf: false,
  };
  if (item?.preNatal) Object.assign(c, { peso: true, pressao: true, alturaUterina: true, bcf: true });
  c.perimetroCefalico = (c.peso || c.altura) && idadeMeses !== null && idadeMeses < 36;
  c.algumaMedida = c.peso || c.altura;
  return c;
}

// O que vai para o Firestore a partir do formulário (data dd-mm-aaaa da
// roleta → ISO; campos vazios viram null, nunca undefined).
export function dadosParaSalvar(form, membroId) {
  const texto = (v) => (v || '').trim() || null;
  const atendimento = ATENDIMENTOS[form.atendimento] ? form.atendimento : 'particular';
  return {
    membroId,
    tipo: tipoSaude(form.tipo).id,
    ...tituloEEspecialidade(form),
    // A agendar (1.19.2): sem dia marcado — guarda o mês (1º dia) ou nada.
    data: form.aAgendar ? form.dataAgendar || null : normalizarParaISO(form.data),
    aAgendar: !!form.aAgendar,
    hora: !form.aAgendar && horaValida(form.hora) ? form.hora : null,
    profissional: texto(form.profissional),
    local: texto(form.local),
    observacoes: texto(form.observacoes),
    atendimento,
    // Pré-natal (1.19.0): consulta/exame da gestação registrada na Ficha.
    preNatal: !!form.preNatal,
    gestacaoId: form.preNatal ? form.gestacaoId || null : null,
    // Só o particular tem valor (no plano/SUS o campo nem aparece).
    valor: atendimento === 'particular' && Number(form.valor) > 0 ? Number(form.valor) : null,
    // Lembretes só desta consulta (1.22.3; já limpos pelo formulário) ou
    // null = os da conta. "A agendar" não tem aviso.
    lembretes: !form.aAgendar && Array.isArray(form.lembretes) ? form.lembretes : null,
  };
}

// Valor informado e ainda sem resposta sobre Finanças → perguntar.
// (`financas`: 'gasto' | 'cartao' | 'nao' depois que a pessoa respondeu.)
// 1.19.5 (pedido do usuário): o gasto só nasce quando a consulta ACONTECEU —
// depois do "Fui" (comparecimento 'foi') ou ao salvar uma de hoje / que já
// passou. Agendar no futuro não pergunta (remarcar ou cancelar não deixa
// lançamento errado em Finanças); cancelada / não fui nunca pergunta.
export const devePerguntarGasto = (item, hoje) => {
  if (!(Number(item?.valor) > 0) || item?.financas) return false;
  if (item.comparecimento === 'cancelada' || item.comparecimento === 'naoFoi') return false;
  if (item.comparecimento === 'foi') return true;
  return !item.aAgendar && !!item.data && !!hoje && item.data <= hoje;
};

// Descrição do lançamento em Finanças: "Consulta Pediatra - Léo".
export const descricaoDoGasto = (item, nomeMembro) =>
  `${tipoSaude(item.tipo).rotulo} ${item.titulo}${nomeMembro ? ` - ${nomeMembro}` : ''}`;

// Vínculo com o lançamento criado em Finanças (2026-11-25), guardado na
// consulta em `financasRef`:
//   gasto:  { tipo: 'gasto', id }
//   cartão: { tipo: 'cartao', idCompra, parcelaId, parcelas }
// Consultas registradas antes disso só têm `financas` (sem vínculo) e não
// sincronizam.
//
// Editou a consulta → o que muda no lançamento. Só o que mudou na consulta é
// levado (não sobrescreve à toa o que a pessoa ajustou em Finanças):
//   - nome/tipo → descrição (gasto e cartão, todas as parcelas);
//   - valor → gasto e cartão à vista (1x); parcelado fica em `pendente`;
//   - data → vencimento do gasto (e o mês dele); no cartão fica em `pendente`
//     (mudar a data da compra mexe na fatura de cada parcela).
// Valor apagado (vazio) não zera o lançamento.
// Retorna null se não há vínculo ou nada a levar.
export function mudancasParaFinancas(antes, depois, nomeMembro) {
  const ref = antes?.financasRef;
  if (!ref) return null;
  const campos = {};
  const pendente = [];
  if (antes.titulo !== depois.titulo || antes.tipo !== depois.tipo) {
    campos.descricao = descricaoDoGasto(depois, nomeMembro);
  }
  const valorMudou = Number(depois.valor) > 0 && Number(depois.valor) !== Number(antes.valor);
  const dataMudou = !!depois.data && depois.data !== antes.data;

  if (ref.tipo === 'gasto') {
    if (valorMudou) campos.valor = Number(depois.valor);
    if (dataMudou) {
      const [ano, mes] = depois.data.split('-').map(Number);
      Object.assign(campos, { dataVencimento: depois.data, mes, ano });
    }
  } else {
    if (valorMudou) {
      if ((ref.parcelas || 1) === 1) campos.valor = Number(depois.valor);
      else pendente.push('valor');
    }
    if (dataMudou) pendente.push('data');
  }

  if (Object.keys(campos).length === 0 && pendente.length === 0) return null;
  return { ref, campos, pendente };
}

// ---------- Ficha e primeiro acesso (2026-11-25) ----------
// users/{uid}/fichasSaude/{membroId} — id do documento = id do membro.
//   temPlano: boolean; plano: { operadora, nome, carteirinha } | null;
//   respondidoEm: quando passou pelo primeiro acesso.
// A data de nascimento fica no próprio membro (`dataNascimento`, ISO), porque
// define a ordem dos membros no app todo. Com data = acompanhamento completo
// (vacinas pela idade); sem data = só registrar (escolha do usuário).

// Versão do texto de consentimento: mudou o texto, sobe o número e todos
// confirmam de novo.
export const VERSAO_CONSENTIMENTO_SAUDE = 1;

export const consentiuSaude = (profile) =>
  (profile?.consentimentoSaude?.versao || 0) >= VERSAO_CONSENTIMENTO_SAUDE;

// Membros ativos que ainda não passaram pelo primeiro acesso (sem ficha).
export const membrosSemFicha = (membros, fichas) => {
  // Respondeu = passou pelo primeiro acesso ou salvou a ficha (`respondidoEm`).
  // Só existir o documento não basta: registrar a gestação também o cria.
  const respondidos = new Set(fichas.filter((f) => f.respondidoEm).map((f) => f.id));
  return membros.filter((m) => m.ativo !== false && !respondidos.has(m.id));
};

// Tem plano mas os dados dele ainda não foram preenchidos.
export const planoPendente = (ficha) =>
  !!ficha?.temPlano && !(ficha.plano?.operadora || '').trim();

// Bolinha na aba Ficha e no card do membro: ainda não respondeu se tem plano
// (sem ficha — ex.: cadastrado depois do primeiro acesso) ou tem plano sem os
// dados. Data de nascimento em branco não conta: é escolha ("só registrar").
export const fichaPendente = (ficha) => !ficha?.respondidoEm || planoPendente(ficha);

// Idade em anos completos ("2026-11-25" → número), ou null sem data.
export function idade(dataNascimento, hoje) {
  if (!dataNascimento) return null;
  const [a, m, d] = dataNascimento.split('-').map(Number);
  const [ha, hm, hd] = hoje.split('-').map(Number);
  return ha - a - (hm < m || (hm === m && hd < d) ? 1 : 0);
}

export function textoIdade(dataNascimento, hoje) {
  const anos = idade(dataNascimento, hoje);
  if (anos === null) return null;
  if (anos < 1) return 'Menos de 1 ano';
  return anos === 1 ? '1 ano' : `${anos} anos`;
}

// Plano limpo para salvar (campos vazios viram null; sem operadora = null).
export function planoParaSalvar(plano) {
  const texto = (v) => (v || '').trim() || null;
  const limpo = { operadora: texto(plano?.operadora), nome: texto(plano?.nome), carteirinha: texto(plano?.carteirinha) };
  return limpo.operadora || limpo.nome || limpo.carteirinha ? limpo : null;
}

// Bolinha no card Saúde da tela inicial (2026-11-25, decisão do usuário: não
// pode virar aviso eterno). "Assinatura" das pendências de agora: sem
// consentimento, membro sem ficha, plano sem dados. Entrar no módulo guarda a
// assinatura no perfil (`saudeAvisoVisto`) e a bolinha da tela inicial some;
// ela só volta se surgir pendência NOVA (ex.: membro cadastrado depois).
// Dentro do módulo (card do membro, aba Ficha), a bolinha fica até preencher.
export function assinaturaPendenciasSaude(membros, fichas, consentiu) {
  if (!consentiu) return 'consentimento';
  return membros
    .filter((m) => m.ativo !== false)
    .map((m) => {
      const ficha = fichas.find((f) => f.id === m.id) || null;
      if (!ficha?.respondidoEm) return `${m.id}:ficha`;
      return planoPendente(ficha) ? `${m.id}:plano` : null;
    })
    .filter(Boolean)
    .sort()
    .join(',');
}

export const avisoSaudeNovo = (assinatura, profile) => !!assinatura && assinatura !== (profile?.saudeAvisoVisto || '');

// ---------- Calendário da saúde (1b, 2026-11-25) ----------
// Consultas e exames de um mês, por dia: { 'yyyy-mm-dd': { itens, agendado } }.
// Só de membros ativos (arquivados e excluídos ficam de fora); `membroId`
// filtra uma pessoa só (null = todos). `agendado`: o dia é hoje ou depois
// (fundo azul); senão, já passou (ponto cinza). Dentro do dia: hora → nome.
export function agendaSaudeDoMes(itens, membros, ano, mes, hoje, membroId = null) {
  const ativos = new Set(membros.filter((m) => m.ativo !== false).map((m) => m.id));
  const prefixo = `${ano}-${String(mes).padStart(2, '0')}-`;
  const dias = {};
  itens
    .filter(
      (i) => !i.aAgendar && i.data?.startsWith(prefixo) && ativos.has(i.membroId) && (!membroId || i.membroId === membroId)
    )
    .sort(compararCrescente)
    .forEach((i) => {
      if (!dias[i.data]) dias[i.data] = { itens: [], agendado: i.data >= hoje };
      dias[i.data].itens.push(i);
    });
  return dias;
}

// ---------- Gestação (1.19.0) ----------
// Na ficha: `gestacao: { id, dpp (data prevista do parto), ativa, inicio,
// encerradaEm }`. A seção aparece para quem tem 10 anos ou mais, ou não tem
// data de nascimento (o app não guarda sexo — texto neutro).
export const podeTerGestacao = (dataNascimento, hoje, sexo = null) => {
  if (sexo === 'masculino') return false;
  const anos = idade(dataNascimento, hoje);
  return anos === null || anos >= 10;
};

// Data de nascimento depois de hoje (1.21.1): o app recusa. Uma pessoa
// colocou a data prevista do parto como a dela e sumiu da lista "Quem está
// grávida?" sem saber por quê (2026-12-08).
export const nascimentoNoFuturo = (dataNascimento, hoje) => !!dataNascimento && dataNascimento > hoje;
export const AVISO_NASCIMENTO_FUTURO =
  'Essa data é depois de hoje. Coloque o dia em que a pessoa nasceu. A data prevista do parto vai na Gestação.';

// Por que alguém não aparece em "Quem está grávida?" (1.21.1) — null = aparece.
// Mesmas regras de podeTerGestacao. Arquivado só entra se, fora isso,
// apareceria (não lista quem saiu da família e nem poderia ser escolhido).
const dataBR = (iso) => iso.split('-').reverse().join('/');
export function motivoForaDaGestacao(membro, hoje) {
  const { dataNascimento, sexo } = membro;
  const pode = podeTerGestacao(dataNascimento, hoje, sexo);
  if (membro.ativo === false) return pode ? 'Está arquivado em Membros.' : null;
  if (!pode) {
    if (sexo === 'masculino') return 'Está com sexo masculino no cadastro.';
    if (nascimentoNoFuturo(dataNascimento, hoje)) return `A data de nascimento (${dataBR(dataNascimento)}) é depois de hoje.`;
    const anos = idade(dataNascimento, hoje);
    const tem = anos < 1 ? 'menos de 1 ano' : anos === 1 ? '1 ano' : `${anos} anos`;
    return `Pela data de nascimento (${dataBR(dataNascimento)}), tem ${tem}.`;
  }
  return null;
}

// Membros fora da lista, com o motivo: [{ membro, motivo }].
export const foraDaGestacao = (membros, hoje) =>
  membros.map((membro) => ({ membro, motivo: motivoForaDaGestacao(membro, hoje) })).filter((x) => x.motivo);

// Sexo do membro (1.19.4, decisão do usuário): para todos, opcional, com
// "Prefiro não informar". Fica no membro (como a data de nascimento). Usado
// nas curvas de crescimento (diferentes para meninos e meninas) e na opção
// de gestação.
export const SEXOS = [
  { id: 'feminino', rotulo: 'Feminino' },
  { id: 'masculino', rotulo: 'Masculino' },
  { id: 'naoInformar', rotulo: 'Prefiro não informar' },
];
export const sexoValido = (sexo) => (SEXOS.some((x) => x.id === sexo) ? sexo : null);

export const novaGestacao = (dpp, hoje) => ({
  id: `${Date.now().toString(36)}`,
  dpp,
  ativa: true,
  inicio: hoje,
  encerradaEm: null,
});

export const preNatalDaGestacao = (itens, gestacaoId) => itens.filter((i) => i.preNatal && i.gestacaoId === gestacaoId);

// ---------- Ficha completa (1.19.1, 2026-11-26) ----------
// Na ficha (fichasSaude/{membroId}), além de plano e gestação:
//   tipoSanguineo: 'A+'...'O-' | 'naoSei' | null
//   alergias: [{ id, nome, tipo: 'remedio'|'alimento'|'outro', reacao|null }]
//   semAlergias: boolean ("Sem alergias conhecidas")
//   condicoes: [{ id, nome }]            — diabetes, asma...
//   remedios: [{ id, nome, uso|null, consultaId|null }] — uso contínuo; a
//             consulta (1.19.2) acrescenta aqui sozinha (regra do usuário:
//             um lugar só para mexer)
//   contatos: [{ id, nome, telefone|null, relacao|null }] — contatos de
//             emergência (1.20.2; antes `contato: { nome, telefone,
//             parentesco }`, um só — lido por contatosDaFicha e apagado ao salvar)
//   medico: { nome, especialidade, telefone } | null
//   outrasInfos: string | null
export const TIPOS_SANGUINEOS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const TIPOS_ALERGIA = [
  { id: 'remedio', rotulo: 'Remédio' },
  { id: 'alimento', rotulo: 'Alimento' },
  { id: 'outro', rotulo: 'Outro' },
];

const textoOuNull = (v) => (v || '').trim() || null;
const idNovo = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Lista do formulário → o que vai para o Firestore: sem itens vazios, sem
// espaços sobrando, sempre com id.
function listaLimpa(lista, campos) {
  return (lista || [])
    .map((item) => {
      const limpo = { id: item.id || idNovo() };
      campos.forEach((c) => {
        limpo[c] = typeof item[c] === 'string' ? textoOuNull(item[c]) : item[c] ?? null;
      });
      return limpo;
    })
    .filter((item) => item.nome);
}

function objetoOuNull(obj, campos) {
  const limpo = {};
  campos.forEach((c) => (limpo[c] = textoOuNull(obj?.[c])));
  return Object.values(limpo).some(Boolean) ? limpo : null;
}

// Campos da ficha completa, prontos para salvar (merge na ficha).
export function fichaCompletaParaSalvar(form) {
  const alergias = listaLimpa(form.alergias, ['nome', 'tipo', 'reacao']).map((a) => ({ ...a, tipo: a.tipo || 'outro' }));
  return {
    tipoSanguineo: TIPOS_SANGUINEOS.includes(form.tipoSanguineo) || form.tipoSanguineo === 'naoSei' ? form.tipoSanguineo : null,
    alergias,
    // Com alergia na lista, "sem alergias" não vale.
    semAlergias: alergias.length === 0 && !!form.semAlergias,
    condicoes: listaLimpa(form.condicoes, ['nome']),
    remedios: listaLimpa(form.remedios, ['nome', 'uso', 'consultaId']),
    contatos: listaLimpa(form.contatos, ['nome', 'telefone', 'relacao']),
    contato: null, // formato antigo (até 1.20.1): já está em `contatos`
    medico: objetoOuNull(form.medico, ['nome', 'especialidade', 'telefone']),
    outrasInfos: textoOuNull(form.outrasInfos),
  };
}

// Contatos de emergência da ficha; a ficha antiga (até 1.20.1) tinha um só,
// em `contato`, com `parentesco` — vira o primeiro da lista.
export function contatosDaFicha(ficha) {
  if (Array.isArray(ficha?.contatos)) return ficha.contatos;
  const c = ficha?.contato;
  if (!c || !(c.nome || c.telefone)) return [];
  return [{ id: 'contato', nome: c.nome || '', telefone: c.telefone || null, relacao: c.parentesco || null }];
}

// ---------- Nascimento na ficha (1.20.8, pedido do usuário) ----------
// Para quem não veio pela Gestação ("O bebê nasceu!"). Só criança (< 18 anos).
//   ficha.nascimento: { hora, parto: 'normal'|'cesarea', semanas, dias (0-6,
//                       1.20.10), apgar1, apgar5, maternidade } | null
//   Medidas: em ficha.medicoes, com id `nasc-<data>` — o mesmo do "O bebê
//   nasceu!", então entram nas curvas e nunca duplicam.
export const PARTOS = [
  { id: 'normal', rotulo: 'Normal' },
  { id: 'cesarea', rotulo: 'Cesárea' },
];
export const IDADE_MAXIMA_NASCIMENTO = 18 * 12; // meses: a ficha mostra o bloco abaixo disso

const numeroTexto = (v) => (Number.isFinite(v) ? String(v).replace('.', ',') : '');
const inteiroEntre = (v, de, ate) => {
  const n = Number(String(v ?? '').trim());
  return String(v ?? '').trim() !== '' && Number.isInteger(n) && n >= de && n <= ate ? n : null;
};
const positivo = (v) => {
  const n = lerNumero(v);
  return n !== null && n > 0 ? n : null;
};

// A medição do dia do nascimento: a do "O bebê nasceu!" (id) ou uma avulsa
// com a mesma data.
export function medicaoDoNascimento(ficha, dataNascimento) {
  if (!dataNascimento) return null;
  const lista = ficha?.medicoes || [];
  return lista.find((m) => m.id === `nasc-${dataNascimento}`) || lista.find((m) => m.data === dataNascimento) || null;
}

// Campos do formulário (texto, com vírgula) a partir da ficha.
export function nascimentoParaFormulario(ficha, dataNascimento) {
  const n = ficha?.nascimento || {};
  const m = medicaoDoNascimento(ficha, dataNascimento);
  const t = (v) => (v === null || v === undefined ? '' : String(v));
  return {
    peso: numeroTexto(m?.medidas?.peso),
    comprimento: numeroTexto(m?.medidas?.altura),
    cabeca: numeroTexto(m?.medidas?.perimetroCefalico),
    hora: n.hora || m?.hora || '',
    parto: n.parto || null,
    semanas: n.semanas ? `${n.semanas}+${n.dias || 0}` : '', // "39+3" (roleta)
    apgar1: t(n.apgar1),
    apgar5: t(n.apgar5),
    maternidade: n.maternidade || '',
  };
}

// O que salvar na ficha: { nascimento, medicoes }. As medidas vão para a
// medição do dia do nascimento (criada, trocada ou, se ficou vazia, tirada);
// as outras medidas daquele registro ficam como estavam.
export function nascimentoParaSalvar(form, dataNascimento, ficha) {
  const [textoSem, textoDias] = String(form.semanas ?? '').split('+');
  const semanas = inteiroEntre(textoSem, 20, 45);
  const nascimento = {
    hora: form.hora || null,
    parto: PARTOS.some((p) => p.id === form.parto) ? form.parto : null,
    semanas,
    dias: semanas === null ? null : inteiroEntre(textoDias, 0, 6) ?? 0,
    apgar1: inteiroEntre(form.apgar1, 0, 10),
    apgar5: inteiroEntre(form.apgar5, 0, 10),
    maternidade: textoOuNull(form.maternidade),
  };
  const temAlgo = Object.entries(nascimento).some(([k, v]) => k !== 'dias' && v !== null);

  const atual = medicaoDoNascimento(ficha, dataNascimento);
  const outras = (ficha?.medicoes || []).filter((m) => m !== atual);
  const { peso: _p, altura: _a, perimetroCefalico: _c, ...outrasMedidas } = atual?.medidas || {};
  const novas = { peso: positivo(form.peso), altura: positivo(form.comprimento), perimetroCefalico: positivo(form.cabeca) };
  const medidas = { ...outrasMedidas };
  Object.entries(novas).forEach(([k, v]) => {
    if (v !== null) medidas[k] = v;
  });
  const medicoes = Object.keys(medidas).length
    ? [
        ...outras,
        { ...(atual || {}), id: atual?.id || `nasc-${dataNascimento}`, data: dataNascimento, hora: nascimento.hora || atual?.hora || null, medidas },
      ].sort((a, b) => b.data.localeCompare(a.data))
    : outras;

  return { nascimento: temAlgo ? nascimento : null, medicoes };
}

// "39+3" (ou 39 e 3) → "39 semanas e 3 dias".
export function textoSemanas(semanas, dias) {
  let s = semanas;
  let d = dias;
  if (typeof semanas === 'string') [s, d] = semanas.split('+').map(Number);
  if (!s) return '';
  return d ? `${s} semanas e ${d} ${d === 1 ? 'dia' : 'dias'}` : `${s} semanas`;
}

// "Parto normal · 39 semanas e 3 dias · Apgar 8/9 · às 14:37 · X" (resumo da ficha).
export function textoNascimento(nascimento) {
  if (!nascimento) return '';
  const { hora, parto, semanas, dias, apgar1, apgar5, maternidade } = nascimento;
  const apgar = apgar1 !== null && apgar1 !== undefined ? `Apgar ${apgar1}${apgar5 !== null && apgar5 !== undefined ? `/${apgar5}` : ''}` : null;
  return [
    PARTOS.find((p) => p.id === parto)?.rotulo && `Parto ${PARTOS.find((p) => p.id === parto).rotulo.toLowerCase()}`,
    textoSemanas(semanas, dias),
    apgar,
    hora && `às ${hora}`,
    maternidade,
  ]
    .filter(Boolean)
    .join(' · ');
}

// Telefone para discar (só números e o + do começo).
export const telefoneParaDiscar = (telefone) => {
  const t = (telefone || '').trim();
  return (t.startsWith('+') ? '+' : '') + t.replace(/\D/g, '');
};

// ---------- Como foi a consulta (1.19.2, 2026-11-26) ----------
// Na consulta/exame (consultasExames), depois que aconteceu:
//   comparecimento: 'foi' | 'naoFoi' | 'cancelada' | null — confirmado ao
//            tocar na consulta (ConfirmarComparecimentoModal)
//   anotacoes: o que foi dito (no exame, o resultado)
//   tarefas: [{ id, texto, feita }] — recomendações (o que fazer)
//   sinais: { pressaoSistolica, pressaoDiastolica (mmHg), frequencia (bpm),
//            saturacao (%), glicemia (mg/dL), alturaUterina (cm), bcf (bpm) } | null
//   grau: { od: { esferico, cilindrico, eixo }, oe: {...}, adicao } | null
//   medidas: { peso (kg), altura (cm), perimetroCefalico, cintura (cm), gordura (%) } | null — a
//            consulta é o lugar único das medidas (regra do usuário);
//            o histórico sai das consultas (medidasDoMembro)
//   remediosReceitados: [{ id, nome, uso, duracao, continuo }] — uso
//            contínuo vai sozinho para a Ficha (regra do usuário)
//   examesPedidos: [{ id, nome, exame, itemId }] — viram exames "a agendar"
//     (os de laboratório juntos num item só — 1.19.7; `exame`: id da lista)
//   retorno: { mes: 'aaaa-mm', itemId } | null — vira uma consulta "a agendar"
// Itens "a agendar": `aAgendar: true`, `data` = 1º dia do mês ou null,
// `origemId` = a consulta que pediu.

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

// "aaaa-mm" → "Abril" (ano de hoje) ou "Abril de 2027".
export function textoMes(anoMes, hoje) {
  const [a, m] = anoMes.split('-');
  const nome = MESES[Number(m) - 1];
  return a === hoje.slice(0, 4) ? nome : `${nome} de ${a}`;
}

// O mês "aaaa-mm" daqui a `n` meses (retorno: 1 mês, 6 meses, 2 anos...).
export function mesesDepois(hoje, n) {
  const [a, m] = hoje.split('-').map(Number);
  const total = m - 1 + n;
  return `${a + Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

// Grau dos óculos: aceita negativo e zero ("-2,50", "+1", "0"); vazio → null.
export function numeroDoGrau(texto) {
  const t = String(texto ?? '')
    .trim()
    .replace(/[−–]/g, '-')
    .replace(',', '.')
    .replace(/^\+/, '');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// Pressão: "12" (como se fala, "12 por 8") vira 120; "120" fica.
const valorDaPressao = (texto) => {
  const n = numeroDecimal(texto);
  if (!n) return null;
  return n < 30 ? Math.round(n * 10) : Math.round(n);
};

const semVazios = (obj) => (Object.values(obj).some((v) => v !== null) ? obj : null);

function sinaisParaSalvar(entrada) {
  const s = entrada || {}; // null: o "Como foi" de exame não tem sinais
  return semVazios({
    pressaoSistolica: valorDaPressao(s.pressaoSistolica),
    pressaoDiastolica: valorDaPressao(s.pressaoDiastolica),
    frequencia: numeroDecimal(s.frequencia),
    saturacao: numeroDecimal(s.saturacao),
    glicemia: numeroDecimal(s.glicemia),
    alturaUterina: numeroDecimal(s.alturaUterina),
    bcf: numeroDecimal(s.bcf),
  });
}

function grauParaSalvar(entrada) {
  const g = entrada || {}; // null: especialidade sem grau
  const olho = (o) => {
    o = o || {};
    const eixo = numeroDoGrau(o.eixo);
    return semVazios({
      esferico: numeroDoGrau(o.esferico),
      cilindrico: numeroDoGrau(o.cilindrico),
      eixo: eixo === null ? null : Math.min(180, Math.max(0, Math.round(eixo))),
    });
  };
  const od = olho(g.od);
  const oe = olho(g.oe);
  const adicao = numeroDoGrau(g.adicao);
  return od || oe || adicao !== null ? { od, oe, adicao } : null;
}

// "12,4" / "12.4" → 12.4; vazio ou inválido → null.
export function numeroDecimal(texto) {
  const t = String(texto ?? '')
    .trim()
    .replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Medidas, sinais e grau digitados (texto, com vírgula) → números ou null.
// Usado no "Como foi" e no registro avulso (Adicionar medida).
export function valoresParaSalvar(form) {
  const m = form.medidas || {};
  return {
    medidas: semVazios({
      peso: numeroDecimal(m.peso),
      altura: numeroDecimal(m.altura),
      perimetroCefalico: numeroDecimal(m.perimetroCefalico),
      cintura: numeroDecimal(m.cintura),
      gordura: numeroDecimal(m.gordura),
    }),
    sinais: sinaisParaSalvar(form.sinais),
    grau: grauParaSalvar(form.grau),
  };
}

// Registro avulso (1.19.4 — ficha.medicoes): data da roleta (dd-mm-aaaa),
// hora opcional, observação. null se não tem nenhum valor.
export function medicaoParaSalvar(form) {
  const valores = valoresParaSalvar(form);
  if (!valores.medidas && !valores.sinais && !valores.grau) return null;
  return {
    id: form.id || idNovo(),
    data: normalizarParaISO(form.data),
    hora: horaValida(form.hora) ? form.hora : null,
    ...valores,
    observacao: (form.observacao || '').trim() || null,
  };
}

// Formulário "Como foi" → o que vai para a consulta.
export function comoFoiParaSalvar(form) {
  const texto = (v) => (v || '').trim() || null;
  const lista = (itens, montar) => (itens || []).map(montar).filter(Boolean);
  return {
    comparecimento: ['foi', 'naoFoi', 'cancelada'].includes(form.comparecimento) ? form.comparecimento : null,
    anotacoes: texto(form.anotacoes),
    tarefas: lista(form.tarefas, (t) => texto(t.texto) && { id: t.id || idNovo(), texto: texto(t.texto), feita: !!t.feita }),
    ...valoresParaSalvar(form),
    remediosReceitados: lista(
      form.remediosReceitados,
      (r) =>
        texto(r.nome) && {
          id: r.id || idNovo(),
          nome: texto(r.nome),
          uso: texto(r.uso),
          duracao: texto(r.duracao),
          continuo: !!r.continuo,
        }
    ),
    examesPedidos: lista(
      form.examesPedidos,
      (e) =>
        texto(e.nome) && {
          id: e.id || idNovo(),
          nome: texto(e.nome),
          exame: exameDoId(e.exame) ? e.exame : null,
          itemId: e.itemId || null,
        }
    ),
    retorno: form.retorno?.mes ? { mes: form.retorno.mes, itemId: form.retorno.itemId || null } : null,
  };
}

// Itens "a agendar" que a consulta ainda precisa criar (retorno e exames sem
// `itemId`). `chave`: 'retorno' ou o id do exame pedido, para guardar o id
// criado de volta na consulta (salvar de novo não duplica).
export function itensACriar(item, comoFoi) {
  const base = {
    membroId: item.membroId,
    hora: null,
    profissional: null,
    local: null,
    observacoes: null,
    valor: null,
    aAgendar: true,
    origemId: item.id,
    preNatal: !!item.preNatal,
    gestacaoId: item.preNatal ? item.gestacaoId || null : null,
    atendimento: item.atendimento || 'particular',
  };
  const criar = [];
  if (comoFoi.retorno && !comoFoi.retorno.itemId) {
    criar.push({
      chave: 'retorno',
      dados: {
        ...base,
        tipo: item.tipo,
        titulo: item.titulo,
        especialidade: especialidadeDoItem(item),
        motivo: 'Retorno',
        data: `${comoFoi.retorno.mes}-01`,
        profissional: item.profissional || null,
        local: item.local || null,
      },
    });
  }
  // 1.19.7: os de laboratório (sangue, urina, fezes) viram UM item — a coleta
  // é numa ida só (decisão do usuário); os outros, um item cada.
  const exame = (lista) => ({
    ...base,
    tipo: 'exame',
    titulo: tituloDosExames(lista),
    exames: limparExames(lista),
    especialidade: null,
    motivo: null,
    data: null,
  });
  const novos = comoFoi.examesPedidos.filter((e) => !e.itemId);
  const laboratorio = novos.filter(ehLaboratorio);
  if (laboratorio.length > 0) criar.push({ chave: CHAVE_LABORATORIO, dados: exame(laboratorio) });
  novos.filter((e) => !ehLaboratorio(e)).forEach((e) => criar.push({ chave: e.id, dados: exame([e]) }));
  return criar;
}
const CHAVE_LABORATORIO = 'laboratorio';

// Guarda na consulta os ids dos itens criados ({ chave: idCriado }).
export function comIdsCriados(comoFoi, criados) {
  return {
    ...comoFoi,
    retorno: comoFoi.retorno ? { ...comoFoi.retorno, itemId: comoFoi.retorno.itemId || criados.retorno || null } : null,
    examesPedidos: comoFoi.examesPedidos.map((e) => ({
      ...e,
      itemId: e.itemId || criados[e.id] || (ehLaboratorio(e) ? criados[CHAVE_LABORATORIO] : null) || null,
    })),
  };
}

const semAcento = (nome) =>
  (nome || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

// Remédios de uso contínuo receitados que ainda não estão na Ficha (mesmo
// nome, sem ligar para maiúsculas/acentos) → entram nela.
export function remediosParaFicha(remediosDaFicha, receitados, consultaId) {
  const naFicha = new Set((remediosDaFicha || []).map((r) => semAcento(r.nome)));
  const adicionados = receitados
    .filter((r) => r.continuo && !naFicha.has(semAcento(r.nome)))
    .map((r) => ({ id: idNovo(), nome: r.nome, uso: r.uso || null, consultaId }));
  return { lista: [...(remediosDaFicha || []), ...adicionados], adicionados };
}

// Chave para comparar consultas: a especialidade (reconhecida nas antigas);
// "Outra" e exame, pelo nome.
const chaveDoItem = (i) => {
  const esp = especialidadeDoItem(i);
  return esp && esp !== ESPECIALIDADE_OUTRA ? `esp:${esp}` : `nome:${semAcento(i.titulo)}`;
};

// A consulta anterior da mesma especialidade (exame: mesmo nome) da mesma pessoa.
export function ultimaVez(itens, item) {
  return (
    itens
      .filter(
        (i) =>
          i.id !== item.id &&
          !i.aAgendar &&
          i.membroId === item.membroId &&
          i.tipo === item.tipo &&
          chaveDoItem(i) === chaveDoItem(item) &&
          i.data &&
          item.data &&
          i.data < item.data
      )
      .sort((a, b) => b.data.localeCompare(a.data))[0] || null
  );
}

// Histórico de medidas de um membro (das consultas), da mais recente para a
// mais antiga.
// 1.19.4: com `ficha`, entram também os registros avulsos (ficha.medicoes).
export const medidasDoMembro = (itens, membroId, ficha = null) =>
  [
    ...itens
      .filter((i) => i.membroId === membroId && i.medidas && i.data && !i.aAgendar)
      .map((i) => ({ data: i.data, consultaId: i.id, ...i.medidas })),
    ...(ficha?.medicoes || []).filter((m) => m.medidas && m.data).map((m) => ({ data: m.data, medicaoId: m.id, ...m.medidas })),
  ].sort((a, b) => b.data.localeCompare(a.data));

// "12,4 kg · 85 cm · PC 46 cm"
export function textoMedidas(m) {
  const num = (n) => String(n).replace('.', ',');
  return [
    m.peso && `${num(m.peso)} kg`,
    m.altura && `${num(m.altura)} cm`,
    m.perimetroCefalico && `PC ${num(m.perimetroCefalico)} cm`,
    m.cintura && `cintura ${num(m.cintura)} cm`,
    m.gordura && `${num(m.gordura)}% de gordura`,
  ]
    .filter(Boolean)
    .join(' · ');
}

// "Pressão 12 por 8 · 72 bpm · ..." (pressão como se fala: 120/80 → 12 por 8)
export function textoSinais(s) {
  if (!s) return '';
  const num = (n) => String(n).replace('.', ',');
  const fala = (n) => num(n / 10);
  return [
    (s.pressaoSistolica || s.pressaoDiastolica) &&
      `Pressão ${s.pressaoSistolica ? fala(s.pressaoSistolica) : '?'} por ${s.pressaoDiastolica ? fala(s.pressaoDiastolica) : '?'}`,
    s.frequencia && `${num(s.frequencia)} bpm`,
    s.saturacao && `saturação ${num(s.saturacao)}%`,
    s.glicemia && `glicemia ${num(s.glicemia)} mg/dL`,
    s.alturaUterina && `altura uterina ${num(s.alturaUterina)} cm`,
    s.bcf && `batimentos do bebê ${num(s.bcf)} bpm`,
  ]
    .filter(Boolean)
    .join(' · ');
}

// "OD -2,50 -0,75 x 180 · OE -2,25 · adição +1,50"
export function textoGrau(g) {
  if (!g) return '';
  const sinal = (n) => (n > 0 ? '+' : '') + n.toFixed(2).replace('.', ',');
  const olho = (rotulo, o) =>
    o &&
    [rotulo, o.esferico !== null && o.esferico !== undefined ? sinal(o.esferico) : null, o.cilindrico ? sinal(o.cilindrico) : null, o.eixo !== null && o.eixo !== undefined && o.cilindrico ? `x ${o.eixo}°` : null]
      .filter(Boolean)
      .join(' ');
  return [olho('OD', g.od), olho('OE', g.oe), g.adicao !== null && g.adicao !== undefined ? `adição ${sinal(g.adicao)}` : null]
    .filter(Boolean)
    .join(' · ');
}

export const tarefasPendentes = (item) => (item.tarefas || []).filter((t) => !t.feita).length;

// Pode registrar "como foi": já tem dia e é hoje ou já passou.
export const podeRegistrarComoFoi = (item, hoje) => !!item && !item.aAgendar && !!item.data && item.data <= hoje;
