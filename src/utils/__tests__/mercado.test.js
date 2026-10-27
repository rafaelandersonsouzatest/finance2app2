import {
  totalItemCentavos,
  resumoLista,
  paraNumero,
  formatarQuantidade,
  chaveProduto,
  historicoDePrecos,
  compararPreco,
  produtosConhecidos,
  sugerirItens,
  agruparPorSecao,
  mercadosConhecidos,
  secaoDoNome,
  precoDoTotal,
  secoesOrdenadas,
  moverParaPosicao,
  produtoPorCodigo,
  produtoDoOpenFoodFacts,
} from '../mercado';

describe('cálculo do item', () => {
  it('quantidade × preço da unidade', () => {
    expect(totalItemCentavos({ quantidade: 3, unidade: 'un', precoCentavos: 200 })).toBe(600);
  });

  it('peso em kg arredonda uma vez, no item', () => {
    // 0,750 kg × R$ 29,90 = R$ 22,425 → R$ 22,43
    expect(totalItemCentavos({ quantidade: 0.75, unidade: 'kg', precoCentavos: 2990 })).toBe(2243);
  });

  it('em gramas o preço é por kg', () => {
    // 300 g de presunto a R$ 49,90/kg = R$ 14,97
    expect(totalItemCentavos({ quantidade: 300, unidade: 'g', precoCentavos: 4990 })).toBe(1497);
  });

  it('sem preço informado vale zero', () => {
    expect(totalItemCentavos({ quantidade: 2, unidade: 'un', precoCentavos: null })).toBe(0);
  });

  it('quantidade com vírgula', () => {
    expect(paraNumero('0,750')).toBe(0.75);
    expect(paraNumero('')).toBe(0);
    expect(formatarQuantidade(0.75)).toBe('0,75');
    expect(formatarQuantidade(3)).toBe('3');
  });
});

describe('resumo da lista', () => {
  it('separa carrinho e previsto', () => {
    const r = resumoLista([
      { quantidade: 3, unidade: 'un', precoCentavos: 200, noCarrinho: true },
      { quantidade: 1, unidade: 'un', precoCentavos: 1000, noCarrinho: false },
      { quantidade: 1, unidade: 'un', precoCentavos: null, noCarrinho: false },
    ]);
    expect(r.totalCarrinhoCentavos).toBe(600);
    expect(r.totalPrevistoCentavos).toBe(1600);
    expect(r.itensNoCarrinho).toBe(1);
    expect(r.itensSemPreco).toBe(1);
    expect(r.totalItens).toBe(3);
  });

  it('lista vazia', () => {
    expect(resumoLista([]).totalCarrinhoCentavos).toBe(0);
  });
});

describe('comparação de preço', () => {
  const chaveArroz = chaveProduto('Arroz', '5 kg');
  const compras = [
    { mercado: 'Assaí', data: '2026-10-01', itens: [{ chave: chaveArroz, precoCentavos: 2490, unidade: 'un' }] },
    { mercado: 'Atacadão', data: '2026-10-12', itens: [{ chave: chaveArroz, precoCentavos: 2250, unidade: 'un' }] },
    { mercado: 'Extra', data: '2026-10-20', itens: [{ chave: chaveArroz, precoCentavos: 2790, unidade: 'un' }] },
  ];

  it('mesmo produto com grafia diferente tem a mesma chave', () => {
    expect(chaveProduto('arroz', '5kg')).toBe(chaveArroz);
    expect(chaveProduto('Arroz', '1 kg')).not.toBe(chaveArroz);
    expect(chaveProduto('Feijão', '')).toBe(chaveProduto('feijao', ''));
  });

  it('histórico do mais recente para o mais antigo', () => {
    const h = historicoDePrecos(compras, chaveArroz);
    expect(h.map((x) => x.mercado)).toEqual(['Extra', 'Atacadão', 'Assaí']);
  });

  it('último e menor preço, e a diferença para o atual', () => {
    const c = compararPreco(historicoDePrecos(compras, chaveArroz), 2590, 'un');
    expect(c.ultimo.mercado).toBe('Extra');
    expect(c.menor.mercado).toBe('Atacadão');
    expect(c.diferencaCentavos).toBe(-200);
  });

  it('não compara preço por kg com preço por unidade', () => {
    expect(compararPreco(historicoDePrecos(compras, chaveArroz), 500, 'kg')).toBeNull();
  });

  it('sem histórico não há comparação', () => {
    expect(compararPreco([], 100, 'un')).toBeNull();
  });
});

describe('autocompletar', () => {
  const compras = [
    {
      mercado: 'Assaí',
      data: '2026-10-12',
      itens: [{ chave: chaveProduto('Arroz', '5 kg'), nome: 'Arroz', tamanho: '5 kg', unidade: 'un', secao: 'mercearia', precoCentavos: 2250 }],
    },
  ];

  it('o que a pessoa já comprou vem antes do catálogo, com o último preço', () => {
    const s = sugerirItens('arr', produtosConhecidos(compras));
    expect(s[0]).toMatchObject({ nome: 'Arroz', tamanho: '5 kg', precoCentavos: 2250 });
    // o "Arroz" do catálogo não se repete
    expect(s.filter((x) => x.nome === 'Arroz')).toHaveLength(1);
  });

  it('busca sem acento e no meio do nome', () => {
    expect(sugerirItens('feijao', []).map((s) => s.nome)).toContain('Feijão');
    expect(sugerirItens('frango', []).map((s) => s.nome)).toContain('Peito de frango');
  });

  it('texto vazio não sugere nada', () => {
    expect(sugerirItens('  ', [])).toEqual([]);
  });

  it('seção do item digitado vem do catálogo', () => {
    expect(secaoDoNome('detergente')).toBe('limpeza');
    expect(secaoDoNome('Coisa estranha')).toBe('outros');
  });

  it('mercados já usados, sem repetir', () => {
    expect(
      mercadosConhecidos([
        { mercado: 'Assaí', data: '2026-10-01' },
        { mercado: 'assai', data: '2026-09-01' },
        { mercado: 'Extra', data: '2026-10-05' },
      ])
    ).toEqual(['Extra', 'Assaí']);
  });
});

describe('agrupamento', () => {
  it('por seção, com o carrinho no fim', () => {
    const grupos = agruparPorSecao([
      { id: '1', secao: 'limpeza', noCarrinho: false },
      { id: '2', secao: 'hortifruti', noCarrinho: false },
      { id: '3', secao: 'hortifruti', noCarrinho: true },
    ]);
    expect(grupos.map((g) => g.secao.id)).toEqual(['hortifruti', 'limpeza', 'carrinho']);
  });
});

describe('total pago informado (3 pães deram R$ 10,00)', () => {
  it('o total vale como informado, sem arredondar', () => {
    expect(totalItemCentavos({ quantidade: 3, unidade: 'un', precoCentavos: 333, totalInformadoCentavos: 1000 })).toBe(1000);
  });

  it('preço da unidade derivado do total', () => {
    expect(precoDoTotal(1000, 3, 'un')).toBe(333);
    // 300 g por R$ 15,00 → R$ 50,00/kg
    expect(precoDoTotal(1500, 300, 'g')).toBe(5000);
    expect(precoDoTotal(1000, 0, 'un')).toBeNull();
  });
});

describe('itens já comprados (ficam na lista)', () => {
  const itens = [
    { id: '1', secao: 'padaria', quantidade: 1, unidade: 'un', precoCentavos: 500, noCarrinho: false, comprado: true },
    { id: '2', secao: 'padaria', quantidade: 2, unidade: 'un', precoCentavos: 300, noCarrinho: true },
    { id: '3', secao: 'limpeza', quantidade: 1, unidade: 'un', precoCentavos: 100 },
  ];

  it('não contam no carrinho nem no "x de y", mas entram no previsto', () => {
    const r = resumoLista(itens);
    expect(r.totalCarrinhoCentavos).toBe(600);
    expect(r.itensNoCarrinho).toBe(1);
    expect(r.totalItens).toBe(2);
    expect(r.itensComprados).toBe(1);
    expect(r.totalPrevistoCentavos).toBe(1200);
  });

  it('vão para a seção "Já comprados", no fim', () => {
    expect(agruparPorSecao(itens).map((g) => g.secao.id)).toEqual(['limpeza', 'carrinho', 'comprados']);
  });
});

describe('corredores e código de barras', () => {
  it('seção pelo nome com marca ("Arroz Tio João" é Mercearia)', () => {
    expect(secaoDoNome('Arroz Tio João')).toBe('mercearia');
    // o mais longo vence: "Leite condensado Moça" não é só "Leite"
    expect(secaoDoNome('Leite condensado Moça')).toBe('frios');
    expect(secaoDoNome('Detergente Ypê 500ml')).toBe('limpeza');
  });

  it('ordem dos corredores escolhida, o resto no fim', () => {
    const ids = secoesOrdenadas(['limpeza', 'padaria']).map((s) => s.id);
    expect(ids.slice(0, 3)).toEqual(['limpeza', 'padaria', 'hortifruti']);
    expect(ids).toHaveLength(12);
    expect(agruparPorSecao(
      [{ id: '1', secao: 'hortifruti' }, { id: '2', secao: 'limpeza' }],
      ['limpeza']
    ).map((g) => g.secao.id)).toEqual(['limpeza', 'hortifruti']);
  });

  it('arrastar uma seção para outra posição', () => {
    const ids = ['a', 'b', 'c', 'd'];
    expect(moverParaPosicao(ids, 0, 3)).toEqual(['b', 'c', 'd', 'a']);
    expect(moverParaPosicao(ids, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(moverParaPosicao(ids, 1, 2)).toEqual(['a', 'c', 'b', 'd']);
    expect(moverParaPosicao(ids, 2, 2)).toEqual(ids);
    expect(moverParaPosicao(ids, 1, 99)).toEqual(['a', 'c', 'd', 'b']);
    expect(ids).toEqual(['a', 'b', 'c', 'd']); // não altera a original
  });

  it('acha o produto pelo código: lista primeiro, depois a compra mais recente', () => {
    const compras = [
      { data: '2026-10-01', itens: [{ nome: 'Arroz velho', codigoBarras: '789' }] },
      { data: '2026-10-20', itens: [{ nome: 'Arroz novo', codigoBarras: '789' }] },
    ];
    expect(produtoPorCodigo('789', [], compras).nome).toBe('Arroz novo');
    expect(produtoPorCodigo('789', [{ id: 'x', nome: 'Na lista', codigoBarras: '789' }], compras).nome).toBe('Na lista');
    expect(produtoPorCodigo('000', [], compras)).toBeNull();
  });

  it('lê a resposta da Open Food Facts', () => {
    expect(
      produtoDoOpenFoodFacts({ status: 1, product: { product_name: 'Arroz Agulhinha', brands: 'Tio João, Josapar', quantity: '5 kg' } })
    ).toEqual({ nome: 'Arroz Agulhinha Tio João', tamanho: '5 kg' });
    // marca já no nome não repete
    expect(produtoDoOpenFoodFacts({ status: 1, product: { product_name: 'Nescau', brands: 'Nescau' } })).toEqual({
      nome: 'Nescau',
      tamanho: '',
    });
    expect(produtoDoOpenFoodFacts({ status: 0 })).toBeNull();
    expect(produtoDoOpenFoodFacts({ status: 1, product: { product_name: '' } })).toBeNull();
  });
});
