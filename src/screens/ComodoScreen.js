import { useState, useLayoutEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import {
  novaTarefa,
  tarefasSugeridas,
  alternarFeita,
  comodoInteiroFeito,
  tudoFeitoHoje,
  ultimaVezDoComodo,
  textoUltimaVez,
  textoDesde,
} from '../utils/limpeza';
import { useLimpeza } from '../hooks/useLimpeza';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import JanelaModal from '../components/JanelaModal';
import AreaFormulario from '../components/AreaFormulario';
import NomeModal from '../components/NomeModal';
import AlertaModal from '../components/AlertaModal';
import SeloTestador from '../components/SeloTestador';

// Um cômodo do módulo Limpeza e organização (2026-10-27): as tarefas, cada uma
// com o botão de feito (grava hoje; tocar de novo no mesmo dia desfaz) e há
// quanto tempo foi feita; "Marcar cômodo inteiro" marca todas de uma vez.
// Tocar numa tarefa mostra as últimas vezes e deixa renomear ou excluir.

const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');

export default function ComodoScreen({ route, navigation }) {
  const { comodoId } = route.params;
  const { comodos, loading, atualizarComodo, excluirComodo } = useLimpeza();
  const comodo = comodos.find((c) => c.id === comodoId);
  const tarefas = comodo?.tarefas || [];
  const hoje = normalizarParaISO(new Date());

  const [texto, setTexto] = useState('');
  // Tarefa aberta na janela (fica guardada enquanto ela fecha).
  const [tarefaVisivel, setTarefaVisivel] = useState(false);
  const [tarefaAberta, setTarefaAberta] = useState(null);
  const [nomeTarefa, setNomeTarefa] = useState('');
  const [renomearVisivel, setRenomearVisivel] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [erro, setErro] = useState(null);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  useLayoutEffect(() => {
    navigation.setOptions({
      title: comodo?.nome || 'Cômodo',
      headerRight: () =>
        comodo ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <SeloTestador recurso="limpeza" />
            <TouchableOpacity onPress={() => setRenomearVisivel(true)} accessibilityLabel="Renomear cômodo">
              <MaterialCommunityIcons name="pencil-outline" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setConfirmarExclusao(true)} accessibilityLabel="Excluir cômodo">
              <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        ) : null,
    });
  }, [navigation, comodo?.nome, !!comodo]);

  const erroAoSalvar = () => setErro('Não foi possível salvar. Confira a internet e tente de novo.');

  const salvarTarefas = (novas) =>
    atualizarComodo(comodoId, { tarefas: novas }).catch((e) => {
      console.error('Erro ao salvar o cômodo:', e);
      erroAoSalvar();
    });

  const adicionar = (nome) => {
    if (!nome.trim()) return;
    vibrarLeve();
    salvarTarefas([...tarefas, novaTarefa(nome)]);
    setTexto('');
  };

  const alternar = (tarefa) => {
    const feita = alternarFeita(tarefa, hoje);
    if (feita.ultimaVez === hoje) vibrarSucesso();
    else vibrarLeve();
    salvarTarefas(tarefas.map((t) => (t.id === tarefa.id ? feita : t)));
  };

  const marcarInteiro = () => {
    vibrarSucesso();
    atualizarComodo(comodoId, comodoInteiroFeito(comodo, hoje)).catch(erroAoSalvar);
  };

  const abrirTarefa = (tarefa) => {
    setTarefaAberta(tarefa);
    setNomeTarefa(tarefa.nome);
    setTarefaVisivel(true);
  };

  const salvarNomeTarefa = () => {
    if (!nomeTarefa.trim()) return;
    setTarefaVisivel(false);
    salvarTarefas(tarefas.map((t) => (t.id === tarefaAberta.id ? { ...t, nome: nomeTarefa.trim() } : t)));
  };

  const excluirTarefa = (id) => {
    setTarefaVisivel(false);
    salvarTarefas(tarefas.filter((t) => t.id !== id));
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
  const sugeridas = tarefasSugeridas(comodo);
  const historico = tarefaAberta?.historico || [];

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {/* Cômodo inteiro */}
        <TouchableOpacity
          style={[globalStyles.botaoPrimarioLargo, { marginTop: 0 }, tudoFeito && globalStyles.botaoDesabilitado]}
          onPress={marcarInteiro}
          disabled={tudoFeito}
        >
          <MaterialCommunityIcons name="check-all" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
          <Text style={globalStyles.saveButtonText}>{tudoFeito ? 'Tudo feito hoje' : 'Marcar cômodo inteiro como feito'}</Text>
        </TouchableOpacity>
        <Text style={[globalStyles.textSecondary, globalStyles.textCenter, { marginTop: 8 }]}>
          Última vez: {textoDesde(ultimaVezDoComodo(comodo), hoje)}
        </Text>

        {/* Adicionar tarefa */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20 }}>
          <TextInput
            style={[globalStyles.input, { flex: 1 }]}
            value={texto}
            onChangeText={setTexto}
            placeholder="Adicionar o que limpar ou organizar…"
            placeholderTextColor={colors.textSecondary}
            onSubmitEditing={() => adicionar(texto)}
            returnKeyType="done"
            blurOnSubmit={false}
          />
          <TouchableOpacity
            style={[globalStyles.saveButton, { paddingHorizontal: 14 }, !texto.trim() && globalStyles.botaoDesabilitado]}
            onPress={() => adicionar(texto)}
            disabled={!texto.trim()}
            accessibilityLabel="Adicionar tarefa"
          >
            <MaterialCommunityIcons name="plus" size={22} color={colors.textOnColor} />
          </TouchableOpacity>
        </View>

        {sugeridas.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {sugeridas.map((nome) => (
              <TouchableOpacity
                key={nome}
                style={[globalStyles.mercadoChip, { paddingVertical: 6, paddingHorizontal: 12 }]}
                onPress={() => adicionar(nome)}
              >
                <Text style={globalStyles.modalOptionText}>+ {nome}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {tarefas.length === 0 ? (
          <View style={globalStyles.emptyContainer}>
            <MaterialCommunityIcons name="broom" size={48} color={colors.textSecondary} />
            <Text style={globalStyles.noDataText}>Nenhuma tarefa</Text>
            <Text style={globalStyles.emptySubtext}>
              Adicione acima o que limpar ou organizar aqui. Ou marque o cômodo inteiro como feito.
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: 18 }}>
            {tarefas.map((tarefa) => {
              const feitaHoje = tarefa.ultimaVez === hoje;
              return (
                // Arrastar para a esquerda mostra o botão de excluir.
                <ReanimatedSwipeable
                  key={tarefa.id}
                  friction={2}
                  rightThreshold={40}
                  overshootRight={false}
                  renderRightActions={() => (
                    <TouchableOpacity
                      style={[
                        globalStyles.mercadoArrastarExcluir,
                        { width: 76, marginLeft: 8, marginBottom: 8, justifyContent: 'center', alignItems: 'center' },
                      ]}
                      onPress={() => excluirTarefa(tarefa.id)}
                      accessibilityLabel={`Excluir ${tarefa.nome}`}
                    >
                      <MaterialCommunityIcons name="trash-can-outline" size={24} color={colors.textOnColor} />
                    </TouchableOpacity>
                  )}
                >
                  <TouchableOpacity style={globalStyles.listItem} onPress={() => abrirTarefa(tarefa)}>
                    <View style={globalStyles.listItemContent}>
                      <TouchableOpacity
                        onPress={() => alternar(tarefa)}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        style={{ marginRight: 12 }}
                        accessibilityLabel={feitaHoje ? `Desfazer: ${tarefa.nome}` : `Marcar como feito: ${tarefa.nome}`}
                      >
                        <MaterialCommunityIcons
                          name={feitaHoje ? 'check-circle' : 'checkbox-blank-circle-outline'}
                          size={26}
                          color={feitaHoje ? colors.balance : colors.textSecondary}
                        />
                      </TouchableOpacity>
                      <View style={globalStyles.listItemInfo}>
                        <Text style={globalStyles.listItemTitle}>{tarefa.nome}</Text>
                        <Text style={[globalStyles.listItemSubtitle, feitaHoje && globalStyles.textPositive]}>
                          {textoUltimaVez(tarefa.ultimaVez, hoje)}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                </ReanimatedSwipeable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Tarefa: nome, últimas vezes e excluir */}
      <JanelaModal visivel={tarefaVisivel} aoFechar={() => setTarefaVisivel(false)}>
        <View style={globalStyles.modalContainer}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>Tarefa</Text>
            <TouchableOpacity onPress={() => setTarefaVisivel(false)}>
              <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <AreaFormulario
            rodape={
              <View style={globalStyles.buttonRow}>
                <TouchableOpacity style={globalStyles.deleteButton} onPress={() => excluirTarefa(tarefaAberta?.id)}>
                  <Text style={globalStyles.deleteButtonText}>Excluir</Text>
                </TouchableOpacity>
                <View style={globalStyles.rightButtons}>
                  <TouchableOpacity style={globalStyles.cancelButton} onPress={() => setTarefaVisivel(false)}>
                    <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={globalStyles.saveButton} onPress={salvarNomeTarefa}>
                    <Text style={globalStyles.saveButtonText}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            }
          >
            <Text style={globalStyles.label}>O que fazer</Text>
            <TextInput
              style={globalStyles.input}
              value={nomeTarefa}
              onChangeText={setNomeTarefa}
              placeholderTextColor={colors.textSecondary}
            />
            <View style={[globalStyles.mercadoCaixaHistorico, { marginTop: 16, padding: 12 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <MaterialCommunityIcons name="history" size={16} color={colors.textSecondary} />
                <Text style={globalStyles.mercadoSecaoTitulo}>Últimas vezes</Text>
              </View>
              {historico.length === 0 ? (
                <Text style={globalStyles.listItemSubtitle}>Ainda não foi feita.</Text>
              ) : (
                historico.map((data, i) => (
                  <View key={`${data}-${i}`} style={[globalStyles.rowBetween, { paddingVertical: 4 }]}>
                    <Text style={globalStyles.listItemTitle}>{dataCurta(data)}</Text>
                    <Text style={globalStyles.listItemSubtitle}>{textoDesde(data, hoje)}</Text>
                  </View>
                ))
              )}
            </View>
          </AreaFormulario>
        </View>
      </JanelaModal>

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
    </SafeAreaView>
  );
}
