import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import CabecalhoUsuario from '../components/CabecalhoUsuario';

// Tela inicial ("casa") do app de organização pessoal com módulos (ROADMAP.md,
// 2026-10-20): Finanças é o primeiro módulo; os outros aparecem como "Em
// breve", sem nome por enquanto (decisão do usuário). Planejados: hábitos,
// crianças (vacinas, consultas), lista de tarefas, compras — um card "Em
// breve" para cada.
const MODULOS_EM_BREVE = 4;

export default function InicioScreen({ navigation }) {
  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <View style={[globalStyles.header, { flexDirection: 'column', alignItems: 'stretch' }]}>
          <CabecalhoUsuario mostrarAgenda={false} />
        </View>

        {/* A saudação "Olá, Nome" já está no cabeçalho. */}
        <Text style={[globalStyles.headerTitle, { marginTop: 12, marginBottom: 24 }]}>
          O que vamos organizar hoje?
        </Text>

        <View style={globalStyles.moduleGrid}>
          <TouchableOpacity
            style={[globalStyles.moduleCard, globalStyles.moduleCardFeatured]}
            onPress={() => {
              vibrarLeve();
              navigation.navigate('Tabs');
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="wallet-outline" size={32} color={colors.primary} />
            <Text style={globalStyles.moduleCardTitle}>Finanças</Text>
          </TouchableOpacity>

          {Array.from({ length: MODULOS_EM_BREVE }, (_, i) => (
            <View
              key={`em-breve-${i}`}
              style={[globalStyles.moduleCard, globalStyles.moduleCardSoon]}
              accessibilityLabel="Módulo em breve"
            >
              <MaterialCommunityIcons name="clock-outline" size={28} color={colors.textSecondary} />
              <Text style={globalStyles.moduleCardSoonText}>Em breve</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
