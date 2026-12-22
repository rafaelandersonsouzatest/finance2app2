import { forwardRef } from 'react';
import Svg, { Path, Text as TextoSvg, Circle, Rect, G } from 'react-native-svg';
import { colors } from '../../styles/colors';
import {
  diasDoMes, isoDoMes, estadoDoDia, raioDoAnel, caminhoDoPedaco, posicaoDoNumero, RODA,
} from '../../utils/habitos';

// Roda do mês (1.24.0, escolhida pelo usuário na prévia): um anel por hábito
// (o primeiro da lista por dentro), um pedaço por dia, do topo até a esquerda;
// no canto livre, o nome de cada hábito, discreto, com um pontinho da cor. No
// meio, a % do mês. Tocar num pedaço (de hoje para trás) abre aquele dia.
// O `ref` vai para o Svg: o "Compartilhar" tira a imagem dele (toDataURL) —
// por isso o fundo é desenhado (Rect), senão a imagem sairia transparente.
const RodaDoMes = forwardRef(function RodaDoMes({ habitos, ano, mes, hoje, percentual, tamanho = 340, aoTocar }, ref) {
  const total = diasDoMes(ano, mes);
  const c = tamanho / 2;
  const ultimo = raioDoAnel(Math.max(0, habitos.length - 1), habitos.length, tamanho);
  const raioNumeros = ultimo.r2 + 12;
  // Com muitos hábitos os anéis ficam finos: os nomes só cabem com 12 px entre eles.
  const cabemNomes = habitos.length < 2 || raioDoAnel(1, habitos.length, tamanho).r1 - raioDoAnel(0, habitos.length, tamanho).r1 >= 12;
  const isoHoje = hoje.slice(0, 7) === isoDoMes(ano, mes, 1).slice(0, 7) ? Number(hoje.slice(8, 10)) : null;

  const pedacos = [];
  habitos.forEach((h, k) => {
    const { r1, r2 } = raioDoAnel(k, habitos.length, tamanho);
    for (let dia = 1; dia <= total; dia++) {
      const iso = isoDoMes(ano, mes, dia);
      const estado = estadoDoDia(h, iso, hoje);
      const reg = h.registros?.[iso];
      let pintura = { fill: colors.surface };
      if (estado === 'feito') pintura = { fill: h.cor };
      else if (estado === 'parcial') pintura = { fill: h.cor, fillOpacity: 0.25 + 0.5 * Math.min(1, (reg?.v || 0) / (h.meta || 1)) };
      else if (estado === 'escorregou') pintura = { fill: colors.habitSlip };
      else if (['folga', 'antes', 'arquivado'].includes(estado)) pintura = { fill: colors.background };
      else if (estado === 'pausa') pintura = { fill: colors.progressBackground, fillOpacity: 0.5 };
      else if (estado === 'futuro' || estado === 'pendente') pintura = { fill: 'none', stroke: colors.borderLight, strokeWidth: 1 };
      const tocavel = iso <= hoje && !['antes', 'arquivado'].includes(estado);
      pedacos.push(
        <Path
          key={`${h.id}-${dia}`}
          d={caminhoDoPedaco(dia, total, r1, r2, c, c)}
          {...pintura}
          onPress={tocavel && aoTocar ? () => aoTocar(h, iso) : undefined}
        />
      );
    }
  });

  return (
    <Svg ref={ref} width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`}>
      <Rect x={0} y={0} width={tamanho} height={tamanho} fill={colors.cardBackground} />
      <G>{pedacos}</G>
      {isoHoje && habitos.length > 0 && (
        <Path
          d={caminhoDoPedaco(isoHoje, total, RODA.raioInterno - 3, ultimo.r2 + 3, c, c)}
          fill="none"
          stroke={colors.textPrimary}
          strokeWidth={2}
        />
      )}
      {Array.from({ length: total }, (_, i) => {
        const p = posicaoDoNumero(i + 1, total, raioNumeros, c, c);
        const destaque = i + 1 === isoHoje;
        return (
          <TextoSvg
            key={`n${i}`}
            x={p.x}
            y={p.y + 3.5}
            textAnchor="middle"
            fontSize={destaque ? 11 : 10}
            fontWeight={destaque ? '700' : '400'}
            fill={destaque ? colors.textPrimary : colors.textSecondary}
          >
            {i + 1}
          </TextoSvg>
        );
      })}
      {habitos.map((h, k) => {
        const y = c - raioDoAnel(k, habitos.length, tamanho).meio;
        return (
          <G key={`nome-${h.id}`}>
            <Circle cx={c - 6} cy={y} r={3} fill={h.cor} />
            {cabemNomes && (
              <TextoSvg x={c - 14} y={y + 3.5} textAnchor="end" fontSize={11} fill={colors.textSecondary}>
                {h.nome.length > 22 ? `${h.nome.slice(0, 21)}…` : h.nome}
              </TextoSvg>
            )}
          </G>
        );
      })}
      <TextoSvg x={c} y={c + 4} textAnchor="middle" fontSize={26} fontWeight="700" fill={colors.textPrimary}>
        {percentual === null || percentual === undefined ? '—' : `${percentual}%`}
      </TextoSvg>
      <TextoSvg x={c} y={c + 21} textAnchor="middle" fontSize={11} fill={colors.textSecondary}>
        do mês
      </TextoSvg>
    </Svg>
  );
});

export default RodaDoMes;
