import { useState, useLayoutEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import {
  comodoInteiroFeito,
  desfazerComodoInteiro,
  desmarcarComodoInteiro,
  refazerComodoInteiro,
  tudoFeitoHoje,
  ultimaVezDoComodo,
  textoDesde,
} from '../utils/limpeza';
import { useLimpeza } from '../hooks/useLimpeza';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { useAvisoDesfazer } from '../hooks/useAvisoDesfazer';
import ListaTarefas from '../components/limpeza/ListaTarefas';
import DataFeitoModal from '../components/limpeza/DataFeitoModal';
import NomeModal from '../components/NomeModal';
import AlertaModal from '../components/AlertaModal';
import SeloTestador from '../components/SeloTestador';
import { BotoesDaTela } from '../components/CabecalhoDoModulo';
import AvisoDesfazer from '../components/AvisoDesfazer';

// Um cômodo do módulo Limpeza e organização (2026-10-27): "Marcar cômodo
// inteiro" (toque = hoje; segurar = escolher o dia) e as tarefas
// (components/limpeza/ListaTarefas.js).

export default function ComodoScreen({ route, navigation }) {
  const { comodoId } = route.params;
  const { comodos, loading, atualizarComodo, excluirComodo } = useLimpeza();
  const comodo = comodos.find((c) => c.id === comodoId);
  const hoje = normalizarParaISO(new Date());

  const [dataVisivel, setDataVisivel] = useState(false);
  const [renomearVisivel, setRenomearVisivel] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [erro, setErro] = useState(null);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const { aviso, mostrarAviso, fecharAviso } = useAvisoDesfazer();
  // O cômodo mais recente, para o "Desfazer" do aviso (chega segundos depois).
  const comodoRef = useRef(comodo);
  comodoRef.current = comodo;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: comodo?.nome || route.params?.nome || 'Cômodo',
      headerRight: () =>
        comodo ? (
          <BotoesDaTela>
            <SeloTestador recurso="limpeza" />
            <TouchableOpacity style={globalStyles.cabecalhoBotao} onPress={() => setRenomearVisivel(true)} accessibilityLabel="Renomear cômodo">
              <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={globalStyles.cabecalhoBotao} onPress={() => setConfirmarExclusao(true)} accessibilityLabel="Excluir cômodo">
              <MaterialCommunityIcons name="trash-can-outline" size={16} color={colors.textPrimary} />
            </TouchableOpacity>
          </BotoesDaTela>
        ) : null,
    });
  }, [navigation, comodo?.nome, !!comodo]);

  const erroAoSalvar = () => setErro('Não foi possível salvar. Confira a internet e tente de novo.');

  const salvarTarefas = (novas) =>
    atualizarComodo(comodoId, { tarefas: novas }).catch((e) => {
      console.error('Erro ao salvar o cômodo:', e);
      erroAoSalvar();
    });

  const marcarInteiro = (data) => {
    vibrarSucesso();
    const antes = comodo;
    atualizarComodo(comodoId, comodoInteiroFeito(antes, data)).catch(erroAoSalvar);
    const quando = data === hoje ? 'hoje' : `em ${formatarDataParaExibicao(data).replace(/-/g, '/')}`;
    mostrarAviso(`${antes.nome} inteiro feito ${quando}`, () => {
      if (!comodoRef.current) return;
      vibrarLeve();
      atualizarComodo(comodoId, desfazerComodoInteiro(antes, comodoRef.current, data)).catch(erroAoSalvar);
    });
  };

  const escolherDia = () => {
    vibrarLeve();
    setDataVisivel(true);
  };

  const registrarDia = (data) => {
    setDataVisivel(false);
    marcarInteiro(data);
  };

  // Segurou o botão do cômodo inteiro e escolheu "Desmarcar a última vez".
  const desmarcarUltima = () => {
    setDataVisivel(false);
    const antes = comodoRef.current;
    const data = antes && ultimaVezDoComodo(antes);
    if (!data) return;
    vibrarLeve();
    atualizarComodo(comodoId, desmarcarComodoInteiro(antes, data)).catch(erroAoSalvar);
    mostrarAviso(`Desmarcado ${formatarDataParaExibicao(data).replace(/-/g, '/')}: ${antes.nome} inteiro`, () => {
      if (!comodoRef.current) return;
      vibrarLeve();
      atualizarComodo(comodoId, refazerComodoInteiro(antes, comodoRef.current, data)).catch(erroAoSalvar);
    });
  };

  const renomear = (nome) => {
    setRenomearVisivel(false);
    atualizarComodo(comodoId, { nome }).catch(() => abrirDepoisDeFechar(erroAoSalvar));
  };

  const excluir = async () => {
    setConfirmarExclusao(false);
    try {
      await excluirComodo(comodoId);
      navigation.goBack();
    } catch (e) {
      console.error('Erro ao excluir cômodo:', e);
    }
  };

  if (!comodo) {
    return (
      <View style={globalStyles.loadingContainer}>
        {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={globalStyles.noDataText}>Cômodo não encontrado</Text>}
      </View>
    );
  }

  const tudoFeito = tudoFeitoHoje(comodo, hoje);

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {/* Cômodo inteiro: toque = hoje; segurar = outro dia (mesmo com tudo feito hoje). */}
        <TouchableOpacity
          style={[globalStyles.botaoPrimarioLargo, { marginTop: 0 }, tudoFeito && globalStyles.botaoDesabilitado]}
          onPress={() => !tudoFeito && marcarInteiro(hoje)}
          onLongPress={escolherDia}
          delayLongPress={350}
          accessibilityHint="Segure para escolher o dia em que foi feito"
        >
          <MaterialCommunityIcons name="check-all" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
          <Text style={globalStyles.saveButtonText}>{tudoFeito ? 'Tudo feito hoje' : 'Marcar cômodo inteiro como feito'}</Text>
        </TouchableOpacity>
        <Text style={[globalStyles.textSecondary, globalStyles.textCenter, { marginTop: 8, marginBottom: 20 }]}>
          Última vez: {textoDesde(ultimaVezDoComodo(comodo), hoje)}
        </Text>

        <ListaTarefas
          comodo={comodo}
          hoje={hoje}
          salvarTarefas={salvarTarefas}
          aoAvisar={mostrarAviso}
          textoVazio="Adicione acima o que limpar ou organizar aqui. Ou marque o cômodo inteiro como feito."
        />
      </ScrollView>

      <DataFeitoModal
        visivel={dataVisivel}
        nome={`${comodo.nome} inteiro`}
        ultimaVez={ultimaVezDoComodo(comodo)}
        aoEscolher={registrarDia}
        aoDesmarcar={desmarcarUltima}
        aoFechar={() => setDataVisivel(false)}
      />

      <NomeModal
        visivel={renomearVisivel}
        titulo="Renomear cômodo"
        nomeInicial={comodo.nome}
        aoSalvar={renomear}
        aoFechar={() => setRenomearVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <AlertaModal
        visible={confirmarExclusao}
        onClose={() => setConfirmarExclusao(false)}
        titulo="Excluir cômodo?"
        mensagem={`"${comodo.nome}" e as tarefas dele serão apagados, com o histórico.`}
        icone="trash-can-outline"
        botoes={[
          { texto: 'Cancelar', onPress: () => setConfirmarExclusao(false) },
          { texto: 'Excluir', style: 'destructive', onPress: excluir },
        ]}
      />

      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />

      <AvisoDesfazer aviso={aviso} aoFechar={fecharAviso} />
    </SafeAreaView>
  );
}
