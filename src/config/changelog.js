// Lista curta e manual do que mudou nas últimas atualizações — exibida na
// tela Sobre (SobreScreen.js) para o usuário/testador conseguir confirmar
// se uma atualização específica já chegou. Mais recente primeiro. Atualizar
// à mão ao publicar algo que valha a pena o usuário saber (não precisa
// listar toda mudança interna/técnica).
//
// 🔹 `versao` (MAIOR.MENOR.CORREÇÃO) é o número que o usuário vê no Sobre —
// a cada publicação, uma entrada nova com o número seguinte. Regra do usuário
// (desde 2026-11-25, depois da 1.18.0):
//   - ÚLTIMO (1.18.0 → 1.18.1): melhorias, ajustes e consertos dentro de um
//     módulo que já existe (ex.: ficha, calendário, bolinhas) — depois de
//     1.18.9 vem 1.18.10;
//   - MEIO (1.18.x → 1.19.0): módulo novo, ou uma mudança grande num módulo
//     (ex.: Saúde chegando, Vacinas);
//   - PRIMEIRO (1.x → 2.0.0): mudança grande no app inteiro.
// Antes dessa data, o número do meio subia a cada funcionalidade nova.
// A versão interna do app (`version` no app.json) NÃO acompanha: mudá-la
// muda a "etiqueta" de compatibilidade e o APK instalado para de receber
// atualizações. Ela só é igualada a este número quando sai um build novo
// (APK/loja). Ver PROJECT_STATUS.md seção 0.
export const CHANGELOG = [
  {
    versao: '1.25.4',
    data: '2026-12-31',
    texto: 'Mercado: agora dá para escanear o código de barras de um item que você já colocou na lista. Toque no item e no ícone ao lado do nome: o app mostra o produto lido para você vincular (e escolher se quer usar o nome dele), avisa se parece outro produto ou se o código já está em outro item, e pede o nome completo quando ninguém cadastrou aquele código ainda. Com código vinculado, o ícone fica verde. E cada produto escaneado passa a ajudar a base de produtos de todo mundo, com o nome mais completo que o app conhece.',
  },
  {
    versao: '1.25.3',
    data: '2026-12-30',
    texto: 'Finanças: dá para ver de quem é cada lançamento sem abrir. Nas Entradas, o rostinho do membro aparece no lugar do ícone, e o botão "Por data / Por pessoa" mostra as entradas separadas por pessoa, com o total de cada uma (o app lembra a sua escolha). No Cartão, o rostinho aparece em quem é membro (quem pegou o cartão emprestado continua como antes) e há uma aba nova, "Por pessoa". No Resumo, o quadro Cartões agora vem separado por pessoa, com o total de cada um e o que ainda está aguardando — fica fácil saber de quem cobrar.',
  },
  {
    versao: '1.25.2',
    data: '2026-12-23',
    texto: 'Visual: no Mercado, nas Malas e na Saúde, os títulos das seções ("Minhas listas", "Últimas compras", "Minhas malas", "Família", "Próximos dias") ficaram centralizados e mais perto do topo.',
  },
  {
    versao: '1.25.1',
    data: '2026-12-23',
    texto: 'Visual: no Mercado, nas Malas e na Saúde, o espaço grande entre o topo e "Minhas listas", "Minhas malas" e "Família" ficou do mesmo tamanho das outras telas. Por dentro: a família agora é carregada uma vez só, quando o app abre — as telas da Saúde e da Gestação já abrem com o nome da pessoa e ficam mais rápidas.',
  },
  {
    versao: '1.25.0',
    data: '2026-12-23',
    texto: 'Visual: o topo de todas as telas agora é um só, no padrão dos grandes apps. Na tela principal de cada módulo: ‹⌂ para voltar ao início, o nome do módulo, os botões do módulo e os Avisos (🔔) e o Menu (⚙️) — igual a Finanças, e a bolinha com o número de avisos não aparece mais cortada. Nas telas de dentro: ‹ para voltar, o título e só os botões daquela tela (como editar e excluir), todos no mesmo botão quadrado. Uma lista do Mercado, um cômodo ou uma mala já abrem com o nome certo no topo, sem mostrar "Lista", "Cômodo" ou "Mala" antes de carregar.',
  },
  {
    versao: '1.24.4',
    data: '2026-12-23',
    texto: 'Visual: o topo das telas agora segue o mesmo padrão de Finanças em todos os módulos. Na tela principal do Mercado, da Limpeza, das Malas, da Saúde, da Gestação e dos Hábitos ficam o botão ‹⌂ para voltar ao início, o nome do módulo e, à direita, os botões do módulo com os Avisos (🔔, com o número de pendências) e o Menu (⚙️). Nas telas de dentro, o voltar ganhou o mesmo botão quadrado do app, com o título ao lado.',
  },
  {
    versao: '1.24.3',
    data: '2026-12-23',
    texto: 'Hábitos: dá para dizer quando você começou — no cadastro ou editando um hábito que já existe, escolha a data em "Quando começou?", mesmo que tenha sido há meses. Aí o app pergunta: "Cumpri todos os dias" marca de uma vez os dias desde o começo (os já marcados, as pausas e as folgas ficam como estão) e a chama já mostra o tempo certo; "Vou marcar um por um" deixa os dias abertos — as setinhas da semana voltam até o começo do hábito. Editando, a data só pode ir para antes.',
  },
  {
    versao: '1.24.2',
    data: '2026-12-23',
    texto: 'Hábitos: novo tipo "Jejum / Propósito", para ficar um tempo sem algo, e um modelo pronto. Pode ser o dia inteiro (sem açúcar, por exemplo) — no fim do dia o celular pergunta se você conseguiu, com os botões "Consegui" e "Quebrei o jejum" — ou algumas horas: toque em "Comecei" e o app conta, mesmo com ele fechado. Com tempo marcado (2 h, 16 h, 24 h, 48 h…), o card mostra quanto falta, o celular avisa quando completa e o dia conta sozinho; sem tempo marcado, toque em "Terminei" e o app guarda quanto durou (o detalhe mostra o maior jejum). Conseguiu ir além? O relógio segue depois da meta até você tocar em "Terminei", e dá para estender antes (+2, +4 ou +8 h). Tocando no jejum em andamento abre o cronômetro em tela grande, com o círculo que vai se enchendo; lá também dá para dizer que terminou ou começou em outro horário, se esqueceu de tocar na hora. Um jejum que passa da meia-noite conta no dia em que começou. No cadastro, o horário do dia (manhã, tarde, noite) agora fica atrás da chave "Tem um horário do dia?", e as variações ganharam exemplos.',
  },
  {
    versao: '1.24.1',
    data: '2026-12-23',
    texto: 'Hábitos: agora um hábito pode ter um fim — por alguns dias (um desafio de 21 dias) ou até acontecer algo (um jejum até receber uma resposta). O card mostra "Dia 5 de 21" ou o seu propósito. Quando os dias acabam, o app pergunta se você concluiu ou se quer estender; no propósito, é só abrir o hábito e tocar em "Concluir". Os concluídos ficam numa lista própria, com o resumo ("21 dias sem escorregar") e o botão "Fazer de novo". E no cadastro: o botão "Somar" virou "Adicionar", e as variações (Treino A, B…) só aparecem se você ligar a chave.',
  },
  {
    versao: '1.24.0',
    data: '2026-12-22',
    texto: 'Novo módulo: Hábitos. Beber água, ler, academia, meditar, parar com o refrigerante… escolha um modelo pronto ou crie do zero e diga como mede: sim/não, quantidade (8 copos), tempo (20 min), intensidade (leve, média, forte — com os tipos de treino que você quiser) ou "parar". A frequência pode ser todo dia, alguns dias da semana ou X vezes por semana. A tela abre na semana, com um quadradinho por dia e a Chama (os dias seguidos); o botão do topo mostra a roda do mês, que dá para compartilhar como imagem. Marcos de 7, 30, 100 e 365 dias são comemorados. Dá para pausar (férias, doença, viagem — até 14 dias por vez e 30 por ano, nunca para trás), arquivar e retomar de onde parou ou do zero, organizar a ordem e agrupar por manhã, tarde e noite. Lembrete no horário de cada hábito, com botão no aviso ("Feito", "+1", "Fiz a meta"), e um resumo no fim do dia com o que falta (Menu → Notificações). E um ajuste na lista de compras e nas malas: o vermelho do "excluir" não aparece mais por trás do item marcado.',
  },
  {
    versao: '1.23.8',
    data: '2026-12-22',
    texto: 'Remédios: conserto no cadastro — de 12 em 12 h começando às 22:30, o campo mostrava 10:30 e o "Já estou tomando" contava a 1ª dose de manhã. Agora o campo se chama "Começando às" e guarda o horário escolhido, e a 1ª dose já vem com ele. Para um remédio que começou com o horário errado, toque nele e use "Corrigir 1ª dose": escolha o dia e a hora certos e o app refaz a contagem das doses.',
  },
  {
    versao: '1.23.7',
    data: '2026-12-22',
    texto: 'Contas: o número do sino agora conta as contas não pagas que já venceram ou vencem hoje. Quando o aviso do celular é de uma conta só, ele ganha o botão "Paguei", que já marca a conta como paga; com várias contas, tocar no aviso abre os Avisos para marcar uma por uma. Em "Vencidos" aparecem também os valores a receber dos meses anteriores que ainda não foram recebidos. E nas Vacinas de outra pessoa da família, os botões dizem "Tomou" e "Não tomou".',
  },
  {
    versao: '1.23.6',
    data: '2026-12-22',
    texto: 'Remédios: o aviso da última dose diz que é a última ("Última dose do tratamento"), e na lista ela aparece como "(última)". Quando o tratamento acaba, o cartão no Histórico mostra como foi: "Tomou 9 de 10 doses · 1 pulada". Mudar os horários no meio do tratamento agora vale só dali em diante — as doses que já passaram continuam nos horários antigos. Nos Avisos (o sino), a nova seção Remédios mostra quem tem dose dos últimos 7 dias sem marcar. E os remédios começados fora do horário antes da 1.23.3 também deixaram de ter uma dose a mais no fim.',
  },
  {
    versao: '1.23.5',
    data: '2026-12-22',
    texto: 'Remédios: cada dose de um tratamento por tempo mostra qual é ("Dose 3 de 10"). E ao cadastrar um remédio que você já está tomando, as doses que já passaram entram como tomadas, no horário previsto — se pulou alguma, é só tocar nela e desmarcar.',
  },
  {
    versao: '1.23.4',
    data: '2026-12-22',
    texto: 'Remédios: o fim do tratamento agora é contado em doses, a partir da 1ª — 5 dias de 12 em 12 h são 10 doses, e o cartão mostra quantas são e quando é a última ("10 doses · até qui, 24/12 às 09:00"). Assim que a última dose passa, o remédio vai para o Histórico. No cadastro, ao lado dos dias aparece o total de doses, e em "Já estou tomando" dá para dizer a hora da 1ª dose. E o cartão da pessoa, na tela da Saúde, ganha a bolinha laranja quando ela tem dose dos últimos 7 dias sem marcar.',
  },
  {
    versao: '1.23.3',
    data: '2026-12-22',
    texto: 'Remédios: no lugar de só "Hoje", a aba mostra a semana, de domingo a sábado — cada quadradinho é um dia, verde quando todas as doses foram marcadas, laranja quando ficou alguma sem marcar e com um pontinho quando ainda tem dose por vir. Toque num dia para ver as doses dele: nos que passaram dá para marcar o que ficou esquecido (o "Tomei" marca no horário previsto); nos próximos dá para ver até quando vai o remédio. As setinhas mudam de semana e "Hoje" volta para o dia de hoje. A aba ganha a bolinha laranja quando tem dose dos últimos 7 dias sem marcar. O cartão do remédio mostra a última dose ("Até sáb, 26/12 às 06:00"). E um conserto: quem tomava a 1ª dose fora dos horários e mantinha os horários ficava com uma dose a mais no fim do tratamento.',
  },
  {
    versao: '1.23.2',
    data: '2026-12-21',
    texto: 'Contas atrasadas: se uma conta passa do dia sem ser marcada como paga, o celular avisa no dia seguinte e depois toda semana, até pagar — um aviso só, juntando as contas, sem o valor. Vale para contas vencidas há até 60 dias. Nos Avisos, "Vencidos" agora mostra também as contas dos meses anteriores. A frequência muda no Menu → Notificações, em Contas a pagar (todo dia, a cada 3 dias, toda semana ou não lembrar).',
  },
  {
    versao: '1.23.1',
    data: '2026-12-19',
    texto: 'Remédios: para outra pessoa da família (um filho, por exemplo) os botões dizem "Tomou", "Pulou" e "Começou" — inclusive no aviso do celular; para você continuam "Tomei". Uma vez por dia agora pede só o "Horário". E os títulos Hoje, Em uso e Histórico ficaram visíveis no tema escuro.',
  },
  {
    versao: '1.23.0',
    data: '2026-12-19',
    texto: 'Remédios com horário: na Saúde, cada pessoa ganhou a aba Remédios. Cadastre a dose e de quantas em quantas horas — o app sugere os horários (de 12 em 12 h: 9h e 21h) — e por quantos dias, ou uso contínuo. Ao tomar a 1ª dose, toque em "Comecei": é dela que conta o fim do tratamento. Na hora de cada dose o celular avisa, com os botões "Tomei" e "Lembrar em 15 min"; se a dose não for marcada, avisa de novo 15 minutos depois. Esqueceu de marcar? Marque depois, com a hora em que tomou. O nome do remédio no aviso é opcional. Os receitados no "Como foi?" da consulta entram sozinhos na aba, e os da Ficha foram levados para lá; a Ficha mostra os remédios em uso.',
  },
  {
    versao: '1.22.5',
    data: '2026-12-19',
    texto: 'Lembretes de vacinas, da família toda: o celular avisa 1 mês e 1 semana antes de uma dose chegar (vacinas das crianças, 2ª dose da gripe, vacinas da gestação, reforço da dT), lembra as atrasadas a cada 15 dias e avisa quando começa a campanha da gripe. Nos Avisos, a nova seção Vacinas mostra o que está pendente; as recomendadas só na rede particular aparecem ali uma vez só ("Ok, entendi"). Horário, antecedência e frequência mudam no Menu → Notificações, em Vacinas.',
  },
  {
    versao: '1.22.4',
    data: '2026-12-15',
    texto: 'Lembretes de contas: no dia do vencimento, às 9h, o celular avisa das contas ainda não pagas — gastos, faturas do cartão e parcelas de empréstimo —, num aviso só por dia e sem mostrar valores. Tocar abre os Avisos. O horário dá para mudar (ou acrescentar "1 dia antes") no Menu → Notificações, em Contas a pagar.',
  },
  {
    versao: '1.22.3',
    data: '2026-12-15',
    texto: 'Lembretes de uma consulta só: no formulário da consulta ou exame aparece a linha Lembretes, com o padrão da conta. Tocando em Mudar, você escolhe avisos só para aquela consulta (por exemplo, 3 dias antes de uma cirurgia). "Usar o padrão da conta" volta ao normal.',
  },
  {
    versao: '1.22.2',
    data: '2026-12-15',
    texto: 'Lembretes do seu jeito: no Menu → Notificações dá para mudar, apagar ou acrescentar avisos (até 5), para consulta com hora e sem hora — por exemplo, 3 dias antes às 10h ou 30 minutos antes. Vale para a conta toda; "Voltar ao padrão" desfaz. E nos Avisos a seção agora se chama só "Saúde".',
  },
  {
    versao: '1.22.1',
    data: '2026-12-15',
    texto: 'Lembretes também dentro do app: as consultas e exames de hoje e de amanhã aparecem nos Avisos (o sino), numa seção Saúde. As de hoje contam no número do sino. Tocar abre a consulta.',
  },
  {
    versao: '1.22.0',
    data: '2026-12-14',
    texto: 'Lembretes no celular: o app avisa das consultas e exames da família na véspera às 19h e 2 horas antes (sem hora marcada, na véspera e no dia às 8h). Tocar no aviso abre a consulta. A permissão é pedida na primeira vez que você marca uma consulta, e dá para desligar no Menu → Notificações.',
  },
  {
    versao: '1.21.6',
    data: '2026-12-11',
    texto: 'Saúde: na Ficha, o estado aparece só com o nome; quem mora em outro estado ganha "diferente da família". E no Menu → Conta, embaixo do estado da família, aparece quem mora em outro estado.',
  },
  {
    versao: '1.21.5',
    data: '2026-12-10',
    texto: 'Cartões: a correção das datas das compras agora fica registrada. No histórico de cada compra corrigida aparece "Datas corrigidas", com o mês de antes e o de agora, e em Avisos (o sino) cada compra corrigida ou para conferir tem "Ver a compra" e "Entendi" / "Deixar como está". E ao escolher "Outro cartão" numa compra, o app sugere cadastrá-lo com os dias de fechamento e vencimento, para as parcelas caírem no mês certo.',
  },
  {
    versao: '1.21.4',
    data: '2026-12-10',
    texto: 'Cartões: conserto no cálculo das parcelas. Em cartão que vence no mês seguinte ao fechamento (por exemplo, fecha dia 26 e vence dia 3), a 1ª parcela saía um mês adiantada — às vezes antes da própria compra. Agora segue a regra dos bancos: compra até a véspera do fechamento entra na fatura do mês; no dia do fechamento ou depois, na seguinte; e a fatura vence no primeiro vencimento depois do fechamento. As compras que já estavam com as datas erradas são corrigidas sozinhas, uma vez, ao abrir o app — os meses que você já pagou continuam pagos — e um aviso mostra o que mudou (compras com parcela adiantada ficam de fora, para conferir à mão).',
  },
  {
    versao: '1.21.3',
    data: '2026-12-09',
    texto: 'Saúde: o estado onde vocês moram (que escolhe as datas das campanhas de vacinação) ficou fácil de achar: aparece na tela da Saúde, embaixo da Família, no Menu → Conta e na Ficha de cada pessoa, sempre com "Mudar". Quem ainda não tinha respondido recebe a pergunta uma vez só, junto com "Todos da família moram nesse estado?": quem mora em outro estado ganha o seu, e as vacinas e o calendário passam a usar as campanhas da região de cada um. Ao mudar o estado da família, o app pergunta se quem mora em outro estado continua lá ou vai junto. Enquanto ninguém responde, uma bolinha lembra na tela da Saúde e na Ficha.',
  },
  {
    versao: '1.21.2',
    data: '2026-12-08',
    texto: 'Gestação: quem chega à configuração da Saúde pela Gestação vê um aviso de que ali vai o dia em que cada pessoa nasceu, inclusive a gestante, e que a data prevista do parto vem logo depois.',
  },
  {
    versao: '1.21.1',
    data: '2026-12-08',
    texto: 'Gestação: se alguém da família não aparece em "Quem está grávida?", o app mostra o motivo (por exemplo, a data de nascimento) e um botão Corrigir, que abre o cadastro ali mesmo. E a data de nascimento não aceita mais um dia depois de hoje: a data prevista do parto vai na Gestação.',
  },
  {
    versao: '1.21.0',
    data: '2026-12-07',
    texto: 'Saúde e Gestação liberadas para todos: consultas e exames, vacinas (calendário do SUS e da SBIm), ficha, medidas e gráficos de crescimento, desenvolvimento da criança e o acompanhamento da gestação semana a semana. Abra pelo card Saúde na tela inicial.',
  },
  {
    versao: '1.20.25',
    data: '2026-12-07',
    texto: 'Vacinas: o app pergunta em que estado vocês moram (opcional) para mostrar as datas da campanha da sua região — no Norte, a campanha da gripe é em outra época. Dá para mudar no fim da aba Vacinas. O calendário da Saúde mostra o período da campanha (linha embaixo dos dias) e as doses de campanha no dia em que foram tomadas; a gripe diz se a dose foi do início ou de campanha. E as vacinas fora do calendário (raiva, febre tifoide...) ganharam cartão próprio na visão Por vacina, com "+ Registrar" para a próxima dose.',
  },
  {
    versao: '1.20.24',
    data: '2026-12-02',
    texto: 'Abertura: o app só começa a ser montado quando as formas terminam de encaixar. Antes, montar o app no meio da animação fazia o celular pular o final, e o app aparecia com as formas ainda brigando.',
  },
  {
    versao: '1.20.23',
    data: '2026-12-02',
    texto: 'Abertura: o ícone montado fica parado quase 1 segundo antes de o app aparecer, para dar para ver as formas encaixadas.',
  },
  {
    versao: '1.20.22',
    data: '2026-12-02',
    texto: 'Abertura: a animação agora vai até o fim, com as formas encaixando no ícone antes de o app aparecer. Antes, no celular, ela às vezes era cortada no meio da briga.',
  },
  {
    versao: '1.20.21',
    data: '2026-12-02',
    texto: 'Abertura nova: ao abrir o app, as 4 formas do ícone começam em pedaços espalhados pela tela. Cores diferentes brigam por espaço, as iguais se juntam uma cor de cada vez, e no fim tudo se encaixa no desenho do ícone. Um toque pula a animação; com "reduzir movimento" ligado no celular, ela não aparece.',
  },
  {
    versao: '1.20.20',
    data: '2026-11-30',
    texto: 'Vacinas: a gripe da criança separa o início (as 2 doses da primeira vez na vida) das campanhas de cada ano, no mesmo cartão. Ao registrar, o app pergunta se é a primeira dose da vida — "já tomou antes" para de pedir a 2ª. Dá para trocar uma dose entre início e campanha. E Pólio, Tríplice viral e COVID-19 ganharam "+ Campanha", para anotar dose extra (campanha da pólio, dose zero do sarampo...): fica no cartão, sem contar no esquema.',
  },
  {
    versao: '1.20.19',
    data: '2026-11-30',
    texto: 'Consultas e exames: o que ainda não tem dia marcado (só o mês, ou nem isso) sai de "Agendados" e vai para "Precisa agendar", com o ícone de calendário com "?". O histórico ficou apagado, com um ✓ (ou ✗ se não foi/cancelada), para não parecer algo a fazer.',
  },
  {
    versao: '1.20.18',
    data: '2026-11-30',
    texto: 'Vacinas: nova visão "Por vacina", como na caderneta — um cartão por vacina e um quadradinho por dose (data de cada uma, ou o que falta, em cor). A gripe mostra todas as doses de todos os anos. As recomendadas na rede particular ficam em roxo, no cartão da própria vacina, e não contam como atrasadas. A lista de antes continua em "Por situação"; o app lembra a última que você usou.',
  },
  {
    versao: '1.20.17',
    data: '2026-11-30',
    texto: 'Vacinas: a gripe (e as outras que se repetem) mostra na lista quantas doses já estão registradas e a última — antes parecia que a dose tinha sumido. Ao abrir, aparecem todas as doses, de todos os anos; e, quando o app pede a 2ª dose da criança, explica por quê (só 1 registrada) e que dá para registrar as dos anos anteriores.',
  },
  {
    versao: '1.20.16',
    data: '2026-11-30',
    texto: 'Vacinas: a busca entende os nomes da caderneta — antigos e siglas (gotinha/VOP, Tetravalente, VORH, SCR/TV, FA, Synflorix, Pfizer Baby, XBB...). Se o nome mudou, o app explica qual é a vacina de hoje e mostra onde registrar. A Pólio agora se chama "Poliomielite (VIP/VOP)", e a janela de cada dose mostra como ela pode estar escrita na caderneta.',
  },
  {
    versao: '1.20.15',
    data: '2026-11-30',
    texto: 'Saúde: Desenvolvimento da criança — os marcos da Caderneta da Criança (do nascimento aos 6 anos), fase por fase, com como observar cada um. Marque "Já faz" (com a data, pode ser antiga) ou "Ainda não". O card da criança mostra quantos marcos observar na fase de agora; se uma fase passou com algum "Ainda não", o app lembra de conversar com o pediatra. Prematuro: usa a idade corrigida. Abre pela Ficha → Desenvolvimento.',
  },
  {
    versao: '1.20.14',
    data: '2026-11-30',
    texto: 'Saúde: "Próximos" foi para baixo da família (com muita gente, os cards não descem mais) e mostra só os próximos 45 dias, 5 de cada vez — "Ver todos" mostra o resto. O que vem depois continua na tela de cada um.',
  },
  {
    versao: '1.20.13',
    data: '2026-11-30',
    texto: 'Saúde: consulta ou exame que ainda não tem dia marcado — marque "Ainda sem dia marcado" e escolha só o mês previsto (ex.: fevereiro). Fica nos próximos como "a agendar"; quando marcar, é só desmarcar e escolher a data.',
  },
  {
    versao: '1.20.12',
    data: '2026-11-30',
    texto: 'Exames: Raio-X, Tomografia e Ressonância agora têm a parte do corpo, como o ultrassom (ex.: Raio-X de tórax, Tomografia de crânio, Ressonância de joelho). É só buscar — "rx joelho", "tc cranio", "ressonância lombar". O "Raio-X" sem região continua lá.',
  },
  {
    versao: '1.20.11',
    data: '2026-11-30',
    texto: 'Ficha, Nascimento: o campo de semanas mostra "39+3" (cabia só "39 semanas..."); o resumo da ficha continua com "39 semanas e 3 dias".',
  },
  {
    versao: '1.20.10',
    data: '2026-11-30',
    texto: 'Saúde: peso de bebê com 3 casas (3,420 kg), com uma roleta para cada casa — no Nascimento da Ficha, no "O bebê nasceu!" e nas medidas até 2 anos. Hora do nascimento de minuto em minuto. Semanas de gestação com os dias (39 semanas e 3 dias). Apgar escrito como na folha da maternidade (1\' e 5\'), com uma explicação curta.',
  },
  {
    versao: '1.20.9',
    data: '2026-11-29',
    texto: 'Ficha, Nascimento: semanas de gestação e Apgar viraram roleta, numa linha só e com a mesma altura; a hora ficou numa linha própria.',
  },
  {
    versao: '1.20.8',
    data: '2026-11-29',
    texto: 'Saúde, Ficha: novo bloco "Nascimento" para crianças — peso, comprimento e cabeça ao nascer (entram nas curvas de crescimento), hora, tipo de parto, semanas de gestação, Apgar e maternidade. Tudo opcional. Para quem veio pela Gestação, as medidas do "O bebê nasceu!" já aparecem preenchidas.',
  },
  {
    versao: '1.20.7',
    data: '2026-11-29',
    texto: 'Vacinas, gripe: a criança de até 8 anos que tomou a primeira dose da vida já não aparece como "Tomada" — o app lembra da 2ª dose, 30 dias depois ("2ª dose a partir de 21/10"). Com as duas, volta a ser 1 por ano. O aviso das 2 doses agora aparece só para crianças.',
  },
  {
    versao: '1.20.6',
    data: '2026-11-29',
    texto: 'Vacinas: ao registrar uma dose, embaixo de "Qual vacina?" aparece uma dica de qual é a mais comum no lugar marcado — no posto (ex.: gripe Trivalente, Penta) ou na clínica (ex.: Hexa, ACWY, VPC20), com como reconhecer pela etiqueta. Todas as opções continuam lá. Na gripe, o lembrete de que a criança que toma pela primeira vez precisa de 2 doses.',
  },
  {
    versao: '1.20.5',
    data: '2026-11-29',
    texto: 'Vacinas: a Meningocócica C pode ser registrada como ACWY (muitos postos aplicam a ACWY no lugar dela — em "Qual vacina?", escolha ACWY). No rotavírus, quem marcar a Pentavalente (rede particular) passa a ver a 3ª dose, aos 6 meses; com a Monovalente do SUS, continuam 2 doses.',
  },
  {
    versao: '1.20.4',
    data: '2026-11-28',
    texto: 'Saúde: menos listas enormes na tela. Na consulta, a especialidade é um campo de busca com as mais comuns em botões (Pediatra, Dentista...); ao digitar, aparecem só as que combinam. Nos exames, o mesmo, e dá para marcar vários. Nas vacinas, uma busca no topo (procura em todas, com a situação de cada uma) e uma fileira de filtros — Atrasadas, Próximas, Tomadas... —, um grupo por vez, já abrindo no mais urgente.',
  },
  {
    versao: '1.20.3',
    data: '2026-11-28',
    texto: 'Saúde, Medidas e gráficos: a escolha entre a curva de menina ou de menino agora fica salva e não é perguntada de novo. Ela vai para o cadastro do membro; quem marcou "Prefiro não informar" continua assim, e a escolha vale só para os gráficos ("Curva de menina · Trocar").',
  },
  {
    versao: '1.20.2',
    data: '2026-11-27',
    texto: 'Contatos de emergência em cards, na Ficha de Saúde e na Gestação: dá para ter vários, e o card pontilhado "Adicionar" abre uma janelinha com "Escolher da agenda", o nome que aparece no app, quem é e o telefone. Quando o contato da agenda tem o mesmo número salvo de vários jeitos (com 0, operadora, +55, sem o 9), o app junta e mostra cada número uma vez só, arrumado. O contato que já estava na Ficha vira o primeiro card.',
  },
  {
    versao: '1.20.1',
    data: '2026-11-27',
    texto: 'Saúde: na Ficha, o contato de emergência pode ser escolhido da agenda do celular ("Escolher da agenda"), sem precisar digitar. Se o contato tiver mais de um número, é só tocar no que vale. Continua dando para digitar.',
  },
  {
    versao: '1.20.0',
    data: '2026-11-27',
    texto: 'Novo módulo Gestação, no Início: semana e dias, o tamanho do bebê comparado a um alimento (dá para ver todas as semanas), textos de cada semana sobre o bebê, o seu corpo e uma dica, e os próximos compromissos. Pré-natal com as consultas feitas e os exames de cada trimestre (a rotina do Ministério da Saúde e o que o médico pode pedir), já ligado à Saúde e ao calendário. Ultrassons com o peso do bebê no gráfico e o percentil (curva de Hadlock ou da OMS, à sua escolha), comparando com a gestação anterior e sugerindo a data do ultrassom quando a diferença é grande. Ganho de peso com a faixa do seu IMC e pressão com a referência da gestação. Cronômetro de contrações, contador de movimentos, sinais de alerta com o SAMU e contatos de emergência escolhidos da agenda. Mala da maternidade e enxoval prontos (nos módulos Malas e Mercado), "Dúvidas e dicas" (direitos, alimentação e mais) e, quando o bebê nasce, ele vira membro da família com as medidas do nascimento.',
  },
  {
    versao: '1.19.7',
    data: '2026-11-27',
    texto: 'Saúde: exames agora vêm de uma lista pronta (sangue, urina e fezes, imagem, coração, mulher e gestação, testes do bebê e outros), com busca — dá para achar por apelido, como "HMG" ou "RX" — e "Outro" para o que não estiver lá. Dá para marcar vários de uma vez. No "Como foi", os exames de laboratório pedidos juntos (sangue, urina, fezes) viram um item só "a agendar", porque a coleta é numa ida; os outros continuam um por item.',
  },
  {
    versao: '1.19.6',
    data: '2026-11-27',
    texto: 'Saúde: o gráfico de pressão de adultos agora mostra a referência das Diretrizes Brasileiras de Hipertensão — linhas em 12 por 8 (até onde é normal) e 14 por 9 (a partir de onde é considerado alto) — e uma frase sobre a última medida. Medidas do mesmo dia (manhã e noite) aparecem separadas no gráfico, e o balão do ponto mostra a hora.',
  },
  {
    versao: '1.19.5',
    data: '2026-11-27',
    texto: 'Saúde: o gasto da consulta agora só é lançado em Finanças quando ela acontece. Ao agendar para o futuro, o valor fica guardado e o app não pergunta mais nada; depois do "Fui" (e do "Como foi"), pergunta se vira gasto, já com o valor e a data — dá para trocar o valor e a forma de pagamento. Remarcada ou cancelada não deixa lançamento errado. Consulta cancelada que já estava lançada pergunta se quer excluir de Finanças também.',
  },
  {
    versao: '1.19.4',
    data: '2026-11-27',
    texto: 'Saúde: medidas e gráficos. Na Ficha, toque em "Medidas e gráficos" para ver peso, altura, IMC e cabeça das crianças sobre as curvas da OMS (as mesmas da Caderneta da Criança), com uma frase dizendo se a última medida está na faixa esperada, e o histórico de pressão, glicemia, batimentos, cintura e grau dos óculos de qualquer pessoa. "Adicionar medida" registra fora da consulta, com qualquer data: dá para copiar o histórico da caderneta ou anotar a pressão medida em casa. Novo campo "Sexo" (opcional, com "Prefiro não informar") no cadastro do membro, na Ficha e no primeiro acesso, para mostrar a curva certa. Peso, altura, cabeça, cintura e grau dos óculos agora são escolhidos numa roleta (sem errar a vírgula), que já abre perto da última medida; valor muito fora do comum pergunta "Confere?" antes de salvar. Toque num ponto do gráfico para ver o valor e a data.',
  },
  {
    versao: '1.19.3',
    data: '2026-11-26',
    texto: 'Saúde: ao agendar uma consulta, escolha a especialidade numa lista (pediatra, dentista, oftalmologista e mais de 50 outras — ou "Outra") e, se quiser, o motivo. O "Como foi" pede o que faz sentido para cada uma: peso e altura no pediatra e na nutricionista, pressão no cardiologista e no clínico, grau dos óculos no oftalmologista, peso, pressão, altura uterina e batimentos do bebê no pré-natal. Nas outras, dá para registrar peso e altura se precisar. "O que fazer" virou "Recomendações", e o retorno agora se escolhe por mês e ano (com atalhos de 1 mês a 2 anos), inclusive para mais de 1 ano. Consultas antigas são reconhecidas pelo nome.',
  },
  {
    versao: '1.19.2',
    data: '2026-11-26',
    texto: 'Saúde: ao tocar numa consulta ou exame que já aconteceu, o app pergunta como ficou — fui, remarcada, cancelada ou não consegui ir. Se você foi, registre como foi: o que o médico disse (ou o resultado do exame), peso e altura, o que fazer, remédios receitados, exames pedidos e o retorno. Retorno sem dia certo ("voltar em abril") e exames pedidos ficam nos próximos como "a agendar" até você marcar o dia. Remédio de uso contínuo vai sozinho para a Ficha, que também mostra a última medida. Ao registrar, aparece o que foi dito na última vez com o mesmo médico.',
  },
  {
    versao: '1.19.1',
    data: '2026-11-26',
    texto: 'Saúde: a Ficha ficou completa — tipo sanguíneo, alergias, condições de saúde, remédios de uso contínuo, contato de emergência (toque no telefone para ligar), médico de referência e outras informações. "Mostrar ficha" abre tudo em letra grande, para mostrar a um médico ou no pronto-socorro.',
  },
  {
    versao: '1.19.0',
    data: '2026-11-25',
    texto: 'Saúde: chegaram as Vacinas. Cada pessoa tem o calendário do SUS para a idade, com o que está atrasado, o que é para agora e o que já foi tomado; as recomendadas da rede particular (SBIm) aparecem à parte. Marque cada dose com a data (ou "não lembro"), onde tomou e qual vacina, ou várias de uma vez olhando a carteirinha. Gripe, COVID e dT registram cada aplicação. Na Ficha, registre a gestação: aparecem as vacinas da gestante e as consultas podem ser marcadas como pré-natal. As vacinas também aparecem no calendário da saúde.',
  },
  {
    versao: '1.18.0',
    data: '2026-11-25',
    texto: 'Saúde: novo calendário (📅 no topo do módulo) com as consultas e exames do mês de toda a família. Dá para ver uma pessoa só, tocar num dia para ver o que tem e "Adicionar neste dia" já com a data escolhida.',
  },
  {
    versao: '1.17.1',
    data: '2026-11-25',
    texto: 'Saúde: a bolinha da Ficha agora também aparece para quem ainda não respondeu se tem plano de saúde (por exemplo, um membro cadastrado depois), na aba e no card. O card Saúde da tela inicial também ganha a bolinha quando há algo novo para preencher; ela some ao entrar no módulo e só volta se aparecer outra pendência. Textos ajustados para "módulo Saúde".',
  },
  {
    versao: '1.17.0',
    data: '2026-11-25',
    texto: 'Saúde: ao entrar pela primeira vez, o app pede sua autorização para guardar dados de saúde (LGPD), a data de nascimento de cada um e quem tem plano de saúde. A aba Ficha mostra a idade e o plano, com uma bolinha quando falta preencher. Nas consultas, escolha Plano, Particular ou SUS (o valor só aparece no particular). A hora é escolhida numa roleta. Ao registrar em Finanças, o "Pago" vem desmarcado; mudou a consulta, Finanças muda junto, e ao excluir o app pergunta se exclui o lançamento também. Membros: você sempre em primeiro e o resto do mais velho para o mais novo; agora dá para arquivar um membro (sai das listas sem apagar nada) ou, ao excluir, escolher o que fica e o que sai de Finanças.',
  },
  {
    versao: '1.16.0',
    data: '2026-11-25',
    texto: 'Novo módulo Saúde, em teste: um card para cada pessoa da família, com as consultas e exames marcados e o histórico. Ao anotar o valor de uma consulta ou exame, o app pergunta se ele entra como gasto em Finanças. Vacinas e Ficha chegam nas próximas versões.',
  },
  {
    versao: '1.15.0',
    data: '2026-11-15',
    texto: 'Mercado, Limpeza e Malas agora estão liberados para todos. Limpeza: ao marcar uma tarefa ou um cômodo inteiro, aparece "Desfazer" embaixo da tela por alguns segundos; segure o círculo para desmarcar a última vez. Mercado: um campo só para adicionar e procurar — enquanto você digita, a lista mostra o que já tem com aquele nome.',
  },
  {
    versao: '1.14.0',
    data: '2026-11-15',
    texto: 'Organize a tela inicial: toque e segure um módulo e arraste para mudar a ordem; o primeiro fica em destaque. Toque em Pronto para terminar. A lâmpada ao lado do título mostra a dica. Mercado: o app guarda os códigos de barras que você leu, mesmo que o item seja apagado, e produtos que você cadastrou passam a ser reconhecidos por outras pessoas. Se um produto vier com o nome errado, toque em "Produto errado? Nos avise!".',
  },
  {
    versao: '1.13.2',
    data: '2026-10-29',
    texto: 'Mercado: novas unidades lata e pedaço. Ao adicionar um item, a janela abre para você já pôr quantidade e preço. Lupa no topo da lista para procurar um item. A lista rola mais fácil, sem os itens puxarem para o lado.',
  },
  {
    versao: '1.13.1',
    data: '2026-10-28',
    texto: 'Limpeza: abas Hoje, Cômodos e Casa toda (tarefas que não são de um cômodo, como limpar ralos e trocar lâmpadas). Segure o círculo para registrar algo feito em outro dia. Tarefas podem repetir (a cada X dias ou em dias da semana) ou ser agendadas para um dia; a aba Hoje mostra o que está atrasado e o que vem por aí. Novo calendário da limpeza no topo da tela, com o mês inteiro e um botão para adicionar tarefas no dia escolhido.',
  },
  {
    versao: '1.13.0',
    data: '2026-10-27',
    texto: 'Dois módulos novos, em teste: Limpeza e organização (crie os cômodos da casa, marque o que foi feito e veja há quanto tempo foi a última vez) e Malas (liste o que levar em cada viagem e marque o que já está na mala).',
  },
  {
    versao: '1.12.2',
    data: '2026-10-27',
    texto: 'Mercado: na ordem dos corredores, segure o ☰ de uma seção e arraste até o lugar dela, em vez de ir de uma em uma com as setas.',
  },
  {
    versao: '1.12.1',
    data: '2026-10-26',
    texto: 'Mercado: dá para informar o total pago de um item (3 pães por R$ 10,00) e o app calcula quanto saiu cada um. Depois de finalizar, a lista continua com os itens comprados; "Comprar de novo" prepara a lista para a próxima compra. Toque numa compra anterior para ver o que foi comprado e os valores. Novidades: leia o código de barras do produto com a câmera, defina um orçamento para a lista, arraste um item para a esquerda para excluir e coloque as seções na ordem dos corredores do seu mercado. Testadores veem o selo "Teste" no que ainda está em teste.',
  },
  {
    versao: '1.12.0',
    data: '2026-10-26',
    texto: 'Novo módulo Mercado: monte suas listas de compras com sugestões enquanto digita, quantidade, peso e preço, e veja o total do carrinho na hora. Cada item mostra se está mais caro ou mais barato que da última vez. Ao finalizar, a compra pode virar um gasto ou uma compra no cartão em Finanças. No Android, é preciso instalar o APK novo.',
  },
  {
    versao: '1.11.7',
    data: '2026-10-26',
    texto: 'Investimentos agora se chama Metas: um lugar para juntar dinheiro para um objetivo (uma viagem, uma reserva, um investimento). Nas movimentações, "Guardar" e "Retirar". Dizer onde o dinheiro está guardado ficou opcional. A barra da meta é sempre azul.',
  },
  {
    versao: '1.11.6',
    data: '2026-10-26',
    texto: 'Todas as janelas abrem do mesmo jeito: o fundo escurece na hora e a janela sobe. Tocar no fundo escuro fecha as janelas de consulta e de escolha; formulários e confirmações só fecham pelos botões, para um toque sem querer não perder o que foi preenchido. No iPhone, o lápis de editar o investimento voltou a funcionar. O campo de membro mostra o avatar.',
  },
  {
    versao: '1.11.5',
    data: '2026-10-25',
    texto: 'App atualizado para a versão nova do Expo (volta a abrir no Expo Go). As janelas que sobem de baixo foram refeitas.',
  },
  {
    versao: '1.11.4',
    data: '2026-10-25',
    texto: 'Ajustes de aparência nas listas, abas e cards (o valor pago na Agenda agora aparece em verde). Mais proteção nos dados da conta. Testadores veem um aviso aqui no Sobre.',
  },
  {
    versao: '1.11.3',
    data: '2026-10-23',
    texto: 'As janelas de criar e de editar um lançamento agora têm a mesma aparência, com Cancelar e Salvar sempre à direita. Na edição, o "Pago" marcado aparece em verde.',
  },
  {
    versao: '1.11.2',
    data: '2026-10-23',
    texto: 'Cartões agora aparecem empilhados como numa carteira: toque num cartão de trás para trazê-lo para a frente (o mais usado no mês já começa na frente). Tudo que está pago aparece em verde.',
  },
  {
    versao: '1.11.1',
    data: '2026-10-22',
    texto: 'Na tela inicial, conheça os próximos módulos: Mercado, Saúde e Hábitos. Toque em cada um para ver o que vem por aí.',
  },
  {
    versao: '1.11.0',
    data: '2026-10-22',
    texto: 'Nova tela inicial com os módulos (Finanças e os que vêm por aí), atalhos rápidos e o resumo do mês. Cartões com novo visual: bandeira, fatura do mês e limite; cartões antigos podem ser cadastrados tocando neles. Detalhes do cartão mostram só o mês escolhido. Agenda em português e o voltar do Android funcionando em todas as janelas. No iPhone, telas que travavam depois de tocar numa compra dentro do cartão foram corrigidas.',
  },
  {
    versao: '1.10.4',
    data: '2026-10-20',
    texto: 'Se alguma tela tiver um problema, o app mostra um aviso e continua funcionando, em vez de travar. Investimentos em ordem de criação (o mais antigo em cima). O Sobre agora mostra o histórico de todas as atualizações.',
  },
  {
    versao: '1.10.3',
    data: '2026-10-20',
    texto: 'Corrigida a tela que ficava em branco (ou o app que fechava) ao trocar de aba em Saídas, e o botão "+" que às vezes impedia marcar uma conta como paga. Parcelas que começam nos dias 29 a 31 não pulam mais fevereiro. Datas de pagamento ficam certas em qualquer horário. Seletores de data e de mês mais fluidos.',
  },
  {
    versao: '1.10.2',
    data: '2026-10-17',
    texto: 'Mensagens de sucesso (login, troca e redefinição de senha) agora aparecem com o ✓ verde, em vez do ícone vermelho de erro. Nos detalhes do investimento, a barra de progresso da meta voltou a aparecer e os valores do histórico ficaram em destaque. Ao antecipar parcelas, o ícone do campo "Valor com desconto" fica ao lado do campo.',
  },
  {
    versao: '1.10.1',
    data: '2026-10-15',
    texto: 'No iPhone, os botões "Valor Total" e "Valor da Parcela" (novo empréstimo e nova compra no cartão) voltaram a funcionar.',
  },
  {
    versao: '1.10.0',
    data: '2026-10-15',
    texto: 'Agora dá para excluir a sua conta em Menu → Conta. No iPhone, o app não trava mais depois de salvar, editar ou excluir. Cores do app revisadas e padronizadas.',
  },
  {
    versao: '1.8.0',
    data: '2026-10-10',
    texto: 'Formulários agora sobem de verdade quando o teclado abre também no app instalado (APK), e o fim das janelas não fica mais atrás dos botões de navegação do celular. No Android, é preciso instalar o APK novo uma vez.',
  },
  {
    versao: '1.7.1',
    data: '2026-10-09',
    texto: 'O teclado não cobre mais o que você está digitando nos formulários, e o menu do usuário passa a rolar quando a fonte do celular está grande.',
  },
  {
    versao: '1.7.0',
    data: '2026-09-25',
    texto: '"Gerar do Mês" agora gera só os modelos que faltam (dá para escolher quais), novo modelo pode ser lançado no mês na hora, e gastos em porcentagem não vêm mais zerados nos meses novos.',
  },
  {
    versao: '1.6.2',
    data: '2026-09-20',
    texto: 'Corrige o botão "+" ficando atrás do menu inferior em celulares Android com navegação por 3 botões.',
  },
  {
    versao: '1.6.1',
    data: '2026-09-19',
    texto: 'Atualização interna do Expo (compatibilidade com o Expo Go atual) e correção para a sessão de login não cair ao reabrir o app.',
  },
];
