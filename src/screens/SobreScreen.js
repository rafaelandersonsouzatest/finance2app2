import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { CHANGELOG } from '../config/changelog';

export default function SobreScreen() {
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

  const ultimaMudanca = CHANGELOG[0];

  return (
    <View style={[globalStyles.container, { padding: 24, alignItems: 'center' }]}>
      <Image
        source={require('../../assets/icon.png')}
        style={{ width: 72, height: 72, borderRadius: 16, marginTop: 24, marginBottom: 16 }}
      />
      <Text style={globalStyles.headerTitle}>{nomeApp}</Text>
      <Text style={globalStyles.helperText}>
        Versão {versao}
      </Text>
      <Text style={{ color: colors.textSecondary, marginTop: 2, fontSize: 12 }}>
        {ultimaAtualizacao
          ? `Atualizado em ${ultimaAtualizacao}`
          : 'Rodando a versão original do instalador'}
      </Text>

      {ultimaMudanca && (
        <View style={{ marginTop: 24, alignSelf: 'stretch' }}>
          <Text style={[globalStyles.headerTitle, { fontSize: 16 }]}>O que mudou</Text>
          <Text style={globalStyles.helperText}>
            {/* changelog.js guarda ISO (yyyy-mm-dd); exibe dd/mm/aaaa */}
            {ultimaMudanca.data.split('-').reverse().join('/')} — {ultimaMudanca.texto}
          </Text>
        </View>
      )}

      {/* 🔹 Futuro (ver PROJECT_STATUS.md): changelog completo (lista, não só
          o último item), política de privacidade, termos de uso, contato. */}

      {__DEV__ && (
        <TouchableOpacity onPress={() => setSimularErro(true)} style={{ marginTop: 32 }}>
          <Text style={globalStyles.linkText}>Simular erro (só no desenvolvimento)</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
