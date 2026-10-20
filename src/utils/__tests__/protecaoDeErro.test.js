import { acaoDoAviso, montarRegistroErro, TAMANHO_MAXIMO_MENSAGEM } from '../protecaoDeErro';

describe('acaoDoAviso', () => {
  it('1ª falha: tentar de novo', () => {
    expect(acaoDoAviso(1)).toBe('tentar');
    expect(acaoDoAviso(1, 'app')).toBe('tentar');
  });

  it('falhou de novo: numa tela volta ao início, no app inteiro recarrega', () => {
    expect(acaoDoAviso(2)).toBe('inicio');
    expect(acaoDoAviso(3, 'tela')).toBe('inicio');
    expect(acaoDoAviso(2, 'app')).toBe('recarregar');
  });
});

describe('montarRegistroErro', () => {
  it('só os campos aceitos pela regra, sem dado pessoal', () => {
    const registro = montarRegistroErro({
      erro: new Error("Cannot read property 'interpolate' of undefined"),
      tela: 'Saidas',
      versaoApp: '1.10.3',
      plataforma: 'ios',
    });
    expect(registro).toEqual({
      tela: 'Saidas',
      mensagem: "Cannot read property 'interpolate' of undefined",
      versaoApp: '1.10.3',
      plataforma: 'ios',
    });
  });

  it('mensagem longa é cortada no tamanho máximo', () => {
    const registro = montarRegistroErro({ erro: new Error('x'.repeat(2000)), tela: 'Resumo' });
    expect(registro.mensagem).toHaveLength(TAMANHO_MAXIMO_MENSAGEM);
  });

  it('erro sem mensagem e tela desconhecida não quebram', () => {
    expect(montarRegistroErro({ erro: null })).toEqual({
      tela: 'desconhecida',
      mensagem: 'Erro sem mensagem',
      versaoApp: '',
      plataforma: '',
    });
  });
});
