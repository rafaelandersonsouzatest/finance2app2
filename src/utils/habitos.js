// Regras do módulo Hábitos (1.24.0) — funções puras, testadas em
// utils/__tests__/habitos.test.js. Telas: screens/HabitosScreen.js (semana e
// roda do mês) e screens/HabitoScreen.js (detalhe); dados: hooks/useHabitos.js.
//
// Um documento por hábito em users/{uid}/habitos/{id}:
//   nome, icone, cor (da paleta habitPalette (arquivo de cores do app) — é dado, escolhido pela pessoa)
//   tipo: 'simNao' | 'quantidade' | 'tempo' | 'intensidade' | 'parar' | 'jejum' (1.24.2: ficar um tempo sem algo)
//   jejum (só no tipo jejum): { modo: 'dia' | 'horas', horas: 16 | null (null = sem tempo marcado) }
//   meta (quantidade: ex. 8; tempo: minutos), unidade (quantidade: 'copos')
//   niveis ['Leve','Média','Forte'] e anotarTempo (intensidade), variacoes ['Treino A', …] (opcional)
//   frequencia { tipo: 'todoDia' | 'diasDaSemana' | 'vezesPorSemana', dias: [0..6] (0 = domingo), vezes }
//   periodo 'manha' | 'tarde' | 'noite' | 'qualquer'; lembrete { hora: 'hh:mm' } ou null
//   inicio 'aaaa-mm-dd'; ordem (número); arquivadoEm 'aaaa-mm-dd' ou null
//   fim (1.24.1, opcional): { tipo: 'data', ate: 'aaaa-mm-dd' } | { tipo: 'proposito', texto } | null;
//   concluidoEm 'aaaa-mm-dd' (concluído também tem arquivadoEm: sai da lista e dos avisos)
//   foraDoAr [{ de, ate }] — tempo arquivado antes de "Retomar de onde parei" (não conta como falta)
//   pausas [{ de, ate, motivo }]; marcosVistos ['7d', '4s', …]
//   registros { 'aaaa-mm-dd': { feito } | { v } | { nivel, variacao, min, nota } | { escorregou, nota } | { naoFez } }
//     (`v` = quantidade ou minutos; `nota` em qualquer um)
//     jejum: dia inteiro { feito } | { quebrou }; horas { inicio, fim?, quebrou? } (ms; conta no dia em que
//     começou, decisão do usuário) ou, marcado depois, { feito, horas }
//
// Decisões do usuário (2026-12-22): só do usuário principal; para todos;
// "Chama" é o nome da sequência; abre na Semana; lembrete do "X vezes por
// semana" só nos dias que faltam para completar a semana; "Escorreguei" zera a
// chama (a % do mês continua contando); pausa rígida — nunca para trás, até
// 14 dias por pausa, 30 por ano por hábito, com motivo, e "Pausar todos";
// arquivado retomado pergunta "de onde parei" ou "do zero".
import { normalizarParaISO } from './formatarData';

// ---------- Datas (sempre 'aaaa-mm-dd', no horário do celular) ----------
export const isoDe = (d) => normalizarParaISO(d);
export const dataDe = (iso) => {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
};
export const somarDiasISO = (iso, n) => {
  const d = dataDe(iso);
  d.setDate(d.getDate() + n);
  return isoDe(d);
};
export const diaDaSemanaISO = (iso) => dataDe(iso).getDay();
// Domingo da semana do dia (semana de domingo a sábado, igual aos Remédios).
export const domingoDe = (iso) => somarDiasISO(iso, -diaDaSemanaISO(iso));
export const diasDaSemanaISO = (domingo) => Array.from({ length: 7 }, (_, k) => somarDiasISO(domingo, k));
export const diasEntre = (de, ate) => Math.round((dataDe(ate) - dataDe(de)) / 86400000) + 1;
export const diasDoMes = (ano, mes) => new Date(ano, mes, 0).getDate(); // mes 1–12
const doisDigitos = (n) => String(n).padStart(2, '0');
export const isoDoMes = (ano, mes, dia) => `${ano}-${doisDigitos(mes)}-${doisDigitos(dia)}`;

export const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const LETRAS_DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const dataCurta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
export const textoDoMes = (ano, mes) => `${MESES[mes - 1][0].toUpperCase()}${MESES[mes - 1].slice(1)} ${ano}`;
export const mesCurto = (iso) => `${MESES_CURTOS[Number(iso.slice(5, 7)) - 1]}/${iso.slice(0, 4)}`;
export function tituloDoDia(iso, hoje) {
  if (iso === hoje) return 'Hoje';
  if (iso === somarDiasISO(hoje, -1)) return 'Ontem';
  return `${DIAS_CURTOS[diaDaSemanaISO(iso)]}, ${dataCurta(iso)}`;
}
export function textoDaSemana(domingo) {
  const sabado = somarDiasISO(domingo, 6);
  return domingo.slice(5, 7) === sabado.slice(5, 7)
    ? `${domingo.slice(8, 10)} a ${dataCurta(sabado)}`
    : `${dataCurta(domingo)} a ${dataCurta(sabado)}`;
}

// ---------- Opções ----------
export const TIPOS = [
  { id: 'simNao', nome: 'Sim / não', exemplo: 'Fez ou não fez' },
  { id: 'quantidade', nome: 'Quantidade', exemplo: 'Ex.: 8 copos' },
  { id: 'tempo', nome: 'Tempo', exemplo: 'Ex.: 20 min' },
  { id: 'intensidade', nome: 'Intensidade', exemplo: 'Leve, média, forte' },
  { id: 'parar', nome: 'Parar', exemplo: 'Ex.: sem refrigerante' },
  { id: 'jejum', nome: 'Jejum / Propósito', exemplo: 'Ficar um tempo sem algo' },
];
export const HORAS_DE_JEJUM = [2, 12, 16, 24, 48];
export const PERIODOS = [
  { id: 'manha', nome: 'Manhã', icone: 'weather-sunset-up' },
  { id: 'tarde', nome: 'Tarde', icone: 'weather-sunny' },
  { id: 'noite', nome: 'Noite', icone: 'weather-night' },
  { id: 'qualquer', nome: 'Qualquer hora', icone: 'clock-outline' },
];
export const NIVEIS_PADRAO = ['Leve', 'Média', 'Forte'];
export const ICONES = [
  'check-circle-outline', 'cup-water', 'book-open-variant', 'dumbbell', 'walk', 'run', 'bike', 'meditation', 'yoga',
  'power-sleep', 'food-apple-outline', 'cup-off-outline', 'smoking-off', 'pill', 'tooth-outline', 'piggy-bank-outline',
  'broom', 'music', 'pencil', 'translate', 'heart-pulse', 'emoticon-happy-outline', 'cellphone-off', 'leaf',
];
export const MOTIVOS_PAUSA = ['Férias', 'Doença', 'Viagem', 'Outro'];
export const PAUSA_MAX_DIAS = 14;
export const PAUSA_DIAS_POR_ANO = 30;

// Modelos prontos: escolher um abre o formulário já preenchido (não cria sozinho).
// `cor`: posição na paleta (habitPalette (arquivo de cores do app)).
export const MODELOS = [
  { id: 'agua', nome: 'Beber água', icone: 'cup-water', cor: 1, tipo: 'quantidade', meta: 8, unidade: 'copos', periodo: 'qualquer' },
  { id: 'ler', nome: 'Ler', icone: 'book-open-variant', cor: 2, tipo: 'tempo', meta: 20, periodo: 'noite' },
  {
    id: 'academia', nome: 'Academia', icone: 'dumbbell', cor: 0, tipo: 'intensidade', niveis: NIVEIS_PADRAO,
    variacoes: ['Treino A', 'Treino B', 'Treino C'], anotarTempo: true,
    frequencia: { tipo: 'vezesPorSemana', dias: [], vezes: 4 }, periodo: 'manha',
  },
  { id: 'caminhar', nome: 'Caminhar', icone: 'walk', cor: 3, tipo: 'tempo', meta: 30, periodo: 'manha' },
  { id: 'meditar', nome: 'Meditar', icone: 'meditation', cor: 4, tipo: 'tempo', meta: 10, periodo: 'manha' },
  { id: 'dormir', nome: 'Dormir cedo', icone: 'power-sleep', cor: 6, tipo: 'simNao', periodo: 'noite' },
  { id: 'frutas', nome: 'Comer frutas', icone: 'food-apple-outline', cor: 3, tipo: 'quantidade', meta: 3, unidade: 'porções', periodo: 'qualquer' },
  { id: 'refri', nome: 'Sem refrigerante', icone: 'cup-off-outline', cor: 5, tipo: 'parar', periodo: 'qualquer' },
  { id: 'fumar', nome: 'Parar de fumar', icone: 'smoking-off', cor: 7, tipo: 'parar', periodo: 'qualquer' },
  // Jejum: o nome fica para a pessoa ("Sem açúcar"); já vem com propósito e a pergunta às 21:00.
  { id: 'jejum', nome: 'Jejum / Propósito', nomeNoFormulario: '', icone: 'food-off-outline', cor: 2, tipo: 'jejum', periodo: 'qualquer',
    jejum: { modo: 'dia', comTempo: true, horas: '16' }, fim: { tipo: 'proposito', texto: '' }, lembrete: { hora: '21:00' } },
];

// Formulário vazio (ou de um modelo). `paleta`: habitPalette (arquivo de cores do app).
export function formularioDe(modelo, paleta) {
  return {
    nome: modelo?.nomeNoFormulario ?? modelo?.nome ?? '',
    icone: modelo?.icone || 'check-circle-outline',
    cor: paleta[modelo?.cor ?? 0] || paleta[0],
    tipo: modelo?.tipo || 'simNao',
    meta: modelo?.meta ? String(modelo.meta) : '',
    unidade: modelo?.unidade || '',
    niveis: modelo?.niveis || NIVEIS_PADRAO,
    variacoes: modelo?.variacoes || [],
    anotarTempo: !!modelo?.anotarTempo,
    frequencia: modelo?.frequencia || { tipo: 'todoDia', dias: [], vezes: 3 },
    periodo: modelo?.periodo || 'qualquer',
    lembrete: modelo?.lembrete || null,
    // Tem um fim? null | { tipo: 'data', dias: '21' } | { tipo: 'proposito', texto }
    fim: modelo?.fim || null,
    jejum: modelo?.jejum || { modo: 'dia', comTempo: true, horas: '16' },
    // Quando começou (1.24.3): hoje ou antes (retroativo); editando, só para trás.
    inicio: isoDe(new Date()),
    inicioOriginal: null,
    preencher: null, // começo no passado: true = "Cumpri todos os dias", false = "Vou marcar um por um"
  };
}

// Formulário a partir de um hábito salvo (editar).
export const formularioDoHabito = (h) => ({
  ...formularioDe(null, [h.cor]),
  nome: h.nome,
  icone: h.icone,
  cor: h.cor,
  tipo: h.tipo,
  meta: h.meta ? String(h.meta) : '',
  unidade: h.unidade || '',
  niveis: h.niveis?.length ? h.niveis : NIVEIS_PADRAO,
  variacoes: h.variacoes || [],
  anotarTempo: !!h.anotarTempo,
  frequencia: { tipo: 'todoDia', dias: [], vezes: 3, ...(h.frequencia || {}) },
  periodo: h.periodo || 'qualquer',
  lembrete: h.lembrete || null,
  fim: !h.fim
    ? null
    : h.fim.tipo === 'data'
      ? { tipo: 'data', dias: String(diasEntre(h.inicio, h.fim.ate)) }
      : { tipo: 'proposito', texto: h.fim.texto || '' },
  jejum: h.jejum
    ? { modo: h.jejum.modo, comTempo: h.jejum.modo === 'dia' || !!h.jejum.horas, horas: String(h.jejum.horas || 16) }
    : { modo: 'dia', comTempo: true, horas: '16' },
  inicio: h.inicio,
  inicioOriginal: h.inicio,
});

const precisaDeMeta = (tipo) => tipo === 'quantidade' || tipo === 'tempo';

// O que falta para salvar (null = pronto).
export function faltaNoFormulario(form) {
  if (!form.nome.trim()) return 'Dê um nome ao hábito.';
  if (form.inicio && form.inicio > isoDe(new Date())) return 'A data de começo não pode ser no futuro.';
  if (form.inicio && form.inicioOriginal && form.inicio > form.inicioOriginal) return 'A data de começo só pode ir para antes.';
  if (precisaPerguntarRetroativo(form, form.inicioOriginal || isoDe(new Date())) && typeof form.preencher !== 'boolean')
    return 'Os dias desde o começo: cumpriu todos ou vai marcar um por um?';
  if (precisaDeMeta(form.tipo) && !(Number(form.meta) > 0)) return form.tipo === 'tempo' ? 'Quantos minutos por dia?' : 'Qual a meta por dia?';
  if (form.tipo === 'intensidade' && !form.niveis.filter((n) => n.trim()).length) return 'Deixe pelo menos um nível.';
  if (form.tipo !== 'parar' && form.frequencia.tipo === 'diasDaSemana' && !form.frequencia.dias.length) return 'Escolha os dias da semana.';
  if (form.tipo === 'jejum' && form.jejum.modo === 'horas' && form.jejum.comTempo && !(Number(form.jejum.horas) > 0)) return 'Quantas horas de jejum?';
  if (form.fim?.tipo === 'data' && !(Number(form.fim.dias) > 0)) return 'Por quantos dias?';
  if (form.fim?.tipo === 'proposito' && !form.fim.texto?.trim()) return 'Até quando? (ex.: receber a resposta)';
  return null;
}

// O fim a gravar: "21 dias" vira a data do último dia, contando do início do hábito.
const fimParaSalvar = (fim, inicio) =>
  !fim ? null : fim.tipo === 'data' ? { tipo: 'data', ate: somarDiasISO(inicio, Number(fim.dias) - 1) } : { tipo: 'proposito', texto: fim.texto.trim() };

// Campos a gravar (sem registros: esses só mudam ao marcar). `inicio`: do hábito (para o fim por dias).
export function habitoParaSalvar(form, inicio) {
  const tipo = form.tipo;
  const f = form.frequencia;
  return {
    nome: form.nome.trim(),
    icone: form.icone,
    cor: form.cor,
    tipo,
    meta: precisaDeMeta(tipo) ? Number(form.meta) : null,
    unidade: tipo === 'quantidade' ? form.unidade.trim() || 'vezes' : tipo === 'tempo' ? 'min' : null,
    niveis: tipo === 'intensidade' ? form.niveis.map((n) => n.trim()).filter(Boolean) : null,
    anotarTempo: tipo === 'intensidade' ? !!form.anotarTempo : false,
    variacoes: tipo === 'parar' || tipo === 'jejum' ? [] : form.variacoes.map((v) => v.trim()).filter(Boolean),
    jejum: tipo === 'jejum' ? { modo: form.jejum.modo, horas: form.jejum.modo === 'horas' && form.jejum.comTempo ? Number(form.jejum.horas) : null } : null,
    frequencia:
      tipo === 'parar'
        ? { tipo: 'todoDia', dias: [], vezes: 7 }
        : {
            tipo: f.tipo,
            dias: f.tipo === 'diasDaSemana' ? [...f.dias].sort((a, b) => a - b) : [],
            vezes: f.tipo === 'vezesPorSemana' ? Math.max(1, Math.min(6, Number(f.vezes) || 1)) : 7,
          },
    periodo: form.periodo,
    lembrete: form.lembrete?.hora ? { hora: form.lembrete.hora } : null,
    fim: fimParaSalvar(form.fim, inicio),
  };
}

// Documento novo (criar): o hábito começa hoje.
export const habitoNovo = (form, hoje, ordem) => ({
  ...habitoParaSalvar(form, hoje),
  inicio: hoje,
  ordem,
  arquivadoEm: null,
  foraDoAr: [],
  pausas: [],
  marcosVistos: [],
  registros: {},
});

// ---------- Textos ----------
export function textoFrequencia(h) {
  const f = h.frequencia || { tipo: 'todoDia' };
  if (h.tipo === 'parar') return 'Parar';
  if (f.tipo === 'vezesPorSemana') return `${f.vezes}x por semana`;
  if (f.tipo === 'diasDaSemana') {
    const nomes = (f.dias || []).map((d) => DIAS_CURTOS[d].toLowerCase());
    if (!nomes.length) return 'Nenhum dia';
    if (nomes.length === 7) return 'Todo dia';
    const t = nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
    return t[0].toUpperCase() + t.slice(1);
  }
  return 'Todo dia';
}
export const textoChama = (n, unidade) =>
  unidade === 'semanas' ? `${n} ${n === 1 ? 'semana' : 'semanas'}` : `${n} ${n === 1 ? 'dia' : 'dias'}`;
export const textoMeta = (h) =>
  h.tipo === 'tempo'
    ? `${h.meta} min`
    : h.tipo === 'quantidade'
      ? `${h.meta} ${h.unidade || ''}`.trim()
      : h.tipo === 'jejum'
        ? h.jejum?.modo === 'dia' ? 'dia inteiro' : h.jejum?.horas ? `${h.jejum.horas} h` : 'sem tempo marcado'
        : '';
export const estaArquivado = (h) => !!h.arquivadoEm;
export const estaConcluido = (h) => !!h.concluidoEm;
// Arquivados de verdade (os concluídos têm a lista deles).
export const soArquivados = (habitos) => habitos.filter((h) => estaArquivado(h) && !estaConcluido(h));
export const concluidos = (habitos) => habitos.filter(estaConcluido).sort((a, b) => (a.concluidoEm < b.concluidoEm ? 1 : -1));
export const textoArquivado = (h) => `até ${mesCurto(h.arquivadoEm)}`;

// ---------- O dia de um hábito ----------
export const pausaEm = (h, iso) => (h.pausas || []).find((p) => p.de <= iso && iso <= p.ate) || null;
const foraDoArEm = (h, iso) => (h.foraDoAr || []).some((p) => p.de <= iso && iso <= p.ate) || (!!h.arquivadoEm && iso >= h.arquivadoEm);

// ---------- Jejum (1.24.2) ----------
// Dia inteiro: a pessoa confirma ("Consegui" / "Quebrei o jejum"). Horas: "Comecei" guarda a hora
// (o relógio conta mesmo com o app fechado); com tempo marcado o dia conta sozinho quando completa,
// sem tempo marcado conta ao tocar em "Terminei". Conta no dia em que começou.
// Estender (pedido do usuário): o relógio SEGUE depois da meta até "Terminei" (vale o tempo real) e,
// antes da meta, dá para aumentá-la só deste jejum (`meta` no registro, em horas). Esqueceu o
// "Terminei"? Passadas 12 h além da meta, vale o tempo planejado. "Terminei em outro horário" e
// "Ajustar início" corrigem a hora de quem esqueceu de tocar na hora certa.
export const SEGUE_ALEM_DA_META_HORAS = 12;
export const metaDoJejum = (h, reg) => (h.jejum?.modo === 'horas' ? reg?.meta ?? h.jejum.horas ?? null : null);
export const emAndamento = (reg) => !!reg?.inicio && !reg.fim && !reg.quebrou;
export const minutosDoJejum = (reg, agoraMs) =>
  reg?.inicio ? Math.max(0, Math.floor(((reg.fim ?? agoraMs) - reg.inicio) / 60000)) : reg?.horas ? reg.horas * 60 : 0;
export const passouDaMeta = (h, reg, agoraMs) => {
  const m = metaDoJejum(h, reg);
  return !!m && !!reg?.inicio && minutosDoJejum(reg, agoraMs) >= m * 60;
};
const esquecido = (h, reg, agoraMs) => {
  const m = metaDoJejum(h, reg);
  return !!m && emAndamento(reg) && minutosDoJejum(reg, agoraMs) > (m + SEGUE_ALEM_DA_META_HORAS) * 60;
};
// Quanto durou (minutos) — o esquecido vale o tempo planejado.
export const duracaoDoJejum = (h, reg, agoraMs) => (esquecido(h, reg, agoraMs) ? metaDoJejum(h, reg) * 60 : minutosDoJejum(reg, agoraMs));
export function jejumCumprido(h, reg, agoraMs) {
  if (!reg || reg.quebrou) return false;
  if (reg.feito) return true;
  if (h.jejum?.modo !== 'horas' || !reg.inicio) return false;
  return metaDoJejum(h, reg) ? passouDaMeta(h, reg, agoraMs) : !!reg.fim;
}
// O jejum que está correndo agora (pode ter começado ontem; segue depois da meta): { dia, reg } ou null.
export function jejumAtual(h, agoraMs) {
  if (h.tipo !== 'jejum' || h.jejum?.modo !== 'horas') return null;
  const dias = Object.keys(h.registros || {}).sort().reverse().slice(0, 4);
  const dia = dias.find((d) => emAndamento(h.registros[d]) && !esquecido(h, h.registros[d], agoraMs));
  return dia ? { dia, reg: h.registros[dia] } : null;
}
// "45 min", "3h20", "16 h"
export function textoHoras(min) {
  if (min < 60) return `${min} min`;
  const m = min % 60;
  return m ? `${Math.floor(min / 60)}h${String(m).padStart(2, '0')}` : `${min / 60} h`;
}
// Relógio da tela grande: "12:34:05"
export function textoRelogio(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const dois = (n) => String(n).padStart(2, '0');
  return `${Math.floor(t / 3600)}:${dois(Math.floor((t % 3600) / 60))}:${dois(t % 60)}`;
}
export const comecarJejum = (h, agoraMs) => comRegistro(h, isoDe(new Date(agoraMs)), { inicio: agoraMs });
export const terminarJejum = (h, dia, fimMs) => comRegistro(h, dia, { ...h.registros?.[dia], fim: fimMs });
export const quebrarJejum = (h, dia, agoraMs) =>
  comRegistro(h, dia, h.jejum?.modo === 'horas' && h.registros?.[dia]?.inicio ? { ...h.registros[dia], fim: agoraMs, quebrou: true } : { nota: h.registros?.[dia]?.nota, quebrou: true });
export const estenderJejum = (h, dia, horasMais) => {
  const reg = h.registros?.[dia] || {};
  return comRegistro(h, dia, { ...reg, meta: (metaDoJejum(h, reg) || 0) + horasMais });
};
// Ajustar a hora do começo: o jejum passa para o dia da nova hora (conta no dia em que começou).
export function ajustarInicioJejum(h, dia, inicioMs) {
  const novoDia = isoDe(new Date(inicioMs));
  const registros = comRegistro(h, dia, null);
  return comRegistro({ registros }, novoDia, { ...h.registros?.[dia], inicio: inicioMs });
}
// Erro ao escolher outra hora para o começo ou o fim (null = pode).
export function erroDoHorario(h, dia, qual, ms, agoraMs) {
  const reg = h.registros?.[dia] || {};
  if (ms > agoraMs) return qual === 'inicio' ? 'Não dá para começar no futuro.' : 'Não dá para terminar no futuro.';
  if (qual === 'fim' && ms <= reg.inicio) return 'O fim tem que ser depois do começo.';
  if (qual === 'inicio') {
    if (reg.fim && ms >= reg.fim) return 'O começo tem que ser antes do fim.';
    const novoDia = isoDe(new Date(ms));
    if (novoDia !== dia && h.registros?.[novoDia]) return 'Nesse dia já tem um jejum marcado.';
  }
  return null;
}
// O maior jejum de horas já feito (minutos), para o detalhe.
export const maiorJejum = (h, agoraMs) =>
  Object.values(h.registros || {}).reduce((m, reg) => (jejumCumprido(h, reg, agoraMs) ? Math.max(m, duracaoDoJejum(h, reg, agoraMs)) : m), 0);

export function cumpriu(h, reg) {
  if (!reg || reg.naoFez) return false;
  switch (h.tipo) {
    case 'quantidade':
    case 'tempo':
      return (reg.v || 0) >= (h.meta || 1);
    case 'intensidade':
      return !!reg.nivel || !!reg.feito;
    case 'parar':
      return !reg.escorregou;
    case 'jejum':
      return jejumCumprido(h, reg, Date.now());
    default:
      return !!reg.feito;
  }
}
const parte = (h, reg) => (h.tipo === 'quantidade' || h.tipo === 'tempo') && !reg?.naoFez && (reg?.v || 0) > 0;
// Quanto da meta (0–1): para a % do mês e a cor dos quadradinhos.
export function fracaoDoDia(h, reg) {
  if (!reg) return 0;
  if (h.tipo === 'quantidade' || h.tipo === 'tempo') return Math.min(1, (reg.v || 0) / (h.meta || 1));
  return cumpriu(h, reg) ? 1 : 0;
}
// Dias feitos na semana do dia (para "X vezes por semana").
export function feitosNaSemana(h, iso, ate = null) {
  return diasDaSemanaISO(domingoDe(iso)).filter((d) => (ate === null || d <= ate) && cumpriu(h, h.registros?.[d])).length;
}
const ehDiaDoHabito = (h, iso) =>
  h.frequencia?.tipo !== 'diasDaSemana' || (h.frequencia.dias || []).includes(diaDaSemanaISO(iso));

// Estado de um dia:
//   'antes' (antes de começar) | 'arquivado' | 'futuro' | 'pausa' | 'feito' | 'parcial'
//   | 'faltou' | 'pendente' (hoje, ainda dá) | 'folga' (não é dia dele) | 'escorregou' (parar)
export function estadoDoDia(h, iso, hoje) {
  if (h.inicio && iso < h.inicio) return 'antes';
  if (foraDoArEm(h, iso)) return 'arquivado';
  if (iso > hoje) return pausaEm(h, iso) ? 'pausa' : 'futuro';
  const reg = h.registros?.[iso];
  if (h.tipo === 'parar') {
    if (reg?.escorregou) return 'escorregou';
    return pausaEm(h, iso) ? 'pausa' : 'feito';
  }
  if (h.tipo === 'jejum' && reg?.quebrou) return 'escorregou';
  if (cumpriu(h, reg)) return 'feito';
  if (h.tipo === 'jejum' && emAndamento(reg)) return 'pendente'; // começou e ainda corre (até depois da meia-noite)
  if (pausaEm(h, iso)) return 'pausa';
  if (parte(h, reg)) return 'parcial';
  if (reg?.naoFez) return 'faltou';
  if (h.frequencia?.tipo === 'vezesPorSemana') {
    if (iso === hoje && feitosNaSemana(h, iso) < h.frequencia.vezes) return 'pendente';
    return 'folga';
  }
  if (!ehDiaDoHabito(h, iso)) return 'folga';
  return iso === hoje ? 'pendente' : 'faltou';
}

// ---------- Chama (sequência) ----------
// Uma passada do começo até hoje: cada dia (ou semana, no "X vezes por semana")
// conta, é pulado (folga, pausa, arquivado, hoje ainda em aberto) ou quebra.
// Devolve { atual, melhor, unidade: 'dias' | 'semanas' }.
export function chamaDoHabito(h, hoje) {
  const inicio = h.inicio || hoje;
  let atual = 0;
  let melhor = 0;
  const contar = () => {
    atual += 1;
    melhor = Math.max(melhor, atual);
  };
  if (h.tipo !== 'parar' && h.frequencia?.tipo === 'vezesPorSemana') {
    const semanaDeHoje = domingoDe(hoje);
    for (let dom = domingoDe(inicio); dom <= semanaDeHoje; dom = somarDiasISO(dom, 7)) {
      const dias = diasDaSemanaISO(dom).filter((d) => d <= hoje);
      if (feitosNaSemana(h, dom, hoje) >= h.frequencia.vezes) contar();
      else if (dom === semanaDeHoje) continue;
      else if (dom < inicio || dias.some((d) => pausaEm(h, d) || foraDoArEm(h, d) || d < inicio)) continue;
      else atual = 0;
    }
    return { atual, melhor, unidade: 'semanas' };
  }
  for (let d = inicio; d <= hoje; d = somarDiasISO(d, 1)) {
    const e = estadoDoDia(h, d, hoje);
    if (e === 'feito') contar();
    else if (e === 'escorregou' || e === 'faltou' || (e === 'parcial' && d !== hoje)) atual = 0;
  }
  return { atual, melhor, unidade: 'dias' };
}

// ---------- Marcos ----------
const MARCOS = { dias: [7, 30, 100, 365], semanas: [4, 12, 26, 52] };
const chaveMarco = (n, unidade) => `${n}${unidade === 'semanas' ? 's' : 'd'}`;
// O maior marco já alcançado pela chama atual e ainda não comemorado (ou null).
export function marcoNovo(h, hoje) {
  const { atual, unidade } = chamaDoHabito(h, hoje);
  const vistos = h.marcosVistos || [];
  const alcancados = MARCOS[unidade].filter((m) => m <= atual && !vistos.includes(chaveMarco(m, unidade)));
  if (!alcancados.length) return null;
  const n = alcancados[alcancados.length - 1];
  return { n, unidade, chave: chaveMarco(n, unidade), chavesAte: alcancados.map((m) => chaveMarco(m, unidade)) };
}
// Medalhas do detalhe: os marcos que a melhor chama já passou.
export function medalhas(h, hoje) {
  const { melhor, unidade } = chamaDoHabito(h, hoje);
  return MARCOS[unidade].map((n) => ({ n, unidade, ganhou: melhor >= n }));
}

// ---------- % do mês ----------
// 0–100, ou null se o hábito não tinha dias valendo no mês. Hoje só entra se
// já estiver feito (ainda dá tempo).
export function percentualDoMes(h, ano, mes, hoje) {
  let pontos = 0;
  let dias = 0;
  let feitos = 0;
  for (let k = 1; k <= diasDoMes(ano, mes); k++) {
    const iso = isoDoMes(ano, mes, k);
    if (iso > hoje) break;
    const e = estadoDoDia(h, iso, hoje);
    if (['antes', 'arquivado', 'pausa', 'futuro'].includes(e)) continue;
    if (h.frequencia?.tipo === 'vezesPorSemana' && h.tipo !== 'parar') {
      dias += 1;
      if (e === 'feito') feitos += 1;
      continue;
    }
    if (e === 'folga' || (iso === hoje && e !== 'feito' && e !== 'escorregou')) continue;
    dias += 1;
    pontos += e === 'parcial' ? fracaoDoDia(h, h.registros?.[iso]) : e === 'feito' ? 1 : 0;
  }
  if (!dias) return null;
  if (h.frequencia?.tipo === 'vezesPorSemana' && h.tipo !== 'parar') {
    return Math.round(100 * Math.min(1, feitos / ((h.frequencia.vezes * dias) / 7)));
  }
  return Math.round((100 * pontos) / dias);
}
export function percentualGeralDoMes(habitos, ano, mes, hoje) {
  const ps = habitos.map((h) => percentualDoMes(h, ano, mes, hoje)).filter((p) => p !== null);
  return ps.length ? Math.round(ps.reduce((s, p) => s + p, 0) / ps.length) : null;
}
// Dias em que tudo o que valia foi feito (folga e pausa não contam).
export function diasPerfeitos(habitos, ano, mes, hoje) {
  let n = 0;
  for (let k = 1; k <= diasDoMes(ano, mes); k++) {
    const iso = isoDoMes(ano, mes, k);
    if (iso > hoje) break;
    const valendo = habitos.map((h) => estadoDoDia(h, iso, hoje)).filter((e) => ['feito', 'parcial', 'faltou', 'pendente', 'escorregou'].includes(e));
    if (valendo.length && valendo.every((e) => e === 'feito')) n += 1;
  }
  return n;
}

// ---------- Hoje ----------
export const ativos = (habitos) => habitos.filter((h) => !estaArquivado(h)).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
// { feitos, total } dos hábitos que valem hoje.
export function resumoDeHoje(habitos, hoje) {
  const estados = ativos(habitos).map((h) => estadoDoDia(h, hoje, hoje));
  const valendo = estados.filter((e) => ['feito', 'parcial', 'pendente', 'faltou', 'escorregou'].includes(e));
  return { feitos: valendo.filter((e) => e === 'feito').length, total: valendo.length };
}
// Último registro (intensidade: "Treino B · Forte · 50 min").
export function ultimoRegistro(h, hoje) {
  const dias = Object.keys(h.registros || {}).filter((d) => d <= hoje && cumpriu(h, h.registros[d])).sort();
  const d = dias[dias.length - 1];
  return d ? { dia: d, reg: h.registros[d] } : null;
}
export const textoDoRegistro = (h, reg) =>
  h.tipo === 'jejum'
    ? reg.quebrou
      ? `Quebrou o jejum${reg.inicio ? ` (${textoHoras(minutosDoJejum(reg, Date.now()))})` : ''}`
      : h.jejum?.modo === 'horas' && (reg.inicio || reg.horas)
        ? `${jejumAtual({ ...h, registros: { x: reg } }, Date.now()) ? 'Em jejum há ' : 'Jejum de '}${textoHoras(duracaoDoJejum(h, reg, Date.now()))}`
        : reg.feito ? 'Conseguiu' : ''
    : [reg.variacao, reg.nivel, reg.min ? `${reg.min} min` : null, h.tipo !== 'intensidade' && reg.v ? `${reg.v} ${h.unidade || ''}`.trim() : null]
    .filter(Boolean)
    .join(' · ');

// Linha de baixo do nome, no card.
export function subtituloDoCard(h, hoje) {
  const pausa = pausaEm(h, hoje);
  if (pausa) return `Em pausa até ${dataCurta(pausa.ate)} · ${pausa.motivo}`;
  const reg = h.registros?.[hoje];
  let t;
  if (h.tipo === 'parar') {
    const { atual } = chamaDoHabito(h, hoje);
    return `Parar · ${atual} ${atual === 1 ? 'dia' : 'dias'} sem`;
  }
  if (h.tipo === 'jejum') {
    const agora = Date.now();
    const correndo = jejumAtual(h, agora);
    if (correndo) {
      const min = minutosDoJejum(correndo.reg, agora);
      const meta = metaDoJejum(h, correndo.reg);
      if (!meta) return `Em jejum há ${textoHoras(min)}`;
      return min >= meta * 60 ? `${meta} h feito · seguindo há ${textoHoras(min)}` : `Em jejum · faltam ${textoHoras(Math.max(1, meta * 60 - min))}`;
    }
    if (reg?.quebrou) return 'Quebrou o jejum hoje';
    if (cumpriu(h, reg)) return h.jejum?.modo === 'horas' ? `Jejum de ${textoHoras(duracaoDoJejum(h, reg, agora) || (h.jejum.horas || 0) * 60)} feito hoje` : 'Conseguiu hoje';
    return [h.jejum?.modo === 'horas' ? (h.jejum.horas ? `Jejum de ${h.jejum.horas} h` : 'Jejum livre') : 'Dia inteiro', textoFrequencia(h)].join(' · ');
  }
  if (h.tipo === 'quantidade') t = `${reg?.v || 0} de ${h.meta} ${h.unidade || ''} hoje`.replace('  ', ' ');
  else if (h.tipo === 'tempo') t = `${reg?.v || 0} de ${h.meta} min hoje`;
  else if (cumpriu(h, reg)) t = h.tipo === 'intensidade' ? `${textoDoRegistro(h, reg)} · hoje` : 'Feito hoje';
  else if (reg?.naoFez) t = 'Não fez hoje';
  else {
    const ultimo = h.tipo === 'intensidade' ? ultimoRegistro(h, hoje) : null;
    t = ultimo ? `${textoDoRegistro(h, ultimo.reg)} (${tituloDoDia(ultimo.dia, hoje).toLowerCase()})` : textoFrequencia(h);
  }
  if (h.frequencia?.tipo === 'vezesPorSemana') t += ` · ${feitosNaSemana(h, hoje)} de ${h.frequencia.vezes} na semana`;
  return t;
}

// ---------- Marcar ----------
// Registros novos com o dia `iso` trocado (null apaga).
// Campos vazios saem (o Firestore recusa `undefined`).
export function comRegistro(h, iso, reg) {
  const registros = { ...(h.registros || {}) };
  const limpo = reg ? Object.fromEntries(Object.entries(reg).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false)) : null;
  if (limpo && Object.keys(limpo).length) registros[iso] = limpo;
  else delete registros[iso];
  return registros;
}
// "+1" (quantidade) ou "+n minutos" (tempo).
export function somar(h, iso, n = 1) {
  const atual = h.registros?.[iso];
  const v = Math.max(0, (atual?.naoFez ? 0 : atual?.v || 0) + n);
  const { naoFez, v: _anterior, ...resto } = atual || {};
  return comRegistro(h, iso, v ? { ...resto, v } : Object.keys(resto).length ? resto : null);
}
// Tocar no ✓ (sim/não): marca ou desmarca.
export const alternarFeito = (h, iso) => comRegistro(h, iso, h.registros?.[iso]?.feito ? null : { feito: true });

// ---------- Pausa ----------
export function diasDePausaNoAno(h, ano, ignorar = null) {
  let n = 0;
  for (const p of h.pausas || []) {
    if (p === ignorar) continue;
    for (let d = p.de; d <= p.ate; d = somarDiasISO(d, 1)) if (d.startsWith(String(ano))) n += 1;
  }
  return n;
}
export const diasDePausaRestantes = (h, ano) => Math.max(0, PAUSA_DIAS_POR_ANO - diasDePausaNoAno(h, ano));
// Erro em texto, ou null se pode pausar de `de` até `ate`.
export function erroDaPausa(h, de, ate, hoje) {
  if (de < hoje) return 'A pausa não pode começar antes de hoje.';
  if (de === hoje && h.tipo !== 'parar' && cumpriu(h, h.registros?.[hoje])) return 'Hoje já está feito: comece a pausa amanhã.';
  if (ate < de) return 'O fim tem que ser depois do começo.';
  if (diasEntre(de, ate) > PAUSA_MAX_DIAS) return `No máximo ${PAUSA_MAX_DIAS} dias por pausa.`;
  if ((h.pausas || []).some((p) => p.de <= ate && de <= p.ate)) return 'Já tem uma pausa nesses dias.';
  const porAno = {};
  for (let d = de; d <= ate; d = somarDiasISO(d, 1)) porAno[d.slice(0, 4)] = (porAno[d.slice(0, 4)] || 0) + 1;
  for (const [ano, novos] of Object.entries(porAno)) {
    const sobram = PAUSA_DIAS_POR_ANO - diasDePausaNoAno(h, ano);
    if (novos > sobram) return sobram > 0 ? `Em ${ano} sobram só ${sobram} ${sobram === 1 ? 'dia' : 'dias'} de pausa.` : `Os ${PAUSA_DIAS_POR_ANO} dias de pausa de ${ano} já foram usados.`;
  }
  return null;
}
export const comPausa = (h, de, ate, motivo) => [...(h.pausas || []), { de, ate, motivo }].sort((a, b) => (a.de < b.de ? -1 : 1));
// A pausa de agora ou a próxima (para mostrar e "Voltar agora" / "Cancelar").
export const pausaAtualOuProxima = (h, hoje) => (h.pausas || []).find((p) => p.ate >= hoje) || null;
// Voltar antes: a pausa de agora acaba ontem; uma que ainda não começou (ou começa hoje) sai.
export function semPausaDeAgora(h, hoje) {
  const p = pausaAtualOuProxima(h, hoje);
  if (!p) return h.pausas || [];
  const resto = (h.pausas || []).filter((x) => x !== p);
  return p.de >= hoje ? resto : [...resto, { ...p, ate: somarDiasISO(hoje, -1) }].sort((a, b) => (a.de < b.de ? -1 : 1));
}

// ---------- Arquivar e retomar ----------
export const dadosDeArquivar = (hoje) => ({ arquivadoEm: hoje });
// "Retomar de onde parei": o tempo arquivado vira foraDoAr (não é falta) e o histórico continua.
export function dadosDeRetomar(h, hoje) {
  const ontem = somarDiasISO(hoje, -1);
  const foraDoAr = [...(h.foraDoAr || [])];
  if (h.arquivadoEm && h.arquivadoEm <= ontem) foraDoAr.push({ de: h.arquivadoEm, ate: ontem });
  return { arquivadoEm: null, foraDoAr };
}
// "Começar do zero" / "Fazer de novo": um hábito novo com a mesma configuração; o antigo fica
// guardado. Com fim por data, a mesma duração a partir de hoje.
export function habitoDoZero(h, hoje, ordem) {
  const { nome, icone, cor, tipo, meta, unidade, niveis, anotarTempo, variacoes, frequencia, periodo, lembrete, jejum } = h;
  const fim = !h.fim ? null : h.fim.tipo === 'data' ? { tipo: 'data', ate: somarDiasISO(hoje, diasEntre(h.inicio, h.fim.ate) - 1) } : { ...h.fim };
  return {
    nome, icone, cor, tipo, meta: meta ?? null, unidade: unidade ?? null, niveis: niveis ?? null, anotarTempo: !!anotarTempo,
    variacoes: variacoes || [], frequencia, periodo: periodo || 'qualquer', lembrete: lembrete || null, fim, jejum: jejum || null,
    inicio: hoje, ordem, arquivadoEm: null, foraDoAr: [], pausas: [], marcosVistos: [], registros: {},
  };
}
const semAcento = (t) => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
export const arquivadoComMesmoNome = (habitos, nome) =>
  soArquivados(habitos).find((h) => semAcento(h.nome) === semAcento(nome)) || null;

// ---------- Começo retroativo (1.24.3) ----------
// "Quando começou?" no passado: a pessoa escolhe "Cumpri todos os dias" (preenche cada dia, do
// começo até `ate`, com o dia cumprido do tipo; dias já marcados, pausas e folgas ficam como estão)
// ou "Vou marcar um por um". "Parar" não precisa (o dia conta sozinho).
export const precisaPerguntarRetroativo = (form, inicioAtual) => form.tipo !== 'parar' && !!form.inicio && form.inicio < inicioAtual;
export function registroCumprido(h) {
  switch (h.tipo) {
    case 'quantidade':
    case 'tempo':
      return { v: h.meta || 1 };
    case 'intensidade':
      return { nivel: (h.niveis || NIVEIS_PADRAO)[Math.floor(((h.niveis || NIVEIS_PADRAO).length - 1) / 2)] };
    case 'jejum':
      return h.jejum?.modo === 'horas' ? { feito: true, horas: h.jejum.horas || 12 } : { feito: true };
    case 'parar':
      return null;
    default:
      return { feito: true };
  }
}
export function registrosRetroativos(h, de, ate) {
  const registros = { ...(h.registros || {}) };
  const reg = registroCumprido(h);
  if (!reg || de > ate) return registros;
  const f = h.frequencia || { tipo: 'todoDia' };
  for (let d = de; d <= ate; d = somarDiasISO(d, 1)) {
    if (registros[d] || pausaEm(h, d)) continue;
    if (f.tipo === 'diasDaSemana' && !(f.dias || []).includes(diaDaSemanaISO(d))) continue;
    // X por semana: os primeiros X dias de cada semana.
    if (f.tipo === 'vezesPorSemana' && diasDaSemanaISO(domingoDe(d)).filter((x) => x < d && registros[x] && cumpriu(h, registros[x])).length >= f.vezes) continue;
    registros[d] = { ...reg };
  }
  return registros;
}

// O que gravar ao editar: os campos do formulário e, se a data de começo foi para trás, o novo
// começo (com os dias novos preenchidos quando "Cumpri todos os dias").
export function dadosDaEdicao(h, form, hoje) {
  const inicio = form.inicio && form.inicio < h.inicio ? form.inicio : h.inicio;
  const dados = habitoParaSalvar(form, inicio);
  if (inicio === h.inicio) return dados;
  const registros = form.preencher ? registrosRetroativos({ ...h, ...dados }, inicio, somarDiasISO(h.inicio < hoje ? h.inicio : hoje, -1)) : h.registros || {};
  return { ...dados, inicio, registros };
}

// ---------- Fim e concluir (1.24.1) ----------
// Só hábitos com fim ("Tem um fim?") são concluídos. Por data, o app pergunta "Concluiu?" quando
// o último dia passa (ou no último dia, se já cumpriu); por propósito, a pessoa toca em "Concluir".
const comAte = (texto) => (/^at[eé](\s|$)/i.test(texto) ? `Até${texto.slice(3)}` : `Até ${texto}`);
export function textoDoFim(h, hoje) {
  if (!h.fim) return null;
  if (h.fim.tipo === 'proposito') return comAte(h.fim.texto);
  const total = diasEntre(h.inicio, h.fim.ate);
  const dia = Math.min(total, Math.max(1, diasEntre(h.inicio, hoje)));
  return hoje > h.fim.ate ? `${total} dias · terminou ${dataCurta(h.fim.ate)}` : `Dia ${dia} de ${total} · até ${dataCurta(h.fim.ate)}`;
}
export function chegouAoFim(h, hoje) {
  if (h.fim?.tipo !== 'data' || estaArquivado(h)) return false;
  return hoje > h.fim.ate || (hoje === h.fim.ate && cumpriu(h, h.registros?.[hoje]));
}
// Concluir: o último dia que conta é hoje (ou o fim, se já passou).
export function dadosDeConcluir(h, hoje) {
  const ultimo = h.fim?.tipo === 'data' && h.fim.ate < hoje ? h.fim.ate : hoje;
  return { concluidoEm: hoje, arquivadoEm: somarDiasISO(ultimo, 1) };
}
// "Você ficou 21 dias · cumpriu 20" — do início ao último dia que contou.
export function resumoDoConcluido(h, hoje) {
  const ultimo = h.arquivadoEm ? somarDiasISO(h.arquivadoEm, -1) : h.fim?.tipo === 'data' && h.fim.ate < hoje ? h.fim.ate : hoje;
  let cumpridos = 0;
  for (let d = h.inicio; d <= ultimo; d = somarDiasISO(d, 1)) if (cumpriu(h, h.registros?.[d]) && !h.registros[d].escorregou) cumpridos += 1;
  const dias = Math.max(0, diasEntre(h.inicio, ultimo));
  if (h.tipo === 'parar') {
    const escorregoes = Object.keys(h.registros || {}).filter((d) => d >= h.inicio && d <= ultimo && h.registros[d].escorregou).length;
    return { dias, cumpridos: dias - escorregoes, texto: `${dias} ${dias === 1 ? 'dia' : 'dias'}${escorregoes ? ` · ${escorregoes} ${escorregoes === 1 ? 'escorregão' : 'escorregões'}` : ' sem escorregar'}` };
  }
  return { dias, cumpridos, texto: `${dias} ${dias === 1 ? 'dia' : 'dias'} · cumpriu ${cumpridos}` };
}
export const proximaOrdem = (habitos) => habitos.reduce((m, h) => Math.max(m, h.ordem ?? 0), 0) + 1;
// Nova ordem depois de arrastar: { id: ordem }.
export const ordensDe = (ids) => Object.fromEntries(ids.map((id, i) => [id, i + 1]));

// ---------- Agrupar por período ----------
// Grupos na ordem Manhã, Tarde, Noite, Qualquer hora; sem título quando todos são do mesmo período.
export function gruposPorPeriodo(lista) {
  const grupos = PERIODOS.map((p) => ({ ...p, habitos: lista.filter((h) => (h.periodo || 'qualquer') === p.id) })).filter((g) => g.habitos.length);
  return grupos.length <= 1 ? [{ id: 'todos', nome: null, habitos: lista }] : grupos;
}

// ---------- Mapa do detalhe (últimas N semanas) ----------
// Colunas de domingo a sábado; cada célula { iso, estado, forca 0–1 }.
export function mapaDoHabito(h, hoje, semanas = 26) {
  const primeiro = somarDiasISO(domingoDe(hoje), -7 * (semanas - 1));
  return Array.from({ length: semanas }, (_, s) =>
    diasDaSemanaISO(somarDiasISO(primeiro, 7 * s)).map((iso) => {
      const estado = estadoDoDia(h, iso, hoje);
      const reg = h.registros?.[iso];
      let forca = estado === 'feito' ? 1 : estado === 'parcial' ? fracaoDoDia(h, reg) : 0;
      if (estado === 'feito' && h.tipo === 'intensidade' && reg?.nivel && h.niveis?.length > 1) {
        forca = 0.35 + (0.65 * Math.max(0, h.niveis.indexOf(reg.nivel))) / (h.niveis.length - 1);
      }
      return { iso, estado, forca };
    })
  );
}
// Quantas vezes cada variação (treino) no mês, da mais feita para a menos.
export function variacoesDoMes(h, ano, mes) {
  const conta = {};
  for (const [iso, reg] of Object.entries(h.registros || {})) {
    if (iso.startsWith(isoDoMes(ano, mes, 1).slice(0, 7)) && reg.variacao && cumpriu(h, reg)) conta[reg.variacao] = (conta[reg.variacao] || 0) + 1;
  }
  return Object.entries(conta).map(([nome, n]) => ({ nome, n })).sort((a, b) => b.n - a.n);
}
// Histórico do detalhe: os dias com registro, do mais novo, até `max`.
export const historico = (h, hoje, max = 20) =>
  Object.keys(h.registros || {})
    .filter((d) => d <= hoje)
    .sort()
    .reverse()
    .slice(0, max)
    .map((dia) => ({ dia, reg: h.registros[dia], estado: estadoDoDia(h, dia, hoje) }));

// ---------- Roda do mês: geometria (desenho em components/habitos/RodaDoMes.js) ----------
// Os anéis vão do topo, em sentido horário, até a esquerda (270°); o canto de
// cima à esquerda fica livre para os nomes. Anel 0 = o de dentro.
export const RODA = { inicio: -90, varredura: 270, raioInterno: 56, larguraAnel: 17, vao: 3 };
const ponto = (cx, cy, r, graus) => [cx + r * Math.cos((graus * Math.PI) / 180), cy + r * Math.sin((graus * Math.PI) / 180)];
const n1 = (x) => Math.round(x * 10) / 10;
export function raioDoAnel(k, total, tamanho) {
  const espaco = tamanho / 2 - 24 - RODA.raioInterno; // 24: números dos dias por fora
  const larg = Math.min(RODA.larguraAnel, Math.max(5, espaco / Math.max(1, total) - RODA.vao));
  const r1 = RODA.raioInterno + k * (larg + RODA.vao);
  return { r1, r2: r1 + larg, meio: r1 + larg / 2 };
}
export function caminhoDoPedaco(dia, totalDias, r1, r2, cx, cy) {
  const passo = RODA.varredura / totalDias;
  const a1 = RODA.inicio + (dia - 1) * passo + 0.9;
  const a2 = RODA.inicio + dia * passo - 0.9;
  const [x1, y1] = ponto(cx, cy, r2, a1);
  const [x2, y2] = ponto(cx, cy, r2, a2);
  const [x3, y3] = ponto(cx, cy, r1, a2);
  const [x4, y4] = ponto(cx, cy, r1, a1);
  return `M${n1(x1)} ${n1(y1)} A${n1(r2)} ${n1(r2)} 0 0 1 ${n1(x2)} ${n1(y2)} L${n1(x3)} ${n1(y3)} A${n1(r1)} ${n1(r1)} 0 0 0 ${n1(x4)} ${n1(y4)}Z`;
}
export function posicaoDoNumero(dia, totalDias, r, cx, cy) {
  const [x, y] = ponto(cx, cy, r, RODA.inicio + (dia - 0.5) * (RODA.varredura / totalDias));
  return { x: n1(x), y: n1(y) };
}

// ---------- Lembretes ----------
export const PREFIXO_HABITOS = 'habitos:';
export const LIMITE_LEMBRETES_HABITOS = 10;
export const CATEGORIA_HABITO_FEITO = 'habitoFeito'; // botão "Feito"
export const CATEGORIA_HABITO_MAIS = 'habitoMais'; // botão "+1"
export const CATEGORIA_HABITO_META = 'habitoMeta'; // botão "Fiz a meta"
export const CATEGORIA_JEJUM_DIA = 'habitoJejumDia'; // "Consegui" / "Quebrei o jejum"
export const CATEGORIA_JEJUM_COMECAR = 'habitoComecei'; // "Comecei"
export const RESUMO_HABITOS_PADRAO = { ligado: true, hora: '21:00' };
const horaValida = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || '');
export function configHabitosDaConta(salvo) {
  return {
    ligado: salvo?.ligado !== false,
    hora: horaValida(salvo?.hora) ? salvo.hora : RESUMO_HABITOS_PADRAO.hora,
  };
}
const quandoDe = (iso, hora) => {
  const d = dataDe(iso);
  const [hh, mm] = hora.split(':').map(Number);
  d.setHours(hh, mm, 0, 0);
  return d;
};
// O hábito ainda vale no dia `iso` (hoje ou depois), pelo que já se sabe hoje?
function aindaVale(h, iso, hoje) {
  if (estaArquivado(h) || (h.inicio && iso < h.inicio) || pausaEm(h, iso)) return false;
  if (h.tipo === 'parar') return true;
  const reg = h.registros?.[iso];
  if (cumpriu(h, reg) || reg?.naoFez || reg?.quebrou || (h.tipo === 'jejum' && reg?.inicio)) return false;
  if (h.frequencia?.tipo === 'vezesPorSemana') return feitosNaSemana(h, iso, hoje) < h.frequencia.vezes;
  return ehDiaDoHabito(h, iso);
}
const listaDeNomes = (nomes) => (nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`);
function textoDoLembrete(h, hoje) {
  const { atual, unidade } = chamaDoHabito(h, hoje);
  const chama = atual > 0 ? `Sua chama está em ${textoChama(atual, unidade)}. Não deixe apagar!` : null;
  switch (h.tipo) {
    case 'quantidade':
      return { titulo: h.nome, corpo: [`Meta de hoje: ${textoMeta(h)}.`, chama].filter(Boolean).join(' '), categoria: CATEGORIA_HABITO_MAIS };
    case 'tempo':
      return { titulo: `${h.nome}: ${h.meta} min`, corpo: chama || 'Toque em "Fiz a meta" quando terminar.', categoria: CATEGORIA_HABITO_META };
    case 'parar':
      return { titulo: h.nome, corpo: atual > 0 ? `Chama de ${textoChama(atual, unidade)} sem escorregar. Continue assim!` : 'Hoje é um bom dia para recomeçar.', categoria: null };
    case 'intensidade':
      return { titulo: `Hora de: ${h.nome}`, corpo: chama || 'Toque para marcar como foi.', categoria: null };
    case 'jejum':
      return h.jejum?.modo === 'horas'
        ? { titulo: `Hora de começar: ${h.nome}`, corpo: h.jejum.horas ? `Jejum de ${h.jejum.horas} h. Toque em "Comecei" quando começar.` : 'Toque em "Comecei" quando começar.', categoria: CATEGORIA_JEJUM_COMECAR }
        : { titulo: h.nome, corpo: ['Conseguiu hoje?', chama].filter(Boolean).join(' '), categoria: CATEGORIA_JEJUM_DIA };
    default:
      return { titulo: `Hora de: ${h.nome}`, corpo: chama || 'Toque em "Feito" quando terminar.', categoria: CATEGORIA_HABITO_FEITO };
  }
}
// Avisos de hoje e dos próximos 2 dias (refeitos sempre que o app abre ou um
// hábito muda): os do horário de cada hábito (juntos quando têm a mesma hora)
// e o resumo do fim do dia ("Faltam 2 hábitos hoje: Ler e Meditar").
export function lembretesDeHabitos(habitos, agora, config = RESUMO_HABITOS_PADRAO) {
  const hoje = isoDe(agora);
  const lista = ativos(habitos);
  const avisos = [];
  for (let k = 0; k <= 2; k++) {
    const iso = somarDiasISO(hoje, k);
    const porHora = {};
    for (const h of lista) {
      if (!h.lembrete?.hora || !aindaVale(h, iso, hoje)) continue;
      (porHora[h.lembrete.hora] = porHora[h.lembrete.hora] || []).push(h);
    }
    for (const [hora, hs] of Object.entries(porHora)) {
      const quando = quandoDe(iso, hora);
      if (quando <= agora) continue;
      const id = `${PREFIXO_HABITOS}${iso}T${hora}`;
      if (hs.length === 1) {
        const t = textoDoLembrete(hs[0], hoje);
        avisos.push({ id, quando, titulo: t.titulo, corpo: t.corpo, categoria: t.categoria || undefined, dados: { modulo: 'habitos', habitoId: hs[0].id, dia: iso } });
      } else {
        avisos.push({ id, quando, titulo: `Hábitos: ${listaDeNomes(hs.map((h) => h.nome))}`, corpo: 'Toque para marcar.', dados: { modulo: 'habitos', dia: iso } });
      }
    }
    if (config.ligado && k <= 1) {
      const quando = quandoDe(iso, config.hora);
      // Fora: "parar" (não se marca) e jejum de dia inteiro com a pergunta própria.
      const faltam = lista.filter((h) => h.tipo !== 'parar' && !(h.tipo === 'jejum' && h.jejum?.modo === 'dia' && h.lembrete) && aindaVale(h, iso, hoje));
      if (quando > agora && faltam.length) {
        avisos.push({
          id: `${PREFIXO_HABITOS}resumo-${iso}`,
          quando,
          titulo: faltam.length === 1 ? 'Falta 1 hábito hoje' : `Faltam ${faltam.length} hábitos hoje`,
          corpo: `${listaDeNomes(faltam.map((h) => h.nome))}. Ainda dá tempo!`,
          dados: { modulo: 'habitos', dia: iso },
        });
      }
    }
  }
  // "Jejum completo!" de quem está em jejum com tempo marcado: vem antes dos outros (não pode ficar de fora).
  const completos = [];
  for (const h of lista) {
    const correndo = jejumAtual(h, agora.getTime());
    const meta = correndo && metaDoJejum(h, correndo.reg);
    if (!meta || passouDaMeta(h, correndo.reg, agora.getTime())) continue;
    const quando = new Date(correndo.reg.inicio + meta * 3600000);
    completos.push({
      id: `${PREFIXO_HABITOS}jejum-${h.id}-${correndo.reg.inicio}-${meta}`,
      quando,
      titulo: 'Jejum completo!',
      corpo: `${h.nome}: ${meta} h. Parabéns! Quer seguir? O relógio continua até você tocar em "Terminei".`,
      dados: { modulo: 'habitos', habitoId: h.id, dia: correndo.dia, tela: 'jejum' },
    });
  }
  return [...completos, ...avisos.sort((a, b) => a.quando - b.quando)].slice(0, LIMITE_LEMBRETES_HABITOS).sort((a, b) => a.quando - b.quando);
}
// Botão do aviso → registros novos (null = nada a fazer).
export function registrosDoBotao(h, iso, botao, agoraMs = Date.now()) {
  if (botao === 'feito') return h.registros?.[iso]?.feito ? null : comRegistro(h, iso, { ...(h.registros?.[iso] || {}), naoFez: undefined, feito: true });
  if (botao === 'mais') return somar(h, iso, 1);
  if (botao === 'consegui') return comRegistro(h, iso, { nota: h.registros?.[iso]?.nota, feito: true });
  if (botao === 'quebrei') return quebrarJejum(h, iso, agoraMs);
  if (botao === 'comecei') return jejumAtual(h, agoraMs) || h.registros?.[isoDe(new Date(agoraMs))] ? null : comecarJejum(h, agoraMs);
  if (botao === 'meta') {
    const v = Math.max(h.meta || 0, h.registros?.[iso]?.v || 0);
    return comRegistro(h, iso, { ...(h.registros?.[iso] || {}), naoFez: undefined, v });
  }
  return null;
}
