// src/navigation/MainStack.js
// Envolve o BottomTabs existente + as telas de categoria do Menu do
// Usuário/Configurações (ver ARQUITETURA.md seção 11). Um Stack (não telas
// dentro do bottom sheet) porque Conta/Membros vão crescer em conteúdo e
// ganham botão de voltar e gesto nativo de graça.
import { View, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve } from '../utils/haptics';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BottomTabs from './BottomTabs';
import InicioScreen from '../screens/InicioScreen';
import ContaScreen from '../screens/ContaScreen';
import AlterarSenhaScreen from '../screens/AlterarSenhaScreen';
import FinanceiroScreen from '../screens/FinanceiroScreen';
import MembrosScreen from '../screens/MembrosScreen';
import ConexoesScreen from '../screens/ConexoesScreen';
import GerenciarCartoesScreen from '../screens/GerenciarCartoesScreen';
import PlanejamentoFinanceiroScreen from '../screens/PlanejamentoFinanceiroScreen';
import CategoriasScreen from '../screens/CategoriasScreen';
import AparenciaScreen from '../screens/AparenciaScreen';
import NotificacoesScreen from '../screens/NotificacoesScreen';
import SobreScreen from '../screens/SobreScreen';
import AgendaFinanceiraScreen from '../screens/AgendaFinanceiraScreen';
import CentralAvisosScreen from '../screens/CentralAvisosScreen';
import MercadoScreen from '../screens/MercadoScreen';
import ListaComprasScreen from '../screens/ListaComprasScreen';
import LimpezaScreen from '../screens/LimpezaScreen';
import ComodoScreen from '../screens/ComodoScreen';
import AgendaLimpezaScreen from '../screens/AgendaLimpezaScreen';
import MalasScreen from '../screens/MalasScreen';
import MalaScreen from '../screens/MalaScreen';
import HabitosScreen from '../screens/HabitosScreen';
import HabitoScreen from '../screens/HabitoScreen';
import JejumScreen from '../screens/JejumScreen';
import SaudeScreen from '../screens/SaudeScreen';
import MembroSaudeScreen from '../screens/MembroSaudeScreen';
import ConfigurarSaudeScreen from '../screens/ConfigurarSaudeScreen';
import AgendaSaudeScreen from '../screens/AgendaSaudeScreen';
import MostrarFichaScreen from '../screens/MostrarFichaScreen';
import MedidasSaudeScreen from '../screens/MedidasSaudeScreen';
import DesenvolvimentoScreen from '../screens/DesenvolvimentoScreen';
import GestacaoScreen from '../screens/GestacaoScreen';
import GestacaoPreNatalScreen from '../screens/GestacaoPreNatalScreen';
import GestacaoUltrassonsScreen from '../screens/GestacaoUltrassonsScreen';
import GestacaoGestanteScreen from '../screens/GestacaoGestanteScreen';
import GestacaoFerramentasScreen from '../screens/GestacaoFerramentasScreen';
import GestacaoGuiaScreen from '../screens/GestacaoGuiaScreen';
import SeloTestador from '../components/SeloTestador';
import { colors } from '../styles/colors';
import { TelaProtegida } from '../components/ProtecaoDeErro';

const Stack = createNativeStackNavigator();

export default function MainStack() {
  return (
    <Stack.Navigator
      // Cada tela com a sua rede de proteção contra erros (ProtecaoDeErro.js).
      screenLayout={(props) => <TelaProtegida {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.cardBackground },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      {/* Tela inicial com os módulos (1ª da pilha = onde o app abre).
          "Tabs" é o módulo Finanças — o nome ficou para não quebrar os
          atalhos que já navegam para ele. */}
      <Stack.Screen
        name="Inicio"
        component={InicioScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Tabs"
        component={BottomTabs}
        options={{ headerShown: false }}
      />
      {/* Título "Agenda" (não mais "Agenda Financeira"): vai receber itens de
          outros módulos também (decisão do usuário, 2026-10-21). O nome
          interno da rota ficou, para não quebrar os atalhos que já usam. */}
      <Stack.Screen
        name="AgendaFinanceira"
        component={AgendaFinanceiraScreen}
        options={{ title: 'Agenda' }}
      />
      <Stack.Screen
        name="CentralAvisos"
        component={CentralAvisosScreen}
        options={{ title: 'Central de Avisos' }}
      />
      {/* Módulo Mercado (2026-10-26): listas de compras. */}
      <Stack.Screen
        name="Mercado"
        component={MercadoScreen}
        options={{ title: 'Mercado', headerRight: () => <SeloTestador recurso="mercado" /> }}
      />
      <Stack.Screen name="ListaCompras" component={ListaComprasScreen} options={{ title: 'Lista' }} />
      {/* Módulo Limpeza e organização (2026-10-27): cômodos e tarefas. */}
      <Stack.Screen
        name="Limpeza"
        component={LimpezaScreen}
        options={({ navigation }) => ({
          title: 'Limpeza e organização',
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <SeloTestador recurso="limpeza" />
              {/* Calendário da limpeza: mesmo botão do 📅 da Agenda de Finanças
                  (CabecalhoUsuario — quadrado com bordinha, ícone 16). */}
              <TouchableOpacity
                onPress={() => {
                  vibrarLeve();
                  navigation.navigate('AgendaLimpeza');
                }}
                style={globalStyles.cabecalhoBotao}
                accessibilityLabel="Calendário da limpeza"
              >
                <MaterialCommunityIcons name="calendar-month-outline" size={16} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          ),
        })}
      />
      <Stack.Screen name="Comodo" component={ComodoScreen} options={{ title: 'Cômodo' }} />
      <Stack.Screen name="AgendaLimpeza" component={AgendaLimpezaScreen} options={{ title: 'Calendário da limpeza' }} />
      {/* Módulo Malas (2026-10-27): o que levar em cada viagem. */}
      <Stack.Screen
        name="Malas"
        component={MalasScreen}
        options={{ title: 'Malas', headerRight: () => <SeloTestador recurso="malas" /> }}
      />
      <Stack.Screen name="Mala" component={MalaScreen} options={{ title: 'Mala' }} />
      {/* Módulo Hábitos (1.24.0): semana, roda do mês e detalhe de cada hábito. */}
      <Stack.Screen name="Habitos" component={HabitosScreen} options={{ title: 'Hábitos' }} />
      <Stack.Screen name="Habito" component={HabitoScreen} options={({ route }) => ({ title: route.params?.nome || 'Hábito' })} />
      <Stack.Screen name="Jejum" component={JejumScreen} options={{ title: 'Jejum' }} />
      {/* Módulo Saúde (2026-11-25): consultas e exames de cada membro. */}
      <Stack.Screen
        name="Saude"
        component={SaudeScreen}
        options={({ navigation }) => ({
          title: 'Saúde',
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <SeloTestador recurso="saude" />
              {/* Calendário da saúde (1b): mesmo botão do 📅 da Limpeza. */}
              <TouchableOpacity
                onPress={() => {
                  vibrarLeve();
                  navigation.navigate('AgendaSaude');
                }}
                style={globalStyles.cabecalhoBotao}
                accessibilityLabel="Calendário da saúde"
              >
                <MaterialCommunityIcons name="calendar-month-outline" size={16} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          ),
        })}
      />
      <Stack.Screen name="MembroSaude" component={MembroSaudeScreen} options={{ title: 'Saúde' }} />
      <Stack.Screen name="AgendaSaude" component={AgendaSaudeScreen} options={{ title: 'Calendário da saúde' }} />
      <Stack.Screen name="MostrarFicha" component={MostrarFichaScreen} options={{ title: 'Ficha de saúde' }} />
      <Stack.Screen name="MedidasSaude" component={MedidasSaudeScreen} options={{ title: 'Medidas' }} />
      {/* Marcos do desenvolvimento da Caderneta da Criança (1.20.15) — abre pela Ficha */}
      <Stack.Screen name="DesenvolvimentoSaude" component={DesenvolvimentoScreen} options={{ title: 'Desenvolvimento' }} />
      <Stack.Screen name="ConfigurarSaude" component={ConfigurarSaudeScreen} options={{ title: 'Configurar módulo Saúde' }} />
      {/* Módulo Gestação (1.20.0): semana a semana, pré-natal, ultrassons, a gestante, ferramentas e dúvidas. */}
      <Stack.Screen
        name="Gestacao"
        component={GestacaoScreen}
        options={{ title: 'Gestação', headerRight: () => <SeloTestador recurso="gestacao" /> }}
      />
      <Stack.Screen name="GestacaoPreNatal" component={GestacaoPreNatalScreen} options={{ title: 'Pré-natal' }} />
      <Stack.Screen name="GestacaoUltrassons" component={GestacaoUltrassonsScreen} options={{ title: 'Ultrassons' }} />
      <Stack.Screen name="GestacaoGestante" component={GestacaoGestanteScreen} options={{ title: 'Peso e pressão' }} />
      <Stack.Screen name="GestacaoFerramentas" component={GestacaoFerramentasScreen} options={{ title: 'Ferramentas' }} />
      <Stack.Screen name="GestacaoGuia" component={GestacaoGuiaScreen} options={{ title: 'Dúvidas e dicas' }} />
      <Stack.Screen name="Conta" component={ContaScreen} options={{ title: 'Conta' }} />
      <Stack.Screen
        name="AlterarSenha"
        component={AlterarSenhaScreen}
        options={{ title: 'Alterar Senha' }}
      />
      <Stack.Screen name="Financeiro" component={FinanceiroScreen} options={{ title: 'Financeiro' }} />
      <Stack.Screen name="Membros" component={MembrosScreen} options={{ title: 'Membros' }} />
      <Stack.Screen name="Conexoes" component={ConexoesScreen} options={{ title: 'Conexões' }} />
      <Stack.Screen name="GerenciarCartoes" component={GerenciarCartoesScreen} options={{ title: 'Cartões' }} />
      <Stack.Screen
        name="PlanejamentoFinanceiro"
        component={PlanejamentoFinanceiroScreen}
        options={{ title: 'Planejamento Financeiro' }}
      />
      <Stack.Screen name="Categorias" component={CategoriasScreen} options={{ title: 'Categorias' }} />
      <Stack.Screen name="Aparencia" component={AparenciaScreen} options={{ title: 'Aparência' }} />
      <Stack.Screen name="Notificacoes" component={NotificacoesScreen} options={{ title: 'Notificações' }} />
      <Stack.Screen name="Sobre" component={SobreScreen} options={{ title: 'Sobre' }} />
    </Stack.Navigator>
  );
}
