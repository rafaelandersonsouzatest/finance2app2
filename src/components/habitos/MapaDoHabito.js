import { useState } from 'react';
import { View, Text } from 'react-native';
import { globalStyles } from '../../styles/globalStyles';
import { fundoForca } from '../../styles/coresDoHabito';
import { mapaDoHabito, mesCurto } from '../../utils/habitos';

// Mapa dos últimos meses no detalhe do hábito (1.24.0): uma coluna por semana
// (domingo em cima), mais forte quanto mais cumpriu — ou mais intenso, no tipo
// intensidade. Quantas semanas cabem depende da largura do celular.
const CELULA = 11;
const VAO = 3;

export default function MapaDoHabito({ habito, hoje }) {
  const [largura, setLargura] = useState(0);
  const semanas = largura ? Math.max(4, Math.floor((largura + VAO) / (CELULA + VAO))) : 0;
  const colunas = semanas ? mapaDoHabito(habito, hoje, semanas) : [];
  // Rótulo do mês em cima da 1ª semana de cada mês.
  const meses = colunas.map((col, i) => (i === 0 || col[0].iso.slice(5, 7) !== colunas[i - 1][0].iso.slice(5, 7) ? mesCurto(col[0].iso).slice(0, 3) : ''));

  return (
    <View onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', gap: VAO, marginBottom: 4 }}>
        {meses.map((m, i) => (
          <View key={i} style={{ width: CELULA }}>
            {!!m && <Text style={[globalStyles.habitoMapaMes, { width: 30 }]}>{m}</Text>}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: VAO }}>
        {colunas.map((col, i) => (
          <View key={i} style={{ gap: VAO }}>
            {col.map((c) => {
              let estilo = globalStyles.habitoMapaVazio;
              if (c.forca > 0) estilo = fundoForca(habito.cor, c.forca);
              else if (c.estado === 'escorregou') estilo = globalStyles.habitoMapaEscorregou;
              else if (c.estado === 'pausa') estilo = globalStyles.habitoMapaPausa;
              else if (['futuro', 'antes', 'arquivado', 'folga', 'pendente'].includes(c.estado)) estilo = globalStyles.habitoMapaNada;
              return <View key={c.iso} style={[globalStyles.habitoMapaCelula, { width: CELULA, height: CELULA }, estilo]} />;
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
