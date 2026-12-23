import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { fundoCheio, fundoSuave, bordaCor, textoCor } from '../../styles/coresDoHabito';
import { chamaDoHabito, cumpriu, pausaEm, subtituloDoCard, textoDoFim, jejumAtual, metaDoJejum, passouDaMeta } from '../../utils/habitos';
import SemanaDoHabito from './SemanaDoHabito';

// Card de um hábito na tela Hábitos (1.24.0): ícone, nome, a linha do dia,
// a Chama e o botão rápido — muda com o tipo:
//   sim/não → ✓ (marca/desmarca hoje); quantidade → + (soma 1);
//   tempo e intensidade → ✓ (abre a marcação, que pede minutos/nível);
//   parar → "Escorreguei"; jejum de dia inteiro → ✓ (Consegui); jejum de horas →
//   "Comecei", e em andamento "Quebrei" (antes da meta) ou "Terminei" (sem tempo, ou depois da meta —
//   o relógio segue). Em pausa, sem botão.
// Embaixo, a semana (SemanaDoHabito). Tocar no card abre o detalhe.
export default function CartaoHabito({ habito, domingo, hoje, aoAbrir, aoTocarDia, aoAcaoRapida }) {
  const h = habito;
  const { atual, unidade } = chamaDoHabito(h, hoje);
  const feitoHoje = cumpriu(h, h.registros?.[hoje]);
  const pausado = !!pausaEm(h, hoje);
  // Jejum em andamento: a linha "faltam 3h20" se atualiza a cada 30 s.
  const [, setTique] = useState(0);
  const correndo = jejumAtual(h, Date.now());
  useEffect(() => {
    if (!correndo) return undefined;
    const t = setInterval(() => setTique((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, [!!correndo]);
  const jejumDeHoras = h.tipo === 'jejum' && h.jejum?.modo === 'horas';
  const reg = h.registros?.[hoje];

  let botao = null;
  if (!pausado && jejumDeHoras && (correndo || (!feitoHoje && !reg?.quebrou))) {
    const quebrar = !!correndo && !!metaDoJejum(h, correndo.reg) && !passouDaMeta(h, correndo.reg, Date.now());
    const rotulo = !correndo ? 'Comecei' : quebrar ? 'Quebrei' : 'Terminei';
    botao = (
      <TouchableOpacity
        style={[quebrar ? globalStyles.habitoBotaoEscorreguei : globalStyles.habitoBotaoPilula, !quebrar && bordaCor(h.cor)]}
        onPress={() => aoAcaoRapida(h)}
        accessibilityLabel={`${rotulo}: ${h.nome}`}
      >
        <Text style={quebrar ? globalStyles.habitoBotaoEscorregueiTexto : [globalStyles.habitoBotaoPilulaTexto, textoCor(h.cor)]}>{rotulo}</Text>
      </TouchableOpacity>
    );
  } else if (!pausado && jejumDeHoras) {
    botao = (
      <View style={[globalStyles.habitoBotaoRedondo, feitoHoje && fundoCheio(h.cor), feitoHoje && bordaCor(h.cor)]}>
        <MaterialCommunityIcons name={feitoHoje ? 'check-bold' : 'close'} size={20} color={feitoHoje ? colors.background : colors.habitSlip} />
      </View>
    );
  } else if (!pausado && h.tipo === 'parar') {
    botao = (
      <TouchableOpacity style={globalStyles.habitoBotaoEscorreguei} onPress={() => aoAcaoRapida(h)}>
        <Text style={globalStyles.habitoBotaoEscorregueiTexto}>Escorreguei</Text>
      </TouchableOpacity>
    );
  } else if (!pausado && h.tipo === 'quantidade') {
    botao = (
      <TouchableOpacity
        style={[globalStyles.habitoBotaoRedondo, feitoHoje ? fundoCheio(h.cor) : bordaCor(h.cor)]}
        onPress={() => aoAcaoRapida(h)}
        accessibilityLabel={`Adicionar 1 em ${h.nome}`}
      >
        <MaterialCommunityIcons name="plus" size={22} color={feitoHoje ? colors.background : h.cor} />
      </TouchableOpacity>
    );
  } else if (!pausado) {
    botao = (
      <TouchableOpacity
        style={[globalStyles.habitoBotaoRedondo, feitoHoje && fundoCheio(h.cor), feitoHoje && bordaCor(h.cor)]}
        onPress={() => aoAcaoRapida(h)}
        accessibilityLabel={feitoHoje ? `${h.nome}: feito hoje` : `Marcar ${h.nome} hoje`}
      >
        <MaterialCommunityIcons name="check-bold" size={20} color={feitoHoje ? colors.background : colors.inactiveIcon} />
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={[globalStyles.card, { padding: 14, marginBottom: 12 }]} onPress={() => aoAbrir(h)} activeOpacity={0.85}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={[globalStyles.habitoIcone, fundoSuave(h.cor)]}>
          <MaterialCommunityIcons name={h.icone || 'check-circle-outline'} size={22} color={h.cor} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={globalStyles.habitoNome} numberOfLines={1}>{h.nome}</Text>
          <Text style={globalStyles.listItemSubtitle} numberOfLines={2}>{subtituloDoCard(h, hoje)}</Text>
          {!!h.fim && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <MaterialCommunityIcons name="flag-checkered" size={12} color={colors.textSecondary} />
              <Text style={globalStyles.habitoFimTexto} numberOfLines={1}>{textoDoFim(h, hoje)}</Text>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityLabel={`Chama: ${atual}`}>
          <MaterialCommunityIcons name="fire" size={18} color={atual > 0 ? colors.habitFlame : colors.inactiveIcon} />
          <Text style={atual > 0 ? globalStyles.habitoChama : globalStyles.habitoChamaApagada}>{atual}</Text>
          <Text style={globalStyles.habitoChamaUnidade}>{unidade === 'semanas' ? 'sem' : 'd'}</Text>
        </View>
        {botao}
      </View>
      <SemanaDoHabito habito={h} domingo={domingo} hoje={hoje} aoTocarDia={(iso) => aoTocarDia(h, iso)} />
    </TouchableOpacity>
  );
}
