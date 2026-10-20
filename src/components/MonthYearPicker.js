// components/MonthYearPicker.js
import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';

const months = [
  { value: 1, label: 'Janeiro' },
  { value: 2, label: 'Fevereiro' },
  { value: 3, label: 'Março' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Maio' },
  { value: 6, label: 'Junho' },
  { value: 7, label: 'Julho' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Setembro' },
  { value: 10, label: 'Outubro' },
  { value: 11, label: 'Novembro' },
  { value: 12, label: 'Dezembro' },
];

export default function MonthYearPicker({
  selectedMonth,
  selectedYear,
  onSelect,
  resetToCurrentMonth,
  isCurrentMonth,
}) {
  const [modalVisible, setModalVisible] = useState(false);
  // Ano mostrado na janela (as setas ‹ › trocam; o mês é escolhido num toque).
  const [tempYear, setTempYear] = useState(selectedYear);

  const abrirJanela = () => {
    setTempYear(selectedYear);
    setModalVisible(true);
  };

  const escolherMes = (mes) => {
    onSelect(mes, tempYear);
    setModalVisible(false);
  };

  const handleNavigation = (direction) => {
    let newMonth = selectedMonth;
    let newYear = selectedYear;

    if (direction === 'next') {
      newMonth++;
      if (newMonth > 12) {
        newMonth = 1;
        newYear++;
      }
    } else {
      newMonth--;
      if (newMonth < 1) {
        newMonth = 12;
        newYear--;
      }
    }
    onSelect(newMonth, newYear);
  };

  // Gera "Outubro de 2025" com 'de' minúsculo e mês com inicial maiúscula
  const formatDisplayText = () => {
    const date = new Date(selectedYear, selectedMonth - 1);
    const month = format(date, 'MMMM', { locale: ptBR });
    const monthCap = month.charAt(0).toUpperCase() + month.slice(1);
    return `${monthCap} de ${selectedYear}`;
  };

  return (
    <View style={globalStyles.datePickerContainer}>
      <View style={globalStyles.datePickerRow}>
        <TouchableOpacity onPress={() => handleNavigation('prev')} style={styles.iconPad}>
          <MaterialCommunityIcons
            name="chevron-left"
            size={22}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={abrirJanela}
          activeOpacity={0.85}
          style={globalStyles.datePickerCenterBtn}
        >
          <Text style={globalStyles.datePickerText}>{formatDisplayText()}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => handleNavigation('next')} style={styles.iconPad}>
          <MaterialCommunityIcons
            name="chevron-right"
            size={22}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {/* Mantém o espaço do botão para evitar deslocamento.
            Quando é mês atual, mostramos um placeholder invisível do mesmo tamanho */}
        {isCurrentMonth() ? (
          <View style={globalStyles.todayButtonPlaceholder} />
        ) : (
          <TouchableOpacity
            onPress={resetToCurrentMonth}
            style={globalStyles.todayButtonMinimal}
            accessibilityLabel="Voltar ao mês atual"
          >
            {/* ícone leve, sem círculo pesado */}
            <MaterialCommunityIcons name="calendar-today" size={18} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Janela de mês/ano: grade dos 12 meses (um toque escolhe e fecha) e o
          ano entre setas — sem listas roláveis (antes pulavam de volta para o
          item selecionado a cada toque, e a conta da rolagem usava 45 de
          altura para linhas de 40). */}
      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={globalStyles.modalOverlayCenter}>
          <View style={globalStyles.modalBox}>
            <Text style={globalStyles.modalTitle}>Selecionar mês e ano</Text>

            <View style={globalStyles.monthYearHeader}>
              <TouchableOpacity onPress={() => setTempYear((a) => a - 1)} style={styles.iconPad}>
                <MaterialCommunityIcons name="chevron-left" size={26} color={colors.textSecondary} />
              </TouchableOpacity>
              <Text style={globalStyles.datePickerText}>{tempYear}</Text>
              <TouchableOpacity onPress={() => setTempYear((a) => a + 1)} style={styles.iconPad}>
                <MaterialCommunityIcons name="chevron-right" size={26} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={globalStyles.monthGrid}>
              {months.map((month) => {
                const selecionado = month.value === selectedMonth && tempYear === selectedYear;
                return (
                  <TouchableOpacity
                    key={month.value}
                    style={[globalStyles.monthGridItem, selecionado && globalStyles.monthGridItemSelected]}
                    onPress={() => escolherMes(month.value)}
                  >
                    <Text style={[globalStyles.modalOptionText, selecionado && globalStyles.modalOptionTextSelected]}>
                      {month.label.slice(0, 3)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={globalStyles.modalButtonsRow}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={globalStyles.modalCancelBtn}>
                <Text style={globalStyles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  iconPad: { paddingHorizontal: 6, paddingVertical: 2 },
});
