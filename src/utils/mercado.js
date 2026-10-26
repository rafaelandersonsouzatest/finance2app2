// Regras do módulo Mercado (2026-10-26): cálculo de item e de lista,
// autocompletar e comparação de preço com compras anteriores. Funções puras
// (sem Firebase), testadas em utils/__tests__/mercado.test.js.
//
// 🔹 Dinheiro em CENTAVOS INTEIROS: 0,750 kg × R$ 29,90 = 2242,5 centavos →
// arredonda uma vez, no item (R$ 22,43). Somar reais com vírgula acumula erro.
import { CATALOGO_MERCADO, SECOES_MERCADO } from '../config/catalogoMercado';

// `precoPor`: a unidade a que o preço se refere. Em gramas o preço é por kg
// (é assim que a balança do mercado mostra: 300 g de presunto a R$ 49,90/kg).
export const UNIDADES_MERCADO = [
  { id: 'un', decimal: false, precoPor: 'un', fator: 1 },
  { id: 'kg', decimal: true, precoPor: 'kg', fator: 1 },
  { id: 'g', decimal: false, precoPor: 'kg', fator: 1 / 1000 },
  { id: 'L', decimal: true, precoPor: 'L', fator: 1 },
  { id: 'pct', decimal: false, precoPor: 'pct', fator: 1 },
  { id: 'dz', decimal: false, precoPor: 'dz', fator: 1 },
  { id: 'cx', decimal: false, precoPor: 'cx', fator: 1 },
];

export const unidadeMercado = (id) =>
  UNIDADES_MERCADO.find((u) => u.id === id) || UNIDADES_MERCADO[0];

// "0,750" / "0.75" / 3 → número (vazio ou inválido → 0).
export const paraNumero = (valor) => {
  if (typeof valor === 'number') return isNaN(valor) ? 0 : valor;
  const n = parseFloat(String(valor ?? '').trim().replace(/\s/g, '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
};

// 0.75 → "0,75"; 3 → "3"
export const formatarQuantidade = (quantidade) =>
  String(Math.round(paraNumero(quantidade) * 1000) / 1000).replace('.', ',');

export const reaisParaCentavos = (reais) => Math.round(paraNumero(reais) * 100);
export const centavosParaReais = (centavos) => (Number(centavos) || 0) / 100;

// Total de um item; sem preço informado ainda → 0.
export const totalItemCentavos = (item) => {
  if (item?.precoCentavos === null || item?.precoCentavos === undefined) return 0;
  const { fator } = unidadeMercado(item.unidade);
  return Math.round(paraNumero(item.quantidade) * fator * Number(item.precoCentavos));
};

// Carrinho = o que já foi pego; previsto = a lista inteira (só itens com preço).
export const resumoLista = (itens = []) =>
  itens.reduce(
    (r, item) => {
      const total = totalItemCentavos(item);
      r.totalPrevistoCentavos += total;
      if (item.noCarrinho) {
        r.totalCarrinhoCentavos += total;
        r.itensNoCarrinho += 1;
      }
      if (item.precoCentavos === null || item.precoCentavos === undefined) r.itensSemPreco += 1;
      return r;
    },
    { totalCarrinhoCentavos: 0, totalPrevistoCentavos: 0, itensNoCarrinho: 0, itensSemPreco: 0, totalItens: itens.length }
  );

// Minúsculas, sem acento e sem espaço repetido — para buscar e comparar.
export const normalizarTexto = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// Identifica "o mesmo produto" entre compras: nome + tamanho ("Arroz 5 kg" e
// "arroz 5kg" são o mesmo; "Arroz 1 kg" é outro).
export const chaveProduto = (nome, tamanho) =>
  `${normalizarTexto(nome)}|${normalizarTexto(tamanho).replace(/\s/g, '')}`;

// Histórico de preço de um produto nas compras já finalizadas, mais recente
// primeiro. `compras` = documentos de comprasMercado ({mercado, data, itens}).
export const historicoDePrecos = (compras = [], chave) =>
  compras
    .flatMap((compra) =>
      (compra.itens || [])
        .filter((i) => i.chave === chave && Number.isFinite(i.precoCentavos))
        .map((i) => ({
          precoCentavos: i.precoCentavos,
          precoPor: unidadeMercado(i.unidade).precoPor,
          mercado: compra.mercado || '',
          data: compra.data || '',
        }))
    )
    .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));

// Compara o preço atual com o histórico (só preços da mesma unidade — R$/kg
// não se compara com R$/un). `ultimo`: a compra mais recente; `menor`: o
// menor preço já pago (e onde). `diferencaCentavos` > 0 = mais caro agora.
export const compararPreco = (historico = [], precoCentavos, unidade) => {
  const precoPor = unidadeMercado(unidade).precoPor;
  const mesmos = historico.filter((h) => h.precoPor === precoPor);
  if (mesmos.length === 0) return null;
  const ultimo = mesmos[0];
  const menor = mesmos.reduce((m, h) => (h.precoCentavos < m.precoCentavos ? h : m), mesmos[0]);
  const temPreco = Number.isFinite(precoCentavos);
  return {
    ultimo,
    menor,
    diferencaCentavos: temPreco ? precoCentavos - ultimo.precoCentavos : null,
  };
};

// Produtos que a pessoa já usou (compras finalizadas, da mais recente para a
// mais antiga), um por chave, com o último preço e mercado.
export const produtosConhecidos = (compras = []) => {
  const porChave = new Map();
  const ordenadas = [...compras].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  for (const compra of ordenadas) {
    for (const item of compra.itens || []) {
      if (!item.chave || porChave.has(item.chave)) continue;
      porChave.set(item.chave, {
        nome: item.nome,
        tamanho: item.tamanho || '',
        unidade: item.unidade || 'un',
        secao: item.secao || 'outros',
        precoCentavos: Number.isFinite(item.precoCentavos) ? item.precoCentavos : null,
        mercado: compra.mercado || '',
        conhecido: true,
      });
    }
  }
  return [...porChave.values()];
};

// Sugestões do autocompletar: primeiro o que a pessoa já comprou, depois o
// catálogo. Começa com o texto > contém o texto.
export const sugerirItens = (texto, conhecidos = [], limite = 8) => {
  const busca = normalizarTexto(texto);
  if (!busca) return [];
  const pontuar = (nome) => {
    const n = normalizarTexto(nome);
    if (n.startsWith(busca)) return 2;
    if (n.includes(busca)) return 1;
    return 0;
  };
  const vistos = new Set();
  const resultado = [];
  const candidatos = [
    ...conhecidos.map((p) => ({ ...p, pontos: pontuar(p.nome) + 10 })),
    ...CATALOGO_MERCADO.map((p) => ({ ...p, tamanho: '', precoCentavos: null, pontos: pontuar(p.nome) })),
  ]
    .filter((p) => p.pontos % 10 > 0)
    .sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome));
  for (const p of candidatos) {
    const chave = chaveProduto(p.nome, p.tamanho);
    // O item do catálogo some se a pessoa já tem o mesmo nome (com qualquer tamanho).
    const chaveNome = normalizarTexto(p.nome);
    if (vistos.has(chave) || (!p.conhecido && vistos.has(chaveNome))) continue;
    vistos.add(chave);
    vistos.add(chaveNome);
    resultado.push(p);
    if (resultado.length >= limite) break;
  }
  return resultado;
};

// Seção de um item digitado livremente: a do catálogo, se o nome bater.
export const secaoDoNome = (nome) => {
  const n = normalizarTexto(nome);
  return CATALOGO_MERCADO.find((p) => normalizarTexto(p.nome) === n)?.secao || 'outros';
};

// Lista agrupada para exibir: seções na ordem dos corredores com o que falta
// pegar; o que já está no carrinho vai para o fim, numa seção própria.
export const agruparPorSecao = (itens = []) => {
  const pendentes = itens.filter((i) => !i.noCarrinho);
  const grupos = SECOES_MERCADO.map((secao) => ({
    secao,
    itens: pendentes.filter((i) => (i.secao || 'outros') === secao.id),
  })).filter((g) => g.itens.length > 0);
  const noCarrinho = itens.filter((i) => i.noCarrinho);
  if (noCarrinho.length > 0) {
    grupos.push({ secao: { id: 'carrinho', nome: 'No carrinho', icone: 'cart-check' }, itens: noCarrinho });
  }
  return grupos;
};

// Mercados já usados (mais recente primeiro), para o autocompletar.
export const mercadosConhecidos = (compras = []) => {
  const vistos = new Set();
  const resultado = [];
  const ordenadas = [...compras].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  for (const c of ordenadas) {
    const nome = (c.mercado || '').trim();
    if (!nome || vistos.has(normalizarTexto(nome))) continue;
    vistos.add(normalizarTexto(nome));
    resultado.push(nome);
  }
  return resultado;
};

// Item novo da lista, a partir de uma sugestão ou de um nome digitado.
export const novoItem = ({ nome, tamanho = '', unidade, secao, precoCentavos = null }) => ({
  id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
  nome: nome.trim(),
  tamanho,
  quantidade: 1,
  unidade: unidade || 'un',
  secao: secao || secaoDoNome(nome),
  precoCentavos,
  noCarrinho: false,
});
