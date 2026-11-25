import { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { normalizarParaISO } from '../utils/formatarData';
import { separarProximosEHistorico, deMembrosExistentes, resumoDoMembro } from '../utils/saude';
import { useMembros } from '../hooks/useMembros';
import { useConsultasExames } from '../hooks/useConsultasExames';
import AvatarRenderer from '../components/AvatarRenderer';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';

// Módulo Saúde (2026-11-25, entrega 1: consultas e exames). Em cima, os
// próximos de todos os membros; embaixo, um card por membro (abre a
// MembroSaudeScreen) e "Cadastrar membro" (leva à tela de Membros).
// Regras: utils/saude.js; dados: hooks/useConsultasExames.js.

// Quantos próximos mostrar aqui (o resto fica na tela de cada membro).
const MAXIMO_PROXIMOS = 5;

export default function SaudeScreen({ navigation }) {
  const { membros, loading: carregandoMembros } = useMembros();
  const { itens, loading } = useConsultasExames();
  const hoje = normalizarParaISO(new Date());
  const existentes = useMemo(() => deMembrosExistentes(itens, membros), [itens, membros]);
  const { proximos } = useMemo(() => separarProximosEHistorico(existentes, hoje), [existentes, hoje]);
  const nomeDe = (membroId) => membros.find((m) => m.id === membroId)?.nome;

  const abrirMembro = (membroId, abrirItemId) => {
    vibrarLeve();
    navigation.navigate('MembroSaude', { membroId, abrirItemId });
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Text style={globalStyles.inicioSecaoTitulo}>Próximos</Text>
        {loading || carregandoMembros ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : proximos.length === 0 ? (
          <Text style={[globalStyles.emptySubtext, { marginBottom: 16 }]}>
            Nenhuma consulta ou exame marcado. Toque em alguém da família para anotar.
          </Text>
        ) : (
          <View style={{ marginBottom: 16 }}>
            {proximos.slice(0, MAXIMO_PROXIMOS).map((item) => (
              <LinhaConsultaExame
                key={item.id}
                item={item}
                hoje={hoje}
                nomeMembro={nomeDe(item.membroId)}
                aoTocar={() => abrirMembro(item.membroId, item.id)}
              />
            ))}
            {proximos.length > MAXIMO_PROXIMOS && (
              <Text style={globalStyles.listItemSubtitle}>
                {proximos.length - MAXIMO_PROXIMOS === 1
                  ? 'E mais 1 na tela de cada um.'
                  : `E mais ${proximos.length - MAXIMO_PROXIMOS} na tela de cada um.`}
              </Text>
            )}
          </View>
        )}

        <Text style={globalStyles.inicioSecaoTitulo}>Família</Text>
        <View style={globalStyles.moduleGrid}>
          {membros.map((membro) => (
            <TouchableOpacity
              key={membro.id}
              style={globalStyles.moduleCard}
              onPress={() => abrirMembro(membro.id)}
              activeOpacity={0.8}
            >
              <AvatarRenderer avatar={membro.avatar} nome={membro.nome} tamanho={44} />
              <Text style={globalStyles.moduleCardTitle} numberOfLines={1}>
                {membro.nome}
              </Text>
              <Text style={globalStyles.moduleCardResumo} numberOfLines={2}>
                {resumoDoMembro(existentes, membro.id, hoje)}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[globalStyles.moduleCard, globalStyles.moduleCardEmBreve]}
            onPress={() => {
              vibrarLeve();
              navigation.navigate('Membros');
            }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="account-plus-outline" size={28} color={colors.primary} />
            <Text style={globalStyles.moduleCardTitle}>Cadastrar membro</Text>
            <Text style={globalStyles.moduleCardResumo}>Quem mais da família</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
