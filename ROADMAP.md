# Roadmap

> Visão de evolução do produto. As fases são sequenciais por decisão do time — não antecipar arquitetura de uma fase futura às custas da simplicidade da fase atual, mas também não fechar portas que exijam reescrever o que já existe.
>
> Objetivo de longo prazo: uma única base de código atendendo Pessoa Física, Casais, Famílias, Pequenas Empresas e Empresas.
>
> Ver `PRODUCT_DISCOVERY.md` para a análise de produto/UX/negócio (2026-07-24) que fundamenta as adições marcadas abaixo como "Product Discovery".

---

## Fase 0 — MVP Mobile (fase atual)

**Objetivo:** ter o app funcional, estável e seguro para uso pessoal (pessoa física), pronto para ser publicado nas lojas.

**Escopo:** Resumo Mensal, Entradas, Gastos, Empréstimos, Cartões, Investimentos, Modelos recorrentes, autenticação por e-mail/senha, modo privacidade, filtro de mês/ano.

**O que já existe:** todo o escopo acima está implementado e em uso (ver `PROJECT_STATUS.md`).

**Bloqueadores para fechar esta fase:**
- `firestore.rules` versionado e aplicado (hoje inexistente — risco de segurança).
- Correção dos bugs financeiros conhecidos (parse de valor, recálculo de parcelas de empréstimo, saldo de investimento).
- Onboarding finalizado e commitado.
- ~~Decisão sobre o scaffolding de Modo Família: terminar ou remover~~ ✅ **Decidido (2026-10-23): manter guardado para depois.** Com o app virando organização pessoal/familiar com módulos, o espaço compartilhado (`tenants/{tenantId}`) deve servir também a outros módulos (ex.: Saúde da família), não só a Finanças. Continua desconectado de qualquer tela até a fase Modo Família; não remover.
- **Menu do Usuário / Hub de Configurações** (planejado para a Sprint 2, ver `ARQUITETURA.md` seção 11 e `PROJECT_STATUS.md`) — hoje não existe nenhum botão de logout em lugar nenhum da interface, o que por si só já bloquearia qualquer publicação real.

---

## Fase 1 — Publicação

**Objetivo:** disponibilizar o app nas lojas (Google Play / App Store) para uso real, ainda em modo pessoa física / uso individual.

**Depende de:** Fase 0 concluída, principalmente as regras de segurança do Firestore (não publicar com banco sem regra auditável).

**Considerações:**
- Cada variante (`meu-app`/dev, `rafael`, `marina`) usa projeto Firebase e Expo próprios por pessoa da família; `christian` hoje é o ambiente de distribuição para convidados/testadores externos (identificadores técnicos — `APP_ENV`, `projectId`, `owner`, branch EAS — mantidos por compatibilidade) — antes de publicar de verdade, definir se esse modelo de "um Firebase por ambiente" é o modelo final ou um artefato de fase de testes. Isso afeta diretamente como o Modo Família (Fase 2) vai unir esses usuários.
- Processo de build (`eas.json`) e assinatura Android (`android/app/debug.keystore`, `proguard-rules.pro`) precisam de revisão de produção (keystore de debug não deve ir para produção).

---

## Fase 2 — Modo Família

**Objetivo:** permitir que múltiplas pessoas (casal, família) compartilhem dados financeiros dentro do mesmo "grupo" (tenant), com visibilidade e permissões adequadas.

**O que já existe (parcial, hoje não funcional):**
- Conceito de `tenantId` já gravado no perfil do usuário (`useAuth.js`), embora hoje sempre igual ao próprio `uid`.
- `getBasePath(user, compartilhado)` já sabe alternar entre `users/{uid}` e `tenants/{tenantId}` — mas nunca é chamado com `compartilhado=true`. A Sprint 5 (Identidade e Avatares, ver `PROJECT_STATUS.md` seção 12) confirmou `tenants/{tenantId}` como a arquitetura oficial para esta fase, e removeu a arquitetura concorrente que existia como scaffolding morto (`membroSelecionado`/`modoFamiliaAtivo`, `compartilhadoCom`) — não há mais duas abordagens documentadas ao mesmo tempo.
- Telas de UI (`MembrosScreen`, `GerenciarMembrosModal`, `MembroSelect`) já existem e, desde a Sprint 5, todo Membro tem `membroId` estável e avatar — falta só ligá-las a um tenant real e à navegação ativa.

**O que falta:**
- Um contexto real de "família/tenant ativo" (mencionado em comentário no código como `ModoFamiliaContext`, nunca criado).
- Migração de dados: decidir como um usuário existente "entra" em um tenant compartilhado sem perder o histórico já gravado em `users/{uid}`.
- Regras de Firestore que garantam que membros de um tenant só acessem dados do próprio tenant.
- Modelo de permissões dentro da família (todo mundo edita tudo? existe um "admin"?) — decisão de produto, não só técnica.

**Risco de arquitetura a evitar:** implementar Modo Família como "mais um `if` espalhado pelos hooks atuais" em vez de um hook genérico de acesso a dados que abstraia o caminho `users/` vs `tenants/` — o `if` que já tinha começado a aparecer em `useModelos.js` foi removido na Sprint 5 justamente por não ser essa abordagem. Resolver a duplicação de hooks (ver `ARQUITETURA.md`, seção de dívida técnica) **antes** desta fase reduz muito o retrabalho aqui.

**Não confundir com Colaboração entre Usuários** (discovery registrado em 2026-08-07, ver `COLABORACAO_DISCOVERY.md` e `DISCOVERY_COLABORACAO_VS_FAMILIA.md`; proposta de arquitetura concreta da V1 em `COLABORACAO_ARQUITETURA_V1.md`, 2026-08-10, ainda não implementada): são dois modelos diferentes, não dois níveis do mesmo recurso. Modo Família = fonte única de dados compartilhada (`tenants/{tenantId}`, esta fase). Colaboração = cópias independentes de lançamentos trocadas entre contas separadas (amigos, viagens, divisão pontual) — ainda **sem fase própria neste roadmap**, recomendada nos discoveries como possivelmente anterior a esta fase, mas essa recomendação não foi consolidada em decisão de roadmap.

---

## Fase 3 — Versão Web

**Objetivo:** o mesmo produto acessível via navegador, reaproveitando o máximo possível de lógica de negócio (hooks, contexts) já escrita para mobile.

**Facilitadores já existentes:** `react-native-web` já está no `package.json` e há um `public/index.html`/`dist/` de build web — indício de que a viabilidade técnica já foi testada.

**O que precisa estar pronto antes:**
- Lógica de negócio (hooks) desacoplada de componentes visuais React Native específicos (hoje alguns hooks têm acoplamento leve com UI, ex.: `global.alertaGlobal` chamado dentro de `useCartoes`/`useEmprestimos`).
- Componentes de layout "gordos" (`TelaPadrao.js`, `SaidasScreen.js`) separados em: lógica de tela (reaproveitável) vs. apresentação nativa (não reaproveitável em Web sem adaptação).
- `globalStyles.js` revisto — um arquivo de estilos pensado para mobile puro tende a precisar de ajustes para responsividade web.

---

## Fase 4 — Modo Empresa

**Objetivo:** atender Pequenas Empresas e Empresas — múltiplos usuários com papéis (admin, financeiro, colaborador), categorias/relatórios com cara de negócio (ex: CNPJ, notas fiscais, centro de custo).

**Depende de:** Modo Família (Fase 2) já ter resolvido o problema geral de "múltiplos usuários compartilhando um mesmo espaço de dados" — Empresa é uma extensão desse mesmo conceito de tenant, com um modelo de permissões mais granular.

**Já existe um sinal no código:** `tipoUsuario: "pessoa_fisica" | "empresa"` já é gravado no perfil desde o registro (`useAuth.js`), com `tipoDocumento` (CPF/CNPJ) — a diferenciação de tipo de conta já nasceu prevista, mesmo que ainda sem comportamento diferente no app.

---

## Fase 5 — Premium (Assinaturas)

**Objetivo:** monetização via planos pagos, com limites/recursos diferenciados por plano.

**Já existe um sinal no código:** campo `plano: "free"` já é gravado no perfil do usuário desde o registro — mas nenhum hook, tela ou regra hoje verifica esse campo. É só um dado solto.

**O que precisa existir antes de implementar:**
- Definição de produto: o que é gratuito vs. pago (nº de cartões? categorias customizadas? modo família com mais de N membros? relatórios avançados?).
- Um ponto único de verificação de plano (idealmente no mesmo hook genérico de acesso a dados sugerido na Fase 2), para não espalhar `if (profile.plano === 'premium')` pelo app inteiro.
- Integração de pagamento (não avaliada nesta análise — depende de plataforma: Google Play Billing / Apple IAP / Stripe para Web).

---

## Fase 6 — IA

**Objetivo:** recursos inteligentes sobre os dados financeiros já existentes (ex: categorização automática de gastos, previsão de saldo, alertas de padrão de consumo, assistente de planejamento).

**Por que é a última fase:** IA sobre dados financeiros só entrega valor real depois que o modelo de dados estiver estável (Modo Família e Empresa já definidos) — treinar/orientar heurísticas sobre uma estrutura de dados que ainda vai mudar (ex: `users/` vs `tenants/`) geraria retrabalho.

**Facilitador a preparar com antecedência:** manter os dados financeiros com estrutura consistente e categorização já normalizada (hoje `CategoriaSelect.js` mistura categorias hardcoded com customizadas via `AsyncStorage` local — isso precisaria migrar para Firestore antes de qualquer IA conseguir "ver" as categorias de todos os usuários de forma agregada, se esse vier a ser o caso).

---

## Princípio geral entre fases

Sempre que uma decisão técnica for tomada **na fase atual** e for apenas paliativa (não sobrevive à próxima fase), isso deve ser dito explicitamente no momento da proposta — não deixado implícito para descobrir depois.

---

## Atualização — Product Discovery (2026-07-24)

Análise de produto/UX/negócio (ver `PRODUCT_DISCOVERY.md`) sugeriu adições às fases já definidas acima. Nenhuma fase foi removida ou reordenada — estas são camadas adicionais de escopo a avaliar quando cada fase for iniciada.

| Fase | Adições sugeridas pelo Product Discovery |
|---|---|
| Fase 0 — MVP Mobile / Publicação | Lembrete local de vencimento (sem servidor, via notificação agendada no aparelho) · PIN/biometria ao abrir o app · Tela de privacidade/exclusão de conta (possível exigência de política do Google Play para apps com criação de conta) · Onboarding sem fricção desnecessária (explicar por que documento é pedido, permitir pular) |
| Fase 2 — Modo Família | Convite por link/código (também funciona como mecanismo de crescimento orgânico) · Rateio de despesas entre membros (quem deve para quem) |
| Fase 3 — Versão Web | Sem adição |
| Fase 4 — Modo Empresa | Considerar um "Modo MEI" mais simples como degrau intermediário antes do Modo Empresa completo — nicho grande e desatendido no mercado brasileiro, e o dado (`tipoUsuario`/CNPJ) já existe desde o cadastro |
| Fase 5 — Premium | Definir tiers concretos: histórico estendido, relatórios/exportação, família ampliada, MEI/Empresa |
| Fase 6 — IA | Categorização automática por regra simples (não é IA) pode entregar valor percebido parecido antes da fase de IA de verdade |
| **Nova fase a avaliar** | **Open Finance / Integração Bancária** — não estava contemplada nas fases originais. Importação automática de transações é apontada pelo discovery como a maior alavanca de retenção de longo prazo do produto, mas envolve regulação e parceria bancária — avaliar posicionamento (depois de Web, antes ou junto de Modo Empresa) quando o roadmap for revisitado |

---

## Atualização — Menu do Usuário / Hub de Configurações (2026-07-27)

Nova diretriz de arquitetura e UX: criar um hub central de conta/configurações, acessado pelo cabeçalho (ver `ARQUITETURA.md` seção 11 para o desenho técnico completo, e `PROJECT_STATUS.md` para o escopo da Sprint 2). Esse hub não é só um item de MVP — é a estrutura que várias fases futuras vão usar como ponto de encaixe, sem precisar reorganizar a interface de novo:

| Fase | Como o Hub se conecta a ela |
|---|---|
| Fase 0 — MVP Mobile | Resolve o bloqueador do logout ausente; categoria "Conta" nasce já com nome/e-mail/sair. |
| Fase 2 — Modo Família | Categoria "Membros" passa a ter um local oficial de administração (hoje só existia dentro dos seletores); consolida a lógica em `useMembros.js`, único ponto a evoluir quando o Modo Família precisar de convite/permissões reais. |
| Fase 4 — Modo Empresa | "Conta" é o lugar natural para exibir/gerenciar `tipoUsuario`/papéis quando essa fase chegar. |
| Fase 5 — Premium | "Conta" é o lugar natural para mostrar o `plano` atual e um futuro upgrade — sem precisar inventar uma tela nova. |
| Fase 6 — IA / Notificações | Categoria "Notificações" já nasce com a estrutura pronta para lembretes de vencimento, metas, alertas — só falta implementar o conteúdo. |
| Product Discovery (PIN/biometria, exclusão de conta) | "Conta" e "Aparência" são os lugares naturais para esses itens quando entrarem em escopo. |

---

## Atualização — Agenda Financeira / Central de Avisos (2026-07-28)

Nova diretriz de produto, registrada no discovery da Sprint 3 (`SPRINT3_DISCOVERY.md`) e confirmada pelo usuário: o app deve evoluir de "controle" (o que já aconteceu) para "planejamento" (o que vai acontecer, o que isso significa, o que fazer a respeito). Três camadas, entregues em sprints separadas — ver `ARQUITETURA.md` seção 12 para o desenho técnico da primeira:

1. **"O que vai acontecer?"** — Agenda Financeira (calendário + linha do tempo) e Central de Avisos. ✅ Sprint 3 (2026-07-28).
2. **"O que isso significa?"** — saldo projetado, "vou fechar o mês no positivo?", "posso antecipar essa parcela?". Ainda não iniciada — a Sprint 4 acabou sendo redirecionada para a fundação de Categorias/Planejamento Financeiro (ver atualização abaixo), que essa camada também vai poder aproveitar (saldo projetado por categoria, por exemplo).
3. **"O que eu deveria fazer?"** — recomendações comparativas (investir vs. quitar dívida), alertas de padrão de gasto. Fase futura, alinhada à Fase 6 (IA) abaixo.

O hook `useEventosFinanceiros` (fonte única dos 4 domínios financeiros normalizados) é a peça que essa evolução toda usa como base — pensado desde a Sprint 3 para não precisar ser redesenhado quando as camadas 2 e 3 chegarem.

| Fase | Como a Agenda Financeira se conecta a ela |
|---|---|
| Fase 0 — MVP Mobile | Notificação local de vencimento (Product Discovery, acima) passa a ter uma sprint própria já desenhada (ver `SPRINT3_DISCOVERY.md` seção 7): reaproveita `useEventosFinanceiros` para decidir o que agendar, só falta o build nativo com `expo-notifications`. |
| Fase 2 — Modo Família | Notificação por aparelho (não por conta) é uma limitação a reavaliar quando o Modo Família tiver múltiplos usuários compartilhando o mesmo tenant — hoje cada membro precisaria configurar a própria notificação no próprio aparelho. |
| Fase 5 — Premium | Histórico estendido/relatórios (tiers já cogitados no Product Discovery) poderiam usar a mesma Linha do Tempo como base visual, olhando para trás em vez de para frente. |
| Fase 6 — IA | `useEventosFinanceiros` já separa "o que gera um evento" de "como ele é exibido/notificado" — regras de geração mais inteligentes (ex.: "gasto acima do padrão") entram nesse mesmo hook, sem mudar a camada de exibição. |
| Nova fase a considerar (Widgets) | Estudo de viabilidade feito (`SPRINT3_DISCOVERY.md` seção 8) — exige build nativo por plataforma e Swift no iOS; permanece só documentado, sem sprint definida. |

---

## Atualização — Categorias e Subcategorias / módulo Planejamento Financeiro (2026-07-28)

Mudança estrutural, não só uma tela nova: **Categoria deixou de ser um dado local
(`AsyncStorage`, por aparelho) e passou a ser uma entidade real do Firestore**, sincronizada
entre dispositivos, hierárquica (categoria → subcategoria) e referenciável por
`categoriaId` estável — em vez de comparação por texto. Ver `PROJECT_STATUS.md` seção 11
para o resumo completo e `ARQUITETURA.md` seção 13 para o desenho técnico; `SPRINT4_DISCOVERY.md`
para o raciocínio de arquitetura completo.

Isso também reorganiza como o roadmap enxerga a próxima leva de funcionalidades: em vez de
"Metas Financeiras" isolada, o produto ganha um módulo **Planejamento Financeiro**
(hub próprio no Menu do Usuário, já implementado), do qual Categorias é a primeira peça e
Metas Financeiras (Sprint 6) é a próxima — seguidas, mais adiante, de Orçamentos, Limites
por categoria e Relatórios, todas sob o mesmo hub, sem reorganizar a navegação de novo.
(A Sprint 5, entre as duas, priorizou Identidade e Avatares — ver atualização abaixo.)

| Fase | Como Categorias/Planejamento Financeiro se conecta a ela |
|---|---|
| Fase 0 — MVP Mobile | Nenhum bloqueador novo — funcionalidade aditiva, sem migração forçada dos dados existentes. |
| Fase 2 — Modo Família | Categorias já vivem em `getBasePath(user)`, mesmo padrão de `useMembros.js` — viram compartilháveis entre membros só trocando para `getBasePath(user, true)` quando essa fase resolver o gap de `tenantId` já documentado (`ARQUITETURA.md` seção 3). |
| Fase 6 — IA | `categoriaId` estável é exatamente a chave que reconhecimento de padrão (“esse usuário sempre estoura em Lazer”) precisa — sem ela, esse tipo de recurso ficaria refém de comparação de texto frágil. |
| Camada 2 do roadmap da Agenda Financeira ("o que isso significa?", acima) | Saldo/gasto projetado por categoria passa a ser possível assim que essa camada for construída — Categorias entrega a chave estável que faltava. |
| Novo módulo: Planejamento Financeiro | Categorias (✅ Sprint 4) → Metas Financeiras (Sprint 6, próxima) → Orçamentos/Limites por categoria → Relatórios — todas no mesmo hub, todas em cima da mesma base de dados. |

---

## Atualização — Identidade e Avatares (2026-07-30)

A Sprint 5 unificou "usuário autenticado" e "Membro" (todo usuário ganha um membro-espelho,
`ehProprietario: true`) e unificou "Comprador" (cartão) com "Membro" (entrada) num único
conceito (`membroId`/`membroNome`), além de dar a cada Membro um avatar vetorial gerado
automaticamente (DiceBear/`avataaars`) com editor completo. Ver `PROJECT_STATUS.md` seção 12
para o resumo completo e `SPRINT5_DISCOVERY.md` para o raciocínio de arquitetura.

Duas decisões desta sprint afetam diretamente fases futuras deste roadmap:
- **Fase 2 — Modo Família**: `tenants/{tenantId}` confirmado como a arquitetura oficial
  (ver acima); a arquitetura concorrente que existia como scaffolding morto foi removida.
  `membroId` estável em todos os lançamentos de entrada/cartão é a base sobre a qual o
  vínculo "Membro → conta real" (Fase 2) e "lançamento vinculado a outro usuário"
  (reembolso/despesa compartilhada, ideia registrada no discovery) podem ser construídos sem
  migração de dados.
- **Fase 6 — IA**: o campo `motor` no formato do avatar (`{ tipo, motor, versao, dados }`)
  permite trocar ou complementar o motor de geração (ex.: um avatar gerado por IA) sem
  quebrar avatares já existentes.

---

## Atualização — Entidade Cartões / Carteira (2026-08-05)

Sprint 6: "Cartão" deixou de ser uma string livre digitada em cada compra e virou uma
entidade própria (`users/{uid}/carteira`, via `useCarteira.js`), no mesmo desenho de
Categorias e Membros. Ver `PROJECT_STATUS.md` seção 14 e `ARQUITETURA.md` seção 16 para o
desenho técnico completo.

| Fase | Como a Entidade Cartões se conecta a ela |
|---|---|
| Fase 2 — Modo Família | Cartões vivem em `getBasePath(user)` sem `compartilhado=true`, mesma posição de `categorias`/`membros` — viram compartilháveis entre membros da família só trocando essa chamada, quando o gap de `tenantId` (ver seção 3 de `ARQUITETURA.md`) for resolvido. Útil desde já: uma família real costuma ter cartões titulares/adicionais compartilhados entre seus membros. |
| Fase 5 — Premium | O modelo de dados já reserva espaço para `limite`, `bandeira`, `cashback`, `anuidade`, `programa de pontos` (não implementados nesta sprint) — candidatos naturais a diferenciação de tier quando os planos pagos forem definidos (ex.: número de cartões cadastrados, alertas de fatura). |
| Fase 6 — IA | `cartaoId` estável é a mesma chave que reconhecimento de padrão de gasto por cartão (ex.: "esse cartão você usa mais para Lazer") precisaria — sem ela, esse tipo de recurso ficaria refém de comparação de texto frágil, mesmo raciocínio já registrado para `categoriaId` acima. |
| Nova fase a considerar (Open Finance, seção Product Discovery) | Um cartão cadastrado com identidade própria (nome, banco, cor, vencimento) é a estrutura de dados natural para receber, no futuro, uma importação automática de fatura por Open Finance — não implementado, só uma base que não precisaria ser redesenhada quando essa fase for avaliada. |

## Atualização — App de organização pessoal com módulos (2026-10-20)

Decisão do usuário: o app deixa de ser só de organização financeira e passa a ser de **organização
pessoal/familiar com módulos**. Finanças é o primeiro (e hoje o único funcional).

- **Feito (2026-10-20):** tela inicial ("casa", `InicioScreen`) é a 1ª tela do app — card de
  Finanças (só o nome) + 4 cards "Em breve" **sem nome** (decisão do usuário). Finanças abre as abas
  de sempre; o ⌂ no cabeçalho volta à tela inicial.
- **Módulos planejados** (um por vez, cada um com proposta própria). Atualizado em 2026-10-22 — já
  aparecem na tela inicial como "Em breve", com nome e uma frase ao tocar (aprovadas pelo usuário):
  - **Mercado** (antes "compras"): "Monte sua lista de compras e, ao finalizar, o total vira um gasto
    em Finanças automaticamente."
  - **Saúde** (amplia "crianças: vacinas, consultas" para a família toda): "Consultas, exames,
    vacinas e remédios da família num só lugar, com lembretes."
  - **Hábitos** (✅ entregue na 1.24.0, 2026-12-22 — ver `PROJECT_STATUS.md` 5.7): "Acompanhe hábitos do dia a dia, como beber água, ler e se exercitar, com metas e a
    sequência de dias seguidos."
  - **Limpeza** (pedido do usuário, 2026-10-23): organizar a limpeza da casa — o que limpar e quando
    (tarefas que se repetem: semanal, quinzenal, mensal), quem fica com cada uma. Detalhes a definir
    na proposta; conversa com Mercado (produtos de limpeza na lista) e com o Modo Família (dividir
    tarefas entre os membros). Ainda não aparece na tela inicial.
  - Também anotados antes: **lista de tarefas** (to-do); outras coisas das **crianças** (escola,
    atividades). Um card "Em breve" sem nome continua na tela inicial (sugere que vem mais).
  - Ideia do produto (usuário): o app ser **completo** — a pessoa não precisar anotar as coisas em mil
    lugares nem ter mil apps.
- **Outros módulos sugeridos** (2026-10-22, anotados a pedido do usuário — **não iniciar sem alinhar**).
  O diferencial é os módulos **conversarem entre si**, principalmente com Finanças:

  | Módulo | O que faz | Conversa com | Por que vale |
  |---|---|---|---|
  | **Casa** | Contas da casa, manutenção (filtro, gás, dedetização), garantias e manuais | Finanças (manutenção vira gasto), Agenda (lembretes) | Ninguém lembra quando trocou o filtro nem onde está a garantia |
  | **Veículo** | Revisões, óleo, IPVA, seguro, licenciamento, abastecimentos | Finanças (abastecer vira gasto; IPVA vira conta com vencimento), Agenda | Dor de todo dono de carro; muito pedido em apps de finanças |
  | **Documentos** | Vencimentos de CNH, passaporte, RG das crianças, seguros, contratos | Agenda (avisa antes de vencer) | Simples de fazer e muito útil |
  | **Assinaturas** | Streaming, academia, apps: custo mensal e data de renovação | Finanças (já são gastos fixos, ganham visão própria) | Mostra o gasto com assinaturas "esquecidas" |
  | **Metas e sonhos** | Viagem, reserva de emergência, troca de carro — valor e prazo | Finanças e Investimentos (meta de investimento já existe) | Motivo para abrir o app; reaproveita o que existe |
  | **Pets** | Vacinas, vermífugo, banho, ração, veterinário | Saúde (mesma ideia), Finanças, Mercado (ração na lista) | Público fiel e engajado |
  | **Cardápio da semana** | Planejar as refeições da semana | Mercado (ingredientes vão para a lista) | Fecha o ciclo cardápio → lista → gasto |
  | **Viagens** | Roteiro, reservas, checklist de mala, orçamento | Finanças (gastos da viagem), Tarefas | Uso pontual, mas marcante |

  **Prioridade sugerida** (força da conexão com o que já existe × esforço): 1) Mercado (já anunciado,
  fecha o ciclo com Finanças); 2) Assinaturas ou Metas (aproveitam dados que o app já tem — entrega
  rápida); 3) Saúde e Hábitos (já anunciados); 4) Veículo, Casa e Documentos (pacote de "lembretes da
  vida adulta" usando a Agenda).
  **Com muitos módulos**, ganha força a ideia já anotada de a pessoa **escolher quais módulos aparecem**
  (o app continua simples para quem só quer Finanças).
- **Prévia na tela inicial (2026-10-20, posição/ordem a decidir):** atalhos rápidos (+ Gasto/Entrada/Compra), resumo no card de Finanças e o olho no cabeçalho. "Para hoje" e o destaque "Próximos 7 dias" saíram em 2026-10-21 (o 📅 do topo já leva à agenda). A "Agenda Financeira" passou a se chamar **Agenda**, para receber itens de outros módulos no futuro.
- **Para decidir — atalhos da tela inicial** (anotado em 2026-10-21; hoje o atalho leva à aba de
  Finanças e lá abre o formulário):
  1. **Abrir o formulário na própria tela inicial, sem trocar de tela:**
     - **A (recomendado):** tirar a lógica de "criar lançamento" de Entradas/Saídas para um lugar único
       (hook compartilhado) usado pelas duas telas e pela tela inicial — um código só para criar.
       Reorganização média, estrutural (proposta antes).
     - **B:** copiar a lógica de criação para a tela inicial — rápido, mas duplica código de dinheiro
       (correção futura num lugar pode não chegar no outro). Não recomendado.
     - Regra a decidir: na tela inicial não há mês selecionado — o lançamento entra no mês atual ou no
       mês da data (vencimento/recebimento) escolhida? Recomendado: mês da data.
  2. **Um botão só, que pergunta o tipo (Entrada · Gasto · Compra no cartão):**
     - **A (recomendado):** escolha no topo do próprio formulário ("+ Novo lançamento"); trocar a
       escolha troca os campos — sem janela extra. Combina com o 1A (formulário único, abrível de
       qualquer lugar, até de um atalho no ícone do app).
     - **B:** menu que se abre no próprio botão, como o "+" de Saídas (`FabMenu`, já estável).
     - **C:** janela "Qual tipo?" antes do formulário — duas janelas seguidas; no iPhone exige a troca
       segura de modais (`useTrocaDeModal`). A mais trabalhosa.
- **Para depois:** em Configurações, o usuário escolher **abrir o app direto num módulo** (em vez da
  tela inicial).
- Pendente antes da loja: **nome do app** mais amplo que "Financeiro".

## Atualização — Novo desenho do cartão de crédito (2026-10-21)

- **Feito:** `CartaoVisual` redesenhado (referência do usuário): bandeira e "•••• 1234" no topo, valor
  em destaque, nome e vencimento embaixo. **Bandeira escolhida no cadastro** (Visa, Mastercard, Elo,
  Amex, Hipercard, Outra) — o app não guarda o número do cartão (dado sensível), só os 4 últimos
  dígitos, então não dá para detectar pela numeração. Logos desenhados com texto/formas (não as
  imagens oficiais). Valor em destaque: **fatura do mês** em Cartões → Por cartão e na escolha de
  cartão dos formulários; **limite** (campo novo, opcional) em Gerenciar cartões e na prévia do
  cadastro.
- **Para depois:** **carteira empilhada** em Cartões → Por cartão — cartões sobrepostos mostrando só a
  faixa de cima (bandeira e dígitos), o da frente aberto; tocar troca o da frente (animação).

## Ideias registradas para depois (2026-10-14)

Anotadas a pedido do usuário — **não iniciar sem alinhar**.

- **Visão: app de organização pessoal/familiar com módulos** — Finanças vira um módulo; outros
  candidatos: hábitos, informações das crianças, lista de tarefas, lista de compras. Recomendação
  registrada: publicar primeiro o que existe e acrescentar módulos um por vez; priorizar módulos que
  se **conectem às finanças** (mesada, gastos por filho, lista de compras que vira gasto, divisão do
  casal) — é o diferencial frente aos apps de organização familiar já existentes. Decidir **nome do
  app** mais amplo que "Financeiro" antes da publicação na loja. Navegação precisará de uma "casa"
  com os módulos.
- **Módulos escolhíveis** — a pessoa escolhe quais módulos aparecem (simplicidade). Baixar módulos
  sob demanda não é viável (lojas restringem código novo baixado depois; e o ganho de espaço seria
  mínimo — telas pesam dezenas de KB; dados de um módulo só existem se ele for usado).
- **Notificações + badge no ícone** — locais (ex.: vencimento amanhã, sem servidor; já previsto
  como "lembrete local de vencimento") e push (ex.: Colaboração; precisa de servidor/serviço do
  Expo). Número no ícone: iOS mostra o número; Android depende do aparelho (número ou bolinha).
  `expo-notifications` tem parte nativa → APK novo.
- **Registrar sem abrir o app** — em ordem de custo: (1) atalhos no ícone (segurar o ícone →
  "Novo gasto"), (2) ações na notificação ("Marcar como pago"), (3) widget na tela inicial (iOS
  exige Swift e não permite digitar no widget — abriria o formulário). Sugestão: atalhos primeiro.
  Todos com parte nativa → APK novo.
- **Olho interativo no login** (anotado em 2026-10-25) — a ideia original da coruja: um olho que
  pisca e "finge olhar" a senha ao mostrar/esconder. A primeira tentativa não ficou boa; o
  componente `src/components/OwlEyeToggle.js` está guardado (hoje não aparece em nenhuma tela) como
  ponto de partida — não apagar na faxina.

## Publicação na loja — o que já foi levantado (2026-10-15)

Anotado para quando a publicação for retomada — **não iniciar sem alinhar**.

- **Antes de publicar na loja (decisão do usuário, 2026-10-23): juntar os formulários de criação e edição**
  (`ModalCriacao`/`ModalEdicao` repetem os mesmos 5 tipos de lançamento em código separado — risco de um campo
  existir num e não no outro). Mudança estrutural: apresentar a proposta antes de implementar.

- **App da loja = ambiente `meu-app`** (projeto Firebase `fincanceapp-rafael`). `rafael` e convidados
  (`christian`) ficam como ambientes de teste; `marina` fora das publicações.
- **Decisões que travam o resto** (permanentes ou quase): nome do app (ligado à ideia de organização
  familiar), e-mail de contato do app, identificador do pacote (`package` — **não muda depois do
  primeiro envio**; hoje `com.rafael.anderson.souza.meuapp`).
- **Técnico (rápido)**: perfil `producao` no `eas.json` gerando AAB, channel próprio da loja (testar
  antes de chegar aos usuários), `versionCode` automático; cópia de segurança da chave de assinatura
  (`eas credentials`) — a chave já é de produção, gerada pela EAS (a antiga preocupação com
  `debug.keystore` deixou de existir com a remoção da pasta `android/`). Versão interna (`app.json`)
  igualada ao número do Sobre no build.
- **Google Play**: conta de desenvolvedor (US$ 25); contas pessoais novas exigem **teste fechado com
  12+ testadores por 14 dias** (confirmar regra vigente); ficha, capturas, classificação etária,
  "Segurança dos dados", URL de política de privacidade e de exclusão de conta (Firebase Hosting do
  projeto), conta de teste para o revisor. App Store depois (US$ 99/ano, TestFlight).
- **Dados dos testadores**:
  - quem usa o APK (`meu-app`) **não precisa de nada** — a loja usa o mesmo banco; basta entrar com a
    mesma conta;
  - quem usa o ambiente de convidados (`financeapp-christian`) pode ser trazido com uma **migração
    única**: contas via `firebase auth:export`/`auth:import` (mantém senhas e UIDs) + script copiando
    `users/{uid}/**` e as reservas de CPF. Cuidados: pessoa com conta nos dois bancos (escolher ou
    juntar), conflito de reserva de CPF, e fazer **uma vez só, perto da publicação**, com o ambiente de
    teste congelado.

## Módulo Saúde — proposta aprovada (2026-11-25)

Um card por membro; dentro, tudo da saúde dele. Fases (uma entrega por vez):

1. **Fase 1 — sem servidor:** consultas e exames (✅ entrega 1a, a testar — `PROJECT_STATUS.md` seção 5.5) →
   calendário da saúde no topo (1b, ✅ 1.18.0) → vacinas (✅ 1.19.0, com gestação e pré-natal) → ficha (✅ 1.19.1: sangue, alergias, remédios contínuos, plano, contato de emergência).
2. **Fase 2 — lembretes** (🚧 1.22.0: consultas e exames, 2026-12-14; depois vacinas, remédios com horário): notificações locais (`expo-notifications` já está no APK desde a 1.11.6, sem uso), numa
   camada comum que depois sirva a Finanças (vencimentos) e Limpeza; remédios com horário.
3. **Fase 3 — com o Blaze (decisão do usuário: depois da fase 1):** ler o cartão de vacina por foto ou PDF (Meu SUS
   Digital) com IA, num servidor nosso (a chave não pode ficar no app), sempre com conferência antes de salvar;
   anexos (receita, pedido e resultado de exame — o Storage também exige o Blaze). O Blaze destrava também as Conexões
   e a nota fiscal do Mercado: decidir uma vez para os três.

Decisões do usuário:
- **Vacinas:** calendário do **SUS e da SBIm** (rede particular), mais "outra vacina" livre. Marcar em lote, data
  opcional ("tomei", sem lembrar quando).
- **Nascimento não é obrigatório:** o app explica por que pede e a pessoa escolhe, por membro, **acompanhamento
  completo** (com nascimento: o app calcula atrasadas/próximas) ou **só registrar** (sem cálculo).
- **Campanhas** (gripe, COVID): vacina recorrente ("tomei a de 2026"); datas e público de cada campanha num documento
  de configuração no Firestore, editado pelo console (sem publicar versão) — faixa "campanha aberta" e pendência para
  quem é do público.
- **Vacina nova no calendário:** não há fonte oficial legível por programa; atualizar o arquivo e publicar por OTA
  (1–2 vezes por ano). Na fase de IA, no máximo um aviso de "parece que mudou" para aprovação — nunca automático.
- **Valor da consulta/exame:** opcional; informado, o app pergunta se vira gasto (✅ na entrega 1a).
- **LGPD:** dado de saúde é sensível — consentimento no primeiro acesso ao módulo (✅ 1.17.0); falta a linha na
  política de privacidade antes da loja; PIN/biometria ganha importância.
- **Primeiro acesso (✅ 1.17.0):** pede nascimento e plano de saúde de todos ao entrar no módulo (com data =
  completo, sem = só registrar; plano pode ficar "para depois" com bolinha na Ficha). Atendimento Plano/Particular/SUS
  na consulta; coparticipação fora por ora (vem no contracheque).
- **Vacinas — grupos especiais (radar, decisão do usuário 2026-11-25):** perguntas na Ficha (trabalha na saúde,
  doença crônica, imunossuprimido, indígena…) liberando os esquemas especiais do SUS (gripe anual para doença
  crônica, COVID a cada 6 meses para imunossuprimido, HPV 3 doses até 45 anos, varicela/dTpa para trabalhador da
  saúde, VPC20 para indígenas). Fica para uma 1.19.x, depois de validar o básico. Também no radar: Dengue Butantan-DV
  (dose única 15–59) quando virar rotina nacional.
- **Região/país no perfil (ideia do usuário, 2026-11-25 — para adaptar depois):** perguntar no cadastro (e
  editável no perfil) o país/região onde a pessoa mora. Uso imediato: o calendário de vacinas do país (ex.: quem mora
  nos EUA vê o do CDC, não o do SUS).
- **Módulo Gestação (✅ 1.20.0 implementado em 2026-11-27, a testar — pendentes em `PROJECT_STATUS.md`; texto original do pedido abaixo):**
  módulo próprio no Início, com acompanhamento completo: semana a semana, ultrassons com peso fetal estimado e percentil
  (curvas fetais — levantar fontes: OMS/INTERGROWTH/Hadlock), peso e pressão da gestante com a curva da Caderneta da
  Gestante, exames por trimestre e comparação com a gestação anterior. Decisões do usuário: a gestante registra TUDO
  dentro do módulo (não precisa ir à Saúde) — consultas e exames ficam guardados num lugar só (os itens da Saúde,
  marcados como da gestação) e aparecem nos dois módulos; o calendário é reaproveitado, no módulo Gestação só com o
  que é da gestação; na Ficha da Saúde, atalho "Gestação — semana N"; quando o bebê nasce, a gestação vira histórico
  e o bebê pode virar membro já com peso e comprimento ao nascer. Mesmo aceite de dados de saúde da Saúde. Levantar
  as curvas com fontes e revisar com o usuário antes de programar. Hoje o calendário é só o brasileiro (`src/data/calendarioVacinal.js`). Para
  preparar: o arquivo de calendário fica organizado por país (`BR` primeiro) e o app usa `BR` quando o perfil não tem
  país. Serve também, mais tarde, para moeda, formato de data e idioma — decidir junto com a publicação fora do Brasil.
- **Membros (✅ 1.17.0):** ordem dono → mais velho → mais novo → sem data na ordem de cadastro, em todo o app;
  arquivar (filha que casou: sai das listas, nada é apagado) e excluir escolhendo o que fica em Finanças.
