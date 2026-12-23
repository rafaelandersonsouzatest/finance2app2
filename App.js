// import { useEffect, useState } from 'react';
// import { GestureHandlerRootView } from 'react-native-gesture-handler';
// import { NavigationContainer } from '@react-navigation/native';
// import BottomTabs from './src/navigation/BottomTabs';
// import { DateFilterProvider } from './src/contexts/DateFilterContext';
// import { VisibilityProvider } from './src/contexts/VisibilityContext';
// import AlertaModal from './src/components/AlertaModal';

// export default function App() {
//   const [alerta, setAlerta] = useState({ visivel: false });

//   useEffect(() => {
//     global.alertaGlobal = (dados) => {
//       setAlerta({ visivel: true, ...dados });
//     };
//   }, []);

//   return (
//     <GestureHandlerRootView style={{ flex: 1 }}>
//       <VisibilityProvider>
//         <DateFilterProvider>
//           <NavigationContainer>
//             <BottomTabs />
//             <AlertaModal
//               visible={alerta.visivel}
//               onClose={() => setAlerta({ visivel: false })}
//               {...alerta}
//             />
//           </NavigationContainer>
//         </DateFilterProvider>
//       </VisibilityProvider>
//     </GestureHandlerRootView>
//   );
// }



import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainStack from "./src/navigation/MainStack";
import { navigationRef } from "./src/navigation/navigationRef";

import { DateFilterProvider } from "./src/contexts/DateFilterContext";
import { VisibilityProvider } from "./src/contexts/VisibilityContext";
import { UserMenuProvider } from "./src/contexts/UserMenuContext";
import { DivisaoDespesaProvider } from "./src/contexts/DivisaoDespesaContext";
import { MembrosProvider } from "./src/hooks/useMembros";

import AlertaModal from "./src/components/AlertaModal";
import ProtecaoDeErro from "./src/components/ProtecaoDeErro";
import AberturaAnimada from "./src/components/AberturaAnimada";
import UserMenu from "./src/components/UserMenu";
import { LembretesProvider } from "./src/contexts/LembretesContext";
import {
  AuthProvider,
  useAuth,
  LoginScreen,
  RegisterScreen,
  ForgotPasswordScreen,
  ResetPasswordScreen,
} from "./src/auth";

import { doc, setDoc } from "firebase/firestore";
import { db } from "./src/config/firebase";

import { ContaCriadaModal } from "./src/components/ContaCriadaModal";
import OnboardingScreen from "./src/auth/OnboardingScreen";

const Stack = createNativeStackNavigator();

function AppContent({ aoMontar }) {
  const { user, profile, loading, profileLoading, carregarPerfil } = useAuth();

  // Avisa a abertura animada que o app já está montado por baixo (1.20.24)
  useEffect(() => {
    aoMontar?.();
  }, []);
  const [alerta, setAlerta] = useState({ visivel: false });

  const [primeiroAcesso, setPrimeiroAcesso] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    global.alertaGlobal = (dados) => setAlerta({ visivel: true, ...dados });
  }, []);

  // Atualiza flags assim que o perfil for carregado
  useEffect(() => {
    if (!profile) return;

    setPrimeiroAcesso(profile.primeiroAcesso === true);
    setShowOnboarding(profile.jaViuOnboarding === false);
  }, [profile]);

  // Loading geral
  if (loading || profileLoading) return null;

  // ================================
  // 🔥 PRIMEIRO O MODAL
  // ================================
  if (primeiroAcesso) {
    return (
      <ContaCriadaModal
        visivel={true}
        nomeUsuario={profile?.apelido || profile?.nome || ""}

        onFechar={async () => {
          setPrimeiroAcesso(false);
          setShowOnboarding(false);

          const ref = doc(db, "users", user.uid);
          await setDoc(
            ref,
            { primeiroAcesso: false, jaViuOnboarding: true },
            { merge: true }
          );

          carregarPerfil(user.uid);
        }}

        onTutorial={async () => {
          setPrimeiroAcesso(false);
          setShowOnboarding(true);

          const ref = doc(db, "users", user.uid);
          await setDoc(
            ref,
            { primeiroAcesso: false, jaViuOnboarding: false },
            { merge: true }
          );

          carregarPerfil(user.uid);
        }}
      />
    );
  }

  // ================================
  // 🔥 DEPOIS O ONBOARDING
  // ================================
  if (showOnboarding) {
    return (
      <OnboardingScreen
        onFinish={() => {
          setShowOnboarding(false);

          const ref = doc(db, "users", user.uid);
          setDoc(ref, { jaViuOnboarding: true }, { merge: true });

          carregarPerfil(user.uid);
        }}
      />
    );
  }

  // ================================
  // 🔥 APP NORMAL
  // ================================
  return (
    <>
      <NavigationContainer ref={navigationRef}>
        {user ? (
          <UserMenuProvider>
            {/* Lembretes (1.22.0): avisos do celular + consultas de hoje/amanhã no sino */}
            <LembretesProvider>
              <MainStack />
              <UserMenu />
            </LembretesProvider>
          </UserMenuProvider>
        ) : (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
          </Stack.Navigator>
        )}
      </NavigationContainer>

      <AlertaModal
        visible={alerta.visivel}
        onClose={() => setAlerta({ visivel: false })}
        {...alerta}
      />
    </>
  );
}

export default function App() {
  // Abertura animada (1.20.24): o app só é montado quando as formas do ícone
  // terminam de encaixar — montar no meio travava a animação no celular. O
  // login e o Firebase (AuthProvider) já começam a carregar desde o início.
  // Rede de segurança: libera em 8 s mesmo que a abertura não avise.
  const [aberturaTerminou, setAberturaTerminou] = useState(false);
  const [appMontado, setAppMontado] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setAberturaTerminou(true), 8000);
    return () => clearTimeout(t);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* 🔹 Medidas de área segura (barra de status/navegação) disponíveis
          no app inteiro — antes só existiam dentro dos navegadores, e
          componentes fora deles (ex.: UserMenu, irmão do MainStack) quebravam
          ao chamar useSafeAreaInsets. */}
      <SafeAreaProvider>
        {/* 🔹 Teclado tratado pela react-native-keyboard-controller (ver
            AreaFormulario.js). App de borda a borda (Expo SDK 57): barras
            de status/navegação translúcidas também dentro dos modais, para
            o Expo Go se comportar igual ao APK. */}
        <KeyboardProvider statusBarTranslucent navigationBarTranslucent preserveEdgeToEdge>
          {/* 🔹 Rede de proteção da raiz: último recurso para erro fora de
              qualquer tela (cada tela tem a sua, via screenLayout nos
              navegadores) — aviso em tela cheia em vez de tela branca. */}
          <ProtecaoDeErro nivel="app" tela="App">
            <AuthProvider>
              <VisibilityProvider>
                <DateFilterProvider>
                  {/* Membros ouvidos uma vez só (1.25.1): acima de quem os usa
                      (divisão de despesa, lembretes, telas). */}
                  <MembrosProvider>
                    <DivisaoDespesaProvider>
                      {aberturaTerminou && <AppContent aoMontar={() => setAppMontado(true)} />}
                    </DivisaoDespesaProvider>
                  </MembrosProvider>
                </DateFilterProvider>
              </VisibilityProvider>
            </AuthProvider>
          </ProtecaoDeErro>
          {/* 🔹 Abertura animada (1.20.21): por cima de tudo enquanto o app
              carrega; depois some e sai da tela. */}
          <AberturaAnimada aoTerminar={() => setAberturaTerminou(true)} appMontado={appMontado} />
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}


// import { useEffect, useState } from "react";
// import { GestureHandlerRootView } from "react-native-gesture-handler";
// import { NavigationContainer } from "@react-navigation/native";
// import { createNativeStackNavigator } from "@react-navigation/native-stack";
// import BottomTabs from "./src/navigation/BottomTabs";
// import { DateFilterProvider } from "./src/contexts/DateFilterContext";
// import { VisibilityProvider } from "./src/contexts/VisibilityContext";
// import AlertaModal from "./src/components/AlertaModal";
// import { AuthProvider, useAuth, LoginScreen, RegisterScreen, ForgotPasswordScreen, ResetPasswordScreen } from "./src/auth";

// const Stack = createNativeStackNavigator();

// function AppContent() {
//   const { user, loading } = useAuth();
//   const [alerta, setAlerta] = useState({ visivel: false });

//   useEffect(() => {
//     global.alertaGlobal = (dados) => setAlerta({ visivel: true, ...dados });
//   }, []);

//   // 🔸 Temporariamente ignora o estado de login
//   // if (loading) return null;

//   return (
//     <>
//       <NavigationContainer>
//         {/* 🔸 Força o app a abrir direto nas rotas principais */}
//         <BottomTabs />

//         {/*
//         🔸 Código original (mantido comentado para restaurar depois)
//         {user ? (
//           <BottomTabs />
//         ) : (
//           <Stack.Navigator screenOptions={{ headerShown: false }}>
//             <Stack.Screen name="Login" component={LoginScreen} />
//             <Stack.Screen name="Register" component={RegisterScreen} />
//             <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
//             <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
//           </Stack.Navigator>
//         )}
//         */}
//       </NavigationContainer>

//       <AlertaModal
//         visible={alerta.visivel}
//         onClose={() => setAlerta({ visivel: false })}
//         {...alerta}
//       />
//     </>
//   );
// }

// export default function App() {
//   return (
//     <GestureHandlerRootView style={{ flex: 1 }}>
//       <AuthProvider>
//         <VisibilityProvider>
//           <DateFilterProvider>
//             <AppContent />
//           </DateFilterProvider>
//         </VisibilityProvider>
//       </AuthProvider>
//     </GestureHandlerRootView>
//   );
// }
