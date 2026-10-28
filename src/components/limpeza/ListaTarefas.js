import { useState } from 'react';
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
  DIAS_DA_SEMANA,
} from '../../utils/limpeza';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import DataFeitoModal from './DataFeitoModal';
import LinhaTarefa from './LinhaTarefa';

// Tarefas de um cômodo (ComodoScreen) ou da "Casa toda" (aba da LimpezaScreen):
// adicionar (com sugestões), o círculo de feito (toque = hoje, de novo no mesmo
// dia desfaz; SEGURAR = escolher o dia), arrastar para excluir e, tocando na
// tarefa, nome, repetir/agendar e últimas vezes (dá para apagar uma data). Quem
// usa grava: `salvarTarefas(novas)`.

const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');

const OPCOES_REPETIR = [
  { id: 'nao', rotulo: 'Não repete' },
  { id: 'dias', rotulo: 'A cada X dias' },
  { id: 'semana', rotulo: 'Dias da semana' },
];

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
  // Agenda da tarefa aberta: repetir ('nao' | 'dias' | 'semana') e agendar um dia (dd-mm-aaaa).
  const [repetir, setRepetir] = useState('nao');
  const [aCada, setACada] = useState('7');
  const [diasSemana, setDiasSemana] = useState([]);
  const [agendada, setAgendada] = useState('');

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
    const f = tarefa.frequencia;
    setRepetir(f?.tipo || 'nao');
    setACada(String(f?.tipo === 'dias' ? f.aCada : 7));
    setDiasSemana(f?.tipo === 'semana' ? f.dias : []);
    setAgendada(agendamentoPendente(tarefa) ? formatarDataParaExibicao(tarefa.agendadaPara) : '');
    setTarefaVisivel(true);
  };

  const alternarDiaSemana = (dia) =>
    setDiasSemana((atuais) => (atuais.includes(dia) ? atuais.filter((d) => d !== dia) : [...atuais, dia].sort()));

  const salvarTarefa = () => {
    if (!nomeTarefa.trim()) return;
    setTarefaVisivel(false);
    const aCadaNumero = parseInt(aCada, 10);
    let frequencia = null;
    if (repetir === 'dias' && aCadaNumero > 0) frequencia = { tipo: 'dias', aCada: aCadaNumero };
    if (repetir === 'semana' && diasSemana.length) frequencia = { tipo: 'semana', dias: diasSemana };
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
          <Text style={[globalStyles.helperText, { marginBottom: 8 }]}>Feito em outro dia? Segure o círculo.</Text>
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
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {OPCOES_REPETIR.map((opcao) => (
                <TouchableOpacity
                  key={opcao.id}
                  style={[
                    globalStyles.mercadoChip,
                    { paddingVertical: 6, paddingHorizontal: 14 },
                    repetir === opcao.id && globalStyles.mercadoChipAtivo,
                  ]}
                  onPress={() => setRepetir(opcao.id)}
                >
                  <Text style={[globalStyles.modalOptionText, repetir === opcao.id && globalStyles.modalOptionTextSelected]}>
                    {opcao.rotulo}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {repetir === 'dias' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                <Text style={globalStyles.textSecondary}>A cada</Text>
                <TextInput
                  style={[globalStyles.input, globalStyles.textCenter, { width: 70 }]}
                  value={aCada}
                  onChangeText={(t) => setACada(t.replace(/\D/g, '').slice(0, 3))}
                  keyboardType="number-pad"
                />
                <Text style={globalStyles.textSecondary}>dias</Text>
              </View>
            )}
            {repetir === 'semana' && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                {DIAS_DA_SEMANA.map((nome, dia) => {
                  const marcado = diasSemana.includes(dia);
                  return (
                    <TouchableOpacity
                      key={nome}
                      style={[
                        globalStyles.mercadoChip,
                        { width: 42, height: 42, justifyContent: 'center', alignItems: 'center' },
                        marcado && globalStyles.mercadoChipAtivo,
                      ]}
                      onPress={() => alternarDiaSemana(dia)}
                      accessibilityLabel={nome}
                    >
                      <Text style={[globalStyles.modalOptionText, marcado && globalStyles.modalOptionTextSelected]}>
                        {nome.charAt(0)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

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
