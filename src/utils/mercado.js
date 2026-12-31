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
  { id: 'lata', decimal: false, precoPor: 'lata', fator: 1 },
  { id: 'pedaço', decimal: false, precoPor: 'pedaço', fator: 1 },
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

// Total de um item; sem preço informado ainda → 0. Se a pessoa informou o
// TOTAL pago ("3 pães deram R$ 10,00"), vale ele — o preço da unidade é só
// derivado (precoDoTotal), para a comparação.
export const totalItemCentavos = (item) => {
  if (Number.isFinite(item?.totalInformadoCentavos)) return item.totalInformadoCentavos;
  if (item?.precoCentavos === null || item?.precoCentavos === undefined) return 0;
  const { fator } = unidadeMercado(item.unidade);
  return Math.round(paraNumero(item.quantidade) * fator * Number(item.precoCentavos));
};

// Preço da unidade a partir do total pago (R$ 10,00 por 3 un → 333 centavos;
// em g, por kg). Sem quantidade → null.
export const precoDoTotal = (totalCentavos, quantidade, unidade) => {
  const base = paraNumero(quantidade) * unidadeMercado(unidade).fator;
  return base > 0 ? Math.round(totalCentavos / base) : null;
};

// Estados do item: na lista → no carrinho → comprado (depois de finalizar; fica
// na lista para reaproveitar — "Comprar de novo" o devolve). Carrinho = o que
// foi pego agora; previsto = a lista inteira, comprados inclusive (estimativa da
// próxima compra); totalItens = o que falta + o carrinho.
export const resumoLista = (itens = []) =>
  itens.reduce(
    (r, item) => {
      const total = totalItemCentavos(item);
      r.totalPrevistoCentavos += total;
      if (item.comprado) {
        r.itensComprados += 1;
        return r;
      }
      r.totalItens += 1;
      if (item.noCarrinho) {
        r.totalCarrinhoCentavos += total;
        r.itensNoCarrinho += 1;
      }
      if (item.precoCentavos === null || item.precoCentavos === undefined) r.itensSemPreco += 1;
      return r;
    },
    { totalCarrinhoCentavos: 0, totalPrevistoCentavos: 0, itensNoCarrinho: 0, itensSemPreco: 0, totalItens: 0, itensComprados: 0 }
  );

// Minúsculas, sem acento e sem espaço repetido — para buscar e comparar.
const ACENTOS = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'g');

export const normalizarTexto = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    // tira os acentos (separados da letra pelo NFD: U+0300 a U+036F)
    .replace(ACENTOS, '')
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
        codigoBarras: item.codigoBarras || null,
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

// Campo único "Adicionar ou procurar" (2026-11-15): enquanto digita, a lista
// mostra só os itens com aquele nome (sem acento/maiúscula); vazio = todos.
export const filtrarItensPorTexto = (itens = [], texto = '') => {
  const termo = normalizarTexto(texto);
  return termo ? itens.filter((i) => normalizarTexto(i.nome).includes(termo)) : itens;
};

// As sugestões escondem o que já está na lista (mesmo nome e tamanho) — o item
// já aparece logo abaixo, filtrado. Outro tamanho do mesmo produto continua.
export const semItensDaLista = (sugestoes = [], itens = []) => {
  const naLista = new Set(itens.map((i) => chaveProduto(i.nome, i.tamanho)));
  return sugestoes.filter((s) => !naLista.has(chaveProduto(s.nome, s.tamanho)));
};

// Seção de um item digitado livremente: a do catálogo, se o nome bater.
// Também reconhece nome de marca ("Arroz Tio João 5kg" → Mercearia): o item do
// catálogo mais longo com que o nome começa.
export const secaoDoNome = (nome) => {
  const n = normalizarTexto(nome);
  const exato = CATALOGO_MERCADO.find((p) => normalizarTexto(p.nome) === n);
  if (exato) return exato.secao;
  const prefixo = CATALOGO_MERCADO.filter((p) => n.startsWith(`${normalizarTexto(p.nome)} `)).sort(
    (a, b) => b.nome.length - a.nome.length
  )[0];
  return prefixo?.secao || 'outros';
};

// Seções na ordem escolhida para a lista (corredores do mercado dela); as que
// não estão na ordem salva vão no fim, na ordem padrão.
export const secoesOrdenadas = (ordem = []) => {
  const posicao = (id) => {
    const i = ordem.indexOf(id);
    return i === -1 ? ordem.length + SECOES_MERCADO.findIndex((s) => s.id === id) : i;
  };
  return [...SECOES_MERCADO].sort((a, b) => posicao(a.id) - posicao(b.id));
};

// Leva o elemento da posição `de` para a posição `para` (arrastar na ordem dos
// corredores); os do meio andam uma casa. Devolve uma cópia.
export const moverParaPosicao = (lista, de, para) => {
  const copia = [...lista];
  if (de === para || de < 0 || de >= copia.length) return copia;
  const [movido] = copia.splice(de, 1);
  copia.splice(Math.max(0, Math.min(para, copia.length)), 0, movido);
  return copia;
};

// Produto encontrado pelo código de barras no que a pessoa já comprou (na
// lista atual ou nas compras finalizadas, a mais recente primeiro).
export const produtoPorCodigo = (codigo, itensDaLista = [], compras = []) => {
  if (!codigo) return null;
  const daLista = itensDaLista.find((i) => i.codigoBarras === codigo);
  if (daLista) return daLista;
  const ordenadas = [...compras].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  for (const compra of ordenadas) {
    const item = (compra.itens || []).find((i) => i.codigoBarras === codigo);
    if (item) return item;
  }
  return null;
};

// ---------- Catálogo de códigos de barras (2026-11-14) ----------
// Dois catálogos guardam código → produto (ver hooks/useMercado.js):
//   - o PESSOAL (users/{uid}/produtosCodigo): a versão da pessoa, que fica
//     mesmo se ela apagar o item; a correção de nome vale só para ela;
//   - o COMPARTILHADO (produtosCodigo): o que alguém digitou para um código
//     que nenhuma base conhecia; vale para todos, quem cadastra primeiro
//     define, ninguém edita depois (firestore.rules). Nunca guarda preço.

// EAN-8, UPC-A (12), EAN-13 e GTIN-14: só números, de 8 a 14 dígitos. A regra
// do Firestore confere o mesmo formato.
export const codigoBarrasValido = (codigo) => /^\d{8,14}$/.test(String(codigo ?? ''));

// O que vai para os catálogos: só o que descreve o produto (sem preço,
// quantidade nem estado na lista). null se não há o que guardar.
export const produtoParaCatalogo = (item) => {
  const nome = (item?.nome || '').trim().slice(0, 100);
  if (!nome || !codigoBarrasValido(item?.codigoBarras)) return null;
  return {
    nome,
    tamanho: (item.tamanho || '').trim().slice(0, 40),
    unidade: unidadeMercado(item.unidade).id,
    secao: (item.secao || 'outros').slice(0, 30),
  };
};

// Aviso "Produto errado? Nos avise!" (reportesProduto, anônimo): o código, o
// nome que está no catálogo compartilhado e, se a pessoa já mudou o nome no
// campo, o nome que ela digitou (vazio se igual). null com código inválido.
export const avisoDeProdutoErrado = (codigo, nomeCatalogo, nomeDigitado) => {
  if (!codigoBarrasValido(codigo)) return null;
  const atual = (nomeCatalogo || '').trim().slice(0, 100);
  const digitado = (nomeDigitado || '').trim().slice(0, 100);
  return {
    codigo: String(codigo),
    nomeCatalogo: atual,
    nomeSugerido: normalizarTexto(digitado) === normalizarTexto(atual) ? '' : digitado,
  };
};

// ---------- Escanear dentro do item (1.25.4) ----------
// Palavras que dizem QUAL é o produto: sem acento, sem número/tamanho ("1 L",
// "500g"), sem palavra curta ("de", "em") nem embalagem/ligação ("pacote",
// "com"), e no singular simples ("ovos" → "ovo").
const PALAVRAS_SEM_PESO = new Set([
  'com', 'sem', 'para', 'tipo', 'pct', 'und', 'unid', 'unidade', 'unidades', 'pacote', 'caixa', 'lata',
  'litro', 'litros', 'grama', 'gramas', 'kilo', 'quilo', 'kgs', 'lts',
]);
export const palavrasDoProduto = (nome) =>
  normalizarTexto(nome)
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length >= 3 && !/^\d/.test(p) && !PALAVRAS_SEM_PESO.has(p))
    .map((p) => (p.length > 3 && p.endsWith('s') ? p.slice(0, -1) : p));

// O código escaneado "bate" com o item da lista? Sim se alguma palavra do nome
// do item aparece no nome do produto lido ("Leite" × "Leite Integral Italac
// 1 L"). Sem palavras para comparar (item sem nome), conta como bate.
export const codigoBateComItem = (nomeItem, nomeProduto) => {
  const doItem = palavrasDoProduto(nomeItem);
  const doProduto = new Set(palavrasDoProduto(nomeProduto));
  if (doItem.length === 0 || doProduto.size === 0) return true;
  return doItem.some((p) => doProduto.has(p));
};

// Nome bom para a base compartilhada: mais de uma palavra que diga o produto
// ("Leite Italac", não só "Leite").
export const nomeCompleto = (nome) => palavrasDoProduto(nome).length >= 2;

// O que vai para a base compartilhada quando um código é vinculado: o nome
// mais completo que o app conhece — o do item, se completo; senão o que veio
// da busca (Open Food Facts…), se completo; senão nada. O apelido curto da
// pessoa ("Leite") fica só no catálogo pessoal dela. null = não compartilhar.
export const produtoParaBaseCompartilhada = (item, produtoDaBusca = null) => {
  if (!codigoBarrasValido(item?.codigoBarras)) return null;
  if (nomeCompleto(item.nome)) return produtoParaCatalogo(item);
  if (produtoDaBusca && nomeCompleto(produtoDaBusca.nome)) {
    return produtoParaCatalogo({ ...produtoDaBusca, codigoBarras: item.codigoBarras });
  }
  return null;
};

// Nome e tamanho do item depois de vincular: com `usarNomeDaBusca`, o nome do
// produto lido (e o tamanho dele, se o item ainda não tinha); senão, ficam.
export const camposAoVincular = ({ nome = '', tamanho = '' } = {}, produto = null, usarNomeDaBusca = false) => {
  if (!usarNomeDaBusca || !produto?.nome) return { nome, tamanho };
  return { nome: produto.nome, tamanho: (tamanho || '').trim() ? tamanho : produto.tamanho || '' };
};

// Procura o código nas fontes, na ordem dada (cada uma: async (codigo) →
// produto | null). Fonte que falha (sem internet…) conta como "não achou".
// → { produto, origem } | null.
export const buscarEmFontes = async (codigo, fontes = []) => {
  for (const { origem, buscar } of fontes) {
    try {
      const produto = await buscar(codigo);
      if (produto) return { produto, origem };
    } catch (e) {
      console.warn(`Busca do código em "${origem}" falhou:`, e?.message);
    }
  }
  return null;
};

// Resposta da Open Food Facts (api/v2/product/{código}) → { nome, tamanho },
// ou null se o produto não existe lá / não tem nome.
export const produtoDoOpenFoodFacts = (resposta) => {
  const p = resposta?.status === 1 ? resposta.product : null;
  const nomeBase = (p?.product_name_pt || p?.product_name || '').trim();
  if (!nomeBase) return null;
  const marca = (p.brands || '').split(',')[0].trim();
  const nome =
    marca && !normalizarTexto(nomeBase).includes(normalizarTexto(marca)) ? `${nomeBase} ${marca}` : nomeBase;
  return { nome, tamanho: (p.quantity || '').trim() };
};

// Lista agrupada para exibir: seções na ordem dos corredores com o que falta
// pegar; depois o carrinho e, no fim, o que já foi comprado.
export const agruparPorSecao = (itens = [], ordem = []) => {
  const pendentes = itens.filter((i) => !i.noCarrinho && !i.comprado);
  const grupos = secoesOrdenadas(ordem).map((secao) => ({
    secao,
    itens: pendentes.filter((i) => (i.secao || 'outros') === secao.id),
  })).filter((g) => g.itens.length > 0);
  const noCarrinho = itens.filter((i) => i.noCarrinho && !i.comprado);
  if (noCarrinho.length > 0) {
    grupos.push({ secao: { id: 'carrinho', nome: 'No carrinho', icone: 'cart-check' }, itens: noCarrinho });
  }
  const comprados = itens.filter((i) => i.comprado);
  if (comprados.length > 0) {
    grupos.push({ secao: { id: 'comprados', nome: 'Já comprados', icone: 'check-all' }, itens: comprados });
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
export const novoItem = ({ nome, tamanho = '', unidade, secao, precoCentavos = null, codigoBarras = null }) => ({
  id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
  nome: nome.trim(),
  tamanho,
  quantidade: 1,
  unidade: unidade || 'un',
  secao: secao || secaoDoNome(nome),
  precoCentavos,
  codigoBarras,
  noCarrinho: false,
});
