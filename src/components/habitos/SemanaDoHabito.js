import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { fundoCheio, fundoSuave, fundoParcial } from '../../styles/coresDoHabito';
import { diasDaSemanaISO, estadoDoDia, LETRAS_DIAS } from '../../utils/habitos';

// Os 7 quadradinhos de um hábito (domingo a sábado), no card da tela Hábitos.
// Cheio = cumpriu; claro com número = parte da meta; pontinho = folga; ‖ =
// pausa; ✕ vermelho = escorregou (hábito de parar); contorno branco = hoje.
// Tocar num dia que já passou (ou hoje) abre a marcação daquele dia.
export default function SemanaDoHabito({ habito, domingo, hoje, aoTocarDia }) {
  const h = habito;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
      {diasDaSemanaISO(domingo).map((iso, i) => {
        const estado = estadoDoDia(h, iso, hoje);
        const reg = h.registros?.[iso];
        const ehHoje = iso === hoje;
        const tocavel = iso <= hoje && !['antes', 'arquivado'].includes(estado);
        const comValor = (h.tipo === 'quantidade' || h.tipo === 'tempo') && reg?.v > 0;
        let estilo = globalStyles.habitoQuadradoFuturo;
        let miolo = null;
        if (estado === 'feito' && h.tipo === 'parar') {
          estilo = fundoSuave(h.cor);
          miolo = <MaterialCommunityIcons name="check" size={14} color={h.cor} />;
        } else if (estado === 'feito') {
          estilo = fundoCheio(h.cor);
          miolo = comValor ? (
            <Text style={globalStyles.habitoQuadradoValorEscuro}>{reg.v}</Text>
          ) : (
            <MaterialCommunityIcons name="check-bold" size={16} color={colors.background} />
          );
        } else if (estado === 'parcial') {
          estilo = fundoParcial(h.cor);
          miolo = <Text style={globalStyles.habitoQuadradoValor}>{reg.v}</Text>;
        } else if (estado === 'faltou') {
          estilo = globalStyles.habitoQuadradoFaltou;
        } else if (estado === 'folga') {
          estilo = globalStyles.habitoQuadradoFolga;
          miolo = <View style={globalStyles.habitoPontoFolga} />;
        } else if (estado === 'pausa') {
          estilo = globalStyles.habitoQuadradoPausa;
          miolo = <MaterialCommunityIcons name="pause" size={14} color={colors.textSecondary} />;
        } else if (estado === 'escorregou') {
          estilo = globalStyles.habitoQuadradoEscorregou;
          miolo = <MaterialCommunityIcons name="close-thick" size={14} color={colors.habitSlip} />;
        } else if (estado === 'pendente') {
          estilo = globalStyles.habitoQuadradoFuturo;
        } else if (estado === 'antes' || estado === 'arquivado') {
          estilo = globalStyles.habitoQuadradoFolga;
        }
        return (
          <TouchableOpacity
            key={iso}
            disabled={!tocavel}
            onPress={() => aoTocarDia(iso)}
            style={{ alignItems: 'center', gap: 4 }}
            accessibilityLabel={`${h.nome}, ${iso.slice(8, 10)}/${iso.slice(5, 7)}: ${estado}`}
          >
            <Text style={ehHoje ? globalStyles.habitoLetraHoje : globalStyles.habitoLetra}>{LETRAS_DIAS[i]}</Text>
            <View style={[globalStyles.habitoQuadrado, estilo, ehHoje && globalStyles.habitoQuadradoHoje]}>{miolo}</View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
