import { normalizarTexto } from './mercado';

// Módulo Malas (2026-10-27): uma lista por viagem do que levar, para não
// esquecer nada. Regras e cálculos, sem tela nem Firestore (testados em
// __tests__/malas.test.js). Mais tarde: sugestões pela viagem (dias, clima,
// tipo — praia, piscina, neve…), pedido do usuário.

export const CATEGORIAS_MALA = [
  { id: 'documentos', nome: 'Documentos', icone: 'card-account-details-outline' },
  { id: 'roupas', nome: 'Roupas', icone: 'tshirt-crew-outline' },
  { id: 'higiene', nome: 'Higiene', icone: 'toothbrush-paste' },
  { id: 'remedios', nome: 'Remédios', icone: 'pill' },
  { id: 'eletronicos', nome: 'Eletrônicos', icone: 'cellphone-charging' },
  { id: 'outros', nome: 'Outros', icone: 'dots-horizontal-circle-outline' },
];

// Sugestões enquanto digita (e a categoria de cada uma).
export const CATALOGO_MALA = [
  ...['RG ou CNH', 'Passaporte', 'Cartões', 'Dinheiro', 'Cartão do plano de saúde', 'Reserva do hotel', 'Passagens', 'Carteirinha de vacinação']
    .map((nome) => ({ nome, categoria: 'documentos' })),
  ...['Camisetas', 'Calças', 'Bermudas', 'Shorts', 'Vestidos', 'Saias', 'Roupas íntimas', 'Meias', 'Pijama', 'Casaco', 'Blusa de frio',
    'Roupa de banho', 'Biquíni', 'Sunga', 'Saída de praia', 'Tênis', 'Chinelo', 'Sandália', 'Sapato', 'Boné', 'Chapéu', 'Roupa de sair',
    'Roupa de ficar em casa', 'Capa de chuva']
    .map((nome) => ({ nome, categoria: 'roupas' })),
  ...['Escova de dentes', 'Pasta de dentes', 'Fio dental', 'Desodorante', 'Shampoo', 'Condicionador', 'Sabonete', 'Protetor solar',
    'Repelente', 'Pente ou escova de cabelo', 'Perfume', 'Maquiagem', 'Barbeador', 'Absorvente', 'Toalha', 'Hidratante', 'Fraldas',
    'Lenços umedecidos']
    .map((nome) => ({ nome, categoria: 'higiene' })),
  ...['Remédios de uso contínuo', 'Remédio para dor', 'Remédio para enjoo', 'Antialérgico', 'Curativos', 'Termômetro']
    .map((nome) => ({ nome, categoria: 'remedios' })),
  ...['Carregador do celular', 'Carregador portátil', 'Fones de ouvido', 'Notebook', 'Carregador do notebook', 'Adaptador de tomada',
    'Câmera', 'Tablet']
    .map((nome) => ({ nome, categoria: 'eletronicos' })),
  ...['Óculos de sol', 'Óculos de grau', 'Garrafa de água', 'Guarda-chuva', 'Livro', 'Travesseiro', 'Brinquedos', 'Lanches',
    'Sacola para roupa suja', 'Cadeado da mala', 'Canga', 'Bolsa de praia']
    .map((nome) => ({ nome, categoria: 'outros' })),
];

export const categoriaDoNome = (nome) =>
  CATALOGO_MALA.find((c) => normalizarTexto(c.nome) === normalizarTexto(nome))?.categoria || 'outros';

export const novoItemMala = (nome, categoria) => ({
  id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
  nome: nome.trim(),
  categoria: categoria || categoriaDoNome(nome),
  naMala: false,
});

// Sugestões do catálogo para o texto digitado, sem o que já está na mala.
export const sugerirItensMala = (texto, itens = [], limite = 6) => {
  const busca = normalizarTexto(texto);
  if (!busca) return [];
  const tem = new Set(itens.map((i) => normalizarTexto(i.nome)));
  return CATALOGO_MALA
    .map((c) => {
      const n = normalizarTexto(c.nome);
      return { ...c, pontos: n.startsWith(busca) ? 2 : n.includes(busca) ? 1 : 0, n };
    })
    .filter((c) => c.pontos > 0 && !tem.has(c.n))
    .sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome))
    .slice(0, limite)
    .map(({ nome, categoria }) => ({ nome, categoria }));
};

// Itens por categoria, na ordem de CATEGORIAS_MALA; dentro de cada uma, o que
// falta pôr na mala primeiro. Categoria vazia não aparece.
export const agruparMala = (itens = []) =>
  CATEGORIAS_MALA.map((categoria) => ({
    categoria,
    itens: itens
      .filter((i) => (CATEGORIAS_MALA.some((c) => c.id === i.categoria) ? i.categoria : 'outros') === categoria.id)
      .sort((a, b) => Number(!!a.naMala) - Number(!!b.naMala)),
  })).filter((g) => g.itens.length > 0);

export const resumoMala = (itens = []) => ({
  total: itens.length,
  naMala: itens.filter((i) => i.naMala).length,
});
