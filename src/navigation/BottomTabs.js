import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import EntradasScreen from '../screens/EntradasScreen';
import GastosScreen from '../screens/GastosScreen';
import EmprestimosScreen from '../screens/EmprestimosScreen';
import CartoesScreen from '../screens/CartoesScreen';
import InvestimentosScreen from '../screens/InvestimentosScreen';
import ResumoMensal from '../screens/ResumoMensal';
import CustomTabBar from '../components/CustomTabBar';
import SaidasScreen from '../screens/SaidasScreen';
import { TelaProtegida } from '../components/ProtecaoDeErro';

const Tab = createBottomTabNavigator();

export default function BottomTabs() {
  return (
    <Tab.Navigator
      // Cada aba com a sua rede de proteção contra erros (ProtecaoDeErro.js):
      // se uma aba falhar, a barra de abas continua funcionando.
      screenLayout={(props) => <TelaProtegida {...props} />}
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen 
        name="Resumo" 
        component={ResumoMensal}
        options={{
          tabBarLabel: 'Resumo',
          tabBarIcon: 'analytics-outline',
        }}
      />
      <Tab.Screen 
        name="Entradas" 
        component={EntradasScreen}
        options={{
          tabBarLabel: 'Entradas',
          tabBarIcon: 'cash-outline',
        }}
      />
<Tab.Screen 
        name="Saídas" 
        component={SaidasScreen}
        options={{
          tabBarLabel: 'Saídas',
          tabBarIcon: 'arrow-up-circle-outline', 
        }}
      />   
      <Tab.Screen 
        name="Investimentos" 
        component={InvestimentosScreen}
        options={{
          tabBarLabel: 'Metas',
          tabBarIcon: 'piggy-bank-outline',
          tabBarIconMaterial: true,
        }}
      />
      {/* <Tab.Screen 
        name="Cartão" 
        component={CartoesScreen}
        options={{
          tabBarLabel: 'Cartões',
          tabBarIcon: 'card-outline',
        }}
      /> */}
      {/* Membros e Alterar Senha deixaram de ser abas — agora vivem no
          Menu do Usuário/Configurações (ver src/navigation/MainStack.js e
          ARQUITETURA.md seção 11). */}
    </Tab.Navigator>
  );
}
