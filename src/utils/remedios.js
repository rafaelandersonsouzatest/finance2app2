import { normalizarParaISO } from './formatarData';
import { isMembroProprietario } from './membros';

// Remédios (1.23.0, Saúde — aba Remédios). Regras puras: horários sugeridos,
// início e fim do tratamento, doses do dia, "tomei"/"pulei" e os avisos.
//
// users/{uid}/remedios/{id}:
//   membroId, nome, dose (texto: "1 comprimido", "5 ml") | null,
//   intervalo: 24|12|8|6|4 (horas) | null, horarios: ['09:00', '21:00'],
//   continuo: bool, dias: número | null (por quanto tempo, se não é contínuo),
//   inicio: 'aaaa-mm-ddThh:mm' | null — null = "ainda não comecei" (sem aviso);
//   mostrarNome: bool (false = aviso discreto, "Ana: hora do remédio"),
//   parouEm: 'aaaa-mm-ddThh:mm' | null ("Parei de usar"),
//   consultaId / receitadoId | null (veio do "Como foi?" de uma consulta),
//   copiadoDaFicha: id do remédio na ficha antiga | null,
//   tomadas: { 'aaaa-mm-ddThh:mm' (dose PREVISTA): { em: 'aaaa-mm-ddThh:mm' } | { pulou: true } },
//   primeiraForaDoHorario: true | ausente (1.23.3) — no "Comecei", a 1ª dose
//     foi fora dos horários e a pessoa manteve os horários: ela conta como
//     uma das doses do tratamento (sem isso sobrava uma dose no fim).
//   primeiroHorario: 'hh:mm' | ausente (1.23.8) — o horário que a pessoa
//     escolheu para começar (12/12 h a partir das 22:30 → horarios
//     ['10:30', '22:30'], primeiroHorario '22:30'); sem ele, horarios[0].
//   horariosAntes: [{ ate: 'aaaa-mm-ddThh:mm', horarios: [...] }] | ausente (1.23.6)
//     — horários de antes de uma mudança no meio do tratamento: valem até
//     `ate`; os de `horarios` valem dali em diante (decisão do usuário
//     2026-12-22: mudar os horários não mexe nas doses que já passaram).
//
// Decisões do usuário (2026-12-19): informa de quantas em quantas horas, a
// dose, por quanto tempo e quando começa; o app sugere os horários (12/12 h →
// 9h e 21h). O remédio só começa quando a pessoa marca "Comecei" (é daí que
// conta o fim; se a hora não bate com os horários, ela escolhe seguir a partir
// dela ou manter). "Tomei" na notificação e no app; marcar depois não muda o
// horário do remédio — só anota quando aquela dose foi tomada. Segundo aviso
// 15 min depois, se a dose não foi marcada. Nome do remédio no aviso: a pessoa
// escolhe no cadastro (padrão: mostrar).

export const INTERVALOS = [24, 12, 8, 6, 4];
const PRIMEIRO_PADRAO = { 24: '09:00', 12: '09:00', 8: '06:00', 6: '06:00', 4: '06:00' };
export const MINUTOS_SEGUNDO_AVISO = 15;
// Remédio que já passou: as marcações ficam por 90 dias.
const DIAS_DE_MARCACOES = 90;

// Textos na pessoa certa (1.23.1, pedido do usuário): o dono da conta "tomei";
// um filho, "tomou".
export const verbos = (proprio) =>
  proprio
    ? { tomei: 'Tomei', pulei: 'Pulei', comecei: 'Comecei', jaTomando: 'Já estou tomando', naoComecou: 'Ainda não comecei', parei: 'Parei de usar', parouConfirma: 'Parei', parouTitulo: 'Parou de usar?' }
    : { tomei: 'Tomou', pulei: 'Pulou', comecei: 'Começou', jaTomando: 'Já está tomando', naoComecou: 'Ainda não começou', parei: 'Parou de usar', parouConfirma: 'Parou', parouTitulo: 'Parou de usar?' };

export const textoIntervalo = (h) => (h === 24 ? 'Uma vez por dia' : `De ${h} em ${h} h`);

const doisDigitos = (n) => String(n).padStart(2, '0');
const paraMinutos = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const deMinutos = (min) => {
  const t = ((min % 1440) + 1440) % 1440;
  return `${doisDigitos(Math.floor(t / 60))}:${doisDigitos(t % 60)}`;
};
export const horaValida = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || '');

// Horários do dia a partir de um, de N em N horas — em ordem do dia.
export function horariosAPartirDe(hora, intervalo) {
  if (!INTERVALOS.includes(intervalo) || !horaValida(hora)) return [];
  const base = paraMinutos(hora);
  return Array.from({ length: 24 / intervalo }, (_, k) => deMinutos(base + k * intervalo * 60)).sort();
}
export const horariosSugeridos = (intervalo) => horariosAPartirDe(PRIMEIRO_PADRAO[intervalo], intervalo);
export const primeiroPadrao = (intervalo) => PRIMEIRO_PADRAO[intervalo] || '09:00';
// Horário em que o remédio "começa" (1.23.8): o escolhido, se ainda é um dos horários.
export const primeiroHorarioDe = (r) =>
  r?.primeiroHorario && (r.horarios || []).includes(r.primeiroHorario) ? r.primeiroHorario : r?.horarios?.[0] || null;

// "09:00 e 21:00", "06:00, 14:00 e 22:00"
export function textoHorarios(horarios) {
  if (!horarios?.length) return '';
  if (horarios.length === 1) return horarios[0];
  return `${horarios.slice(0, -1).join(', ')} e ${horarios[horarios.length - 1]}`;
}

// ---------- Datas ("aaaa-mm-ddThh:mm", sempre no horário do celular) ----------
export const paraDataHora = (d) => `${normalizarParaISO(d)}T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
export function deDataHora(s) {
  const [data, hora = '00:00'] = s.split('T');
  const [a, m, d] = data.split('-').map(Number);
  const [h, min] = hora.split(':').map(Number);
  return new Date(a, m - 1, d, h, min, 0, 0);
}
const somarDias = (d, dias) => {
  const x = new Date(d);
  x.setDate(x.getDate() + dias);
  return x;
};
const dataBR = (d) => `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`;
const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// "7 dias", "2 semanas", "1 mês", "10" → dias (texto do "Como foi?").
export function diasDoTexto(texto) {
  const t = (texto || '').toLowerCase();
  const n = Number((/(\d+)/.exec(t) || [])[1]);
  if (!n) return null;
  if (/semana/.test(t)) return n * 7;
  if (/m[eê]s/.test(t)) return n * 30;
  return n;
}
// "5 ml de 8 em 8 horas", "12/12h", "a cada 6 horas" → 8, 12, 6; "1x ao dia" → 24.
export function intervaloDoTexto(texto) {
  const t = (texto || '').toLowerCase();
  const m = /(\d+)\s*(?:em|\/)\s*(\d+)\s*h?/.exec(t) || /cada\s*(\d+)\s*h/.exec(t);
  const n = m ? Number(m[2] || m[1]) : /(1\s*x|uma vez)\s*(ao|por)\s*dia/.test(t) ? 24 : null;
  return INTERVALOS.includes(n) ? n : null;
}

// Horários em vigor num momento (1.23.6): os de antes de cada mudança valem
// até ela; depois, os atuais.
export function horariosEm(r, quando) {
  const s = paraDataHora(quando);
  const antes = (r.horariosAntes || []).filter((h) => s < h.ate).sort((a, b) => a.ate.localeCompare(b.ate))[0];
  return antes ? antes.horarios : r.horarios || [];
}
const todasAsHoras = (r) => [...new Set([...(r.horarios || []), ...(r.horariosAntes || []).flatMap((h) => h.horarios)])].sort();

// Mudança de horários num remédio já começado: guarda os de antes (até agora).
export function horariosAntesDaMudanca(r, novos, agora) {
  const iguais = [...(r.horarios || [])].sort().join() === [...(novos || [])].sort().join();
  if (!r.inicio || iguais || !r.horarios?.length) return r.horariosAntes || null;
  return [...(r.horariosAntes || []), { ate: paraDataHora(agora), horarios: r.horarios }];
}

// A 1ª dose foi fora dos horários? Gravado desde a 1.23.3; nos de antes, o
// app deduz (1.23.6): começou numa hora que não é horário (nem meia-noite, do
// "Já estou tomando" antigo) e nenhuma dose marcada foi tomada nessa hora.
export function primeiraForaDoHorario(r) {
  if (typeof r.primeiraForaDoHorario === 'boolean') return r.primeiraForaDoHorario;
  if (!r.inicio || r.continuo) return false;
  const hora = r.inicio.slice(11);
  if (hora === '00:00' || horariosEm(r, deDataHora(r.inicio)).includes(hora)) return false;
  return !Object.values(r.tomadas || {}).some((m) => m?.em === r.inicio);
}

// Total de doses de um tratamento por tempo: dias × doses por dia (5 dias de
// 12 em 12 h = 10 doses). Sem horários ou contínuo: null.
export const totalDeDoses = (r) => (r.continuo || !r.dias || !r.horarios?.length ? null : r.dias * r.horarios.length);

// Fim do tratamento (exclusivo, 1 min depois da última dose): conta as doses
// a partir da 1ª — a do início (se caiu fora dos horários, primeiraForaDoHorario,
// ela é uma das doses) e depois cada horário, até completar totalDeDoses.
// Sem horários: início + N dias. Contínuo ou não começado: null.
export function fimDoTratamento(r) {
  if (r.continuo || !r.inicio || !r.dias) return null;
  const inicio = deDataHora(r.inicio);
  const total = totalDeDoses(r);
  if (!total) return somarDias(inicio, r.dias);
  let faltam = total - (primeiraForaDoHorario(r) ? 1 : 0);
  if (faltam <= 0) return new Date(inicio.getTime() + 60000);
  const horas = todasAsHoras(r);
  for (let dia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate()); ; dia = somarDias(dia, 1)) {
    for (const hora of horas) {
      const quando = deDataHora(`${normalizarParaISO(dia)}T${hora}`);
      if (quando < inicio || !horariosEm(r, quando).includes(hora)) continue;
      faltam -= 1;
      if (faltam === 0) return new Date(quando.getTime() + 60000);
    }
  }
}

// 'naoComecou' | 'emUso' | 'terminou' | 'parou'
export function situacaoDoRemedio(r, agora) {
  if (r.parouEm) return 'parou';
  if (!r.inicio) return 'naoComecou';
  const fim = fimDoTratamento(r);
  return fim && agora >= fim ? 'terminou' : 'emUso';
}
export const estaNaLista = (r, agora) => ['naoComecou', 'emUso'].includes(situacaoDoRemedio(r, agora));

// Última dose prevista (Date) de um tratamento por tempo já começado, ou null.
export function ultimaDose(r) {
  const fim = fimDoTratamento(r);
  return fim && totalDeDoses(r) ? new Date(fim.getTime() - 60000) : null;
}

// "10 doses · até sáb, 26/12 às 21:00" (última dose; sem horários: "Até
// 26/12"), "Uso contínuo", "Por 5 dias · 10 doses" (não começado).
export function textoDuracao(r) {
  if (r.continuo) return 'Uso contínuo';
  const fim = fimDoTratamento(r);
  const ultima = ultimaDose(r);
  const total = totalDeDoses(r);
  const doses = total ? `${total} ${total === 1 ? 'dose' : 'doses'}` : null;
  if (ultima) return `${doses} · até ${DIAS_CURTOS[ultima.getDay()].toLowerCase()}, ${dataBR(ultima)} às ${paraDataHora(ultima).slice(11)}`;
  if (fim) return `Até ${dataBR(new Date(fim.getTime() - 60000))}`;
  return r.dias ? [`Por ${r.dias} ${r.dias === 1 ? 'dia' : 'dias'}`, doses].filter(Boolean).join(' · ') : 'Duração não informada';
}
export function textoPeriodo(r) {
  if (!r.inicio) return '';
  const fim = r.parouEm ? deDataHora(r.parouEm) : ultimaDose(r) ? new Date(ultimaDose(r).getTime() + 60000) : fimDoTratamento(r);
  const ini = dataBR(deDataHora(r.inicio));
  return fim ? `${ini} a ${dataBR(new Date(fim.getTime() - 60000))}` : `Desde ${ini}`;
}

// Doses PREVISTAS entre `de` e `ate` (Date), já com a marcação de cada uma.
export function dosesEntre(r, de, ate) {
  if (!r.inicio || !r.horarios?.length) return [];
  const inicio = deDataHora(r.inicio);
  const fim = fimDoTratamento(r);
  const parou = r.parouEm ? deDataHora(r.parouEm) : null;
  const limite = [ate, fim, parou].filter(Boolean).reduce((a, b) => (a < b ? a : b));
  const doses = [];
  const horas = todasAsHoras(r);
  for (let dia = new Date(de.getFullYear(), de.getMonth(), de.getDate()); dia < limite; dia = somarDias(dia, 1)) {
    horas.forEach((hora) => {
      const quando = deDataHora(`${normalizarParaISO(dia)}T${hora}`);
      if (quando < de || quando >= limite || quando < inicio || !horariosEm(r, quando).includes(hora)) return;
      const chave = paraDataHora(quando);
      doses.push({ chave, hora, quando, marca: r.tomadas?.[chave] || null });
    });
  }
  return doses.sort((a, b) => a.quando - b.quando);
}

// Doses de um dia de uma pessoa, na ordem do dia. Pode receber todos os
// remédios: os que terminaram ou pararam só têm doses nos dias em que estavam
// em uso (dosesEntre corta no início, no fim e no "Parei").
export function dosesDoDia(remedios, dia) {
  const zero = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate());
  return (remedios || [])
    .flatMap((r) => dosesEntre(r, zero, somarDias(zero, 1)).map((d) => ({ ...d, remedio: r })))
    .sort((a, b) => a.quando - b.quando || a.remedio.nome.localeCompare(b.remedio.nome, 'pt-BR'));
}
export const dosesDeHoje = (remedios, agora) => dosesDoDia(remedios, agora);

// ---------- Semana da aba (1.23.3): domingo a sábado ----------
// Decisões do usuário (2026-12-22): semana de domingo a sábado; setinha para
// semanas anteriores, com "Hoje" para voltar; o "Tomei" rápido num dia que já
// passou marca no horário previsto da dose.
export const inicioDaSemana = (d) => somarDias(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -d.getDay());
export const diasDaSemana = (domingo) => Array.from({ length: 7 }, (_, k) => somarDias(domingo, k));
export const somarSemanas = (domingo, n) => somarDias(domingo, 7 * n);

// Dia que dá para abrir: para trás, só enquanto as marcações ficam guardadas
// (DIAS_DE_MARCACOES) — antes disso tudo pareceria "não marcado"; para a
// frente, o mesmo tanto (só para ver: dose futura não se marca).
export function diaNoAlcance(dia, agora) {
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const x = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate());
  return x > somarDias(hoje, -DIAS_DE_MARCACOES) && x < somarDias(hoje, DIAS_DE_MARCACOES);
}
export const diaFuturo = (dia, agora) => normalizarParaISO(dia) > normalizarParaISO(agora);
export const podeVoltarSemana = (domingo, agora) => diaNoAlcance(somarDias(domingo, -1), agora);
export const podeAvancarSemana = (domingo, agora) => diaNoAlcance(somarDias(domingo, 7), agora);

// Bolinha laranja na aba Remédios: alguma dose dos últimos 7 dias (hoje
// incluído) que já passou e não foi marcada. Só 7 dias para não virar aviso
// eterno por uma dose esquecida há muito tempo.
const dosesSemMarcar = (r, agora) => {
  const de = somarDias(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()), -6);
  return dosesEntre(r, de, agora).filter((d) => !d.marca);
};
export const temDoseSemMarcar = (remedios, agora) => (remedios || []).some((r) => dosesSemMarcar(r, agora).length > 0);

// Central de Avisos (1.23.6): um card por pessoa com dose dos últimos 7 dias
// sem marcar — "2 doses sem marcar · Amoxicilina". Não conta no número do
// sino (como as vacinas por pessoa); some ao marcar.
export function remediosDoSino(remedios, membros, agora) {
  return (membros || [])
    .filter((m) => m.ativo !== false)
    .map((m) => {
      const pendentes = (remedios || [])
        .filter((r) => r.membroId === m.id)
        .map((r) => ({ r, n: dosesSemMarcar(r, agora).length }))
        .filter((x) => x.n > 0);
      const n = pendentes.reduce((a, x) => a + x.n, 0);
      if (!n) return null;
      const nomes = pendentes.map((x) => x.r.nome).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      return { id: `remedios-${m.id}`, membroId: m.id, nomeMembro: m.nome, texto: `${n} ${n === 1 ? 'dose' : 'doses'} sem marcar · ${nomes.join(', ')}` };
    })
    .filter(Boolean);
}

// Cor do quadradinho: null (sem dose), 'faltou' (dose que já passou sem
// marcar), 'ok' (todas marcadas) ou 'aVir' (as que faltam ainda não chegaram).
export function resumoDoDia(doses, agora) {
  if (!doses?.length) return null;
  if (doses.some((d) => !d.marca && d.quando <= agora)) return 'faltou';
  return doses.every((d) => d.marca) ? 'ok' : 'aVir';
}

export const letraDoDia = (d) => DIAS_CURTOS[d.getDay()][0];
// "Hoje", "Ontem", "Sex, 19/12"
export function tituloDoDia(dia, agora) {
  const hoje = normalizarParaISO(agora);
  const iso = normalizarParaISO(dia);
  if (iso === hoje) return 'Hoje';
  if (iso === normalizarParaISO(somarDias(agora, -1))) return 'Ontem';
  return `${DIAS_CURTOS[dia.getDay()]}, ${dataBR(dia)}`;
}
// "14 a 20/12", "28/12 a 03/01"
export function textoDaSemana(domingo) {
  const sabado = somarDias(domingo, 6);
  const ini = domingo.getMonth() === sabado.getMonth() ? doisDigitos(domingo.getDate()) : dataBR(domingo);
  return `${ini} a ${dataBR(sabado)}`;
}

// "Dose 3 de 10" (1.23.5): posição da dose prevista `chave` no tratamento por
// tempo, contando a 1ª (mesmo a fora do horário). Contínuo/sem total: null.
export function numeroDaDose(r, chave) {
  const total = totalDeDoses(r);
  if (!total || !r.inicio) return null;
  const quando = deDataHora(chave);
  const n = dosesEntre(r, deDataHora(r.inicio), new Date(quando.getTime() + 60000)).length + (primeiraForaDoHorario(r) ? 1 : 0);
  return n >= 1 && n <= total ? { n, total } : null;
}
export const ehUltimaDose = (r, chave) => {
  const x = numeroDaDose(r, chave);
  return !!x && x.n === x.total;
};

// Resumo de um tratamento por tempo (1.23.6, cartão do Histórico): doses
// previstas até o fim (ou até o "Parei"), quantas tomadas, puladas e sem
// marcar. A 1ª fora do horário conta como tomada. Contínuo: null.
export function resumoDoTratamento(r) {
  if (r.continuo || !r.inicio || !totalDeDoses(r)) return null;
  const doses = dosesEntre(r, deDataHora(r.inicio), deDataHora('2999-01-01T00:00'));
  const extra = primeiraForaDoHorario(r) ? 1 : 0;
  const tomou = doses.filter((d) => d.marca?.em).length + extra;
  const pulou = doses.filter((d) => d.marca?.pulou).length;
  return { previstas: doses.length + extra, tomou, pulou, semMarcar: doses.length + extra - tomou - pulou };
}
// "Tomou 9 de 10 doses · 1 pulada · 1 sem marcar"
export function textoResumoDoTratamento(r, proprio) {
  const x = resumoDoTratamento(r);
  if (!x || !x.previstas) return null;
  return [
    `${verbos(proprio).tomei} ${x.tomou} de ${x.previstas} ${x.previstas === 1 ? 'dose' : 'doses'}`,
    x.pulou && `${x.pulou} ${x.pulou === 1 ? 'pulada' : 'puladas'}`,
    x.semMarcar && `${x.semMarcar} sem marcar`,
  ]
    .filter(Boolean)
    .join(' · ');
}

// "Já estou tomando" (1.23.5): as doses previstas que já passaram contam como
// tomadas no horário previsto (a pessoa disse que está tomando; dá para
// desmarcar). Só as dos últimos DIAS_DE_MARCACOES, que é o que fica guardado.
export function tomadasAteAgora(r, agora) {
  if (!r.inicio) return r.tomadas || {};
  const de = deDataHora(r.inicio);
  const corte = somarDias(agora, -(DIAS_DE_MARCACOES - 1));
  const tomadas = { ...(r.tomadas || {}) };
  dosesEntre(r, de > corte ? de : corte, agora).forEach((d) => {
    if (!tomadas[d.chave]) tomadas[d.chave] = { em: d.chave };
  });
  return tomadas;
}

// Marca uma dose: `marca` = { em: 'aaaa-mm-ddThh:mm' } | { pulou: true } | null (desmarca).
// Limpa as marcações antigas.
export function comMarca(r, chave, marca, agora) {
  const corte = paraDataHora(somarDias(agora, -DIAS_DE_MARCACOES));
  const tomadas = Object.fromEntries(Object.entries(r.tomadas || {}).filter(([k]) => k >= corte && k !== chave));
  if (marca) tomadas[chave] = marca;
  return tomadas;
}

// Horário previsto mais perto de `hora` no mesmo dia, até 30 min (ou null).
export function horarioMaisPerto(horarios, hora) {
  const h = paraMinutos(hora);
  const perto = (horarios || [])
    .map((x) => ({ x, d: Math.abs(paraMinutos(x) - h) }))
    .filter((o) => o.d <= 30)
    .sort((a, b) => a.d - b.d)[0];
  return perto ? perto.x : null;
}

// "Comecei" com a 1ª dose em `quando`: `seguir` = os horários passam a contar
// dessa hora (de N em N h); senão, ficam os de antes. A 1ª dose fica marcada
// como tomada quando cai num horário previsto (até 30 min de diferença).
export function dadosDoComeco(r, quando, seguir) {
  const tomouEm = paraDataHora(quando);
  const hora = tomouEm.slice(11);
  const horarios = seguir && r.intervalo ? horariosAPartirDe(hora, r.intervalo) : r.horarios || [];
  const dose = seguir ? hora : horarioMaisPerto(horarios, hora);
  const primeiro = seguir && r.intervalo ? { primeiroHorario: hora } : {};
  if (!dose) return { inicio: tomouEm, horarios, tomadas: {}, primeiraForaDoHorario: true, ...primeiro };
  const chave = `${tomouEm.slice(0, 10)}T${dose}`;
  return { inicio: chave < tomouEm ? chave : tomouEm, horarios, tomadas: { [chave]: { em: tomouEm } }, primeiraForaDoHorario: false, ...primeiro };
}

// "Corrigir 1ª dose" (1.23.8, pedido do usuário): o remédio passa a começar
// em `quando` (mesma regra do "Comecei", mantendo os horários). Marcações de
// antes do novo começo saem; se o novo começo é ANTES do antigo, as doses
// entre os dois (de antes do cadastro) entram como tomadas no horário
// previsto, como no "Já estou tomando".
export function dadosDaCorrecao(r, quando, agora) {
  const comeco = dadosDoComeco(r, quando, false);
  const tomadas = Object.fromEntries(Object.entries(r.tomadas || {}).filter(([k]) => k >= comeco.inicio));
  Object.assign(tomadas, comeco.tomadas);
  if (r.inicio && comeco.inicio < r.inicio) {
    const antigo = deDataHora(r.inicio);
    const novo = { ...r, inicio: comeco.inicio, primeiraForaDoHorario: comeco.primeiraForaDoHorario, tomadas };
    dosesEntre(novo, deDataHora(comeco.inicio), antigo < agora ? antigo : agora).forEach((d) => {
      if (!tomadas[d.chave]) tomadas[d.chave] = { em: d.chave };
    });
  }
  return { inicio: comeco.inicio, primeiraForaDoHorario: comeco.primeiraForaDoHorario, tomadas };
}

// Remédios receitados no "Como foi?" → remédios novos da aba (ainda não
// começados), sem repetir os que já foram criados desta consulta.
export function remediosDaConsulta(receitados, membroId, consultaId, existentes) {
  const jaTem = new Set((existentes || []).filter((r) => r.consultaId === consultaId).map((r) => r.receitadoId));
  return (receitados || [])
    .filter((r) => r.nome && !jaTem.has(r.id))
    .map((r) => {
      const intervalo = intervaloDoTexto(r.uso);
      return {
        membroId,
        nome: r.nome,
        dose: r.uso || null,
        intervalo,
        horarios: intervalo ? horariosSugeridos(intervalo) : [],
        continuo: !!r.continuo,
        dias: r.continuo ? null : diasDoTexto(r.duracao),
        inicio: null,
        mostrarNome: true,
        parouEm: null,
        consultaId,
        receitadoId: r.id,
        tomadas: {},
      };
    });
}

// Remédios de uso contínuo da Ficha antiga (até 1.22) → aba, sem horário.
// Já em uso: começam hoje (contínuo não tem fim).
export function remediosDaFichaAntiga(ficha, membroId, existentes, agora) {
  if (!ficha?.remedios?.length || ficha.remediosCopiados) return [];
  const jaTem = new Set((existentes || []).map((r) => r.copiadoDaFicha).filter(Boolean));
  return ficha.remedios
    .filter((r) => r.nome && !jaTem.has(r.id))
    .map((r) => ({
      membroId,
      nome: r.nome,
      dose: r.uso || null,
      intervalo: intervaloDoTexto(r.uso),
      horarios: [],
      continuo: true,
      dias: null,
      inicio: paraDataHora(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())),
      mostrarNome: true,
      parouEm: null,
      consultaId: r.consultaId || null,
      copiadoDaFicha: r.id,
      tomadas: {},
    }));
}

// Formulário → documento (campos limpos).
export function remedioParaSalvar(form) {
  const intervalo = INTERVALOS.includes(form.intervalo) ? form.intervalo : null;
  const dias = Number(form.dias);
  const horarios = [...new Set((form.horarios || []).filter(horaValida))].sort();
  return {
    nome: (form.nome || '').trim(),
    dose: (form.dose || '').trim() || null,
    intervalo,
    horarios,
    primeiroHorario: horarios.includes(form.primeiro) ? form.primeiro : horarios[0] || null,
    continuo: !!form.continuo,
    dias: form.continuo ? null : Number.isInteger(dias) && dias > 0 ? dias : null,
    mostrarNome: form.mostrarNome !== false,
  };
}

// ---------- Avisos no celular ----------
// Contínuo: um aviso que se repete todo dia em cada horário (o celular repete
// sozinho, mesmo sem abrir o app). Por tempo: uma dose por aviso, até o fim.
// Segundo aviso: só das doses das próximas 24 h ainda não marcadas (é
// refeito quando o app abre). Até LIMITE_LEMBRETES_REMEDIOS, os diários antes.
export const PREFIXO_REMEDIOS = 'remedios:';
export const LIMITE_LEMBRETES_REMEDIOS = 20; // 24 até a 1.23 (os Hábitos dividem os 64 do iPhone)
export const CATEGORIA_REMEDIO = 'remedio'; // botão "Tomei" (dono da conta)
export const CATEGORIA_REMEDIO_OUTRO = 'remedioOutro'; // botão "Tomou" (outra pessoa)

// `ultima` (1.23.6, pedido do usuário): a última dose do tratamento avisa que é a última.
function textos(r, membro, hora, ultima = false) {
  const titulo = r.mostrarNome === false ? `${membro.nome}: hora do remédio` : `${membro.nome}: ${r.nome}`;
  const corpo =
    r.mostrarNome === false
      ? ultima
        ? `Última dose do tratamento, das ${hora}`
        : `Dose das ${hora}`
      : [ultima && 'Última dose do tratamento', r.dose, `dose das ${hora}`].filter(Boolean).join(' · ');
  return { titulo, corpo };
}

export function lembretesDeRemedios(remedios, membros, agora) {
  const ativos = new Map((membros || []).filter((m) => m.ativo !== false).map((m) => [m.id, m]));
  const diarios = [];
  const unicos = [];
  const amanha = new Date(agora.getTime() + 24 * 3600000);
  (remedios || []).forEach((r) => {
    const membro = ativos.get(r.membroId);
    if (!membro || situacaoDoRemedio(r, agora) !== 'emUso' || !r.horarios?.length) return;
    const categoria = isMembroProprietario(membro) ? CATEGORIA_REMEDIO : CATEGORIA_REMEDIO_OUTRO;
    const dados = (hora, chave = null) => ({ modulo: 'remedios', membroId: r.membroId, remedioId: r.id, hora, chave });
    if (r.continuo) {
      r.horarios.forEach((hora) => {
        const [h, m] = hora.split(':').map(Number);
        diarios.push({ id: `${PREFIXO_REMEDIOS}${r.id}:d${hora.replace(':', '')}`, diario: { hora: h, minuto: m }, ...textos(r, membro, hora), dados: dados(hora), categoria });
      });
    } else {
      dosesEntre(r, agora, deDataHora('2999-01-01T00:00')).forEach((d) => {
        if (d.marca) return;
        unicos.push({ id: `${PREFIXO_REMEDIOS}${r.id}:${d.chave}`, quando: d.quando, ...textos(r, membro, d.hora, ehUltimaDose(r, d.chave)), dados: dados(d.hora, d.chave), categoria });
      });
    }
    // Segundo aviso das doses das próximas 24 h (e da que acabou de passar).
    dosesEntre(r, new Date(agora.getTime() - MINUTOS_SEGUNDO_AVISO * 60000), amanha).forEach((d) => {
      if (d.marca) return;
      const quando = new Date(d.quando.getTime() + MINUTOS_SEGUNDO_AVISO * 60000);
      if (quando <= agora) return;
      unicos.push({
        id: `${PREFIXO_REMEDIOS}${r.id}:${d.chave}:2`,
        quando,
        titulo: r.mostrarNome === false ? `${membro.nome}: hora do remédio` : `${membro.nome}: ${r.nome}`,
        corpo: !r.continuo && ehUltimaDose(r, d.chave) ? `A última dose (das ${d.hora}) ainda não foi marcada.` : `A dose das ${d.hora} ainda não foi marcada.`,
        dados: dados(d.hora, d.chave),
        categoria,
      });
    });
  });
  const futuros = unicos.filter((a) => a.quando > agora).sort((a, b) => a.quando - b.quando || a.id.localeCompare(b.id));
  return [...diarios, ...futuros].slice(0, LIMITE_LEMBRETES_REMEDIOS);
}

// Dose que a notificação "Tomei" marca: a chave do aviso (por tempo) ou o dia
// em que o aviso diário chegou + o horário.
export function chaveDaNotificacao(dados, entregueEm) {
  if (dados?.chave) return dados.chave;
  return `${normalizarParaISO(entregueEm)}T${dados.hora}`;
}
