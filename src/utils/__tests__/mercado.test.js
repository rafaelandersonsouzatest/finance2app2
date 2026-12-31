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
  codigoBarrasValido,
  produtoParaCatalogo,
  buscarEmFontes,
  avisoDeProdutoErrado,
  filtrarItensPorTexto,
  semItensDaLista,
  codigoBateComItem,
  nomeCompleto,
  produtoParaBaseCompartilhada,
  camposAoVincular,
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

  it('campo único: filtra a lista sem acento e sem maiúscula; vazio mostra tudo', () => {
    const itens = [{ nome: 'Açúcar' }, { nome: 'Arroz' }, { nome: 'Pão de açúcar' }];
    expect(filtrarItensPorTexto(itens, 'acucar').map((i) => i.nome)).toEqual(['Açúcar', 'Pão de açúcar']);
    expect(filtrarItensPorTexto(itens, 'ARROZ').map((i) => i.nome)).toEqual(['Arroz']);
    expect(filtrarItensPorTexto(itens, '  ')).toBe(itens);
  });

  it('sugestões escondem o que já está na lista, mas não outro tamanho', () => {
    const sugestoes = [
      { nome: 'Arroz', tamanho: '5 kg' },
      { nome: 'Arroz', tamanho: '1 kg' },
      { nome: 'Feijão', tamanho: '' },
    ];
    const itens = [{ nome: 'arroz', tamanho: '5kg' }, { nome: 'Feijao' }];
    expect(semItensDaLista(sugestoes, itens)).toEqual([{ nome: 'Arroz', tamanho: '1 kg' }]);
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

describe('catálogo de códigos de barras', () => {
  it('código válido: só números, de 8 a 14 dígitos', () => {
    expect(codigoBarrasValido('7891000100103')).toBe(true); // EAN-13
    expect(codigoBarrasValido('12345678')).toBe(true); // EAN-8
    expect(codigoBarrasValido('1234567')).toBe(false);
    expect(codigoBarrasValido('123456789012345')).toBe(false);
    expect(codigoBarrasValido('78910A0100103')).toBe(false);
    expect(codigoBarrasValido('../users/x')).toBe(false);
    expect(codigoBarrasValido(null)).toBe(false);
  });

  it('vai para o catálogo só o que descreve o produto, nunca preço', () => {
    const item = {
      id: 'x', nome: '  Arroz Tio João ', tamanho: '5 kg', unidade: 'pct', secao: 'mercearia',
      precoCentavos: 2990, quantidade: 2, noCarrinho: true, codigoBarras: '7891000100103',
    };
    expect(produtoParaCatalogo(item)).toEqual({ nome: 'Arroz Tio João', tamanho: '5 kg', unidade: 'pct', secao: 'mercearia' });
    expect(produtoParaCatalogo({ nome: 'Pão', codigoBarras: '12345678' })).toEqual({
      nome: 'Pão', tamanho: '', unidade: 'un', secao: 'outros',
    });
    expect(produtoParaCatalogo({ nome: 'x'.repeat(300), codigoBarras: '12345678' }).nome).toHaveLength(100);
  });

  it('nada vai para o catálogo sem nome ou sem código válido', () => {
    expect(produtoParaCatalogo({ nome: '   ', codigoBarras: '12345678' })).toBeNull();
    expect(produtoParaCatalogo({ nome: 'Pão', codigoBarras: null })).toBeNull();
    expect(produtoParaCatalogo({ nome: 'Pão', codigoBarras: '123' })).toBeNull();
  });

  it('aviso de produto errado: nome sugerido só se a pessoa mudou o nome', () => {
    expect(avisoDeProdutoErrado('7891000100103', 'Arroz', 'Feijão Carioca')).toEqual({
      codigo: '7891000100103', nomeCatalogo: 'Arroz', nomeSugerido: 'Feijão Carioca',
    });
    // igual ao do catálogo (sem contar maiúsculas, acentos e espaços) → vazio
    expect(avisoDeProdutoErrado('7891000100103', 'Pão de Açúcar', '  pao de acucar ').nomeSugerido).toBe('');
    expect(avisoDeProdutoErrado('7891000100103', 'Arroz', 'x'.repeat(300)).nomeSugerido).toHaveLength(100);
    expect(avisoDeProdutoErrado('123', 'Arroz', 'Feijão')).toBeNull();
  });

  it('busca nas fontes na ordem e para na primeira que acha', async () => {
    const consultadas = [];
    const fonte = (origem, produto) => ({
      origem,
      buscar: async () => { consultadas.push(origem); return produto; },
    });
    const achado = await buscarEmFontes('12345678', [
      fonte('pessoal', null),
      fonte('compras', null),
      fonte('openFoodFacts', { nome: 'Da OFF' }),
      fonte('compartilhado', { nome: 'Digitado' }),
    ]);
    expect(achado).toEqual({ produto: { nome: 'Da OFF' }, origem: 'openFoodFacts' });
    expect(consultadas).toEqual(['pessoal', 'compras', 'openFoodFacts']); // não chegou no compartilhado
  });

  it('fonte que falha (sem internet) conta como não achou e a busca segue', async () => {
    const aviso = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const achado = await buscarEmFontes('12345678', [
      { origem: 'pessoal', buscar: async () => { throw new Error('offline'); } },
      { origem: 'compartilhado', buscar: async () => ({ nome: 'Digitado' }) },
    ]);
    expect(achado.origem).toBe('compartilhado');
    expect(await buscarEmFontes('12345678', [{ origem: 'a', buscar: async () => null }])).toBeNull();
    aviso.mockRestore();
  });
});

// 1.25.4: escanear o código dentro do item.
describe('código escaneado dentro do item', () => {
  it('bate quando alguma palavra do item está no produto lido (sem acento, plural, tamanho)', () => {
    expect(codigoBateComItem('Leite', 'Leite Integral Italac 1 L')).toBe(true);
    expect(codigoBateComItem('Sabao', 'Sabão em pó Omo')).toBe(true);
    expect(codigoBateComItem('Ovos', 'Ovo branco')).toBe(true);
    expect(codigoBateComItem('LEITE 1L', 'leite desnatado')).toBe(true);
  });

  it('não bate com produto de outro tipo; tamanho e palavra curta não contam', () => {
    expect(codigoBateComItem('Leite', 'Sabão em pó Omo 1,6 kg')).toBe(false);
    expect(codigoBateComItem('Leite 1 L', 'Suco de uva 1 L')).toBe(false);
    expect(codigoBateComItem('Pão de forma', 'Doce de leite')).toBe(false);
  });

  it('item sem nome (ou produto sem nome) conta como bate — não há com o que comparar', () => {
    expect(codigoBateComItem('', 'Leite')).toBe(true);
    expect(codigoBateComItem('Leite', '')).toBe(true);
  });

  it('nome completo = mais de uma palavra que diga o produto', () => {
    expect(nomeCompleto('Leite')).toBe(false);
    expect(nomeCompleto('Leite 1 L')).toBe(false);
    expect(nomeCompleto('Leite integral')).toBe(true);
    expect(nomeCompleto('Leite Italac 1 L')).toBe(true);
  });

  it('base compartilhada recebe o nome mais completo que o app conhece', () => {
    const daBusca = { nome: 'Leite Integral Italac', tamanho: '1 L', unidade: 'un', secao: 'frios' };
    // Apelido curto mantido + busca achou → vai o nome da busca.
    expect(produtoParaBaseCompartilhada({ nome: 'Leite', codigoBarras: '7891234567890', secao: 'frios' }, daBusca))
      .toEqual({ nome: 'Leite Integral Italac', tamanho: '1 L', unidade: 'un', secao: 'frios' });
    // Apelido curto + código novo (nenhuma busca) → não vai.
    expect(produtoParaBaseCompartilhada({ nome: 'Leite', codigoBarras: '7891234567890' })).toBeNull();
    // Nome completo digitado → vai o digitado.
    expect(produtoParaBaseCompartilhada({ nome: 'Leite Italac', tamanho: '1 L', codigoBarras: '7891234567890' }, daBusca).nome)
      .toBe('Leite Italac');
    // Código inválido → nada.
    expect(produtoParaBaseCompartilhada({ nome: 'Leite Italac', codigoBarras: '12' })).toBeNull();
  });

  it('ao vincular: usa o nome lido (e o tamanho, se o item não tinha) ou mantém o do item', () => {
    const lido = { nome: 'Leite Integral Italac', tamanho: '1 L' };
    expect(camposAoVincular({ nome: 'Leite', tamanho: '' }, lido, true)).toEqual({ nome: 'Leite Integral Italac', tamanho: '1 L' });
    expect(camposAoVincular({ nome: 'Leite', tamanho: '2 L' }, lido, true)).toEqual({ nome: 'Leite Integral Italac', tamanho: '2 L' });
    expect(camposAoVincular({ nome: 'Leite', tamanho: '' }, lido, false)).toEqual({ nome: 'Leite', tamanho: '' });
  });
});
