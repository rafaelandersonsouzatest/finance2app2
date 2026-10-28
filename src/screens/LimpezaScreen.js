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
import ModernTabs from '../components/ModernTabs';
import ListaTarefas from '../components/limpeza/ListaTarefas';
import DataFeitoModal from '../components/limpeza/DataFeitoModal';
import NomeModal from '../components/NomeModal';
import AlertaModal from '../components/AlertaModal';

// Módulo Limpeza e organização (2026-10-27), em duas abas:
//   - Cômodos: cards; tocar abre o cômodo (ComodoScreen); o ✓ do canto marca o
//     cômodo inteiro (toque = hoje; segurar = escolher o dia);
//   - Casa toda: tarefas que não são de um cômodo (limpar ralos, trocar
//     lâmpadas…), direto na aba.
// Regras: utils/limpeza.js; dados: hooks/useLimpeza.js.

export default function LimpezaScreen({ navigation }) {
  const { comodos, casaToda, loading, criarComodo, atualizarComodo, salvarCasaToda } = useLimpeza();
  const [aba, setAba] = useState('comodos');
  const [novoVisivel, setNovoVisivel] = useState(false);
  const [salvando, setSalvando] = useState(false);
  // Cômodo segurado no card: escolher o dia em que foi feito inteiro.
  const [dataVisivel, setDataVisivel] = useState(false);
  const [comodoDaData, setComodoDaData] = useState(null);
  const [erro, setErro] = useState(null);
  // O aviso de erro só abre depois que a janela terminou de fechar (iPhone).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const hoje = normalizarParaISO(new Date());

  // Sugestões: os cômodos conhecidos que a pessoa ainda não criou.
  const jaTem = new Set(comodos.map((c) => normalizarTexto(c.nome)));
  const sugestoes = COMODOS_SUGERIDOS.map((c) => c.nome).filter((n) => !jaTem.has(normalizarTexto(n)));

  const erroAoSalvar = () => setErro('Não foi possível salvar. Confira a internet e tente de novo.');

  const abrirComodo = (comodoId) => {
    vibrarLeve();
    navigation.navigate('Comodo', { comodoId });
  };

  const marcarInteiro = (comodo, data) => {
    vibrarSucesso();
    atualizarComodo(comodo.id, comodoInteiroFeito(comodo, data)).catch(erroAoSalvar);
  };

  const escolherDia = (comodo) => {
    vibrarLeve();
    setComodoDaData(comodo);
    setDataVisivel(true);
  };

  const registrarDia = (data) => {
    setDataVisivel(false);
    marcarInteiro(comodoDaData, data);
  };

  const salvarTarefasCasaToda = (tarefas) =>
    salvarCasaToda({ tarefas }).catch((e) => {
      console.error('Erro ao salvar Casa toda:', e);
      erroAoSalvar();
    });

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
      <ModernTabs
        tabs={[
          { key: 'comodos', label: 'Cômodos', icon: 'door' },
          { key: 'casa', label: 'Casa toda', icon: 'home-variant-outline' },
        ]}
        activeTab={aba}
        setActiveTab={setAba}
      >
        <ScrollView tabKey="comodos" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
          ) : comodos.length === 0 ? (
            <View style={globalStyles.emptyContainer}>
              <MaterialCommunityIcons name="broom" size={48} color={colors.textSecondary} />
              <Text style={globalStyles.noDataText}>Nenhum cômodo ainda</Text>
              <Text style={globalStyles.emptySubtext}>
                Crie os cômodos da casa e, dentro de cada um, o que limpar ou organizar. Marque quando fizer e veja há
                quanto tempo foi a última vez.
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
                      onPress={() => !feito && marcarInteiro(comodo, hoje)}
                      onLongPress={() => escolherDia(comodo)}
                      delayLongPress={350}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      style={{ position: 'absolute', top: 12, right: 12 }}
                      accessibilityLabel={feito ? `${comodo.nome}: tudo feito hoje` : `Marcar ${comodo.nome} inteiro como feito`}
                      accessibilityHint="Segure para escolher o dia em que foi feito"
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

          {comodos.length > 0 && (
            <Text style={[globalStyles.helperText, globalStyles.textCenter, { marginTop: 12 }]}>
              Feito em outro dia? Segure o círculo do cômodo.
            </Text>
          )}

          <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={() => setNovoVisivel(true)}>
            <MaterialCommunityIcons name="plus" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
            <Text style={globalStyles.saveButtonText}>Novo cômodo</Text>
          </TouchableOpacity>
        </ScrollView>

        <ScrollView tabKey="casa" contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
          ) : (
            <ListaTarefas
              comodo={casaToda}
              hoje={hoje}
              salvarTarefas={salvarTarefasCasaToda}
              textoVazio="Tarefas que não são de um cômodo: limpar ralos, trocar lâmpadas, lavar a roupa… Adicione acima ou toque numa sugestão."
            />
          )}
        </ScrollView>
      </ModernTabs>

      <DataFeitoModal
        visivel={dataVisivel}
        nome={comodoDaData ? `${comodoDaData.nome} inteiro` : ''}
        aoEscolher={registrarDia}
        aoFechar={() => setDataVisivel(false)}
      />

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
