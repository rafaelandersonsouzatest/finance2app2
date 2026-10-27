import { useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import JanelaModal from '../JanelaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';

// Leitor de código de barras do Mercado (expo-camera, no APK desde a 1.12.0).
// Lê os códigos de produto (EAN/UPC) e devolve o número em `aoLer`; quem
// chama procura o produto. Pede a permissão da câmera na primeira vez.
const TIPOS = ['ean13', 'ean8', 'upc_a', 'upc_e'];

export default function LeitorCodigoModal({ visivel, aoLer, aoFechar, onDismiss }) {
  const insets = useSafeAreaInsets();
  const [permissao, pedirPermissao] = useCameraPermissions();
  // A câmera avisa o mesmo código várias vezes por segundo: só vale o primeiro.
  const leu = useRef(false);

  useEffect(() => {
    if (!visivel) return;
    leu.current = false;
    if (permissao && !permissao.granted && permissao.canAskAgain) pedirPermissao();
  }, [visivel, permissao?.granted]);

  const aoEscanear = ({ data }) => {
    if (leu.current || !data) return;
    leu.current = true;
    aoLer(data);
  };

  let conteudo;
  if (!permissao) {
    conteudo = <ActivityIndicator color={colors.primary} style={{ marginVertical: 40 }} />;
  } else if (!permissao.granted) {
    conteudo = (
      <View style={[globalStyles.emptyContainer, { paddingVertical: 32 }]}>
        <MaterialCommunityIcons name="camera-off-outline" size={48} color={colors.textSecondary} />
        <Text style={globalStyles.noDataText}>Sem acesso à câmera</Text>
        <Text style={globalStyles.emptySubtext}>
          {permissao.canAskAgain
            ? 'Permita o uso da câmera para ler o código de barras.'
            : 'Libere a câmera para o app nas configurações do celular.'}
        </Text>
        {permissao.canAskAgain && (
          <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={pedirPermissao}>
            <Text style={globalStyles.saveButtonText}>Permitir câmera</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  } else {
    conteudo = (
      <View style={[globalStyles.mercadoCameraCaixa, { height: 320, overflow: 'hidden' }]}>
        {visivel && (
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: TIPOS }}
            onBarcodeScanned={aoEscanear}
          />
        )}
      </View>
    );
  }

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={[globalStyles.modalContainer, { paddingBottom: 20 + insets.bottom }]}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Ler código de barras</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        {conteudo}
        {permissao?.granted && (
          <Text style={[globalStyles.textSecondary, globalStyles.textCenter, { marginTop: 12 }]}>
            Aponte a câmera para o código de barras do produto.
          </Text>
        )}
      </View>
    </JanelaModal>
  );
}
