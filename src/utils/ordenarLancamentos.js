import { normalizarParaISO } from './formatarData';

// Ordem das listas de lançamentos — uma regra só para a tela e o Resumo
// (antes cada lugar tinha a sua, e a mesma lista aparecia em ordens
// diferentes). Testado em src/utils/__tests__/ordenarLancamentos.test.js.
// Regras do usuário (2026-10-20):
//   - gastos, empréstimos, entradas: data; empate → nome (A–Z);
//   - cartões: vencimento; empate → data da compra (mais antiga em cima);
//     empate de novo → nome.
// Sem data vai para o fim. Aceita data em aaaa-mm-dd e no formato antigo
// dd-mm-aaaa (o `new Date(texto)` de antes não lia esse e bagunçava a lista).

const dataComparavel = (valor) => (valor ? normalizarParaISO(valor) : null);

const porData = (campo) => (a, b) => {
  const da = dataComparavel(a[campo]);
  const db = dataComparavel(b[campo]);
  if (da === db) return 0;
  if (!da) return 1;
  if (!db) return -1;
  return da < db ? -1 : 1;
};

const porNome = (a, b) =>
  (a.descricao || '').localeCompare(b.descricao || '', 'pt-BR', { sensitivity: 'base' });

const emOrdem = (...criterios) => (a, b) => {
  for (const criterio of criterios) {
    const r = criterio(a, b);
    if (r !== 0) return r;
  }
  return 0;
};

// Devolve uma lista nova (não altera a recebida).
export const ordenarPorDataENome = (lista, campoData) =>
  [...lista].sort(emOrdem(porData(campoData), porNome));

export const ordenarCartoes = (lista) =>
  [...lista].sort(emOrdem(porData('dataVencimento'), porData('dataCompra'), porNome));
