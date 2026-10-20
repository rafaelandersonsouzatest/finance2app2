// components/MonthYearPicker.js
import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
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
  const [tempMonth, setTempMonth] = useState(selectedMonth);
  const [tempYear, setTempYear] = useState(selectedYear);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 15 }, (_, i) => currentYear - 7 + i);

  const handleConfirm = () => {
    onSelect(tempMonth, tempYear);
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
          onPress={() => setModalVisible(true)}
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

      {/* Modal centralizado */}
<Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
  <View style={globalStyles.modalOverlayCenter}>
    <View style={globalStyles.modalBox}>
      <Text style={globalStyles.modalTitle}>Selecionar mês e ano</Text>

      <View style={globalStyles.modalSelectorRow}>
        {/* SCROLL DE MESES */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={globalStyles.modalScroll}
          ref={(ref) => {
            if (ref && tempMonth) {
              setTimeout(() => {
                const index = months.findIndex((m) => m.value === tempMonth);
                if (index >= 0) ref.scrollTo({ y: index * 45 - 90, animated: false });
              }, 10);
            }
          }}
        >
          {months.map((month) => (
            <TouchableOpacity
              key={month.value}
              style={[
                globalStyles.modalOption,
                tempMonth === month.value && globalStyles.modalOptionSelected,
              ]}
              onPress={() => {
                setTempMonth(month.value);
              }}
            >
              <Text
                style={[
                  globalStyles.modalOptionText,
                  tempMonth === month.value && globalStyles.modalOptionTextSelected,
                  tempMonth === month.value && { fontSize: 18, fontWeight: '800' }, // 👈 destaque
                ]}
              >
                {month.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* SCROLL DE ANOS */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={globalStyles.modalScroll}
          ref={(ref) => {
            if (ref && tempYear) {
              setTimeout(() => {
                const index = years.findIndex((y) => y === tempYear);
                if (index >= 0) ref.scrollTo({ y: index * 45 - 90, animated: false });
              }, 10);
            }
          }}
        >
          {years.map((year) => (
            <TouchableOpacity
              key={year}
              style={[
                globalStyles.modalOption,
                tempYear === year && globalStyles.modalOptionSelected,
              ]}
              onPress={() => {
                setTempYear(year);
              }}
            >
              <Text
                style={[
                  globalStyles.modalOptionText,
                  tempYear === year && globalStyles.modalOptionTextSelected,
                  tempYear === year && { fontSize: 18, fontWeight: '800' }, // 👈 destaque
                ]}
              >
                {year}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Botões confirm/cancel */}
      <View style={globalStyles.modalButtonsRow}>
        <TouchableOpacity
          onPress={() => {
            setTempMonth(selectedMonth);
            setTempYear(selectedYear);
            setModalVisible(false);
          }}
          style={globalStyles.modalCancelBtn}
        >
          <Text style={globalStyles.modalCancelText}>Cancelar</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleConfirm} style={globalStyles.modalConfirmBtn}>
          <Text style={globalStyles.modalConfirmText}>Confirmar</Text>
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
