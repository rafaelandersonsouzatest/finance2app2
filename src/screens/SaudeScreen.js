import { useMemo, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { normalizarParaISO } from '../utils/formatarData';
import {
  separarProximosEHistorico,
  deMembrosExistentes,
  resumoDoMembro,
  consentiuSaude,
  membrosSemFicha,
  fichaPendente,
  assinaturaPendenciasSaude,
} from '../utils/saude';
import { membrosAtivos } from '../utils/membros';
import { useAuth } from '../auth/useAuth';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useMembros } from '../hooks/useMembros';
import { useConsultasExames } from '../hooks/useConsultasExames';
import AvatarRenderer from '../components/AvatarRenderer';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';

// Módulo Saúde (2026-11-25, entrega 1: consultas e exames). Em cima, os
// próximos de todos os membros; embaixo, um card por membro (abre a
// MembroSaudeScreen) e "Cadastrar membro" (leva à tela de Membros).
// Regras: utils/saude.js; dados: hooks/useConsultasExames.js.
// Primeiro acesso (consentimento LGPD, nascimento, plano): abre sozinho a
// ConfigurarSaudeScreen uma vez ao entrar, se falta algo; se a pessoa voltar
// sem terminar, um card aqui leva de volta. Sem consentimento, nada de saúde
// aparece. Membros arquivados não aparecem.

// Quantos próximos mostrar aqui (o resto fica na tela de cada membro).
const MAXIMO_PROXIMOS = 5;

export default function SaudeScreen({ navigation }) {
  const { profile, atualizarPerfil } = useAuth();
  const { membros: todosMembros, loading: carregandoMembros } = useMembros();
  const membros = useMemo(() => membrosAtivos(todosMembros), [todosMembros]);
  const { itens, loading } = useConsultasExames();
  const { fichas, loading: carregandoFichas, fichaDe } = useFichasSaude();
  const hoje = normalizarParaISO(new Date());
  const consentiu = consentiuSaude(profile);
  const faltam = carregandoMembros || carregandoFichas ? [] : membrosSemFicha(membros, fichas);
  const precisaConfigurar = !carregandoMembros && !carregandoFichas && (!consentiu || faltam.length > 0);
  const existentes = useMemo(() => deMembrosExistentes(itens, membros), [itens, membros]);
  const { proximos } = useMemo(() => separarProximosEHistorico(existentes, hoje), [existentes, hoje]);
  const nomeDe = (membroId) => membros.find((m) => m.id === membroId)?.nome;

  // Entrou no módulo: as pendências de agora contam como vistas e a bolinha
  // do card na tela inicial some (volta só com pendência nova).
  useEffect(() => {
    if (carregandoMembros || carregandoFichas) return;
    const assinatura = assinaturaPendenciasSaude(membros, fichas, consentiu);
    if (assinatura !== (profile?.saudeAvisoVisto || '')) {
      atualizarPerfil({ saudeAvisoVisto: assinatura }).catch((e) => console.warn('Aviso da Saúde não marcado:', e?.message));
    }
  }, [carregandoMembros, carregandoFichas, membros, fichas, consentiu]);

  // Abre o primeiro acesso sozinho, uma vez por visita à tela.
  const jaAbriu = useRef(false);
  useEffect(() => {
    if (precisaConfigurar && !jaAbriu.current) {
      jaAbriu.current = true;
      navigation.navigate('ConfigurarSaude');
    }
  }, [precisaConfigurar]);

  const configurar = () => {
    vibrarLeve();
    navigation.navigate('ConfigurarSaude');
  };

  if (!carregandoMembros && !consentiu) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <View style={globalStyles.emptyContainer}>
          <MaterialCommunityIcons name="shield-lock-outline" size={48} color={colors.primary} />
          <Text style={globalStyles.noDataText}>Vamos configurar o módulo Saúde</Text>
          <Text style={[globalStyles.emptySubtext, { marginBottom: 20 }]}>
            Antes de guardar dados de saúde da família, precisamos da sua autorização (LGPD). Leva um minutinho.
          </Text>
          <TouchableOpacity style={[globalStyles.botaoPrimarioLargo, { alignSelf: 'stretch' }]} onPress={configurar}>
            <Text style={globalStyles.saveButtonText}>Começar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const abrirMembro = (membroId, abrirItemId) => {
    vibrarLeve();
    navigation.navigate('MembroSaude', { membroId, abrirItemId });
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {faltam.length > 0 && (
          <TouchableOpacity
            style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 16 }]}
            onPress={configurar}
          >
            <MaterialCommunityIcons name="account-heart-outline" size={26} color={colors.primary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.mercadoOpcaoTitulo}>Complete os dados de saúde</Text>
              <Text style={globalStyles.listItemSubtitle}>
                Nascimento e plano de {faltam.map((m) => m.nome).join(', ')}.
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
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
              {fichaPendente(fichaDe(membro.id)) && <View style={globalStyles.pontoPendenteCard} />}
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
