// Consulta de produto pelo código de barras na Open Food Facts
// (https://world.openfoodfacts.org) — base aberta e gratuita, sem chave. Só o
// número do código sai do celular. Usada pelo leitor do Mercado quando o
// produto ainda não está nas compras da pessoa (utils/mercado.js,
// produtoPorCodigo). Cobertura parcial no Brasil (mais os de marca grande):
// não achou → a pessoa digita o nome uma vez e o app passa a reconhecer.
import { produtoDoOpenFoodFacts } from './mercado';

const TEMPO_LIMITE_MS = 6000;

// → { nome, tamanho } | null (não encontrado, sem internet ou demorou demais).
export async function buscarProdutoOpenFoodFacts(codigo) {
  const controle = new AbortController();
  const limite = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
    const resposta = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json?fields=product_name,product_name_pt,brands,quantity`,
      // A Open Food Facts pede que o app se identifique.
      { headers: { 'User-Agent': 'OrganizacaoPessoal-Mercado/1.0' }, signal: controle.signal }
    );
    if (!resposta.ok) return null;
    return produtoDoOpenFoodFacts(await resposta.json());
  } catch (e) {
    console.warn('Open Food Facts indisponível:', e?.message);
    return null;
  } finally {
    clearTimeout(limite);
  }
}
