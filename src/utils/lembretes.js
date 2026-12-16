import { tipoSaude } from './saude';
import { normalizarParaISO } from './formatarData';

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
// próximos, e a lista é refeita sempre que o app abre ou algo muda. Desde a
// 1.22.4 o espaço é dividido: 40 da Saúde + 20 das contas (um por dia).
export const LIMITE_LEMBRETES = 40;
export const LIMITE_LEMBRETES_CONTAS = 20;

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
export const assinaturaDosLembretes = (lembretes) =>
  lembretes.map((l) => `${l.id}|${l.quando.getTime()}|${l.titulo}|${l.corpo}`).join('\n');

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
  (eventos || [])
    .filter((e) => TIPOS_CONTA.includes(e.tipo) && !e.pago && /^\d{4}-\d{2}-\d{2}$/.test(e.data || '') && e.data >= hoje)
    .forEach((e) => {
      if (!porDia.has(e.data)) porDia.set(e.data, []);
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
      avisos.push({
        id: `${PREFIXO_FINANCAS}${data}:${chaveDaRegra(r)}`,
        quando,
        titulo: `${quantas} ${quandoNoTitulo(quando, data)}`,
        corpo: listaDeNomes(nomes),
        dados: { modulo: 'financas', data },
      });
    });
  });
  return avisos
    .filter((a) => a.quando.getTime() > agora.getTime())
    .sort((a, b) => a.quando - b.quando || a.id.localeCompare(b.id))
    .slice(0, LIMITE_LEMBRETES_CONTAS);
}
