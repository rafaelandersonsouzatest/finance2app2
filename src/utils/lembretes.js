import { tipoSaude } from './saude';
import { normalizarParaISO } from './formatarData';
import { vacinasDoMembro, campanhasDaRegiao, idadeEmMeses, dataComMeses, fimDaCampanha } from './vacinas';
import { calendarioDoPais } from '../data/calendarioVacinal';

// Lembretes (1.22.0, Saúde — fase 2): o que avisar e quando, a partir das
// consultas e exames. Só a conta — quem agenda no celular é
// services/notificacoes.js, chamado pelo contexts/LembretesContext.js (hooks/useAgendaDeLembretes.js).
//
// Regras do usuário (2026-12-14): padrão com hora = véspera 19h + 2 h antes;
// sem hora = véspera 19h + no dia 8h; o texto mostra especialidade e nome.
// 1.22.2 (pedido do usuário): os avisos são editáveis na conta (Menu →
// Notificações, `users/{uid}.lembretesSaude`; ausente = padrão).
// Ficam de fora: "a agendar", sem data, já respondida no "Você foi?"
// (cancelada, não foi, foi), de membro arquivado ou excluído, e aviso cuja
// hora já passou.

// Todo aviso da Saúde começa assim — os de Finanças (depois) terão outro
// prefixo, e um não apaga o do outro.
export const PREFIXO_SAUDE = 'saude:';

// O iPhone guarda no máximo 64 avisos agendados por app: ficam os mais
// próximos, e a lista é refeita sempre que o app abre ou algo muda. O espaço
// é dividido (1.24.0, quando entraram os Hábitos): 16 das consultas + 10 das
// contas + 8 das vacinas + 20 dos remédios (utils/remedios.js) + 10 dos
// hábitos (utils/habitos.js) = 64 (até a 1.23 eram 20 + 10 + 10 + 24). Das 10
// das contas, 3 são das atrasadas (1.23.2) e 7 das contas a pagar. A soma é
// conferida em utils/__tests__/habitos.test.js.
export const LIMITE_LEMBRETES = 16;
export const LIMITE_LEMBRETES_CONTAS = 10;
export const LIMITE_LEMBRETES_VACINAS = 8;

// ---------- Regras de aviso (1.22.2) ----------
// { tipo: 'dia', dias, hora }  — N dias antes (0 = no dia), num horário;
// { tipo: 'antes', minutos }   — tanto tempo antes da hora da consulta (só
//                                 para consulta com hora).
export const MAX_AVISOS = 5;
export const OPCOES_DIAS = [0, 1, 2, 3, 7];
export const OPCOES_MINUTOS = [15, 30, 60, 120, 180, 240];

export const AVISOS_PADRAO = {
  comHora: [
    { tipo: 'dia', dias: 1, hora: '19:00' },
    { tipo: 'antes', minutos: 120 },
  ],
  semHora: [
    { tipo: 'dia', dias: 1, hora: '19:00' },
    { tipo: 'dia', dias: 0, hora: '08:00' },
  ],
};

const horaOk = (h) => {
  const m = /^(\d{2}):(\d{2})$/.exec(h || '');
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
};

// Chave estável de uma regra (id do aviso e para não repetir a mesma).
export const chaveDaRegra = (r) => (r.tipo === 'antes' ? `a${r.minutos}` : `d${r.dias}-${r.hora.replace(':', '')}`);

// Só regras possíveis, sem repetir, no máximo 5, na ordem do aviso mais cedo
// para o mais tarde. `comHora` false: "tempo antes" não vale (sem hora).
export function regrasValidas(lista, comHora) {
  const vistas = new Set();
  return (Array.isArray(lista) ? lista : [])
    .filter((r) =>
      r?.tipo === 'antes'
        ? comHora && OPCOES_MINUTOS.includes(r.minutos)
        : r?.tipo === 'dia' && Number.isInteger(r.dias) && r.dias >= 0 && r.dias <= 30 && horaOk(r.hora)
    )
    .map((r) => (r.tipo === 'antes' ? { tipo: 'antes', minutos: r.minutos } : { tipo: 'dia', dias: r.dias, hora: r.hora }))
    .filter((r) => !vistas.has(chaveDaRegra(r)) && vistas.add(chaveDaRegra(r)))
    .sort(ordemDasRegras)
    .slice(0, MAX_AVISOS);
}

// Mais cedo primeiro: mais dias antes; no mesmo dia, hora; "tempo antes"
// (no dia da consulta) depois dos de dia anterior, o maior tempo primeiro.
function ordemDasRegras(a, b) {
  const dias = (r) => (r.tipo === 'antes' ? 0 : r.dias);
  if (dias(a) !== dias(b)) return dias(b) - dias(a);
  if (a.tipo !== b.tipo) return a.tipo === 'dia' ? -1 : 1;
  return a.tipo === 'antes' ? b.minutos - a.minutos : a.hora.localeCompare(b.hora);
}

// O que está salvo no perfil → regras de verdade (ausente = padrão; lista
// vazia salva = nenhum aviso daquele tipo).
export function avisosDaConta(salvo) {
  const lista = (chave, comHora) =>
    Array.isArray(salvo?.[chave]) ? regrasValidas(salvo[chave], comHora) : AVISOS_PADRAO[chave];
  return { comHora: lista('comHora', true), semHora: lista('semHora', false) };
}

export const ehPadrao = (avisos) =>
  ['comHora', 'semHora'].every(
    (k) => avisos[k].map(chaveDaRegra).join() === AVISOS_PADRAO[k].map(chaveDaRegra).join()
  );

// "1 dia antes, às 19:00", "No dia, às 08:00", "1 semana antes...", "2 horas antes", "30 minutos antes".
export function textoDaRegra(r) {
  if (r.tipo === 'antes') {
    if (r.minutos < 60) return `${r.minutos} minutos antes`;
    const h = r.minutos / 60;
    return h === 1 ? '1 hora antes' : `${h} horas antes`;
  }
  return `${textoDosDias(r.dias)}, às ${r.hora}`;
}
export const textoDosDias = (dias) =>
  dias === 0 ? 'No dia' : dias === 1 ? '1 dia antes' : dias === 7 ? '1 semana antes' : `${dias} dias antes`;
export const textoDosMinutos = (minutos) => textoDaRegra({ tipo: 'antes', minutos });

// Uma linha com todos: "1 dia antes, às 19:00 · 2 horas antes".
export const resumoDosAvisos = (regras) => (regras.length ? regras.map(textoDaRegra).join(' · ') : 'Nenhum aviso');

// Data ISO + hora "hh:mm" no horário do celular (nunca UTC).
function dataLocal(iso, hora = '00:00') {
  const [a, m, d] = iso.split('-').map(Number);
  const [h, min] = hora.split(':').map(Number);
  return new Date(a, m - 1, d, h, min, 0, 0);
}

function corpoDoAviso(item, membro) {
  return [item.titulo, membro.nome, item.local].filter(Boolean).join(' · ');
}

// "hoje" / "amanhã" / "dia 20/12" — contado do dia do aviso até o da consulta.
function quandoNoTitulo(quando, dataItem) {
  const dia = dataLocal(dataItem);
  const doAviso = new Date(quando.getFullYear(), quando.getMonth(), quando.getDate());
  const diff = Math.round((dia - doAviso) / 86400000);
  if (diff === 0) return 'hoje';
  if (diff === 1) return 'amanhã';
  const [, m, d] = dataItem.split('-');
  return `dia ${d}/${m}`;
}

// Avisos de uma consulta/exame (sem olhar se já passaram). Dois que caem na
// mesma hora viram um só.
function avisosDoItem(item, membro, avisos) {
  const rotulo = tipoSaude(item.tipo).rotulo;
  const corpo = corpoDoAviso(item, membro);
  const dados = { modulo: 'saude', membroId: item.membroId, itemId: item.id };
  // 1.22.3: a consulta pode ter avisos só dela (`item.lembretes`, lista);
  // sem isso, os da conta.
  const regras = Array.isArray(item.lembretes)
    ? regrasValidas(item.lembretes, !!item.hora)
    : item.hora
      ? avisos.comHora
      : avisos.semHora;
  const vistos = new Set();
  return regras
    .map((r) => {
      let quando;
      if (r.tipo === 'antes') {
        quando = dataLocal(item.data, item.hora);
        quando.setMinutes(quando.getMinutes() - r.minutos);
      } else {
        quando = dataLocal(item.data, r.hora);
        quando.setDate(quando.getDate() - r.dias);
      }
      const dia = quandoNoTitulo(quando, item.data);
      return {
        id: `${PREFIXO_SAUDE}${item.id}:${chaveDaRegra(r)}`,
        quando,
        titulo: item.hora ? `${rotulo} ${dia} às ${item.hora}` : `${rotulo} ${dia}`,
        corpo,
        dados,
      };
    })
    .filter((a) => !vistos.has(a.quando.getTime()) && vistos.add(a.quando.getTime()));
}

const entraNosLembretes = (item) =>
  !!item.data && !item.aAgendar && !item.comparecimento && /^\d{4}-\d{2}-\d{2}$/.test(item.data);

// Lista final: só o que ainda vai acontecer, do mais perto ao mais longe,
// até o limite.
export function lembretesDaSaude(itens, membros, agora, avisos = AVISOS_PADRAO) {
  const ativos = new Map((membros || []).filter((m) => m.ativo !== false).map((m) => [m.id, m]));
  return (itens || [])
    .filter((i) => entraNosLembretes(i) && ativos.has(i.membroId))
    .flatMap((i) => avisosDoItem(i, ativos.get(i.membroId), avisos))
    .filter((a) => a.quando.getTime() > agora.getTime())
    .sort((a, b) => a.quando - b.quando || a.id.localeCompare(b.id))
    .slice(0, LIMITE_LEMBRETES);
}

// Mesma lista → mesma assinatura: evita reagendar tudo a cada mudança que
// não mexe nos avisos (ex.: marcar o valor de uma consulta antiga).
// Aviso diário (remédio contínuo, 1.23.0): `diario` no lugar de `quando`.
export const assinaturaDosLembretes = (lembretes) =>
  lembretes
    .map((l) => `${l.id}|${l.diario ? `d${l.diario.hora}:${l.diario.minuto}` : l.quando.getTime()}|${l.titulo}|${l.corpo}|${l.categoria || ''}`)
    .join('\n');

// Saúde no sino (1.22.1, decisões do usuário): consultas e exames de hoje e
// de amanhã na Central de Avisos; só as de hoje contam no número do sino.
// Mesmo filtro dos avisos do celular (sem "a agendar", sem resposta no "Você
// foi?", só de membro ativo) — a de hoje fica até ser respondida ou o dia
// acabar. Cada item leva o nome da pessoa (`nomeMembro`).
export function consultasDoSino(itens, membros, hoje, amanha) {
  const ativos = new Map((membros || []).filter((m) => m.ativo !== false).map((m) => [m.id, m]));
  const doDia = (dia) =>
    (itens || [])
      .filter((i) => entraNosLembretes(i) && i.data === dia && ativos.has(i.membroId))
      .map((i) => ({ ...i, nomeMembro: ativos.get(i.membroId).nome }))
      .sort(
        (a, b) =>
          (a.hora || '99:99').localeCompare(b.hora || '99:99') || (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR')
      );
  return { hoje: doDia(hoje), amanha: doDia(amanha) };
}

// ---------- Contas a pagar (1.22.4, Finanças) ----------
// Decisões do usuário (2026-12-15): gastos, faturas do cartão (por cartão) e
// parcelas de empréstimo não pagos; UM aviso por dia, juntando as contas; sem
// valor no texto (aparece na tela bloqueada); padrão "no dia, às 9h",
// editável no Menu → Notificações (`users/{uid}.lembretesContas`, só avisos
// "N dias antes, num horário"). Atrasadas: depois.
export const PREFIXO_FINANCAS = 'financas:';
export const AVISOS_CONTAS_PADRAO = [{ tipo: 'dia', dias: 0, hora: '09:00' }];
const TIPOS_CONTA = ['gasto', 'cartao', 'emprestimo'];
// Botão "Paguei" (1.23.7, decisão do usuário 2026-12-22): só no aviso de UMA
// conta — com várias, o toque abre os Avisos para marcar uma por uma.
export const CATEGORIA_CONTA = 'conta';
const ehConta = (e) => TIPOS_CONTA.includes(e.tipo) && !e.pago && /^\d{4}-\d{2}-\d{2}$/.test(e.data || '');
// Conta do aviso, para o "Paguei": só se é uma só e já existe (não projetada).
const contaDoAviso = (eventos) =>
  eventos.length === 1 && eventos[0].itemOriginal?.id ? { tipo: eventos[0].tipo, id: eventos[0].itemOriginal.id } : null;
const comPaguei = (aviso, eventos) => {
  const conta = contaDoAviso(eventos);
  return conta ? { ...aviso, dados: { ...aviso.dados, conta }, categoria: CATEGORIA_CONTA } : aviso;
};

// Número do sino (1.23.7, decisão do usuário 2026-12-22): cada conta não paga
// vencida (mês atual e os 2 anteriores) ou que vence hoje. Entradas não contam.
export const contasDoSino = (eventos, hoje) => (eventos || []).filter((e) => ehConta(e) && e.data <= hoje);

export const avisosDeContasDaConta = (salvo) =>
  Array.isArray(salvo) ? regrasValidas(salvo, false) : AVISOS_CONTAS_PADRAO;

export const contasEhPadrao = (regras) =>
  regras.map(chaveDaRegra).join() === AVISOS_CONTAS_PADRAO.map(chaveDaRegra).join();

const nomeDaConta = (e) =>
  e.tipo === 'cartao' ? `Fatura ${e.itemOriginal?.cartao || 'do cartão'}` : e.descricao || 'Conta';

// "Luz", "Luz e Água", "Luz, Água, Internet, Fatura Nubank e mais 2".
function listaDeNomes(nomes) {
  const MAX = 4;
  if (nomes.length === 1) return nomes[0];
  if (nomes.length <= MAX) return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
  return `${nomes.slice(0, MAX).join(', ')} e mais ${nomes.length - MAX}`;
}

// `eventos`: os normalizados de Finanças (utils/eventosFinanceiros.js).
export function lembretesDeContas(eventos, agora, regras = AVISOS_CONTAS_PADRAO) {
  const hoje = normalizarParaISO(agora);
  const porDia = new Map();
  const eventosDoDia = new Map();
  (eventos || [])
    .filter((e) => ehConta(e) && e.data >= hoje)
    .forEach((e) => {
      if (!porDia.has(e.data)) porDia.set(e.data, []);
      if (!eventosDoDia.has(e.data)) eventosDoDia.set(e.data, []);
      eventosDoDia.get(e.data).push(e);
      const nomes = porDia.get(e.data);
      const nome = nomeDaConta(e);
      if (!nomes.includes(nome)) nomes.push(nome);
    });
  const avisos = [];
  porDia.forEach((nomes, data) => {
    regrasValidas(regras, false).forEach((r) => {
      const quando = dataLocal(data, r.hora);
      quando.setDate(quando.getDate() - r.dias);
      const quantas = nomes.length === 1 ? '1 conta vence' : `${nomes.length} contas vencem`;
      avisos.push(
        comPaguei(
          {
            id: `${PREFIXO_FINANCAS}${data}:${chaveDaRegra(r)}`,
            quando,
            titulo: `${quantas} ${quandoNoTitulo(quando, data)}`,
            corpo: listaDeNomes(nomes),
            dados: { modulo: 'financas', data },
          },
          eventosDoDia.get(data)
        )
      );
    });
  });
  return avisos
    .filter((a) => a.quando.getTime() > agora.getTime())
    .sort((a, b) => a.quando - b.quando || a.id.localeCompare(b.id))
    .slice(0, LIMITE_LEMBRETES_CONTAS - LIMITE_CONTAS_ATRASADAS);
}

// ---------- Contas atrasadas (1.23.2, Finanças) ----------
// Decisões do usuário (2026-12-21): as mesmas contas do aviso de contas a
// pagar, ainda não pagas e vencidas há até 60 dias (mais antigas: só no
// sino); UM aviso juntando todas ("3 contas atrasadas", sem valor), o mesmo
// texto desde o primeiro dia; no dia seguinte ao vencimento e, enquanto
// houver, a cada 7 dias (configurável: todo dia / 3 / 7 / não lembrar —
// `users/{uid}.lembretesContasAtrasadas`); no horário do aviso de contas a
// pagar (o mais perto do vencimento). Pagou → a lista é refeita e o aviso
// some. A repetição cai em dias fixos (como a das vacinas).
// Conta ainda por vencer entra também: se não for paga, o aviso do dia
// seguinte já está agendado mesmo que o app não seja aberto.
export const OPCOES_CONTAS_ATRASADAS = [1, 3, 7, 0];
export const CONTAS_ATRASADAS_PADRAO = 7;
export const DIAS_CONTA_ATRASADA = 60;
const LIMITE_CONTAS_ATRASADAS = 3;

export const contasAtrasadasDaConta = (salvo) =>
  OPCOES_CONTAS_ATRASADAS.includes(salvo) ? salvo : CONTAS_ATRASADAS_PADRAO;
export const textoContasAtrasadas = (n) =>
  n === 0 ? 'Não lembrar' : n === 1 ? 'Todo dia' : n === 7 ? 'Toda semana' : `A cada ${n} dias`;

export function lembretesDeContasAtrasadas(eventos, agora, cada = CONTAS_ATRASADAS_PADRAO, regras = AVISOS_CONTAS_PADRAO) {
  const n = contasAtrasadasDaConta(cada);
  if (n === 0) return [];
  const validas = regrasValidas(regras, false);
  const hora = validas.length ? validas[validas.length - 1].hora : AVISOS_CONTAS_PADRAO[0].hora;
  const hoje = normalizarParaISO(agora);
  const contas = [];
  (eventos || [])
    .filter(ehConta)
    .forEach((e) => {
      const nome = nomeDaConta(e);
      const ja = contas.find((c) => c.data === e.data && c.nome === nome);
      if (ja) ja.eventos.push(e);
      else contas.push({ data: e.data, nome, eventos: [e] });
    });
  const avisos = [];
  for (let k = 0; k <= 62 && avisos.length < LIMITE_CONTAS_ATRASADAS; k++) {
    const dia = normalizarParaISO(dataLocalMais(hoje, k));
    const corte = normalizarParaISO(dataLocalMais(dia, -DIAS_CONTA_ATRASADA));
    const ontem = normalizarParaISO(dataLocalMais(dia, -1));
    const atrasadas = contas.filter((c) => c.data < dia && c.data >= corte).sort((a, b) => a.data.localeCompare(b.data));
    if (!atrasadas.length) continue;
    if (numeroDoDia(dia) % n !== 0 && !atrasadas.some((c) => c.data === ontem)) continue;
    const quando = dataLocal(dia, hora);
    if (quando.getTime() <= agora.getTime()) continue;
    const nomes = [...new Set(atrasadas.map((c) => c.nome))];
    avisos.push(
      comPaguei(
        {
          id: `${PREFIXO_FINANCAS}a:${dia}`,
          quando,
          titulo: atrasadas.length === 1 ? '1 conta atrasada' : `${atrasadas.length} contas atrasadas`,
          corpo: listaDeNomes(nomes),
          dados: { modulo: 'financas' },
        },
        atrasadas.flatMap((c) => c.eventos)
      )
    );
  }
  return avisos;
}

// ---------- Vacinas (1.22.5, Saúde) ----------
// Decisões do usuário (2026-12-19), a família toda:
//   - dose chegando (idade da criança, 2ª dose da gripe, dose da gestação,
//     reforço que vence — dT a cada 10 anos): 1 mês e 1 semana antes;
//   - atrasada / "para tomar": a cada 15 dias enquanto houver (configurável;
//     adulto sem registro não é atrasado — o app não tem como saber);
//   - início de campanha (gripe): um aviso no dia em que começa, para quem
//     está na faixa;
//   - particular ("recomendada"): nunca no celular; só no sino, UMA vez por
//     pessoa — "Ok, entendi" guarda em `users/{uid}.vacinasVistas`.
// Configuração da conta: `users/{uid}.lembretesVacinas` { hora, antes, atrasadasCada }.
// Doses do mesmo momento viram um aviso só.
export const PREFIXO_VACINAS = 'vacinas:';
export const OPCOES_ANTES_VACINA = [30, 15, 7, 3, 1, 0];
export const OPCOES_ATRASADAS = [7, 15, 30, 0];
export const CONFIG_VACINAS_PADRAO = { hora: '09:00', antes: [30, 7], atrasadasCada: 15 };

export function configVacinasDaConta(salvo) {
  const antes = Array.isArray(salvo?.antes)
    ? [...new Set(salvo.antes.filter((d) => OPCOES_ANTES_VACINA.includes(d)))].sort((a, b) => b - a)
    : CONFIG_VACINAS_PADRAO.antes;
  return {
    hora: horaOk(salvo?.hora) ? salvo.hora : CONFIG_VACINAS_PADRAO.hora,
    antes,
    atrasadasCada: OPCOES_ATRASADAS.includes(salvo?.atrasadasCada) ? salvo.atrasadasCada : CONFIG_VACINAS_PADRAO.atrasadasCada,
  };
}

export const vacinasEhPadrao = (c) =>
  c.hora === CONFIG_VACINAS_PADRAO.hora &&
  c.antes.join() === CONFIG_VACINAS_PADRAO.antes.join() &&
  c.atrasadasCada === CONFIG_VACINAS_PADRAO.atrasadasCada;

export const textoAntecedencia = (d) =>
  d === 0 ? 'No dia' : d === 1 ? '1 dia antes' : d === 7 ? '1 semana antes' : d === 30 ? '1 mês antes' : `${d} dias antes`;
export const textoAtrasadas = (n) => (n === 0 ? 'Só no sino' : `A cada ${n} dias`);
const emQuanto = (d) =>
  d === 0 ? 'hoje' : d === 1 ? 'amanhã' : d === 7 ? 'em 1 semana' : d === 30 ? 'em 1 mês' : `em ${d} dias`;

function dataLocalMais(iso, dias) {
  const x = dataLocal(iso);
  x.setDate(x.getDate() + dias);
  return x;
}
const naFaixa = (faixas, meses) =>
  meses !== null && (faixas || []).some(([de, ate]) => meses >= de && (ate === null || meses <= ate));
const dataBR = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const nomeDaVacina = (item) => item.vacina?.nome || 'Vacina';

// `pessoas`: [{ membro, nascimento, registro, gestacao, uf }] — só membros
// ativos. Calcula as vacinas de cada um no dia `hoje` (utils/vacinas.js).
export function vacinasDaFamilia(pessoas, hoje) {
  return (pessoas || [])
    .filter((p) => p.membro && p.membro.ativo !== false)
    .map((p) => ({
      ...p,
      itens: vacinasDoMembro({ nascimento: p.nascimento, hoje, registro: p.registro, gestacao: p.gestacao, uf: p.uf }),
    }));
}

// Doses com data conhecida, ainda por vir (até ~1 ano — a de 85 anos de um
// adulto não precisa de aviso agora): [{ data, nome }].
function dosesChegando(pessoa, hoje) {
  const ate = normalizarParaISO(dataLocalMais(hoje, 400));
  const lista = [];
  pessoa.itens.forEach((item) => {
    let data = null;
    if (item.segundaDose && item.estado === 'proxima' && item.registro?.data) {
      data = normalizarParaISO(dataLocalMais(item.registro.data, 30));
    } else if (item.tipo === 'dose' && ['proxima', 'futura'].includes(item.estado) && item.prevista) {
      data = item.prevista;
    } else if (item.tipo === 'gestacao' && item.estado === 'proxima' && pessoa.gestacao?.dpp) {
      data = normalizarParaISO(dataLocalMais(pessoa.gestacao.dpp, -(280 - 7 * (item.def.semana || 0))));
    } else if (
      item.tipo === 'recorrente' &&
      !item.def.porCampanha &&
      item.estado === 'tomada' &&
      item.def.intervalo &&
      item.registro?.data &&
      pessoa.nascimento
    ) {
      const vence = dataComMeses(item.registro.data, item.def.intervalo);
      if (naFaixa(item.def.faixas, idadeEmMeses(pessoa.nascimento, vence))) data = vence;
    }
    if (data && data > hoje && data <= ate) lista.push({ data, nome: nomeDaVacina(item) });
  });
  return lista;
}

const ATRASADA = ['atrasada', 'paraTomar'];

// "Pedro: Penta, VIP · Ana: dT" (ou só "Penta, VIP" com uma pessoa).
function textoPorPessoa(grupos) {
  const nomes = (lista) => listaDeNomes([...new Set(lista)]);
  if (grupos.length === 1) return nomes(grupos[0].vacinas);
  return grupos.map((g) => `${g.membro.nome}: ${nomes(g.vacinas)}`).join(' · ');
}
const dadosDoGrupo = (grupos) =>
  grupos.length === 1 ? { modulo: 'vacinas', membroId: grupos[0].membro.id } : { modulo: 'vacinas' };

// Junta por pessoa, na ordem da família.
function agrupar(entradas) {
  const mapa = new Map();
  entradas.forEach(({ membro, nome }) => {
    if (!mapa.has(membro.id)) mapa.set(membro.id, { membro, vacinas: [] });
    mapa.get(membro.id).vacinas.push(nome);
  });
  return [...mapa.values()];
}

// Dia "absoluto" (para a repetição das atrasadas cair sempre nos mesmos dias,
// abra o app quando abrir).
const numeroDoDia = (iso) => {
  const [a, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(a, m - 1, d) / 86400000);
};

export function lembretesDeVacinas(familia, agora, config = CONFIG_VACINAS_PADRAO) {
  const c = configVacinasDaConta(config);
  const hoje = normalizarParaISO(agora);
  const avisos = [];

  // 1. Dose chegando
  const porMomento = new Map();
  familia.forEach((p) =>
    dosesChegando(p, hoje).forEach(({ data, nome }) =>
      c.antes.forEach((d) => {
        const chave = `${data}:${d}`;
        if (!porMomento.has(chave)) porMomento.set(chave, { data, d, entradas: [] });
        porMomento.get(chave).entradas.push({ membro: p.membro, nome });
      })
    )
  );
  porMomento.forEach(({ data, d, entradas }) => {
    const grupos = agrupar(entradas);
    const quando = dataLocalMais(data, -d);
    const [h, min] = c.hora.split(':').map(Number);
    quando.setHours(h, min, 0, 0);
    const varias = entradas.length > 1 ? 'Vacinas' : 'Vacina';
    const titulo = grupos.length === 1 ? `${grupos[0].membro.nome}: ${varias.toLowerCase()} ${emQuanto(d)}` : `Vacinas ${emQuanto(d)}`;
    const corpo = d > 0 ? `${textoPorPessoa(grupos)} · a partir de ${dataBR(data)}` : textoPorPessoa(grupos);
    avisos.push({ id: `${PREFIXO_VACINAS}c:${data}:${d}`, quando, titulo, corpo, dados: dadosDoGrupo(grupos) });
  });

  // 2. Atrasadas, de tempos em tempos
  const atrasadas = [];
  familia.forEach((p) =>
    p.itens.filter((i) => ATRASADA.includes(i.estado)).forEach((i) => atrasadas.push({ membro: p.membro, nome: nomeDaVacina(i) }))
  );
  if (atrasadas.length && c.atrasadasCada > 0) {
    const grupos = agrupar(atrasadas);
    const n = c.atrasadasCada;
    const hojeN = numeroDoDia(hoje);
    const primeiro = hojeN + ((n - (hojeN % n)) % n);
    [0, 1, 2].forEach((k) => {
      const dia = normalizarParaISO(dataLocalMais(hoje, primeiro - hojeN + k * n));
      avisos.push({
        id: `${PREFIXO_VACINAS}a:${dia}`,
        quando: dataLocal(dia, c.hora),
        titulo: atrasadas.length === 1 ? '1 vacina atrasada' : `${atrasadas.length} vacinas atrasadas`,
        corpo: textoPorPessoa(grupos),
        dados: dadosDoGrupo(grupos),
      });
    });
  }

  // 3. Início de campanha
  const calendario = calendarioDoPais();
  const porCampanha = new Map();
  familia.forEach((p) => {
    if (!p.nascimento) return;
    calendario.recorrentes
      .filter((rec) => rec.porCampanha)
      .forEach((rec) =>
        campanhasDaRegiao(calendario.campanhas, p.uf)
          .filter((camp) => camp.vacina === rec.vacina && camp.inicio > hoje)
          .forEach((camp) => {
            if (!naFaixa(rec.faixas, idadeEmMeses(p.nascimento, camp.inicio))) return;
            if (!porCampanha.has(camp.id)) porCampanha.set(camp.id, { camp, membros: [] });
            porCampanha.get(camp.id).membros.push(p.membro);
          })
      );
  });
  porCampanha.forEach(({ camp, membros }) => {
    avisos.push({
      id: `${PREFIXO_VACINAS}camp:${camp.id}`,
      quando: dataLocal(camp.inicio, c.hora),
      titulo: `Começou: ${camp.nome}`,
      corpo: `Para ${listaDeNomes(membros.map((m) => m.nome))}. Até ${fimDaCampanha(camp)}.`,
      dados: membros.length === 1 ? { modulo: 'vacinas', membroId: membros[0].id } : { modulo: 'vacinas' },
    });
  });

  return avisos
    .filter((a) => a.quando.getTime() > agora.getTime())
    .sort((a, b) => a.quando - b.quando || a.id.localeCompare(b.id))
    .slice(0, LIMITE_LEMBRETES_VACINAS);
}

// Vacinas no sino (Central de Avisos):
//   `pessoas`: um card por pessoa com atrasadas, "para tomar agora" e doses
//   dos próximos 7 dias (não conta no número do sino);
//   `particulares`: um card por pessoa com as recomendadas da rede particular
//   ainda não vistas — conta no número até o "Ok, entendi".
export const chaveVista = (membroId, chave) => `${membroId}:${chave}`;

export function vacinasDoSino(familia, hoje, vistas = []) {
  const vistasSet = new Set(vistas || []);
  const daquiUmaSemana = normalizarParaISO(dataLocalMais(hoje, 7));
  const pessoas = [];
  const particulares = [];
  familia.forEach((p) => {
    const atrasadas = p.itens.filter((i) => ATRASADA.includes(i.estado));
    const agora = p.itens.filter((i) => i.estado === 'agora');
    const semana = dosesChegando(p, hoje).filter((d) => d.data <= daquiUmaSemana).sort((a, b) => a.data.localeCompare(b.data));
    const partes = [];
    if (atrasadas.length) partes.push(atrasadas.length === 1 ? '1 atrasada' : `${atrasadas.length} atrasadas`);
    if (agora.length) partes.push(agora.length === 1 ? `${nomeDaVacina(agora[0])} para tomar agora` : `${agora.length} para tomar agora`);
    semana.forEach((d) => partes.push(`${d.nome} a partir de ${dataBR(d.data)}`));
    if (partes.length) {
      pessoas.push({ id: `vac-${p.membro.id}`, membroId: p.membro.id, nomeMembro: p.membro.nome, atrasada: atrasadas.length > 0, texto: partes.join(' · ') });
    }
    const novas = p.itens.filter((i) => i.estado === 'recomendada' && !vistasSet.has(chaveVista(p.membro.id, i.chave)));
    if (novas.length) {
      particulares.push({
        id: `part-${p.membro.id}`,
        membroId: p.membro.id,
        nomeMembro: p.membro.nome,
        texto: listaDeNomes([...new Set(novas.map(nomeDaVacina))]),
        chaves: novas.map((i) => chaveVista(p.membro.id, i.chave)),
      });
    }
  });
  return { pessoas, particulares };
}
