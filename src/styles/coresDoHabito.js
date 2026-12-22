// Estilos que dependem da cor de cada hábito (1.24.0). A cor é DADO — escolhida
// pela pessoa na paleta habitPalette (arquivo de cores do app) e gravada no hábito — então não tem
// como virar um nome fixo do globalStyles; fica aqui, em src/styles, ao lado
// dele (o resto da aparência dos Hábitos está no globalStyles, seção Hábitos).
// Uso: style={[globalStyles.habitoQuadrado, fundoCheio(h.cor)]}.

// Transparência em hexadecimal (0–1 → '00'–'FF'), somada ao fim da cor '#RRGGBB'.
const alfa = (forca) =>
  Math.round(Math.max(0, Math.min(1, forca)) * 255)
    .toString(16)
    .padStart(2, '0');

export const fundoCheio = (cor) => ({ backgroundColor: cor });
export const fundoSuave = (cor) => ({ backgroundColor: cor + alfa(0.15) });
export const fundoParcial = (cor) => ({ backgroundColor: cor + alfa(0.35) });
// Mapa do detalhe: mais forte quanto mais cumpriu (ou mais intenso).
export const fundoForca = (cor, forca) => ({ backgroundColor: cor + alfa(0.25 + 0.75 * forca) });
export const bordaCor = (cor) => ({ borderColor: cor });
export const textoCor = (cor) => ({ color: cor });
// Barra de progresso do "Este mês" (largura em %).
export const barraCor = (cor, pct) => ({ backgroundColor: cor, width: `${Math.max(0, Math.min(100, pct))}%` });
