import { ScrollView, View, Text, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { normalizarParaISO } from '../utils/formatarData';
import { useMembros } from '../hooks/useMembros';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { medidasDoMembro } from '../utils/saude';
import { useRemedios } from '../hooks/useRemedios';
import { estaNaLista } from '../utils/remedios';
import ResumoFicha from '../components/saude/ResumoFicha';

// "Mostrar ficha" (1.19.1): a ficha de saúde em letra grande, para mostrar
// a um médico ou no pronto-socorro. Só leitura; editar é na aba Ficha.
export default function MostrarFichaScreen({ route }) {
  const { membroId } = route.params || {};
  const { membros, loading } = useMembros();
  const { fichaDe } = useFichasSaude();
  const { itens } = useConsultasExames();
  const { doMembro } = useRemedios();
  const membro = membros.find((m) => m.id === membroId);

  if (!membro) {
    return (
      <View style={globalStyles.loadingContainer}>
        {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={globalStyles.noDataText}>Membro não encontrado</Text>}
      </View>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <ResumoFicha
          membro={membro}
          ficha={fichaDe(membroId)}
          hoje={normalizarParaISO(new Date())}
          ultimaMedida={medidasDoMembro(itens, membroId, fichaDe(membroId))[0]}
          remediosEmUso={doMembro(membroId).filter((r) => estaNaLista(r, new Date()))}
          grande
        />
      </ScrollView>
    </SafeAreaView>
  );
}
