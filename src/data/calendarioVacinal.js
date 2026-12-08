// Calendário de vacinação usado pelo módulo Saúde (1.19.0, 2026-11-25).
// Organizado por país (ideia do usuário: região no perfil — ROADMAP). Hoje só
// o Brasil; o app usa 'BR' quando o perfil não tem país.
//
// FONTES (revisadas pelo usuário em 2026-11-25):
//   - SUS: Instrução Normativa do Calendário Nacional de Vacinação 2026, 4ª
//     edição (08/10/2026), e calendários técnicos 2026 do Ministério da Saúde
//     (gov.br/saude/pt-br/vacinacao/calendario).
//   - SBIm: calendários 2026/2027 (17/06/2026), sbim.org.br/calendarios-de-vacinacao.
//   - Influenza: datas por região em CAMPANHAS_BR (no fim do arquivo).
// Decisões do usuário: pólio com 2 reforços (segue a IN); pneumocócica sem o
// número no nome (transição VPC10 → VPC20), a pessoa registra qual tomou;
// grupos especiais e Dengue Butantan-DV ficam de fora por ora (radar).
// Mudou o calendário oficial? Atualizar aqui e publicar (OTA).
//
// Idades em MESES (12 = 1 ano). Campos de cada dose:
//   id: chave do registro (nunca mudar um id já publicado — é o que liga o
//       registro da pessoa à dose);
//   vacina: chave em VACINAS; rotulo: "1ª dose", "Reforço"...;
//   idade: idade recomendada; limite: última idade (meses completos) em que
//       ainda se aplica (depois disso não é cobrada como atrasada);
//   rede: 'sus' (gratuita, acompanhada) ou 'particular' (só SBIm — aparece
//       como "Recomendada (particular)", nunca como atrasada);
//   tipo: 'dose' (rotina com idade) ou 'semRegistro' (esquema que um
//       adolescente/adulto pode ter feito lá atrás: o app não cobra, pergunta);
//   nota: observação curta mostrada na tela;
//   soSe: { doses, variante } — a dose só existe se uma dessas doses foi
//       registrada com essa variante (1.20.5: 3ª do rotavírus, só da
//       pentavalente); aí ela é cobrada como rotina (próxima, atrasada...).

// `dicas` (1.20.6, ideia do usuário): qual é a mais comum em cada lugar,
// mostrada embaixo de "Qual vacina?" conforme o "Onde?". Nenhuma opção some —
// o SUS às vezes aplica outra (ex.: ACWY no lugar da Meningo C). Toda vacina
// com `variantes` tem as duas (teste). Textos com "normalmente": isso muda.
//
// `antigos` / `outrosNomes` (1.20.16, ideia do usuário): como a vacina pode
// estar escrita numa caderneta — nome que mudou (Tetravalente, VORH, gotinha)
// ou sigla/marca (SCR, FA, Synflorix). A busca acha por eles e explica ("era o
// nome antigo da..."), e a janela da dose mostra "Na caderneta pode estar como".
//
// `campanhaExtra` (1.20.20, decisão do usuário): vacinas que têm dose EXTRA de
// campanha, fora do esquema (pólio, "dose zero"/seguimento do sarampo, reforço
// de COVID) — só elas mostram "+ Campanha". Resgate (HPV etc.) é a dose normal.
// A gripe tem a faixa própria de campanhas.
export const VACINAS = {
  bcg: { nome: 'BCG', previne: 'formas graves de tuberculose', outrosNomes: ['BCG-ID'] },
  hepb: { nome: 'Hepatite B', previne: 'hepatite B', outrosNomes: ['HB', 'HepB', 'VHB'] },
  penta: {
    nome: 'Penta',
    previne: 'difteria, tétano, coqueluche, Hib e hepatite B',
    variantes: ['Penta', 'Hexa'],
    antigos: ['Tetravalente (DTP+Hib)', 'DTP+Hib', 'DTP/Hib'],
    outrosNomes: ['DTP/Hib/HB', 'Pentavalente'],
    dicas: { sus: 'No posto, é a Penta.', particular: 'Na clínica, normalmente é a Hexa (protege também da pólio).' },
  },
  vip: { nome: 'Poliomielite (VIP/VOP)', previne: 'paralisia infantil', campanhaExtra: true, antigos: ['Gotinha', 'Sabin', 'VOPb'], outrosNomes: ['Pólio', 'Salk'] },
  rota: {
    nome: 'Rotavírus',
    previne: 'diarreia grave por rotavírus',
    variantes: ['Monovalente', 'Pentavalente'],
    antigos: ['VORH (vacina oral de rotavírus humano)', 'VRH'],
    outrosNomes: ['Rotarix', 'RotaTeq'],
    dicas: {
      sus: 'No posto, é a Monovalente (2 doses).',
      particular: 'Na clínica, veja a etiqueta: Rotarix (GSK) é a Monovalente; RotaTeq (MSD) é a Pentavalente (3 doses).',
    },
  },
  pneumo: {
    nome: 'Pneumocócica',
    previne: 'pneumonia, meningite e otite',
    variantes: ['VPC10', 'VPC13', 'VPC15', 'VPC20', 'VPP23'],
    outrosNomes: ['Pneumo 10', 'Pneumo 13', 'Pneumo 20', 'Pneumo 23', 'Synflorix', 'Prevenar', 'Vaxneuvance'],
    dicas: {
      sus: 'No posto, a de criança é a VPC10 (o SUS está passando para a VPC20). A VPP23 é para grupos especiais.',
      particular: 'Na clínica, normalmente VPC13, VPC15 ou VPC20 — o número está no nome (ex.: Prevenar 20 = VPC20).',
    },
  },
  // ACWY: muitos postos aplicam no lugar da Meningo C (cobre a C) — 1.20.5
  menc: {
    nome: 'Meningocócica C',
    previne: 'meningite C',
    variantes: ['Meningo C', 'ACWY'],
    outrosNomes: ['MenC', 'Meningo C conjugada'],
    dicas: {
      sus: 'No posto, é a Meningo C — ou a ACWY em alguns lugares (ela também protege da C).',
      particular: 'Na clínica, normalmente é a ACWY (protege também da C).',
    },
  },
  menacwy: { nome: 'Meningocócica ACWY', previne: 'meningite A, C, W e Y', outrosNomes: ['MenACWY', 'Nimenrix', 'Menveo'] },
  menb: { nome: 'Meningocócica B', previne: 'meningite B', outrosNomes: ['MenB', 'Bexsero'] },
  influenza: {
    nome: 'Gripe (Influenza)',
    previne: 'gripe',
    variantes: ['Trivalente', 'Tetravalente', 'Alta concentração'],
    dicas: {
      sus: 'No posto, é a Trivalente (Butantan).',
      particular: 'Na clínica, Trivalente ou Tetravalente — o nome está na etiqueta. Alta concentração é só a partir de 60 anos.',
    },
  },
  covid: { nome: 'COVID-19', previne: 'formas graves de COVID-19', campanhaExtra: true, outrosNomes: ['Pfizer Baby', 'Baby', 'XBB', 'Comirnaty', 'Spikevax', 'Moderna', 'Coronavac'] },
  fa: { nome: 'Febre amarela', previne: 'febre amarela', outrosNomes: ['FA', 'VFA', 'Antiamarílica'] },
  scr: {
    nome: 'Tríplice viral',
    previne: 'sarampo, caxumba e rubéola',
    variantes: ['Tríplice viral', 'Tetraviral'],
    outrosNomes: ['SCR', 'TV', 'SRC', 'MMR', 'SCRV'],
    campanhaExtra: true,
    dicas: {
      sus: 'No posto, normalmente é a Tríplice viral; a Tetraviral (com a varicela junto) aparece em alguns lugares.',
      particular: 'Na clínica, muitas vezes é a Tetraviral (tríplice viral e varicela juntas).',
    },
  },
  varicela: {
    nome: 'Varicela',
    previne: 'catapora',
    variantes: ['Varicela', 'Tetraviral'],
    outrosNomes: ['VZ', 'VAR', 'SCRV'],
    dicas: {
      sus: 'No posto, normalmente é a Varicela; a Tetraviral (com a tríplice viral junto) aparece em alguns lugares.',
      particular: 'Na clínica, muitas vezes é a Tetraviral (tríplice viral e varicela juntas).',
    },
  },
  hepa: { nome: 'Hepatite A', previne: 'hepatite A', outrosNomes: ['HA', 'HepA', 'VHA'] },
  dtp: {
    nome: 'DTP (tríplice bacteriana)',
    previne: 'difteria, tétano e coqueluche',
    variantes: ['DTP', 'DTPa'],
    dicas: { sus: 'No posto, é a DTP.', particular: 'Na clínica, normalmente é a DTPa (acelular, costuma dar menos reação).' },
  },
  dt: {
    nome: 'Dupla adulto (dT)',
    previne: 'difteria e tétano',
    variantes: ['dT', 'dTpa'],
    antigos: ['Dupla bacteriana'],
    dicas: { sus: 'No posto, é a dT.', particular: 'Na clínica, normalmente é a dTpa (protege também da coqueluche).' },
  },
  dtpa: { nome: 'dTpa', previne: 'difteria, tétano e coqueluche (protege o bebê)' },
  hpv: {
    nome: 'HPV',
    previne: 'HPV (câncer de colo do útero, ânus, pênis e garganta)',
    variantes: ['HPV4', 'HPV9'],
    outrosNomes: ['HPV quadrivalente', 'Gardasil'],
    dicas: { sus: 'No posto, é a HPV4.', particular: 'Na clínica, normalmente é a HPV9.' },
  },
  dengue: {
    nome: 'Dengue',
    previne: 'dengue',
    variantes: ['Qdenga', 'Butantan-DV'],
    dicas: { sus: 'No posto, é a Qdenga — ou a Butantan-DV, onde ela já chegou.', particular: 'Na clínica, é a Qdenga.' },
  },
  zoster: { nome: 'Herpes zóster', previne: 'herpes-zóster (cobreiro)' },
  vsr: { nome: 'VSR', previne: 'bronquiolite e infecção grave pelo vírus sincicial respiratório' },
};

const ANO = 12;

// ---------- Doses únicas por idade ----------
const DOSES_BR = [
  // SUS — criança
  { id: 'bcg', vacina: 'bcg', rotulo: 'Dose única', idade: 0, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'hepb-nascer', vacina: 'hepb', rotulo: 'Ao nascer', idade: 0, limite: 0, rede: 'sus', nota: 'Até 30 dias de vida; depois, a Penta cobre.' },
  { id: 'penta-1', vacina: 'penta', rotulo: '1ª dose', idade: 2, limite: 6 * ANO + 11, rede: 'sus' },
  { id: 'vip-1', vacina: 'vip', rotulo: '1ª dose', idade: 2, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'rota-1', vacina: 'rota', rotulo: '1ª dose', idade: 2, limite: 11, rede: 'sus', nota: 'A 1ª dose só pode ser dada até 11 meses e 29 dias.' },
  { id: 'pneumo-1', vacina: 'pneumo', rotulo: '1ª dose', idade: 2, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'menc-1', vacina: 'menc', rotulo: '1ª dose', idade: 3, limite: 9 * ANO + 11, rede: 'sus' },
  { id: 'penta-2', vacina: 'penta', rotulo: '2ª dose', idade: 4, limite: 6 * ANO + 11, rede: 'sus' },
  { id: 'vip-2', vacina: 'vip', rotulo: '2ª dose', idade: 4, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'rota-2', vacina: 'rota', rotulo: '2ª dose', idade: 4, limite: 23, rede: 'sus' },
  {
    id: 'rota-3',
    vacina: 'rota',
    rotulo: '3ª dose (só da pentavalente)',
    idade: 6,
    limite: 7,
    rede: 'particular',
    soSe: { doses: ['rota-1', 'rota-2'], variante: 'Pentavalente' },
    nota: 'A pentavalente (rede particular) tem 3 doses; a monovalente do SUS, 2. Até cerca de 8 meses.',
  },
  { id: 'pneumo-2', vacina: 'pneumo', rotulo: '2ª dose', idade: 4, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'menc-2', vacina: 'menc', rotulo: '2ª dose', idade: 5, limite: 9 * ANO + 11, rede: 'sus' },
  { id: 'penta-3', vacina: 'penta', rotulo: '3ª dose', idade: 6, limite: 6 * ANO + 11, rede: 'sus' },
  { id: 'vip-3', vacina: 'vip', rotulo: '3ª dose', idade: 6, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'covid-1', vacina: 'covid', rotulo: '1ª dose', idade: 6, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'covid-2', vacina: 'covid', rotulo: '2ª dose', idade: 7, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'covid-3', vacina: 'covid', rotulo: '3ª dose', idade: 9, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'fa-1', vacina: 'fa', rotulo: '1ª dose', idade: 9, limite: 9 * ANO + 11, rede: 'sus' },
  { id: 'pneumo-reforco', vacina: 'pneumo', rotulo: 'Reforço', idade: 12, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'menacwy-12m', vacina: 'menacwy', rotulo: 'Reforço', idade: 12, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'scr-1', vacina: 'scr', rotulo: '1ª dose', idade: 12, limite: 9 * ANO + 11, rede: 'sus' },
  { id: 'vip-reforco-1', vacina: 'vip', rotulo: '1º reforço', idade: 15, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'dtp-reforco-1', vacina: 'dtp', rotulo: '1º reforço', idade: 15, limite: 6 * ANO + 11, rede: 'sus' },
  { id: 'scr-2', vacina: 'scr', rotulo: '2ª dose', idade: 15, limite: 9 * ANO + 11, rede: 'sus' },
  { id: 'varicela-1', vacina: 'varicela', rotulo: '1ª dose', idade: 15, limite: 6 * ANO + 11, rede: 'sus' },
  { id: 'hepa-1', vacina: 'hepa', rotulo: 'Dose única', idade: 15, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'vip-reforco-2', vacina: 'vip', rotulo: '2º reforço', idade: 4 * ANO, limite: 4 * ANO + 11, rede: 'sus' },
  { id: 'dtp-reforco-2', vacina: 'dtp', rotulo: '2º reforço', idade: 4 * ANO, limite: 6 * ANO + 11, rede: 'sus' },
  { id: 'fa-reforco', vacina: 'fa', rotulo: 'Reforço', idade: 4 * ANO, limite: 9 * ANO + 11, rede: 'sus' },
  { id: 'varicela-2', vacina: 'varicela', rotulo: '2ª dose', idade: 4 * ANO, limite: 6 * ANO + 11, rede: 'sus' },
  { id: 'hpv-1', vacina: 'hpv', rotulo: 'Dose única', idade: 9 * ANO, limite: 14 * ANO + 11, rede: 'sus', nota: 'Meninas e meninos.' },
  // SUS — adolescente
  { id: 'dengue-1', vacina: 'dengue', rotulo: '1ª dose', idade: 10 * ANO, limite: 14 * ANO + 11, rede: 'sus' },
  { id: 'dengue-2', vacina: 'dengue', rotulo: '2ª dose', idade: 10 * ANO + 3, limite: 14 * ANO + 11, rede: 'sus', nota: '3 meses depois da 1ª.' },
  { id: 'menacwy-11a', vacina: 'menacwy', rotulo: 'Dose dos 11 anos', idade: 11 * ANO, limite: 14 * ANO + 11, rede: 'sus' },
  // SUS — idoso
  { id: 'pneumo-85', vacina: 'pneumo', rotulo: 'Dose dos 85 anos', idade: 85 * ANO, rede: 'sus' },
  // SUS — esquemas que um adolescente/adulto pode ter feito antes: o app pergunta, não cobra
  { id: 'hepb-esquema', vacina: 'hepb', rotulo: 'Esquema completo (3 doses)', idade: 10 * ANO, rede: 'sus', tipo: 'semRegistro' },
  { id: 'fa-adulto', vacina: 'fa', rotulo: 'Pelo menos 1 dose', idade: 10 * ANO, limite: 59 * ANO + 11, rede: 'sus', tipo: 'semRegistro' },
  {
    id: 'scr-adulto',
    vacina: 'scr',
    rotulo: 'Esquema completo',
    idade: 10 * ANO,
    limite: 59 * ANO + 11,
    rede: 'sus',
    tipo: 'semRegistro',
    nota: '2 doses até 29 anos; 1 dose de 30 a 59 anos.',
  },
  { id: 'dt-esquema', vacina: 'dt', rotulo: 'Esquema básico (3 doses)', idade: 10 * ANO, rede: 'sus', tipo: 'semRegistro' },

  // Rede particular (SBIm 2026/2027) — só o que o SUS não dá para a idade
  { id: 'sbim-menb-1', vacina: 'menb', rotulo: '1ª dose', idade: 3, limite: 9 * ANO + 11, rede: 'particular' },
  { id: 'sbim-menb-2', vacina: 'menb', rotulo: '2ª dose', idade: 5, limite: 9 * ANO + 11, rede: 'particular' },
  { id: 'sbim-pneumo-6m', vacina: 'pneumo', rotulo: 'Dose extra dos 6 meses', idade: 6, limite: 4 * ANO + 11, rede: 'particular', nota: 'Esquema de 4 doses da rede particular.' },
  { id: 'sbim-menb-reforco', vacina: 'menb', rotulo: 'Reforço', idade: 12, limite: 9 * ANO + 11, rede: 'particular' },
  { id: 'sbim-hepa-2', vacina: 'hepa', rotulo: '2ª dose', idade: 18, limite: 9 * ANO + 11, rede: 'particular' },
  { id: 'sbim-dengue-1', vacina: 'dengue', rotulo: '1ª dose (4 a 9 anos)', idade: 4 * ANO, limite: 9 * ANO + 11, rede: 'particular' },
  { id: 'sbim-dengue-2', vacina: 'dengue', rotulo: '2ª dose (4 a 9 anos)', idade: 4 * ANO + 3, limite: 9 * ANO + 11, rede: 'particular' },
  { id: 'sbim-menacwy-5a', vacina: 'menacwy', rotulo: 'Reforço dos 5 a 6 anos', idade: 5 * ANO, limite: 6 * ANO + 11, rede: 'particular' },
  { id: 'sbim-dtpa-9a', vacina: 'dtpa', rotulo: 'Reforço dos 9 a 11 anos', idade: 9 * ANO, limite: 11 * ANO + 11, rede: 'particular' },
  { id: 'sbim-hpv9-2', vacina: 'hpv', rotulo: '2ª dose (HPV9)', idade: 9 * ANO + 6, limite: 19 * ANO + 11, rede: 'particular', nota: 'Na rede particular, HPV9 em 2 doses.' },
  { id: 'sbim-menb-adolescente', vacina: 'menb', rotulo: '2 doses (adolescente)', idade: 10 * ANO, limite: 19 * ANO + 11, rede: 'particular' },
  { id: 'sbim-dengue-adolescente', vacina: 'dengue', rotulo: '2 doses (15 a 19 anos)', idade: 15 * ANO, limite: 19 * ANO + 11, rede: 'particular' },
  { id: 'sbim-hepa-adulto', vacina: 'hepa', rotulo: '2 doses', idade: 20 * ANO, rede: 'particular' },
  { id: 'sbim-varicela-adulto', vacina: 'varicela', rotulo: '2 doses (quem nunca teve catapora)', idade: 20 * ANO, rede: 'particular' },
  { id: 'sbim-hpv-adulto', vacina: 'hpv', rotulo: '3 doses (HPV9)', idade: 20 * ANO, limite: 45 * ANO + 11, rede: 'particular' },
  { id: 'sbim-dengue-adulto', vacina: 'dengue', rotulo: '2 doses', idade: 20 * ANO, limite: 60 * ANO, rede: 'particular' },
  { id: 'sbim-zoster-1', vacina: 'zoster', rotulo: '1ª dose', idade: 50 * ANO, rede: 'particular' },
  { id: 'sbim-zoster-2', vacina: 'zoster', rotulo: '2ª dose', idade: 50 * ANO + 2, rede: 'particular', nota: '2 meses depois da 1ª.' },
  { id: 'sbim-pneumo-50', vacina: 'pneumo', rotulo: 'Dose única (VPC20)', idade: 50 * ANO, limite: 84 * ANO + 11, rede: 'particular', nota: 'No SUS, só aos 85 anos.' },
  { id: 'sbim-vsr-70', vacina: 'vsr', rotulo: 'Dose única', idade: 70 * ANO, rede: 'particular' },
];

// ---------- Vacinas que se repetem ----------
// A pessoa registra cada aplicação; o app olha a última.
//   intervalo: meses até a próxima; faixas: idades (meses) em que o SUS dá;
//   faixasParticular: idades em que só a rede particular recomenda;
//   porCampanha: segue a campanha do ano (gripe);
//   duasDosesAte / notaCrianca: até essa idade, a primeira vez são 2 doses.
const RECORRENTES_BR = [
  {
    id: 'influenza',
    vacina: 'influenza',
    rotulo: 'Todo ano',
    porCampanha: true,
    // 1.20.7: criança até 8 anos com UMA dose na vida → o app cobra a 2ª,
    // 30 dias depois (e só para ela aparece a nota).
    duasDosesAte: 8 * ANO + 11,
    notaCrianca: 'Criança até 8 anos tomando pela primeira vez: 2 doses, com 30 dias de intervalo. Depois, 1 por ano.',
    faixas: [
      [6, 5 * ANO + 11],
      [60 * ANO, null],
    ],
    faixasParticular: [[6, null]],
  },
  { id: 'covid-60', vacina: 'covid', rotulo: 'A cada 6 meses', intervalo: 6, faixas: [[60 * ANO, null]] },
  {
    id: 'dt-reforco',
    vacina: 'dt',
    rotulo: 'Reforço a cada 10 anos',
    intervalo: 10 * ANO,
    faixas: [[14 * ANO, null]],
    nota: 'Na rede particular, a dTpa no lugar da dT. Com ferimento, o reforço pode ser antes.',
  },
];

// ---------- Gestação (vale para cada gestação registrada) ----------
//   semana: a partir de qual semana de gestação.
const GESTACAO_BR = [
  { id: 'dtpa', vacina: 'dtpa', rotulo: 'Dose da gestação', semana: 20, nota: 'Em toda gestação, a partir da 20ª semana.' },
  { id: 'vsr', vacina: 'vsr', rotulo: 'Dose da gestação', semana: 28, nota: 'Protege o bebê nos primeiros meses. A partir da 28ª semana.' },
  { id: 'influenza', vacina: 'influenza', rotulo: 'Dose da gestação', semana: 0, nota: 'Em qualquer fase da gestação.' },
  { id: 'covid', vacina: 'covid', rotulo: 'Dose da gestação', semana: 0, nota: 'Em qualquer fase da gestação.' },
];

// ---------- Campanhas ----------
// Atualizar a cada ano (decisão do usuário: no arquivo, publicado por OTA).
// 1.20.25 (decisão do usuário): por região, pelo estado do perfil (`uf`).
//   regiao: 'norte' (AC, AP, AM, PA, RO, RR, TO — campanha própria, por causa
//           do inverno amazônico) | 'demais' (o resto do país). Sem estado no
//           perfil, o app usa 'demais' e o texto diz que no Norte é diferente.
//   aproximado: true = só se sabe o mês (sem data oficial do dia): o app avisa
//           na aba Vacinas, mas não desenha o período no calendário.
// Fontes (pesquisa de 2026-12-07):
//   - 2026, demais regiões: 28/03 a 30/05 (Ministério da Saúde/Secom, 03/2026).
//   - Norte 2025/2026: 03/11/2025 a 26/02/2026 (Ministério da Saúde, 11/2025).
//   - Norte 2026/2027: "de novembro a julho", começou em novembro de 2026
//     (Agência Acre/Sesacre, 03/11/2026); sem comunicado do Ministério com o dia.
export const REGIOES_UF = {
  norte: ['AC', 'AP', 'AM', 'PA', 'RO', 'RR', 'TO'],
};
const CAMPANHAS_BR = [
  {
    id: 'influenza-2025-norte',
    vacina: 'influenza',
    regiao: 'norte',
    nome: 'Campanha da gripe no Norte 2025/2026',
    inicio: '2025-11-03',
    fim: '2026-02-26',
    onde: 'Região Norte.',
  },
  {
    id: 'influenza-2026',
    vacina: 'influenza',
    regiao: 'demais',
    nome: 'Campanha da gripe 2026',
    inicio: '2026-03-28',
    fim: '2026-05-30',
    onde: 'Sul, Sudeste, Centro-Oeste e Nordeste.',
  },
  {
    id: 'influenza-2026-norte',
    vacina: 'influenza',
    regiao: 'norte',
    nome: 'Campanha da gripe no Norte 2026/2027',
    inicio: '2026-11-01',
    fim: '2027-07-31',
    aproximado: true,
    onde: 'Região Norte, de novembro a julho. Confira as datas no posto.',
  },
];

export const CALENDARIOS = {
  BR: { doses: DOSES_BR, recorrentes: RECORRENTES_BR, gestacao: GESTACAO_BR, campanhas: CAMPANHAS_BR },
};

// País do perfil (quando existir); sem país, Brasil.
export const calendarioDoPais = (pais) => CALENDARIOS[pais] || CALENDARIOS.BR;
