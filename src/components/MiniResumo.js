import { View, Text } from 'react-native';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { useVisibility } from '../contexts/VisibilityContext'; 

const MiniResumo = ({
  totalEntradaPrevisto,
  totalGastosPrevisto,
  finalBalancePrevisto,
  totalEntradaRealizado,
  totalGastosRealizado,
  finalBalanceRealizado,
}) => {
  const { formatValue } = useVisibility(); // <-- Usar função do contexto

  // A cor do balanço é baseada no valor REALIZADO
  const saldoPositivo = finalBalanceRealizado >= 0;

  return (
    <View style={globalStyles.miniResumoContainer}>
      {/* Card de Entradas */}
      <View style={[globalStyles.miniCard, globalStyles.borderLeftIncome]}>
        <Text style={globalStyles.miniCardTitle}>Entradas</Text>
        {/* Valor Realizado */}
        <Text style={[globalStyles.miniCardValue, globalStyles.textIncome]}>
          {formatValue(totalEntradaRealizado)}
        </Text>
        {/* Valor Previsto */}
        <Text style={globalStyles.miniCardNote}>
          Previsto: {formatValue(totalEntradaPrevisto)}
        </Text>
      </View>

      {/* Card de Saídas */}
      <View style={[globalStyles.miniCard, globalStyles.borderLeftExpense]}>
        <Text style={globalStyles.miniCardTitle}>Saídas</Text>
        <Text style={[globalStyles.miniCardValue, globalStyles.textExpense]}>
          {formatValue(totalGastosRealizado)}
        </Text>
        <Text style={globalStyles.miniCardNote}>
          Previsto: {formatValue(totalGastosPrevisto)}
        </Text>
        {/* Nota extra */}
        <Text style={[globalStyles.miniCardNote, globalStyles.miniCardNotePequena]}>
          (Gastos + Empréstimos)
        </Text>
      </View>

      {/* Card de Balanço */}
      <View style={[globalStyles.miniCard, saldoPositivo ? globalStyles.borderLeftPositive : globalStyles.borderLeftExpense]}>
        <Text style={globalStyles.miniCardTitle}>Balanço Atual</Text>
        {/* Valor Realizado */}
        <Text style={[globalStyles.miniCardValue, saldoPositivo ? globalStyles.textPositive : globalStyles.textExpense]}>
          {formatValue(finalBalanceRealizado)}
        </Text>
        {/* Valor Previsto */}
        <Text style={globalStyles.miniCardNote}>
          Previsto: {formatValue(finalBalancePrevisto)}
        </Text>
      </View>
    </View>
  );
};

export default MiniResumo;
