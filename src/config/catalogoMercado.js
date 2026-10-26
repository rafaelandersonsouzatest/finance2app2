// Catálogo inicial do Mercado (módulo Mercado, 2026-10-26): itens comuns de
// supermercado para o autocompletar funcionar desde a primeira lista. Com o
// uso, os itens que a pessoa já comprou (com tamanho e último preço) passam a
// aparecer antes destes — ver `sugerirItens` em utils/mercado.js.
//
// Cada seção tem um ícone; a lista de compras é agrupada nesta ordem (mais ou
// menos a ordem dos corredores). Unidade padrão: 'un' (contado) ou 'kg'
// (vendido a granel/por peso).

export const SECOES_MERCADO = [
  { id: 'hortifruti', nome: 'Hortifrúti', icone: 'food-apple-outline' },
  { id: 'acougue', nome: 'Açougue e peixaria', icone: 'food-steak' },
  { id: 'frios', nome: 'Frios e laticínios', icone: 'cheese' },
  { id: 'padaria', nome: 'Padaria', icone: 'baguette' },
  { id: 'mercearia', nome: 'Mercearia', icone: 'rice' },
  { id: 'bebidas', nome: 'Bebidas', icone: 'bottle-soda-outline' },
  { id: 'congelados', nome: 'Congelados', icone: 'snowflake' },
  { id: 'limpeza', nome: 'Limpeza', icone: 'spray-bottle' },
  { id: 'higiene', nome: 'Higiene e beleza', icone: 'lotion-outline' },
  { id: 'bebe', nome: 'Bebê', icone: 'baby-bottle-outline' },
  { id: 'pet', nome: 'Pet', icone: 'paw' },
  { id: 'outros', nome: 'Outros', icone: 'cart-outline' },
];

// [seção, unidade padrão, itens separados por vírgula]
const GRUPOS = [
  ['hortifruti', 'kg', 'Banana, Maçã, Laranja, Limão, Mamão, Manga, Melancia, Melão, Abacaxi, Uva, Morango, Pera, Tomate, Cebola, Alho, Batata, Batata-doce, Cenoura, Beterraba, Abobrinha, Abóbora, Chuchu, Pepino, Pimentão, Berinjela, Mandioca, Inhame, Gengibre, Vagem, Quiabo'],
  ['hortifruti', 'un', 'Alface, Couve, Repolho, Brócolis, Couve-flor, Rúcula, Agrião, Espinafre, Cheiro-verde, Coentro, Hortelã, Manjericão, Abacate, Coco'],
  ['acougue', 'kg', 'Carne moída, Patinho, Alcatra, Contrafilé, Picanha, Maminha, Fraldinha, Costela, Acém, Músculo, Cupim, Frango inteiro, Peito de frango, Coxa e sobrecoxa, Asa de frango, Filé de frango, Linguiça, Linguiça toscana, Bisteca suína, Lombo suíno, Pernil, Bacon, Filé de tilápia, Salmão, Merluza, Camarão'],
  ['frios', 'un', 'Leite, Leite integral, Leite desnatado, Iogurte, Iogurte natural, Bebida láctea, Manteiga, Margarina, Requeijão, Creme de leite, Leite condensado, Cream cheese, Ovos, Ricota'],
  ['frios', 'kg', 'Queijo muçarela, Queijo prato, Queijo minas, Queijo parmesão, Presunto, Peito de peru, Mortadela, Salame'],
  ['padaria', 'un', 'Pão de forma, Pão francês, Pão de queijo, Pão integral, Bisnaguinha, Bolo, Torrada, Rosca'],
  ['mercearia', 'un', 'Arroz, Feijão, Feijão preto, Macarrão, Macarrão instantâneo, Farinha de trigo, Farinha de mandioca, Fubá, Açúcar, Sal, Café, Café em cápsula, Achocolatado, Óleo, Azeite, Vinagre, Molho de tomate, Extrato de tomate, Maionese, Ketchup, Mostarda, Milho em conserva, Ervilha em conserva, Atum, Sardinha, Aveia, Granola, Cereal, Biscoito, Biscoito recheado, Bolacha cream cracker, Torradas, Chocolate, Gelatina, Fermento, Amido de milho, Tempero pronto, Caldo de galinha, Pipoca, Amendoim, Mel, Geleia, Doce de leite, Leite em pó, Chá, Adoçante, Batata palha'],
  ['bebidas', 'un', 'Água mineral, Água com gás, Refrigerante, Suco, Suco de caixinha, Cerveja, Vinho, Energético, Isotônico, Água de coco'],
  ['congelados', 'un', 'Lasanha congelada, Pizza congelada, Hambúrguer, Nuggets, Batata congelada, Sorvete, Polpa de fruta, Pão de queijo congelado, Legumes congelados'],
  ['limpeza', 'un', 'Detergente, Sabão em pó, Sabão líquido, Amaciante, Água sanitária, Desinfetante, Limpador multiuso, Álcool, Esponja, Saco de lixo, Papel toalha, Pano de chão, Lustra-móveis, Tira-manchas, Limpa-vidros, Inseticida, Luva de limpeza, Palha de aço, Guardanapo, Papel alumínio, Filme plástico, Filtro de café'],
  ['higiene', 'un', 'Papel higiênico, Sabonete, Sabonete líquido, Shampoo, Condicionador, Creme dental, Escova de dente, Fio dental, Enxaguante bucal, Desodorante, Absorvente, Aparelho de barbear, Algodão, Cotonete, Hidratante, Protetor solar, Lenço umedecido'],
  ['bebe', 'un', 'Fralda, Lenço umedecido infantil, Pomada para assaduras, Leite infantil, Papinha'],
  ['pet', 'un', 'Ração, Ração para gato, Petisco para cachorro, Areia para gato, Tapete higiênico'],
];

export const CATALOGO_MERCADO = GRUPOS.flatMap(([secao, unidade, nomes]) =>
  nomes.split(',').map((nome) => ({ nome: nome.trim(), secao, unidade }))
);
