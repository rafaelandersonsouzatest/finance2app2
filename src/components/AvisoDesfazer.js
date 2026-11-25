import { Text, TouchableOpacity } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { globalStyles } from '../styles/globalStyles';

// Faixa no rodapé da tela com um texto e "Desfazer" (hooks/useAvisoDesfazer.js);
// sem `aoDesfazer`, só o texto.
// Só existe na árvore enquanto há aviso (sai com animação, sem ficar montada
// invisível por cima dos toques). Desenhar por último na tela, fora da rolagem.
export default function AvisoDesfazer({ aviso, aoFechar }) {
  const insets = useSafeAreaInsets();
  if (!aviso) return null;

  const desfazer = () => {
    aoFechar();
    aviso.aoDesfazer();
  };

  return (
    <Animated.View
      key={aviso.id}
      entering={FadeInDown.duration(200)}
      exiting={FadeOutDown.duration(150)}
      style={[globalStyles.avisoDesfazer, { position: 'absolute', left: 16, right: 16, bottom: 16 + insets.bottom }]}
      accessibilityLiveRegion="polite"
    >
      <Text style={globalStyles.avisoDesfazerTexto} numberOfLines={2}>
        {aviso.texto}
      </Text>
      {/* Sem `aoDesfazer`, é só um aviso (ex.: "Atualizado também em Finanças"). */}
      {!!aviso.aoDesfazer && (
        <TouchableOpacity onPress={desfazer} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={{ marginLeft: 16 }}>
          <Text style={globalStyles.avisoDesfazerAcao}>Desfazer</Text>
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}
