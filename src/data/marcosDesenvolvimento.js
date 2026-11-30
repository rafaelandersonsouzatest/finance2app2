// Marcos do desenvolvimento (1.20.15, pedido do usuário) — da Caderneta da
// Criança do Ministério da Saúde, 7ª edição (2024), págs. 81 a 85
// ("Marcos do Desenvolvimento do Nascimento aos 6 Anos"). Conferido no PDF
// oficial (bvsms.saude.gov.br, caderneta_crianca_*_passaporte_cidadania_7ed):
// nomes e "como pesquisar" do texto; as faixas, pelas células coloridas da
// tabela — 4 marcos por faixa (3 faixas de 6 meses dos 3 anos e meio aos 5;
// 2 de 6 meses dos 5 aos 6).
//   `de` / `ate`: idade em meses (ate não incluso). Ao fim da faixa, a criança
//   costuma ter todos os marcos dela (pág. 79).
//   `como`: como observar — texto da caderneta, só um pouco encurtado.
// Prematuro: a caderneta usa a idade corrigida (pág. 18 e 90) — utils/desenvolvimento.js.

const m = (id, nome, como) => ({ id, nome, como });

export const FAIXAS_MARCOS = [
  {
    de: 0,
    ate: 1,
    marcos: [
      m('postura', 'Postura: pernas e braços fletidos, cabeça de lado', 'Deitada de costas numa superfície plana, braços e pernas ficam dobrados e a cabeça virada para um lado.'),
      m('observaRosto', 'Observa um rosto', 'Com seu rosto a uns 30 cm do dela, a criança olha para você de forma evidente.'),
      m('reageSom', 'Reage ao som', 'Batendo palmas ou balançando um chocalho a uns 30 cm de cada orelha (por trás dela), ela reage com movimento dos olhos ou mudança na expressão do rosto.'),
      m('elevaCabeca', 'Eleva a cabeça', 'De bruços, ela levanta a cabeça e desencosta o queixo da superfície, sem virar para um dos lados.'),
    ],
  },
  {
    de: 1,
    ate: 2,
    marcos: [
      m('sorri', 'Sorri quando estimulada', 'Sorria e converse com ela, sem fazer cócegas nem tocar no rosto: ela responde com um sorriso.'),
      m('abreMaos', 'Abre as mãos', 'Em alguns momentos, ela abre as mãos sozinha.'),
      m('emiteSons', 'Emite sons', 'Faz algum som que não seja choro.'),
      m('movimentaMembros', 'Movimenta os membros', 'Mexe ativamente os braços e as pernas.'),
    ],
  },
  {
    de: 2,
    ate: 4,
    marcos: [
      m('respondeContato', 'Responde ativamente ao contato social', 'De frente para o bebê, converse com ele: ele responde com sorriso e sons, como se estivesse "conversando" com você.'),
      m('seguraObjetos', 'Segura objetos', 'Encostando um objeto no dorso da mão ou nos dedos, ela abre a mão e segura o objeto por alguns segundos.'),
      m('riAlto', 'Emite sons, ri alto', 'Conversando de frente com ela, faz sons (gugu, eeee...) e ri com som (gargalhada).'),
      m('apoiaAntebracos', 'De bruços, levanta a cabeça apoiando-se nos antebraços', 'De bruços numa superfície firme, chamando a atenção dela à frente, ela levanta a cabeça apoiada nos antebraços.'),
    ],
  },
  {
    de: 4,
    ate: 6,
    marcos: [
      m('buscaObjetos', 'Busca ativa de objetos', 'Com um objeto ao alcance dela (na mesa ou na sua mão), chamando a atenção para ele, ela tenta alcançá-lo.'),
      m('levaBoca', 'Leva objetos à boca', 'Com um objeto na mão, ela leva à boca.'),
      m('localizaSom', 'Localiza o som', 'Com um barulho suave (sino, chocalho) perto da orelha, ela vira a cabeça na direção do som. Repita do outro lado.'),
      m('rola', 'Muda de posição (rola)', 'De barriga para cima numa superfície plana, incentivada, ela vira de bruços.'),
    ],
  },
  {
    de: 6,
    ate: 9,
    marcos: [
      m('escondeAchou', 'Brinca de esconde-achou', 'Aparecendo e desaparecendo atrás de um pano, ela tenta te procurar: puxa o pano ou olha atrás.'),
      m('transfereObjetos', 'Transfere objetos de uma mão para a outra', 'Com um objeto na mão, ela passa para a outra mão (se não fizer, ofereça um segundo objeto).'),
      m('duplicaSilabas', 'Duplica sílabas', 'Fala "papá", "dadá", "mamã".'),
      m('sentaSemApoio', 'Senta-se sem apoio', 'Sentada numa superfície firme, segurando um objeto, fica sentada sem apoiar as mãos para se equilibrar.'),
    ],
  },
  {
    de: 9,
    ate: 12,
    marcos: [
      m('imitaGestos', 'Imita gestos', 'Você faz um gesto conhecido (bater palmas, dar tchau) e ela imita.'),
      m('pinca', 'Faz pinça', 'Pega um objeto pequeno (uma bolinha de papel) usando o polegar junto com o indicador.'),
      m('jargao', 'Produz "jargão"', 'Faz uma "conversa" que não dá para entender, sozinha ou com alguém.'),
      m('andaComApoio', 'Anda com apoio', 'Dá alguns passos com apoio.'),
    ],
  },
  {
    de: 12,
    ate: 15,
    marcos: [
      m('mostraQuer', 'Mostra o que quer', 'Mostra o que quer sem chorar: com palavras ou sons, apontando ou estendendo a mão.'),
      m('blocosCaneca', 'Coloca blocos na caneca', 'Depois de você mostrar, coloca pelo menos um bloco dentro de uma caneca e solta.'),
      m('umaPalavra', 'Diz uma palavra', 'Fala pelo menos uma palavra que não seja nome de alguém da família ou de bicho de estimação.'),
      m('andaSemApoio', 'Anda sem apoio', 'Já anda bem, com bom equilíbrio, sem se apoiar.'),
    ],
  },
  {
    de: 15,
    ate: 18,
    marcos: [
      m('usaColher', 'Usa colher ou garfo', 'Come com colher ou garfo, derramando pouco fora da boca.'),
      m('torre2', 'Constrói torre de 2 cubos', 'Coloca um cubo sobre o outro sem que caia quando tira a mão.'),
      m('tresPalavras', 'Fala 3 palavras', 'Fala três palavras que não sejam nomes de pessoas da família ou de bichos de estimação.'),
      m('andaParaTras', 'Anda para trás', 'Ao abrir uma porta ou gaveta, dá dois passos para trás sem cair.'),
    ],
  },
  {
    de: 18,
    ate: 24,
    marcos: [
      m('tiraRoupa', 'Tira roupa', 'Consegue tirar alguma peça de roupa: sapato, casaco, calça ou camiseta.'),
      m('torre3', 'Constrói torre de 3 cubos', 'Empilha três cubos sem que caiam quando tira a mão.'),
      m('aponta2Figuras', 'Aponta 2 figuras', 'Num grupo de cinco figuras, aponta duas quando você pede.'),
      m('chutaBola', 'Chuta bola', 'Chuta a bola sem se apoiar em nada.'),
    ],
  },
  {
    de: 24,
    ate: 30,
    marcos: [
      m('vesteSupervisao', 'Veste-se com supervisão', 'Consegue vestir alguma peça: calcinha, cueca, meia, sapato, casaco.'),
      m('torre6', 'Constrói torre de 6 cubos', 'Empilha seis cubos sem que caiam quando tira a mão.'),
      m('frases2', 'Frases com 2 palavras', 'Junta duas palavras numa frase com sentido de ação: "quer água", "chuta bola".'),
      m('pulaDoisPes', 'Pula com ambos os pés', 'Pula com os dois pés, que tocam o chão ao mesmo tempo.'),
    ],
  },
  {
    de: 30,
    ate: 36,
    marcos: [
      m('brincaCriancas', 'Brinca com outras crianças', 'Participa de brincadeiras com outras crianças da idade dela.'),
      m('imitaLinha', 'Imita o desenho de uma linha', 'Depois de você mostrar, faz no papel uma linha de pelo menos 5 cm.'),
      m('reconhece2Acoes', 'Reconhece 2 ações', 'Aponta a figura certa quando você pergunta "quem mia?", "quem late?", "quem fala?".'),
      m('arremessaBola', 'Arremessa bola', 'Joga a bola com o braço por cima.'),
    ],
  },
  {
    de: 36,
    ate: 42,
    marcos: [
      m('vesteCamiseta', 'Veste uma camiseta', 'Veste camiseta ou casaco sem botão nem zíper, sem ajuda.'),
      m('movePolegar', 'Move o polegar com a mão fechada', 'Depois de você mostrar, faz o sinal de "joinha" com uma ou as duas mãos.'),
      m('compreende2Adjetivos', 'Compreende 2 adjetivos', 'Responde com sentido a "O que você faz quando está com fome? E com frio? E cansado?" ("eu como", "visto casaco", "vou deitar").'),
      m('equilibra1s', 'Equilibra-se em cada pé por 1 segundo', 'Depois de você mostrar, fica num pé só, sem se apoiar, por pelo menos 1 segundo (três tentativas). Depois, o outro pé.'),
    ],
  },
  {
    de: 42,
    ate: 48,
    marcos: [
      m('emparelhaCores', 'Emparelha cores', 'Junta objetos da mesma cor (por exemplo, cubos).'),
      m('copiaCirculo', 'Copia círculos', 'Vendo a figura de um círculo, desenha uma forma parecida, fechada ou quase.'),
      m('falaClara', 'Fala clara e compreensível', 'A fala dá para entender: pronuncia bem e conta ideias em sequência.'),
      m('pulaUmPe', 'Pula em um pé só', 'Depois de você mostrar, pula num pé só, duas vezes ou mais, sem se apoiar.'),
    ],
  },
  {
    de: 48,
    ate: 54,
    marcos: [
      m('vesteSemAjuda', 'Veste-se sem ajuda', 'Consegue se vestir sozinha, sem nenhuma ajuda.'),
      m('copiaCruz', 'Copia cruz', 'Vendo a figura de uma cruz, desenha duas linhas que se cruzam perto do meio.'),
      m('compreende4Preposicoes', 'Compreende 4 preposições', 'Com um bloco na mão, cumpre: "em cima da mesa", "embaixo da mesa", "na minha frente", "atrás de mim".'),
      m('equilibra3s', 'Equilibra-se em cada pé por 3 segundos', 'Fica num pé só, sem se apoiar, por 3 segundos ou mais. Depois, o outro pé.'),
    ],
  },
  {
    de: 54,
    ate: 60,
    marcos: [
      m('escovaDentes', 'Escova os dentes sem ajuda', 'Escova os dentes sozinha, inclusive põe a pasta, escova os do fundo e usa o fio dental (se já aprendeu).'),
      m('linhaComprida', 'Aponta a linha mais comprida', 'Vendo duas linhas lado a lado, aponta a mais comprida, mesmo virando o papel (acerta as três vezes, ou cinco de seis).'),
      m('define5', 'Define 5 palavras', 'Explica o que é uma coisa ("o que é uma bola?", "o que é um rio?") pelo uso, forma, material ou tipo. Acerta cinco de sete palavras.'),
      m('equilibra5s', 'Equilibra-se em cada pé por 5 segundos', 'Fica num pé só, sem se apoiar, por 5 segundos ou mais. Depois, o outro pé.'),
    ],
  },
  {
    de: 60,
    ate: 66,
    marcos: [
      m('fazDeConta', 'Brinca de fazer de conta com outras crianças', 'Participa de brincadeiras de faz de conta (casinha, escola), em casa ou na escola.'),
      m('desenhaPessoa', 'Desenha pessoa com 6 partes', 'Desenha uma pessoa com pelo menos seis partes do corpo (olhos, braços, pernas... cada par conta como uma).'),
      m('analogia', 'Faz analogia', 'Completa duas de três: "Se o cavalo é grande, o rato é…", "Se o fogo é quente, o gelo é…", "Se o sol brilha de dia, a lua brilha de…".'),
      m('pontaCalcanhar', 'Marcha ponta-calcanhar', 'Anda em linha reta encostando a ponta de um pé no calcanhar do outro ("corda bamba"), quatro passos ou mais, sem se apoiar.'),
    ],
  },
  {
    de: 66,
    ate: 72,
    marcos: [
      m('segueRegras', 'Aceita e segue regras nos jogos de mesa', 'Aceita e segue as regras de jogos de mesa.'),
      m('copiaQuadrado', 'Copia um quadrado', 'Vendo a figura de um quadrado, desenha um parecido (até três tentativas).'),
      m('define7', 'Define 7 palavras', 'Como "Define 5 palavras", agora com sete.'),
      m('equilibra7s', 'Equilibra-se em cada pé por 7 segundos', 'Fica num pé só, sem se apoiar, por 7 segundos ou mais. Depois, o outro pé.'),
    ],
  },
];

export const IDADE_FINAL_MARCOS = 72; // meses: a caderneta vai até os 6 anos
