// Guardião do src/styles/globalStyles.js (mesma ideia do guardião de cores):
//   1. todo `globalStyles.<nome>` usado no app existe — nome inexistente não
//      dá erro, o elemento só fica SEM estilo (achamos 8 assim);
//   2. nenhum estilo definido duas vezes — o segundo apaga o primeiro em
//      silêncio;
//   3. nenhum estilo definido sem uso — sobra de versão antiga.
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');

const RAIZ = path.join(__dirname, '..');
const ARQUIVO = path.join(RAIZ, 'styles', 'globalStyles.js');

// Usados mas inexistentes — os 8 encontrados em 2026-10-16 foram resolvidos
// no lote B1 (2026-10-17). A lista só encolhe.
const FANTASMAS_CONHECIDOS = [];

// Definidos e sem uso — removidos na faxina (lote A). A lista só encolhe.
const SEM_USO_PENDENTES = [];

// Definidos duas vezes — corrigidos na faxina (lote A). A lista só encolhe.
const DUPLICADOS_PENDENTES = [];

function definicoes() {
  const ast = parse(fs.readFileSync(ARQUIVO, 'utf8'), { sourceType: 'module', plugins: ['jsx'] });
  const nomes = [];
  (function visitar(no) {
    if (!no || typeof no !== 'object') return;
    if (
      no.type === 'CallExpression' &&
      no.callee?.property?.name === 'create' &&
      no.callee?.object?.name === 'StyleSheet' &&
      no.arguments[0]?.type === 'ObjectExpression'
    ) {
      for (const p of no.arguments[0].properties) if (p.key) nomes.push(p.key.name ?? p.key.value);
      return;
    }
    for (const chave of Object.keys(no)) {
      const v = no[chave];
      if (Array.isArray(v)) v.forEach(visitar);
      else if (v && typeof v.type === 'string') visitar(v);
    }
  })(ast.program);
  return nomes;
}

function arquivosJs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const caminho = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : arquivosJs(caminho);
    return e.name.endsWith('.js') && caminho !== ARQUIVO ? [caminho] : [];
  });
}

function usos() {
  const mapa = new Map();
  for (const arquivo of arquivosJs(RAIZ)) {
    const rel = path.relative(RAIZ, arquivo).replace(/\\/g, '/');
    fs.readFileSync(arquivo, 'utf8')
      .split(/\r?\n/)
      .forEach((linha) => {
        if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(linha)) return;
        for (const m of linha.matchAll(/globalStyles\.(\w+)/g)) if (!mapa.has(m[1])) mapa.set(m[1], rel);
      });
  }
  return mapa;
}

describe('globalStyles consistente', () => {
  const nomes = definicoes();
  const definidos = new Set(nomes);
  const usados = usos();

  it('o levantamento encontra os estilos (o teste está funcionando)', () => {
    expect(definidos.has('modalContainer')).toBe(true);
    expect(usados.has('modalContainer')).toBe(true);
  });

  it('todo estilo usado existe (fora os fantasmas conhecidos)', () => {
    const inexistentes = [...usados]
      .filter(([nome]) => !definidos.has(nome) && !FANTASMAS_CONHECIDOS.includes(nome))
      .map(([nome, arquivo]) => `globalStyles.${nome} (usado em ${arquivo})`);
    expect(inexistentes).toEqual([]);
  });

  // Ao trocar um estilo direto por `globalStyles.<nome>` é fácil esquecer o
  // import — o erro não aparece ao compilar, só ao abrir a tela
  // ("Property 'globalStyles' doesn't exist", lote 2a, 2026-10-25).
  it('todo arquivo que usa `globalStyles.` importa o globalStyles', () => {
    const semImport = arquivosJs(RAIZ)
      .filter((arquivo) => {
        const codigo = fs.readFileSync(arquivo, 'utf8');
        const usa = codigo
          .split(/\r?\n/)
          .some((linha) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(linha) && /(^|[^.\w])globalStyles\./.test(linha));
        return usa && !/import\s*\{[^}]*\bglobalStyles\b[^}]*\}\s*from/.test(codigo);
      })
      .map((arquivo) => path.relative(RAIZ, arquivo).replace(/\\/g, '/'));
    expect(semImport).toEqual([]);
  });

  it('nenhum estilo definido duas vezes', () => {
    const duplicados = [...new Set(nomes.filter((n, i) => nomes.indexOf(n) !== i))].filter(
      (n) => !DUPLICADOS_PENDENTES.includes(n)
    );
    expect(duplicados).toEqual([]);
  });

  it('nenhum estilo definido sem uso', () => {
    const semUso = [...definidos].filter((n) => !usados.has(n) && !SEM_USO_PENDENTES.includes(n));
    expect(semUso).toEqual([]);
  });

  it('as listas de pendências não têm item já resolvido (tire-o da lista)', () => {
    expect(FANTASMAS_CONHECIDOS.filter((n) => definidos.has(n) || !usados.has(n))).toEqual([]);
    expect(SEM_USO_PENDENTES.filter((n) => usados.has(n) || !definidos.has(n))).toEqual([]);
    expect(DUPLICADOS_PENDENTES.filter((n) => nomes.filter((x) => x === n).length < 2)).toEqual([]);
  });
});
