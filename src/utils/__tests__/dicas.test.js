import { dicaPendente, comDicaVista, DICA_ORGANIZAR_MODULOS } from '../dicas';

describe('dicas que aparecem uma vez', () => {
  it('mostra a dica se ainda não foi vista', () => {
    expect(dicaPendente({}, DICA_ORGANIZAR_MODULOS)).toBe(true);
    expect(dicaPendente({ dicasVistas: ['outra'] }, DICA_ORGANIZAR_MODULOS)).toBe(true);
  });

  it('não mostra se já foi vista', () => {
    expect(dicaPendente({ dicasVistas: [DICA_ORGANIZAR_MODULOS] }, DICA_ORGANIZAR_MODULOS)).toBe(false);
  });

  it('não mostra enquanto o perfil não carregou', () => {
    expect(dicaPendente(null, DICA_ORGANIZAR_MODULOS)).toBe(false);
    expect(dicaPendente(undefined, DICA_ORGANIZAR_MODULOS)).toBe(false);
  });

  it('campo estranho no perfil conta como nenhuma vista', () => {
    expect(dicaPendente({ dicasVistas: 'lixo' }, DICA_ORGANIZAR_MODULOS)).toBe(true);
  });

  it('marca como vista sem repetir', () => {
    expect(comDicaVista(undefined, 'a')).toEqual(['a']);
    expect(comDicaVista(['b'], 'a')).toEqual(['b', 'a']);
    expect(comDicaVista(['a', 'b'], 'a')).toEqual(['a', 'b']);
  });
});
