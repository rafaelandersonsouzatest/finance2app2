import { tipoSaude } from './saude';

// Lembretes (1.22.0, Saúde — fase 2): o que avisar e quando, a partir das
// consultas e exames. Só a conta — quem agenda no celular é
// services/notificacoes.js, chamado por hooks/useLembretesSaude.js.
//
// Regras do usuário (2026-12-14):
//   - com hora: na véspera às 19h e 2 horas antes;
//   - sem hora: na véspera às 19h e no dia às 8h;
//   - o texto pode mostrar a especialidade e o nome da pessoa.
// Ficam de fora: "a agendar", sem data, já respondida no "Você foi?"
// (cancelada, não foi, foi), de membro arquivado ou excluído, e aviso cuja
// hora já passou.

// Todo aviso da Saúde começa assim — os de Finanças (depois) terão outro
// prefixo, e um não apaga o do outro.
export const PREFIXO_SAUDE = 'saude:';

// O iPhone guarda no máximo 64 avisos agendados por app: ficam os mais
// próximos, e a lista é refeita sempre que o app abre ou algo muda.
export const LIMITE_LEMBRETES = 60;

export const HORA_VESPERA = 19;
export const HORA_DIA_SEM_HORA = 8;
export const HORAS_ANTES = 2;

// Data ISO + hora "hh:mm" no horário do celular (nunca UTC).
function dataLocal(iso, hora = '00:00') {
  const [a, m, d] = iso.split('-').map(Number);
  const [h, min] = hora.split(':').map(Number);
  return new Date(a, m - 1, d, h, min, 0, 0);
}

function corpoDoAviso(item, membro) {
  return [item.titulo, membro.nome, item.local].filter(Boolean).join(' · ');
}

// Avisos de uma consulta/exame (sem olhar se já passaram).
function avisosDoItem(item, membro) {
  const rotulo = tipoSaude(item.tipo).rotulo;
  const corpo = corpoDoAviso(item, membro);
  const dados = { modulo: 'saude', membroId: item.membroId, itemId: item.id };
  const vespera = dataLocal(item.data);
  vespera.setDate(vespera.getDate() - 1);
  vespera.setHours(HORA_VESPERA, 0, 0, 0);

  const avisos = [
    {
      id: `${PREFIXO_SAUDE}${item.id}:vespera`,
      quando: vespera,
      titulo: item.hora ? `${rotulo} amanhã às ${item.hora}` : `${rotulo} amanhã`,
      corpo,
      dados,
    },
  ];
  if (item.hora) {
    const antes = dataLocal(item.data, item.hora);
    antes.setHours(antes.getHours() - HORAS_ANTES);
    avisos.push({
      id: `${PREFIXO_SAUDE}${item.id}:antes`,
      quando: antes,
      titulo: `${rotulo} hoje às ${item.hora}`,
      corpo,
      dados,
    });
  } else {
    avisos.push({
      id: `${PREFIXO_SAUDE}${item.id}:dia`,
      quando: dataLocal(item.data, `${String(HORA_DIA_SEM_HORA).padStart(2, '0')}:00`),
      titulo: `${rotulo} hoje`,
      corpo,
      dados,
    });
  }
  return avisos;
}

const entraNosLembretes = (item) =>
  !!item.data && !item.aAgendar && !item.comparecimento && /^\d{4}-\d{2}-\d{2}$/.test(item.data);

// Lista final: só o que ainda vai acontecer, do mais perto ao mais longe,
// até o limite.
export function lembretesDaSaude(itens, membros, agora) {
  const ativos = new Map((membros || []).filter((m) => m.ativo !== false).map((m) => [m.id, m]));
  return (itens || [])
    .filter((i) => entraNosLembretes(i) && ativos.has(i.membroId))
    .flatMap((i) => avisosDoItem(i, ativos.get(i.membroId)))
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
