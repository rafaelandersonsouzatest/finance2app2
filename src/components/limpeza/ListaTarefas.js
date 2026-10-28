import { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../../utils/haptics';
import { formatarDataParaExibicao } from '../../utils/formatarData';
import {
  novaTarefa,
  tarefasSugeridas,
  alternarFeita,
  registrarFeita,
  removerData,
  textoUltimaVez,
  textoDesde,
} from '../../utils/limpeza';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import DataFeitoModal from './DataFeitoModal';

// Tarefas de um cômodo (ComodoScreen) ou da "Casa toda" (aba da LimpezaScreen):
// adicionar (com sugestões), o círculo de feito (toque = hoje, de novo no mesmo
// dia desfaz; SEGURAR = escolher o dia), arrastar para excluir e, tocando na
// tarefa, nome e últimas vezes (dá para apagar uma data). Quem usa grava:
// `salvarTarefas(novas)`.

const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');

export default function ListaTarefas({ comodo, hoje, salvarTarefas, textoVazio }) {
  const tarefas = comodo?.tarefas || [];
  const sugeridas = tarefasSugeridas(comodo);
  const [texto, setTexto] = useState('');
  // Tarefa aberta na janela (fica guardada enquanto ela fecha).
  const [tarefaVisivel, setTarefaVisivel] = useState(false);
  const [tarefaAberta, setTarefaAberta] = useState(null);
  const [nomeTarefa, setNomeTarefa] = useState('');
  // Tarefa segurada: escolher o dia em que foi feita.
  const [dataVisivel, setDataVisivel] = useState(false);
  const [tarefaDaData, setTarefaDaData] = useState(null);

  const trocar = (editada) => salvarTarefas(tarefas.map((t) => (t.id === editada.id ? editada : t)));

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
    trocar(feita);
  };

  const escolherDia = (tarefa) => {
    vibrarLeve();
    setTarefaDaData(tarefa);
    setDataVisivel(true);
  };

  const registrarDia = (data) => {
    setDataVisivel(false);
    vibrarSucesso();
    trocar(registrarFeita(tarefaDaData, data));
  };

  const abrirTarefa = (tarefa) => {
    setTarefaAberta(tarefa);
    setNomeTarefa(tarefa.nome);
    setTarefaVisivel(true);
  };

  const salvarNomeTarefa = () => {
    if (!nomeTarefa.trim()) return;
    setTarefaVisivel(false);
    trocar({ ...tarefaAberta, nome: nomeTarefa.trim() });
  };

  // Apaga uma data do histórico na hora (a janela continua aberta, já sem ela).
  const apagarData = (data) => {
    vibrarLeve();
    const editada = removerData(tarefaAberta, data);
    setTarefaAberta(editada);
    trocar({ ...editada, nome: tarefas.find((t) => t.id === editada.id)?.nome ?? editada.nome });
  };

  const excluirTarefa = (id) => {
    setTarefaVisivel(false);
    salvarTarefas(tarefas.filter((t) => t.id !== id));
  };

  const historico = tarefaAberta?.historico || [];

  return (
    <View>
      {/* Adicionar tarefa */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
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
          <Text style={globalStyles.emptySubtext}>{textoVazio}</Text>
        </View>
      ) : (
        <View style={{ marginTop: 18 }}>
          <Text style={[globalStyles.helperText, { marginBottom: 8 }]}>Feito em outro dia? Segure o círculo.</Text>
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
                      onLongPress={() => escolherDia(tarefa)}
                      delayLongPress={350}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      style={{ marginRight: 12 }}
                      accessibilityLabel={feitaHoje ? `Desfazer: ${tarefa.nome}` : `Marcar como feito: ${tarefa.nome}`}
                      accessibilityHint="Segure para escolher o dia em que foi feito"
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

      <DataFeitoModal
        visivel={dataVisivel}
        nome={tarefaDaData?.nome}
        aoEscolher={registrarDia}
        aoFechar={() => setDataVisivel(false)}
      />

      {/* Tarefa: nome, últimas vezes (com lixeira) e excluir */}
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
                historico.map((data) => (
                  <View key={data} style={[globalStyles.rowBetween, { paddingVertical: 4 }]}>
                    <Text style={globalStyles.listItemTitle}>{dataCurta(data)}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                      <Text style={globalStyles.listItemSubtitle}>{textoDesde(data, hoje)}</Text>
                      <TouchableOpacity
                        onPress={() => apagarData(data)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        accessibilityLabel={`Apagar ${dataCurta(data)}`}
                      >
                        <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>
          </AreaFormulario>
        </View>
      </JanelaModal>
    </View>
  );
}
