// Estilos dos widgets da tela inicial do Android (APK 1.20.0,
// react-native-android-widget). O widget não é desenhado pelo React Native: a
// biblioteca converte estes objetos em uma vista nativa, por isso eles não
// passam pelo StyleSheet/globalStyles. Cores sempre do `colors` (mesma regra
// do resto do app).
import { colors } from './colors';

export const estilosWidget = {
  fundo: {
    width: 'match_parent',
    height: 'match_parent',
    backgroundColor: colors.cardBackground,
    borderRadius: 18,
    padding: 10,
  },
  linhaBotoes: {
    width: 'match_parent',
    height: 'match_parent',
    flexDirection: 'row',
    flexGap: 8,
  },
  botao: {
    flex: 1,
    height: 'match_parent',
    backgroundColor: colors.surface,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  botaoTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  titulo: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  texto: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
  },
};
