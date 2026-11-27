# Proposta — Módulo Gestação (1.20.0)

Status: **proposta para revisão do usuário** (2026-11-27). Nada programado ainda.
Decisões já tomadas pelo usuário: módulo próprio no Início; "bem completo", no estilo dos apps de acompanhamento de
gestação (semana a semana, tamanho do bebê comparado a uma fruta/alimento) + dados da gestante e exames; a gestante
registra tudo dentro do módulo; consultas e exames ficam guardados num lugar só (Saúde) e aparecem nos dois; calendário
reaproveitado, filtrado; quando o bebê nasce, vira membro.

---

## 1. O que a pessoa vê

### 1.1 Tela principal ("Minha gestação")
- **Semana e dias**: "24 semanas e 3 dias", trimestre, barra do caminho até 40 semanas, "faltam 109 dias" e a DPP.
- **Cartão do bebê da semana**: "Do tamanho de um(a) **couve-flor pequena**" + comprimento (~30 cm) e peso médio
  (~670 g) — tabela da seção 3.
- **Esta semana**: 3 blocos curtos — o bebê (desenvolvimento), o seu corpo (mudanças comuns), uma dica/lembrete.
  Texto próprio do app, escrito com base nas fontes da seção 5 (revisar antes de publicar).
- **Próximos**: próxima consulta de pré-natal, exames do trimestre que faltam, vacina da vez (dTpa a partir de 20
  semanas, VSR a partir de 28 — já existe no calendário de vacinas).
- **Atalhos**: registrar peso/pressão, ultrassom, contar movimentos, cronômetro de contrações, sinais de alerta.
- Rolar para trás/para frente pelas semanas (ver qualquer semana de 4 a 40+).

### 1.2 Pré-natal (consultas e exames)
- Lista e **calendário só com o que é da gestação** (os mesmos itens da Saúde, marcados `preNatal`/`gestacaoId`).
  Registrar aqui já marca como da gestação; o "Você foi?/Como foi" é o mesmo da Saúde.
- **Exames por trimestre (pacotes)** — "marcar todos de uma vez" na lista de exames (seção 4.3). Mostra o que já foi
  feito e o que falta no trimestre.
- Meta do Ministério da Saúde: começar até 12 semanas, **mínimo 7 consultas**; mensal até 28 sem, quinzenal 28–36,
  semanal depois de 36 (Caderneta 2026). Mostrar como "consultas feitas: 4 de 7 recomendadas".

### 1.3 Ultrassons e crescimento do bebê
- Registrar cada ultrassom: data, idade gestacional do laudo, **peso fetal estimado (PFE)** e, se quiser, comprimento
  cabeça-nádega (1º trimestre), batimentos, observações.
- **Gráfico do PFE sobre as curvas** (percentis 3/10/50/90/97), com o percentil calculado e frase neutra (seção 4.2).
- Mostrar qual curva está em uso (Hadlock por padrão; trocar para OMS) — o percentil muda conforme a curva.
- **Comparar com a gestação anterior**: os pontos da gestação passada no mesmo gráfico (outra cor).

### 1.4 A gestante
- **Peso**: peso de antes da gravidez + altura → IMC → faixa de ganho recomendada; gráfico do ganho (peso atual − peso
  de antes) por semana com a faixa (seção 4.1). Comparar com a gestação anterior.
- **Pressão**: com a referência da gestação (seção 4.4) e alerta para 16 por 11.
- As medidas vão para o **mesmo lugar das medidas da Saúde** (`ficha.medicoes`) — aparecem também em "Medidas e
  gráficos" da pessoa. Peso, pressão, glicemia (diabetes gestacional) e altura uterina.
- Vacinas da gestação (as que já existem na Saúde).

### 1.5 Ferramentas
- **Contador de movimentos** (opcional, a partir de 28 semanas): conta os chutes numa sessão, guarda o histórico. Sempre
  com o aviso oficial: procurar atendimento se o bebê ficar **mais de 4 horas sem se mexer depois de 20 semanas** ou se
  perceber que os movimentos diminuíram (seção 4.6 — as orientações divergem, por isso não há "meta" de chutes).
- **Cronômetro de contrações**: toque no começo e no fim de cada contração; mostra duração e intervalo; histórico.
- **Sinais de alerta**: a lista oficial da Caderneta (seção 4.5) com botão "Ligar para o SAMU (192)".
- **Contatos de emergência** (pedido do usuário): nome, relação (marido, mãe...) e telefone, digitados — guardados na
  gestação; um toque abre a ligação (`Linking` `tel:`, já disponível, sem dependência nova).
- **Mala da maternidade**: cria uma mala pronta no módulo **Malas** (mãe, bebê, documentos).
- **Enxoval**: cria uma lista pronta no **Mercado** (fraldas, roupinhas por tamanho...).
- **Gastos da gestação**: total do que foi lançado em Finanças ligado ao pré-natal e às listas (resumo, sem tela nova
  de Finanças).
- (Depois) **Diário e fotos da barriga** — precisa de armazenamento de fotos (Firebase Storage), que o app ainda não
  usa; fica para uma etapa própria.

### 1.6 Nascimento e histórico
- "O bebê nasceu": data, hora, peso, comprimento, perímetro cefálico, tipo de parto, nome → **cria o membro** (com data
  de nascimento, sexo e a primeira medida já lançada nas curvas da OMS) e encerra a gestação.
- Também dá para encerrar sem nascimento (perda) — com texto cuidadoso e sem perguntar o motivo.
- Gestações encerradas ficam no **histórico** (para comparar na próxima).

---

## 2. Dados (proposta técnica)

- Coleção nova **`gestacoes`** (em `users/{uid}/gestacoes` — a regra genérica de subcoleções já cobre; **não precisa
  publicar regra nova nos 4 projetos**). Hook `useGestacoes` (padrão listener + CRUD).
  ```
  { id, membroId, ativa, inicio,
    dum, dppUltrassom, dppPor: 'dum' | 'ultrassom', dpp,         // DPP vigente
    pesoAntes, altura,                                             // para o IMC e a faixa
    ultrassons: [{ id, data, semanas, dias, pfe, ccn, bcf, observacao }],
    movimentos: [{ id, inicio, fim, contagem }],
    contracoes: [{ id, inicio, fim }],
    encerradaEm, desfecho: 'nascimento' | 'perda' | null, bebeMembroId }
  ```
- **Migração**: a gestação que hoje está em `ficha.gestacao` vira um documento de `gestacoes` com o **mesmo id** (as
  consultas de pré-natal e as vacinas que apontam para `gestacaoId` continuam funcionando). A ficha deixa de guardar a
  gestação; a Saúde mostra o atalho "Gestação — semana N →".
- Consultas/exames: continuam em `consultasExames` (`preNatal`, `gestacaoId`) — um lugar só.
- Peso/pressão/glicemia: `ficha.medicoes` (como o "Adicionar medida").
- Curvas e textos: arquivos de dados no app (`src/data/gestacao*.js`), como as curvas da OMS das crianças.
- Início: módulo novo "Gestação" na grade, liberado como os outros (`recursoLiberado`). Aparece para quem tem uma
  gestação ativa ou quer começar uma (escolhe a pessoa da família).

---

## 3. Tamanho do bebê, semana a semana (para o cartão da fruta)

Comprimento: NHS (guia semana a semana) — até 19 semanas da cabeça ao bumbum, de 20 em diante da cabeça ao calcanhar
(por isso o salto na 20ª); conferido com o padrão INTERGROWTH-21st no 1º trimestre. Peso: mediana (p50) de Hadlock 1991.
Comparações: **escolha própria do app** (alimentos comuns no Brasil) — **revisar/trocar à vontade**. Até ~23 semanas a
comparação é pelo tamanho; depois, mais pelo peso/volume.

| Sem | Comprimento | Peso médio | Do tamanho de… |
|---|---|---|---|
| 4 | 2 mm | — | uma semente de gergelim |
| 5 | 2 mm | — | um grão de quinoa |
| 6 | 6 mm | — | uma lentilha |
| 7 | 1 cm | — | um grão de feijão |
| 8 | 1,6 cm | — | uma amora |
| 9 | 2,2 cm | — | uma azeitona |
| 10 | 3 cm | 35 g | um morango |
| 11 | 4,1 cm | 45 g | um figo |
| 12 | 5,4 cm | 58 g | um limão-taiti |
| 13 | 7,4 cm | 73 g | um kiwi |
| 14 | 8,5 cm | 93 g | um limão-siciliano |
| 15 | 10 cm | 117 g | uma maçã |
| 16 | 11,6 cm | 146 g | um abacate pequeno |
| 17 | 12 cm | 181 g | uma romã |
| 18 | 14 cm | 223 g | um pimentão |
| 19 | 15 cm | 273 g | uma manga |
| 20 | 25,6 cm | 331 g | uma banana-nanica |
| 21 | 26,7 cm | 399 g | uma cenoura grande |
| 22 | 27,8 cm | 478 g | um mamão papaia |
| 23 | 28,9 cm | 568 g | uma berinjela grande |
| 24 | 30 cm | 670 g | uma couve-flor pequena |
| 25 | 34,6 cm | 785 g | um repolho pequeno |
| 26 | 35,6 cm | 913 g | uma abóbora-cabotiá pequena |
| 27 | 36,6 cm | 1,06 kg | uma couve-flor grande |
| 28 | 37,6 cm | 1,2 kg | um repolho |
| 29 | 38,6 cm | 1,4 kg | um mamão-formosa pequeno |
| 30 | 39,9 cm | 1,6 kg | um abacaxi |
| 31 | 41,1 cm | 1,75 kg | um coco verde |
| 32 | 42,4 cm | 1,95 kg | um melão |
| 33 | 43,7 cm | 2,2 kg | uma abóbora-menina |
| 34 | 45 cm | 2,4 kg | um mamão-formosa grande |
| 35 | 46,2 cm | 2,6 kg | uma abóbora-moranga |
| 36 | 47,4 cm | 2,8 kg | um cacho de bananas |
| 37 | 48,6 cm | 3 kg | uma melancia pequena |
| 38 | 49,8 cm | 3,2 kg | um pacote de arroz de 3 kg |
| 39 | 50,7 cm | 3,4 kg | uma jaca pequena |
| 40 | 51,2 cm | 3,6 kg | uma melancia média |

Fontes: NHS week-by-week guide (nhs.uk/best-start-in-life/pregnancy/week-by-week-guide-to-pregnancy, lido em
2026-11-27; números sem referência primária — confiança média); Papageorghiou AT et al., Ultrasound Obstet Gynecol
2014;44:641-648 (CCN, INTERGROWTH-21st); Hadlock 1991 (abaixo). O texto sempre diz "cerca de" — cada bebê é um.

---

## 4. Referências clínicas (com fontes)

### 4.1 Ganho de peso da gestante — Brasil (Caderneta da Gestante 2026; curvas de Kac et al.)
| IMC antes da gravidez | Categoria | Ganho até 13 sem | Até 27 sem | **Até 40 sem** |
|---|---|---|---|---|
| < 18,5 | Baixo peso | +0,2 a +1,2 kg | 5,6 a 7,2 | **9,7 a 12,2 kg** |
| 18,5 a 24,9 | Eutrofia | −1,8 a +0,7 | 3,1 a 6,3 | **8,0 a 12,0 kg** |
| 25 a 29,9 | Sobrepeso | −1,6 a −0,05 | 2,3 a 3,7 | **7,0 a 9,0 kg** |
| ≥ 30 | Obesidade | −1,6 a −0,05 | 1,1 a 2,7 | **5,0 a 7,2 kg** |

- Fontes: Caderneta Brasileira da Gestante, MS, 2026 (págs. 86–91); Kac G et al., Am J Clin Nutr 2021;113(5):1351-60
  (doi 10.1093/ajcn/nqaa402); posicionamento FEBRASGO nº 2/2023 (RBGO 45(2), doi 10.1055/s-0043-1766109).
- Regras da Caderneta: ganho = peso na consulta − peso de antes; semana com 1–3 dias conta a semana completa, 4–6 dias
  a seguinte; gráfico de 10 a 40 semanas; vale para **gestante adulta com um bebê** (adolescente e gêmeos: não testado →
  o app mostra só os pontos, sem faixa). Quem passou do máximo **não deve perder peso**.
- ⚠️ **Limitação**: os valores semana a semana das curvas estão só no material suplementar do artigo (não acessível).
  Proposta: faixa desenhada ligando os pontos oficiais (0, 13, 27 e 40 semanas). Fica parecida, **não idêntica**, à da
  Caderneta — o app diz "faixa aproximada". Se você tiver acesso à tabela semanal, substituímos depois.

### 4.2 Peso fetal estimado (PFE) — percentis
- **Padrão: Hadlock 1991** — a curva mais usada nos serviços brasileiros (RBGO 2014;36(6):264, HC-FMUSP: "a curva mais
  utilizada na maioria dos serviços de excelência é a curva de Hadlock"). Hadlock FP, Harrist RB, Martinez-Poyer J.
  *In utero analysis of fetal growth: a sonographic weight standard.* Radiology 1991;181(1):129-133. Usaremos a
  **equação do artigo** (ln PFE = 0,578 + 0,332·IG − 0,00354·IG²; DP ±12,7%) para o meio-termo entre semanas, conferida
  com a tabela publicada (p3/p10/p50/p90/p97, semanas 10–40).
- **Alternativa: OMS 2017** (Kiserud T et al., PLoS Med 2017;14(1):e1002220, Tabela 11 — p2,5 a p97,5, semanas 14–40,
  aberta). O PFE da OMS usa a mesma fórmula de Hadlock, então o número do laudo é comparável.
- Frase neutra (base: ISUOG 2020, protocolo de PIG/RCF em português; Manual de Gestação de Alto Risco, MS 2022):
  - entre p10 e p90: "O peso estimado está na faixa mais comum para a idade gestacional (curva de Hadlock)."
  - abaixo de p10 / acima de p90: "O peso estimado está abaixo/acima da faixa mais comum. O médico costuma acompanhar
    mais de perto — converse com quem acompanha seu pré-natal."
  - sempre: "O peso pelo ultrassom tem margem de erro de 10 a 15%, e o percentil depende da curva usada."

### 4.3 Exames do pré-natal (pacotes por trimestre)
**Rotina do Ministério da Saúde** (Caderneta 2026, seção 4.2.1):
- **1º trimestre / 1ª consulta**: teste de gravidez; hemograma; tipagem ABO/Rh e Coombs indireto (se Rh negativo);
  eletroforese de hemoglobina; glicemia de jejum; sífilis; HIV; hepatite B; hepatite C; toxoplasmose; HTLV; urina tipo 1
  e urocultura; ultrassom obstétrico (ideal entre 7 e 12 semanas).
- **2º trimestre**: curva glicêmica (TOTG 75 g), de preferência entre 24 e 28 semanas.
- **3º trimestre**: hemograma; glicemia de jejum; Coombs indireto (se Rh negativo); sífilis; HIV; toxoplasmose (se não
  imune); urina tipo 1 e urocultura. *(Conferir na pág. 37 da Caderneta a divisão exata 2º/3º — o PDF extraído saiu
  desalinhado.)*

**"Seu médico pode pedir"** (fora da rotina do MS, comuns no Brasil):
- Ultrassom de 11–14 semanas (translucência nucal); ultrassom morfológico (20–24 semanas); ultrassom do 3º trimestre.
- Cultura para estreptococo B (35–37 semanas) — **FEBRASGO recomenda, o MS não** (Femina 2017;45(4):224-6;
  Caderno de Atenção Básica 32).
- TSH, citopatológico (preventivo) — conforme indicação.

Exames novos para a lista de exames: **eletroforese de hemoglobina**, **HTLV**, **teste rápido de gravidez** (já temos
Beta-hCG), ultrassom de translucência nucal.

### 4.4 Pressão na gestação (Caderneta 2026; FEBRASGO — Peraçoli JC et al., RBGO 2019;41(5):318-332)
- Referência: abaixo de 12 por 8. **Pressão alta: 14 por 9 ou mais (em duas medidas)**. **16 por 11 ou mais: procurar
  atendimento imediatamente.**
- Junto com pressão alta, os sinais de pré-eclâmpsia (dor de cabeça forte, inchaço repentino, visão embaçada/flashes,
  dor forte abaixo das costelas) → mensagem para procurar a UBS/urgência.

### 4.5 Sinais de alerta (Caderneta 2026, seção 2.6 — "procure atendimento imediatamente" / SAMU 192)
Pressão acima de 14 por 9 ou mais alta que o habitual; sangramento vaginal; dor abdominal forte ou persistente; febre
(37,8 °C ou mais); dor de cabeça intensa ou que não melhora; alterações na visão; dor forte na região do estômago;
dor ou ardência ao urinar; inchaço repentino no rosto, mãos ou pernas; diminuição ou ausência dos movimentos do bebê
(mais de 4 horas sem se mexer depois de 20 semanas); manchas vermelhas na pele ou olhos vermelhos; mal-estar intenso;
dor forte no peito; falta de ar; convulsão; desmaio. *(Perda de líquido e contrações antes de 37 semanas: confirmar na
seção 5.1.2 da Caderneta antes de incluir.)*

### 4.6 Movimentos do bebê
- MS (Caderneta 2026): sem protocolo de contagem — procurar atendimento se ficar mais de 4 h sem se mexer após 20 sem.
- MS (Caderno AB 32, 2012): registro diário a partir de 34 semanas; 6 movimentos em até 1 hora está bem; menos de 6
  em 2 horas seguidas → procurar a unidade.
- Reino Unido (RCOG/NHS 2024): não recomenda contagem formal; vale a percepção da mãe de que diminuiu.
- **Proposta**: contador opcional, sem "meta"; mostra a referência do MS (6 em até 1 hora) como informação e reforça
  que perceber diminuição já basta para procurar atendimento.

### 4.7 Data provável do parto (DPP)
- Pela DUM: **DUM + 280 dias** (regra de Naegele — MS, Caderno AB 32).
- Pelo ultrassom: idade gestacional do laudo na data do exame → DPP.
- Quando o ultrassom passa a valer (ACOG Committee Opinion 700, 2017/2022 — lido em fontes secundárias): diferença
  maior que 5 dias (até 8+6 sem), 7 dias (9 a 15+6), 10 dias (16 a 21+6), 14 dias (22 a 27+6), 21 dias (28+).
  **Proposta**: o app sugere ("O ultrassom indica DPP em 12/06 — usar essa data?"), a pessoa decide. Mesmo padrão da
  Caderneta, que guarda as duas idades (pela DUM e pelo ultrassom).

---

## 5. Textos "esta semana" (desenvolvimento do bebê e do corpo)
- Escritos pelo app (não copiados de outro app), curtos, neutros, para as semanas 4 a 42, com base na Caderneta da
  Gestante 2026 e no guia semana a semana do NHS.
- Antes de publicar, você revisa o conjunto (vou mandar num arquivo à parte).

---

## 6. Etapas sugeridas
- **1.20.0** — módulo no Início; criar/editar gestação (DUM ou ultrassom, peso de antes, altura); tela principal (semana,
  fruta, esta semana, próximos); pré-natal filtrado + pacotes de exames; ultrassons com percentil (Hadlock/OMS); peso
  com faixa de ganho; pressão da gestação; sinais de alerta; migração da gestação atual; atalho na Saúde.
- **1.20.1** — contador de movimentos e cronômetro de contrações.
- **1.20.2** — nascimento → cria o membro; histórico e comparação com a gestação anterior.
- **1.20.3** — mala da maternidade (Malas) e enxoval (Mercado); resumo de gastos.
- **Depois** — diário e fotos da barriga (precisa de armazenamento de fotos).

---

## 7. Para o usuário decidir
1. A lista de comparações da seção 3 (trocar o que quiser).
2. Curva padrão do bebê: **Hadlock** (a dos laudos) com opção de OMS — ok?
3. Faixa de ganho de peso **aproximada** (pontos oficiais ligados), com o aviso — ok?
4. Exames "que seu médico pode pedir" separados da rotina do MS — ok?
5. Etapas da seção 6 (ou tudo junto numa versão maior).
6. Quem vê o módulo: aparece no Início para todos (com "Começar a acompanhar uma gestação") ou só quando há uma
   gestação ativa na família?
