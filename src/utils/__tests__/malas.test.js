import { categoriaDoNome, novoItemMala, sugerirItensMala, agruparMala, resumoMala } from '../malas';

describe('malas', () => {
  it('categoria pelo nome (sem ligar para acento e maiúscula); desconhecido vai para Outros', () => {
    expect(categoriaDoNome('protetor SOLAR')).toBe('higiene');
    expect(categoriaDoNome('Remedio para dor')).toBe('remedios');
    expect(categoriaDoNome('Prancha de surfe')).toBe('outros');
    expect(novoItemMala(' Pijama ')).toMatchObject({ nome: 'Pijama', categoria: 'roupas', naMala: false });
  });

  it('sugere pelo começo primeiro e não repete o que já está na lista', () => {
    const sugestoes = sugerirItensMala('carreg', [{ nome: 'Carregador do celular' }]).map((s) => s.nome);
    expect(sugestoes).toContain('Carregador portátil');
    expect(sugestoes).not.toContain('Carregador do celular');
    expect(sugerirItensMala('', [])).toEqual([]);
  });

  it('agrupa por categoria, o que falta pôr na mala primeiro', () => {
    const itens = [
      { id: '1', nome: 'Chinelo', categoria: 'roupas', naMala: true },
      { id: '2', nome: 'Passaporte', categoria: 'documentos', naMala: false },
      { id: '3', nome: 'Pijama', categoria: 'roupas', naMala: false },
      { id: '4', nome: 'Velho', categoria: 'inexistente', naMala: false },
    ];
    const grupos = agruparMala(itens);
    expect(grupos.map((g) => g.categoria.id)).toEqual(['documentos', 'roupas', 'outros']);
    expect(grupos[1].itens.map((i) => i.id)).toEqual(['3', '1']);
    expect(resumoMala(itens)).toEqual({ total: 4, naMala: 1 });
  });
});
