import { Modal, View, Text, TouchableOpacity, StyleSheet, TouchableWithoutFeedback } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/colors';

// Ícone/cor padrão por `tipo` (quem passa `icone`/`corIcone` explícitos manda).
// Sem `tipo` ou com outro valor, continua o alerta de sempre.
const PADRAO_POR_TIPO = {
  success: { icone: 'check-circle-outline', corIcone: colors.success },
};

export default function AlertaModal({
  visible,
  onClose,
  titulo = 'Atenção',
  mensagem = 'Ocorreu um erro inesperado.',
  tipo,
  icone = PADRAO_POR_TIPO[tipo]?.icone ?? 'alert-circle-outline',
  corIcone = PADRAO_POR_TIPO[tipo]?.corIcone ?? colors.expense,
  // ✨ LÓGICA DE BOTÕES CORRIGIDA E RESTAURADA
  // A prop 'botoes' continua existindo para múltiplos botões
  botoes,
  // A prop 'textoBotao' volta a funcionar para o caso simples
  textoBotao = 'Entendi',
}) {
  if (!visible) {
    return null;
  }

  // Determina se deve usar a lógica de múltiplos botões ou o botão único padrão
  const temBotoesCustomizados = botoes && botoes.length > 0;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.container}>
              <View style={styles.iconContainer}>
                <MaterialCommunityIcons name={icone} size={48} color={corIcone} />
              </View>

              <Text style={styles.titulo}>{titulo}</Text>
              <Text style={styles.mensagem}>{mensagem}</Text>

              {/* Renderização condicional: ou múltiplos botões, ou o botão único */}
              {temBotoesCustomizados ? (
                <View style={styles.botoesContainer}>
                  {botoes.map((botao, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.botao,
                        botao.style === 'destructive' ? styles.botaoDestructive : styles.botaoPrimary,
                        botoes.length > 1 && { flex: 1 }
                      ]}
                      onPress={botao.onPress}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.textoBotao}>{botao.texto}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.botao, styles.botaoPrimary]}
                  onPress={onClose}
                  activeOpacity={0.7}
                >
                  <Text style={styles.textoBotao}>{textoBotao}</Text>
                </TouchableOpacity>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// Estilos com as classes para os botões
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  container: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.cardBackground,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  iconContainer: {
    marginBottom: 16,
  },
  titulo: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  mensagem: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  botoesContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  botao: {
    minHeight: 54, // ✅ altura consistente, mesmo quando quebra linha
    paddingHorizontal: 10,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    flex: 1, // ✅ mantém botões do mesmo tamanho lado a lado
  },
  botaoPrimary: {
    backgroundColor: colors.primary,
  },
  botaoDestructive: {
    backgroundColor: colors.error,
  },
  textoBotao: {
    color: colors.textOnColor,
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center', // ✅ garante centralização horizontal
    textAlignVertical: 'center', // ✅ melhora no Android
    lineHeight: 20, // ✅ evita desalinhamento em textos longos
    flexShrink: 1, // ✅ evita quebra forçada que empurra o botão
    width: '100%', // ✅ centraliza mesmo em textos de 2 linhas
  },
});
