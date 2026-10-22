// Guardião dos estilos escritos direto no componente (regra "Estilos e cores"
// do CLAUDE.md, 2026-10-21): estilo com APARÊNCIA (cor, fonte, borda, fundo,
// sombra, opacidade…) vai para o globalStyles (src/styles/globalStyles.js) —
// nunca `style={{ ... }}` dentro do componente. Escrito direto, só ajuste de
// LAYOUT pontual (margem, padding, flex, largura/altura, posição).
//
// Sem este guardião, a centralização feita nos lotes A/B voltaria a se espalhar
// aos poucos. Ele falha quando:
//   1. um arquivo ganha um estilo com aparência escrito direto (ou um arquivo
//      novo já nasce com um) → crie/reaproveite um nome no globalStyles;
//   2. um arquivo da lista de pendências tem MENOS do que a lista diz → ótimo,
//      atualize o número (a lista só encolhe).
//
// A lista abaixo é o que já existia em 2026-10-21 (código antigo, usos únicos):
// migrar aos poucos, quando mexer no arquivo. Os outros guardiões:
// coresCentralizadas.test.js (cor escrita à mão) e
// globalStylesConsistente.test.js (nome inexistente/duplicado/sem uso).
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');

const RAIZ = path.join(__dirname, '..');

// Propriedades que são só layout — podem ficar direto no componente.
const LAYOUT = new Set([
  'flex', 'flexDirection', 'flexWrap', 'flexGrow', 'flexShrink', 'flexBasis',
  'alignItems', 'alignSelf', 'alignContent', 'justifyContent', 'gap', 'rowGap', 'columnGap',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
  'padding', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'paddingHorizontal', 'paddingVertical',
  'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight',
  'position', 'top', 'left', 'right', 'bottom', 'zIndex', 'overflow', 'aspectRatio', 'display',
  // transform: animação (valor muda a cada quadro, ex.: giro de uma seta) ou
  // posição — não tem como ir para o globalStyles (2026-10-21).
  'transform',
]);

// Estilos com aparência escritos direto que já existiam (2026-10-21; 298 em 62
// arquivos). Só encolhe. Já zerados: ConexoesScreen (32), ModalHistoricoParcelas
// (10), EstatisticasComponent (11) — 2026-10-21. Animações (transform) deixaram de
// contar em 2026-10-21.
const PENDENTES = {
  'auth/ForgotPasswordScreen.js': 1,
  'auth/LoginScreen.js': 6,
  'auth/RegisterScreen.js': 10,
  'auth/ResetPasswordScreen.js': 2,
  'components/agenda/ItemEventoFinanceiro.js': 1,
  'components/agenda/LegendaCalendario.js': 3,
  'components/AvatarEditor.js': 8,
  'components/AvatarRenderer.js': 1,
  'components/BotaoStatusPagamento.js': 1,
  'components/CartaoCard.js': 6,
  'components/CartaoSelect.js': 3,
  'components/carteira/CartoesManager.js': 2,
  'components/carteira/FormularioCartaoModal.js': 2,
  'components/CategoriaSelect.js': 6,
  'components/ContaCriadaModal.js': 8,
  'components/CustomTabBar.js': 2,
  'components/DetalhesInvestimentoModal.js': 2,
  'components/EditarMembroModal.js': 3,
  'components/ExcluirContaModal.js': 11,
  'components/GastoCartaoCard.js': 7,
  'components/GerenciarMembrosModal.js': 3,
  'components/GerenciarModelosModal.js': 17,
  'components/ItemConviteDivisao.js': 1,
  'components/LinhaDoTempoEventos.js': 2,
  'components/ListItemEmprestimo.js': 2,
  'components/ListItemGasto.js': 2,
  'components/MembroSelect.js': 1,
  'components/MiniResumo.js': 7,
  'components/ModalAdicionarParticipante.js': 3,
  'components/ModalCompartilharDespesa.js': 6,
  'components/ModalCriacao.js': 7,
  'components/ModalDecidirDestino.js': 5,
  'components/ModalDetalhes.js': 7,
  'components/ModalEdicao.js': 6,
  'components/ModalEditarCotaMembro.js': 5,
  'components/ModalEditorParcelas.js': 4,
  'components/ModalGerarPendentes.js': 1,
  'components/ModalGerenciarDivisao.js': 13,
  'components/ModalParcelasAdiantamento.js': 5,
  'components/ModalProporAlteracao.js': 7,
  'components/ModernTabs.js': 1,
  'components/OpcaoPersonalizarParcelas.js': 2,
  'components/OwlEyeToggle.js': 4,
  'components/PlaceholderMenuScreen.js': 2,
  'components/planejamento/CategoriasManager.js': 2,
  'components/planejamento/FormularioCategoriaModal.js': 3,
  'components/SecaoEntradas.js': 2,
  'components/SecaoGastos.js': 1,
  'components/SecaoInvestimentos.js': 2,
  'components/SeletorConexoes.js': 8,
  'components/SeletorData.js': 1,
  'components/TelaPadrao.js': 4,
  'components/ToggleVisibilidade.js': 1,
  'components/UserMenu.js': 4,
  'screens/AlterarSenhaScreen.js': 2,
  'screens/ContaScreen.js': 6,
  'screens/MembrosScreen.js': 2,
  'screens/PlanejamentoFinanceiroScreen.js': 1,
  'screens/SobreScreen.js': 3,
};

function arquivosJs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const caminho = path.join(dir, e.name);
    if (e.isDirectory()) return ['__tests__', 'styles'].includes(e.name) ? [] : arquivosJs(caminho);
    return e.name.endsWith('.js') ? [caminho] : [];
  });
}

// Quantos objetos de estilo com aparência há em `style={{...}}` (ou dentro de
// `style={[... , {...}]}`, e em contentContainerStyle etc.) no arquivo.
function contarEstilosVisuais(arquivo) {
  const ast = parse(fs.readFileSync(arquivo, 'utf8'), { sourceType: 'module', plugins: ['jsx'] });
  let total = 0;
  const temAparencia = (objeto) =>
    objeto.properties.some((p) => p.type === 'ObjectProperty' && !LAYOUT.has(p.key?.name ?? p.key?.value));
  (function visitar(no) {
    if (!no || typeof no !== 'object') return;
    if (no.type === 'JSXAttribute' && /style$/i.test(no.name?.name || '') && no.value?.type === 'JSXExpressionContainer') {
      const e = no.value.expression;
      const objetos =
        e.type === 'ObjectExpression' ? [e] : e.type === 'ArrayExpression' ? e.elements.filter((x) => x?.type === 'ObjectExpression') : [];
      total += objetos.filter(temAparencia).length;
    }
    for (const chave of Object.keys(no)) {
      if (chave === 'loc') continue;
      const v = no[chave];
      if (Array.isArray(v)) v.forEach(visitar);
      else if (v && typeof v.type === 'string') visitar(v);
    }
  })(ast.program);
  return total;
}

describe('estilos escritos direto (aparência vai para o globalStyles)', () => {
  const encontrados = {};
  for (const arquivo of arquivosJs(RAIZ)) {
    const n = contarEstilosVisuais(arquivo);
    if (n) encontrados[path.relative(RAIZ, arquivo).replace(/\\/g, '/')] = n;
  }

  it('o levantamento está funcionando', () => {
    expect(Object.keys(encontrados).length).toBeGreaterThan(0);
  });

  it('nenhum estilo novo com aparência escrito direto (use o globalStyles)', () => {
    const aMais = Object.entries(encontrados)
      .filter(([arquivo, n]) => n > (PENDENTES[arquivo] || 0))
      .map(([arquivo, n]) => `${arquivo}: ${n} (eram ${PENDENTES[arquivo] || 0}) — mova para o globalStyles`);
    expect(aMais).toEqual([]);
  });

  it('a lista de pendências não está desatualizada (ela só encolhe)', () => {
    const aMenos = Object.entries(PENDENTES)
      .filter(([arquivo, n]) => (encontrados[arquivo] || 0) < n)
      .map(([arquivo, n]) => `${arquivo}: agora ${encontrados[arquivo] || 0}, lista diz ${n} — atualize a lista`);
    expect(aMenos).toEqual([]);
  });
});
