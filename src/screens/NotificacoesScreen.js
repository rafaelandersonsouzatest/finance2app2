import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Switch, TouchableOpacity, Linking, AppState, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import {
  lembretesLigados,
  definirLembretesLigados,
  situacaoDaPermissao,
  pedirPermissao,
} from '../services/notificacoes';
import { HORA_VESPERA, HORAS_ANTES, HORA_DIA_SEM_HORA } from '../utils/lembretes';

// Menu → Notificações (1.22.0). Uma chave só, sem escolher antecedência
// (decisão do usuário: poucas configurações). A chave e a permissão são
// deste celular. Regras dos avisos: utils/lembretes.js.
export default function NotificacoesScreen() {
  const [ligados, setLigados] = useState(true);
  const [permissao, setPermissao] = useState(null);

  const atualizar = useCallback(async () => {
    setLigados(await lembretesLigados());
    setPermissao(await situacaoDaPermissao());
  }, []);

  // Volta dos ajustes do celular: confere de novo a permissão.
  useFocusEffect(
    useCallback(() => {
      atualizar();
    }, [atualizar])
  );
  useEffect(() => {
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') atualizar();
    });
    return () => app.remove();
  }, [atualizar]);

  const mudarChave = async (valor) => {
    setLigados(valor);
    await definirLembretesLigados(valor);
    if (valor && permissao === 'nuncaPediu') {
      await pedirPermissao();
      atualizar();
    }
  };

  const permitir = async () => {
    await pedirPermissao();
    atualizar();
  };

  if (permissao === 'indisponivel') {
    return (
      <View style={[globalStyles.container, { padding: 16 }]}>
        <Text style={globalStyles.helperText}>Os lembretes chegam só no aplicativo do celular.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={globalStyles.container} contentContainerStyle={{ padding: 16 }}>
      <View style={globalStyles.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons name="bell-ring-outline" size={22} color={colors.primary} style={{ marginRight: 10 }} />
          <Text style={[globalStyles.notificacoesTitulo, { flex: 1 }]}>Lembretes de consultas e exames</Text>
          <Switch
            value={ligados}
            onValueChange={mudarChave}
            trackColor={{ false: colors.surface, true: colors.primary }}
            thumbColor={colors.textOnColor}
          />
        </View>
        <Text style={globalStyles.helperText}>
          Na véspera às {HORA_VESPERA}h e {HORAS_ANTES} horas antes. Sem hora marcada: na véspera e no dia às{' '}
          {HORA_DIA_SEM_HORA}h.
        </Text>

        {ligados && permissao === 'negada' && (
          <>
            <Text style={globalStyles.notificacoesAviso}>
              As notificações deste app estão bloqueadas no celular. Libere nos ajustes para os lembretes chegarem.
            </Text>
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 12, paddingVertical: 10 }]}
              onPress={() => Linking.openSettings()}
            >
              <Text style={globalStyles.botaoContornoTexto}>Abrir ajustes</Text>
            </TouchableOpacity>
          </>
        )}
        {ligados && permissao === 'nuncaPediu' && (
          <TouchableOpacity style={[globalStyles.botaoContorno, { marginTop: 12, paddingVertical: 10 }]} onPress={permitir}>
            <Text style={globalStyles.botaoContornoTexto}>Permitir notificações</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={globalStyles.label}>Em breve</Text>
      {['Vacinas', 'Remédios com horário', 'Contas e parcelas vencendo'].map((item) => (
        <View key={item} style={[globalStyles.listItem, { justifyContent: 'flex-start' }]}>
          <MaterialCommunityIcons name="clock-outline" size={18} color={colors.textSecondary} style={{ marginRight: 10 }} />
          <Text style={globalStyles.listItemTitle}>{item}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
