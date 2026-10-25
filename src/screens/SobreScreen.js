import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { CHANGELOG } from '../config/changelog';
import { useAuth } from '../auth/useAuth';

export default function SobreScreen() {
  const { profile } = useAuth();
  // Só no modo de desenvolvimento: provoca um erro de desenho para testar a
  // rede de proteção (ProtecaoDeErro.js). Não aparece para o usuário.
  const [simularErro, setSimularErro] = useState(false);
  if (__DEV__ && simularErro) throw new Error('Erro simulado (teste da rede de proteção)');

  const nomeApp = Constants.expoConfig?.name || 'Financeiro';
  // Número de publicação (changelog.js) — a versão interna do app.json só muda
  // em build novo; ver o comentário no topo de changelog.js.
  const versao = CHANGELOG[0]?.versao || Constants.expoConfig?.version || '—';

  // Updates.createdAt só existe quando o app já baixou uma atualização OTA
  // (fica null no Expo Go e na primeira abertura de um APK recém-instalado,
  // que ainda está rodando o bundle embutido no build).
  const ultimaAtualizacao = Updates.createdAt
    ? Updates.createdAt.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <ScrollView style={globalStyles.container} contentContainerStyle={{ padding: 24, alignItems: 'center' }}>
      <Image
        source={require('../../assets/icon.png')}
        style={{ width: 72, height: 72, borderRadius: 16, marginTop: 24, marginBottom: 16 }}
      />
      <Text style={globalStyles.headerTitle}>{nomeApp}</Text>
      <Text style={globalStyles.helperText}>
        Versão {versao}
      </Text>
      {/* Confirma que o `testador` (ligado no console do Firebase) chegou ao
          app — ver src/config/recursosEmTeste.js */}
      {profile?.testador === true && (
        <Text style={[globalStyles.helperText, globalStyles.textAccent]}>🧪 Modo testador ligado</Text>
      )}
      <Text style={{ color: colors.textSecondary, marginTop: 2, fontSize: 12 }}>
        {ultimaAtualizacao
          ? `Atualizado em ${ultimaAtualizacao}`
          : 'Rodando a versão original do instalador'}
      </Text>

      {/* Histórico completo, da mais nova para a mais antiga — antes só a
          última aparecia, e quem pulava uma atualização não via o que tinha
          mudado nela (2026-10-20). */}
      {CHANGELOG.length > 0 && (
        <View style={{ marginTop: 24, alignSelf: 'stretch' }}>
          <Text style={[globalStyles.headerTitle, { fontSize: 16, marginBottom: 12 }]}>
            Histórico de atualizações
          </Text>
          {CHANGELOG.map((entrada) => (
            <View key={entrada.versao} style={globalStyles.itemCard}>
              <Text style={globalStyles.itemCardTitle}>
                {/* changelog.js guarda ISO (yyyy-mm-dd); exibe dd/mm/aaaa */}
                Versão {entrada.versao} · {entrada.data.split('-').reverse().join('/')}
              </Text>
              <Text style={globalStyles.helperText}>{entrada.texto}</Text>
            </View>
          ))}
        </View>
      )}

      {/* 🔹 Futuro (ver PROJECT_STATUS.md): política de privacidade, termos de
          uso, contato. */}

      {__DEV__ && (
        <TouchableOpacity onPress={() => setSimularErro(true)} style={{ marginTop: 32 }}>
          <Text style={globalStyles.linkText}>Simular erro (só no desenvolvimento)</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}
