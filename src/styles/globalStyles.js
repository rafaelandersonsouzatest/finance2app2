// src/styles/globalStyles.js
// Estilos compartilhados do app. Cores sempre de `colors` (src/styles/colors.js);
// estilo que se repete em mais de um lugar entra aqui (regra "Estilos e cores" do
// CLAUDE.md). Verificado por src/__tests__/globalStylesConsistente.test.js:
// nada definido duas vezes, nada sem uso, nenhum nome usado que não exista.
//
// Seções:
//    1. Layout e telas
//    2. Utilitários de layout
//    3. Textos
//    4. Cards e resumo
//    5. Listas e itens
//    6. Status e progresso
//    7. Investimentos e quadro financeiro
//    8. Modais de baixo (bottom sheet)
//    9. Modais centralizados e de gerenciamento
//   10. Formulários
//   11. Botões
//   12. Botão "+" (FAB)
//   13. Abas
//   14. Seletor de data (SeletorData)
//   15. Seletor de mês (MonthYearPicker)
import { StyleSheet } from 'react-native';
import { colors } from './colors';

export const globalStyles = StyleSheet.create({
  // ── 1. Layout e telas ──────────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 1
  },
  scrollView: {
    flex: 1,
    padding: 10,
    backgroundColor: colors.background
  },
  sectionContainer: {
    gap: 16,
    paddingBottom: 16
  },
  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background
  },
  loadingText: {
    marginTop: 16,
    textAlign: 'center',
    color: colors.textPrimary
  },
  // Cabeçalhos
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 5
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "left",
    marginBottom: 16
  },
  // Logo do topo das telas de login / senha
  authLogoContainer: {
    alignItems: 'center',
    marginBottom: 40
  },
  authLogo: {
    width: 80,
    height: 80,
    borderRadius: 20,
    marginBottom: 12
  },
  // Aviso da rede de proteção contra erros (ProtecaoDeErro.js)
  errorFallbackContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    backgroundColor: colors.background
  },
  errorFallbackTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: 16
  },
  errorFallbackText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8
  },
  errorFallbackButton: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 10,
    marginTop: 28
  },

  // ── 2. Utilitários de layout ───────────────────────────────────────
  row: {
    flexDirection: 'row'
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  alignCenter: {
    alignItems: 'center'
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center'
  },
  flex1: {
    flex: 1
  },
  gap12: {
    gap: 12
  },
  gap16: {
    gap: 16
  },
  mb12: {
    marginBottom: 12
  },
  mb16: {
    marginBottom: 16
  },
  mt2: {
    marginTop: 2
  },
  mt16: {
    marginTop: 16
  },

  // ── 3. Textos ──────────────────────────────────────────────────────
  subtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 8
  },
  text: {
    fontSize: 14,
    color: colors.textPrimary
  },
  textSecondary: {
    fontSize: 12,
    color: colors.textSecondary
  },
  value: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  // Valor grande no centro de um gráfico (ex.: "Recebido" das Entradas)
  valorDestaque: {
    fontSize: 22
  },
  // Cores de texto por significado (usar junto com o estilo do texto)
  textPositive: {
    color: colors.balance // pago, quitado, desconto, conectado
  },
  textPending: {
    color: colors.pending // pendente, aguardando, valor alterado
  },
  textEarlyPayment: {
    color: colors.earlyPayment // antecipado
  },
  textDefault: {
    color: colors.textPrimary // texto comum (quando a cor alterna com uma de significado)
  },
  textIncome: {
    color: colors.income // valor de entrada
  },
  textExpense: {
    color: colors.expense // valor de saída, saldo negativo
  },
  textError: {
    color: colors.error // vencido
  },
  textSemibold: {
    fontWeight: '600'
  },
  textSmallBold: {
    fontSize: 12,
    fontWeight: '600'
  },
  label: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 12
  },
  // Texto auxiliar logo abaixo de um título (e-mail na Conta, versão no Sobre...)
  helperText: {
    color: colors.textSecondary,
    marginTop: 4
  },
  errorText: {
    color: colors.error,
    marginTop: 8
  },
  // Link de texto centralizado ("Criar nova conta", "Voltar"...)
  linkText: {
    color: colors.primary,
    textAlign: 'center'
  },
  // Texto cinza simples (aviso de lista vazia, descrição curta)
  mutedText: {
    color: colors.textSecondary
  },
  textCenter: {
    textAlign: 'center'
  },
  // Mensagem de confirmação na cor do app ("Solicitação enviada")
  infoText: {
    color: colors.primary,
    marginTop: 8
  },
  // Ação em texto pequeno dentro de um card ("Desbloquear", "Cancelar")
  textoAcaoPequena: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 12
  },
  textoAcaoPequenaPerigo: {
    color: colors.error,
    fontWeight: '600',
    fontSize: 12
  },
  // Título de seção dentro de uma tela de conteúdo ("Suas conexões", "Recebidas")
  // — usado junto com headerTitle
  tituloSecaoTela: {
    fontSize: 18,
    marginBottom: 12
  },

  // ── 4. Cards e resumo ──────────────────────────────────────────────
  // Cartões principais
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 2
    },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  // Card de cada seção do Resumo mensal (usado junto com `card`): a margem
  // negativa aproxima um card do seguinte — valor validado visualmente.
  summaryCard: {
    marginBottom: -10
  },
  // Painel de estatísticas (EstatisticasComponent): bolinha do ícone, valor,
  // legenda, divisória e o carimbo "TUDO PAGO"
  estatisticaIcone: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4
  },
  estatisticaIconePequeno: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4
  },
  estatisticaValor: {
    fontSize: 15,
    fontWeight: 'bold'
  },
  estatisticaValorPequeno: {
    fontSize: 13,
    fontWeight: '600'
  },
  estatisticaLegenda: {
    fontSize: 11,
    color: colors.textSecondary
  },
  estatisticaDivisoria: {
    borderTopWidth: 0.5,
    borderTopColor: colors.borderLight,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    marginTop: 6
  },
  carimboTudoPago: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    transform: [{ rotate: '-5deg' }],
    backgroundColor: colors.balance + '15',
    borderWidth: 1.5,
    borderColor: colors.balance,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  carimboTudoPagoTexto: {
    color: colors.balance,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  // Fundo suave na cor de um tom (bolinhas de ícone) e o texto na cor do tom
  // que ainda não tinha estilo (azul do app, roxo decorativo)
  fundoSuaveAccent: {
    backgroundColor: colors.primary + '25'
  },
  fundoSuavePending: {
    backgroundColor: colors.pending + '25'
  },
  fundoSuavePositive: {
    backgroundColor: colors.balance + '25'
  },
  fundoSuaveDecorativo: {
    backgroundColor: colors.decorativePurple + '25'
  },
  fundoSuaveEarlyPayment: {
    backgroundColor: colors.earlyPayment + '25'
  },
  fundoSuaveDecorativoVermelho: {
    backgroundColor: colors.decorativeRed + '25'
  },
  fundoSuaveDecorativoAzul: {
    backgroundColor: colors.decorativeBlue + '25'
  },
  textAccent: {
    color: colors.primary
  },
  textDecorativo: {
    color: colors.decorativePurple
  },
  // Desenho do cartão de crédito (CartaoVisual). O fundo é o degradê na cor
  // escolhida pelo usuário (dado); textos em branco por cima.
  cartaoVisual: {
    borderRadius: 20,
    padding: 18,
    justifyContent: 'space-between',
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 4
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    // borda fina clara: marca onde cada cartão termina (carteira empilhada com
    // cartões da mesma cor parecia um só — usuário, 2026-10-23)
    borderWidth: 1,
    borderColor: colors.textOnColor + '33'
  },
  // Cartão da frente na carteira empilhada: borda na cor do app (selecionado)
  cartaoVisualSelecionado: {
    borderWidth: 1,
    borderColor: colors.primary
  },
  // Cartão de trás na carteira empilhada: véu escuro por cima (profundidade)
  cartaoVisualVeuAtras: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    backgroundColor: colors.shadowColor + '66' // por cima de tudo: cartão esmaecido = não selecionado
  },
  cartaoVisualNormal: {
    height: 180
  },
  cartaoVisualCompacto: {
    height: 92,
    padding: 14
  },
  cartaoVisualArquivado: {
    opacity: 0.55
  },
  cartaoVisualNomeTopo: {
    flex: 1,
    color: colors.textOnColor,
    fontSize: 14,
    fontWeight: '600',
    marginHorizontal: 10
  },
  cartaoVisualDigitos: {
    color: colors.textOnColor,
    fontSize: 14,
    letterSpacing: 1,
    fontWeight: '600'
  },
  cartaoVisualRotulo: {
    color: colors.textOnColor + 'BF',
    fontSize: 12
  },
  cartaoVisualValor: {
    color: colors.textOnColor,
    fontSize: 26,
    fontWeight: '700',
    marginTop: 2
  },
  cartaoVisualValorCompacto: {
    color: colors.textOnColor,
    fontSize: 15,
    fontWeight: '700'
  },
  cartaoVisualResumo: {
    color: colors.textOnColor + 'D9',
    fontSize: 12,
    marginTop: 2
  },
  cartaoVisualNome: {
    color: colors.textOnColor,
    fontSize: 16,
    fontWeight: '700'
  },
  cartaoVisualNomeCompacto: {
    fontSize: 14
  },
  cartaoVisualBanco: {
    color: colors.textOnColor + 'BF',
    fontSize: 12,
    marginTop: 1
  },
  cartaoVisualVencimento: {
    color: colors.textOnColor + 'CC',
    fontSize: 12
  },
  // Abaixo dos dígitos (que ficam no canto de cima à direita)
  cartaoVisualSelo: {
    position: 'absolute',
    top: 44,
    right: 12,
    backgroundColor: colors.shadowColor + '66',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  cartaoVisualSeloTexto: {
    color: colors.textOnColor,
    fontSize: 11,
    fontWeight: '600'
  },
  // Logo da bandeira desenhado (texto ou formas — não as imagens oficiais)
  bandeiraTexto: {
    color: colors.textOnColor,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1
  },
  bandeiraTextoVisa: {
    fontStyle: 'italic'
  },
  bandeiraCirculo: {
    width: 20,
    height: 20,
    borderRadius: 10
  },
  bandeiraMastercardVermelho: {
    backgroundColor: colors.brandMastercardRed
  },
  bandeiraMastercardLaranja: {
    backgroundColor: colors.brandMastercardOrange,
    marginLeft: -8,
    opacity: 0.9
  },
  cardElegant: {
    backgroundColor: colors.cardBackground,
    borderRadius: 14,
    padding: 18,
    marginBottom: 18,
    elevation: 4,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 3
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
    letterSpacing: 0.2
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.expense,
    letterSpacing: -0.3
  },
  // Bolinha vermelha com o número de pendências, no canto do sino
  contadorPendencias: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    paddingHorizontal: 2,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center'
  },
  contadorPendenciasTexto: {
    color: colors.textOnColor,
    fontSize: 9,
    fontWeight: '700'
  },
  // "‹ ⌂" que volta à tela inicial, no topo das telas de um módulo: o mesmo
  // cabecalhoBotao, mais largo (seta + casinha) e na cor do app
  botaoInicio: {
    width: 'auto',
    flexDirection: 'row',
    paddingHorizontal: 4,
    backgroundColor: colors.primary + '15',
    borderColor: colors.primary + '40',
    marginLeft: 0,
    marginRight: 8
  },
  // Voltar (‹) das telas de dentro: mesmo botão quadrado, no lugar do ‹⌂ (1.25.0)
  botaoVoltar: {
    marginLeft: 0,
    marginRight: 8
  },
  // Cabeçalho único das telas da pilha (CabecalhoDoModulo.js, 1.25.0): mesmas
  // margens do topo de Finanças (16 dos lados); o topo soma a faixa da hora.
  cabecalhoTela: {
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingBottom: 8
  },
  // Nome do módulo ao lado do ⌂ no topo das telas de um módulo ("⌂ Finanças")
  cabecalhoModuloNome: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary
  },
  // Tela inicial: cabeçalho grande (CabecalhoUsuario destaque)
  cabecalhoDestaque: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  cabecalhoDestaqueIdentidade: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  cabecalhoDestaqueSaudacao: {
    fontSize: 14,
    color: colors.textSecondary
  },
  cabecalhoDestaqueNome: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary
  },
  // Botão quadrado do topo (olho, agenda, avisos, configurações) — o mesmo em
  // todas as telas
  cabecalhoBotao: {
    width: 30,
    height: 30,
    borderRadius: 9,
    padding: 0,
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6
  },
  // Tela inicial: cards dos módulos (InicioScreen)
  moduleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12
  },
  moduleCard: {
    width: '48%',
    minHeight: 120,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.borderLight,
    justifyContent: 'space-between'
  },
  // Módulo principal (Finanças): largura inteira, borda na cor do app
  moduleCardFeatured: {
    width: '100%',
    borderColor: colors.primary
  },
  // Módulo ainda não disponível
  moduleCardSoon: {
    opacity: 0.5,
    borderStyle: 'dashed'
  },
  // Módulo ainda não disponível, mas com nome (prévia ao tocar): tracejado,
  // sem ficar apagado
  moduleCardEmBreve: {
    borderStyle: 'dashed'
  },
  moduleCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 12
  },
  moduleCardSoonText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 12
  },
  // Resumo dentro do card de Finanças ("A pagar · A receber")
  moduleCardResumo: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4
  },
  // Título de seção da tela inicial ("Atalhos", "O que vamos organizar hoje?")
  inicioSecaoTitulo: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 24,
    marginBottom: 10
  },
  // Botão só de texto da tela inicial ("Pronto" ao organizar, "Entendi" da dica)
  inicioBotaoTexto: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '700'
  },
  // Dica que aparece uma vez ("segure um módulo para mudar a ordem")
  inicioDica: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary
  },
  inicioDicaTexto: {
    color: colors.textPrimary,
    fontSize: 14
  },
  // Atalhos rápidos ("+ Gasto", "+ Entrada", "+ Compra")
  atalhosLinha: {
    flexDirection: 'row',
    gap: 10
  },
  atalhoBotao: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  atalhoTexto: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 6
  },
  // Mini Resumo
  miniResumoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: -12
  },
  miniCard: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    borderRadius: 10,
    padding: 10,
    marginHorizontal: 4,
    elevation: 2,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 1
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderLeftWidth: 4,
    marginBottom: -12
  },
  miniCardTitle: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center'
  },
  miniCardValue: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 4
  },
  // Nota menor ainda, embaixo da nota ("(Gastos + Empréstimos)")
  miniCardNotePequena: {
    fontSize: 9
  },
  miniCardNote: {
    fontSize: 10,
    color: colors.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 2
  },

  // ── 5. Listas e itens ──────────────────────────────────────────────
  // Por pessoa (1.25.3, CabecalhoPessoa.js): rosto de quem não é membro,
  // linha de cima de cada bloco e o botão "Por data / Por pessoa"
  rostoSemCadastro: {
    borderRadius: 999,
    backgroundColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cabecalhoPessoaNome: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600'
  },
  cabecalhoPessoaInfo: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 1
  },
  cabecalhoPessoaTotal: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8
  },
  alternarVisao: {
    flexDirection: 'row',
    gap: 6,
    padding: 4,
    marginBottom: 12,
    backgroundColor: colors.cardBackground,
    borderRadius: 12
  },
  alternarVisaoBotao: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent'
  },
  alternarVisaoBotaoAtivo: {
    backgroundColor: colors.primary + '1F',
    borderColor: colors.primary
  },
  alternarVisaoTexto: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600'
  },
  alternarVisaoTextoAtivo: {
    color: colors.primary
  },
  // Card de compra no cartão (GastoCartaoCard). A faixa à esquerda, o nome e a
  // barra de parcelas usam a cor do cartão, que é dado (vem do cadastro).
  gastoCartaoCard: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: colors.cardBackground,
    borderLeftWidth: 4,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 2
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3
  },
  gastoCartaoNome: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6
  },
  gastoCartaoDescricao: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
    lineHeight: 22
  },
  gastoCartaoPessoa: {
    color: colors.textSecondary,
    fontSize: 14
  },
  gastoCartaoValor: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: 'bold'
  },
  gastoCartaoProgresso: {
    height: 6,
    backgroundColor: colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8
  },
  gastoCartaoProgressoFill: {
    height: '100%',
    borderRadius: 3
  },
  gastoCartaoVencimento: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary + '0F',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12
  },
  gastoCartaoVencimentoLabel: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6
  },
  gastoCartaoVencimentoValor: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: 'bold'
  },
  gastoCartaoRodape: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 12,
    marginTop: 4
  },
  // Botão de status (Aguardando / Pago / Antecipada); o fundo vem do tom
  // (fundoSuave*) e o texto de textSmallBold + text<Tom>
  gastoCartaoStatusBotao: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20
  },
  // Card simples de item (convites, propostas, solicitações, seleção de conexões)
  itemCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10
  },
  itemCardTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600'
  },
  itemCardSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2
  },
  // Itens da lista
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    elevation: 2,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 1
    },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  itemPendente: {
    opacity: 0.3
  },
  listItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  listItemIcon: {
    marginRight: 12
  },
  listItemInfo: {
    flex: 1
  },
  listItemTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0.1
  },
  listItemSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
    fontWeight: '400'
  },
  // Item de lista com faixa colorida à esquerda (histórico de parcelas):
  // largura da faixa + cor por situação
  parcelaCard: {
    borderLeftWidth: 4
  },
  borderLeftPositive: {
    borderLeftColor: colors.balance
  },
  borderLeftPending: {
    borderLeftColor: colors.pending
  },
  borderLeftEarlyPayment: {
    borderLeftColor: colors.earlyPayment
  },
  borderLeftIncome: {
    borderLeftColor: colors.income
  },
  borderLeftExpense: {
    borderLeftColor: colors.expense
  },
  listItemStatus: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500'
  },
  listItemActions: {
    alignItems: 'flex-end'
  },
  // Par "rótulo / valor" em grade de 2 colunas (detalhes do cartão); o
  // rótulo usa textSecondary
  indicadorValor: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2
  },
  // Linha que separa as seções de uma janela de detalhes
  divisoriaSecao: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 12
  },
  listItemAmount: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    letterSpacing: -0.1
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 1
    },
    shadowOpacity: 0.05,
    shadowRadius: 1
  },
  iconText: {
    fontSize: 18
  },
  // Estado vazio
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40
  },
  noDataText: {
    color: colors.textEmpty,
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center'
  },
  emptySubtext: {
    color: colors.textEmptySecondary,
    marginTop: 8,
    fontSize: 14,
    textAlign: 'center'
  },

  // ── 6. Status e progresso ──────────────────────────────────────────
  statusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: 4
  },
  // Status de Empréstimos e Gastos
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    minWidth: 75,
    alignItems: 'center',
    elevation: 1,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 1
    },
    shadowOpacity: 0.05,
    shadowRadius: 1
  },
  statusBadgePaid: {
    backgroundColor: colors.badgePaid,
    borderWidth: 0.5,
    borderColor: colors.balance + '30'
  },
  statusBadgePending: {
    backgroundColor: colors.badgePending,
    borderWidth: 0.5,
    borderColor: colors.pending + '30'
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
    letterSpacing: 0.2,
    textTransform: 'uppercase'
  },
  // Barra de progresso
  progressBackground: {
    height: 8,
    backgroundColor: colors.progressBackground,
    borderRadius: 4,
    overflow: 'hidden',
    elevation: 0
  },
  // Fundo verde (barra de progresso de pagamento, botão "ativo" verde)
  backgroundPositive: {
    backgroundColor: colors.balance
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.primary,
    elevation: 0
  },

  // ── 7. Investimentos e quadro financeiro ───────────────────────────
  investmentItem: {
    gap: 5,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  investmentName: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
    marginBottom: 2,
    fontStyle: 'italic'
  },
  // Avatares no donut
  donutWrapper: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  infoRowIcon: {
    marginRight: 16,
    marginTop: 2
  },
  infoRowLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 4
  },
  infoRowValue: {
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: '500'
  },
  resumoFinanceiroContainer: {
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  // Linha de detalhe do resumo (um pouco maior que o rótulo)
  resumoFinanceiroDetalhe: {
    fontSize: 13
  },
  resumoFinanceiroLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textTransform: 'uppercase'
  },
  resumoFinanceiroValor: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginTop: 4
  },

  // ── 8. Modais de baixo (bottom sheet) ──────────────────────────────
  // Fundo escuro com a janela na base (JanelaModal e modais antigos)
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay
  },
  modalContainer: {
    backgroundColor: colors.cardBackground,
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.textPrimary,
    flex: 1
  },
  modalSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 20,
    marginTop: -12
  },
  modalSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginTop: 20,
    marginBottom: 8
  },
  modalValorAtual: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 12
  },
  modalProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4
  },
  modalBotaoAdd: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20
  },
  modalBotaoAddTexto: {
    color: colors.background,
    fontSize: 16,
    fontWeight: 'bold'
  },

  // ── 9. Modais centralizados e de gerenciamento ─────────────────────
  fullScreenModalOverlay: {
    flex: 1,
    backgroundColor: colors.overlayStrong,
    justifyContent: 'center',
    alignItems: 'center'
  },
  managementModalContainer: {
    width: '95%',
    height: '80%',
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 16
  },
  managementModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  managementModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary
  },
  modeloItemRow: {
    // Renomeado de itemContainer para ser mais específico
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  modeloItemDescricao: {
    // Reutilizando estilo já existente
    color: colors.textPrimary,
    fontSize: 16
  },
  modeloItemDetalhes: {
    // Reutilizando estilo já existente
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 4
  },

  // ── 10. Formulários ─────────────────────────────────────────────────
  // Seletor "Valor Total / Valor da Parcela" (novo empréstimo e nova compra
  // no cartão, ModalCriacao)
  seletorModo: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent'
  },
  seletorModoOpcao: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: colors.textSecondary + '10'
  },
  seletorModoOpcaoSelecionada: {
    backgroundColor: colors.primary
  },
  seletorModoTexto: {
    color: colors.textSecondary + '99',
    fontWeight: '500'
  },
  seletorModoTextoSelecionado: {
    color: colors.background,
    fontWeight: '700'
  },
  seletorModoAviso: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 10
  },
  // Botão "Sim / Não" de pago no formulário de edição (ModalEdicao); pago em
  // verde, como no resto do app
  botaoSimNao: {
    backgroundColor: colors.cardBackground,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 14
  },
  botaoSimNaoTexto: {
    color: colors.textSecondary,
    fontWeight: '600'
  },
  formContainer: {
    marginTop: -24,
    paddingTop: 16
  },
  input: {
    backgroundColor: colors.background,
    color: colors.textPrimary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  inputError: {
    borderColor: colors.error // Borda vermelha para indicar erro
  },
  // Ícone ao lado do campo (o TextInput dentro usa [input, flex1])
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  errorMessage: {
    color: colors.error,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 2
  },
  tipoContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 4,
    marginBottom: 12
  },
  tipoBotao: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center'
  },
  tipoTexto: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.textSecondary
  },

  tipoBotaoAtivoVermelho: {
    backgroundColor: colors.expense
  },
  tipoTextoAtivo: {
    color: colors.textPrimary
  },

  // ── 11. Botões ──────────────────────────────────────────────────────
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20
  },
  // Cancelar/Salvar sempre à direita, com ou sem o Excluir à esquerda — sem o
  // marginLeft 'auto', sozinho na linha ele ia para a esquerda (criação × edição
  // em posições diferentes, 2026-10-23)
  rightButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto'
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.error,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginRight: 10 // espaço antes do grupo da direita
  },
  deleteButtonText: {
    color: colors.textOnColor,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 6
  },
  cancelButton: {
    backgroundColor: colors.textSecondary + '20',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8
  },
  cancelButtonText: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '600'
  },
  saveButton: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginLeft: 10
  },
  saveButtonText: {
    color: colors.textOnColor,
    fontSize: 16,
    fontWeight: '600'
  },
  iconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 7,
    borderRadius: 20,
    marginLeft: 6
  },
  iconButtonWarning: {
    backgroundColor: colors.pending + '20'
  },
  // Botões pequenos de ação dentro de um card (Aceitar / Recusar)
  smallButton: {
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8
  },
  smallButtonText: {
    color: colors.textOnColor,
    fontWeight: '600'
  },
  smallButtonGhost: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginRight: 8
  },
  smallButtonDangerText: {
    color: colors.error,
    fontWeight: '600'
  },
  // Botão principal de largura inteira ("Compartilhar código", "Solicitar conexão")
  botaoPrimarioLargo: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16
  },
  // Qualquer botão ainda indisponível (usar junto com o estilo do botão)
  botaoDesabilitado: {
    opacity: 0.5
  },
  // Código de conexão: caixa, texto grande e campo de digitação (Conexões)
  codigoConexaoCaixa: {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center'
  },
  codigoConexaoTexto: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 4,
    color: colors.textPrimary
  },
  codigoConexaoInput: {
    backgroundColor: colors.cardBackground,
    color: colors.textPrimary,
    fontSize: 16,
    padding: 14,
    borderRadius: 8,
    letterSpacing: 2
  },

  // ── 12. Botão "+" (FAB) ─────────────────────────────────────────────
  // Posição (position/right/bottom) vem do `useFabPosition`, a mesma regra do
  // botão simples — considera a barra de navegação do celular.
  fabMenuContainer: {
    alignItems: 'flex-end'
  },
  // 👇 REMOVIDO: 'position: absolute' daqui. O container pai já é absoluto.
  fabMenuItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
    width: '100%'
  },
  fabMenuItemLabel: {
    backgroundColor: colors.cardBackground,
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
    marginRight: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    elevation: 3,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 1
    },
    shadowOpacity: 0.15,
    shadowRadius: 2
  },
  fabMenuItemButton: {
    width: 38,
    // Um pouco maior para um toque mais fácil
    height: 38,
    borderRadius: 30,
    backgroundColor: colors.cardBackground,
    // Cor de fundo para combinar com o label
    borderWidth: 1.5,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4
  },
  fabPrimary: {
    width: 38,
    height: 38,
    borderRadius: 30,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: colors.shadowColor,
    shadowOffset: {
      width: 0,
      height: 4
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 10
  },
  fabItemsWrapper: {
    alignItems: 'flex-end'
  },

  // ── 13. Abas ────────────────────────────────────────────────────────
  topTabContainer: {
    // Renomeado de 'tabHeader' para evitar conflito
    flexDirection: 'row',
    marginBottom: -5,
    // Aumentei um pouco a margem inferior para dar mais respiro
    marginTop: -25
  },
  topTabButton: {
    // Renomeado de 'tabButton'
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    // Aumentei o padding para uma área de toque maior
    borderRadius: 10,
    borderBottomWidth: 2,
    // Aumentei a espessura para mais destaque
    borderBottomColor: 'transparent' // Inativo é transparente
  },
  topTabButtonActive: {
    // Renomeado de 'tabButtonActive'
    borderBottomColor: colors.primary // Apenas a borda inferior fica colorida
  },
  topTabButtonText: {
    // Renomeado de 'tabButtonText'
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 1
  },
  topTabButtonTextActive: {
    // Novo estilo para o texto ativo
    color: colors.textPrimary
  },
  // Barra de abas de baixo (CustomTabBar): bolha do ícone e nome da aba
  tabBolhaAtiva: {
    backgroundColor: colors.tabActiveBubble
  },
  tabRotulo: {
    fontSize: 11,
    color: colors.inactiveIcon
  },
  tabRotuloAtivo: {
    color: colors.primary
  },
  // Abas logo abaixo do cabeçalho do TelaPadrao: sobem um pouco e o fundo
  // tampa o corte
  telaPadraoAbas: {
    marginTop: -4,
    backgroundColor: colors.background,
    zIndex: 2
  },
  // Botão do olho (mostrar/esconder valores, ToggleVisibilidade): com os
  // valores escondidos, fica com fundo e borda na cor do app
  botaoVisibilidade: {
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent'
  },
  botaoVisibilidadeOculto: {
    backgroundColor: colors.primary + '20',
    borderColor: colors.primary + '40'
  },
  // Olhos da coruja (OwlEyeToggle, modo privacidade)
  olhoCoruja: {
    width: 28,
    height: 28,
    backgroundColor: colors.owlEye,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.owlEyeBorder,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden'
  },
  olhoCorujaBrilho: {
    width: 10,
    backgroundColor: colors.owlEyeShine,
    borderRadius: 5
  },
  modernTabBarContainer: {
    flexDirection: 'row',
    marginBottom: 8,
    backgroundColor: colors.background
  },
  modernTabBarTransparente: {
    backgroundColor: 'transparent'
  },
  modernTabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: 'transparent'
  },
  modernTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 0.5
  },

  // ── 14. Seletor de data (SeletorData) ───────────────────────────────
  dataContainer: {
    marginVertical: 6
  },
  dataButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingVertical: 12,
    paddingHorizontal: 14
  },
  dataIcon: {
    marginRight: 8
  },
  dataValue: {
    fontSize: 16,
    color: colors.textPrimary
  },
  // Modal principal
  dataModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: colors.overlay
  },
  dataModalBox: {
    backgroundColor: colors.background,
    marginHorizontal: 25,
    borderRadius: 16,
    padding: 16,
    elevation: 10
  },
  scrollPicker: {
    width: '30%',
    height: 220 // 🔹 fixo, não maxHeight
  },
  // Roda de uma casa só (peso de bebê, 3,420 — 1.20.10): 4 lado a lado
  scrollPickerDigito: {
    width: '16%'
  },
  scrollItem: {
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8
  },
  scrollItemAtivo: {
    backgroundColor: 'transparent'
  },
  scrollItemTexto: {
    fontSize: 18,
    color: colors.textSecondary
  },
  scrollItemTextoAtivo: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 25
  },
  // 🔹 Linha indicadora (item central)
  scrollCenterLine: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 44,
    marginTop: -22,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.primary + '60',
    zIndex: 3
  },
  // 🔹 Botões dentro do modal
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary
  },

  // ── 15. Seletor de mês (MonthYearPicker) ────────────────────────────
  datePickerContainer: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: -6
  },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  datePickerCenterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  datePickerText: {
    fontSize: 18,
    color: colors.textPrimary,
    fontWeight: '700'
  },
  todayButtonMinimal: {
    marginLeft: 8,
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'transparent',
    borderWidth: 0
  },
  todayButtonPlaceholder: {
    width: 36,
    height: 36
  },
  // Fundo quase opaco do "Conta criada" (ContaCriadaModal, sob o desfoque)
  contaCriadaFundo: {
    backgroundColor: colors.cardBackground + 'F7'
  },
  // Modal centralizado (MonthYearPicker e JanelaModal posicao="centro")
  modalOverlayCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.overlaySoft
  },
  modalBox: {
    width: '90%',
    backgroundColor: colors.cardBackground,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  // Ano entre setas ‹ 2026 ›
  monthYearHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 8,
    marginBottom: 12
  },
  // Grade de opções em 3 colunas (meses no seletor de mês, bandeiras do cartão)
  gradeOpcoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10
  },
  gradeOpcao: {
    width: '31%',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  gradeOpcaoSelecionada: {
    backgroundColor: colors.primary + '15',
    borderColor: colors.primary
  },
  modalOptionText: {
    textAlign: 'center',
    color: colors.textPrimary,
    fontSize: 16
  },
  modalOptionTextSelected: {
    color: colors.primary,
    fontWeight: '700'
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.textSecondary + '10'
  },
  modalCancelText: {
    color: colors.textSecondary,
    fontWeight: '600'
  },

  // Selo "Teste" (SeloTestador): só testador vê, em recurso ainda em teste
  seloTestador: {
    backgroundColor: colors.primary + '25',
    borderRadius: 10
  },
  seloTestadorTexto: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700'
  },

  // ── 16. Mercado (lista de compras) ──────────────────────────────────
  // 1.25.4 — escanear dentro do item: ícone ao lado do nome (cinza sem código,
  // verde com selo ✓ quando vinculado)
  botaoCodigoItem: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 10
  },
  botaoCodigoItemVinculado: {
    backgroundColor: colors.success + '1F',
    borderColor: colors.success
  },
  seloCodigoVinculado: {
    backgroundColor: colors.success,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.cardBackground
  },
  // Resposta do código lido: caixa (bateu / outro produto / novo na base)
  codigoLidoCaixa: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14
  },
  codigoLidoCaixaBateu: {
    borderColor: colors.success,
    backgroundColor: colors.success + '1A'
  },
  codigoLidoCaixaNaoBate: {
    borderColor: colors.pending,
    backgroundColor: colors.pending + '1A'
  },
  codigoLidoCaixaNovo: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A'
  },
  codigoLidoTitulo: {
    fontSize: 15,
    fontWeight: '700'
  },
  codigoLidoTituloBateu: {
    color: colors.success
  },
  codigoLidoTituloNaoBate: {
    color: colors.pending
  },
  codigoLidoTituloNovo: {
    color: colors.primary
  },
  codigoLidoTexto: {
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 21
  },
  codigoLidoDestaque: {
    color: colors.textPrimary,
    fontWeight: '700'
  },
  // O produto que o código trouxe (nome + tamanho · seção)
  produtoLidoCaixa: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14
  },
  produtoLidoNome: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600'
  },
  produtoLidoDetalhe: {
    color: colors.textSecondary,
    fontSize: 13
  },
  // Botões de largura inteira: contorno (segunda opção) e só texto (cancelar)
  botaoSecundarioLargo: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 10
  },
  botaoSecundarioLargoTexto: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '600'
  },
  botaoTextoLargo: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 4
  },
  // "Produto errado? Nos avise!" — produto que veio do catálogo compartilhado
  mercadoAvisarProduto: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600'
  },
  // Título de seção da lista (Hortifrúti, Limpeza…, No carrinho)
  mercadoSecaoTitulo: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  // Item já no carrinho: só o conteúdo fica apagado (o card continua opaco — senão o botão vermelho de excluir,
  // que fica atrás dele, aparece por baixo)
  mercadoItemNoCarrinho: {
    opacity: 0.55
  },
  mercadoTextoRiscado: {
    textDecorationLine: 'line-through'
  },
  // Sugestões do autocompletar, logo abaixo do campo
  mercadoSugestoes: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    overflow: 'hidden'
  },
  mercadoSugestaoItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  // Barra fixa de baixo: total do carrinho e "Finalizar"
  mercadoRodape: {
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight
  },
  mercadoRodapeTotal: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700'
  },
  // Escolha de unidade (un, kg, g…) e de mercado já usado
  mercadoChip: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  mercadoChipAtivo: {
    backgroundColor: colors.primary + '15',
    borderColor: colors.primary
  },
  // Botões − / + da quantidade
  mercadoQuantidadeBotao: {
    backgroundColor: colors.surface,
    borderRadius: 22
  },
  mercadoQuantidadeTexto: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center'
  },
  // Total do item / da compra: caixa destacada, rótulo e valor na cor do app
  mercadoCaixaTotal: {
    backgroundColor: colors.primary + '15',
    borderWidth: 1,
    borderColor: colors.primary + '40',
    borderRadius: 10
  },
  mercadoTotalRotulo: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600'
  },
  mercadoTotalValor: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '700'
  },
  // Compras anteriores (histórico de preço): caixa à parte, para não confundir
  // com os valores atuais
  mercadoCaixaHistorico: {
    backgroundColor: colors.surface,
    borderRadius: 10
  },
  // Linha que separa os itens do total (detalhes da compra)
  mercadoDivisoria: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight
  },
  // Imagem da câmera do leitor de código de barras
  mercadoCameraCaixa: {
    backgroundColor: colors.shadowColor,
    borderRadius: 12
  },
  // Botão de excluir que aparece ao arrastar o item para a esquerda
  mercadoArrastarExcluir: {
    backgroundColor: colors.error,
    borderRadius: 10
  },
  // Ordem dos corredores: seção sendo arrastada, "levantada" acima das outras
  mercadoSecaoLevantada: {
    borderWidth: 1,
    borderColor: colors.primary,
    elevation: 8,
    shadowOpacity: 0.25,
    shadowRadius: 8
  },
  // Orçamento da lista: barra cheia passou do orçamento (atenção, não perda)
  mercadoOrcamentoEstourado: {
    backgroundColor: colors.pending
  },
  // Legenda do calendário da Limpeza (AgendaLimpezaScreen): mesmas marcas do
  // calendário — fundo do dia previsto, ponto vermelho atrasada, ponto verde feita
  limpezaLegendaPrevista: {
    width: 14,
    height: 14,
    borderRadius: 4,
    backgroundColor: colors.primary + '18'
  },
  limpezaLegendaAtrasada: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error
  },
  limpezaLegendaFeita: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.balance
  },
  // "Desmarcar a última vez" na janela "Quando foi feito?" (DataFeitoModal)
  dataFeitoDesmarcar: {
    color: colors.error,
    fontSize: 16,
    fontWeight: '600'
  },
  // Faixa "Feito hoje · Desfazer" no rodapé da tela (AvisoDesfazer)
  avisoDesfazer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: colors.shadowColor,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6
  },
  avisoDesfazerTexto: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14
  },
  avisoDesfazerAcao: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700'
  },
  // Opções de "Finalizar compra" (à vista / cartão / não registrar)
  mercadoOpcao: {
    backgroundColor: colors.surface,
    borderRadius: 12
  },
  mercadoOpcaoTitulo: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600'
  },
  // ── 17. Saúde ───────────────────────────────────────────────────────
  // Campo de observações (várias linhas) do formulário de consulta/exame
  inputObservacoes: {
    minHeight: 80,
    textAlignVertical: 'top'
  },
  // Roleta de hora (SeletorHora): título, ":" entre as rodas e o "Sem hora"
  // no lugar do valor (mesmo botão do SeletorData)
  seletorHoraTitulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 10
  },
  seletorHoraSeparador: {
    fontSize: 25,
    fontWeight: '600',
    color: colors.primary
  },
  dataValueVazio: {
    fontSize: 16,
    color: colors.textSecondary
  },
  // Primeiro acesso da Saúde (ConfigurarSaudeScreen)
  saudeEtapaPasso: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4
  },
  saudeEtapaTitulo: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 8
  },
  saudeEtapaTexto: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: 16
  },
  // Bolinha de "falta preencher" (plano de saúde): no card do membro e na aba Ficha
  pontoPendenteCard: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.pending
  },
  // Na tela inicial: no canto do ícone do módulo, como um selo de aviso (à
  // direita do card fica o selo de teste)
  pontoPendenteInicio: {
    position: 'absolute',
    top: 12,
    left: 38,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.pending
  },
  pontoPendente: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.pending
  },
  // Legenda do gráfico de medidas com duas séries (pressão máxima/mínima,
  // olho direito/esquerdo) — mesma cor dos pontos (MedidasSaudeScreen)
  graficoLegenda1: {
    fontSize: 12,
    color: colors.chartPoint
  },
  graficoLegenda2: {
    fontSize: 12,
    color: colors.chartSecondSeries
  },
  // Balão ao tocar num ponto do gráfico (GraficoMedidas)
  graficoBalao: {
    backgroundColor: colors.cardBackground,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingVertical: 6,
    paddingHorizontal: 10,
    elevation: 4
  },
  graficoBalaoTexto: {
    fontSize: 12,
    color: colors.textPrimary,
    textAlign: 'center'
  },
  // Unidade ao lado das rodas da roleta de números (SeletorNumero)
  seletorNumeroUnidade: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textSecondary,
    marginLeft: 4
  },
  // Ficha de saúde: rótulo e valor de cada linha
  fichaRotulo: {
    fontSize: 13,
    color: colors.textSecondary
  },
  fichaValor: {
    fontSize: 16,
    color: colors.textPrimary,
    marginTop: 2
  },
  fichaAviso: {
    fontSize: 14,
    color: colors.pending,
    fontWeight: '600'
  },
  // Calendário da saúde (AgendaSaudeScreen): dia agendado (fundo azul), dia
  // escolhido (borda) e o ponto cinza da legenda ("já passou")
  calendarioDiaAgendado: {
    backgroundColor: colors.primary + '18',
    borderRadius: 6
  },
  calendarioDiaSelecionado: {
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 6
  },
  calendarioDiaTexto: {
    color: colors.textPrimary
  },
  // Dia dentro de uma campanha de vacinação (calendário da saúde, 1.20.25)
  calendarioDiaCampanha: {
    borderBottomWidth: 3,
    borderBottomColor: colors.campaign,
    borderRadius: 6
  },
  // Semana da aba Remédios (1.23.3): quadradinho do dia — verde com tudo
  // marcado, laranja com dose sem marcar, borda no escolhido, pontinho com
  // dose por vir, apagado fora do alcance (mais de 90 dias)
  remediosSemanaTexto: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center'
  },
  remediosSetaInativa: {
    opacity: 0.3
  },
  remediosDia: {
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.cardBackground
  },
  remediosDiaOk: {
    backgroundColor: colors.success + '40'
  },
  remediosDiaFaltou: {
    backgroundColor: colors.pending + '40'
  },
  remediosDiaEscolhido: {
    borderColor: colors.primary
  },
  remediosDiaInativo: {
    opacity: 0.35
  },
  remediosDiaLetra: {
    fontSize: 12,
    color: colors.textSecondary
  },
  remediosDiaNumero: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary
  },
  remediosDiaPonto: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 2,
    backgroundColor: colors.primary
  },
  remediosDiaPontoVazio: {
    backgroundColor: 'transparent'
  },
  saudeLegendaPassado: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textSecondary
  },
  saudeLegendaCampanha: {
    width: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.campaign
  },
  // Ficha de saúde (ResumoFicha): telefone que liga, alergia em destaque e a
  // versão "Mostrar ficha" em letra grande
  fichaTelefone: {
    color: colors.primary,
    textDecorationLine: 'underline'
  },
  fichaAlergia: {
    color: colors.error,
    fontWeight: '600'
  },
  fichaGrandeNome: {
    fontSize: 30,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 4
  },
  fichaGrandeRotulo: {
    fontSize: 16,
    color: colors.textSecondary
  },
  fichaGrandeValor: {
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: 2
  },
  fichaGrandeSangue: {
    fontSize: 40,
    fontWeight: 'bold',
    color: colors.error
  },
  // Vacinas (AbaVacinas): linha de estado de cada dose, na cor do estado
  vacinaEstadoAtrasada: {
    fontSize: 14,
    color: colors.error,
    fontWeight: '600'
  },
  vacinaEstadoAgora: {
    fontSize: 14,
    color: colors.pending,
    fontWeight: '600'
  },
  vacinaEstadoProxima: {
    fontSize: 14,
    color: colors.primary
  },
  vacinaEstadoParticular: {
    fontSize: 14,
    color: colors.decorativePurple
  },
  vacinaEstadoTomada: {
    fontSize: 14,
    color: colors.success
  },
  vacinaEstadoNeutro: {
    fontSize: 14,
    color: colors.textSecondary
  },
  // Excluir membro (ExcluirMembroModal): o que sai e o que fica, por tipo
  excluirMembroApagar: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.error
  },
  excluirMembroFica: {
    fontSize: 13,
    color: colors.textSecondary
  },
  // Editar membro: botão de arquivar/reativar (contorno, sem fundo)
  botaoContorno: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  botaoContornoTexto: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600'
  },
  // Etiqueta "Arquivado" ao lado do nome do membro
  etiquetaArquivado: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic'
  },
  // ── Gestação (1.20.0) ───────────────────────────────────────────────
  // Semana e dias ("24 semanas e 3 dias") e o ganho de peso em destaque
  gestacaoSemanaTitulo: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2
  },
  // Barra do caminho até 40 semanas / das consultas recomendadas
  gestacaoBarraFundo: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.progressBackground,
    overflow: 'hidden'
  },
  gestacaoBarraCheia: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary
  },
  gestacaoBarraFeita: {
    backgroundColor: colors.success
  },
  // Setas para ver outras semanas
  gestacaoBotaoRedondo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center'
  },
  // Bolinha que cresce com o bebê e o nome do alimento da semana
  gestacaoFrutaBola: {
    borderRadius: 999,
    backgroundColor: colors.chartMedian
  },
  gestacaoFruta: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
    marginVertical: 2
  },
  // "O bebê" / "O seu corpo" / "Dica" e o texto de cada um
  gestacaoBlocoTitulo: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 2
  },
  gestacaoTexto: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.textPrimary
  },
  gestacaoLink: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary
  },
  // Atalhos da tela principal (grade de 3)
  gestacaoAtalho: {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    alignItems: 'center'
  },
  gestacaoAtalhoTexto: {
    fontSize: 12,
    color: colors.textPrimary,
    textAlign: 'center'
  },
  // Situação de exame / pressão (texto à direita da linha)
  gestacaoEstadoFeito: {
    fontSize: 13,
    color: colors.success
  },
  gestacaoEstadoAgendado: {
    fontSize: 13,
    color: colors.primary
  },
  gestacaoEstadoAAgendar: {
    fontSize: 13,
    color: colors.pending
  },
  gestacaoEstadoUrgente: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.error
  },
  // Legenda do gráfico de ultrassons (esta gestação × a anterior)
  gestacaoPonto: {
    width: 10,
    height: 10,
    borderRadius: 5
  },
  gestacaoPontoAtual: {
    backgroundColor: colors.chartPoint
  },
  gestacaoPontoAnterior: {
    backgroundColor: colors.chartSecondSeries
  },
  // Cronômetro de contrações e contador de movimentos
  gestacaoCronometro: {
    fontSize: 44,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums']
  },
  gestacaoBotaoContracao: {
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  gestacaoBotaoContracaoAtivo: {
    backgroundColor: colors.expense
  },
  gestacaoBotaoContracaoTexto: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textOnColor
  },
  // Ligar para o SAMU
  gestacaoBotaoEmergencia: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.error,
    borderRadius: 10
  },

  // ---------- Contatos de emergência (Ficha de Saúde e Gestação, 1.20.2) ----------
  contatoCard: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    backgroundColor: colors.surface
  },
  contatoCardNovo: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.textSecondary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  contatoCardNome: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary
  },
  contatoCardTexto: {
    fontSize: 13,
    color: colors.textSecondary
  },
  contatoCardTelefone: {
    fontSize: 14,
    color: colors.textPrimary
  },
  // "Qual telefone?" quando o contato da agenda tem mais de um número
  contatoTelefoneLista: {
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 10,
    overflow: 'hidden'
  },
  contatoTelefoneOpcaoDivisoria: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight
  },
  contatoTelefoneOpcaoAtiva: {
    backgroundColor: colors.primary + '15'
  },

  // ---------- Busca no lugar das listas abertas (1.20.4) ----------
  campoBusca: {
    backgroundColor: colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  campoBuscaAtivo: {
    borderColor: colors.primary
  },
  campoBuscaTexto: {
    color: colors.textPrimary,
    fontSize: 16
  },
  buscaResultados: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    overflow: 'hidden'
  },
  buscaResultadoDivisoria: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight
  },
  // Filtro de vacinas marcado: a cor do grupo (atrasada, para agora, tomada...)
  vacinaFiltroAtrasada: {
    borderColor: colors.error,
    backgroundColor: colors.error + '22'
  },
  vacinaFiltroAgora: {
    borderColor: colors.pending,
    backgroundColor: colors.pending + '22'
  },
  vacinaFiltroTomada: {
    borderColor: colors.success,
    backgroundColor: colors.success + '22'
  },
  vacinaFiltroParticular: {
    borderColor: colors.decorativePurple,
    backgroundColor: colors.decorativePurple + '22'
  },
  // Consulta/exame que já passou (1.20.19): apagado, para não parecer a fazer
  listItemPassado: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderLight,
    elevation: 0,
    shadowOpacity: 0
  },
  listItemTitlePassado: {
    color: colors.textSecondary,
    fontWeight: '500'
  },
  // Visão "Por vacina" (1.20.18): cartão por vacina, quadradinho por dose
  vacinaVisoes: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 3
  },
  vacinaVisao: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 8
  },
  vacinaVisaoAtiva: {
    backgroundColor: colors.cardBackground
  },
  vacinaVisaoTexto: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600'
  },
  vacinaCartao: {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden'
  },
  vacinaCartaoCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  vacinaCartaoTitulo: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600'
  },
  vacinaCelula: {
    minHeight: 64,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 10,
    borderTopWidth: 3,
    borderTopColor: colors.cardBackground,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderRightColor: colors.borderLight,
    borderBottomColor: colors.borderLight
  },
  vacinaCelulaTomada: {
    borderTopColor: colors.success
  },
  vacinaCelulaAtrasada: {
    borderTopColor: colors.error
  },
  vacinaCelulaAgora: {
    borderTopColor: colors.pending
  },
  vacinaCelulaParticular: {
    borderTopColor: colors.decorativePurple
  },
  // Dose de campanha (1.20.20): anotada, fora do esquema
  vacinaCelulaCampanha: {
    borderTopColor: colors.campaign
  },
  vacinaCampanhaTexto: {
    fontSize: 14,
    color: colors.campaign,
    fontWeight: '600'
  },
  vacinaFaixa: {
    color: colors.campaign,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  vacinaInicioTag: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600'
  },
  vacinaCelulaRotulo: {
    color: colors.textSecondary,
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 2
  },
  vacinaCelulaDetalhe: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2
  },

  // --- Abertura animada (1.20.21): pedaços do ícone se montando ---
  // Fundo igual ao da abertura nativa (app.config.js), por cima de tudo.
  aberturaFundo: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.cardBackground,
    zIndex: 1000,
    elevation: 1000
  },
  // Cada peça tem o tamanho de uma forma do ícone (LADO_ICONE em
  // utils/aberturaAnimada.js) e cresce/encolhe com escala; o canto
  // arredondado acompanha.
  aberturaPeca: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: 13.4
  },
  aberturaPecaRedonda: {
    borderRadius: 25.8
  },
  aberturaAzul: { backgroundColor: colors.logoBlue },
  aberturaVerde: { backgroundColor: colors.logoGreen },
  aberturaRoxo: { backgroundColor: colors.logoPurple },
  aberturaLaranja: { backgroundColor: colors.logoOrange },
  // Anel do "clique" quando a forma encaixa
  aberturaAnel: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderWidth: 2,
    borderRadius: 28.4
  },
  aberturaAnelAzul: { borderColor: colors.logoBlue },
  aberturaAnelVerde: { borderColor: colors.logoGreen },
  aberturaAnelRoxo: { borderColor: colors.logoPurple },
  aberturaAnelLaranja: { borderColor: colors.logoOrange },

  // Título de cada seção da Central de Avisos (era lista própria da tela até a 1.22.1)
  tituloSecaoAvisos: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8
  },

  // --- Menu → Notificações (1.22.0): chave dos lembretes ---
  notificacoesTitulo: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary
  },
  // Notificações bloqueadas no celular
  notificacoesAviso: {
    color: colors.pending,
    marginTop: 12
  },

  // ── Hábitos (1.24.0) ────────────────────────────────────────────────
  // O que depende da cor de cada hábito (dado) está em src/styles/coresDoHabito.js.
  // Círculo do ícone (o fundo suave vem da cor do hábito)
  habitoIcone: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  habitoNome: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600'
  },
  // Chama (sequência) no card
  habitoChama: {
    color: colors.habitFlame,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 2
  },
  habitoChamaApagada: {
    color: colors.inactiveIcon,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 2
  },
  habitoChamaUnidade: {
    color: colors.textSecondary,
    fontSize: 11,
    marginLeft: 2
  },
  // Botão rápido redondo (✓ / +); cheio = feito hoje
  habitoBotaoRedondo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.inactiveIcon,
    alignItems: 'center',
    justifyContent: 'center'
  },
  habitoBotaoEscorreguei: {
    borderWidth: 1,
    borderColor: colors.habitSlip,
    borderRadius: 18,
    paddingHorizontal: 12,
    height: 36,
    justifyContent: 'center'
  },
  habitoBotaoEscorregueiTexto: {
    color: colors.habitSlip,
    fontSize: 13,
    fontWeight: '600'
  },
  // Quadradinhos da semana
  habitoLetra: {
    fontSize: 11,
    color: colors.textSecondary
  },
  habitoLetraHoje: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary
  },
  habitoQuadrado: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center'
  },
  habitoQuadradoHoje: {
    borderColor: colors.textPrimary
  },
  habitoQuadradoFuturo: {
    borderColor: colors.borderLight,
    borderWidth: 1
  },
  habitoQuadradoFaltou: {
    backgroundColor: colors.surface
  },
  habitoQuadradoFolga: {
    backgroundColor: 'transparent'
  },
  habitoQuadradoPausa: {
    borderColor: colors.inactiveIcon,
    borderWidth: 1,
    borderStyle: 'dashed'
  },
  habitoQuadradoEscorregou: {
    backgroundColor: colors.habitSlip + '33'
  },
  habitoPontoFolga: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.inactiveIcon
  },
  habitoQuadradoValor: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700'
  },
  habitoQuadradoValorEscuro: {
    color: colors.background,
    fontSize: 12,
    fontWeight: '700'
  },
  // Comemoração de marco da Chama (topo da tela)
  habitoMarco: {
    borderWidth: 1,
    borderColor: colors.habitFlame
  },
  habitoMarcoTitulo: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 2
  },
  // Mapa dos últimos meses (detalhe)
  habitoMapaCelula: {
    borderRadius: 2
  },
  habitoMapaVazio: {
    backgroundColor: colors.surface
  },
  habitoMapaNada: {
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  habitoMapaPausa: {
    backgroundColor: colors.progressBackground,
    opacity: 0.5
  },
  habitoMapaEscorregou: {
    backgroundColor: colors.habitSlip
  },
  habitoMapaMes: {
    color: colors.textSecondary,
    fontSize: 10
  },
  // Detalhe: chama / recorde / % do mês
  habitoEstatistica: {
    backgroundColor: colors.cardBackground,
    borderRadius: 10
  },
  habitoEstatisticaValor: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700'
  },
  habitoLinhaHistorico: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight
  },
  // Formulário e marcação
  habitoModelo: {
    backgroundColor: colors.surface,
    borderRadius: 12
  },
  habitoEscolhaIcone: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  habitoEscolhaCor: {
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'transparent'
  },
  habitoEscolhaCorMarcada: {
    borderColor: colors.textPrimary
  },
  habitoTipo: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  habitoDiaSemana: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  habitoContador: {
    backgroundColor: colors.surface,
    borderRadius: 10
  },
  habitoContadorTexto: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center'
  },
  habitoContadorValor: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center'
  },
  habitoOpcaoGrande: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },
  habitoOpcaoGrandeTexto: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500'
  },
  habitoOpcaoGrandeTextoEscuro: {
    color: colors.background,
    fontSize: 15,
    fontWeight: '700'
  },
  habitoArquivado: {
    backgroundColor: colors.surface,
    borderRadius: 12
  },
  // Linha do fim no card ("Dia 5 de 21 · até 12/01", "Até receber a resposta") — 1.24.1
  habitoFimTexto: {
    color: colors.textSecondary,
    fontSize: 12,
    fontStyle: 'italic'
  },
  // Exemplos das variações (menor, cinza, itálico) — 1.24.2
  habitoExemplo: {
    color: colors.textSecondary,
    fontSize: 12,
    fontStyle: 'italic'
  },
  // Botão "Comecei" / "Terminei" do jejum (a cor da borda e do texto vem do hábito)
  habitoBotaoPilula: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    height: 36,
    justifyContent: 'center'
  },
  habitoBotaoPilulaTexto: {
    fontSize: 13,
    fontWeight: '600'
  },
  // Cronômetro do jejum (tela grande, 1.24.2)
  jejumRelogio: {
    color: colors.textPrimary,
    fontSize: 44,
    fontWeight: '700',
    fontVariant: ['tabular-nums']
  },
  jejumRotulo: {
    color: colors.textSecondary,
    fontSize: 14
  },
  // Cartão "Chegou ao fim — concluiu?" no topo da tela
  habitoChegouAoFim: {
    borderWidth: 1,
    borderColor: colors.success
  },
});
