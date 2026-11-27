// Especialidades da consulta (1.19.3, 2026-11-26) — lista pré-definida para
// não ter erro de grafia (pedido do usuário); "Outra" abre texto livre.
// Lista revisada pelo usuário (grupos e nomes) + algumas a mais.
//
// `campos`: o que o "Como foi" pede a mais nessa especialidade, além do comum
// (o que foi dito, recomendações, remédios, exames pedidos, retorno):
//   medidas   — peso e altura (cabeça até 3 anos)
//   cintura   — circunferência da cintura (cm)
//   gordura   — % de gordura
//   pressao   — pressão (ex.: 120 por 80)
//   frequencia — batimentos por minuto
//   saturacao — oxigenação (%)
//   glicemia  — glicose na ponta do dedo (mg/dL)
//   grau      — grau dos óculos (olho direito/esquerdo: esférico, cilíndrico, eixo; adição)
// Pré-natal acrescenta peso, pressão, altura uterina e batimentos do bebê
// (utils/saude.js → camposDaConsulta).
// `sinonimos`: para reconhecer as consultas antigas (texto livre) pelo nome.

export const GRUPOS_ESPECIALIDADE = [
  { id: 'clinicas', rotulo: 'Clínicas' },
  { id: 'cirurgicas', rotulo: 'Cirúrgicas e de órgãos específicos' },
  { id: 'outrasMedicas', rotulo: 'Outras médicas' },
  { id: 'naoMedicas', rotulo: 'Saúde não médica' },
];

const e = (id, rotulo, grupo, campos = [], sinonimos = []) => ({ id, rotulo, grupo, campos, sinonimos });

export const ESPECIALIDADES = [
  // Clínicas
  e('clinicoGeral', 'Clínico geral', 'clinicas', ['pressao', 'medidas'], ['clinico', 'clinica geral', 'clinica medica']),
  e('medicoFamilia', 'Médico de família', 'clinicas', ['pressao', 'medidas'], ['medico de familia', 'medicina de familia', 'ubs', 'posto']),
  e('pediatra', 'Pediatra', 'clinicas', ['medidas'], ['pediatra', 'pediatria', 'puericultura']),
  e('hebiatra', 'Hebiatra (adolescentes)', 'clinicas', ['medidas', 'pressao'], ['hebiatra', 'hebiatria']),
  e('neonatologista', 'Neonatologista', 'clinicas', ['medidas'], ['neonatologista', 'neonatologia', 'neonato']),
  e('geriatra', 'Geriatra', 'clinicas', ['pressao', 'medidas'], ['geriatra', 'geriatria']),
  e('cardiologista', 'Cardiologista', 'clinicas', ['pressao', 'frequencia', 'medidas'], ['cardiologista', 'cardiologia', 'cardio']),
  e('endocrinologista', 'Endocrinologista', 'clinicas', ['medidas', 'cintura', 'pressao', 'glicemia'], ['endocrinologista', 'endocrinologia', 'endocrino', 'endocrin']),
  e('nutrologo', 'Nutrólogo', 'clinicas', ['medidas', 'cintura', 'gordura'], ['nutrologo', 'nutrologia']),
  e('gastroenterologista', 'Gastroenterologista', 'clinicas', ['medidas'], ['gastroenterologista', 'gastroenterologia', 'gastro']),
  e('pneumologista', 'Pneumologista', 'clinicas', ['saturacao'], ['pneumologista', 'pneumologia', 'pneumo']),
  e('reumatologista', 'Reumatologista', 'clinicas', [], ['reumatologista', 'reumatologia', 'reumato']),
  e('nefrologista', 'Nefrologista', 'clinicas', ['pressao', 'medidas'], ['nefrologista', 'nefrologia', 'nefro']),
  e('hematologista', 'Hematologista', 'clinicas', [], ['hematologista', 'hematologia', 'hemato']),
  e('infectologista', 'Infectologista', 'clinicas', [], ['infectologista', 'infectologia', 'infecto']),
  e('oncologista', 'Oncologista', 'clinicas', ['medidas'], ['oncologista', 'oncologia', 'onco']),
  e('alergista', 'Alergista e imunologista', 'clinicas', [], ['alergista', 'alergologia', 'imunologista', 'imunologia']),
  e('neurologista', 'Neurologista', 'clinicas', ['pressao'], ['neurologista', 'neurologia', 'neuro']),
  e('neuropediatra', 'Neuropediatra', 'clinicas', ['medidas'], ['neuropediatra', 'neuropediatria']),
  e('psiquiatra', 'Psiquiatra', 'clinicas', [], ['psiquiatra', 'psiquiatria']),
  e('dermatologista', 'Dermatologista', 'clinicas', [], ['dermatologista', 'dermatologia', 'dermato', 'derma']),
  e('geneticista', 'Geneticista', 'clinicas', [], ['geneticista', 'genetica']),

  // Cirúrgicas e de órgãos específicos
  e('ortopedista', 'Ortopedista', 'cirurgicas', [], ['ortopedista', 'ortopedia', 'orto']),
  e('urologista', 'Urologista', 'cirurgicas', [], ['urologista', 'urologia', 'uro']),
  e('ginecologista', 'Ginecologista e obstetra', 'cirurgicas', ['pressao', 'medidas'], ['ginecologista', 'ginecologia', 'gineco', 'obstetra', 'obstetricia', 'go']),
  e('oftalmologista', 'Oftalmologista', 'cirurgicas', ['grau'], ['oftalmologista', 'oftalmologia', 'oftalmo', 'oculista']),
  e('otorrino', 'Otorrinolaringologista', 'cirurgicas', [], ['otorrinolaringologista', 'otorrinolaringologia', 'otorrino']),
  e('cirurgiaoGeral', 'Cirurgião geral', 'cirurgicas', [], ['cirurgiao geral', 'cirurgia geral', 'cirurgiao', 'cirurgia']),
  e('cirurgiaoPediatrico', 'Cirurgião pediátrico', 'cirurgicas', [], ['cirurgiao pediatrico', 'cirurgia pediatrica']),
  e('vascular', 'Cirurgião vascular / Angiologista', 'cirurgicas', [], ['vascular', 'angiologista', 'angiologia']),
  e('cirurgiaoPlastico', 'Cirurgião plástico', 'cirurgicas', ['medidas'], ['cirurgiao plastico', 'cirurgia plastica', 'plastica']),
  e('neurocirurgiao', 'Neurocirurgião', 'cirurgicas', [], ['neurocirurgiao', 'neurocirurgia']),
  e('proctologista', 'Proctologista (coloproctologista)', 'cirurgicas', [], ['proctologista', 'proctologia', 'coloproctologista', 'coloproctologia']),
  e('mastologista', 'Mastologista', 'cirurgicas', [], ['mastologista', 'mastologia']),

  // Outras médicas
  e('medicoEsporte', 'Médico do esporte', 'outrasMedicas', ['medidas', 'gordura', 'pressao', 'frequencia'], ['medico do esporte', 'medicina do esporte', 'medicina esportiva']),
  e('fisiatra', 'Fisiatra (medicina física e reabilitação)', 'outrasMedicas', [], ['fisiatra', 'fisiatria']),
  e('medicoTrabalho', 'Médico do trabalho', 'outrasMedicas', ['pressao', 'medidas'], ['medico do trabalho', 'medicina do trabalho', 'admissional', 'periodico', 'demissional']),
  e('radiologista', 'Radiologista', 'outrasMedicas', [], ['radiologista', 'radiologia']),
  e('anestesiologista', 'Anestesiologista', 'outrasMedicas', ['pressao', 'medidas'], ['anestesiologista', 'anestesista', 'anestesiologia', 'pre-anestesica']),
  e('homeopata', 'Homeopata', 'outrasMedicas', [], ['homeopata', 'homeopatia']),

  // Saúde não médica
  e('nutricionista', 'Nutricionista', 'naoMedicas', ['medidas', 'cintura', 'gordura'], ['nutricionista', 'nutri', 'nutricao']),
  e('psicologo', 'Psicólogo', 'naoMedicas', [], ['psicologo', 'psicologa', 'psicologia', 'terapia', 'terapeuta']),
  e('psicopedagogo', 'Psicopedagogo', 'naoMedicas', [], ['psicopedagogo', 'psicopedagoga', 'psicopedagogia']),
  e('fisioterapeuta', 'Fisioterapeuta', 'naoMedicas', [], ['fisioterapeuta', 'fisioterapia', 'fisio']),
  e('fonoaudiologo', 'Fonoaudiólogo', 'naoMedicas', [], ['fonoaudiologo', 'fonoaudiologa', 'fonoaudiologia', 'fono']),
  e('terapeutaOcupacional', 'Terapeuta ocupacional', 'naoMedicas', [], ['terapeuta ocupacional', 'terapia ocupacional', 'to']),
  e('dentista', 'Dentista', 'naoMedicas', [], ['dentista', 'odontologia', 'odonto', 'odontologo']),
  e('ortodontista', 'Ortodontista', 'naoMedicas', [], ['ortodontista', 'ortodontia', 'aparelho']),
  e('odontopediatra', 'Odontopediatra', 'naoMedicas', [], ['odontopediatra', 'odontopediatria']),
  e('educadorFisico', 'Educador físico', 'naoMedicas', ['medidas', 'gordura', 'frequencia'], ['educador fisico', 'personal', 'academia', 'avaliacao fisica']),
  e('enfermeiro', 'Enfermeiro', 'naoMedicas', ['pressao', 'glicemia', 'medidas'], ['enfermeiro', 'enfermeira', 'enfermagem']),
  e('podologo', 'Podólogo', 'naoMedicas', [], ['podologo', 'podologa', 'podologia']),
  e('acupunturista', 'Acupunturista', 'naoMedicas', [], ['acupunturista', 'acupuntura']),
  e('osteopata', 'Osteopata', 'naoMedicas', [], ['osteopata', 'osteopatia']),
  e('quiropraxista', 'Quiropraxista', 'naoMedicas', [], ['quiropraxista', 'quiropraxia']),
];

export const ESPECIALIDADE_OUTRA = 'outra';
