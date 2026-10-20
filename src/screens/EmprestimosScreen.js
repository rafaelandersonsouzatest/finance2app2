import { View } from 'react-native';
import ListItemEmprestimo from '../components/ListItemEmprestimo';

// =========================================================
// 🔹 Componente de apresentação pura — não busca dados nem é dono de nenhum
// modal (histórico, antecipação, exclusão). Renderizado só por
// SaidasScreen.js, que é hoje a única fonte de verdade de dados/ações (ver
// ARQUITETURA.md seção 19, Sprint de Saneamento). `onDeleteItem` aciona o
// mesmo mecanismo único de exclusão usado por ModalEdicao (ver
// ARQUITETURA.md seção 20) — o ícone de excluir na linha agora funciona.
// =========================================================
export default function EmprestimosScreen({
  emprestimos = [],
  onPressItem,
  onToggleStatus,
  onDeleteItem,
  onAdiantarParcelas,
  onHistoryPress,
}) {
  // Já vem ordenado de useEmprestimos (vencimento → nome, utils/ordenarLancamentos.js).
  return (
    <View style={{ flex: 1 }}>
      {emprestimos.map((item) => (
        <ListItemEmprestimo
          key={item.id}
          item={item}
          onPressItem={() => onPressItem?.(item)}
          onToggleStatus={() => onToggleStatus?.(item.id)}
          onAdiantarParcelas={onAdiantarParcelas}
          onDelete={() => onDeleteItem?.(item)}
          onHistoryPress={() => onHistoryPress?.(item)}
        />
      ))}
    </View>
  );
}
