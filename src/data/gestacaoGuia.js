// "Dúvidas e dicas" da gestação (1.20.0, temas aprovados pelo usuário em
// 2026-11-27). Texto próprio do app, em tópicos curtos, com base na Caderneta
// da Gestante (Ministério da Saúde, 2026) — a base legal citada é a que a
// Caderneta traz. Informativo, mas carinhoso (decisão do usuário).
// Mudou uma lei ou orientação: atualizar aqui (chega por atualização).
const CADERNETA = 'Caderneta da Gestante, Ministério da Saúde, 2026.';

export const TEMAS_GUIA = [
  {
    id: 'direitos',
    titulo: 'Seus direitos',
    resumo: 'Trabalho, licenças, acompanhante, prioridade',
    icone: 'scale-balance',
    secoes: [
      {
        titulo: 'No trabalho',
        itens: [
          'Você pode sair do trabalho para as consultas e os exames do pré-natal.',
          'Se o trabalho oferece risco à sua saúde ou à do bebê, você pode mudar de função ou se afastar de atividade insalubre, sem perder salário.',
          'Você não pode ser demitida sem justa causa desde a confirmação da gravidez até 5 meses depois do parto.',
          'A saúde no trabalho é um direito de todas, com ou sem carteira assinada.',
          'Dúvidas: Alô Trabalho, telefone 158 (segunda a sábado, das 17h às 22h).',
        ],
      },
      {
        titulo: 'Licenças',
        itens: [
          'Licença-maternidade de no mínimo 120 dias. Na empresa que participa do programa Empresa Cidadã, pode chegar a 180 dias.',
          'Se você ou o bebê ficarem internados mais de 14 dias por complicação do parto, a licença conta a partir da alta.',
          'O parceiro tem direito à licença-paternidade.',
          'Adoção ou guarda judicial: os mesmos direitos de licença.',
          'Depois de voltar ao trabalho, até o bebê fazer 6 meses: duas pausas de meia hora (ou uma de uma hora) por dia para amamentar.',
        ],
      },
      {
        titulo: 'No parto e no dia a dia',
        itens: [
          'Um acompanhante da sua escolha durante a gestação, o parto e o pós-parto.',
          'Saber desde o pré-natal em qual maternidade vai ter o bebê.',
          'Atendimento sem discriminação, com respeito às suas escolhas.',
          'Preferência em filas, caixas e serviços, e assento prioritário no transporte.',
          'Família no Bolsa Família: há benefício para gestantes. Procure o Cras da sua cidade e mantenha o CadÚnico em dia.',
        ],
      },
    ],
    fonte: `${CADERNETA} CF art. 7º; ADCT art. 10; CLT art. 394-A e 396; Lei 11.108/2005; Lei 11.770/2008; Lei 14.626/2023.`,
  },
  {
    id: 'alimentacao',
    titulo: 'Alimentação',
    resumo: 'O que preferir, o que evitar, enjoo',
    icone: 'food-apple-outline',
    secoes: [
      {
        titulo: 'No dia a dia',
        itens: [
          'Não precisa comer "perfeito" nem fazer dieta difícil: pequenas trocas já fazem diferença.',
          'Prefira comida de verdade: arroz e feijão, frutas inteiras, verduras e legumes, mandioca, batata-doce, carnes, frango, peixe, ovos e leite.',
          'Evite refrigerante e bebidas adoçadas, salgadinho, biscoito recheado, macarrão instantâneo, embutidos (salsicha, presunto) e comidas prontas.',
          'Use pouco óleo, sal e açúcar. Temperos naturais (alho, cebola, cheiro-verde) dão sabor.',
        ],
      },
      {
        titulo: 'Água e cuidado com os alimentos',
        itens: [
          'Beba água filtrada ao longo do dia.',
          'Lave as mãos antes de preparar e de comer.',
          'Higienize frutas e verduras com água sanitária própria para alimentos, como diz o rótulo, e enxágue bem.',
          'Evite carne, ovo e peixe crus ou malpassados.',
        ],
      },
      {
        titulo: 'Enjoo',
        itens: [
          'Comer pouco e várias vezes ao dia, sem ficar muitas horas sem comer, costuma ajudar.',
          'Alimentos leves ou frios e líquidos em pequenos goles costumam cair melhor.',
          'Enjoo forte, que não deixa você comer nem beber: procure atendimento.',
        ],
      },
      {
        titulo: 'Se faltar comida em casa',
        itens: ['A alimentação é um direito. Conte para a equipe de saúde e procure o Cras da sua cidade para saber dos apoios.'],
      },
    ],
    fonte: CADERNETA,
  },
  {
    id: 'sexualidade',
    titulo: 'Sexualidade na gestação',
    resumo: 'O que é comum e quando procurar ajuda',
    icone: 'heart-outline',
    secoes: [
      {
        titulo: 'O que saber',
        itens: [
          'Em geral, a vida sexual na gestação é segura e saudável, se a equipe de saúde não contraindicou.',
          'O desejo pode aumentar, diminuir ou mudar ao longo da gestação — tudo isso é normal.',
          'Toda relação deve acontecer com vontade e consentimento.',
          'O preservativo continua recomendado, para proteger você e o bebê de infecções.',
        ],
      },
      {
        titulo: 'Procure atendimento se tiver',
        itens: ['Dor durante a relação.', 'Sangramento ou saída de líquido diferente (pare a relação).', 'Desconforto forte, dúvidas ou insegurança.'],
      },
    ],
    fonte: CADERNETA,
  },
  {
    id: 'alerta',
    titulo: 'Sinais de alerta',
    resumo: 'Quando procurar atendimento na hora',
    icone: 'alert-outline',
    secoes: [
      {
        titulo: 'Procure atendimento imediatamente se tiver',
        itens: [
          'Sangramento pela vagina.',
          'Perda de líquido pela vagina.',
          'Dor forte ou que não passa na barriga.',
          'Febre (37,8 °C ou mais).',
          'Dor de cabeça forte ou que não melhora.',
          'Visão embaçada, pontos brilhantes ou "flashes" na visão.',
          'Dor forte na boca do estômago.',
          'Inchaço repentino no rosto, nas mãos ou nas pernas.',
          'Pressão 14 por 9 ou mais, ou mais alta que o seu normal.',
          'Dor ou ardência ao urinar.',
          'Bebê se mexendo menos, ou sem se mexer por mais de 4 horas depois de 20 semanas.',
          'Falta de ar, dor forte no peito, desmaio ou convulsão.',
        ],
      },
      {
        titulo: 'Na emergência',
        itens: ['Ligue para o SAMU (192) ou vá à maternidade ou ao pronto-socorro mais perto.'],
      },
    ],
    fonte: CADERNETA,
  },
  {
    id: 'movimentos',
    titulo: 'Movimentos do bebê',
    resumo: 'O que é esperado',
    icone: 'baby-face-outline',
    secoes: [
      {
        titulo: 'O que saber',
        itens: [
          'Os primeiros movimentos costumam ser percebidos entre 16 e 20 semanas — mais cedo em quem já teve filho.',
          'Cada bebê tem o seu jeito e os seus horários. Conhecer esse jeito ajuda a perceber se algo mudar.',
          'Perto do fim, com menos espaço, os movimentos mudam de jeito, mas não devem diminuir.',
          'O contador de movimentos do app é opcional e não tem meta: serve para você anotar, se quiser.',
        ],
      },
      {
        titulo: 'Procure atendimento se',
        itens: [
          'Perceber que o bebê está se mexendo menos que o normal dele.',
          'Depois de 20 semanas, ele ficar mais de 4 horas sem se mexer.',
          'Não espere o dia seguinte nem a próxima consulta.',
        ],
      },
    ],
    fonte: `${CADERNETA} Caderno de Atenção Básica nº 32.`,
  },
  {
    id: 'maternidade',
    titulo: 'Quando ir para a maternidade',
    resumo: 'Contrações, líquido, sangramento',
    icone: 'hospital-building',
    secoes: [
      {
        titulo: 'Contração de treinamento ou de parto?',
        itens: [
          'As de treinamento deixam a barriga dura por alguns segundos, sem ritmo, e costumam passar com descanso.',
          'As de trabalho de parto ficam ritmadas, mais fortes e cada vez mais próximas. Use o cronômetro de contrações do app.',
        ],
      },
      {
        titulo: 'Hora de ir',
        itens: [
          'Contrações regulares e cada vez mais próximas — siga o que você combinou com quem acompanha seu pré-natal.',
          'Perda de líquido pela vagina.',
          'Sangramento.',
          'Bebê se mexendo menos.',
          'Contrações fortes e ritmadas antes de 37 semanas: procure atendimento.',
        ],
      },
      {
        titulo: 'Leve com você',
        itens: ['Documento com foto, cartão do SUS ou do plano, caderneta da gestante e exames, e a mala da maternidade.'],
      },
    ],
    fonte: CADERNETA,
  },
  {
    id: 'plano',
    titulo: 'Plano de parto',
    resumo: 'O que é e o que pode entrar',
    icone: 'clipboard-text-outline',
    secoes: [
      {
        titulo: 'O que é',
        itens: [
          'Uma lista do que é importante para você no parto, conversada com quem acompanha seu pré-natal e levada para a maternidade.',
          'Ajuda a equipe a conhecer suas escolhas. Se algo precisar mudar por segurança, a equipe explica.',
        ],
      },
      {
        titulo: 'O que pode entrar',
        itens: [
          'Quem vai ser o seu acompanhante.',
          'Como você gostaria de aliviar a dor (banho, massagem, bola, analgesia).',
          'Posição para o parto e liberdade para andar e se movimentar.',
          'Contato pele a pele com o bebê logo depois do nascimento e amamentação na primeira hora.',
        ],
      },
    ],
    fonte: CADERNETA,
  },
  {
    id: 'parceiro',
    titulo: 'Pré-natal do parceiro',
    resumo: 'Por que fazer e como pedir',
    icone: 'account-heart-outline',
    secoes: [
      {
        titulo: 'O que saber',
        itens: [
          'O parceiro pode fazer consulta e exames na unidade de saúde durante o pré-natal.',
          'Algumas doenças do parceiro podem afetar você e o bebê, e devem ser investigadas e tratadas na gestação.',
          'Ir às consultas é uma forma de ele aprender, se cuidar e criar vínculo com o bebê desde o começo.',
          'Para pedir, basta ele procurar a unidade de saúde e dizer que é o pré-natal do parceiro.',
        ],
      },
    ],
    fonte: CADERNETA,
  },
  {
    id: 'vacinas',
    titulo: 'Vacinas na gestação',
    resumo: 'Quais são e quando tomar',
    icone: 'needle',
    secoes: [
      {
        titulo: 'Recomendadas na gestação',
        itens: [
          'dTpa (difteria, tétano e coqueluche): em toda gestação, a partir de 20 semanas. Protege o bebê nos primeiros meses.',
          'VSR (vírus sincicial respiratório): a partir de 28 semanas.',
          'Gripe e covid: em qualquer fase da gestação.',
          'Hepatite B: se o esquema não estiver completo.',
        ],
      },
      {
        titulo: 'No app',
        itens: ['O calendário de vacinas da gestação fica na Saúde, na aba Vacinas de quem está gestante, e avisa quando chega a hora.'],
      },
    ],
    fonte: `${CADERNETA} Calendário Nacional de Vacinação.`,
  },
  {
    id: 'exames',
    titulo: 'Exames do pré-natal',
    resumo: 'Para que serve cada um',
    icone: 'test-tube',
    secoes: [
      {
        titulo: 'Os da rotina',
        itens: [
          'Hemograma: vê se há anemia.',
          'Tipagem sanguínea e Coombs indireto: o Coombs é para quem tem sangue Rh negativo.',
          'Glicemia de jejum e curva glicêmica (entre 24 e 28 semanas): procuram o diabetes da gestação.',
          'Sífilis, HIV, hepatites B e C e HTLV: infecções que, tratadas a tempo, não passam para o bebê.',
          'Toxoplasmose: mostra se você já teve contato e precisa de cuidados com a alimentação.',
          'Urina tipo 1 e urocultura: procuram infecção urinária, que muitas vezes não dá sintoma.',
          'Eletroforese de hemoglobina: procura doença falciforme e outras alterações do sangue.',
          'Ultrassom obstétrico: de preferência entre 7 e 12 semanas, confirma a idade da gestação.',
        ],
      },
      {
        titulo: 'Seu médico pode pedir também',
        itens: [
          'Ultrassom de translucência nucal (11 a 14 semanas) e morfológico (20 a 24 semanas).',
          'Cultura para estreptococo B (35 a 37 semanas).',
          'TSH e preventivo, conforme a necessidade.',
        ],
      },
    ],
    fonte: CADERNETA,
  },
];

export const temaDoGuia = (id) => TEMAS_GUIA.find((t) => t.id === id) || null;
