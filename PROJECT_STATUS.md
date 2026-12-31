# Status do Projeto

> Última atualização: 2026-12-04 (abertura animada 1.20.21–1.20.24, APK 1.20.21, vacinas até 1.20.20)
> Este documento reflete o estado real do código no momento da análise, não intenções ou memória de conversas anteriores. Atualize-o sempre que o estado mudar de forma relevante.

## 0. Releases publicadas (EAS Update / OTA)

> **Numeração (desde 2026-10-15):** o número que o usuário vê no Sobre vem de `src/config/changelog.js`
> (`versao`, MAIOR.MENOR.CORREÇÃO; desde 2026-11-25 o do meio só sobe com módulo novo ou mudança grande num módulo —
> melhorias e ajustes sobem o último, ver o topo do `changelog.js`). As releases abaixo anotadas como **0.N** correspondem a **1.N** no app
> (0.10.0 = **1.10.0**, a primeira com o número visível). Daqui para frente, a tabela usa o mesmo número do
> Sobre. A versão interna (`version` no `app.json`) continua `1.0.0` e só muda em build novo — ver
> comentário no topo de `changelog.js`.

| Release | Data | Commit | Apps | Branch |
|---|---|---|---|---|
| **0.2.0** — Hub do Usuário, Agenda Financeira e Perfil | 2026-07-28 | `63b5375` | `meu-app`, `rafael`, `christian` | `main` |
| **0.3.0** — Sprint 4: Categorias e Subcategorias (base do Planejamento Financeiro) | 2026-07-29 | `b6c1715` | `meu-app`, `rafael`, `christian` | `main` |
| **0.3.1** — chore: owner do Expo do ambiente Convidado renomeado para `finance-app-convidado` | 2026-07-29 | `e48014e` | `meu-app`, `rafael`, `christian` | `main` |
| **0.4.0** — Sprint 5: Sistema de Identidade e Avatares | 2026-07-30 | `47cd7a7` | `meu-app`, `rafael`, `christian` | `main` |
| **0.5.0** — Linha do Tempo estendida (Gastos/Entradas/Investimentos), fix de login Google e infraestrutura local de Colaboração entre Usuários | 2026-08-14 | `bd824c6` | `meu-app`, `rafael`, `christian` | `main` |
| **0.6.0** — Migração Expo SDK 54→57 (ver seção 19). Como não havia publicação desde a 0.5.0 (14/08), esta release também levou junto todo o acumulado no meio tempo: Sprint 6 (Cartões, seção 14), refactor de carregamento em `SaidasScreen` (seção 17), e as Etapas 3–4 de Colaboração entre Usuários (divisão de despesa, seção 18) — permanece **atrás de flag**, não fica visível para o usuário. | 2026-09-19 | `5315841` | `meu-app`, `rafael`, `christian` | `main` |
| **0.6.1** — Corrige `runtimeVersion` (era `"1.0.0"`, um texto fixo sem relação com o SDK; passou a `"exposdk:57.0.0"`) que impedia o Expo Go de abrir a atualização publicada em 0.6.0 mesmo com o SDK certo — ver seção 19.1. Aproveitada para remover 2 warnings: chamada legada de `LayoutAnimation` (no-op na New Architecture, `EstatisticasComponent.js`) e Firebase Auth sem persistência configurada para React Native (`src/config/firebase.js`, usuário era deslogado a cada reabertura do app). | 2026-09-19 | *(pendente de commit)* | `meu-app`, `rafael`, `christian` | `main` |
| **0.7.0** — Geração incremental de modelos ("Gerar do Mês" só gera o que falta, com confirmação), "Lançar também neste mês?" ao criar modelo, e correção do gasto em porcentagem que vinha zerado todo mês (ver seção 22). Leva junto o acumulado desde a 0.6.1: FAB acima da navegação do Android, data/"o que mudou" na tela Sobre (data agora em dd/mm/aaaa). Publicada sem o `publish-all.ps1` (ele pede a mensagem interativamente) — mesmo comando, um ambiente por vez. | 2026-09-25 | `a5f3365` | `meu-app`, `rafael`, `christian` | `main` |
| **0.7.1** — Teclado não cobre mais os campos nos modais (`AreaFormulario` em 13 modais, rola até o campo focado), menu do usuário rola com fonte grande, `SafeAreaProvider` na raiz (ver seção 23). Sem dependência nativa nova — APK atual recebe por OTA. | 2026-10-09 | `36cfb57` | `meu-app`, `rafael`, `christian` | `main` |
| **0.8.0** — Teclado sobe os formulários também no APK (`react-native-keyboard-controller` + modais translúcidos + cálculo próprio no `AreaFormulario`) e fim dos modais acima da barra de navegação (ver seção 24). **Exige o APK novo** (build `987f94d7`): `meu-app` passou a usar etiqueta automática (Android `aeb2a27…`, a mesma do APK); APKs antigos ficam na 0.7.1. `christian`/`rafael` seguem `exposdk:57.0.0` (Expo Go). | 2026-10-10 | `2b19d11` | `meu-app`, `rafael`, `christian` | `main` |
| **0.9.0** — iPhone não trava mais ao salvar/editar/excluir (troca segura de modais, seção 25); cores centralizadas e padronizadas em inglês (backlog de estilos). Junto, regras do Firestore publicadas nos 4 projetos. APK atual recebe por OTA (etiqueta `aeb2a27…` inalterada). | 2026-10-15 | `5dce33f` | `meu-app`, `rafael`, `christian` | `main` |
| **0.10.0** — Exclusão de conta pelo app, com motivo opcional anônimo e CPF liberado (seção 26). Regras novas (dono apaga a própria reserva; `motivosExclusao`) publicadas nos 4 projetos. Telas de entrada (Login, Cadastro, Conta, Alterar senha) verificadas com fonte grande pelo usuário: sem ajuste necessário. | 2026-10-15 | `8c30f91` | `meu-app`, `rafael`, `christian` | `main` |
| **1.10.0** (mesmo conteúdo da 0.10.0) — Sobre passa a mostrar o número de versão da publicação (`changelog.js`). Primeira release com o número visível no app. | 2026-10-15 | `16600df` | `meu-app`, `rafael`, `christian` | `main` |
| **1.10.1** — Botões "Valor Total / Valor da Parcela" (empréstimo e cartão) voltam a responder no iPhone; some o `import('react-native')` dinâmico que também causava os avisos de componentes descontinuados no modo dev. | 2026-10-15 | `65d2607` | `meu-app`, `rafael`, `christian` | `main` |
| **1.10.2** — Alerta de sucesso com ✓ verde (antes saía com ícone de erro); barra de progresso da meta do investimento volta a aparecer; ícone ao lado do campo "Valor com desconto". Junto, a faxina de estilos (lotes B1/B2 e final do `globalStyles`, sem mudança visual). APK atual recebe por OTA (etiqueta `aeb2a27…` inalterada). | 2026-10-17 | `5f687f4` (código de `4b497ab`) | `meu-app`, `christian` | `main` (1ª tentativa foi para os branches `dev`/`christian`, que nenhum canal lê — ver `package.json`) |
| **1.10.3** — Tela branca (iPhone) / app fechando (Android) ao trocar de aba em Saídas e "+" bloqueando o "pago" (botão reestruturado com `react-native-reanimated`); parcelas e fixos nos dias 29–31 não pulam mais fevereiro; datas de pagamento no horário do celular (antes UTC); antecipação guarda o dia; roleta de data e seletor de mês refeitos; mesma ordem das listas na tela e no Resumo. APK recebe por OTA (etiqueta `aeb2a27…` — 1ª publicação no `meu-app` saiu com `aa1d6f4f…` por causa da mudança nos `scripts` do `package.json`, desfeita; republicado com `publicar.ps1`) | 2026-10-20 | `a6d19e3` (`christian`), `50d0ce1` (`meu-app`, mesmo código do app) | `meu-app`, `christian` | `main` |
| **1.10.4** — Rede de proteção contra erros (aviso por tela e na raiz, registro anônimo em `registrosErro`, regra publicada nos 4 projetos); investimentos em ordem de criação (mais antigo em cima); Sobre mostra o histórico de todas as atualizações. APK recebe por OTA (etiqueta `aeb2a27…`, conferida pelo `publicar.ps1`) | 2026-10-20 | `3c9962c` | `meu-app`, `christian` | `main` |
| **1.11.0** — Tela inicial com módulos (Finanças + "Em breve"), cabeçalho padronizado (‹⌂, 👁 📅 🔔 ⚙️), atalhos e resumo do mês; novo desenho do cartão (bandeira escolhida, fatura do mês, limite novo); detalhes do cartão só do mês, cadastrar/editar tocando no cartão e vincular compras do cartão antigo; Agenda (ex-Agenda Financeira) em português; voltar do Android em todas as janelas; iPhone: travamento ao tocar numa compra dentro do cartão e trocas de janela mais rápidas (ModalDetalhes avisa onDismiss); migração de estilos (guardião estilosDiretos). APK recebe por OTA (etiqueta `aeb2a27…`) | 2026-10-22 | `fefde68` | `meu-app`, `christian` | `main` |
| **1.11.4** — Estilos (lote 2a: listas, abas, status; pago na Agenda em verde), aviso "Modo testador ligado" no Sobre (regras de perfil protegido já publicadas nos 4 projetos). Só `meu-app`: o Expo Go das lojas passou a abrir só SDK 58 | 2026-10-25 | `80c6ed9` | `meu-app` | `main` |
| **1.11.1** — Tela inicial mostra os próximos módulos (Mercado, Saúde, Hábitos) como "Em breve", com uma frase do que vão fazer ao tocar. APK recebe por OTA (etiqueta `aeb2a27…`) | 2026-10-22 | `cc40e2a` | `meu-app`, `christian` | `main` |

Publicada com o script `publish-all.ps1` (novo, raiz do projeto — ver seção 11). Antes desta release, corrigido um bug de configuração que impedia publicar para `christian`: `app.config.js` tinha um `owner` fixo (`rafael.anderson.souza`) para todos os ambientes, mas o projeto `christian` (hoje o ambiente de distribuição para convidados/testadores externos) pertence a uma organização Expo diferente (`finance-app-convidado`) — `owner` agora varia por `APP_ENV`, mesmo padrão já usado para `name`/`slug`/`projectId` (ver `ARQUITETURA.md` seção 7).

### Como usar `publish-all.ps1` nas próximas releases

1. Garanta que o repositório está limpo e que o commit que você quer publicar já foi commitado (`git status`, `git rev-parse --short HEAD`).
2. Rode `.\publish-all.ps1` na raiz do projeto (PowerShell).
3. Quando pedir, digite a mensagem da release (ex.: `Release 0.2.1 - ...`).
4. O script publica automaticamente para `meu-app`, `rafael` e `christian`, sempre na branch `main`, definindo e depois limpando `APP_ENV`.
5. Ao final, ele mostra um relatório com o resultado (OK/ERRO) de cada app — se algum falhar, revise a mensagem de erro antes de tentar de novo (os demais já publicados não precisam ser repetidos).

O script **não** publica para `marina` — se um dia isso for necessário, é só adicionar `"marina"` à lista `$apps` no início do arquivo.

## 1. Funcionalidades prontas (em uso, acessíveis pela navegação)

- **Autenticação por e-mail/senha**: login, registro (com validação de CPF/CNPJ e verificação de duplicidade), recuperação de senha (`ForgotPasswordScreen`) e redefinição (`ResetPasswordScreen`).
- **Login com Google** (`loginWithGoogle` em `useAuth.js`, via `expo-auth-session`): botão exposto e conectado em `LoginScreen.js` (`handleLoginGoogle` → `loginWithGoogle()`). Verificado em 2026-08-06 — não é scaffolding desconectado. O que não foi testado é o fluxo OAuth ponta a ponta (depende de configuração externa no provedor Google).
- **Resumo Mensal** (`ResumoMensal.js`): dashboard consolidado com totais previstos e realizados de entradas, gastos, empréstimos, cartões e investimentos.
- **Entradas** (`EntradasScreen.js` + `useEntradas`): CRUD de receitas do mês, com geração automática de entradas fixas a partir de modelos.
- **Saídas** (`SaidasScreen.js`): tela única que agrega Gastos, Empréstimos e Cartões em abas internas — única dona dos dados/hooks; `GastosScreen.js`/`EmprestimosScreen.js`/`CartoesScreen.js` são componentes de apresentação pura, sem hook próprio (ver `ARQUITETURA.md` seção 19).
  - **Gastos** (`useGastos`): CRUD de despesas fixas/variáveis, com geração automática via modelos (incremental: gera só os modelos ainda não lançados no mês, com confirmação — ver seção 22) e suporte a cálculo percentual sobre modelos de entrada e/ou entradas avulsas do mês.
  - **Empréstimos** (`useEmprestimos`): controle de parcelas, com antecipação de parcelas e desconto.
  - **Cartões** (`useCartoes`): controle de compras e faturas por cartão.
- **Investimentos** (`InvestimentosScreen.js` + `useInvestimentos`): aportes, resgates e histórico de movimentações por investimento.
- **Modelos recorrentes** (`GerenciarModelosModal.js` + `useModelos`): cadastro de gastos/entradas fixos mensais, com modo de cálculo por valor fixo ou percentual.
- **Filtro de período persistente** (`DateFilterContext`): mês/ano selecionado salvo em `AsyncStorage`, com lógica de cálculo de parcela atual por data.
- **Modo privacidade** (`VisibilityContext` + `ToggleVisibilidade`): oculta/exibe valores monetários na UI, persistido localmente.
- **Multi-ambiente de build**: 4 variantes do mesmo app (dev, rafael, marina, christian), cada uma com projeto Firebase e Expo próprios, selecionadas via `APP_ENV`. A variante `christian` deixou de representar uma pessoa específica e passou a ser usada como ambiente de distribuição para convidados/testadores externos (nome exibido no app: "Financeiro - Convidado"); a infraestrutura técnica (Firebase, Expo, EAS, `APP_ENV`, `owner`, `slug`) foi mantida por compatibilidade.
- **Menu do Usuário / Hub de Configurações** (Sprint 2, ver seção 8): acessível pelo cabeçalho (`👤 Nome ▼`), com Conta, Membros (unificado via `useMembros`), e placeholders para Financeiro/Cartões/Aparência/Notificações/Sobre.
- **Agenda Financeira e Central de Avisos** (Sprint 3, ✅ implementada e testada em 2026-07-28, ver seção 9): cabeçalho evoluiu para `👤 Nome ▼  🔔  📅` — o sino abre a Central de Avisos (Vencidos/Vencem hoje/Próximos 7 dias), o calendário abre a Agenda Financeira (Calendário mensal + Linha do Tempo). Cards de evento são totalmente interativos: reaproveitam `ModalDetalhes`/`ModalEdicao`/`ModalHistoricoParcelas` e o botão de status já existentes no resto do app.
- **Perfil do Usuário** (mini sprint, ✅ implementada em 2026-07-28, ver seção 10): `ContaScreen.js` permite editar o nome de exibição (`apelido`) diretamente; "Alterar senha" (`AlterarSenhaScreen.js`, já existia mas estava fora de navegação) agora está acessível por ali; fallback de nome melhorado (usa a parte antes do `@` do e-mail antes de cair em "Usuário" genérico); e `avatarUrl: null` já reservado no perfil para uma futura foto de usuário.
- **Categorias e Subcategorias / módulo Planejamento Financeiro** (Sprint 4, ✅ implementada em 2026-07-28, ver seção 11): categorias deixaram de ser texto solto no aparelho e viraram entidade sincronizada do Firestore, com hierarquia (categoria → subcategoria), gerenciável em Menu do Usuário → Planejamento Financeiro → Categorias. Primeira funcionalidade do novo módulo Planejamento Financeiro, que vai abrigar Metas Financeiras (Sprint 6), Orçamentos, Limites e Relatórios.
- **Identidade e Avatares** (Sprint 5, ✅ implementada em 2026-07-30, ver seção 12): "usuário autenticado" e "Membro" deixaram de ser dois conceitos paralelos — todo usuário ganha um membro-espelho automaticamente (`ehProprietario: true`), e "Comprador" (cartão) e "Membro" (entrada) foram unificados num único seletor (`membroId`/`membroNome`). Todo Membro (cadastrado ou "Outra pessoa..." informal) tem um avatar vetorial gerado automaticamente (DiceBear/`avataaars`), com editor completo por seções (rosto, cabelo, barba, roupa, expressão, acessórios, fundo).
- **Parcelas personalizadas no cartão** (✅ implementada em 2026-08-03, ver seção 13): uma compra parcelada no cartão pode ter parcelas com valores diferentes entre si (ex.: taxa de emissão só na 1ª parcela) via a opção opcional "Editar valores das parcelas", tanto na criação quanto na edição de uma compra já existente. O comportamento automático (parcelas iguais) continua sendo o padrão em 100% dos casos que não usarem essa opção.
- **Entidade Cartões / Carteira** (✅ implementada em 2026-08-05, ver seção 14): "Cartão" deixou de ser uma string livre digitada em cada compra e virou uma entidade própria (`useCarteira.js`, coleção `users/{uid}/carteira`), no mesmo padrão de Categorias e Membros — cadastro com nome, banco, últimos 4 dígitos, cor, dia de vencimento e de fechamento, gerenciável em Menu do Usuário → Cartões (deixou de ser placeholder), com um seletor próprio (`CartaoSelect`) substituindo o campo de texto livre em `ModalCriacao`/`ModalEdicao`. Compras antigas (só o nome em texto, sem cartão cadastrado) continuam funcionando sem qualquer migração.

## 2. Em desenvolvimento (mudanças presentes no working tree, ainda não commitadas)

Conforme `git status` no momento desta análise:
- **Onboarding com mascote "coruja"**: `src/auth/OnboardingScreen.js`, `assets/CorujaSVG.js`, `assets/coruja-teste.png`, `assets/onboarding1-3.png`, `src/components/OwlEyeToggle.js` — todos novos, não commitados.
- **Fluxo de primeiro acesso**: `App.js` já contém a orquestração `ContaCriadaModal` → `OnboardingScreen` → app normal, controlada pelos campos `primeiroAcesso` e `jaViuOnboarding` no perfil do Firestore. `App.js` também mantém **duas versões antigas inteiras comentadas** dessa lógica no mesmo arquivo.
- **Ajustes em andamento** (arquivos modificados sem serem novos): `LoginScreen.js`, `RegisterScreen.js`, `useAuth.js`, `ContaCriadaModal.js`, `GerenciarModelosModal.js`, `MembroSelect.js`, `TelaPadrao.js`, `src/config/firebase.js` — indicando trabalho ativo no fluxo de registro/login e em ajustes de modelos/membros.

## 3. Planejadas / iniciadas mas não conectadas (scaffolding existente, não funcional)

- **Modo Família**: as telas e componentes existem (`MembrosScreen.js`, `GerenciarMembrosModal.js`, `MembroSelect.js`), mas:
  - `MembrosScreen` está **fora da navegação ativa** (`Tab.Screen` comentado em `BottomTabs.js`).
  - **Arquitetura oficial decidida na Sprint 5** (ver `SPRINT5_DISCOVERY.md`): quando o Modo Família for implementado de verdade, o dado compartilhado vive em `tenants/{tenantId}` (via `getBasePath(user, compartilhado)`), não em `users/{outroUid}`. A arquitetura concorrente que existia antes — `useModelos.js` e `ModalHistoricoParcelas.js` lendo `membroSelecionado` de `useAuth()` (campo nunca exposto pelo `AuthProvider`, logo sempre código morto) e o campo `compartilhadoCom` (nunca gravado em lugar nenhum) — foi **removida** nesta sprint, para não deixar duas arquiteturas concorrentes no código.
  - `getBasePath(user, compartilhado)` nunca é chamado com `compartilhado=true` em nenhum lugar do app.
  - **✅ Corrigido — achado de 2026-07-27 estava desatualizado**: `MembrosScreen.js` foi reescrita em 2026-07-27 e hoje usa `useMembros()`, exatamente como `MembroSelect.js`/`GerenciarMembrosModal.js` (todos em `users/{uid}/membros`, com escopo por usuário). Não existe mais coleção global nem risco de vazamento entre contas — as três telas convergem para a mesma fonte de dados. Reverificado nesta rodada (2026-08-07) lendo o arquivo atual, não apenas esta documentação.
  - **Conclusão**: o Modo Família tem UI parcial (sem `tenantId`/compartilhamento), mas a infraestrutura de Membros por usuário (`useMembros.js` + as três telas) está funcional e é uma base reaproveitável quando o modo família for implementado de verdade — não é código morto.
- **Alterar Senha** (`AlterarSenhaScreen.js`): implementada, mas fora da navegação ativa (comentada em `BottomTabs.js`).

## 4. Código morto identificado (candidatos a remoção, não removidos nesta análise)

- ~~`src/navigation/SaidasTabs.js`~~ ✅ Removido (Sprint de Saneamento, 2026-08-06, ver `ARQUITETURA.md` seção 19).
- ~~`src/screens/CartoesEmprestadosScreen.js`~~ ✅ Removido (Sprint de Saneamento, 2026-08-06).
- Blocos grandes de código comentado em `App.js` e `src/components/MonthYearPicker.js` (duas versões antigas completas).
- ~~Dependências instaladas e nunca usadas~~ ✅ Removidas do `package.json` e `package-lock.json` (Sprint 1 / D1, 2026-07-24): `react-native-chart-kit`, `victory-native`, `@shopify/react-native-skia`, `d3-shape`, `react-native-vector-icons`, entrada corrompida `"undefined"`. `npm install` removeu 39 pacotes (diretos + transitivos). `npm audit` aponta 30 vulnerabilidades pré-existentes (1 baixa, 16 médias, 9 altas, 4 críticas) nas dependências restantes — não corrigidas nesta sprint (nenhuma ação de `npm audit fix` foi executada, para não trocar versões de dependência sem avaliação própria); candidato a item de segurança para revisar antes da publicação.
- Entrada corrompida no `package.json`: `"undefined": "\\"`.
- `ConteudoAba` em `src/screens/SaidasScreen.js` — componente definido e nunca usado (achado em
  2026-10-09; confirmado por busca: nenhum `<ConteudoAba` no projeto). Remoção combinada para
  depois de a 0.8.0 se mostrar estável — remover direto (não comentar; o histórico do git guarda).
- `FiltroComponent` (`src/components/FiltroComponent.js`) — modal de filtro (lista de opções com
  "selecionado" + Cancelar) que **nenhuma tela usa** (achado em 2026-10-14, na migração de cores). Já
  segue a paleta (`colors`), então reaproveitar não traz dívida de estilo.
- **A decidir para os dois acima** (`ConteudoAba` e `FiltroComponent`): entender por que ficaram sem
  uso (sobra de uma versão antiga de Saídas? funcionalidade começada e abandonada?) e decidir entre
  **apagar** ou **implementar de verdade** (ex.: filtro por categoria/status nas listas de Saídas pode
  valer para o produto). Não apagar antes dessa conversa.
- **Modais de Colaboração** (`ModalAdicionarParticipante`, `ModalCompartilharDespesa`,
  `ModalEditarCotaMembro`, `ModalProporAlteracao`): ✅ receberam `AreaFormulario` e barras
  translúcidas em 2026-10-13 (seção 24). **Não testados no aparelho** — só ficam acessíveis com
  `colaboracaoDisponivel` ligada (emulador local); testar o teclado neles quando a Colaboração for
  liberada. `ModalDecidirDestino`/`ModalGerenciarDivisao` (sem campos) ainda sem o recuo da barra
  de navegação.

## 5. Bugs conhecidos / riscos identificados

| Bug / risco | Onde | Gravidade |
|---|---|---|
| ~~Cartão "antigo" (compras de antes do cadastro de cartões, só com o nome) aparecia em Por cartão mas não em Gerenciar cartões~~ ✅ Resolvido (2026-10-22, teste manual pendente) | `CartaoCard.js`, `utils/cartoes.js` (`parcelasParaVincular`/`dadosDeVinculo`, testados), `useCartoes.vincularParcelasAoCartao` | — etiqueta "Não cadastrado"; tocar no cartão dentro da janela cadastra (já preenchido com nome/cor) ou edita; ao cadastrar, pergunta se vincula as compras antigas (só as daquele nome sem cartão cadastrado). "Outro cartão…" continua existindo (decisão do usuário) |
| ~~iPhone: Saídas trava os toques depois de tocar numa compra (ou no 🚀) dentro dos detalhes do cartão (Cartões → Por cartão) — a janela da compra tentava abrir por cima da do cartão; o iOS recusava e sobrava camada invisível~~ ✅ Corrigido (2026-10-22, teste no iPhone pendente) | `CartaoCard.js` | — fecha a janela do cartão e só então abre a outra (`useTrocaDeModal` + `onDismiss`). Já existia antes da reformulação dos detalhes |
| ~~App abria direto em Finanças (sem lugar para os módulos novos)~~ ✅ Implementado (2026-10-20, teste manual pendente) | `screens/InicioScreen.js` (1ª tela do `MainStack`), `components/CabecalhoUsuario.js` (linha de identidade/avisos/agenda tirada do `TelaPadrao`, com o ⌂ de voltar) | — tela inicial com Finanças + 4 "Em breve" sem nome; rota de Finanças segue `Tabs` (atalhos não mudam); "Voltar ao início" da rede de proteção leva à tela inicial |
| ~~Sem rede de proteção contra erros: erro ao desenhar qualquer tela derrubava o app inteiro (tela branca/app fechando)~~ ✅ Implementado (2026-10-20, publicado na 1.10.4) | `components/ProtecaoDeErro.js` (por tela via `screenLayout` em `MainStack`/`BottomTabs`; raiz em `App.js`), `utils/protecaoDeErro.js` (testado), `utils/registrarErro.js` | — aviso "Algo não saiu como esperado / Seus dados estão seguros", Tentar de novo → Voltar ao início (tela) / Recarregar o app (raiz). Registro anônimo em `registrosErro` (só gravação, exige login, fora do dev); regra testada no emulador e publicada nos 4 projetos em 2026-10-20. Não pega erro dentro de ação/async nem falha nativa (Sentry/Crashlytics fica para a loja) |
| ~~Ordem das listas diferente em cada lugar e sem desempate (compras do mesmo cartão em ordem aleatória no Resumo; data dd-mm-aaaa antiga bagunçava a lista)~~ ✅ Corrigido (2026-10-20) | `utils/ordenarLancamentos.js` (testado), aplicado nos hooks `useGastos`/`useEntradas`/`useEmprestimos`/`useCartoes` — tela e Resumo usam a mesma ordem | — regra do usuário: data; empate → nome. Cartões: vencimento → data da compra (mais antiga em cima) → nome. Investimentos: ordem de criação, mais antigo em cima (`useInvestimentos`, `orderBy criadoEm asc`) |
| ~~Roleta de data pouco fluida: abria no dia 1 e rolava até a data depois de 0,25 s; só registrava quando o deslize terminava sozinho (soltar parado podia não registrar)~~ ✅ Corrigido (2026-10-20, opção "consertar a roleta"; calendário/seletor nativo ficam para depois do teste do usuário) | `SeletorData.js` + `utils/roletaData.js` (testado) | — abre já na data, o item no centro é o valor enquanto rola, só a rolagem do dedo muda o valor |
| ~~Janela do seletor de mês "pulando": listas voltavam para o item selecionado a cada toque; conta da rolagem com 45 de altura para linhas de 40; abria com o mês antigo depois de usar as setas~~ ✅ Corrigido (2026-10-20) | `MonthYearPicker.js` | — trocada por grade 3×4 dos meses + ano entre setas, um toque escolhe |
| ~~Antecipação com "Data personalizada" descarta o dia escolhido (salva dia 01) e o campo volta a mostrar a data de hoje; "Usar data de hoje" gravava amanhã das 21h à meia-noite (UTC)~~ ✅ Corrigido (2026-10-20 — regra confirmada: o dia importa, é o dia do pagamento) | `ModalParcelasAdiantamento.js` | — data completa dd-mm-aaaa e `normalizarParaISO` (horário local) |
| ~~Datas "de hoje" gravadas em UTC (`toISOString().split('T')[0]`): das 21h à meia-noite viravam o dia seguinte — inclusive `dataPagamento` ao marcar como pago~~ ✅ Corrigido (2026-10-20) | `useGastos`, `useEntradas`, `useEmprestimos`, `useCartoes`, `CartaoCard` | — trocado por `normalizarParaISO` (horário do celular), também no vencimento das parcelas (seguro no Brasil, errava a leste de UTC). `padroesProibidos.test.js` impede a volta; `formatarData.test.js` testa 23h30. Datas já gravadas erradas não foram corrigidas |
| ~~Parcelas mensais "pulavam" mês quando a data começava nos dias 29–31: `setMonth` sobre o dia 31 transbordava (31/01 + 1 mês = 03/03) — empréstimo em 31/01: 31/01, 03/03, 31/03, 01/05; compra no cartão no dia 31: duas parcelas em março; modelo no dia 31 gerado em fevereiro vencia em 03/03~~ ✅ Corrigido (2026-10-20, testado pelo usuário no app) | `utils/datasMensais.js` (`vencimentosDasParcelas`, `dataNoMes`, testados), usado por `useEmprestimos`, `useCartoes` e `gerarDataComDia` | — regra do usuário: mês curto usa o último dia e os seguintes voltam ao dia original. Edição/reparcelamento reaproveitam as datas existentes (não recalculam). Verificação só de leitura nos 4 projetos: nenhuma parcela salva com o erro |
| ~~Tela branca (iPhone) / app fecha (Android) ao ir de Cartões/Empréstimos para Gastos; opções do "+" presas pequenas no fundo bloqueando o "pago" dos cards~~ ✅ Corrigido (2026-10-20, teste manual pendente) | `FabMenu.js` | — as animações eram criadas uma vez com o nº de opções do início (1 em Cartões/Empréstimos, 3 em Gastos): o botão recriado em Cartões (ex.: ao mudar o mês, que mostra "Carregando…") quebrava ao ir para Gastos (`Cannot read property 'interpolate' of undefined`). E as opções ficavam sempre montadas, só encolhidas: animação interrompida as deixava presas recebendo toques. Reestruturado: opções só existem com o menu aberto, entrada/saída pelo `react-native-reanimated` (já instalado). Regra nova nas armadilhas do CLAUDE.md |
| ~~Indicador de carregamento nunca aparece (`loading` fixo em `false`)~~ ✅ Corrigido (Sprint 1 / B1, 2026-07-24) | `TelaPadrao.js` + `EntradasScreen.js`/`InvestimentosScreen.js`/`SaidasScreen.js` | — `loading` agora é prop real, conectada aos hooks de dados nessas 3 telas |
| ~~Parse de valor monetário sem tratar vírgula decimal~~ ✅ Corrigido (Sprint 1 / A2, 2026-07-24) | `useGastos`, `useCartoes`, `useEmprestimos` | — agora usam `parseBRL` compartilhado |
| ~~Recalculo de `valorTotal` após antecipação de parcela incorpora valor já descontado~~ ✅ Corrigido (Sprint 1 / A3, 2026-07-24) | `useEmprestimos.js` | — `valorContratado` fixo desde a criação; `economiaTotal` (soma de descontos) derivada dele. Correção adicional em 2026-07-25 (achada na 1ª bateria de testes): "valor efetivamente pago" estava sendo calculado como `valorContratado - economiaTotal` (projeção do total final, não quanto já foi pago) — corrigido para somar só as parcelas com `pago`/`adiantada`, em `ModalDetalhes.js`/`ModalHistoricoParcelas.js` |
| ~~Barra de progresso do empréstimo nunca chegava a 100% havendo desconto~~ ✅ Corrigido (2026-07-25, 2ª bateria de testes) | `ModalDetalhes.js`, `ModalHistoricoParcelas.js` | — denominador da barra passou a ser `valorContratado - economiaTotal` (o que de fato será pago) só para empréstimo; cartão mantém o `valorReal` ao vivo (já reflete desconto). Adicionado selo "✅ Empréstimo quitado"/"Compra quitada" quando todas as parcelas estão pagas (checagem por contagem, não por dinheiro) |
| ~~Indicador "Progresso" da parcela mostrava a posição (`parcelaAtual/totalParcelas`), não quantas foram pagas~~ ✅ Corrigido (2026-07-25) | `ModalDetalhes.js` (case `emprestimo` e `cartao`) | — renomeado para "Parcelas Pagas", agora mostra `parcelasPagas/totalParcelas` |
| ~~Tela de Investimentos não tinha o toggle de ocultar valores~~ ✅ Corrigido (2026-07-25) | `TelaPadrao.js` | — o toggle estava acoplado ao mesmo bloco condicional do `MonthYearPicker` (`hideDateFilter`); como Investimentos usa `hideDateFilter={true}` (não tem filtro de mês), o toggle sumia junto sem necessidade |
| ~~Campo de valor na antecipação de parcelas com "pulo" de cursor~~ ✅ Corrigido (2026-07-25) | `ModalParcelasAdiantamento.js` | — reformatava a string a cada tecla manualmente; agora usa `useCurrencyInput`, mesmo padrão do resto do app |
| ~~Campo de valor em movimentações de investimento sem máscara monetária~~ ✅ Corrigido (2026-07-25) | `MovimentacaoInvestModal.js` | — era `TextInput` puro; agora usa `useCurrencyInput` |
| ~~Membro do modelo não copiado para a entrada gerada~~ ✅ Corrigido (2026-07-25) | `useEntradas.js` (`gerarFixosDoMes`) | — o objeto da entrada gerada nunca incluía o campo `membro` do modelo; `useGastos.js` não tem esse problema (gastos não usam o conceito de membro) |
| ~~FAB da tela de Investimentos não flutuava (ficava preso no fluxo do layout)~~ ✅ Corrigido (2026-07-25) | `TelaPadrao.js` | — `globalStyles.fabPrimary` não declara `position`/`right`/`bottom` (o `FabMenu`, usado pelas outras telas, fornece isso via seu próprio wrapper); o botão simples (usado só quando não há `fabActions`, caso de Investimentos) esquecia de declarar `position: 'absolute'` |
| ~~Divisão de parcelas sem arredondamento de centavos~~ ✅ Corrigido (2026-08-06) | `src/utils/parcelamento.js` (`dividirValorIgualmente`) | — dividia em reais fracionados e arredondava cada parcela de forma independente (R$100 ÷ 3 = 3× R$33,33 = R$99,99, um centavo a menos que o total). Agora divide em centavos inteiros e distribui o resto da divisão nas últimas parcelas — a soma bate exatamente com o total em qualquer divisão. Corrige de uma vez a criação automática, o editor de parcelas personalizadas e a redistribuição por exclusão, que reaproveitam a mesma função — ver `ARQUITETURA.md` seção 20 |
| ~~`Math.max(0, ...)` mascarava saldo negativo real de investimento~~ ✅ Corrigido (Sprint 1 / A4, 2026-07-24) | `useInvestimentos.js` | — regra de negócio: saldo nunca fica negativo, validada em `addTransaction`/`updateTransaction`/`deleteTransaction`/`updateInvestment` (rejeitam a operação em vez de só clampar o valor exibido); `Math.max(0)` virou só rede de segurança visual para dados legados |
| ~~Movimentações de investimento reescritas como array inteiro sem transação atômica~~ ✅ Corrigido (2026-08-06) | `useInvestimentos.js` (`addTransaction`/`updateTransaction`/`deleteTransaction`/`updateInvestment`) | — trocado `getDoc`+`updateDoc` por `runTransaction`: se dois dispositivos editarem o mesmo investimento ao mesmo tempo, o Firestore reexecuta a função automaticamente com os dados mais recentes em vez de um sobrescrever o outro |
| ~~`idCompra` gerado sem sanitização (colisão possível)~~ ✅ Corrigido (2026-08-06) | `useCartoes.js` (`addCartao`) | — duas compras com a mesma descrição na mesma data (comum: mesma loja, mesmo dia, sem cartão cadastrado) geravam o mesmo `idCompra` e misturavam as parcelas das duas compras no mesmo grupo. Acrescentado sufixo de timestamp, mesmo critério já usado em `useEmprestimos.js`. Só afeta compras novas — sem migração |
| ~~"Fechamento estimado" de fatura hardcoded (`diaVencimento - 7`)~~ ✅ Resolvido para cartões cadastrados (2026-08-05, Sprint 6) | `useCartoes.js` | — `diaFechamento` real vem do cadastro do cartão (`useCarteira.js`) quando o lançamento referencia um; a estimativa continua só para cartão informal/lançamento antigo, sem cadastro — ver seção 14 |
| ~~Reverter antecipação de parcela do cartão não restaura a data original~~ ✅ Corrigido (2026-08-06) | `useCartoes.js` (`anteciparParcelas`) | — `anteciparParcelas` nunca gravava `mesOriginal`/`anoOriginal` (só `useEmprestimos.js` gravava), então reverter sempre caía no fallback `atual.mes`/`atual.ano` (o mês da antecipação, não o original). Agora grava os dois campos, mesmo critério de `useEmprestimos.js` — a branch de reversão em `updateCartao` já sabia usá-los, só faltava alguém gravar |
| ~~`typeof x === 'object'` sem excluir `null` produzia `membro`/`categoria: undefined` (Firestore rejeita em qualquer escrita futura)~~ ✅ Corrigido (2026-08-04) | Varredura completa em todos os hooks/listeners — `useCartoes.js`, `useEntradas.js` (os 2 com o padrão em si), e o mesmo risco de campo sem fallback também em `useGastos.js`/`useEmprestimos.js` (`gerarFixosDoMes`/`addEmprestimo`) | — ver seção 13 para o detalhe completo; `useInvestimentos.js`/`useMembros.js`/`useCategorias.js`/`useModelos.js` auditados e já estavam seguros |
| ~~Validação de força de senha é só visual, não era exigida no submit~~ ✅ Corrigido (Sprint 1 / B2, 2026-07-24) | `RegisterScreen.js` | — `validarSenha()` existia mas nunca era chamada em `handleRegister` (achado durante a correção); agora é chamada, com regra rigorosa em produção e simplificada (`__DEV__`) em desenvolvimento |
| ~~Checagem de CPF/e-mail duplicado é só client-side, sem garantia atômica~~ ✅ Corrigido (Sprint 1, 2026-07-24) | `useAuth.js` register | — checagem de CPF agora via reserva `documentosCadastrados`, e-mail delegado ao Firebase Auth nativo, escrita em `writeBatch` |
| ~~Race condition entre `register()` e o listener `onAuthStateChanged`~~ ✅ Corrigido (Sprint 1, 2026-07-24) | `useAuth.js` | — descoberto durante a revisão do fluxo de cadastro; perfil podia nascer com dados incompletos dependendo de qual dos dois "ganhasse" a corrida |
| ~~Bug de parse "vírgula sem tratar milhar" também presente em componentes de UI, não só nos hooks~~ ✅ Reverificado em 2026-08-06 — já não existe | `MovimentacaoInvestModal.js`, `ModalEdicao.js`, `GerenciarModelosModal.js`, `InvestimentosScreen.js` | — os quatro arquivos hoje passam o campo de valor por `CampoMonetario`/`useCurrencyInput`, que sempre entrega um número já limpo (nunca uma string com vírgula) para quem consome o valor. `ModalEdicao.js`/`InvestimentosScreen.js` ainda têm uma linha de fallback `.replace(',','.')` para o caso de o valor chegar como string — código morto hoje (nunca mais é exercitado), não removido por não fazer parte do pedido, mas não representa mais um risco |
| ~~`firestore.rules` escrito mas não publicado~~ ✅ **Publicado nos 4 projetos** (2026-10-14 no `financeapp-christian`; 2026-10-15 em `fincanceapp-rafael`, `financeapp-teste-rafael`, `financeapp-teste-marina`) | projeto inteiro | — Corrigida antes a brecha da reserva de CPF (`documentosCadastrados` só criável no cadastro da própria conta, com o próprio CPF); 14 testes no emulador (`functions/regras`, `npm run test:regras`). Risco residual aceito: várias contas (um e-mail cada) reservando vários CPFs. |
| ~~Aba "Linha do Tempo" do Histórico da Compra abria mostrando só ~1,5cm de tela~~ ✅ Corrigido (2026-08-06) | `ModalHistoricoParcelas.js` | — `ModernTabs` precisa de um container pai com `height` concreto para seu `flex:1` funcionar; o container usava `maxHeight` (padrão de todo outro modal do app), que não define espaço pra distribuir. Ver `ARQUITETURA.md` seção 19.8 — armadilha registrada para não reintroduzir em outro modal que venha a usar `ModernTabs` |

## 5.1 Perfil protegido e modo testador (✅ 2026-10-25)

- **Regra** (`firestore.rules`): no perfil `users/{uid}`, os campos `plano`, `testador`, `tenantId` e `documento` não
  podem ser mudados pelo app (só pelo console do Firebase). Na criação, só `plano: "free"`, `tenantId` = o próprio uid e
  sem `testador`. Fecha dois furos: qualquer usuário podia se dar o premium/trocar o `tenantId`; e trocar o CPF do
  perfil permitia apagar a reserva do CPF de outra pessoa. Achado no caminho: o `match /{document=**}` das
  subcoleções também casava com o próprio perfil (o `**` aceita nenhum trecho) e liberava tudo — virou
  `/{subcolecao}/{document=**}`. 11 testes novos (`functions/regras`, total 34) cobrindo os 7 caminhos de gravação do app.
- **Modo testador**: `testador: true` no perfil (ligado à mão no console) + `recursoLiberado(recurso, profile)`
  (`src/config/recursosEmTeste.js`, lista `EM_TESTE` hoje vazia). O Sobre mostra "🧪 Modo testador ligado". Testadores
  hoje: só o usuário (conta dele no `meu-app`); amiga e primo depois.

## 5.2 Expo SDK 58 e fim da react-native-modal (🚧 2026-10-25, branch `sdk-58`)

- **Por quê:** o Expo Go das lojas passou a abrir só projetos do SDK 58 — o ambiente de convidados (amiga, iPhone)
  parou de abrir. Atualizado com `expo install --fix` (React Native 0.86→0.88, React 19.3, jest 30,
  `@react-native/jest-preset`); `--legacy-peer-deps` só por causa do `react-native-windows` (dependência opcional do
  datetimepicker, não usada). Plugin do datetimepicker no `app.config.js`.
- **react-native-modal removida:** usava o `InteractionManager`, removido no 0.88 (as janelas dariam erro). As 15
  janelas que a usavam passaram para a `JanelaModal` (Modal do React Native). Guardião em `padroesProibidos.test.js`.
- **Padrão único de janela (2026-10-26, pedido do usuário):** fundo escuro aparece na hora, só a janela sobe (as do
  centro aparecem suavemente) e tocar no fundo fecha. As outras 19 janelas que usavam o `Modal` direto (detalhes do
  lançamento/cartão/investimento, histórico, filtro, modelos, avisos, seletores de data/mês, divisão de despesa...)
  também passaram para a `JanelaModal` — hoje só ela usa o `Modal`. Junto: nos detalhes do investimento e na
  movimentação, as janelas filhas (editar, movimentação, histórico, avisos) passaram para DENTRO da janela-mãe — o
  lápis de editar o investimento não abria no iPhone.
- **Preparação do APK 1.11.6 (2026-10-26):** `fingerprint.config.js` tira os `scripts` do `package.json` do cálculo
  da etiqueta (conferido: mudar os scripts e o `version` não muda mais a etiqueta); atalhos `publish:*` removidos;
  `version` do `app.json` = 1.11.6; `$etiquetaApk` do `publicar.ps1` = `c07a7aad…` (etiqueta nova). Incluídas só como biblioteca + plugin, sem uso no código, para as funcionalidades chegarem depois por atualização sem reinstalar o APK: `expo-notifications` (vencimentos), `expo-image-picker` (foto no avatar; sem microfone), `expo-local-authentication` (digital/rosto) e `@sentry/react-native` (registro de falhas — conta a criar; `SENTRY_DISABLE_AUTO_UPLOAD` no `eas.json` até lá).
- **Falta:** build do APK no EAS (perfil `meuapp`), conferir que a etiqueta do build é a `c07a7aad…`, instalar
  (usuário e primo), publicar a 1.11.6 e juntar `sdk-58` no `master`.

## 5.3 Módulo Mercado — Fase 1 (🚧 2026-10-26, a testar)

- **O que faz:** listas de compras (várias, com nome), autocompletar (catálogo de ~250 itens em
  `config/catalogoMercado.js` + o que a pessoa já comprou, com tamanho e último preço), quantidade com − / + e
  unidade (un, kg, g — preço por kg —, L, pct, dz, cx), preço, total do item e do carrinho na hora, itens agrupados por
  seção (corredor) com o carrinho no fim, comparação com a compra anterior (▲ mais caro / ▼ mais barato) e o menor
  preço já pago e onde. **Finalizar compra** pergunta onde foi e como foi pago: à vista → gasto já pago; cartão de
  crédito → compra no cartão (o formulário de Finanças de sempre, já preenchido — `ModalCriacao` ganhou
  `valoresIniciais`/`modoCalculoInicial`); ou não registrar. O que não foi pego continua na lista.
- **Dados:** `users/{uid}/listasCompras` (itens dentro do documento) e `users/{uid}/comprasMercado` (cada compra
  finalizada — fonte do histórico de preço e do autocompletar). Já cobertas pela regra de subcoleções do
  `firestore.rules` (sem deploy) e incluídas na exclusão de conta. Valores em centavos inteiros (`utils/mercado.js`,
  testes em `utils/__tests__/mercado.test.js`).
- **Catálogo de códigos de barras (2026-11-14, ainda não publicado):** antes o código só existia dentro do item —
  apagar um item que a Open Food Facts não conhecia fazia o app esquecer o código. Agora: catálogo **pessoal**
  `users/{uid}/produtosCodigo/{código}` (gravado a cada item salvo com código; correção de nome vale só para a pessoa;
  entra na exclusão de conta) e **compartilhado** `produtosCodigo/{código}` (só o que alguém digitou para um código que
  nenhuma base conhecia; sem preço nem autor; quem cadastra primeiro define, ninguém edita pelo app — corrigir só pelo
  console; `list` bloqueado). Busca ao escanear: lista → pessoal → compras → Open Food Facts → compartilhado →
  digitar (`buscarEmFontes` em `utils/mercado.js`; leitura/gravação em `hooks/useMercado.js`). **A regra nova do
  `firestore.rules` precisa estar publicada nos 4 projetos antes da atualização do app** (sem ela, o compartilhado não
  cresce — falha em silêncio, sem quebrar). Cada variante tem a própria base compartilhada (projetos Firebase
  separados). Regra publicada nos 4 projetos em 2026-11-14.
- **1.15.0 (2026-11-15): Mercado, Limpeza e Malas liberados para todos** (`EM_TESTE` vazio em
  `config/recursosEmTeste.js`; o mecanismo continua para módulos futuros). Mercado: campo único "Adicionar ou
  procurar" — a lupa saiu; digitar filtra a lista (`filtrarItensPorTexto`) e as sugestões escondem o que já está nela
  (`semItensDaLista`). Limpeza: faixa "Desfazer" por 5 s ao marcar tarefa ou cômodo inteiro
  (`components/AvisoDesfazer.js` + `hooks/useAvisoDesfazer.js`; aba Hoje e calendário via `hooks/useDesfazerFeito.js`)
  e "Desmarcar a última vez" ao segurar o círculo (no cômodo inteiro tira a data de todas as tarefas — decisão do
  usuário; `desmarcarComodoInteiro`/`refazerComodoInteiro` em `utils/limpeza.js`).
- **Organizar os módulos da tela inicial (2026-11-15, publicado na 1.14.0; teste no iPhone pendente):** segurar um
  módulo liga o modo de organizar (os módulos balançam, "Pronto" no título) e já arrasta; os outros abrem espaço. Todos
  os módulos funcionando se movem, inclusive Finanças; o primeiro ocupa a largura toda (destaque). "Em breve" ficam
  parados no fim. Ordem no perfil (`users/{uid}.ordemModulos`, campo não protegido — sem mudança de regra); módulo novo
  entra no fim. `components/GradeModulos.js` (gesture-handler + reanimated, cards em posição absoluta) e
  `utils/gradeModulos.js` (geometria e ordem, testes em `utils/__tests__/gradeModulos.test.js`). Para descobrirem:
  dica ("toque e segure um módulo…") que aparece sozinha uma vez e de novo ao tocar na lâmpada ao lado do título
  (some no "Entendi" ou ao organizar) — vistas em `users/{uid}.dicasVistas`
  (`utils/dicas.js`, reaproveitável para dicas futuras).
- **"Produto errado? Nos avise!" (2026-11-14):** link na janela do item quando o produto veio do catálogo
  compartilhado. Grava um aviso anônimo em `reportesProduto` (código, nome do catálogo, nome que a pessoa digitou se
  mudou, data); só gravação — ler e corrigir pelo console do Firebase. O agradecimento aparece no lugar do link (sem
  abrir outra janela por cima, por causa do iPhone).
- **APK 1.12.0:** inclui `expo-camera` (leitor de código de barras da Fase 2, ainda sem uso; sem microfone).
- **APK 1.19.7 "Organize U" (2026-11-27, etiqueta `7273d07b…` — nome e ícone novos, abertura escura; um build antes, `348d3d8c`, ficou sem uso; decisão do usuário: instalar de uma vez o que vai ser usado depois):**
  `expo-contacts` (contato de emergência da Gestação; só leitura, WRITE_CONTACTS bloqueado), `expo-calendar` ("pôr no
  calendário do celular"), `expo-print` + `expo-sharing` (PDF e compartilhar; `expo-sharing` também faz o app aparecer
  no "Compartilhar" do Android para PDF e foto — ler nota/exame depois, com IA no servidor/Blaze), `expo-keep-awake`
  (cronômetro de contrações), `expo-quick-actions` (atalhos no ícone — não existe no Expo Go), `expo-clipboard`,
  `expo-document-picker` (escolher PDF/arquivo), `expo-image-manipulator` (diminuir foto antes de enviar) e
  `react-native-android-widget` com dois widgets declarados no APK: **Atalhos** e **Hoje** (conteúdo em
  `src/widgets/tratarWidget.js`, muda por OTA; registrado no `index.js` só no APK Android). `version` do `app.json` =
  1.19.7.
- **APK 1.20.21 (2026-12-02, build `347fc240`, etiqueta `b504d4d0…`):** sem biblioteca nova — a etiqueta mudou porque a
  imagem da abertura nativa (`expo-splash-screen`) virou `assets/abertura-vazia.png` (transparente) para a abertura
  animada (seção 5.6). `version` do `app.json` = 1.20.21; `$etiquetaApk` do `publicar.ps1` = `b504d4d0…`. Instalado
  pelo usuário; o APK 1.19.7 (`7273d07b`) ficou na 1.20.20.
- **Próximas fases (propostas ao usuário):** 2 — código de barras (Open Food Facts) e comparação por produto exato;
  3 — QR code da nota fiscal (NFC-e) e lista compartilhada com a família (depende das Conexões/Blaze).
- **1.12.2 (2026-10-27):** ordem dos corredores por arrastar (`components/mercado/OrdemSecoesModal.js`, com o
  `PanResponder` do React Native — funciona dentro do Modal sem `GestureHandlerRootView`).

## 5.4 Módulos Limpeza e organização e Malas — básico (🚧 2026-10-27, só testador, a testar)

- **Limpeza e organização:** cômodos em cards (`LimpezaScreen`), cada um com tarefas (`ComodoScreen`). "Feito" grava a
  data de hoje (não é um check que fica marcado; tocar de novo no mesmo dia desfaz) e cada tarefa guarda as 10 últimas
  vezes (decisões do usuário). O cômodo inteiro pode ser marcado de uma vez (card ou botão). Cômodo conhecido (Cozinha,
  Banheiro…) já vem com tarefas sugeridas. Dados: `users/{uid}/comodos` (tarefas dentro). Regras:
  `utils/limpeza.js`.
- **Limpeza, ajustes (2026-10-27):** abas **Cômodos | Casa toda** (tarefas que não são de um cômodo — documento de id
  fixo `casaToda` em `comodos`, criado na primeira tarefa). **Feito em outro dia:** segurar o círculo da tarefa ou o
  ✓/botão do cômodo inteiro abre `components/limpeza/DataFeitoModal.js` (Hoje/Ontem/Anteontem/roleta de data); o
  histórico fica em ordem de data e cada data pode ser apagada. Lista de tarefas compartilhada:
  `components/limpeza/ListaTarefas.js`.
- **Limpeza, agenda (2026-10-27, só dentro da Limpeza — decisão do usuário):** na tarefa, **Repetir** (a cada X dias,
  contando da última vez; ou dias da semana, o primeiro depois da última vez; nunca feita = hoje) e **Agendar para um
  dia** (`agendadaPara` + `agendadaEm`; vale até ser feita no dia ou depois de agendada — calculado, então desfazer o
  feito traz o agendamento de volta). Aba **Hoje** (Atrasadas / Para hoje / Próximos 7 dias, de todos os cômodos);
  cards com "N atrasadas". Linha da tarefa compartilhada: `components/limpeza/LinhaTarefa.js`.
  **Calendário** (ícone 📅 no topo da Limpeza → `AgendaLimpezaScreen`, com `react-native-calendars`, já usado pela Agenda
  de Finanças): dias com tarefa prevista (fundo), atrasada (ponto vermelho) ou feita (ponto verde); o dia tocado mostra
  "Previsto" (marcar feito) e "Feito neste dia". Repetições projetadas no mês por `agendaDoMes` (`utils/limpeza.js`).
  **"Adicionar neste dia"** (`components/limpeza/NovaTarefaAgendaModal.js`): o que, onde (Casa toda/cômodo), quando e
  repetir; sem repetição = agendada para o dia; com repetição = `frequencia.inicio` (primeira vez no dia escolhido).
  Nome igual a uma tarefa do lugar só agenda a existente. Campo "Repetir" compartilhado: `CampoRepetir.js`.
- **Malas:** uma mala por viagem (`MalasScreen`/`MalaScreen`), itens por categoria (Documentos, Roupas, Higiene,
  Remédios, Eletrônicos, Outros) com sugestões enquanto digita, "na mala" e "Usar de novo". Dados:
  `users/{uid}/malas`. Regras: `utils/malas.js`. Próximo passo pedido pelo usuário: sugestões pela viagem (dias, roupa
  de sair/de casa, higiene, frio/calor/chuva, tipo — praia, piscina, neve…).
- **Base comum:** `hooks/useColecaoDoUsuario.js` (listener + CRUD de coleção simples) e `components/NomeModal.js`
  (criar/renomear pelo nome, com sugestões). Liberação em `config/recursosEmTeste.js`; quem não é testador não vê os
  dois módulos (nem como "em breve"). Coleções cobertas pela regra de subcoleções e incluídas na exclusão de conta.

## 5.5 Módulo Saúde — entrega 1a: consultas e exames + primeiro acesso e ficha (🚧 2026-11-25; ✅ Saúde e Gestação liberadas para todos na 1.21.0, 2026-12-07)

- **Tela Saúde** (`SaudeScreen`): "Próximos" (até 5, de todos os membros; tocar abre o item na tela do membro) e
  "Família" — um card por membro (avatar, "Próximo: Pediatra · amanhã" / "Nada agendado") + "Cadastrar membro" (leva a
  Membros). Na tela inicial, o card Saúde fica ativo para testador e continua "Em breve" para os demais.
- **Tela do membro** (`MembroSaudeScreen`): abas **Consultas | Vacinas | Ficha** — Vacinas e Ficha já ocupam o lugar
  com "em breve" (decisão do usuário). Consultas: **Agendados** (de hoje em diante) e **Histórico** — a data passou,
  vai sozinha para o histórico (regra do usuário; o dia de hoje inteiro ainda é "agendado").
- **Formulário** (`components/saude/ConsultaExameModal.js`): consulta ou exame, o quê, data (roleta), hora opcional
  (roleta `SeletorHora`, minutos de 5 em 5, "Sem hora" — desde a 1.16.1; antes era digitada e "14"/"930" davam
  inválida), profissional/laboratório, local, **valor** e observações (opcionais).
- **Valor → Finanças** (regra do usuário): salvo com valor e ainda sem resposta, pergunta "Registrar em Finanças?"
  (`RegistrarGastoModal`: à vista / cartão / não registrar) e abre o formulário de Finanças já preenchido (descrição
  "Consulta Pediatra - Léo", categoria Saúde, data da consulta; "Pago" sempre desmarcado — a pessoa confirma, desde a 1.16.1), como o Mercado.
  A resposta fica em `financas` ('gasto' | 'cartao' | 'nao') e não pergunta de novo; cancelar o formulário de Finanças
  não marca nada (pergunta na próxima edição).
- **Consulta ligada ao lançamento** (1.16.1): o lançamento criado fica em `financasRef` (`{tipo:'gasto', id}` ou
  `{tipo:'cartao', idCompra, parcelaId, parcelas}`; `addGasto`/`addCartao` passaram a devolver o que criaram). Editar a
  consulta leva só o que mudou (`mudancasParaFinancas`): nome → descrição; valor → gasto e cartão 1x; data → vencimento
  do gasto. Cartão parcelado (valor) e data da compra no cartão não mudam sozinhos — aviso para ajustar em Finanças.
  Excluir a consulta pergunta "Só na Saúde" / "Os dois". Consultas registradas antes da 1.16.1 não têm vínculo.
  De quebra: editar o valor de uma compra 1x no cartão agora atualiza também o `valorTotal` (antes ficava o antigo).
- **Ordem dos membros em todo o app** (1.16.1, regra do usuário — `ordenarMembros` em `utils/membros.js`, aplicada no
  `useMembros`): dono primeiro; depois quem tem `dataNascimento`, do mais velho ao mais novo; depois quem não tem, na
  ordem de cadastro.
- **Primeiro acesso** (1.17.0, `ConfigurarSaudeScreen`, abre sozinho uma vez por visita se falta algo; senão um card
  na tela Saúde leva de volta): (1) **consentimento LGPD** — `consentimentoSaude: {versao, aceitoEm}` no perfil
  (`VERSAO_CONSENTIMENTO_SAUDE`; sem ele a tela Saúde não mostra dado nenhum); (2) **data de nascimento** de quem ainda
  não tem ficha (opcional: com data = acompanhamento completo, sem = só registrar); (3) **plano de saúde**: quem tem e
  operadora/plano/carteirinha ("usar este plano para todos"), ou "preencher depois" → bolinha na aba Ficha e no card.
  Bolinha (`fichaPendente`, 1.17.1): sem ficha (não respondeu — ex.: cadastrado depois) ou plano sem dados; data em
  branco não conta (é escolha). Card Saúde da tela inicial (`assinaturaPendenciasSaude`/`avisoSaudeNovo`): bolinha com pendência
  nova desde a última visita (`saudeAvisoVisto` no perfil) — some ao entrar no módulo, volta só com pendência nova.
- **Ficha** (aba): nascimento + idade e plano; editar pela `FichaSaudeModal`. Dados: `dataNascimento` no membro (usado
  no app todo — ordem) e `users/{uid}/fichasSaude/{membroId}` (`temPlano`, `plano`, `respondidoEm`; existir = já
  respondeu). Em breve: tipo sanguíneo, alergias, remédios, contato de emergência.
- **Atendimento** na consulta (1.17.0): Plano / Particular / SUS; nova vem com Plano (tem plano) ou SUS; valor (e a
  pergunta de Finanças) só no particular. Coparticipação fora por ora (decisão do usuário: vem no contracheque).
- **Arquivar membro** (1.17.0, `ativo: false`): sai dos seletores (`MembroSelect`) e da Saúde, tudo dele fica;
  reativa em Membros. **Excluir com escolha** (`ExcluirMembroModal`): mostra o que há em Finanças no nome dele
  (entradas, compras no cartão, modelos de entrada — `DADOS_DO_MEMBRO`) e oferece manter tudo / apagar tudo /
  escolher; a Saúde (consultas, exames, ficha) sai sempre. O membro é apagado por último. Limitações: entradas antigas
  sem `membroId` (só o nome) não são contadas; gastos não têm membro; a exclusão não gera evento na linha do tempo.
- **Dados:** `users/{uid}/consultasExames` (`membroId`, `tipo`, `titulo`, `data`, `hora`, `profissional`, `local`,
  `observacoes`, `atendimento`, `valor`, `financas`, `financasRef`) e `fichasSaude` — coberta pela regra de subcoleções (nada a publicar) e incluída na exclusão de
  conta. Regras: `utils/saude.js` (testado, `saude.test.js`); dados: `hooks/useConsultasExames.js`.
- **Calendário da saúde** (1b, 1.18.0, `AgendaSaudeScreen`, 📅 no topo do módulo): mês com consultas/exames dos membros
  ativos (`agendaSaudeDoMes`), marcação igual para todos (decisão do usuário): fundo azul = agendado, ponto cinza = já
  passou; filtro por pessoa (Todos · cada um); tocar no item abre na tela do membro; "Adicionar neste dia" → "Para
  quem?" (`EscolherMembroModal`; pula se há filtro ou um membro só) → tela do membro com `novaData`, que abre o
  formulário já na data (a tela do membro continua dona do formulário e do "vira gasto").
- **Vacinas** (1.19.0, aba Vacinas — `components/saude/AbaVacinas.js`): calendário em `src/data/calendarioVacinal.js`
  (por país, só `BR`; fontes no topo: IN do Calendário Nacional 4ª ed. 08/10/2026 e SBIm 2026/2027 — revisado pelo
  usuário), regras em `utils/vacinas.js` (testado). Estados: atrasada (rotina do SUS no prazo), para agora, sem registro
  (esquemas que adolescente/adulto pode ter feito — não cobra; "Não tomei" vira "para tomar"), próxima, recomendada
  (particular, nunca atrasada), tomada, passou da idade (só marcar), "só registrar" sem data de nascimento. Marcar dose:
  data ou "não lembro", onde (SUS/particular), qual (variantes — pneumo 10/13/15/20...); uma dose vale para os dois
  calendários. Gripe, COVID 60+ e dT a cada 10 anos registram cada aplicação. "Marcar várias" e "Outra vacina".
  Campanhas no arquivo (gripe 2026). Dados: `users/{uid}/vacinas/{membroId}` (sai com o membro e com a conta).
- **Gestação** (1.19.0, Ficha, para 10+ anos ou sem data): data prevista do parto → semanas; vacinas da gestante (dTpa
  a partir da 20ª, VSR a partir da 28ª, gripe e COVID); consulta/exame com "Pré-natal" (`preNatal`, `gestacaoId`);
  encerrar mantém o histórico. Ficha "respondida" passou a ser `respondidoEm` (registrar gestação cria a ficha).
- **Calendário da saúde** mostra as vacinas: tomadas no dia e previstas do SUS no dia em que a pessoa completa a idade.
- **Ficha completa** (1.19.1): tipo sanguíneo, alergias (tipo e reação; ou "sem alergias conhecidas"), condições,
  remédios de uso contínuo, contato de emergência e médico (telefone liga), outras informações — tudo em
  `fichasSaude` (`fichaCompletaParaSalvar`). `ResumoFicha` mostra na aba e na tela **Mostrar ficha** (letra grande).
- **Como foi a consulta** (1.19.2, `ComoFoiModal`): consulta/exame de hoje ou passado pergunta antes **"Você foi?"**
  (`ConfirmarComparecimentoModal`, pedido do usuário: fui / remarcada → agendamento / cancelada / não consegui ir —
  `comparecimento`); já confirmada "fui" abre direto o "Como foi" ("Agendamento" troca de janela): o que foi dito (exame: resultado), medidas
  (peso, altura; cabeça até 3 anos), o que fazer (checklist), remédios receitados ("uso contínuo" vai sozinho para a
  Ficha — `remediosParaFicha`), exames pedidos e retorno por mês → itens **"a agendar"** (`aAgendar`, `data` = 1º do
  mês ou null, `origemId`; ficam nos próximos até ganhar dia; no calendário, seção "A agendar neste mês"; criados uma
  vez só — `itensACriar`/`comIdsCriados`). "Última vez" com o mesmo nome (`ultimaVez`). Medidas: lugar único é a
  consulta (`medidasDoMembro`); a Ficha mostra a última. `ListaEditavel` comum à Ficha e ao Como foi.
- **Especialidades** (1.19.3): consulta escolhe a especialidade numa lista pré-definida (`src/data/especialidades.js`,
  4 grupos, revisada pelo usuário; "Outra" = texto livre) + `motivo` opcional; `titulo` continua salvo (= nome da
  especialidade) para listas/calendário/Finanças. Cada especialidade tem `campos` a mais no "Como foi" (`camposDaConsulta`:
  peso/altura, cintura, % gordura, pressão, batimentos, saturação, glicemia, grau dos óculos; pré-natal: peso, pressão,
  altura uterina, batimentos do bebê) → salvos em `medidas`, `sinais` e `grau`. Antigas (só texto) reconhecidas pelo nome
  na hora (`especialidadeDoItem`, palavra inteira, sinônimo mais comprido), sem regravar. "Última vez" compara pela
  especialidade. "O que fazer" → "Recomendações"; retorno em `SeletorMesAno` (atalhos 1 mês–2 anos + roleta mês/ano).
- **Módulo Gestação** (1.20.0, 2026-11-27; proposta e decisões em `PROPOSTA_GESTACAO.md`, textos revisados pelo usuário
  em `TEXTOS_GESTACAO.md`): coleção `gestacoes` (`hooks/useGestacoes.js`; a gestação da Ficha 1.19.0 é copiada sozinha,
  mesmo id — pré-natal e vacinas continuam ligados), regras em `utils/gestacao.js` (testes em `gestacao.test.js`),
  dados em `data/gestacaoSemanas.js` (gerado do TEXTOS), `gestacaoGuia.js`, `gestacaoReferencias.js`,
  `gestacaoListas.js`. Telas: `GestacaoScreen` (principal/convite), `GestacaoPreNatal`, `GestacaoUltrassons`,
  `GestacaoGestante`, `GestacaoFerramentas`, `GestacaoGuia`; modais em `components/gestacao/` e o `GestacaoModal`
  reescrito. Consultas/exames continuam na Saúde (dona do formulário): o módulo navega para a `MembroSaude`
  (`novoPreNatal`) e o calendário da saúde filtra por `gestacaoId`. Em teste (`recursosEmTeste`: `gestacao`, junto com
  `saude`). Curvas do peso fetal: Hadlock (padrão) ou OMS 2017 (Tabela 11 de Kiserud et al., transcrita em
  `gestacaoReferencias.js`; escolha em `gestacao.curva`). Contagem de movimentos em andamento salva a cada toque
  (`gestacao.contagemMovimentos`). **Pendente:** diário/fotos (Storage/Blaze).
- **Contatos de emergência em cards** (1.20.1–1.20.2, pedido do usuário): Ficha e Gestação usam
  `components/saude/ContatosEmergencia` (cards + "Adicionar" pontilhado) e `ContatoEmergenciaModal` ("Escolher da
  agenda" via `utils/agendaDoCelular.js`, "Qual telefone?", "Quem é"). A ficha guarda `contatos: [{ id, nome,
  telefone, relacao }]`; o `contato` antigo (um só, com `parentesco`) é lido por `contatosDaFicha` e apagado no próximo
  salvar. Números da agenda sem repetição e arrumados (`utils/telefone.js`: tira 0, operadora, +55, põe o 9 do celular
  antigo; testes em `telefone.test.js`).
- **Lista de exames** (1.19.7, lista revisada pelo usuário): `src/data/exames.js` (`GRUPOS_EXAME` — `laboratorio` em
  sangue e urina/fezes —, `EXAMES` com sinônimos); exame guarda `exames: [{ exame, nome }]` + `titulo` montado
  (`tituloDosExames`); antigos (só título) lidos por `examesDoItem`. Escolha inline com busca e vários de uma vez
  (`EscolherExames`) no agendamento e nos "Exames pedidos" do Como foi; pedidos de laboratório viram UM "a agendar"
  (`itensACriar`, chave `laboratorio`).
- **Referência de pressão** (1.19.6): adulto (18+ ou sem nascimento) vê linhas 12/8 e 14/9 no gráfico e frase neutra
  (`situacaoDaPressao` — Diretrizes Brasileiras de Hipertensão 2020, vale a pior das duas; pressão baixa sem frase);
  até 18 anos, nota de que o pediatra avalia. Eixo do tempo usa a hora (`diaComHora`).
- **Gasto só quando a consulta acontece** (1.19.5, pedido do usuário): `devePerguntarGasto(item, hoje)` só pergunta
  depois do "Fui" (no fim do Como foi) ou ao salvar consulta de hoje/passada; agendar no futuro não pergunta;
  cancelada/não fui nunca. Cancelada com `financasRef` pergunta se exclui o lançamento (gasto, ou a compra inteira no
  cartão) e grava `financas: 'nao'`, `financasRef: null`.
- **Medidas e gráficos** (1.19.4, `MedidasSaudeScreen`, botão "Medidas e gráficos" na Ficha): abas por indicador com
  registro (`utils/crescimento.js` → `INDICADORES`); criança/adolescente: peso (até 10 anos), altura, IMC e cabeça (até 5)
  sobre as curvas da OMS (`src/data/curvasOMS.js`, GERADO das tabelas oficiais `anthro`/`anthroplus` da OMS — 2006 até 5
  anos, 2007 de 5 a 19; LMS por mês), linhas escore-z −3/−2/0/+2/+3 (+1 no IMC), faixas de idade da Caderneta, faixa
  esperada colorida e frase neutra sobre a última medida (`situacaoDoPonto`; faixa do MS: altura ≥ −2, IMC −2 a +1);
  adulto e os outros indicadores: ao longo do tempo. Gráfico próprio em SVG (`GraficoMedidas`, react-native-svg já
  instalado). Registros avulsos ("Adicionar medida", data livre) em `fichasSaude.medicoes` (`medicaoParaSalvar`,
  `comMedicao`); campos de medida comuns ao Como foi (`CamposMedidas`). **Sexo** no membro (`membros.sexo`: feminino /
  masculino / naoInformar / null — `EscolherSexo`; primeiro acesso, Ficha, Editar membro); sem sexo, a tela deixa
  escolher a curva só na hora; gestação não aparece para masculino.
- **Vacinas, 1.20.4–1.20.20 (publicadas 2026-11-28 a 11-30, a testar):** busca no lugar das listas, com filtros
  (1.20.4); Meningo C registrável como ACWY e 3ª dose do rotavírus só com a Pentavalente (1.20.5); dica de "qual
  vacina" por SUS/particular (`VACINAS[x].dicas`, 1.20.6); gripe cobra a 2ª dose da criança (`duasDosesAte`, 1.20.7) e
  mostra o resumo das doses (`resumoAplicacoes`, 1.20.17); nomes antigos e siglas da caderneta na busca
  (`VACINAS.antigos/outrosNomes`, `outrosNomesNaBusca`, 1.20.16); visão **Por vacina** — um cartão por vacina, um
  quadradinho por dose, particular em roxo com legenda; a escolha fica em `saude.vacinas.visao` (AsyncStorage, 1.20.18);
  gripe com **Início** (as 2 doses da primeira vez, `aplicacoes[].inicio`, `inicioAntes`) e **Campanhas**, e "+ Campanha"
  em Pólio, Tríplice viral e COVID-19 (`registro.campanhas[]`, `CampanhaVacinaModal` — dose extra que não conta no
  esquema, 1.20.20).
- **Campanha por região + calendário + outras em cartões (1.20.25, publicada 2026-12-07, validada pelo usuário 2026-12-14):**
  - **Estado (UF) no perfil** (`users/{uid}.uf`: 'MG' | null = "prefiro não dizer" | ausente = não respondeu; sem
    regra nova — o perfil só protege `plano`/`testador`/`tenantId`/`documento`). Perguntado no passo 1 do primeiro
    acesso da Saúde (`EscolherEstado`, `data/estados.js`) ou num card no topo da aba Vacinas; muda pelo "Mudar estado"
    no fim da aba.
  - **Campanhas por região** (`CAMPANHAS_BR`: `regiao` 'norte' | 'demais', `aproximado` = só o mês é certo):
    `campanhasDaRegiao`/`regiaoDaUf`; sem estado = 'demais' + aviso "No Norte, as datas são outras". Gripe no Norte:
    dose desde o início da campanha conta ("Tomada nesta campanha"), porque ela passa de um ano para o outro.
    **Atualizar `CAMPANHAS_BR` todo ano** (demais regiões ~março; Norte ~novembro). A do Norte 2026/2027 está como
    aproximada (nov–jul, Agência Acre/Sesacre) — sem comunicado do Ministério com o dia (procurado de novo em 2026-12-14, nada); trocar pela data oficial quando sair.
  - **Calendário da Saúde:** período da campanha com linha embaixo dos dias (`campanhasNoMes`,
    `calendarioDiaCampanha`), a campanha no dia tocado e aviso no mês para a aproximada; doses do "+ Campanha" no dia;
    gripe com "· início"/"· campanha".
  - **Outras vacinas em cartões** na visão Por vacina (`cartoesDasOutras`, junta pelo nome sem maiúscula/acento,
    "+ Registrar" abre `OutraVacinaModal` com o nome). Na visão Por situação e na busca, continua a lista.
  - Ideia descartada pelo usuário: "Marcar várias" com doses de campanha (os cartões já resolvem).
- **1.20.25 + 1.21.0 publicadas em 2026-12-07** nos 3 (`4e2f0f5`); **1.21.1 + 1.21.2 publicadas em 2026-12-08** nos 3
  (`30556a8`), validadas pelo usuário 2026-12-14:
  - **Gestação, "Quem está grávida?" (1.21.1):** a prima do usuário pôs a data prevista do parto como a data de
    nascimento dela, ficou com "menos de 10 anos" e sumiu da lista sem explicação (Salvar desligado). Agora quem fica
    de fora aparece com o motivo (`motivoForaDaGestacao`/`foraDaGestacao` em `utils/saude.js`: data no futuro, idade,
    sexo masculino, arquivado — este só se, fora isso, apareceria) e um **Corrigir** que abre a `EditarMembroModal`
    desenhada DENTRO da `GestacaoModal` (via `children`; as datas da gestação não se perdem). Com candidatas, a lista
    fica atrás de "Não achou quem está grávida?".
  - **Data de nascimento no futuro recusada (1.21.1)** — `nascimentoNoFuturo` + `AVISO_NASCIMENTO_FUTURO`: primeiro
    acesso da Saúde ("Continuar" desligado), Ficha ("Salvar" desligado) e Editar membro (não grava).
  - **Aviso no primeiro acesso vindo da Gestação (1.21.2):** `ConfigurarSaude` com `vindoDaGestacao` mostra que ali vai
    o dia em que cada um nasceu, inclusive a gestante.
- **Estado de cada um (1.21.3, PUBLICADA 2026-12-10 nos 3 junto com a 1.21.4; "Mudar", Ficha e Conta ok pelo usuário 2026-12-11 — "Todos moram em X?" não testado, estado já respondido):** o usuário não achou onde mudar o estado (só
  aparecia num card da aba Vacinas). Agora: linha "Campanhas de vacinação: X · Mudar" na tela da Saúde (com quem mora
  em outro estado), "Estado da família" no Menu → Conta, linha "Estado onde mora" na Ficha (não no "Mostrar ficha") e
  no fim da aba Vacinas (o card grande do topo saiu). Pergunta única para quem já usava (`dicasVistas`
  `perguntarEstado`, conta ao abrir — "Agora não" também), com **"Todos da família moram em X?"** (decisão do usuário:
  pode haver membros em estados diferentes) → `fichasSaude/{id}.uf`. Escolher para alguém o mesmo estado da família
  não cria estado próprio (`ufParaFicha`: acompanha a família). Mudar o estado da família (tela da Saúde, Conta)
  pergunta a quem tem estado próprio "continua lá ou vai junto?" ("continua" marcado; `quemPerguntarAoMudar`/
  `mudancasAoMudarFamilia`). Lembrete (`estadoPendente`, só quem nunca respondeu): bolinha na linha da Saúde e
  "Falta responder" na Ficha — não nos cards dos membros nem no card da tela inicial (decisão do usuário).
  Ver `ARQUITETURA.md` (Saúde, Estado onde mora).
  **1.21.6 (PUBLICADA 2026-12-11 nos 3, `1233da1`, VALIDADA pelo usuário 2026-12-14 — escolha do usuário):** Ficha mostra só o nome do estado ("o da família" saiu); quem mora em
  outro estado ganha "· diferente da família". Menu → Conta lista quem mora em outro estado ("Cecília: Maranhão").
  Usuário validou "continua lá ou vai junto?" pela tela da Saúde (filha no MA).
- **Radar:** grupos especiais de vacinação e Dengue Butantan-DV (ROADMAP).

**🐞 Cartões: 1ª parcela um mês adiantada (1.21.4, PUBLICADA 2026-12-10 nos 3, `ea162f4`, VALIDADA pelo usuário 2026-12-11) — prioridade alta.**
Achado pelo usuário: cartão que fecha 26 e vence 3, compra de 20/10 → 1ª parcela gravada em 03/10 (antes da compra).
O cálculo (`useCartoes.addCartao`) só olhava compra antes/depois do fechamento e não somava o mês quando o vencimento
cai no mês seguinte ao fechamento (vencimento ≤ fechamento). Afeta toda compra em cartão cadastrado assim; cartão sem
cadastro (estimativa vencimento − 7) errava só nas compras entre o fechamento estimado e o fim do mês. Agora
`mesesAteOPrimeiroVencimento` (`utils/datasMensais.js`, testado). Regra do usuário: compra NO dia do fechamento vai para
a fatura seguinte (como na maioria dos bancos). **Passo 2 (opção B do usuário):** correção única das compras já
gravadas (`utils/corrigirVencimentosCartao.js` — `planoDeCorrecao`, testado; `hooks/useCorrecaoVencimentoCartao.js`,
chamado na `InicioScreen`; marca `correcoesFeitas: ['vencimentoCartao']` no perfil; sem internet tenta de novo). Só
mexe na compra cuja 1ª parcela está onde a regra antiga a poria; o **"pago" fica no mês** (a pessoa pagou a fatura
daquele mês); compra com parcela adiantada ou com pagamento num mês que sairia fica de fora e vai para "confira à
mão" no aviso único.
**1.21.5 (PUBLICADA 2026-12-10 nos 3, `6da4a53`; aviso, sino e "Ver a compra" VALIDADOS pelo usuário em 2026-12-11; resto validado em 2026-12-14; pedido do usuário):** "Datas corrigidas" na Linha do Tempo da compra (`acao: 'datas_corrigidas'`,
`eventoDaCorrecao`); **coleção nova `users/{uid}/avisos`** (`hooks/useAvisos.js`; id fixo por compra; entra na exclusão
de conta) com seção "Compras no cartão" na Central de Avisos (`ItemAvisoCartao`: "Entendi"/"Deixar como está" apaga,
"Ver a compra" abre o `ModalHistoricoParcelas`) e conta no sino (`CabecalhoUsuario`). Quem já tinha corrigido na
1.21.4 passa uma vez pela reconstrução (`reconstruirCorrecao`: compra criada antes de 10/12/2026 cuja 1ª parcela está na
regra nova e a antiga daria outro mês; flag `vencimentoCartaoRegistro`). "Outro cartão" sugere "Cadastrar este cartão"
(`CartaoSelect` → `FormularioCartaoModal` com o nome; salvo, já fica escolhido).
- **Lembretes (1.22.0, ✅ validada 2026-12-15, `37a0ec3` — fase 2 da Saúde, proposta aprovada pelo usuário):**
  notificações locais das consultas e exames (véspera 19h + 2 h antes; sem hora: véspera + dia 8h; texto com
  especialidade, nome e local — decisão do usuário: não precisa ser discreto). Permissão pedida ao salvar a primeira
  consulta futura; chave única no Menu → Notificações (por aparelho). Toque abre a consulta. Ver `ARQUITETURA.md`
  seção 24. Não exige APK novo (`expo-notifications` no APK desde a 1.11.6). Testar no APK e no iPhone (Expo Go).
- **Saúde no sino (1.22.1, ✅ validada, `c20e997` — pedido do usuário: "não vi o lembrete dentro do app"):** seção
  "Saúde: hoje e amanhã" na Central de Avisos (tocar abre a consulta); só as de hoje contam no número do sino
  (decisões do usuário). `LembretesContext` passou a ser o dono das consultas no nível do app (substitui
  `components/Lembretes.js`). Aproveitado: a lista de estilos própria da `CentralAvisosScreen` foi para o
  `globalStyles` (`tituloSecaoAvisos`). Bolinha no ícone do Android: comportamento do sistema, usuário achou certo.
- **Horários configuráveis (aprovado em 2026-12-15, decisão do usuário: os dois juntos, salvo na conta):**
  1.22.2 (✅ validada, `b151d71`; junto: título da seção do sino virou só "Saúde") = padrão da conta no Menu → Notificações (listas "com hora"/"sem hora", + Adicionar, Voltar ao padrão, máx.
  5; no perfil); 1.22.3 (✅ validada 2026-12-19) = exceção por consulta no formulário
  (`item.lembretes`, `EditorDeAvisos` desenhado dentro do formulário).
- **Lembretes de contas (1.22.4, ✅ validada 2026-12-19, `8d58c99` — pedido do usuário):** gastos, faturas (por
  cartão) e empréstimos não pagos; um aviso por dia, sem valor; padrão no dia às 9h, editável no Menu → Notificações
  ("Contas a pagar", `users/{uid}.lembretesContas`); toque abre a Central. Limite dividido 40 Saúde + 20 contas.
  **Depois (decisão do usuário):** aviso de contas atrasadas. 1.22.3 + 1.22.4 publicadas juntas (pedido do usuário).
- **Lembretes de vacinas (1.22.5, ✅ validada 2026-12-21, `daf78e0` — decisões do usuário 2026-12-19):** família toda; dose
  chegando 1 mês e 1 semana antes; atrasadas a cada 15 dias (adulto sem registro não é atrasado); início da campanha
  da gripe; particular só no sino, uma vez ("Ok, entendi"); tudo configurável no Menu → Notificações → Vacinas
  (`users/{uid}.lembretesVacinas`). Seção "Vacinas" na Central. Limite: 30 consultas + 15 contas + 15 vacinas.
  Falta a campanha de 2027 das demais regiões em `CAMPANHAS_BR` (sem ela, não há aviso de início).
- **Remédios com horário (1.23.0, ✅ validada 2026-12-21, `cfa1feb` — decisões do usuário 2026-12-19):** aba Remédios
  (Consultas · Vacinas · Remédios · Ficha); cadastro com dose, de N em N horas (app sugere horários), por N dias ou
  contínuo; "Comecei" marca o início (seguir/manter se a hora não bate); avisos por dose com "Tomei"/"Lembrar em 15
  min"; segundo aviso 15 min depois se não marcada; marcar depois com a hora real; "Pulei"; nome no aviso opcional
  (padrão mostrar); "Como foi?" e Ficha antiga alimentam a aba; Ficha mostra os em uso. Limite: 20 consultas + 10
  contas + 10 vacinas + 24 remédios. Ver `ARQUITETURA.md` seção 25.
  1.23.1 (✅ validada 2026-12-21, `21857e2` — correções do usuário): "Tomou/Pulou/Começou" para quem não é o dono
  da conta (também no botão do aviso, categoria `remedioOutro`), "Horário" no uma vez por dia, títulos visíveis no tema escuro.
  1.23.3 (PUBLICADA 2026-12-22 nos 3, `eeda646`, a testar — decisões do usuário 2026-12-22): semana de domingo a sábado no
  lugar de "Hoje" (quadradinho verde = tudo marcado, laranja = dose sem marcar, pontinho = dose por vir); tocar num
  dia mostra as doses dele (inclui remédios que já terminaram/pararam, nos dias em que estavam em uso): passado =
  marcar depois, futuro = só ver ("meu remédio acaba no domingo"); setinhas até 90 dias para trás (o tempo que as
  marcações ficam guardadas) e para a frente, "Hoje" para voltar; "Tomei" rápido em dia passado marca no horário
  previsto; na janela da dose, dia passado troca "Tomei agora" por "Tomei às <horário previsto>". Bolinha laranja na
  aba com dose dos últimos 7 dias sem marcar (`temDoseSemMarcar`). Cartão: "Até sáb, 26/12 às 06:00" (última dose).
  Conserto: "Comecei" fora dos horários + manter horários dava 1 dose a mais — agora grava
  `primeiraForaDoHorario: true` e `fimDoTratamento` recua para antes da última prevista (remédios antigos sem o
  campo ficam como eram). Regras: `dosesDoDia`/`resumoDoDia`/`diaNoAlcance`/`ultimaDose` em `utils/remedios.js`.
  1.23.4 (PUBLICADA 2026-12-22 nos 3 junto com 1.23.5 e 1.23.6, `c58db28`, a testar — pedido do usuário 2026-12-22): fim do tratamento contado em DOSES
  a partir da 1ª (`totalDeDoses` = dias × horários por dia; `fimDoTratamento` = 1 min depois da última; a 1ª fora
  do horário conta como uma), o remédio vai para o Histórico logo depois da última dose; cartão "10 doses · até
  qui, 24/12 às 09:00"; cadastro mostra "= 10 doses" e "Já estou tomando" pede a hora da 1ª dose (mesma regra do
  "Comecei", via `dadosDoComeco`; contínuo continua meia-noite); bolinha laranja também no cartão da pessoa na
  SaudeScreen (`temDoseSemMarcar`, useRemedios na tela).
  1.23.5 (junto com a 1.23.4, 2026-12-22, a testar): "Dose 3 de 10" na linha de cada dose (`numeroDaDose`, conta a 1ª
  mesmo fora do horário); "Já estou tomando" marca como tomadas, no horário previsto, as doses que já passaram
  (`tomadasAteAgora`, só dentro dos 90 dias guardados).
  1.23.6 (PUBLICADA 2026-12-22 nos 3, `c58db28`, a testar — itens A–E aprovados pelo usuário): aviso da última dose
  ("Última dose do tratamento", também no segundo aviso; `ehUltimaDose`) e "(última)" na lista; resumo no Histórico
  ("Tomou 9 de 10 doses · 1 pulada · 1 sem marcar", `resumoDoTratamento`); mudar horários no meio vale só dali em
  diante (`horariosAntes: [{ate, horarios}]`, `horariosEm`, decisão do usuário 2026-12-22); remédios antigos (sem
  `primeiraForaDoHorario`) deduzem a 1ª fora do horário (`primeiraForaDoHorario(r)`: hora ≠ horário, ≠ 00:00, sem
  dose tomada nessa hora); seção Remédios na Central de Avisos (`remediosDoSino`, `ItemAvisoRemedio`, não conta no
  número do sino).
- **1.23.7 (PUBLICADA 2026-12-22 nos 3, `061f99b`, a testar — decisões do usuário 2026-12-22: sino "1b", Paguei "2a"):** número do sino soma as
  contas não pagas vencidas (mês atual + 2 anteriores) ou que vencem hoje (`contasDoSino`, entradas não contam);
  botão "Paguei" (categoria `conta`, `ACAO_PAGUEI`) só no aviso de UMA conta já salva (`dados.conta = {tipo, id}`;
  fatura com várias compras = sem botão), marca pelo mesmo `toggleStatus` da Central e só se ainda não paga;
  "Vencidos" da Central inclui entradas não recebidas dos 2 meses anteriores — via `useEntradas(..., {somenteLeitura:
  true})`, porque o `useEntradas` normal recalcula e GRAVA gastos em porcentagem do mês; Vacinas: "Tomou"/"Não
  tomou" para quem não é o dono da conta (`VacinaDoseModal` `proprio`).
- **1.23.8 (PUBLICADA 2026-12-22 nos 3, `cef3469`, VALIDADA pelo usuário 2026-12-22 — bug relatado pelo usuário, remédio do Bruno):** de 12/12 h
  começando às 22:30 o campo mostrava `horarios[0]` (10:30, ordem do dia) e o "Já estou tomando" pré-preenchia a 1ª
  dose com ele → início de manhã. Agora o form guarda `primeiro` e o doc `primeiroHorario` (`primeiroHorarioDe`),
  rótulo "Começando às", trocar o intervalo mantém o começo; "Comecei" seguindo a hora grava o novo
  `primeiroHorario`. Novo "Corrigir 1ª dose" no cartão do remédio começado (`dadosDaCorrecao`: refaz o início pela
  regra do "Comecei", tira marcações de antes; se o novo começo é anterior, marca as doses entre os dois).
- **Contas atrasadas (1.23.2, PUBLICADA 2026-12-21 nos 3, `5231236`, a testar — decisões do usuário 2026-12-21):** um aviso juntando as não pagas (sem
  valor, mesmo texto desde o 1º dia), no dia seguinte ao vencimento e depois toda semana (todo dia / 3 / 7 / não
  lembrar, no card Contas a pagar do Menu → Notificações, `users/{uid}.lembretesContasAtrasadas`); só vencidas há até
  60 dias; "Vencidos" da Central passa a mostrar também os 2 meses anteriores (opção "A + sino"). Ver `ARQUITETURA.md` seção 24.
- **Próximas entregas:** com o Blaze (depois da fase 1), leitura do cartão de
  vacina por foto/PDF e anexos. A ficha (sangue, alergias, remédios contínuos) já existe desde a 1.19.1. Ver `ROADMAP.md`.

## 5.7 Módulo Hábitos (🚧 1.24.0, PUBLICADA 2026-12-22 nos 3, `db87e8c`, para todos — a testar)

Decisões do usuário (2026-12-22): só o usuário principal (sem membros), para todos (fora do `EM_TESTE`), abre na
Semana. Coleção `users/{uid}/habitos` (regra genérica de subcoleções; entra na exclusão de conta).
- **Tipos:** sim/não, quantidade (meta + unidade), tempo (min), intensidade (níveis próprios + tipos de treino
  "Treino A/B/C", tempo opcional) e parar (o "Escorreguei" zera a Chama, a % do mês continua). Modelos prontos
  abrem o formulário preenchido (nada é criado sozinho).
- **Frequência:** todo dia / dias da semana / X por semana (Chama em semanas). Período do dia agrupa a lista.
- **Chama** (nome escolhido pelo usuário) = dias/semanas seguidos; marcos 7/30/100/365 dias ou 4/12/26/52 semanas,
  comemorados num cartão na própria tela (não é janela, por causa do iPhone) e guardados em `marcosVistos`.
- **Pausa rígida:** nunca para trás, até 14 dias por vez e 30 por ano por hábito, motivo obrigatório; "Pausar
  todos" (qualquer motivo). Dias pausados aparecem e congelam a Chama.
- **Arquivar/retomar:** "Retomar de onde parei" (o tempo fora não quebra a Chama, `foraDoAr`) ou "Começar do zero"
  (hábito novo). Criar um com o mesmo nome de um arquivado pergunta qual dos dois.
- **Roda do mês** com os nomes discretos e "Compartilhar a roda" como imagem (svg `toDataURL` + `expo-file-system`
  + `expo-sharing`, já no APK — a etiqueta `b504d4d0` não mudou).
- **Avisos:** no horário de cada hábito (hoje + 2 dias; X/semana só enquanto falta), botões "Feito" / "+1" / "Fiz a
  meta"; resumo do fim do dia (padrão 21:00, `users/{uid}.lembretesHabitos`, Menu → Notificações). Os 64 avisos do
  iPhone foram redivididos: saúde 16, contas 10, vacinas 8, remédios 20, hábitos 10.
- **Junto:** conserto do vermelho do "excluir" aparecendo atrás do item marcado no Mercado e nas Malas.
- **1.24.1 (PUBLICADA 2026-12-23 nos 3, `c32c639`, a testar):** hábito com fim (`fim`: por dias → `ate`, ou
  propósito com texto); por data o app pergunta "Concluiu?" (Concluí / Estender) quando passa o último dia; propósito
  tem "Concluir" no detalhe. Concluído = `concluidoEm` + `arquivadoEm` (sai da lista e dos avisos), lista própria
  Concluídos (resumo + "Fazer de novo"), separada dos Arquivados. Só hábitos com fim são concluídos (decisão do usuário).
  No formulário: "Somar" → "Adicionar"; variações atrás da chave "Tem variações?".
- **1.25.4 (PUBLICADA 2026-12-31 nos 3, f3fc3a3, a testar):** escanear dentro do item do Mercado (prévia https://claude.ai/artifact/F8DZr9NoTDn7ty4DumToez): ícone ao lado do nome no `ItemCompraModal` (cinza / verde com ✓), câmera e resposta DENTRO da janela (`CameraDeCodigo` extraída do `LeitorCodigoModal`): bateu (vincular usando o nome lido ou mantendo o seu), parece outro produto (`codigoBateComItem`), código repetido em outro item, produto novo (pede o nome completo). Base compartilhada passa a receber TODO código vinculado (ícone ou leitor do topo), com o nome mais completo conhecido (`produtoParaBaseCompartilhada`: o do item se tiver 2+ palavras, senão o da busca, senão nada); apelido curto fica só no catálogo pessoal. Regras do Firestore sem mudança (create-only). Para depois: melhorar nome já cadastrado e contar confirmações (mexem nas regras).
- **1.25.3 (PUBLICADA 2026-12-30 nos 3, 7c62dad, a testar):** de quem é cada lançamento (prévia https://claude.ai/artifact/6eRT91mrC2qnqoXMnyfrak): Entradas com rostinho no lugar do ícone + "Por data / Por pessoa" (lembrado em `financas.entradas.visao`, bloco "Sem cadastro"); Cartão com rostinho só para membros (cards e aba Por Cartão) + aba "Por pessoa"; Resumo → Cartões sempre por pessoa (total + aguardando, "Sem nome" para compra antiga sem comprador). Regra em `utils/porPessoa.js` (testes), visual em `components/CabecalhoPessoa.js`; `TelaPadrao` ganhou `renderIconeItem` e `grupos`.
- **1.25.2 (PUBLICADA 2026-12-23 nos 3, `1e1c07e`, VALIDADA):** títulos das seções centralizados e mais perto do cabeçalho (rolagem com `paddingTop: 2`) no Mercado/Malas/Saúde (teste visual pedido pelo usuário; voltar é tirar o `textCenter`).
- **1.25.1 (PUBLICADA 2026-12-23 nos 3, `7fb4e34`, a testar):** espaço entre o cabeçalho e o 1º título no Mercado/Malas/Saúde (`inicioSecaoTitulo` com `marginTop: 0` quando é o primeiro). + **guardião único dos membros** (`MembrosProvider` em `hooks/useMembros.js`, no `App.js`; `useMembros()` com a mesma cara; troca de conta zera e volta a carregando). Ver `ARQUITETURA.md` (seção dos Membros).
- **1.25.0 (PUBLICADA 2026-12-23 nos 3, `4f90e3d`, VALIDADA):** cabeçalho único em todas as telas da pilha, com 2 tipos (padrão dos apps grandes): **principal** (‹⌂ + nome + botões do módulo + 🔔 ⚙️, o mesmo `CabecalhoUsuario` de Finanças) e **interna** (‹ + título + botões da tela, sem 🔔 ⚙️). Desenhado por nós (`header: CabecalhoDaTela`), não pelo nativo — resolve a bolinha do 🔔 cortada da 1.24.4. Cômodo, Mala e Lista: editar/excluir no botão quadrado. Título já com o nome ao abrir (`nome` vai nos parâmetros da navegação). Ver `ARQUITETURA.md` seção 27. Também: título vazio enquanto carrega no membro da Saúde/Medidas/Desenvolvimento; Expo Go Android não carrega `expo-notifications` (faltava ExpoTopicSubscriptionModule, tela vermelha ao abrir). Próxima: atualizar para o SDK 59 (o Expo Go novo só abre SDK 59 — risco para quem testa no iPhone).
- **1.24.4 (PUBLICADA 2026-12-23 nos 3, `bd3d5a4`, a testar):** cabeçalho no padrão do app em todos os módulos (pedido do usuário):
  `components/CabecalhoDoModulo.js` (`opcoesDoModulo`, `BotaoInicio` ‹⌂, `BotaoVoltar` ‹, `DireitaDoModulo` com
  `IconesDoCabecalho modulo` = 🔔 ⚙️ do CabecalhoUsuario); `screenOptions` do MainStack: fundo da tela, sem linha, título à
  esquerda, voltar quadrado em toda tela de dentro. "Limpeza e organização" virou "Limpeza" no topo (espaço).
- **1.24.3 (PUBLICADA 2026-12-23 nos 3, `0fc93e1`, a testar):** começo retroativo — "Quando começou?" (SeletorData, sem limite prático: 40
  anos), na edição só para trás (`inicioOriginal`); no passado o formulário pede "Cumpri todos os dias" / "Vou marcar um
  por um" (`preencher`, na própria tela — sem aviso por cima de aviso); `registrosRetroativos` preenche com
  `registroCumprido` do tipo (pula marcados, pausas, folgas; X/semana = primeiros X dias); `dadosDaEdicao`. Setinhas da
  semana voltam até o hábito mais antigo.
- **1.24.2 (PUBLICADA 2026-12-23 nos 3, `1646658`, a testar):** estender (relógio segue depois da meta até "Terminei"; esqueceu 12 h além = vale o planejado; +2/+4/+8 h grava `meta` no registro), "Terminei em outro horário"/"Ajustar início" (`erroDoHorario`, início muda o dia do registro), tela grande `JejumScreen` (rota `Jejum`; abre ao tocar no jejum em andamento, pelo aviso "Jejum completo!" e pelo "Abrir o cronômetro" do detalhe). tipo `jejum` ("Jejum / Propósito", ficar um tempo sem algo) + modelo.
  `jejum: { modo: 'dia' | 'horas', horas | null }`. Dia inteiro: confirma (aviso no horário do lembrete, padrão 21:00,
  botões Consegui / Quebrei o jejum). Horas: "Comecei" guarda `inicio` (ms; conta pelo relógio, app fechado ok); com tempo
  marcado conta sozinho ao completar + aviso "Jejum completo!" (prioridade nos 10 avisos) e "Quebrei"; sem tempo,
  "Terminei" guarda `fim`; detalhe mostra o maior jejum. Passou da meia-noite: conta no dia em que começou; aviso da hora
  de começar com botão "Comecei". Período do dia atrás de "Tem um horário do dia?"; exemplos nas variações.
- **Testes:** `utils/__tests__/habitos.test.js` (Chama por dia e semana, % do mês, dia cumprido por tipo, folga,
  escorregão, pausa, retomar, dias do lembrete, soma dos limites ≤ 64).

## 5.6 Abertura animada (✅ 1.20.21–1.20.24, 2026-12-02, validada pelo usuário no APK)

- **O que é:** ao abrir o app, as 4 formas do ícone começam em pedaços espalhados; cores diferentes se repelem, as iguais
  se juntam uma cor por vez (em ondas), os módulos brigam e no fim encaixam no desenho do ícone, com um anel no encaixe.
  Escolhida pelo usuário entre 9 prévias (versão **F**, "debate em ondas"); as outras estão em
  `docs/previas/abertura-organize-u.html` (também como Artifact privado) para trocar um dia, se quiser.
- **Código:** `src/utils/aberturaAnimada.js` faz a conta inteira antes de animar (física com semente, 150 quadros por
  peça; testes em `aberturaAnimada.test.js` — termina sempre com uma peça por cor no lugar, sem NaN e sem salto de
  rotação). `src/components/AberturaAnimada.js` só toca os quadros com `react-native-reanimated` (um valor
  `progresso`, transform por peça). Cores `colors.logo*`; estilos `abertura*` no `globalStyles`.
- **Encaixe com o app (`App.js`):** o `AppContent` só é montado quando as formas terminam (`aoTerminar`), e a tela da
  abertura some depois que ele montou (`appMontado`), com o ícone parado 500 ms. **Armadilha:** montar o app por baixo
  durante a animação travava a tela do celular e a animação "pulava" para o fim — o app aparecia com as formas ainda
  brigando (1.20.22 e 1.20.23 não resolveram; 1.20.24 sim). Segurança: a abertura some sozinha 4 s depois do tempo
  normal e o app monta em 8 s de qualquer jeito.
- **Comportamento:** um toque pula; com "reduzir movimento" no celular, não anima; erro na conta → app abre normal.
  A abertura nativa ficou só com o fundo escuro (`assets/abertura-vazia.png`), o que exigiu o APK 1.20.21 (seção 5.3).

## 6. Pendências técnicas (arquitetura/dívida)

Ver `ARQUITETURA.md` para o mapeamento completo de pastas/fluxos. Resumo das maiores dívidas:
- Duplicação de padrão CRUD+listener entre os hooks de dados (sem hook genérico compartilhado).
- "God components": `ModalCriacao.js` (837 linhas), `GerenciarModelosModal.js` (752), `SaidasScreen.js` (671), `TelaPadrao.js` (610), `ModalDetalhes.js` (513) — todos misturando lógica de negócio, validação e apresentação.
- `ModalCriacao.js` e `ModalEdicao.js` reimplementam os mesmos 5 tipos de formulário de formas diferentes (risco de campos divergirem entre criar e editar).
- `globalStyles.js` (1360 linhas) é dependência de 39 arquivos — qualquer mudança tem risco de efeito colateral amplo.
- `TelaPadrao.js` tem uma função inteira (`renderModalDetailsContent`) definida mas **nunca chamada** — código morto, o modal de detalhes exibido de fato é o `ModalDetalhes.js` importado. Encontrado em 2026-07-25 investigando o indicador "Progresso"; não removido (fora do escopo pedido), candidato a limpeza futura.
- **Pasta `android/` (projeto nativo) commitada por engano no Sprint 6** (`b456b11`, 2026-08-04) e nunca removida. Isso faz as ferramentas do Expo tratarem o projeto como *bare workflow*, o que bloqueia usar `runtimeVersion: {"policy": "sdkVersion"}` no `app.json` — teve que virar um valor fixo (`"exposdk:57.0.0"`, ver seção 19.1), que precisa ser lembrado manualmente em cada upgrade futuro de SDK. Não removida agora porque apagar uma pasta versionada é uma decisão maior (confirmar que ninguém depende de código nativo customizado ali dentro antes) — mas resolveria a causa raiz do problema do `runtimeVersion`.

### Backlog arquitetural — riscos residuais aceitos conscientemente (autenticação, 2026-07-24)

Registrado durante a revisão da Sprint 1, para não implementar agora, mas não esquecer:

- **Conta órfã em caso de falha entre `createUserWithEmailAndPassword` e `batch.commit()`**: se a rede cair, o app for encerrado, ou o Firestore falhar transitoriamente nesse intervalo, a conta de autenticação existe sem perfil/reserva de CPF. Recuperação parcial e orgânica já existe (login recria um perfil mínimo via `criarUserProfileSeNaoExistir`), mas perde `documento`/`apelido`/`tipoDocumento` originais. Resolução completa exigiria uma Cloud Function com rollback — infraestrutura fora do escopo atual.
- **Ciclo de vida de `documentosCadastrados` na exclusão de conta**: hoje não existe fluxo de exclusão de conta no app. Quando existir, decidir entre: (A) apagar a reserva junto (exige mudar a regra `delete`), (B) nunca apagar (simples, mas usuário não recadastra com o mesmo CPF), (C) marcar como liberada em vez de apagar (recomendado, mas exige mecanismo confiável de "quem pode liberar o quê"), (D) delegar a uma Cloud Function. Ver `ARQUITETURA.md` para a comparação completa.

### Backlog — varredura de manipulação de valores monetários (2026-07-24, fora do escopo da Sprint 1)

Varredura completa do app em busca de parse/formatação/cálculo de dinheiro fora dos hooks já corrigidos no A2. Achados classificados (impacto/risco/prioridade), para decidir em sprints futuras:

| # | Achado | Prioridade |
|---|---|---|
| 1 | ~~5 implementações paralelas de parse/formatação de moeda~~ — a de `GerenciarModelosModal.js` (`formatarMoeda`/`desformatarMoeda`, usada na *edição* do campo "Valor") foi eliminada em 2026-08-05 (ver seção 13, `CampoMonetario.js`). Seguem de pé, fora do escopo dessa correção (formatação de *exibição*, não de edição): `formatarValor.js`, `EstatisticasComponent.js`, `SaidasScreen.js`, `VisibilityContext.js` (esta última a mais usada no app) | 🟠 Alta → Média |
| 2 | ~~Bug "vírgula sem tratar milhar" ativo em `MovimentacaoInvestModal.js`~~ ✅ Já estava corrigido desde 2026-07-25 (ver seção 5) — esta linha só não tinha sido riscada quando o fix aconteceu | — |
| 3 | ~~Divisão de parcelas sem arredondamento (`dividirValorIgualmente`)~~ ✅ Corrigido (2026-08-06, ver seção 5 e `ARQUITETURA.md` seção 20). Segue de pé, à parte, um caso bem mais restrito: `GastoCartaoCard.js`/`TelaPadrao.js` reconstroem o total como `valor × totalParcelas` só quando `valorTotal` não existe no documento (dado legado, de antes desse campo existir) — aproximação, não afeta nenhuma compra criada com o código atual | 🟢 Baixa (só dado legado) |
| 2b | ~~Mesmo bug de vírgula, em código hoje inativo~~ ✅ Reverificado em 2026-08-06 — `GerenciarModelosModal.js` migrou por completo para `CampoMonetario` (nenhum resquício); `ModalEdicao.js`/`InvestimentosScreen.js` ainda têm a linha de fallback, mas confirmada código morto (ver seção 5) | — |
| 4 | Somas/percentuais financeiros recalculados de forma independente em 6+ telas/componentes (`ResumoMensal.js`, `EstatisticasComponent.js`, `SaidasScreen.js`, `SecaoEntradas.js`, `ModalDetalhes.js`, `ModalHistoricoParcelas.js`) | 🟡 Média |
| 5 | `ResumoMensal.js` soma valores sem conversão numérica defensiva (`entrada.valor \|\| 0` sem `Number()`/`parseBRL`) | 🟡 Média |
| 6 | ~~3 implementações independentes do mesmo cálculo de progresso de investimento~~ ✅ Já estava corrigido desde a Sprint 4 (`src/utils/metas.js`, `calcularProgressoMeta`/`corProgressoMeta`) — reverificado em 2026-08-06: `SecaoInvestimentos.js`, `TelaPadrao.js` e `DetalhesInvestimentoModal.js` já importam a mesma função; esta linha só nunca tinha sido riscada | — |

### Backlog — achados da auditoria de composição de telas não resolvidos (2026-08-06)

Da auditoria que originou a Sprint de Saneamento (seção 17) — três achados registrados como
dívida técnica estruturada (problema, motivo da decisão, impacto, gatilho de revisão) em
`ARQUITETURA.md` seção 19.7, não apenas citados aqui:

| # | Achado | Impacto | Revisitar quando |
|---|---|---|---|
| P5 | Convenção de callback inconsistente entre modais (`aoFechar`/`aoSalvar` vs `onClose`, misturados na mesma lista de props em `EditarMembroModal`/`AvatarEditor`) | 🟢 Baixo | Ao criar um padrão de modal novo (Modo Família, Empresa, Web) |
| P6 | 4 famílias de composição de tela coexistindo sem critério documentado de quando usar qual | 🟢 Baixo, crescente | Antes da primeira tela nova do Modo Família ou da versão Web |
| P7 | `TelaPadrao.js` acumulando casca visual + posse dos 3 modais de CRUD + props mortas (`renderCustomItem`, `refreshing`) | 🟡 Médio | Quando uma tela de transação precisar de um comportamento de modal genuinamente diferente do que `TelaPadrao` força hoje |

### Backlog — Sprint de Qualidade (futura, sem data definida)

Registrado em 2026-07-28, por decisão explícita do usuário: o produto ainda está em fase de evolução rápida e vai continuar recebendo mudanças estruturais nas próximas sprints — investir em qualidade agora tende a exigir retrabalho. Quando a arquitetura e os principais fluxos estiverem mais estabilizados, dedicar uma sprint específica para:
- Infraestrutura de testes automatizados (nenhuma existe hoje — nem `jest` no `package.json`). Primeira candidata natural: `normalizarEventos()` (`src/utils/eventosFinanceiros.js`), por ser lógica pura já isolada especificamente para ser testável (ver `SPRINT3_DISCOVERY.md`).
- Revisão da dívida técnica já mapeada nesta seção (duplicação de CRUD+listener, "god components", `ModalCriacao`/`ModalEdicao` duplicando os 5 formulários, etc.).
- Limpeza de código morto já identificada (seção 4).
- Reavaliação geral dos riscos de prioridade 🟡/🟢 ainda em aberto nas seções 5 e 6.

### Backlog — Estilos e temas (levantamento de 2026-10-13)
- Regra para código novo registrada no `CLAUDE.md` (seção "Estilos e cores").
- ✅ **Cores escritas à mão eliminadas** (2026-10-13/14, lotes 0 a 3, ~160 cores em ~46 arquivos):
  toda cor vem de `colors`. Decisões do usuário: vermelhos unificados no `#EF5350`; azul forte
  `#2196F3` → principal; azul médio `#42A5F5` mantido (gráficos/ícones); verdes `#4CAF50`/`#66BB6A`
  → `#81C784` (balance); escala do medidor de senha mantida (Forte = verde-claro, Excelente = verde
  intenso); branco sobre fundo colorido com nome próprio (`textOnColor`, para o tema claro).
- ✅ **Nomes padronizados em inglês e repetições removidas** (2026-10-14): `entrada`/`gasto` →
  `income`/`expense`, `warning` (roxo de antecipação/desconto) → `earlyPayment`, `chart*`/`icon*` →
  `decorative*`, `paid`/`progressFill` → `primary`, `tabIcon` → `inactiveIcon`; `fundoCard` removido;
  `border` (`#161616`, quase invisível) unificado em `borderLight` (`#333333`) — bordas da base de
  cálculo, da lista de investimentos e do "aguardando" do gráfico de entradas ficam visíveis.
  Mantidos separados por função (mesmo valor por coincidência): `primary`×`income`,
  `textPrimary`×`textOnColor`, `borderLight`×`owlEye`×`cardFallback`. Guardião ganhou a checagem
  "todo `colors.<nome>` existe", que achou 3 bugs antigos: `colors.surface`/`colors.card` (caixas da
  base de cálculo e faixa "Valor Total / Valor da Parcela" de empréstimo/cartão, sem fundo) →
  `surface` `#303030` (o botão "Selecionar Entradas", dentro da caixa, usa `cardBackground` para contrastar);
  `colors.success` ("Desconto Aplicado") → `earlyPayment` (roxo, como o resto do desconto).
  Paletas de escolha de cartão/categoria movidas para `colors.js`. **Teste guardião**
  (`src/__tests__/coresCentralizadas.test.js`): falha com cor escrita à mão fora de `colors.js`
  ou com `colors.` usado sem import. Exceções permanentes: `utils/avatar.js`,
  `utils/categoriasPadrao.js` (dado). Código comentado ficou de fora (limpeza separada).
- **Fase 2 — lote A ✅ (2026-10-16, faxina do `globalStyles`, sem mudança visual)**: 32 estilos sem uso e 1
  definição duplicada (`datePickerRow`) removidos; `modalMetaText` unificado em `textSecondary`; arquivo
  reorganizado em 15 seções com índice e indentação uniforme (1355 → 1082 linhas). Prova: foto dos
  valores finais antes/depois — 0 diferenças nos 160 estilos em uso, simulando Android e iOS. Guardião
  novo `src/__tests__/globalStylesConsistente.test.js` (nada duplicado, nada sem uso, nenhum nome usado
  inexistente).
- **Fase 2 — lote B2 ✅ (2026-10-17, estilos escritos direto e repetidos → `globalStyles`, sem mudança
  visual)**: 81 trocas em 33 arquivos. B2.1 — 13 viraram estilos que já existiam com os mesmos valores
  (`saveButtonText`, `textSecondary`). B2.2 — nomes novos: `bottomSheetModal` (`style` do modal colado na
  base, 16×), `errorText`, `helperText`, `linkText`, `authLogoContainer`/`authLogo`, e o card de
  Aceitar/Recusar (`itemCard`, `itemCardTitle`, `itemCardSubtitle`, `smallButton`, `smallButtonText`,
  `smallButtonGhost`, `smallButtonDangerText`). Prova: os 15 conjuntos de valores trocados são idênticos
  aos definidos. Ficou de fora de propósito: arranjos de layout (linha centralizada, `flex: 1`), que o
  CLAUDE.md permite escrever direto, e variações que mudariam a aparência (erro 13/`marginTop: 4` em 3
  lugares). **Teste manual pendente**: card de Aceitar/Recusar (Central de Avisos) e tela de Conexões —
  ainda "em breve" no app, testar quando forem liberadas.
- **Alerta de sucesso com ícone de erro ✅ (2026-10-17, 1.10.2)**: o `AlertaModal` ignorava o `tipo` que as
  telas mandavam — todo `tipo: "success"` (login, esqueci/redefinir/alterar senha) saía com o ícone de
  alerta vermelho. Agora `tipo: "success"` usa ✓ em `colors.success` (nova); `icone`/`corIcone`
  explícitos continuam valendo.
- **Backlog — card de Aceitar/Recusar duplicado (Opção B do lote B2)**: `ItemConviteDivisao`,
  `ItemPropostaAlteracao`, `ItemValorSemDestino` e o card de solicitação do `ConexoesScreen` repetem a
  mesma estrutura; um componente único eliminaria a duplicação (exige teste manual dos 4 fluxos).
  Depois da publicação.
- **Fase 2 — lote B1 ✅ (2026-10-17, os 8 estilos fantasma — usados mas inexistentes)**: 3 correções
  visíveis — barra de progresso da meta nos detalhes do investimento (não aparecia: agora usa
  `progressBackground`/`progressFill`, a mesma barra das outras telas), valor do histórico do
  investimento com `value`, ícone ao lado do campo "Valor com desconto" da antecipação (`inputWithIcon`,
  novo). 4 limpezas sem mudança visual — referências a `inputGroup` (41 lugares nos formulários, já
  validados sem ele), `mb30` (Resumo; era `marginBottom: -25` antigamente) e `sectionTitle` (Configurar
  Modelos) apagadas; `ConteudoAba` (Saídas, único uso de `sectionTitleModern`) era código morto e foi
  removido. Guardião agora sem nenhuma exceção de fantasma.
- **Faxina final do `globalStyles` ✅ (2026-10-17, sem mudança visual)**: 98 linhas de estilos comentados
  (versões antigas: `BotaoAddFlutuante`, `investmentCard`, `loanCard`, `expenseCard`, avatares do donut…)
  removidas; `mb4` (na verdade `marginBottom: -10`, nome enganoso) renomeado para `summaryCard`, usado
  nos 6 cards das seções do Resumo.
- **Estilos escritos direto — lote 1 ✅ (2026-10-22/23)**: Histórico de parcelas, Estatísticas, card de compra
  do cartão e os formulários de criação/edição (`ModalCriacao`/`ModalEdicao` saíram da lista de pendências do
  `estilosDiretos.test.js`). Nos formulários, mudanças visíveis só duas: "Pago? Sim" da edição em verde (era
  azul — decisão "tudo que é pago em verde") e o texto apagado do seletor "Valor Total / Valor da Parcela"
  do empréstimo igual ao da compra no cartão. Depois do teste: a caixa do formulário de edição ficou igual à do de criação (`modalContainer`, antes
  mais escura) e o seletor "Valor Total / Valor da Parcela", que estava escrito duas vezes, virou o
  componente `SeletorModoCalculo`. Cancelar/Salvar sempre à direita (`rightButtons` com `marginLeft: auto`; antes, sem o
  Excluir, iam para a esquerda — criação, editor de parcelas e excluir conta). **Juntar criação e edição (os 5
  tipos repetidos): antes da publicação na loja** (decisão do usuário, ver `ROADMAP.md`).
- **Lote 2a ✅ (2026-10-23, listas e status)**: 12 arquivos fora da lista de pendências (listas de gastos/empréstimos,
  botão de pago, TelaPadrao, Agenda, seções do Resumo, mini resumo, abas, coruja, olho). Nomes novos de cor por
  significado (`textIncome`/`textExpense`/`textError`/`textDefault`, `borderLeftIncome`/`Expense`). Mudanças visíveis:
  valor pago na Agenda em verde (era azul — faltou na troca "pago em verde"); fundo suave do botão de pago e dos
  ícones de gasto do Resumo um tom igual ao dos outros fundos suaves (20→25). `ModernTabs`: `backgroundColor` virou
  `transparente` (só era usado assim).
- **Próximos lotes (levantamento de 2026-10-23, ~259 estilos em 61 arquivos)**: lote 2 — telas do dia a dia
  (listas, Resumo, detalhes, filtro, alertas, agenda: 25 arquivos/83); lote 3 — menu e configurações (Conta,
  Membros, Categorias, Modelos, Avatar…: 22/93); lote 4 — entrar e cadastro (login, cadastro, onboarding:
  6/35); lote 5 — Colaboração (8/48), só quando sair do "em breve" (para dar para testar). Nenhum é
  bloqueador da loja; a migração também acontece aos poucos, ao mexer em cada arquivo.
- **Tema de verdade (claro/escuro/automático)**: provedor de tema + estilos recalculados ao trocar;
  mexe em ~86 arquivos que usam `colors` e nos 73 que usam `globalStyles`. Alta dificuldade —
  depois da publicação, quando o tema virar prioridade.

### Backlog — avisos do modo de desenvolvimento (levantamento de 2026-10-14)
- ~~**ProgressBarAndroid / Clipboard / SafeAreaView / PushNotificationIOS "extracted/deprecated"**~~ ✅
  **Causa real achada em 2026-10-15** (a anotação anterior culpava o Expo): `import('react-native')`
  dinâmico nos botões "Valor Total / Valor da Parcela" do `ModalCriacao` (empréstimo e cartão) — o
  `importAll` copiava o react-native inteiro e passava pelos getters descontinuados. No iPhone o mesmo
  import falhava no toque e **os botões não respondiam**. Removido (a `LayoutAnimation` que ele pedia
  já não funciona na nova arquitetura); `src/__tests__/padroesProibidos.test.js` impede a volta.
- **"Cannot read property reload of undefined"**: o Fast Refresh do Expo chama
  `location.reload()` (só existe no navegador) quando precisa recarregar o app inteiro — ex.:
  depois de editar `colors.js`. Só em dev; a recarga falha e o app fica com o código antigo até
  apertar `r` no Metro.
- ~~**"InteractionManager has been deprecated"**~~: resolvido no SDK 58 — `react-native-modal` removida e
  gesture-handler 3 (seção 5.2).

## 7. Próximos passos sugeridos (não iniciar sem alinhar antes)

1. ~~Decidir o destino do Modo Família~~ ✅ Decidido em 2026-10-23: **manter guardado** (não remover, não conectar agora) — o espaço compartilhado da família deve servir a outros módulos também (ex.: Saúde), ver `ROADMAP.md` Fase 0.
2. Versionar `firestore.rules` antes de qualquer publicação (bloqueador para a fase "Publicação" do roadmap).
3. Finalizar e commitar o fluxo de onboarding em andamento.
4. Limpar código morto e dependências não usadas (baixo risco, alto ganho de clareza).
5. Só então avançar para os itens estruturais maiores (unificação de hooks, unificação Criação/Edição) descritos em `ARQUITETURA.md`.
6. **Usar a coleção de avisos** (`users/{uid}/avisos`, `hooks/useAvisos.js`, desde a 1.21.5 — pedido do usuário em
   2026-12-10: "não esquecer de usar"). Hoje só a correção das datas do cartão grava lá. Todo aviso que a pessoa
   precisa poder **rever depois** (não só um alerta que some) deve ir para essa coleção com um `tipo` novo + um item
   na Central de Avisos, em vez de inventar outro lugar. Candidatos: lembretes de vacina/consulta da Saúde, compras
   para conferir, convites/avisos de módulos novos. Ver `ARQUITETURA.md` seção 16 (nota da 1.21.4/1.21.5).
7. **Ideia (2026-12-10, escolhida pelo usuário entre A/B, não iniciar sem alinhar): "Recalcular datas pelo cartão"**
   no detalhe de qualquer compra no cartão — refaz as datas pela regra `mesesAteOPrimeiroVencimento` com os dias
   atuais do cartão, com **prévia** parcela por parcela (hoje → depois) e "Corrigir". Regras já combinadas:
   o "pago" fica no mês (como na correção da 1.21.4); pagamento num mês que sai da compra → perguntar "Passar o
   pagamento para <1º mês>" (marcado) ou "Desmarcar"; parcela adiantada mantém tudo do pagamento (mês pago, valor,
   desconto) e só o vencimento original anda; grava "Datas corrigidas" na Linha do Tempo. Os avisos "para conferir"
   da Central de Avisos ganham "Corrigir esta compra" usando o mesmo fluxo. Serve também para: cartão que mudou o
   dia de fechamento/vencimento, compra de "Outro cartão" que depois foi cadastrado. Quando fazer: no segundo caso
   real ou quando alguém mudar os dias de um cartão com compras. Base: `utils/corrigirVencimentosCartao.js`.
8. **Hábitos — ideias para depois da 1.24.0** (anotadas a pedido do usuário em 2026-12-22, "pra gente olhar isso
   futuramente"; não iniciar sem alinhar):
   - **Diferenciais entre módulos** (o que app de hábito comum não faz): **"Dia sem gastar"** marcado sozinho pelas
     Finanças (nenhum gasto lançado no dia) e variações por categoria ("Sem delivery"); **"Cozinhar em casa"** ligado às
     compras do Mercado; **hábitos de saúde na Saúde** (ex.: "Caminhar 30 min" recomendado pelo médico, aparecendo na
     ficha do membro). Sugestão: um por versão (1.24.1, 1.24.2…).
   - **Widget na tela do celular para marcar** o hábito (o mais pedido nesses apps; `react-native-android-widget` já está
     no APK desde a 1.19.7, mas widget novo = APK novo).
   - **Humor do dia** (escala + anotação) cruzado com os hábitos ("nos dias de academia seu humor foi 30% melhor").
   - **Desafio com prazo** ("30 dias de leitura": início, fim e resultado).
   - **Compartilhar a roda do mês como imagem**: não precisa de biblioteca nova — `react-native-svg` (já instalado) gera o
     PNG da roda (`toDataURL`), `expo-file-system` (já vem dentro do Expo, hoje sem import direto) grava o arquivo e
     `expo-sharing` (já instalado) abre o compartilhar.
   - Hábitos para os membros da família (1.24.0 é só do usuário principal).

## 8. Sprint 2 (✅ implementada em 2026-07-27) — Menu do Usuário / Hub de Configurações

Arquitetura completa em `ARQUITETURA.md` seção 11. Todos os 7 passos da proposta foram implementados nesta sessão — pendente apenas a **validação manual do usuário** (ainda não testado num app rodando). Escopo "Agora" desta sprint vs. "Futuro" (não implementado ainda):

| Categoria | Agora (Sprint 2) | Futuro (backlog, não fazer agora) |
|---|---|---|
| 👤 Conta | Ver nome, ver e-mail, logout (com confirmação) | Alterar nome/e-mail/senha (`AlterarSenhaScreen.js` já pronta para reaproveitar), vincular Google, excluir conta, gerenciamento de plano |
| 💰 Financeiro | Só estrutura (tela placeholder) | Moeda, backup/importação/exportação |
| 👥 Membros | Tela oficial de administração, consumindo o novo `useMembros.js` (mesma lógica do seletor rápido — elimina a triplicação, ver seção 3); **avatares por membro** implementados na Sprint 5 (ver seção 12) | Convite por link, permissões (Modo Família) |
| 💳 Cartões | ✅ Funcional desde a Sprint 6 (2026-08-05, ver seção 14) — listar/criar/editar/arquivar cartões cadastrados, visual próprio | Cartão padrão, ordenar, limite/bandeira/cashback/anuidade/programa de pontos |
| 🎨 Aparência | Só estrutura (tela placeholder) | Tema claro/escuro/automático, personalizações |
| 🔔 Notificações | Só estrutura (tela placeholder) | Contas vencendo, parcelas, investimentos, metas, lembretes |
| ℹ️ Sobre | Versão do app, nome do app | Changelog, política de privacidade, termos, contato |
| 🚪 Sair | Logout com confirmação | — |

**Avatares por membro — implementado na Sprint 5** (ver seção 12 para o detalhamento completo). Cada Membro (incluindo o dono da conta, via membro-espelho) ganha um avatar vetorial gerado automaticamente por seed (`membroId`/`uid`), renderizado pelo componente `AvatarRenderer.js` (motor DiceBear/`avataaars`, ver `SPRINT5_DISCOVERY.md` seção 5), com editor completo (`AvatarEditor.js`). Isso substituiu o mapa hardcoded de 4 imagens de teste (`assets/Rafael.png`, `Kézzia.png`, `Marina.png`, `Léo.png`) que existia só em `SecaoEntradas.js`, sem nenhuma conexão com o Firestore — removido junto com os arquivos de imagem, agora órfãos.

**Fora do escopo desta sprint** (mencionados pelo usuário como visão de longo prazo, não implementar): busca global, filtros avançados, dashboard financeiro mais completo, metas financeiras, categorias inteligentes, planejamento financeiro, IA, relatórios, backup/sincronização, preferências gerais, recursos Premium. A arquitetura da Sprint 2 (Stack de categorias + padrão de tela-placeholder) é o que permite que cada um desses itens "encaixe" numa categoria existente depois, sem reorganizar o menu.

## 9. Sprint 3 (✅ implementada e testada em 2026-07-28) — Agenda Financeira e Central de Avisos

Discovery completo em `SPRINT3_DISCOVERY.md` (arquitetura, alternativas avaliadas e escopo negociado com o usuário antes da implementação). Objetivo: primeira camada da "inteligência temporal" do app — mostrar o que vai acontecer, não só o que já aconteceu. Arquitetura detalhada em `ARQUITETURA.md` seção 12.

| Categoria | Agora (Sprint 3) | Futuro (backlog, não fazer agora) |
|---|---|---|
| 📅 Agenda Financeira | Tela com duas abas: **Calendário** (`react-native-calendars`, marcação de dia com movimentação + conta vencida + dia selecionado, com legenda) e **Linha do Tempo** (lista cronológica dos próximos 14 dias, agrupada por rótulo relativo) | Saldo projetado por dia dentro da Linha do Tempo (Sprint 4) |
| 🔔 Central de Avisos | Tela simples (sem configuração): Vencidos / Vencem hoje / Próximos 7 dias | Antecedência configurável (1/3/7 dias), notificação do sistema operacional (`expo-notifications` — sprint própria, exige build nativo) |
| 🧭 Navegação | Cabeçalho evoluiu para `👤 Nome ▼  🔔  📅` — sino e calendário abrem direto, sem passar pelo Menu do Usuário | — |
| 🔁 Interatividade | Tocar num evento abre `ModalDetalhes`/`ModalEdicao` (mesmos componentes já usados em Entradas/Saídas); botão de status reaproveita `BotaoStatusPagamento` (extraído de `TelaPadrao.js` nesta sprint — única implementação usada nas duas superfícies) | Ação rápida de "antecipar parcelas" no card (hoje só disponível nas telas de origem) |
| 🗓️ Widgets | Só documentado (viabilidade estudada no discovery) | Fica só no roadmap — exige build nativo por plataforma e Swift no iOS |

**Peça central de arquitetura**: `src/hooks/useEventosFinanceiros.js` — normaliza gastos/entradas/cartões/empréstimos num formato comum (`{ id, tipo, descricao, valor, data, pago, origem, cor, itemOriginal }`) e expõe `toggleStatus`/`editar`/`excluir`, que despacham para as mesmas funções de CRUD que as telas atuais já usam (nenhuma regra de negócio nova). É a única fonte de dados da Agenda e da Central de Avisos — pensada para também alimentar, no futuro, notificações do SO e regras de "inteligência" (Fase 6 do roadmap) sem precisar duplicar a lógica de agregação.

**Limitações conhecidas, aceitas conscientemente** (ver `SPRINT3_DISCOVERY.md` para o raciocínio completo):
- "Vencidos" só enxerga atraso dentro do mês atual + mês seguinte (janela de dados que o hook sempre busca) — um lançamento não pago esquecido há vários meses não aparece.
- Gastos/entradas fixos com modo de cálculo "porcentagem" não são projetados em meses futuros ainda não visitados (dependeriam de entradas daquele mês futuro, que ainda não existem) — só modelos em modo "valor" aparecem projetados.
- Eventos projetados (`origem: 'projetado'`, ainda não gravados no Firestore) não são interativos — sem `itemOriginal`, não há o que tocar/editar.
- `useProximosEventos` mantém 8 listeners `onSnapshot` simultâneos (2 meses × 4 hooks) quando usado — consistente com o padrão já existente no app (`ARQUITETURA.md` seção 10), não uma regressão nova.

**Nova dependência**: `react-native-calendars` (JS puro, sem código nativo — não exige rebuild). Avaliada no discovery quanto à maturidade: ativamente publicada (Wix), mas com histórico de resposta lenta da comunidade a issues/PRs — aceito conscientemente por não haver alternativa mais madura para o caso de uso.

**Ajuste pós-teste (2026-07-28)**: o mapa de calor de intensidade (3 níveis de opacidade conforme volume do dia) foi removido a pedido do usuário — não ficava claro para quem usa pela primeira vez. Hoje todo dia com movimentação usa a mesma cor/opacidade; a legenda (`LegendaCalendario.js`) foi ajustada para refletir isso.

**Testes automatizados**: proposta de `jest` + teste unitário de `normalizarEventos()` foi levantada e adiada a pedido do usuário (priorizar a validação manual da experiência primeiro) — projeto continua sem nenhuma infraestrutura de teste. Retomar essa conversa é recomendado antes de a lógica de projeção/agregação crescer mais.

## 10. Mini sprint (✅ implementada em 2026-07-28) — Perfil do Usuário

Motivada por um sintoma relatado pelo usuário durante o teste da Sprint 3: uma conta antiga mostrava "Olá, Usuário" no cabeçalho, enquanto uma conta nova mostrava o nome corretamente.

### Investigação (achado, não uma correção de dado)

Confirmado via histórico do git, não é uma inconsistência de dado a corrigir — é uma diferença real entre versões do fluxo de cadastro:
- **Até o commit `7a3b25f`** (04/11/2025): `register()` em `useAuth.js` só chamava `createUserWithEmailAndPassword` — **nenhum** documento era criado em `users/{uid}`, e o formulário de registro nem tinha campo de apelido.
- **A partir do commit `007c167`** (14/11/2025): o formulário ganhou o campo "Como você quer ser chamado(a)?" e `register()` passou a gravar `apelido` desde a criação.
- Contas criadas antes disso só ganharam um perfil no Firestore mais tarde, pelo mecanismo de recuperação `criarUserProfileSeNaoExistir` (roda a cada login/abertura do app para quem ainda não tem perfil) — que usa `firebaseUser.displayName` como fallback para `nome`/`apelido`. Como o fluxo antigo nunca definia `displayName` no Firebase Auth, esse fallback vira string vazia. Daí o "Usuário" genérico.

### O que foi implementado

- **`src/utils/perfil.js`** (novo): `getNomeExibicao(profile)` — única fonte da regra de fallback (`apelido` → `nome` → parte antes do `@` do e-mail → `"Usuário"`), usada em `TelaPadrao.js`, `UserMenu.js` e `ContaScreen.js` (antes, os 3 repetiam a mesma cadeia `apelido || nome || 'Usuário'` — agora há um só lugar).
- **`useAuth.js`**: nova função `atualizarPerfil(dados)` (grava via `updateDoc` em `users/{uid}` e atualiza o estado local); `avatarUrl: null` passou a ser gravado desde a criação do perfil (`register()` e `criarUserProfileSeNaoExistir()`), mesmo padrão do `avatar: null` já usado em `useMembros.js` na época — ambos os campos ganharam avatar vetorial funcional na Sprint 5 (ver seção 12).
- **`ContaScreen.js`**: nome de exibição agora é editável (toca no nome → campo de texto + Salvar/Cancelar → grava em `apelido` via `atualizarPerfil`); ícone de avatar ganhou um badge de câmera só decorativo (indica o espaço reservado, sem nenhuma ação); novo item "Alterar senha", linkando para `AlterarSenhaScreen.js` (já existia e já funcionava — só estava fora de navegação).
- **`MainStack.js`**: nova rota `AlterarSenha`.

### Observação encontrada durante a implementação (não corrigida, fora do pedido)

`AlterarSenhaScreen.js` foi escrita para ser usada fora de um Stack com cabeçalho nativo — ela tem seu próprio título/ícone e um link de texto "Voltar" internos. Agora que está dentro do `MainStack` (que já mostra cabeçalho nativo com título e seta de voltar), há uma pequena redundância visual (título e "voltar" aparecem duas vezes). Funciona corretamente, só não está com a aparência mais limpa possível — candidato a um ajuste cosmético pequeno numa próxima passada, não implementado agora por não ter sido pedido.

### O que ficou de fora desta mini sprint (por decisão do usuário/escopo)

- Alterar e-mail, vincular Google, excluir conta, gerenciamento de plano — candidatos a sprints futuras de Conta.
- Upload de foto real (câmera/galeria) — a Sprint 5 implementou o avatar vetorial (DiceBear) com editor completo, mas não upload de imagem própria; o badge de câmera em `ContaScreen.js` hoje abre o editor de avatar vetorial, não a câmera do aparelho.

## 11. Sprint 4 (✅ implementada em 2026-07-28) — Categorias e Subcategorias: a fundação do Planejamento Financeiro

Discovery completo em `SPRINT4_DISCOVERY.md` (arquitetura, alternativas avaliadas, decisões
de escopo negociadas incrementalmente com o usuário). Arquitetura técnica detalhada em
`ARQUITETURA.md` seção 13.

**Por que esta seção existe e não é só "adicionamos uma tela de Categorias":** o que essa
sprint entregou é uma mudança estrutural na base de dados do app, não uma alteração de
interface. Vale registrar com clareza, para não subestimar o alcance disso ao revisitar
este documento no futuro:

- **Categorias deixaram de ser um dado local** (`AsyncStorage`, por aparelho, sem
  sincronia) **e passaram a ser uma entidade real do Firestore**, sincronizada entre
  dispositivos, com hierarquia (categoria → subcategoria) e CRUD completo
  (criar/editar/arquivar/excluir — inclusive as categorias padrão do app, não só as
  personalizadas pelo usuário).
- **`categoriaId` passou a ser a referência estável** usada por gastos, entradas, cartões,
  empréstimos e modelos recorrentes — em vez de comparar por texto (frágil a renomeações e
  a diferenças de digitação), o app agora tem uma chave confiável para agregar dados por
  categoria. A migração foi feita **sem perda de dados e sem migração em massa**:
  lançamentos novos gravam `categoria` (string, legado) + `categoriaId` + `categoriaNome`
  juntos; lançamentos antigos continuam funcionando exatamente como antes.
- **Esta é a fundação de que várias funcionalidades futuras vão depender diretamente**:
  Metas Financeiras (Sprint 6, a próxima), Orçamentos e Limites, Relatórios, Dashboard, a
  Agenda Financeira (Sprint 3, já pode mostrar cor/ícone de categoria no card de evento sem
  mudança de arquitetura, só um ajuste visual futuro), recomendações de IA/Coruja (uma
  chave estável é o que esse tipo de funcionalidade precisa para reconhecer padrão ao longo
  do tempo) e, mais adiante, o Modo Família (categorias já nascem em cima de
  `getBasePath(user)`, mesmo padrão de `useMembros.js` — prontas para virarem compartilhadas
  quando o gap de `tenantId` documentado em `ARQUITETURA.md` seção 3 for resolvido).
- **De brinde, eliminamos mais uma duplicação de lógica já conhecida**: os 3 cálculos de
  progresso de meta de investimento (`SecaoInvestimentos.js`, `TelaPadrao.js`,
  `DetalhesInvestimentoModal.js`) viraram um só (`src/utils/metas.js`), corrigindo de
  passagem um bug real (a barra de progresso podia passar de 100%).

| Categoria | Agora (Sprint 4) | Futuro (backlog, não fazer agora) |
|---|---|---|
| 🗂️ Categorias | CRUD completo (criar/editar/arquivar/excluir), hierarquia de 2 níveis, ícone/cor/tipo de transação, sincronizadas via Firestore | Hierarquia com mais de 2 níveis (modelo de dados já suporta, falta só UI recursiva — ver seção 14 do discovery) |
| 🧭 Navegação | Novo hub "Planejamento Financeiro" no Menu do Usuário, com Categorias como primeira funcionalidade | Metas Financeiras (Sprint 6), Orçamentos e Limites, Relatórios entram no mesmo hub depois |
| 🧩 `CategoriaSelect` | Componente genérico, desacoplado de formulário — já usado por Entradas/Gastos/Cartões/Empréstimos/Modelos | Modo de seleção múltipla (filtros de Relatórios/Dashboard/Agenda) — arquitetura já preparada, não implementada |
| 🔗 Referência nas transações | `categoriaId` + `categoriaNome` gravados desde a criação, convivendo com a string `categoria` legada | Nenhuma migração em massa dos dados antigos — decisão consciente |
| 📈 Meta de Investimento | Cálculo de progresso unificado (`src/utils/metas.js`) | Nenhuma funcionalidade nova de meta — só consolidação, por pedido do usuário |

**Bugs encontrados e corrigidos durante a sprint** (auditoria pedida pelo usuário antes do
incremento 5, ver `SPRINT4_DISCOVERY.md` seção 15):
- `useCartoes.js` (`addCartao`) descartava a categoria inteira ao criar uma compra nova
  (bug pré-existente, não introduzido nesta sprint).
- `useEmprestimos.js` (`addEmprestimo`) descartava `categoriaId`/`categoriaNome` na criação.
- `ModalEdicao.js` não expunha o campo categoria para empréstimos (só existia na criação).
- `TelaPadrao.js`: barra de progresso de meta de investimento podia ultrapassar 100%.

**O que ficou para depois**: "Metas Financeiras" deixou de ser a Sprint 5 — o usuário
decidiu priorizar identidade/avatares primeiro (ver seção 12) — e passou a ser a Sprint 6.
Continua podendo ser construída em cima de `categoriaId` sem precisar de nenhum trabalho de
fundação adicional.

## 12. Sprint 5 (✅ implementada em 2026-07-30) — Identidade e Avatares

Discovery completo em `SPRINT5_DISCOVERY.md` (arquitetura, alternativas avaliadas — inclusive
pesquisa técnica comparativa de estilos DiceBear — e decisões negociadas incrementalmente
com o usuário, em vários incrementos). Auditoria final de fechamento classificou os achados
em bloqueante/importante/melhoria futura; todos os itens bloqueantes e importantes foram
corrigidos antes do fechamento (ver lista abaixo).

**Por que esta sprint existe**: antes dela, "usuário autenticado" (`users/{uid}`) e "Membro"
(`users/{uid}/membros/{id}`) eram dois conceitos paralelos sem ligação — e "Comprador"
(campo `pessoa` em compras de cartão) e "Membro" (campo `membro` em entradas) eram também
dois conceitos textuais paralelos entre si, sem `id` estável. Isso bloqueava tanto o Modo
Família (não há como vincular um Membro a uma conta real sem essa unificação) quanto a ideia
futura de lançamento vinculado a outro usuário (reembolso/despesa compartilhada).

- **Membro-espelho**: todo usuário ganha automaticamente um documento em
  `users/{uid}/membros/{uid}` representando a si mesmo (`ehProprietario: true`), criado no
  registro e por autocura (`criarMembroProprietarioSeNaoExistir`, em `useAuth.js`) para
  contas já existentes. Não pode ser excluído — `isMembroProprietario(membro)` (em
  `src/utils/membros.js`) é a única checagem de "é o dono da conta" usada no código; nenhum
  outro lugar compara `ehProprietario` diretamente.
- **Unificação Comprador/Membro**: cartões e entradas usam o mesmo componente
  (`MembroSelect.js`) e o mesmo par de campos, `membroId` (referência estável, quando a
  pessoa é um Membro cadastrado) e `membroNome` (sempre preenchido, inclusive para "Outra
  pessoa..." informal, caso em que `membroId` fica `null`) — mesmo padrão de convivência já
  usado por `categoriaId`/`categoriaNome` na Sprint 4, sem migração em massa dos dados
  antigos. "Credor/Instituição" do empréstimo (campo renomeado `pessoa` → `credor`) foi
  mantido como conceito separado — não é uma pessoa da família.
- **Modo Família — arquitetura oficial decidida**: `tenants/{tenantId}` (via
  `getBasePath(user, compartilhado)`) é a arquitetura escolhida para quando o dado
  compartilhado for implementado. A arquitetura concorrente que existia como scaffolding
  morto (`membroSelecionado`/`modoFamiliaAtivo` em `useModelos.js`, `compartilhadoCom` em
  `ModalHistoricoParcelas.js` — nenhum dos dois nunca era de fato acionado) foi removida
  nesta sprint, para não deixar duas arquiteturas concorrentes documentadas ao mesmo tempo
  (ver seção 3).
- **Avatares vetoriais**: todo Membro (cadastrado ou "Outra pessoa...") e o perfil do usuário
  (`avatarUrl`) têm um avatar gerado automaticamente por seed, formato persistido
  `{ tipo, motor, versao, dados: { estilo, opcoes } }` — o campo `motor` existe para permitir
  trocar o motor de geração no futuro sem migração; hoje só `dicebear` é suportado. Avaliação
  técnica comparativa concluiu manter o estilo `avataaars` (estilos alternativos do DiceBear
  sacrificam a categoria de roupa inteira). `src/utils/avatar.js` concentra toda a lógica
  específica do motor/estilo (catálogo de categorias editáveis, geração, sanitização de
  opções); `AvatarRenderer.js` e `AvatarEditor.js` nunca importam `@dicebear/*` diretamente,
  para não espalhar condicionais específicas de Avataaars pelo projeto.
- **Editor de avatar** (`AvatarEditor.js`): editor completo, seccionado por categoria — pele,
  cabelo (com cor), barba (com cor), roupa (com cor), expressão (olhos/sobrancelha/boca),
  acessórios (óculos/chapéus), fundo. Acessível tocando no avatar em `ContaScreen.js` (perfil
  do próprio usuário) e em `EditarMembroModal.js` (demais Membros).
- **`EditarMembroModal.js`**: novo componente que unifica nome, avatar e exclusão de um
  Membro num único fluxo, acionado tocando em qualquer parte da linha do Membro (não só no
  avatar) em `GerenciarMembrosModal.js` e `MembrosScreen.js`.
- **`MembroSelect.js` simplificado**: lista de Membros + uma única opção "Outra pessoa..."
  ao final (modal pequeno, só pede o nome) — antes havia uma seção "Ou digite um nome"
  sempre visível, redundante com a lista. Atalho discreto para "Gerenciar membros" mantido
  como link de texto pequeno (não uma ação em destaque — essa responsabilidade continua
  sendo do hub de Membros).

**Bugs encontrados e corrigidos durante a auditoria final da sprint** (itens bloqueante/
importante da auditoria de fechamento):
- Esta seção da documentação (`PROJECT_STATUS.md`/`ROADMAP.md`/`ARQUITETURA.md`) não tinha
  sido atualizada com o estado real do avatar/identidade — bloqueante, corrigido agora.
- `useMembros.js` (`adicionarMembro`): criava o Membro sempre com `avatar: null`, nunca
  chamava `gerarAvatarPadrao` — só ganhava avatar de fato na próxima renderização por
  coincidência de nenhum outro mecanismo cobrir esse caminho. Corrigido gerando o `id` do
  documento antes de gravar (`doc()` + `setDoc()`, em vez de `addDoc()`) e usando-o como seed.
- `GerenciarMembrosModal.js`/`MembrosScreen.js`: guardavam o Membro sendo editado como um
  objeto (snapshot) em vez do `id` — uma alteração salva no `EditarMembroModal.js` não
  aparecia imediatamente, pois o modal continuava exibindo o snapshot antigo até fechar e
  reabrir. Corrigido para guardar só o `id` e derivar o Membro atual de `membros.find(...)`
  a cada render.
- `EditarMembroModal.js`: a exclusão (`aoExcluir()`) não tinha tratamento de erro — uma
  falha (ex.: rede) fechava o modal silenciosamente sem avisar o usuário. Corrigido com
  `try/catch` e um alerta de erro dedicado.
- Código morto da arquitetura concorrente do Modo Família (ver acima) removido de
  `useModelos.js` e `ModalHistoricoParcelas.js`.
- Comentário desatualizado em `useMembros.js` ("reservado para... recurso futuro") no campo
  `avatar`, que já é funcional desde esta sprint — atualizado.

**Itens registrados como melhoria futura (não bloqueiam o fechamento da sprint)**: ver
`SPRINT5_DISCOVERY.md` para a lista completa, incluindo a ideia de detectar nomes repetidos
de "Outra pessoa..." entre lançamentos e oferecer a conversão retroativa para um Membro real.

## 13. Parcelas personalizadas no cartão (✅ implementada em 2026-08-03)

Discovery completo (análise da arquitetura de parcelamento existente, problemas encontrados,
opções avaliadas) registrado na conversa que antecedeu esta implementação — resumo técnico
em `ARQUITETURA.md` seção 15. Motivação: uma compra parcelada podia ter uma taxa (emissão,
IOF etc.) só na 1ª parcela, cenário que a arquitetura anterior não suportava sem quebrar a
consistência do total exibido em outras telas.

- **Correção de base (antes de qualquer tela nova)**: `valorTotal` de uma compra no cartão
  deixou de poder ficar diferente da soma das parcelas. `useCartoes.js` ganhou
  `recalcularValorTotalCompra` (mesmo padrão já usado por `recalcularEconomiaTotal` em
  `useEmprestimos.js`), chamada sempre que o valor de uma parcela é editado — mesmo fora do
  novo editor, por um edição direta do campo "Valor" já existente. Isso corrige uma
  inconsistência que já existia antes desta sprint: `GastoCartaoCard.js` lê o campo
  `valorTotal` diretamente (não resoma as parcelas como `ModalDetalhes.js`/
  `ModalHistoricoParcelas.js` já faziam), então uma edição pontual de parcela deixava esse
  card com o total errado.
- **Interface inalterada para o caso comum**: os dois modos de lançamento existentes ("Valor
  Total" / "Valor da Parcela") continuam exatamente iguais. Uma única opção nova, "Editar
  valores das parcelas" (`OpcaoPersonalizarParcelas.js`), aparece só quando há mais de 1
  parcela, tanto em `ModalCriacao.js` quanto em `ModalEdicao.js`.
- **Editor** (`ModalEditorParcelas.js`): nasce preenchido com o cálculo automático de sempre
  (ou com os valores já gravados, se a compra já tinha parcelas diferentes entre si);
  mostra o total somado em tempo real; editar uma parcela nunca recalcula as demais
  (comportamento explicitamente pedido — redistribuição automática fica registrada como
  possível melhoria futura, não implementada); botão "Restaurar parcelas iguais" reparte o
  total atual (o que está sendo mostrado no momento, não o valor original antes de abrir o
  editor) igualmente entre as parcelas.
- **Sem migração**: nenhum campo novo obrigatório foi criado. Cada parcela continua sendo um
  documento próprio na subcoleção `cartoes`, só com o `valor` correspondente — a
  personalização não é um "modo" gravado no banco, é só uma consequência de as parcelas do
  mesmo `idCompra` não serem todas iguais. Compras antigas continuam funcionando sem
  qualquer alteração de leitura.
- **Regra de negócio (decidida em 2026-08-03): parcela paga/antecipada não pode ter o valor
  alterado.** Avaliadas duas opções (bloquear só as pagas vs. permitir editar qualquer uma) —
  optamos por bloquear, para não permitir reescrever quanto já foi efetivamente pago (mesmo
  princípio já usado para `valorContratado` do empréstimo). Aplicado em duas camadas: UI
  (`ModalEditorParcelas.js` mostra a linha com cadeado, sem campo editável; "Restaurar
  parcelas iguais" nunca redistribui sobre elas; `ModalEdicao.js` também bloqueia o campo
  "Valor" comum quando a própria parcela aberta já está paga/antecipada) e dados
  (`updateCartao`/`salvarParcelasPersonalizadas`, em `useCartoes.js`, ignoram qualquer
  mudança de valor numa parcela bloqueada, mesmo que a UI tentasse enviar outra coisa —
  defesa em profundidade). Metadados (descrição, comprador, data, categoria) continuam
  editáveis numa parcela paga; só o valor é imutável. Detalhe técnico completo em
  `ARQUITETURA.md` seção 15.9, incluindo uma lacuna preexistente encontrada e corrigida no
  caminho: `anteciparParcelas` nunca recalculava o `valorTotal` do grupo (nem gravava
  `valorOriginal`), então tanto antecipar quanto reverter uma antecipação deixavam o total
  dessincronizado — corrigido junto, por ser a mesma inconsistência que esta sprint já existia
  para eliminar.
- **Destaque no histórico** (`ModalHistoricoParcelas.js`): além de Pendente/Antecipada/Paga
  (que já existiam, iguais para empréstimo e cartão), parcelas de cartão com valor
  personalizado agora ganham o selo "✏️ Valor personalizado" — calculado a cada abertura do
  histórico (não é um campo gravado), comparando o valor original de cada parcela contra uma
  divisão igual do total do grupo.
- **Bug real corrigido (2026-08-04): `Unsupported field value: undefined` ao salvar compra de
  "Outra pessoa..." personalizada.** Duas causas raiz em `useCartoes.js`, nenhuma introduzida
  por esta sprint (só exposta por ela): (1) o listener de `cartoes` declarava um campo
  `membro` vestigial (cartão nunca grava isso — usa `pessoa`/`membroId`/`membroNome`), sempre
  `undefined`; removido. (2) `typeof x === 'object'` sem excluir `null` fazia `categoria`
  virar `undefined` (em vez de continuar `null`) em toda compra sem categoria selecionada.
  Corrigido nos dois pontos, e `useCartoes.js` ganhou `removerIndefinidos()` aplicada a toda
  escrita que parte de dado vindo de UI — defesa em profundidade para qualquer campo
  parecido que apareça depois. A função foi extraída para `src/utils/firestoreSanitize.js`
  (compartilhada) no dia seguinte, quando o mesmo padrão sem guard foi encontrado e corrigido
  em `useEntradas.js` também — ver linha correspondente na seção 5 e detalhe completo em
  `ARQUITETURA.md` seção 15.11.
- **Varredura completa do bug em todos os hooks (2026-08-04)**, a pedido do usuário, para
  eliminar a classe inteira (não só os dois casos já corrigidos): confirmado que só
  `useCartoes.js`/`useEntradas.js` tinham o padrão `typeof === 'object'` sem excluir `null`
  nos seus listeners (ambos já corrigidos); encontrados e corrigidos dois gêmeos do mesmo
  risco em formato de campo opcional sem `|| null` — `useGastos.js` (`gerarFixosDoMes`) e
  `useEmprestimos.js` (`addEmprestimo`), nenhum alcançável pelo fluxo atual do app, mas
  protegidos contra dados legados. `useInvestimentos.js`, `useMembros.js`, `useCategorias.js`
  e `useModelos.js` auditados e já estavam seguros — não alterados. `removerIndefinidos()`
  agora também protege as escritas de `useGastos.js` e `useEmprestimos.js`. Também corrigidos
  dois casos do mesmo padrão sem guard em telas de exibição pura (`GastoCartaoCard.js`,
  `GerenciarModelosModal.js`) — sem risco de crash (não escrevem no Firestore), corrigidos por
  completude. Nenhum outro campo vestigial (como o `membro` de cartão) foi encontrado.
- **Confirmado (2026-08-04): `removerIndefinidos` remove só `undefined`.** Verificado por
  leitura e teste empírico — `null`, `""`, `NaN`, `0`, `false` e objetos/arrays vazios nunca
  são removidos. Comentário no arquivo atualizado para deixar esse contrato explícito.
- **Bug real corrigido (2026-08-04): total do card ficava obsoleto depois de personalizar
  parcelas.** Causa raiz: `updateCartao` recebia `valorTotal` como parte do objeto de edição
  (vindo de `item`, cacheado de quando o modal abriu) e nunca o descartava — então qualquer
  "Salvar" (mesmo o do próprio editor de parcelas, ou uma edição sem relação nenhuma como só a
  descrição) reescrevia o `valorTotal` correto de volta para o valor antigo, só na parcela que
  estava aberta no momento. `GastoCartaoCard.js` (única tela que ainda lê esse campo direto)
  mostrava o valor poluído; `ModalDetalhes.js`/`ModalHistoricoParcelas.js` sempre resomam as
  parcelas, por isso mostravam o valor certo e mascaravam o bug. Corrigido removendo
  `valorTotal` do objeto recebido por `updateCartao` antes de qualquer escrita — só as
  funções dedicadas (`recalcularValorTotalCompra`/`salvarParcelasPersonalizadas`) podem
  defini-lo agora, por construção. Mesma causa raiz corrigida por precaução em
  `useEmprestimos.js` (`economiaTotal`, que pode mudar depois da criação — diferente de
  `valorContratado`, que nunca muda). Detalhe completo em `ARQUITETURA.md` seção 15.13.
- **Bug corrigido (2026-08-04): valores no histórico de parcelas com ponto em vez de
  vírgula.** `ParcelaItem`, em `ModalHistoricoParcelas.js`, usava `.toFixed(2)`/`.toFixed(1)`
  (sempre ponto, independente de localidade) em vez de `.toLocaleString('pt-BR', ...)` — o
  padrão que o componente vizinho no mesmo arquivo (`ResumoFinanceiro`) já usava
  corretamente. Corrigidas as 4 ocorrências. Detalhe em `ARQUITETURA.md` seção 15.14.
- **Auditoria de campos monetários (2026-08-05), a pedido do usuário**: confirmado que
  `ModalEditorParcelas.js` já usava a mesma máscara (`useCurrencyInput`) do resto do app — a
  edição de parcela nunca teve um parse diferente. Duas diferenças reais encontradas, nenhuma
  na máscara em si: `GerenciarModelosModal.js` tinha sua própria implementação paralela
  (`formatarMoeda`/`desformatarMoeda`, sem o debounce que `useCurrencyInput` tem); e
  `LinhaParcela` (dentro do editor de parcelas) não era `memo`izada, então digitar numa linha
  re-renderizava a lista inteira. Extraído `src/components/CampoMonetario.js` (único
  componente de entrada monetária do app, exportado) e migrados os dois pontos para ele —
  `ModalEdicao.js` também passou a importar de lá (era onde o componente já existia, só não
  compartilhado). `ModalCriacao.js` ficou de fora por decisão explícita: já usa o mesmo
  `useCurrencyInput` por baixo, migrar seria só estética num arquivo grande e frágil, sem
  reduzir bug nenhum. Detalhe completo em `ARQUITETURA.md` seção 15.15.
- **Arquivos**: `src/utils/parcelamento.js` (novo, `dividirValorIgualmente`/`somarParcelas`),
  `src/components/ModalEditorParcelas.js` (novo), `src/components/OpcaoPersonalizarParcelas.js`
  (novo), `src/hooks/useCartoes.js` (`recalcularValorTotalCompra`,
  `salvarParcelasPersonalizadas`, `buscarParcelasDaCompra`, e `addCartao`/`updateCartao`/
  `anteciparParcelas` ajustados), `src/components/ModalCriacao.js`, `src/components/ModalEdicao.js`
  (opção nova + campos automáticos desabilitados enquanto personalizado ou já pago) e
  `src/components/ModalHistoricoParcelas.js` (selo de valor personalizado).
- **Fora do escopo desta sprint, por decisão explícita**: o mesmo recurso para
  `useEmprestimos.js` (arquitetura de âncora diferente — `valorContratado` fixo — precisaria
  de uma proposta própria) e qualquer redistribuição automática entre parcelas ao editar uma
  delas.

## 14. Entidade Cartões / Carteira (✅ implementada em 2026-08-05, Sprint 6)

Quarta entidade própria do sistema (depois de Categorias, Membros e Modelos), não só uma
tela de cadastro nova — ver `ARQUITETURA.md` seção 16 para o desenho técnico completo. Motivação:
"Cartão" era uma string livre digitada em cada compra, com vencimento/cor resolvidos por três
lookups hardcoded independentes (`vencimentoCartaoPorNome`, `colors.byInstitution`, uma
heurística de ícone por `.includes()`) — só previa 3 bancos (Nubank/Inter/C6), não escalava
para usuários diferentes com cartões diferentes.

- **Decisão de nome de coleção**: a entidade nova vive em `users/{uid}/carteira`, não
  `cartoes` — esse nome já era usado pelos lançamentos (parcelas de compra) desde antes desta
  sprint. Renomear a coleção de lançamentos para liberar "cartoes" foi avaliado e descartado
  em conversa com o usuário (exigiria migração só por causa do nome, sem ganho real).
- **Modelo de dados** (`users/{uid}/carteira/{id}`): `nome`, `banco`, `ultimos4Digitos`
  (opcional), `cor`, `diaVencimento`, `diaFechamento`, `ativo`, `criadoEm`, `atualizadoEm` —
  nada além disso nesta sprint; `limite`/`bandeira`/`cashback`/`anuidade`/`programa de pontos`
  ficam para uma sprint futura, por decisão explícita.
- **`useCarteira.js`**: mesmo padrão de `useMembros.js`/`useCategorias.js` — listener +
  CRUD + validação de nome duplicado + arquivar/reativar (reversível) + exclusão bloqueada se
  o cartão já foi usado em algum lançamento (mesma guarda de `excluirCategoria`).
- **Convivência sem migração**: cada lançamento no cartão grava `cartaoId` (referência
  estável, `null` para cartão informal) + `cartao` (nome, sempre preenchido) — mesmo padrão já
  usado para categoria e membro. Compras antigas (só `cartao`, sem `cartaoId`) continuam
  funcionando exatamente como antes.
- **`CartaoSelect.js`**: substitui o `TextInput` livre em `ModalCriacao.js` e passa a existir
  também em `ModalEdicao.js` — antes desta sprint não havia como editar o cartão de uma
  compra já lançada. Mesmo padrão de `MembroSelect.js`: lista de cartões cadastrados (mostrados
  com o cartão visual, não texto), "Outro cartão..." para o caso informal (decisão tomada
  antes de implementar: continuar permitindo, não exigir cadastro obrigatório) e "Gerenciar
  cartões" — sem botão de criação rápida dentro do seletor.
- **`CartaoVisual.js`**: cartão bancário genérico (gradiente com a cor cadastrada, nome,
  banco, últimos 4 dígitos mascarados, vencimento) inspirado em Apple Wallet/Google Wallet,
  sem copiar identidade visual de nenhuma instituição — usa `expo-linear-gradient`, dependência
  já instalada (nenhuma nova adicionada). Único componente visual, reaproveitado em três
  lugares: Gerenciar Cartões, seletor e resumo por cartão.
- **Gestão de cartões**: `GerenciarCartoesScreen.js` deixou de ser `PlaceholderMenuScreen` (a
  rota já existia desde a Sprint 2) e ganhou CRUD completo via `CartoesManager.js`,
  compartilhado com o atalho "Gerenciar cartões" do seletor (`GerenciarCarteiraModal.js`) —
  mesmo padrão de `CategoriasManager.js`/`CategoriasScreen.js`/`GerenciarCategoriasModal.js`.
- **Remoção de hardcodes**: `useCartoes.js` passa a resolver cor/vencimento/fechamento do
  cartão cadastrado quando o lançamento referencia um; os hardcodes antigos
  (`vencimentoCartaoPorNome`/`colors.byInstitution`) continuam existindo só como fallback para
  cartão informal ou lançamento antigo — decisão consciente, não um resquício esquecido. A
  heurística de ícone por nome em `GastoCartaoCard.js` foi removida (ícone genérico agora).
- **Dia de fechamento real**: resolve um achado de baixa severidade já catalogado (seção 5) —
  a estimativa "diaVencimento - 7" só continua valendo para cartão informal/lançamento antigo.
- **Resumo por cartão enriquecido** (`CartoesScreen.js`, aba "Por Cartão"): deixou de ser um
  filtro simples (total + lista) e virou um resumo de verdade — cartão visual no topo,
  indicadores (saldo utilizado, total de compras, quantidade, parcelas futuras/pagas/pendentes,
  maior compra, próximo vencimento) calculados sobre o histórico completo do cartão (nova
  função `buscarParcelasDoCartao`, sem filtro de mês/ano — o listener escopado por mês do
  `useCartoes.js` não tem como fornecer "parcelas futuras"), e lista de compras enriquecida
  (descrição, valor total, parcela atual, comprador, categoria, status). Nenhuma informação
  removida.
- **Arquivos**: `src/hooks/useCarteira.js` (novo), `src/components/CartaoVisual.js` (novo),
  `src/components/CartaoSelect.js` (novo), `src/components/carteira/` (novo: `FormularioCartaoModal.js`,
  `CartoesManager.js`, `GerenciarCarteiraModal.js`), `src/screens/GerenciarCartoesScreen.js`
  (deixou de ser placeholder), `src/hooks/useCartoes.js` (`buscarParcelasDoCartao`,
  `addCartao`/`updateCartao` ajustados), `src/components/ModalCriacao.js`/`ModalEdicao.js`
  (`CartaoSelect` no lugar do texto livre), `src/components/GastoCartaoCard.js` (heurística de
  ícone removida), `src/components/CartaoCard.js` (reescrito — resumo em vez de filtro),
  `src/screens/CartoesScreen.js` (agrupamento por `cartaoId`).
- **Fora do escopo desta sprint, por decisão explícita**: `limite`, `bandeira`, `cashback`,
  `anuidade`, `programa de pontos` — preparados no modelo de dados, não implementados. Nenhuma
  migração retroativa de lançamentos antigos para vincular a um cartão cadastrado.

### 14.1 Ajustes pós-teste (2026-08-06)

Achados do usuário testando a Sprint 6 em dispositivo — ver `ARQUITETURA.md` seção 16.11 para
o detalhamento técnico de cada um:

- Paleta de cores do cartão ampliada para 15 cores reais de mercado (incluindo preto), deixou
  de compartilhar a paleta decorativa de categorias.
- O resumo do mês ("X compras este mês") voltou a aparecer no desenho do cartão dentro do
  filtro "Por Cartão" — tinha ficado só dentro do modal na reescrita da Sprint 6.
- **Bug real corrigido**: o modal de resumo por cartão mostrava uma linha por parcela, não por
  compra (uma compra de 10x virava 10 linhas quase idênticas). Agora agrupa por `idCompra`.
- **Inconsistência real corrigida**: editar o cartão de uma parcela não atualizava as demais
  parcelas da mesma compra. `updateCartao` agora propaga `cartaoId`/`cartao`/`corCartao` para
  todo o grupo (`propagarCartaoParaGrupo`, mesmo padrão de batch já usado para `valorTotal`).
- Miniatura do `CartaoSelect` trocou de bolinha colorida para um retângulo no formato de
  cartão.
- **Categoria e comprador tinham o mesmo problema do cartão** (editar numa parcela não
  propagava para as demais da compra) — o usuário formalizou como regra de negócio (ver
  `ARQUITETURA.md` seção 16.12) e pediu implementação: campos que descrevem a COMPRA inteira
  (descrição, categoria, cartão, comprador, cartão, data da compra, e para empréstimos também
  credor) agora sempre propagam para todas as parcelas do mesmo `idCompra`; campos que
  descrevem a PARCELA (valor, pago, data de pagamento, vencimento, mês/ano) continuam
  individuais. Implementado com um mecanismo único e reaproveitável
  (`src/utils/propagacaoCompra.js`), usado tanto por `useCartoes.js` quanto por
  `useEmprestimos.js` — incluir um novo campo de compra no futuro não exige lógica nova, só
  adicionar o nome numa lista.
- **Corrigido de passagem**: `useEmprestimos.js` não bloqueava a edição do `valor` de uma
  parcela já paga/antecipada, ao contrário de `useCartoes.js` (que já tinha essa trava desde a
  seção 13). As duas entidades ficam consistentes agora.
- Auditoria feita antes de implementar (pedido do usuário): confirmado que só `useCartoes.js` e
  `useEmprestimos.js` escrevem campos de compra/parcela nessas coleções — nenhum outro ponto do
  código faz isso isoladamente numa única parcela.

## 15. Exclusão parcelada padronizada (✅ implementada em 2026-08-06)

Motivação: perguntar sobre exclusão de empréstimo ("só esta parcela ou tudo?") levou a mapear
como exclusão funcionava em todo o app — achado: 4+ implementações de "handleExcluir"
copiadas e inconsistentes (só a aba Empréstimos de `SaidasScreen.js` oferecia a escolha;
cartão nunca oferecia e nunca recalculava o total; o botão "Excluir" de `ModalEdicao.js`,
usado pela Agenda Financeira/Calendário e Central de Avisos, excluía **sem confirmação
nenhuma**, para qualquer tipo de lançamento). Ver `ARQUITETURA.md` seção 17 para o desenho
técnico completo.

- **Todo ponto de exclusão do app agora usa o mesmo mecanismo**
  (`src/hooks/useExclusaoParcelada.js`): `SaidasScreen.js`, `GastosScreen.js`,
  `EmprestimosScreen.js`, `CartoesScreen.js`, e — via `useEventosFinanceiros.js` — o Calendário,
  a Linha do Tempo e a Central de Avisos. Gasto/entrada, que nesses últimos caminhos excluíam
  sem perguntar nada, agora pedem confirmação simples.
- **Cartão e empréstimo com mais de 1 parcela** ganharam a mesma escolha: excluir só a parcela
  ou o grupo inteiro; se só a parcela, o que fazer com o valor dela — remover do total,
  redistribuir igualmente entre as demais parcelas em aberto, ou redistribuir manualmente
  (reaproveita o `ModalEditorParcelas` já existente, aberto **antes** de qualquer exclusão —
  cancelar não apaga nada, tudo é gravado de uma vez só ao confirmar).
- **Regra de negócio explícita**: a redistribuição sempre reparte só o valor da parcela
  excluída, nunca o valor total da compra.
- **`src/utils/reestruturarParcelamento.js`**: único ponto que remove parcela(s) e renumera as
  restantes (`parcelaAtual`/`totalParcelas`) — nunca toca no estado financeiro
  (`pago`/`adiantada`/`dataPagamento` etc.). Reaproveitado também por `salvarParcelasPersonalizadas`
  (editor de parcelas, seção 13), que não tinha essa lógica centralizada antes.
- **Achado corrigido de passagem**: excluir uma parcela de cartão nunca recalculava
  `valorTotal` das parcelas restantes — corrigido junto (`recalcularValorTotalCompra` roda
  depois de toda exclusão/redistribuição de cartão).
- **Arquivos**: `src/utils/reestruturarParcelamento.js` (novo), `src/hooks/useExclusaoParcelada.js`
  (novo), `useCartoes.js`/`useEmprestimos.js` (`deleteCartao`/`deleteEmprestimo` substituídos por
  `excluirParcela`/`excluirParcelaComValoresPersonalizados`/`excluirGrupoInteiro`),
  `useEventosFinanceiros.js` (`excluir` substituído por `confirmarExcluir` + estado dos modais),
  `SaidasScreen.js`, `GastosScreen.js`, `EmprestimosScreen.js`, `CartoesScreen.js`,
  `LinhaDoTempoFinanceira.js`, `CalendarioFinanceiro.js`, `CentralAvisosScreen.js`.

## 16. Linha do Tempo (Histórico de Eventos) (✅ implementada em 2026-08-06 para Cartões e Empréstimos; ✅ estendida em 2026-08-07 para Gastos, Entradas e Investimentos)

Arquitetura fechada previamente (ver `ARQUITETURA.md` seção 18). Motivação: registrar eventos
relevantes (compra criada, parcela paga, categoria alterada etc.) sem virar uma auditoria
técnica completa.

- **Coleção nova** `users/{uid}/linhaDoTempo` — um documento por ação do usuário (nunca por
  documento alterado internamente por propagação automática ou recálculo).
- **Todas as funções de mutação de `useCartoes.js`/`useEmprestimos.js`/`useGastos.js`/
  `useEntradas.js`/`useInvestimentos.js`** (criar, editar, marcar como pago/recebido,
  **desmarcar como pago/recebido**, antecipar, reverter antecipação, excluir parcela/
  grupo/item, redistribuir, personalizar valores) passam a registrar um evento, incluindo
  `toggleCartaoStatus` — um caminho de mutação separado de `updateCartao` que também
  precisava do próprio registro.
- **Ajuste feito após feedback de uso (2026-08-07)**: a primeira versão só registrava marcar
  como pago; desmarcar não deixava rastro na Linha do Tempo, dando a impressão de que o item
  nunca tinha sido desfeito. Agora desmarcar gera `acao: 'reaberto'`, nos cinco módulos.
- **Nova aba "Linha do Tempo"** dentro de `ModalHistoricoParcelas.js`, ao lado da aba
  "Parcelas" já existente (que não mudou nada) — mesmo `ModernTabs.js` usado em
  `CartoesScreen.js`/`SaidasScreen.js`. Gasto/entrada/investimento não têm parcelas, então o
  modal detecta isso (ausência de `idCompra`) e mostra só a Linha do Tempo, sem as abas.
- **Novos pontos de entrada para Gasto/Entrada/Investimento**: botão "Histórico" dentro de
  `ModalDetalhes.js` (casos `gasto`/`entrada`, mesmo padrão do cartão/empréstimo) e ícone de
  histórico no cabeçalho de `DetalhesInvestimentoModal.js` (diferente do "Histórico de
  Movimentações" já existente ali, que é sobre aportes/resgates, não sobre edições do
  investimento em si). `EntradasScreen.js` ganhou o mesmo estado/modal que `SaidasScreen.js`
  já tinha para gasto/empréstimo/cartão.
- **Achado corrigido durante a implementação (2026-08-06)**: a consulta inicial usava
  `orderBy('criadoEm')` do Firestore junto com o filtro por `idCompra` — isso exige um índice
  composto configurado manualmente no console do Firebase, em cada um dos 4 projetos do app.
  Corrigido para ordenar no cliente (mesmo critério já usado em `buscarParcelasDaCompra`),
  evitando uma dependência de infraestrutura fora do código.
- **Achado corrigido durante a extensão (2026-08-07)**: `linhaDoTempoRender.js` tinha textos
  fixos ("Parcela excluída", "Parcela paga") que fariam sentido só para cartão/empréstimo —
  sem ajuste, excluir um gasto teria mostrado "Parcela excluída" na Linha do Tempo. Corrigido
  para usar o texto certo por entidade (`NOME_ENTIDADE`), distinguindo entidades agrupadas
  (cartão/empréstimo, com conceito de parcela) das avulsas (gasto/entrada/investimento).
- **Arquivos**: `src/utils/linhaDoTempoConfig.js`, `src/utils/registrarEvento.js`,
  `src/utils/linhaDoTempoRender.js`, `src/hooks/useLinhaDoTempo.js`,
  `src/components/LinhaDoTempoEventos.js` (novos); `src/components/ModalHistoricoParcelas.js`,
  `src/components/ModalDetalhes.js`, `src/components/DetalhesInvestimentoModal.js`,
  `src/hooks/useCartoes.js`, `src/hooks/useEmprestimos.js`, `src/hooks/useGastos.js`,
  `src/hooks/useEntradas.js`, `src/hooks/useInvestimentos.js`, `src/screens/SaidasScreen.js`,
  `src/screens/EntradasScreen.js` (modificados).

## 17. Sprint de Saneamento Arquitetural (✅ implementada em 2026-08-06)

Escopo controlado (auditoria prévia de navegação/composição de telas → plano → aprovação):
resolver a duplicação de hooks/listeners entre `SaidasScreen.js` e as telas que ela embute,
eliminar o código morto resultante, e remover arquivos órfãos confirmados. **Princípio
registrado para telas futuras** (ver `ARQUITETURA.md` seção 19, quadro "Princípio
arquitetural"): quando uma tela renderiza outra como parte da própria interface, só a de fora
busca dados — as de dentro recebem tudo por prop e nunca chamam `useX(...)` por conta própria.
Ver `ARQUITETURA.md`
seção 19 para o desenho técnico completo.

- **Causa raiz corrigida**: `useAdiantamento.js` sempre instanciava `useCartoes`+`useEmprestimos`
  por dentro, não importa quem chamasse — passou a receber essas funções prontas por
  parâmetro. Achado só durante o planejamento: `CartaoCard.js` (um por cartão cadastrado na
  aba "Por Cartão") chamava esse hook por conta própria, multiplicando listeners por cartão.
- **Ganho medido** (contagem estática contra o código antes da sprint, ver `ARQUITETURA.md`
  seção 19.0.1): dependendo da aba, existiam de 2 a 4 instâncias simultâneas do mesmo hook com
  listener ativo (`useGastos`/`useEmprestimos`/`useCartoes`); na aba "Por Cartão" o número
  ainda crescia com a quantidade de cartões cadastrados (3+N e 4+N). Depois da sprint, é sempre
  exatamente 1 instância de cada hook, em qualquer aba, independente do cadastro do usuário.
- **`SaidasScreen.js` é agora a única fonte de dados/ações** quando navegando por Saídas —
  `GastosScreen.js`/`EmprestimosScreen.js`/`CartoesScreen.js`/`CartaoCard.js` deixaram de
  chamar `useGastos`/`useEmprestimos`/`useCartoes`/`useAdiantamento`/`useExclusaoParcelada`
  por conta própria; tudo vem por prop.
- **Código morto real removido**: a prop `isEmbedded` e tudo que só existia pro modo
  standalone dessas telas (nunca alcançável — sem rota própria) — modais de criação/edição
  duplicados, `handleExcluir` inalcançável, estatísticas calculadas e nunca renderizadas,
  prop `onEditItem` nunca usada.
- **Arquivos removidos**: `src/navigation/SaidasTabs.js` (órfão, confirmado por busca em todo
  o projeto) e `src/screens/CartoesEmprestadosScreen.js` (já catalogado como morto).
- **Achado corrigido de passagem**: a instância de `useAdiantamento` que `SaidasScreen.js` já
  tinha estava morta (nada a chamava) — ao consolidar, se `alerta`/`setAlerta` dessa instância
  não fossem também capturados, a mensagem de sucesso/erro ao antecipar parcela teria
  desaparecido silenciosamente. Corrigido antes de terminar a sprint.
- ~~**Ícone de excluir inerte nas linhas individuais**~~ ✅ Corrigido (2026-08-06, ver seção 20)
  — deixou de ser dívida técnica, agora aciona o mesmo mecanismo único de exclusão do
  `ModalEdicao`.
- **Fora do escopo, registrado como dívida técnica**: `extractDate` duplicada entre 3
  arquivos, nomes de callback inconsistentes (`onAdiantar` vs `onAdiantarParcelas`), possível
  rename futuro de `GastosScreen.js`/`EmprestimosScreen.js`/`CartoesScreen.js` (não são mais
  "Screens" de fato), responsabilidades do `TelaPadrao.js`.

## 18. Colaboração entre Usuários (🟡 backend + UI implementados e testados manualmente em 2026-08-18; ainda não publicado)

Feature grande, com documentação própria e muito mais detalhada em
`COLABORACAO_ARQUITETURA_V1.md` (seções 2–11.3 e "Plano de implementação por etapas") — esta
entrada é só um resumo de estado, não repete o conteúdo de lá.

- **O que é**: conexão entre duas contas (`ConexoesScreen.js` + `useConexoes.js`, solicitar/
  aceitar/recusar/desconectar) e, a partir de uma conexão aceita, divisão de despesa
  (`functions/divisaoDespesa.js`) — compartilhar um gasto existente ou criar um já compartilhado,
  com cotas por participante (conexão com conta ou "Membro sem conta", seção 7), aceite/recusa/
  cancelamento individual, edição antes do primeiro aceite real, adicionar participante depois,
  propor alteração de cota de quem já aceitou (com consentimento), excluir participante (Membro
  sem conta direto; com conta só via proposta), encerrar a divisão inteira, e um modelo de "valor
  sem destino" (seção 11.3) para todo valor liberado que ainda não tem um destino decidido (pode
  virar um novo convite, inclusive pra alguém que não fazia parte da divisão original).
- **Testado com**: 111 testes automatizados em `functions/` (Jest + Firestore Emulator, sem
  `firebase-functions-test` — chama `.run({data, auth})` direto) + validação manual do usuário no
  app (Expo + emuladores Auth/Firestore/Functions), rodada mais recente em 2026-08-18.
- **Não publicado em produção**: mesmo bloqueio já registrado na seção 5 (`firestore.rules` não
  publicado) + Cloud Functions exigem o plano Blaze (pay-as-you-go) nos 4 projetos Firebase, ainda
  não confirmado/ativado. Até isso acontecer, a feature só existe nos emuladores locais.
- **Estado do Git no momento desta atualização**: `functions/` (backend inteiro), `src/hooks/useConexoes.js`
  e `src/screens/ConexoesScreen.js` aparecem como **não rastreados** (`??` no `git status`) — nada
  desta feature foi commitado ainda. Vale decidir quando comitar (provavelmente depois de decidir
  Blaze + publicação das rules, pra comitar tudo relacionado à publicação junto).

## 19. Migração Expo SDK 54 → 57 (✅ implementada, testada em dispositivo real e publicada via EAS Update em 2026-09-19 — releases 0.6.0/0.6.1)

- **Motivo**: o Expo Go da loja (Play Store/App Store) só roda a versão de SDK mais recente por
  vez; testadores externos com o Expo Go já atualizado não conseguiam mais abrir o build em SDK 54.
- **O que mudou**: `react-native`, `reanimated`, `worklets` e demais dependências nativas realinhadas
  para as versões compatíveis com SDK 57; `@expo/vector-icons` e `expo-font` passaram a ser
  dependências diretas (antes vinham implícitas via `expo`); `app.config.js` migrado para o novo
  formato de plugins exigido pelo schema do SDK 57 (splash screen como plugin, `expo-font` e
  `expo-status-bar` explícitos).
- **Testado com**: bundle limpo nos 4 ambientes (`meu-app`, `rafael`, `marina`, `christian`) e
  teste em dispositivo real (dono do projeto e testador externo via ambiente `christian`).
- **Commits**: `e5923ae` (upgrade) + merge `5315841`.
- **Publicação**: feita em 2026-09-19 via `.\publish-all.ps1` (branch `main`, ambientes `meu-app`,
  `rafael`, `christian`) — testadores já conseguem abrir pelo Expo Go sem rodar `npm run start:*`
  localmente. Ambiente `marina` não faz parte do `publish-all.ps1` e não foi publicado nesta
  rodada.
- **Atenção**: como não havia publicação desde a 0.5.0 (14/08/2026), esta publicação também
  entregou todos os commits acumulados desde então (ver release 0.6.0 na seção 0), não só o
  upgrade de SDK.

### 19.1 Correção pós-publicação: `runtimeVersion` incompatível com Expo Go (✅ corrigida em 2026-09-19)

A primeira publicação (0.6.0) subiu com `sdkVersion: 57.0.0` correto, mas o Expo Go mostrava
"not compatible with this version of Expo Go" mesmo assim. Causa raiz: `app.json` tinha
`"runtimeVersion": "1.0.0"` — um texto fixo qualquer, sem relação com o SDK, provavelmente
esquecido desde o início do projeto. O Expo Go só reconhece um update como compatível quando o
`runtimeVersion` está no formato especial `exposdk:X.Y.Z`; um valor arbitrário como `"1.0.0"` faz
o Expo Go tratar o update como destinado a um build nativo customizado, não a ele.

- **Por que rodar pelo `npm run start:dev` funcionava mesmo com o bug**: o dev server usa outro
  mecanismo de negociação de versão, que não depende do `runtimeVersion` do EAS Update.
- **Complicador descoberto durante a investigação**: a pasta `android/` (projeto nativo) foi
  commitada sem querer no Sprint 6 (`b456b11`, 2026-08-04) e nunca foi removida — isso faz as
  ferramentas do Expo tratarem o projeto como **bare workflow**. Nesse modo, a policy
  `{"policy": "sdkVersion"}` (que recalcularia o `runtimeVersion` sozinha a cada upgrade futuro de
  SDK) **não é suportada** (`npx expo-updates runtimeversion:resolve` recusa com erro explícito) —
  por isso a correção usou um valor fixo (`"exposdk:57.0.0"`) em vez da policy. Ver seção 6 para o
  registro dessa pendência (pasta `android/` commitada por engano).
- **Correção**: `app.json` → `"runtimeVersion": "exposdk:57.0.0"`. Em qualquer upgrade futuro de
  SDK, esse valor precisa ser atualizado manualmente junto (não há como automatizar enquanto a
  pasta `android/` continuar versionada).
- **Aproveitado na mesma publicação (0.6.1)**: removidos 2 warnings — chamada legada
  `UIManager.setLayoutAnimationEnabledExperimental` em `EstatisticasComponent.js` (vira no-op na
  New Architecture, que já é obrigatória aqui por causa do `react-native-reanimated` 4.x); e
  `src/config/firebase.js` trocou `getAuth(app)` por `initializeAuth(app, { persistence:
  getReactNativePersistence(AsyncStorage) })` — sem isso, a sessão do usuário não persistia entre
  reaberturas do app (auth caía para memória, deslogando a cada restart). Esse segundo ponto era um
  bug funcional real, não só um warning cosmético.

#### 19.1.1 Depois da correção: Android continuou "not compatible" — causa externa, não é bug nosso

Depois de publicar com `runtimeVersion: "exposdk:57.0.0"`, o iPhone (Expo Go 57.0.9) abriu a
branch `main` normalmente. Um Android com o mesmo Expo Go 57.0.9 instalado continuou recusando
como "not compatible", mesmo depois de limpar cache, limpar dados e reinstalar o Expo Go — ou
seja, não é cache local.

**Verificação feita para descartar problema nosso**: requisição manual ao manifesto (mesmo
protocolo que o Expo Go usa, `curl` com headers `Expo-Platform: android` e
`Expo-Runtime-Version: exposdk:57.0.0` direto no `manifestPermalink` do update) devolveu
`200 OK` com `"runtimeVersion":"exposdk:57.0.0"` corretamente — o servidor da Expo entrega o
manifesto certo para Android. **Conclusão: o problema é do próprio app Expo Go Android**, não
algo corrigível editando o projeto.

**Causa raiz confirmada (pesquisa em 2026-09-19)**: é um bug documentado do cliente Expo Go
Android, registrado em
[expo/expo#46846](https://github.com/expo/expo/issues/46846). A checagem de compatibilidade do
Android faz `runtimeVersion.split(".").firstOrNull()` pra extrair a versão do SDK — só que pra um
valor no formato correto `exposdk:57.0.0` isso resulta em `"exposdk:57"`, que nunca é igual a
`"57"`. Ou seja: **qualquer projeto usando o formato `exposdk:X.Y.Z` recomendado pela própria
Expo é marcado como "Not compatible" no Android**, mesmo estando certo (por isso o iPhone abre
normal e o Android não, com o mesmo `runtimeVersion`). Já existe correção mesclada no código-fonte
do Expo (PR #49703, mesclada em 2026-09-03), mas **nenhuma versão publicada do Expo Go Android
ainda contém o fix** (nem a 56.0.1 nem a 57.0.9, testada aqui). Ver também
[expo/expo#50139](https://github.com/expo/expo/issues/50139) (update de SDK 57 falhando ao baixar
no Android com `IOException`, ainda sem resposta da equipe).
- **Não há workaround oficial** além de aguardar uma versão nova do Expo Go Android com o fix.
- **Contorno enquanto isso não sai**: usar `npm run start:dev` (ou `start:rafael`/
  `start:christian`) nesse aparelho — não depende do EAS Update, então não é afetado pelo bug.
- **SDK 58** entrou em beta em 2026-09-15 (React Native 0.88 RC) — não resolveria esse bug (é do
  parser do `runtimeVersion`, independente da versão) e ainda não é estável o suficiente pra
  migrar agora.

## 20. Build standalone (APK) para distribuição sem Expo Go (✅ primeiro APK gerado em 2026-09-19)

Motivado pelo bug do Expo Go Android (seção 19.1.1): como o app vai ser instalado direto (sem
Expo Go), o bug de compatibilidade deixa de existir para quem usa o APK. Decisão consciente do
usuário: gerar o APK a partir do ambiente **`meu-app` (dev)** em vez de criar um ambiente/projeto
Expo separado tipo o `christian` — o motivo de existir um projeto separado pra convidados era
evitar que eles precisassem logar no Expo, mas um APK standalone não exige login nenhum de quem
instala, então essa separação deixou de ser necessária para esse caso de uso.

- **Pendência resolvida antes de buildar**: a pasta `android/` estava commitada por engano desde o
  Sprint 6 (seção 6) e tinha o `runtimeVersion` (`"1.0.0"`) e plugins congelados de antes do
  upgrade de SDK — buildar a partir dela geraria um APK que nunca receberia as atualizações OTA
  atuais. Removida do git e adicionada ao `.gitignore` (`/android`, `/ios`), voltando o projeto ao
  managed workflow — o que também destravou usar `"runtimeVersion": {"policy": "sdkVersion"}` de
  novo no `app.json` (não precisa mais lembrar de atualizar isso manualmente a cada SDK novo).
  Conferido antes de remover: nenhuma customização nativa manual, só boilerplate padrão do
  template do Expo.
- **`package-lock.json` estava fora de sincronia** (`@firebase/auth` declara uma peerDependency
  opcional em `@react-native-async-storage/async-storage@^1.18.1`; o app usa `2.2.0` direto, que é
  o que realmente roda). O `npm` 11 (local) tolerava esse descasamento; o `npm 10.9.8` (usado pela
  imagem de build da EAS) é mais rígido e falhava `npm ci` com "Missing ... from lock file".
  Corrigido com `"overrides"` no `package.json` forçando a resolução única pra `2.2.0`, e o lock
  file foi regenerado do zero.
- **Configuração adicional necessária**: criado um *channel* `meuapp` no EAS Update e apontado pra
  branch `main` (não existia nenhum channel antes — só branches). É o channel, embutido no APK no
  momento do build, que diz de onde ele deve buscar atualizações OTA depois de instalado.
- **Perfil usado**: `meuapp` (já existia em `eas.json`, `distribution: internal`, `APP_ENV: meu-app`)
  — não foi preciso criar perfil novo.
- **Primeiro APK gerado**: `npx eas build --platform android --profile meuapp` (precisou responder
  interativamente "Generate a new Android Keystore?" na primeira vez — passo único, a EAS guarda a
  chave nos servidores dela pros próximos builds). Build:
  `https://expo.dev/accounts/rafael.anderson.souza/projects/meu-app/builds/5a381a06-e24b-49fb-b9a3-02d6c458baac`.
- **Fluxo de atualização não muda**: o APK só precisa ser gerado de novo se mudar algo nativo (nova
  lib nativa, upgrade de SDK). Mudanças de JS continuam indo pelo `publish-all.ps1`/`eas update`
  de sempre, na branch `main` — o channel `meuapp` já está apontado pra lá.
- **Expo Go continua funcionando normalmente** — são dois canais de distribuição independentes
  sobre a mesma base de código, um não desativa o outro.

### 20.1 Correção pós-instalação: esse primeiro APK nunca ia receber atualização nenhuma (✅ corrigida em 2026-09-20)

O primeiro APK (build `5a381a06`, acima) foi instalado e testado, mas mesmo fechando/reabrindo o
app várias vezes o "Atualizado em" da tela Sobre (seção 21) nunca mudava. Causa: o `eas.json` não
tinha o campo `"channel"` declarado no perfil `meuapp` — sem isso, o log da fase
`CONFIGURE_EXPO_UPDATES` do build (que não aparece como erro, só como aviso, por isso passou
despercebido na hora) mostra: `"This build has an invalid EAS Update configuration ... No channel
will be set and EAS Update will be disabled for the build."` Ou seja, **esse APK específico saiu
de fábrica com a checagem de atualização completamente desativada** — não era questão de tempo,
cache ou dados, não tinha como funcionar de jeito nenhum.

- **Correção**: adicionado `"channel": "meuapp"` ao perfil `meuapp` em `eas.json` (o channel em si
  já existia desde a seção 20, só faltava declarar ele no perfil de build pra ser embutido no
  APK). Confirmado no log do build seguinte: `Setting the update request headers in
  'AndroidManifest.xml' to '{"expo-channel-name":"meuapp"...}'`.
- **Novo APK gerado** (já com o channel embutido):
  `https://expo.dev/accounts/rafael.anderson.souza/projects/meu-app/builds/76883142-c8ca-43ce-9061-1939f5efc216`
  — precisa reinstalar por cima do anterior. Dali em diante, atualizações via `publish-all.ps1`
  devem chegar normalmente (fechar/reabrir o app duas vezes).
- **Lição pra próximos ambientes**: se um dia gerar build pra `rafael`/`marina`/`christian`, lembrar
  de declarar `"channel"` no perfil correspondente em `eas.json` também — o mesmo problema se repete
  se esquecer.

## 22. Modelos recorrentes: geração incremental e base percentual estável (✅ implementada e testada manualmente em 2026-09-25)

Três melhorias em sequência, cada uma validada pelo usuário antes da seguinte.

### 22.1 "Gerar do Mês" incremental (gerar só o que falta)
- **Antes**: trava "tudo ou nada" — se o mês já tinha qualquer lançamento com `origemModelo: true`,
  a geração retornava `JA_GERADO` e o botão sumia (Entradas). Modelo criado no meio do mês tinha
  que ser lançado à mão.
- **Agora**: o botão fica sempre disponível. Ao tocar, abre `ModalGerarPendentes` com os modelos
  ainda não lançados no mês (ordenados por dia de vencimento), todos marcados, com
  "Marcar/Desmarcar todos". Só os marcados são gerados. Funciona em qualquer mês.
- Todo lançamento gerado passa a gravar **`modeloId`**. Lançamentos antigos (sem `modeloId`) são
  reconhecidos pela descrição (decisão do usuário, "opção a").
- Limitações aceitas conscientemente: um lançamento gerado e depois **apagado de propósito** volta
  a aparecer como pendente (não há registro de "apagado"); lançamento **manual** com o mesmo nome
  de um modelo não conta como gerado. Em ambos os casos a tela de confirmação é a proteção.

### 22.2 "Lançar também neste mês?" ao criar modelo
- Ao salvar um modelo **novo**, o app pergunta se quer lançá-lo no mês aberto na tela
  (Sim/Não). Editar modelo existente não pergunta. Não existe "desativar/reativar modelo" no app,
  então não há pergunta para esse caso.

### 22.3 Gasto em porcentagem vinha zerado todo mês (🔴 bug de cálculo, corrigido)
- **Causa**: o modelo guardava `entradasSelecionadas` = ids de entradas **de um mês específico**.
  No mês seguinte as entradas são documentos novos → soma 0 → gasto zerado. O usuário
  contornava resselecionando a base todo mês.
- **Correção**: a base passou a apontar para **modelos de entrada** (`baseModelosEntrada`) + a
  opção **"Entradas avulsas do mês"** (`baseIncluiAvulsas`, soma toda entrada que não veio de
  modelo). Modelos antigos são **convertidos automaticamente** (uma vez, ao abrir "Configurar
  Modelos" de gastos ou antes de gerar); `entradasSelecionadas` não é apagado.
- "Atualização de valor" reduzida a 2 opções: **Recalcular quando as entradas mudarem**
  (`dinamico`) e **Manter o valor calculado na hora de gerar** (`fixo`). As antigas "Fixar ao
  gerar modelo" e "Fixar ao gerar gasto" já se comportavam igual — aparecem como `fixo`, sem
  migração de dado.
- Bugs relacionados corrigidos junto: porcentagem **sem base** gerava "10%" como **R$ 10,00**
  (agora gera 0 e o formulário não deixa salvar sem base); arredondamento via `toFixed` trocado por
  arredondamento exato em centavos.
- Limitação: gasto zerado gerado **antes** do 22.1 não tem `modeloId`, então não se corrige
  sozinho — apagar e gerar de novo.

### 22.4 Outros
- `useEntradas.js`: leituras de valor monetário trocadas de `parseFloat` para `parseBRL`
  (inconsistência latente, não havia valor errado em produção).
- **Primeiros testes automatizados do app** (fora de `functions/`): Jest + `jest-expo` como
  devDependencies, `npm test`, testes em `src/utils/__tests__/` (20 casos cobrindo pendentes,
  soma da base, conversão da base antiga e arredondamento). A config usa
  `modulePaths: ["<rootDir>/node_modules/expo/node_modules"]` porque no Expo 57 o
  `expo-modules-core` fica aninhado dentro de `expo/` e o preset não o encontrava.
- Aviso "InteractionManager has been deprecated" no Expo Go: vem de `react-native-gesture-handler`
  (2.32.0, a versão que o Expo 57 espera) e `react-native-modal` (já na última versão) — não é
  código do app, não aparece no APK, sem correção disponível hoje.

### 22.5 Ambiente de convidados: channel `main` e link fixo para iPhone (2026-09-25)
- **Problema**: no iPhone, o Expo Go mostra "No projects yet" para o projeto de convidados, mesmo
  com o usuário dono da organização. Causa: bug do Expo Go iOS com **contas de organização** (a
  resposta da lista de projetos falha ao ser lida e cai no estado vazio — corrigido upstream em
  `expo/expo#49702`, merge 2026-09-03; depende de a versão do Expo Go instalada já ter a correção).
  No Android aparece normalmente. `meu-app`/`rafael` (conta pessoal) não são afetados.
- **Contorno**: o projeto `christian` não tinha nenhum channel (só a branch `main`), então o único
  link que funcionava era o de um update group específico — fixo naquela versão. Criado o channel
  `main` → branch `main` (`eas channel:create main`, com `APP_ENV=christian`). Link fixo, sempre
  na versão mais recente publicada:
  `exp://u.expo.dev/8887c54c-8cde-4f30-9a5a-ccd977b9795e?channel-name=main&runtime-version=exposdk:57.0.0`
- **Lembrar**: o `runtime-version` do link muda a cada upgrade de SDK do Expo — nesse dia, mandar
  o link novo aos testadores.

## 23. Teclado cobrindo campos nos modais + menu sem rolagem (✅ implementada e testada em 2026-10-09)

Feedback de um testador com Android de tela menor, fonte grande e navegação por 3 botões: o
teclado cobria os modais e não dava para ver o que era digitado.

- **Causa**: cada modal tratava o teclado de um jeito — `ModalCriacao` com duas proteções
  brigando (`avoidKeyboard` + `KeyboardAvoidingView "height"`), `ModalEdicao` com a proteção
  desligada no Android, e 13 dos 17 modais com campos sem proteção nenhuma. Nenhum rolava até o
  campo focado.
- **Correção (opção A — só React Native, sem dependência nova)**: componente
  `AreaFormulario` (casca do conteúdo; o visual de cada modal não muda) — sobe com o teclado
  (`KeyboardAvoidingView "padding"`), conteúdo sempre rolável, **rola até o campo focado**
  (medição manual: `TextInput.State.currentlyFocusedInput()` + `measureInWindow`), modo
  `rolavel={false}` para conteúdo que já é `FlatList`. Aplicado em 13 modais (piloto: novo/editar
  lançamento e Configurar Modelos; depois cartão, categoria, membros, "Outro cartão"/"Outra
  pessoa", busca de categoria, editor de parcelas, antecipação, movimentação de investimento).
- **Alternativa B não adotada (por ora)**: `react-native-keyboard-controller` (recomendada pelo
  Expo, incluída no Expo Go desde o SDK 54) — exige APK novo. Se a rolagem manual se mostrar
  insuficiente, a troca acontece só dentro do `AreaFormulario`.
- **Menu do usuário** (`UserMenu`): lista estava com `scrollEnabled={false}` — com fonte grande os
  últimos itens ficavam inalcançáveis. Rolagem ligada, "Sair" fixo embaixo.
- **`SafeAreaProvider` na raiz do `App.js`**: antes só existia dentro dos navegadores;
  `UserMenu` (irmão do `MainStack`) quebrava com "No safe area value available".
- **Achado**: no Android, modais (`react-native-modal`/`Modal`) já terminam acima da barra de
  navegação — somar `insets.bottom` deixava um vão grande. O recuo fica só no iOS.
- **Pendente (fora do escopo)**: 4 modais de Colaboração (atrás de flag) e telas com campos fora
  de modal (Login, Cadastro, Conta, Alterar senha) — verificar com fonte grande antes da loja.

## 24. Teclado no APK: `react-native-keyboard-controller` + modais translúcidos (✅ testado no Expo Go em 2026-10-10; APK novo pendente)

- **Problema**: a 0.7.1 (seção 23) funcionou no Expo Go mas **não no APK** — no APK o Android é de
  borda a borda também dentro dos modais, a janela do modal não encolhe com o teclado e o
  `KeyboardAvoidingView` não age. Lição registrada no `CLAUDE.md`: teste de teclado no Expo Go
  não garante o APK.
- **Correção**:
  - `react-native-keyboard-controller` 1.21.9 (incluída no Expo Go desde o SDK 54) +
    `KeyboardProvider` na raiz (`App.js`), com barras translúcidas — o Expo Go passa a se comportar
    como o APK.
  - Todos os modais com campos (13 + `UserMenu`) com `statusBarTranslucent
    navigationBarTranslucent` (o `react-native-modal` vem com a barra de status sólida por padrão;
    a biblioteca tem posições erradas nessa combinação).
  - `AreaFormulario` calcula o quanto subir por conta própria (eventos de teclado da biblioteca +
    `measureInWindow`) — diagnosticado no aparelho com números na tela: o KeyboardAvoidingView da
    biblioteca não aplicava o deslocamento dentro do modal (campo "Meta" do novo investimento
    terminava em y=750 com o teclado começando em y≈604 e a área sem mudar de tamanho).
  - Recuo da barra de navegação volta a valer no Android (modais agora ocupam a tela inteira).
- **APK novo obrigatório**: a biblioteca tem parte nativa. O ambiente `meu-app` passou a usar
  `runtimeVersion: {policy: "fingerprint"}` (etiqueta automática) — o APK antigo para de receber
  atualizações (fica na 0.7.1, sem quebrar) e só o APK novo recebe as próximas. `christian`/`rafael`
  seguem com `sdkVersion` (Expo Go). Efeito colateral: o projeto `meu-app` aberto pelo Expo Go
  (não o `start:dev`) deixa de receber atualizações publicadas.
- Junto: título "Categoria" removido do formulário de modelos (o botão já diz "Selecionar
  categoria").
- **APK novo gerado** (2026-10-10, commit `e42ceea`, etiqueta `aeb2a2760c24c2c2230c6633dc13ac54efd0d861`
  — conferida: a calculada localmente bate com a do build, então o APK recebe as próximas
  atualizações): `https://expo.dev/accounts/rafael.anderson.souza/projects/meu-app/builds/987f94d7-1ef0-4523-b17b-d1eeb60b2297`.
  Publicação para `christian`/`rafael` aguardando o teste no APK.
- **Ajuste pós-teste no APK**: modais que vêm de baixo **sem campos** (detalhes, histórico de
  parcelas, detalhes do investimento, resumo do cartão, editor de avatar, listas dos seletores de
  cartão/membro) ficavam com o fim atrás da barra de navegação — ganharam o mesmo recuo
  (`insets.bottom`) e barras translúcidas. Gerenciar cartões/categorias ficaram de fora de
  propósito: o botão "+" deles (`useFabPosition`) já soma a barra.

## 25. iPhone travando depois de salvar/excluir: troca de modais (🟡 implementado em 2026-10-15, aguardando teste no iPhone)

- **Sintoma** (testado em iPhone, publicado e em dev, com regras antigas e novas do Firestore):
  depois de salvar um lançamento, excluir, ou tocar em "Ver linha do tempo" nos detalhes, a tela
  para de responder a toques (só a barra de abas funciona). O app continua vivo — uma exclusão
  feita pelo Android aparece no iPhone travado. Android nunca teve o problema.
- **Diagnóstico** (testes isolados com o usuário): abrir/fechar um modal sozinho funciona; atualizar
  a lista sem modal funciona; trava sempre que **um modal abre outro modal "ao lado"** enquanto o
  primeiro está aberto ou fechando (formulário fechando + aviso "Sucesso!", detalhes + histórico,
  edição fechando + confirmação "Excluir?"). O iOS só apresenta uma janela modal por vez a partir
  da tela; o segundo pedido é recusado em silêncio e sobra uma camada invisível que engole os toques.
  Provavelmente existe desde sempre no iPhone — ninguém tinha lançado nada pelo iPhone antes.
  **Não tem relação com as regras do Firestore** (reproduz no `meu-app`, ainda com as regras antigas).
- **Correção**: hook `useTrocaDeModal` — no iOS, o próximo modal só abre depois do `onDismiss` do
  atual (rede de segurança de 1 s); no Android abre na hora. Aplicado em: aviso de sucesso do
  `ModalCriacao`; detalhes → edição / histórico / compartilhar / gerenciar divisão; edição →
  confirmação de exclusão (`TelaPadrao` e `SaidasScreen`); Gerar do Mês → aviso; antecipação →
  aviso; seletores de cartão/membro → "Outro..." / "Gerenciar...". Avisos que aparecem com o modal
  aberto (validação do formulário, avisos dos detalhes) passaram a ser desenhados DENTRO dele.
- Mudança pequena de comportamento: o histórico (e a janela de "Outro cartão/pessoa") abre **no
  lugar** da janela anterior, não por cima — ao fechar, volta para a tela, não para os detalhes.
- **A testar além dos 7 casos**: resumo do cartão (aba Cartões) → "Antecipar" de uma compra.

## 26. Exclusão de conta pelo app (✅ testada em 2026-10-15 no ambiente de convidados)

Exigência do Google Play (app com criação de conta) e da LGPD.
- **Onde**: Menu → Conta → "Excluir minha conta" (link discreto no fim da tela).
- **Fluxo** (`ExcluirContaModal`, um modal só em etapas — sem trocar de modal, regra do iPhone):
  motivo **opcional** (8 opções + texto livre) → aviso do que será apagado + senha → "Excluindo…" →
  volta para o login. Conta Google: exige login nos últimos 5 min (o fluxo OAuth só existe na tela de
  login); senão oferece "Sair agora".
- **Ordem** (`useAuth.excluirConta`): confirma a identidade ANTES de apagar (senha errada não apaga
  nada) → grava o motivo anônimo → `excluirDadosDoUsuario` (reserva do CPF, 16 subcoleções, perfil)
  → `deleteUser`.
- **Decisões do usuário**: CPF **liberado** ao excluir (regra permite o dono apagar a própria
  reserva); motivo gravado **anônimo** em `motivosExclusao` (só motivo, detalhe ≤ 1000 caracteres,
  data do servidor, versão e plataforma; só gravação — leitura pelo console do Firebase).
- **Guardiões**: `src/__tests__/exclusaoConta.test.js` falha se uma coleção usada em
  `users/{uid}/...` não estiver em `SUBCOLECOES_DO_USUARIO`; 7 testes novos das regras
  (`functions/regras`, total 21).
- **Testado** (convidados): conta excluída some do Firestore; recadastro com o mesmo CPF funciona;
  senha errada é recusada.
- **Pendente para a loja**: página web de exclusão + política de privacidade (Firebase Hosting do
  projeto), depois de definidos o e-mail de contato e o nome do app. Regras novas publicadas nos 4 projetos
  (2026-10-15).
