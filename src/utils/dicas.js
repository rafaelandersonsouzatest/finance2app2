// Dicas que aparecem uma vez só (2026-11-15) — ex.: "segure um módulo para
// mudar a ordem" na tela inicial. O que a pessoa já viu fica no perfil
// (`users/{uid}.dicasVistas`, lista de chaves), para não voltar em outro
// celular. Testes em utils/__tests__/dicas.test.js.

export const DICA_ORGANIZAR_MODULOS = 'organizarModulos';

const vistasDoPerfil = (vistas) => (Array.isArray(vistas) ? vistas : []);

// Mostrar a dica? Só com o perfil carregado (sem ele, não dá para saber se já
// viu — melhor não piscar a dica) e se ela ainda não foi vista.
export const dicaPendente = (profile, chave) =>
  !!profile && !vistasDoPerfil(profile.dicasVistas).includes(chave);

// Lista de dicas vistas com mais esta (sem repetir).
export const comDicaVista = (vistas, chave) => {
  const lista = vistasDoPerfil(vistas);
  return lista.includes(chave) ? lista : [...lista, chave];
};
