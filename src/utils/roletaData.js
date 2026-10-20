// Contas da roleta de data (SeletorData.js), separadas da tela para serem
// testadas (src/utils/__tests__/roletaData.test.js): a data salva tem que ser
// exatamente a que aparece no centro da roleta.

// Último dia do mês (mes 1–12): fevereiro de ano bissexto → 29.
export function ultimoDiaDoMes(mes, ano) {
  return new Date(ano, mes, 0).getDate();
}

// Qual item está no centro da roleta para uma posição de rolagem. Parado entre
// dois itens, vale o mais próximo; fora da lista (puxão além do fim), o limite.
export function indiceNoCentro(offsetY, alturaItem, total) {
  const indice = Math.round(offsetY / alturaItem);
  return Math.min(Math.max(indice, 0), total - 1);
}

// 'dd-mm-aaaa' → { dia, mes, ano }. Vazio ou fora do formato → hoje (mesmo
// comportamento de antes).
export function lerData(texto) {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec((texto || '').trim());
  if (m) {
    const [dia, mes, ano] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (mes >= 1 && mes <= 12 && dia >= 1 && dia <= ultimoDiaDoMes(mes, ano)) {
      return { dia, mes, ano };
    }
  }
  const hoje = new Date();
  return { dia: hoje.getDate(), mes: hoje.getMonth() + 1, ano: hoje.getFullYear() };
}

// { dia, mes, ano } → 'dd-mm-aaaa' (formato que as telas recebem).
export function formatarData({ dia, mes, ano }) {
  return `${String(dia).padStart(2, '0')}-${String(mes).padStart(2, '0')}-${ano}`;
}
