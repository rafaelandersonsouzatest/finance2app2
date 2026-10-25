import { recursoLiberado } from '../config/recursosEmTeste';

describe('recursoLiberado', () => {
  const emTeste = ['mercado'];

  it('recurso em teste: só o testador vê', () => {
    expect(recursoLiberado('mercado', { testador: true }, emTeste)).toBe(true);
    expect(recursoLiberado('mercado', { testador: false }, emTeste)).toBe(false);
    expect(recursoLiberado('mercado', {}, emTeste)).toBe(false);
  });

  it('perfil ainda carregando (null) não vê o que está em teste', () => {
    expect(recursoLiberado('mercado', null, emTeste)).toBe(false);
  });

  it('só `true` de verdade libera (texto "true" não vale)', () => {
    expect(recursoLiberado('mercado', { testador: 'true' }, emTeste)).toBe(false);
  });

  it('recurso fora da lista: todo mundo vê', () => {
    expect(recursoLiberado('financas', {}, emTeste)).toBe(true);
    expect(recursoLiberado('financas', null, emTeste)).toBe(true);
  });
});
