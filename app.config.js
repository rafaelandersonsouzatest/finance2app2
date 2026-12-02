export default ({ config }) => {
  // 🔹 Define o ambiente atual — se não for passado nada, usa "meu-app" (dev)
  const appEnv = process.env.APP_ENV || "meu-app";

  // 🔹 Configurações específicas de cada app
  // 🔹 `owner` varia por ambiente porque o projeto "christian" é o ambiente
  // de Convidados/testadores externos, utilizado sob uma organização Expo
  // separada (finance-app-convidado). A infraestrutura técnica permanece a
  // mesma por questões de compatibilidade — os demais ambientes pertencem à
  // conta rafael.anderson.souza. O Expo exige que `owner` bata com a conta
  // dona do `projectId` de cada ambiente (ver
  // expo/fyi/eas-config-mismatch.md); por isso não dá para usar um valor
  // único fixo como antes.
  // 🔹 `googleWebClientId`: Client ID OAuth 2.0 do tipo "Web application" que
  // o Firebase gera automaticamente ao ativar o provedor Google em
  // Authentication → Sign-in method (Firebase Console → Configurações do
  // projeto → geral, ou direto em Google Cloud Console → APIs e serviços →
  // Credenciais). Cada projeto Firebase (um por ambiente, ver
  // src/config/firebase.js) tem o seu próprio — por isso vive aqui, junto
  // dos outros valores que já variam por ambiente. `meu-app` já tinha um
  // valor real (estava hardcoded em useAuth.js); os demais ainda não foram
  // configurados — ficam `null` até o usuário ativar o provedor Google no
  // Firebase Console de cada projeto e colar o valor aqui.
  const configs = {
    "meu-app": {
      // Nome e ícone novos (2026-11-27, pedido do usuário; antes "Financeiro DEV").
      name: "Organize U",
      slug: "meu-app",
      projectId: "559b4f2b-514f-42d8-bf1c-fca02444f277", // ID do projeto DEV no Expo
      updatesUrl: "https://u.expo.dev/559b4f2b-514f-42d8-bf1c-fca02444f277",
      icon: "./assets/icone-organize-u.png",
      owner: "rafael.anderson.souza",
      googleWebClientId:
        "235824014044-5jri4robn2smlpaf6q46g4hin7bv8rlq.apps.googleusercontent.com",
      // 🔹 Ambiente do APK: "etiqueta" de compatibilidade automática — o Expo
      // calcula a partir das peças nativas instaladas. Entrou biblioteca
      // nativa nova → etiqueta muda sozinha → APK antigo para de receber
      // atualização (em vez de receber uma que fecharia o app) e é preciso
      // gerar APK novo. Só aqui: os demais ambientes rodam no Expo Go, que
      // exige o formato "exposdk:X" (policy sdkVersion, no app.json).
      runtimeVersion: { policy: "fingerprint" },
    },
    rafael: {
      name: "Financeiro Rafael",
      slug: "rafael",
      projectId: "f7f74c43-6005-4300-95e2-2754e86ce3bb", // ID do projeto Rafael no Expo
      updatesUrl: "https://u.expo.dev/f7f74c43-6005-4300-95e2-2754e86ce3bb",
      icon: "./assets/icon.png",
      owner: "rafael.anderson.souza",
      googleWebClientId: "", // TODO: preencher após configurar no Firebase Console do projeto "financeapp-teste-rafael"
    },
    marina: {
      name: "Financeiro Marina",
      slug: "marina",
      projectId: "ef2738e8-9756-4e34-9fd8-87e63b7cf9cd", // ID do projeto Marina no Expo
      updatesUrl: "https://u.expo.dev/ef2738e8-9756-4e34-9fd8-87e63b7cf9cd",
      icon: "./assets/icon.png",
      // 🔹 O projeto Expo do marina pertence à organização "finance-app" (não à
      // conta pessoal) — com o owner errado, a EAS recusava publicar.
      owner: "finance-app",
      googleWebClientId: "", // TODO: preencher após configurar no Firebase Console do projeto "financeapp-teste-marina"
    },
    christian: {
      name: "Financeiro - Convidado",
      // 🔹 O slug real do projeto no Expo é "christian" (imutável depois da
      // criação — não existe campo de renomear no painel, só "Display name",
      // que é cosmético). Mantido por compatibilidade, mesmo princípio já
      // aplicado a APP_ENV/projectId/owner (ver CLAUDE.md) — invisível para
      // quem usa o app, que já vê "Financeiro - Convidado" normalmente.
      slug: "christian",
      projectId: "8887c54c-8cde-4f30-9a5a-ccd977b9795e", // ID do projeto do ambiente de Convidados no Expo
      updatesUrl: "https://u.expo.dev/8887c54c-8cde-4f30-9a5a-ccd977b9795e",
      icon: "./assets/icon.png",
      owner: "finance-app-convidado",
      googleWebClientId: "", // TODO: preencher após configurar no Firebase Console do projeto "financeapp-christian"
    },

  };

  const selected = configs[appEnv] || configs["meu-app"];

  return {
    ...config,
    name: selected.name,
    slug: selected.slug,
    owner: selected.owner,
    scheme: "meuapp", 
    plugins: [
      "expo-web-browser",
      "expo-status-bar",
      "expo-font",
      // Pedido pelo `expo install --fix` no SDK 58 (seletor de data nativo).
      "@react-native-community/datetimepicker",
      // Notificações locais (vencimentos) — incluída no APK 1.11.6 para a
      // funcionalidade chegar depois por atualização, sem reinstalar. Ainda
      // não usada no código (2026-10-26).
      "expo-notifications",
      // Também incluídas no APK 1.11.6 para ativar depois por atualização
      // (ainda sem uso no código, 2026-10-26): foto no avatar, entrar com
      // digital/rosto e registro de falhas (Sentry — conta ainda não criada;
      // envio de arquivos de depuração desligado no eas.json até lá).
      [
        "expo-image-picker",
        {
          photosPermission: "O app usa suas fotos para você escolher a imagem do seu perfil.",
          // Mesmo texto do expo-camera abaixo (os dois escrevem o mesmo aviso no iPhone).
          cameraPermission: "O app usa a câmera para tirar a foto do seu perfil e ler códigos de barras no Mercado.",
          // Só foto, nunca vídeo: sem pedir o microfone (permissão sem uso
          // pesa na revisão da loja).
          microphonePermission: false,
        },
      ],
      [
        "expo-local-authentication",
        { faceIDPermission: "O app usa o Face ID para você entrar sem digitar a senha." },
      ],
      "@sentry/react-native",
      // Leitor de código de barras do Mercado (APK 1.12.0, 2026-10-26).
      [
        "expo-camera",
        {
          cameraPermission: "O app usa a câmera para tirar a foto do seu perfil e ler códigos de barras no Mercado.",
          microphonePermission: false,
          recordAudioAndroid: false,
        },
      ],
      // APK 1.20.0 (2026-11-27): incluídas de uma vez para as funcionalidades
      // chegarem depois por atualização, sem reinstalar (decisão do usuário).
      // Contato de emergência da Gestação, escolhido da agenda (só leitura:
      // WRITE_CONTACTS fica bloqueado em `android.blockedPermissions`).
      [
        "expo-contacts",
        { contactsPermission: "O app usa seus contatos só para você escolher um contato de emergência." },
      ],
      // "Pôr no calendário do celular" (consultas, exames, vencimentos).
      [
        "expo-calendar",
        {
          calendarPermission: "O app usa o calendário para guardar nele as consultas e os lembretes que você escolher.",
          remindersPermission: false,
        },
      ],
      // Receber PDF/foto compartilhado de outro app (ex.: WhatsApp → "Financeiro")
      // para o app ler e registrar. Só Android por ora (iPhone exige extensão própria).
      [
        "expo-sharing",
        {
          android: {
            enabled: true,
            singleShareMimeTypes: ["application/pdf", "image/*"],
          },
        },
      ],
      // Atalhos ao segurar o ícone do app (não existe no Expo Go).
      "expo-quick-actions",
      // Widgets da tela inicial do Android: os NOMES e tamanhos ficam fixos no
      // APK; o conteúdo é JS (src/widgets/tratarWidget.js) e muda por atualização.
      [
        "react-native-android-widget",
        {
          widgets: [
            {
              name: "Atalhos",
              label: "Atalhos",
              description: "Botões para registrar rápido",
              minWidth: "250dp",
              minHeight: "50dp",
              targetCellWidth: 4,
              targetCellHeight: 1,
              resizeMode: "horizontal|vertical",
            },
            {
              name: "Hoje",
              label: "Hoje",
              description: "O que vence ou acontece hoje e amanhã",
              minWidth: "250dp",
              minHeight: "110dp",
              targetCellWidth: 4,
              targetCellHeight: 2,
              resizeMode: "horizontal|vertical",
              updatePeriodMillis: 1800000,
            },
          ],
        },
      ],
      [
        "expo-splash-screen",
        {
          // Abertura nativa só com o fundo escuro (cardBackground): a imagem é
          // transparente, porque o ícone se monta na abertura animada do app
          // (AberturaAnimada.js, 1.20.21). Antes: icone-organize-u-abertura.png.
          // Mudar aqui muda a etiqueta do meu-app: precisa de APK novo.
          image: "./assets/abertura-vazia.png",
          imageWidth: 220,
          resizeMode: "contain",
          backgroundColor: "#1E1E1E",
        },
      ],
    ],
    icon: selected.icon,
    ios: { ...config.ios },
    android: {
      ...config.android,
      // Ícone adaptativo: as formas menores (cabem no círculo/quadrado que cada
      // celular recorta) sobre o fundo do ícone.
      adaptiveIcon: {
        foregroundImage: "./assets/icone-organize-u-adaptativo.png",
        backgroundColor: "#1E1E1E",
      },
      // Contatos: o app só LÊ (escolher o contato de emergência).
      blockedPermissions: ["android.permission.WRITE_CONTACTS"],
    },
    web: { ...config.web },
    extra: {
      APP_ENV: appEnv,
      googleWebClientId: selected.googleWebClientId,
      eas: { projectId: selected.projectId },
    },
    updates: { url: selected.updatesUrl },
    runtimeVersion: selected.runtimeVersion || config.runtimeVersion,
  };
};
