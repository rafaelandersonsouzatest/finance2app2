import { normalizarParaISO } from './formatarData';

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
export function separarProximosEHistorico(itens, hoje) {
  const ordenados = [...itens].filter((i) => i.data).sort(compararCrescente);
  return {
    proximos: ordenados.filter((i) => i.data >= hoje),
    historico: ordenados.filter((i) => i.data < hoje).reverse(),
  };
}

// Só os de membros que existem (o de um membro excluído não aparece).
export const deMembrosExistentes = (itens, membros) => {
  const ids = new Set(membros.map((m) => m.id));
  return itens.filter((i) => ids.has(i.membroId));
};

export const doMembro = (itens, membroId) => itens.filter((i) => i.membroId === membroId);

// "Hoje às 14:30", "Amanhã", "03/12", "03/12/2027" (outro ano).
export function textoQuando(item, hoje) {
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

// O que vai para o Firestore a partir do formulário (data dd-mm-aaaa da
// roleta → ISO; campos vazios viram null, nunca undefined).
export function dadosParaSalvar(form, membroId) {
  const texto = (v) => (v || '').trim() || null;
  const atendimento = ATENDIMENTOS[form.atendimento] ? form.atendimento : 'particular';
  return {
    membroId,
    tipo: tipoSaude(form.tipo).id,
    titulo: (form.titulo || '').trim(),
    data: normalizarParaISO(form.data),
    hora: horaValida(form.hora) ? form.hora : null,
    profissional: texto(form.profissional),
    local: texto(form.local),
    observacoes: texto(form.observacoes),
    atendimento,
    // Pré-natal (1.19.0): consulta/exame da gestação registrada na Ficha.
    preNatal: !!form.preNatal,
    gestacaoId: form.preNatal ? form.gestacaoId || null : null,
    // Só o particular tem valor (no plano/SUS o campo nem aparece).
    valor: atendimento === 'particular' && Number(form.valor) > 0 ? Number(form.valor) : null,
  };
}

// Valor informado e ainda sem resposta sobre Finanças → perguntar.
// (`financas`: 'gasto' | 'cartao' | 'nao' depois que a pessoa respondeu.)
export const devePerguntarGasto = (item) => Number(item?.valor) > 0 && !item?.financas;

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
    .filter((i) => i.data?.startsWith(prefixo) && ativos.has(i.membroId) && (!membroId || i.membroId === membroId))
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
export const podeTerGestacao = (dataNascimento, hoje) => {
  const anos = idade(dataNascimento, hoje);
  return anos === null || anos >= 10;
};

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
//   contato: { nome, telefone, parentesco } | null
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
    contato: objetoOuNull(form.contato, ['nome', 'telefone', 'parentesco']),
    medico: objetoOuNull(form.medico, ['nome', 'especialidade', 'telefone']),
    outrasInfos: textoOuNull(form.outrasInfos),
  };
}

// Telefone para discar (só números e o + do começo).
export const telefoneParaDiscar = (telefone) => {
  const t = (telefone || '').trim();
  return (t.startsWith('+') ? '+' : '') + t.replace(/\D/g, '');
};
