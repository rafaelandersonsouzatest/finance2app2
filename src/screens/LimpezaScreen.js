import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO } from '../utils/formatarData';
import { normalizarTexto } from '../utils/mercado';
import {
  COMODOS_SUGERIDOS,
  novoComodo,
  comodoInteiroFeito,
  tudoFeitoHoje,
  ultimaVezDoComodo,
  textoUltimaVez,
} from '../utils/limpeza';
import { useLimpeza } from '../hooks/useLimpeza';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import NomeModal from '../components/NomeModal';
import AlertaModal from '../components/AlertaModal';

// Módulo Limpeza e organização (2026-10-27): os cômodos da casa em cards. Tocar
// num card abre o cômodo (ComodoScreen); o ✓ do canto marca o cômodo inteiro
// como feito hoje. Regras: utils/limpeza.js; dados: hooks/useLimpeza.js.

export default function LimpezaScreen({ navigation }) {
  const { comodos, loading, criarComodo, atualizarComodo } = useLimpeza();
  const [novoVisivel, setNovoVisivel] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  // O aviso de erro só abre depois que a janela terminou de fechar (iPhone).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const hoje = normalizarParaISO(new Date());

  // Sugestões: os cômodos conhecidos que a pessoa ainda não criou.
  const jaTem = new Set(comodos.map((c) => normalizarTexto(c.nome)));
  const sugestoes = COMODOS_SUGERIDOS.map((c) => c.nome).filter((n) => !jaTem.has(normalizarTexto(n)));

  const abrirComodo = (comodoId) => {
    vibrarLeve();
    navigation.navigate('Comodo', { comodoId });
  };

  const marcarInteiro = (comodo) => {
    if (tudoFeitoHoje(comodo, hoje)) return;
    vibrarSucesso();
    atualizarComodo(comodo.id, comodoInteiroFeito(comodo, hoje)).catch(() =>
      setErro('Não foi possível marcar o cômodo. Confira a internet e tente de novo.')
    );
  };

  const criar = async (nome) => {
    setSalvando(true);
    try {
      const id = await criarComodo(novoComodo(nome));
      setNovoVisivel(false);
      navigation.navigate('Comodo', { comodoId: id });
    } catch (e) {
      console.error('Erro ao criar cômodo:', e);
      setNovoVisivel(false);
      abrirDepoisDeFechar(() => setErro('Não foi possível criar o cômodo. Confira a internet e tente de novo.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Text style={globalStyles.inicioSecaoTitulo}>Cômodos e áreas da casa</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : comodos.length === 0 ? (
          <View style={globalStyles.emptyContainer}>
            <MaterialCommunityIcons name="broom" size={48} color={colors.textSecondary} />
            <Text style={globalStyles.noDataText}>Nenhum cômodo ainda</Text>
            <Text style={globalStyles.emptySubtext}>
              Crie os cômodos da casa e, dentro de cada um, o que limpar ou organizar. Marque quando fizer e veja há quanto
              tempo foi a última vez.
            </Text>
          </View>
        ) : (
          <View style={globalStyles.moduleGrid}>
            {comodos.map((comodo) => {
              const feito = tudoFeitoHoje(comodo, hoje);
              const tarefas = comodo.tarefas?.length || 0;
              return (
                <TouchableOpacity
                  key={comodo.id}
                  style={globalStyles.moduleCard}
                  onPress={() => abrirComodo(comodo.id)}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons name={comodo.icone || 'home-outline'} size={28} color={colors.primary} />
                  <Text style={globalStyles.moduleCardTitle}>{comodo.nome}</Text>
                  <Text style={globalStyles.moduleCardResumo}>
                    {tarefas === 1 ? '1 tarefa' : `${tarefas} tarefas`}
                  </Text>
                  <Text style={[globalStyles.moduleCardResumo, feito && globalStyles.textPositive]}>
                    {textoUltimaVez(ultimaVezDoComodo(comodo), hoje)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => marcarInteiro(comodo)}
                    disabled={feito}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    style={{ position: 'absolute', top: 12, right: 12 }}
                    accessibilityLabel={feito ? `${comodo.nome}: tudo feito hoje` : `Marcar ${comodo.nome} inteiro como feito`}
                  >
                    <MaterialCommunityIcons
                      name={feito ? 'check-circle' : 'checkbox-blank-circle-outline'}
                      size={28}
                      color={feito ? colors.balance : colors.textSecondary}
                    />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={() => setNovoVisivel(true)}>
          <MaterialCommunityIcons name="plus" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
          <Text style={globalStyles.saveButtonText}>Novo cômodo</Text>
        </TouchableOpacity>
      </ScrollView>

      <NomeModal
        visivel={novoVisivel}
        titulo="Novo cômodo"
        rotulo="Nome do cômodo ou área"
        placeholder="Ex: Cozinha"
        sugestoes={sugestoes}
        textoBotao="Criar cômodo"
        ocupado={salvando}
        aoSalvar={criar}
        aoFechar={() => setNovoVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />
    </SafeAreaView>
  );
}
