import { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../../utils/haptics';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import {
  novaTarefa,
  tarefasSugeridas,
  alternarFeita,
  registrarFeita,
  removerData,
  textoDesde,
  agendamentoPendente,
} from '../../utils/limpeza';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import DataFeitoModal from './DataFeitoModal';
import LinhaTarefa from './LinhaTarefa';
import CampoRepetir, { valorRepetir, montarFrequencia } from './CampoRepetir';

// Tarefas de um cômodo (ComodoScreen) ou da "Casa toda" (aba da LimpezaScreen):
// adicionar (com sugestões), o círculo de feito (toque = hoje, de novo no mesmo
// dia desfaz; SEGURAR = escolher o dia), arrastar para excluir e, tocando na
// tarefa, nome, repetir/agendar e últimas vezes (dá para apagar uma data). Quem
// usa grava: `salvarTarefas(novas)`. Ao marcar (ou desmarcar segurando), chama
// `aoAvisar(texto, aoDesfazer)` — a tela mostra o aviso com "Desfazer".

const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');

export default function ListaTarefas({ comodo, hoje, salvarTarefas, textoVazio, aoAvisar }) {
  const tarefas = comodo?.tarefas || [];
  // As tarefas mais recentes, para o "Desfazer" do aviso (chega segundos depois).
  const tarefasRef = useRef(tarefas);
  tarefasRef.current = tarefas;
  const sugeridas = tarefasSugeridas(comodo);
  const [texto, setTexto] = useState('');
  // Tarefa aberta na janela (fica guardada enquanto ela fecha).
  const [tarefaVisivel, setTarefaVisivel] = useState(false);
  const [tarefaAberta, setTarefaAberta] = useState(null);
  const [nomeTarefa, setNomeTarefa] = useState('');
  // Tarefa segurada: escolher o dia em que foi feita.
  const [dataVisivel, setDataVisivel] = useState(false);
  const [tarefaDaData, setTarefaDaData] = useState(null);
  // Agenda da tarefa aberta: repetir (CampoRepetir) e agendar um dia (dd-mm-aaaa).
  const [repeticao, setRepeticao] = useState(valorRepetir(null));
  const [agendada, setAgendada] = useState('');

  const trocar = (editada) => salvarTarefas(tarefas.map((t) => (t.id === editada.id ? editada : t)));

  const adicionar = (nome) => {
    if (!nome.trim()) return;
    vibrarLeve();
    salvarTarefas([...tarefas, novaTarefa(nome)]);
    setTexto('');
  };

  // "Desfazer" do aviso: muda a tarefa como ela está AGORA (não como estava ao
  // marcar), para não perder o que mudou nos segundos do aviso.
  const mudarDepois = (id, mudar) => {
    const atuais = tarefasRef.current;
    if (!atuais.some((t) => t.id === id)) return;
    vibrarLeve();
    salvarTarefas(atuais.map((t) => (t.id === id ? mudar(t) : t)));
  };

  // Marcou uma data que a tarefa ainda não tinha: aviso com "Desfazer".
  const avisarFeito = (tarefa, data) => {
    const quando = data === hoje ? 'Feito hoje' : `Feito em ${dataCurta(data)}`;
    aoAvisar?.(`${quando}: ${tarefa.nome}`, () => mudarDepois(tarefa.id, (t) => removerData(t, data)));
  };

  const alternar = (tarefa) => {
    const feita = alternarFeita(tarefa, hoje);
    if (feita.ultimaVez === hoje) {
      vibrarSucesso();
      avisarFeito(tarefa, hoje);
    } else vibrarLeve();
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
    if (!(tarefaDaData.historico || []).includes(data)) avisarFeito(tarefaDaData, data);
    trocar(registrarFeita(tarefaDaData, data));
  };

  // Segurou o círculo e escolheu "Desmarcar a última vez".
  const desmarcarUltima = () => {
    setDataVisivel(false);
    const atual = tarefasRef.current.find((t) => t.id === tarefaDaData?.id);
    if (!atual?.ultimaVez) return;
    const data = atual.ultimaVez;
    vibrarLeve();
    trocar(removerData(atual, data));
    aoAvisar?.(`Desmarcado ${dataCurta(data)}: ${atual.nome}`, () => mudarDepois(atual.id, (t) => registrarFeita(t, data)));
  };

  const abrirTarefa = (tarefa) => {
    setTarefaAberta(tarefa);
    setNomeTarefa(tarefa.nome);
    setRepeticao(valorRepetir(tarefa.frequencia));
    setAgendada(agendamentoPendente(tarefa) ? formatarDataParaExibicao(tarefa.agendadaPara) : '');
    setTarefaVisivel(true);
  };

  const salvarTarefa = () => {
    if (!nomeTarefa.trim()) return;
    setTarefaVisivel(false);
    const frequencia = montarFrequencia(repeticao);
    // Mantém o dia de começo escolhido no calendário (vale até a primeira vez).
    if (frequencia && tarefaAberta.frequencia?.inicio) frequencia.inicio = tarefaAberta.frequencia.inicio;
    const agendadaPara = agendada ? normalizarParaISO(agendada) : null;
    // Agendamento novo (ou outro dia): conta a partir de hoje.
    const mudouAgenda = agendadaPara !== (agendamentoPendente(tarefaAberta) ? tarefaAberta.agendadaPara : null);
    trocar({
      ...tarefaAberta,
      nome: nomeTarefa.trim(),
      frequencia,
      agendadaPara,
      agendadaEm: agendadaPara ? (mudouAgenda ? hoje : tarefaAberta.agendadaEm || hoje) : null,
    });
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
          <Text style={[globalStyles.helperText, { marginBottom: 8 }]}>
            Feito em outro dia ou marcou sem querer? Segure o círculo.
          </Text>
          {tarefas.map((tarefa) => (
            <LinhaTarefa
              key={tarefa.id}
              tarefa={tarefa}
              hoje={hoje}
              aoAlternar={() => alternar(tarefa)}
              aoSegurar={() => escolherDia(tarefa)}
              aoTocar={() => abrirTarefa(tarefa)}
              aoExcluir={() => excluirTarefa(tarefa.id)}
            />
          ))}
        </View>
      )}

      <DataFeitoModal
        visivel={dataVisivel}
        nome={tarefaDaData?.nome}
        ultimaVez={tarefaDaData?.ultimaVez}
        aoEscolher={registrarDia}
        aoDesmarcar={desmarcarUltima}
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
                  <TouchableOpacity style={globalStyles.saveButton} onPress={salvarTarefa}>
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

            <Text style={[globalStyles.label, { marginTop: 16 }]}>Repetir</Text>
            <CampoRepetir valor={repeticao} aoMudar={setRepeticao} />

            <Text style={[globalStyles.label, { marginTop: 16 }]}>Agendar para um dia (opcional)</Text>
            <SeletorData value={agendada} onChangeText={setAgendada} />
            {!!agendada && (
              <TouchableOpacity onPress={() => setAgendada('')} style={{ paddingVertical: 8 }}>
                <Text style={globalStyles.textoAcaoPequenaPerigo}>Tirar o agendamento</Text>
              </TouchableOpacity>
            )}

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
