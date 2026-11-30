// Exames (1.19.7, 2026-11-27) — lista pré-definida para não ter erro de
// grafia (como as especialidades); "Outro" abre texto livre. Lista revisada
// pelo usuário.
// `laboratorio`: grupos coletados juntos numa ida só — pedidos na mesma
// consulta viram UM item "a agendar" (decisão do usuário).
// `sinonimos`: sem acento, minúsculos — para a busca e para reconhecer
// exames antigos digitados à mão ("hmg" = Hemograma, "us" = Ultrassom).

export const GRUPOS_EXAME = [
  { id: 'sangue', rotulo: 'Sangue', laboratorio: true },
  { id: 'urinaFezes', rotulo: 'Urina e fezes', laboratorio: true },
  { id: 'imagem', rotulo: 'Imagem' },
  { id: 'coracao', rotulo: 'Coração' },
  { id: 'mulher', rotulo: 'Mulher e gestação' },
  { id: 'bebe', rotulo: 'Bebê (triagem neonatal)' },
  { id: 'outros', rotulo: 'Outros' },
];

export const EXAME_OUTRO = 'outro';

const x = (id, rotulo, grupo, sinonimos = []) => ({ id, rotulo, grupo, sinonimos });

// Por região (1.20.12, pedido do usuário — como o ultrassom já era): Raio-X,
// Tomografia e Ressonância, um item por parte do corpo; o genérico continua
// (registros antigos e quem não quer escolher). Sinônimos gerados: cada apelido
// do exame + cada nome da região ("rx torax", "tc de cranio").
const minusculoSemAcento = (t) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const porRegiao = (prefixoId, rotuloExame, apelidos, regioes) =>
  regioes.map(([sufixo, regiao, nomes = [], rotulo]) => {
    const nomesRegiao = [minusculoSemAcento(regiao), ...nomes];
    return x(
      `${prefixoId}${sufixo}`,
      rotulo || `${rotuloExame} de ${regiao}`,
      'imagem',
      apelidos.flatMap((a) => nomesRegiao.flatMap((r) => [`${a} ${r}`, `${a} de ${r}`]))
    );
  });

const APELIDOS_RAIO_X = ['raio x', 'raio-x', 'raiox', 'rx', 'radiografia'];
const APELIDOS_TOMOGRAFIA = ['tomografia', 'tomografia computadorizada', 'tc'];
const APELIDOS_RESSONANCIA = ['ressonancia', 'ressonancia magnetica', 'rm', 'rnm'];

// [sufixo do id, região, outros nomes da região, rótulo próprio (opcional)]
const REGIOES_RAIO_X = [
  ['Torax', 'tórax', ['pulmao', 'pulmoes', 'peito']],
  ['SeiosFace', 'seios da face', ['sinusite', 'seios paranasais', 'face']],
  ['Cavum', 'cavum', ['adenoide', 'adenoides']],
  ['Cranio', 'crânio', ['cabeca']],
  ['ColunaCervical', 'coluna cervical', ['pescoco', 'cervical']],
  ['ColunaToracica', 'coluna torácica', ['coluna dorsal', 'dorsal', 'toracica']],
  ['ColunaLombar', 'coluna lombar', ['lombar', 'lombossacra']],
  ['ColunaTotal', 'coluna total', ['escoliose', 'panoramica da coluna', 'coluna']],
  ['Costelas', 'costelas', ['arcos costais', 'costela']],
  ['Clavicula', 'clavícula'],
  ['Ombro', 'ombro'],
  ['Braco', 'braço', ['umero']],
  ['Cotovelo', 'cotovelo'],
  ['Antebraco', 'antebraço'],
  ['Punho', 'punho'],
  ['Mao', 'mão', ['maos']],
  ['Dedos', 'dedos', ['dedo']],
  ['Bacia', 'bacia e quadril', ['bacia', 'quadril', 'pelve']],
  ['Coxa', 'coxa', ['femur']],
  ['Joelho', 'joelho', ['joelhos', 'patela']],
  ['Perna', 'perna', ['tibia']],
  ['Tornozelo', 'tornozelo'],
  ['Pe', 'pé', ['pes']],
  ['Calcaneo', 'calcanhar', ['calcaneo']],
  ['Abdome', 'abdome', ['abdomen', 'barriga']],
  ['IdadeOssea', 'idade óssea', ['mao e punho para idade ossea'], 'Raio-X de idade óssea'],
  ['Panoramico', 'dentes', ['panoramico', 'panoramica', 'dente', 'odontologico'], 'Raio-X panorâmico dos dentes'],
];

const REGIOES_TOMOGRAFIA = [
  ['Cranio', 'crânio', ['cabeca', 'cerebro']],
  ['SeiosFace', 'seios da face', ['sinusite', 'seios paranasais']],
  ['Face', 'face'],
  ['Ouvidos', 'ouvidos', ['ouvido', 'mastoide', 'mastoides', 'temporal']],
  ['Pescoco', 'pescoço'],
  ['Torax', 'tórax', ['pulmao', 'pulmoes', 'peito']],
  ['Abdome', 'abdome', ['abdomen', 'abdome superior']],
  ['AbdomeTotal', 'abdome total', ['abdome e pelve', 'abdomen total']],
  ['Pelve', 'pelve', ['bacia']],
  ['Rins', 'rins e vias urinárias', ['rins', 'rim', 'urotomografia', 'calculo renal']],
  ['ColunaCervical', 'coluna cervical', ['cervical']],
  ['ColunaToracica', 'coluna torácica', ['coluna dorsal', 'dorsal']],
  ['ColunaLombar', 'coluna lombar', ['lombar', 'lombossacra']],
  ['Ombro', 'ombro'],
  ['Cotovelo', 'cotovelo'],
  ['Punho', 'punho e mão', ['punho', 'mao']],
  ['Quadril', 'quadril', ['bacia']],
  ['Joelho', 'joelho'],
  ['Tornozelo', 'tornozelo e pé', ['tornozelo', 'pe']],
  ['Dentes', 'dentes', ['odontologica', 'cone beam', 'mandibula', 'maxila'], 'Tomografia odontológica'],
  ['Coronarias', 'coronárias', ['angiotomografia', 'escore de calcio', 'coracao'], 'Angiotomografia de coronárias'],
];

const REGIOES_RESSONANCIA = [
  ['Cranio', 'crânio', ['cabeca', 'cerebro', 'encefalo']],
  ['Hipofise', 'hipófise', ['sela turcica']],
  ['Orbitas', 'órbitas', ['olhos', 'orbita']],
  ['Ouvidos', 'ouvidos', ['ouvido', 'mastoides']],
  ['SeiosFace', 'seios da face', ['seios paranasais']],
  ['Atm', 'ATM', ['articulacao temporomandibular', 'mandibula']],
  ['Pescoco', 'pescoço'],
  ['ColunaCervical', 'coluna cervical', ['cervical']],
  ['ColunaToracica', 'coluna torácica', ['coluna dorsal', 'dorsal']],
  ['ColunaLombar', 'coluna lombar', ['lombar', 'lombossacra']],
  ['Ombro', 'ombro'],
  ['Braco', 'braço', ['umero']],
  ['Cotovelo', 'cotovelo'],
  ['Antebraco', 'antebraço'],
  ['Punho', 'punho', ['pulso']],
  ['Mao', 'mão', ['dedos']],
  ['Bacia', 'bacia e quadril', ['bacia', 'quadril', 'sacroiliacas']],
  ['Coxa', 'coxa', ['femur']],
  ['Joelho', 'joelho', ['menisco', 'ligamento']],
  ['Perna', 'perna'],
  ['Tornozelo', 'tornozelo'],
  ['Pe', 'pé'],
  ['Abdome', 'abdome', ['abdomen', 'figado']],
  ['Pelve', 'pelve', ['utero', 'ovarios', 'endometriose']],
  ['Prostata', 'próstata'],
  ['Mamas', 'mamas', ['mama']],
  ['Coracao', 'coração', ['cardiaca'], 'Ressonância do coração'],
];

export const EXAMES = [
  // Sangue
  x('hemograma', 'Hemograma', 'sangue', ['hemograma', 'hemograma completo', 'hmg']),
  x('glicemiaJejum', 'Glicemia de jejum', 'sangue', ['glicemia', 'glicemia de jejum', 'glicose', 'glicose em jejum']),
  x('hemoglobinaGlicada', 'Hemoglobina glicada', 'sangue', ['hemoglobina glicada', 'hba1c', 'glicada', 'a1c']),
  x('curvaGlicemica', 'Curva glicêmica', 'sangue', ['curva glicemica', 'totg', 'teste de tolerancia a glicose', 'tolerancia a glicose']),
  x('insulina', 'Insulina', 'sangue', ['insulina', 'homa', 'homa-ir']),
  x('colesterol', 'Colesterol e frações', 'sangue', ['colesterol', 'colesterol total', 'lipidograma', 'perfil lipidico', 'hdl', 'ldl']),
  x('triglicerideos', 'Triglicerídeos', 'sangue', ['triglicerideos', 'triglicerides', 'triglicerideo']),
  x('tsh', 'TSH', 'sangue', ['tsh', 'tireoide']),
  x('t4livre', 'T4 livre', 'sangue', ['t4 livre', 't4l', 't4']),
  x('ferritina', 'Ferritina', 'sangue', ['ferritina']),
  x('ferro', 'Ferro', 'sangue', ['ferro', 'ferro serico']),
  x('vitaminaD', 'Vitamina D', 'sangue', ['vitamina d', 'vit d', '25-oh vitamina d', '25 hidroxivitamina d']),
  x('vitaminaB12', 'Vitamina B12', 'sangue', ['vitamina b12', 'vit b12', 'b12']),
  x('acidoFolico', 'Ácido fólico', 'sangue', ['acido folico', 'folato']),
  x('creatinina', 'Creatinina', 'sangue', ['creatinina']),
  x('ureia', 'Ureia', 'sangue', ['ureia']),
  x('tgoTgp', 'TGO/TGP', 'sangue', ['tgo', 'tgp', 'tgo/tgp', 'transaminases', 'ast', 'alt']),
  x('gamaGt', 'Gama GT', 'sangue', ['gama gt', 'ggt', 'gama glutamil']),
  x('bilirrubinas', 'Bilirrubinas', 'sangue', ['bilirrubina', 'bilirrubinas']),
  x('acidoUrico', 'Ácido úrico', 'sangue', ['acido urico']),
  x('sodioPotassio', 'Sódio e potássio', 'sangue', ['sodio', 'potassio', 'sodio e potassio', 'eletrolitos']),
  x('calcio', 'Cálcio', 'sangue', ['calcio']),
  x('pcr', 'PCR (proteína C reativa)', 'sangue', ['pcr', 'proteina c reativa']),
  x('vhs', 'VHS', 'sangue', ['vhs', 'velocidade de hemossedimentacao']),
  x('coagulograma', 'Coagulograma', 'sangue', ['coagulograma', 'tap', 'ttpa', 'tempo de protrombina', 'inr']),
  x('psa', 'PSA', 'sangue', ['psa']),
  x('betaHcg', 'Beta-hCG', 'sangue', ['beta hcg', 'beta-hcg', 'bhcg', 'teste de gravidez']),
  x('tipagem', 'Tipagem sanguínea', 'sangue', ['tipagem', 'tipagem sanguinea', 'tipo sanguineo', 'abo', 'fator rh']),
  x('coombs', 'Coombs indireto', 'sangue', ['coombs', 'coombs indireto']),
  x('hiv', 'HIV', 'sangue', ['hiv', 'anti-hiv']),
  x('sifilis', 'Sífilis (VDRL)', 'sangue', ['sifilis', 'vdrl']),
  x('hepatiteB', 'Hepatite B', 'sangue', ['hepatite b', 'hbsag', 'anti-hbs']),
  x('hepatiteC', 'Hepatite C', 'sangue', ['hepatite c', 'anti-hcv', 'hcv']),
  x('htlv', 'HTLV', 'sangue', ['htlv', 'htlv 1 e 2', 'htlv i e ii']), // 1.20.0: rotina do pré-natal
  x('eletroforeseHemoglobina', 'Eletroforese de hemoglobina', 'sangue', ['eletroforese de hemoglobina', 'eletroforese', 'teste da falciforme']), // 1.20.0
  x('toxoplasmose', 'Toxoplasmose', 'sangue', ['toxoplasmose', 'toxo']),
  x('rubeola', 'Rubéola', 'sangue', ['rubeola']),
  x('citomegalovirus', 'Citomegalovírus', 'sangue', ['citomegalovirus', 'cmv']),
  x('dengue', 'Dengue', 'sangue', ['dengue', 'ns1']),
  x('fshLh', 'FSH/LH', 'sangue', ['fsh', 'lh', 'fsh/lh']),
  x('estradiol', 'Estradiol', 'sangue', ['estradiol']),
  x('progesterona', 'Progesterona', 'sangue', ['progesterona']),
  x('prolactina', 'Prolactina', 'sangue', ['prolactina']),
  x('testosterona', 'Testosterona', 'sangue', ['testosterona']),
  // Urina e fezes
  x('urina1', 'Urina tipo 1 (EAS)', 'urinaFezes', ['urina', 'urina tipo 1', 'urina 1', 'eas', 'sumario de urina']),
  x('urocultura', 'Urocultura', 'urinaFezes', ['urocultura', 'cultura de urina']),
  x('parasitologico', 'Parasitológico de fezes', 'urinaFezes', ['parasitologico', 'parasitologico de fezes', 'epf', 'fezes']),
  x('sangueOculto', 'Sangue oculto nas fezes', 'urinaFezes', ['sangue oculto', 'pesquisa de sangue oculto']),
  // Imagem
  x('raioX', 'Raio-X', 'imagem', ['raio x', 'raio-x', 'raiox', 'rx', 'radiografia']),
  x('usAbdome', 'Ultrassom de abdome', 'imagem', ['ultrassom de abdome', 'us abdome', 'usg abdome', 'ultrassom abdominal', 'ultrassom abdome']),
  x('usRins', 'Ultrassom de rins e vias urinárias', 'imagem', ['ultrassom de rins', 'us rins', 'ultrassom rins', 'vias urinarias']),
  x('usTireoide', 'Ultrassom de tireoide', 'imagem', ['ultrassom de tireoide', 'us tireoide', 'ultrassom tireoide']),
  x('usMamas', 'Ultrassom de mamas', 'imagem', ['ultrassom de mamas', 'us mamas', 'ultrassom mamas', 'ultrassom de mama']),
  x('usPelvico', 'Ultrassom pélvico', 'imagem', ['ultrassom pelvico', 'us pelvico', 'ultrassom pelvica']),
  x('usTransvaginal', 'Ultrassom transvaginal', 'imagem', ['ultrassom transvaginal', 'us transvaginal', 'transvaginal']),
  x('usObstetrico', 'Ultrassom obstétrico', 'imagem', ['ultrassom obstetrico', 'us obstetrico', 'obstetrico']),
  x('usTranslucencia', 'Ultrassom de translucência nucal', 'imagem', ['translucencia nucal', 'tn', 'ultrassom 11 a 14 semanas', 'morfologico do primeiro trimestre']), // 1.20.0
  x('usMorfologico', 'Ultrassom morfológico', 'imagem', ['ultrassom morfologico', 'morfologico', 'us morfologico']),
  x('mamografia', 'Mamografia', 'imagem', ['mamografia', 'mamo']),
  x('densitometria', 'Densitometria óssea', 'imagem', ['densitometria', 'densitometria ossea']),
  x('tomografia', 'Tomografia', 'imagem', ['tomografia', 'tc', 'tomografia computadorizada']),
  x('ressonancia', 'Ressonância magnética', 'imagem', ['ressonancia', 'ressonancia magnetica', 'rm', 'rnm']),
  ...porRegiao('raioX', 'Raio-X', APELIDOS_RAIO_X, REGIOES_RAIO_X),
  ...porRegiao('tomografia', 'Tomografia', APELIDOS_TOMOGRAFIA, REGIOES_TOMOGRAFIA),
  ...porRegiao('ressonancia', 'Ressonância', APELIDOS_RESSONANCIA, REGIOES_RESSONANCIA),
  // Coração
  x('eletrocardiograma', 'Eletrocardiograma', 'coracao', ['eletrocardiograma', 'ecg', 'eletro']),
  x('ecocardiograma', 'Ecocardiograma', 'coracao', ['ecocardiograma', 'eco', 'ecocardio']),
  x('ergometrico', 'Teste ergométrico', 'coracao', ['teste ergometrico', 'ergometrico', 'teste de esforco', 'esteira']),
  x('holter', 'Holter 24h', 'coracao', ['holter']),
  x('mapa', 'MAPA 24h', 'coracao', ['mapa', 'mapa 24h', 'monitorizacao ambulatorial da pressao']),
  // Mulher e gestação
  x('papanicolau', 'Papanicolau (preventivo)', 'mulher', ['papanicolau', 'preventivo', 'citologia', 'citopatologico']),
  x('colposcopia', 'Colposcopia', 'mulher', ['colposcopia']),
  x('estreptococoB', 'Cultura para estreptococo B', 'mulher', ['estreptococo', 'estreptococo b', 'gbs', 'swab']),
  x('cardiotocografia', 'Cardiotocografia', 'mulher', ['cardiotocografia', 'ctg']),
  // Bebê (triagem neonatal)
  x('testePezinho', 'Teste do pezinho', 'bebe', ['teste do pezinho', 'pezinho', 'triagem neonatal']),
  x('testeOrelhinha', 'Teste da orelhinha', 'bebe', ['teste da orelhinha', 'orelhinha', 'emissoes otoacusticas']),
  x('testeOlhinho', 'Teste do olhinho', 'bebe', ['teste do olhinho', 'olhinho', 'reflexo vermelho']),
  x('testeCoracaozinho', 'Teste do coraçãozinho', 'bebe', ['teste do coracaozinho', 'coracaozinho', 'oximetria']),
  x('testeLinguinha', 'Teste da linguinha', 'bebe', ['teste da linguinha', 'linguinha', 'frenulo']),
  // Outros
  x('audiometria', 'Audiometria', 'outros', ['audiometria']),
  x('mapeamentoRetina', 'Mapeamento de retina', 'outros', ['mapeamento de retina', 'retina', 'fundo de olho']),
  x('espirometria', 'Espirometria', 'outros', ['espirometria', 'prova de funcao pulmonar']),
  x('endoscopia', 'Endoscopia', 'outros', ['endoscopia', 'eda']),
  x('colonoscopia', 'Colonoscopia', 'outros', ['colonoscopia']),
  x('eletroencefalograma', 'Eletroencefalograma', 'outros', ['eletroencefalograma', 'eeg']),
  x('polissonografia', 'Polissonografia', 'outros', ['polissonografia', 'exame do sono']),
  x('alergia', 'Teste de alergia', 'outros', ['teste de alergia', 'alergia', 'prick test']),
];
