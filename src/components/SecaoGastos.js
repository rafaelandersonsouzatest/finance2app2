import React from 'react';
import { View, Text } from 'react-native';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { useVisibility } from '../contexts/VisibilityContext'; // 👈 novo

const SecaoGastos = ({ gastos = [] }) => {
  const { formatValue } = useVisibility(); // 👈 usar o contexto

  // Fundo suave do ícone, no tom de cada tipo de gasto
  const getIconFundo = (iconType) => {
    switch (iconType) {
      case 'heart': return globalStyles.fundoSuaveDecorativoVermelho;
      case 'shield': return globalStyles.fundoSuavePositive;
      case 'credit-card': return globalStyles.fundoSuaveDecorativo;
      default: return globalStyles.fundoSuaveDecorativoAzul; // droplet, home, wifi, zap
    }
  };

  const getIconSymbol = (iconType) => {
    switch (iconType) {
      case 'heart': return '❤️';
      case 'droplet': return '💧';
      case 'home': return '🏠';
      case 'wifi': return '📶';
      case 'zap': return '⚡';
      case 'shield': return '🛡️';
      case 'credit-card': return '💳';
      default: return '💰';
    }
  };

  return (
    <View style={[globalStyles.card, globalStyles.summaryCard]}>
      <Text style={globalStyles.subtitle}>Gastos</Text>

      <View style={globalStyles.gap12}>
        {gastos.length > 0 ? (
          gastos.map((gasto, index) => (
            <View 
              key={`${gasto.name}-${index}`} 
              style={[
                globalStyles.investmentItem,
                globalStyles.rowBetween, 
                globalStyles.alignCenter,
                !gasto.pago && globalStyles.itemPendente
              ]}
            >
              {/* Ícone e informações do gasto */}
              <View style={[globalStyles.row, globalStyles.alignCenter, globalStyles.flex1]}>
                <View 
                  style={[
                    globalStyles.iconContainer,
                    getIconFundo(gasto.icon)
                  ]}
                >
                  <Text style={globalStyles.iconText}>{getIconSymbol(gasto.icon)}</Text>
                </View>

                <View style={[globalStyles.flex1, { marginLeft: 8 }]}>
                  <Text style={globalStyles.listItemTitle}>{gasto.name}</Text>
                  <Text style={[globalStyles.textSecondary, globalStyles.mt2]}>
                    {formatValue(gasto.amount)} {/* 👈 usando o contexto */}
                  </Text>
                </View>
              </View>

              {/* Status visual */}
              <View
                style={[
                  globalStyles.statusBadge,
                  gasto.pago ? globalStyles.statusBadgePaid : globalStyles.statusBadgePending,
                ]}
              >
                <Text style={globalStyles.statusText}>
                  {gasto.pago ? 'Pago' : 'Aguardando'}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={globalStyles.noDataText}>Nenhum gasto fixo para este mês.</Text>
        )}
      </View>
    </View>
  );
};

export default SecaoGastos;
