import { useState } from 'react';
import { View } from 'react-native';
import Svg, { G, Line, Path, Circle, Text as SvgText, Polygon } from 'react-native-svg';
import { colors } from '../../styles/colors';

// Gráfico de medidas (1.19.4), desenhado com o react-native-svg (já
// instalado — sem biblioteca nova). Serve para as curvas da OMS (eixo x =
// idade em meses) e para o histórico ao longo do tempo (eixo x = dia).
//   `linhas`: curvas de referência [{ pontos: [[x, y]], cor, rotulo }]
//   `faixa`: faixa esperada { baixo: [[x, y]], alto: [[x, y]] } (fundo)
//   `series`: pontos da pessoa [{ pontos: [[x, y]], cor }] (ligados por linha)
//   `xMin`/`xMax`: o recorte do eixo x; `ticksX`: [{ x, rotulo }]
// O eixo y se ajusta sozinho ao que aparece no recorte.

const ALTURA = 260;
const MARGEM = { esquerda: 38, direita: 26, cima: 10, baixo: 26 };

// Passo "redondo" para a grade do eixo y (1, 2, 5, 10, 20...).
function passoRedondo(intervalo, divisoes = 5) {
  const bruto = intervalo / divisoes;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const n = bruto / potencia;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * potencia;
}

const numero = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

export default function GraficoMedidas({ linhas = [], faixa = null, series = [], xMin, xMax, ticksX = [] }) {
  const [largura, setLargura] = useState(0);

  const dentro = (p) => p[0] >= xMin - 1e-9 && p[0] <= xMax + 1e-9;
  const valoresY = [
    ...linhas.flatMap((l) => l.pontos.filter(dentro).map((p) => p[1])),
    ...series.flatMap((s) => s.pontos.filter(dentro).map((p) => p[1])),
  ].filter((v) => Number.isFinite(v));

  let yMin = valoresY.length ? Math.min(...valoresY) : 0;
  let yMax = valoresY.length ? Math.max(...valoresY) : 1;
  if (yMax - yMin < 1e-6) {
    yMin -= 1;
    yMax += 1;
  }
  const folga = (yMax - yMin) * 0.06;
  const passo = passoRedondo(yMax - yMin + 2 * folga);
  yMin = Math.floor((yMin - folga) / passo) * passo;
  yMax = Math.ceil((yMax + folga) / passo) * passo;

  const areaL = Math.max(largura - MARGEM.esquerda - MARGEM.direita, 1);
  const areaA = ALTURA - MARGEM.cima - MARGEM.baixo;
  const px = (x) => MARGEM.esquerda + ((x - xMin) / (xMax - xMin || 1)) * areaL;
  const py = (y) => MARGEM.cima + (1 - (y - yMin) / (yMax - yMin || 1)) * areaA;
  const caminho = (pontos) =>
    pontos
      .filter(dentro)
      .map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`)
      .join(' ');

  const ticksY = [];
  for (let y = yMin; y <= yMax + passo / 2; y += passo) ticksY.push(y);

  const poligonoFaixa =
    faixa &&
    [...faixa.baixo.filter(dentro), ...faixa.alto.filter(dentro).reverse()]
      .map((p) => `${px(p[0]).toFixed(1)},${py(Math.min(Math.max(p[1], yMin), yMax)).toFixed(1)}`)
      .join(' ');

  return (
    <View onLayout={(e) => setLargura(e.nativeEvent.layout.width)} style={{ height: ALTURA }}>
      {largura > 0 && (
        <Svg width={largura} height={ALTURA}>
          {ticksY.map((y) => (
            <Line key={`gy${y}`} x1={MARGEM.esquerda} x2={largura - MARGEM.direita} y1={py(y)} y2={py(y)} stroke={colors.chartGrid} strokeWidth={1} />
          ))}
          {ticksY.map((y) => (
            <SvgText key={`ty${y}`} x={MARGEM.esquerda - 6} y={py(y) + 4} fill={colors.textSecondary} fontSize={10} textAnchor="end">
              {numero(y)}
            </SvgText>
          ))}
          {ticksX.map((t) => (
            <SvgText key={`tx${t.x}`} x={px(t.x)} y={ALTURA - 8} fill={colors.textSecondary} fontSize={10} textAnchor="middle">
              {t.rotulo}
            </SvgText>
          ))}

          {!!poligonoFaixa && <Polygon points={poligonoFaixa} fill={colors.chartBand} />}

          {linhas.map((l) => {
            const pts = l.pontos.filter(dentro);
            const ultimo = pts[pts.length - 1];
            return (
              <G key={`l${l.rotulo}`}>
                <Path d={caminho(l.pontos)} stroke={l.cor} strokeWidth={1.5} fill="none" />
                {!!ultimo && ultimo[1] >= yMin && ultimo[1] <= yMax && (
                  <SvgText x={px(ultimo[0]) + 3} y={py(ultimo[1]) + 3} fill={l.cor} fontSize={9}>
                    {l.rotulo}
                  </SvgText>
                )}
              </G>
            );
          })}

          {series.map((s, i) => (
            <G key={`s${i}`}>
              {s.pontos.filter(dentro).length > 1 && <Path d={caminho(s.pontos)} stroke={s.cor} strokeWidth={2} fill="none" />}
              {s.pontos.filter(dentro).map((p, j) => (
                <Circle key={j} cx={px(p[0])} cy={py(p[1])} r={4} fill={s.cor} />
              ))}
            </G>
          ))}
        </Svg>
      )}
    </View>
  );
}
