import { useState, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import { normalizarTexto } from '../utils/mercado';
import {
  COMODOS_SUGERIDOS,
  novoComodo,
  comodoInteiroFeito,
  desfazerComodoInteiro,
  desmarcarComodoInteiro,
  refazerComodoInteiro,
  tudoFeitoHoje,
  ultimaVezDoComodo,
  textoUltimaVez,
  alternarFeita,
  registrarFeita,
  agendaDaCasa,
  atrasadasDoComodo,
  CASA_TODA,
} from '../utils/limpeza';
import { useLimpeza } from '../hooks/useLimpeza';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { useAvisoDesfazer } from '../hooks/useAvisoDesfazer';
import { useDesfazerFeito } from '../hooks/useDesfazerFeito';
import ModernTabs from '../components/ModernTabs';
import ListaTarefas from '../components/limpeza/ListaTarefas';
import LinhaTarefa from '../components/limpeza/LinhaTarefa';
import DataFeitoModal from '../components/limpeza/DataFeitoModal';
import NomeModal from '../components/NomeModal';
import AlertaModal from '../components/AlertaModal';
import AvisoDesfazer from '../components/AvisoDesfazer';

// Módulo Limpeza e organização (2026-10-27), em três abas:
//   - Hoje: a agenda — tarefas com repetição/agendamento atrasadas, de hoje e
//     dos próximos 7 dias, de todos os cômodos;
//   - Cômodos: cards; tocar abre o cômodo (ComodoScreen); o ✓ do canto marca o
//     cômodo inteiro (toque = hoje; segurar = escolher o dia);
//   - Casa toda: tarefas que não são de um cômodo (limpar ralos, trocar
//     lâmpadas…), direto na aba.
// Regras: utils/limpeza.js; dados: hooks/useLimpeza.js.

export default function LimpezaScreen({ navigation }) {
  const { comodos, casaToda, loading, criarComodo, atualizarComodo, salvarCasaToda, salvarTarefasDe } = useLimpeza();
  const [aba, setAba] = useState('comodos');
  const [novoVisivel, setNovoVisivel] = useState(false);
  const [salvando, setSalvando] = useState(false);
  // Segurou o ✓ de um cômodo (card) ou o círculo de uma tarefa (aba Hoje):
  // escolher o dia em que foi feito. `alvoDaData`: { comodo, tarefa? }.
  const [dataVisivel, setDataVisivel] = useState(false);
  const [alvoDaData, setAlvoDaData] = useState(null);
  const [erro, setErro] = useState(null);
  // O aviso de erro só abre depois que a janela terminou de fechar (iPhone).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const hoje = normalizarParaISO(new Date());
  const { aviso, mostrarAviso, fecharAviso } = useAvisoDesfazer();
  // Cômodos (e Casa toda) mais recentes, para o "Desfazer" do aviso.
  const locaisRef = useRef([]);
  locaisRef.current = [...comodos, casaToda];
  const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');

  // Sugestões: os cômodos conhecidos que a pessoa ainda não criou.
  const jaTem = new Set(comodos.map((c) => normalizarTexto(c.nome)));
  const sugestoes = COMODOS_SUGERIDOS.map((c) => c.nome).filter((n) => !jaTem.has(normalizarTexto(n)));

  const erroAoSalvar = () => setErro('Não foi possível salvar. Confira a internet e tente de novo.');

  // O nome vai junto para o título já aparecer certo, sem "Cômodo" antes de carregar.
  const abrirComodo = (comodo) => {
    vibrarLeve();
    navigation.navigate('Comodo', { comodoId: comodo.id, nome: comodo.nome });
  };

  const marcarInteiro = (comodo, data) => {
    vibrarSucesso();
    atualizarComodo(comodo.id, comodoInteiroFeito(comodo, data)).catch(erroAoSalvar);
    mostrarAviso(`${comodo.nome} inteiro feito ${data === hoje ? 'hoje' : `em ${dataCurta(data)}`}`, () => {
      const atual = locaisRef.current.find((c) => c.id === comodo.id);
      if (!atual) return;
      vibrarLeve();
      atualizarComodo(comodo.id, desfazerComodoInteiro(comodo, atual, data)).catch(erroAoSalvar);
    });
  };

  // Segurou o círculo de uma tarefa (aba Hoje) ou o ✓ do cômodo e escolheu
  // "Desmarcar a última vez".
  const desmarcarUltima = () => {
    setDataVisivel(false);
    const { comodo, tarefa } = alvoDaData;
    if (tarefa) {
      desmarcarUltimaVez(comodo, tarefa);
      return;
    }
    const antes = locaisRef.current.find((c) => c.id === comodo.id);
    const data = antes && ultimaVezDoComodo(antes);
    if (!data) return;
    vibrarLeve();
    atualizarComodo(antes.id, desmarcarComodoInteiro(antes, data)).catch(erroAoSalvar);
    mostrarAviso(`Desmarcado ${dataCurta(data)}: ${antes.nome} inteiro`, () => {
      const atual = locaisRef.current.find((c) => c.id === antes.id);
      if (!atual) return;
      vibrarLeve();
      atualizarComodo(antes.id, refazerComodoInteiro(antes, atual, data)).catch(erroAoSalvar);
    });
  };

  const escolherDia = (comodo, tarefa = null) => {
    vibrarLeve();
    setAlvoDaData({ comodo, tarefa });
    setDataVisivel(true);
  };

  const registrarDia = (data) => {
    setDataVisivel(false);
    const { comodo, tarefa } = alvoDaData;
    if (!tarefa) {
      marcarInteiro(comodo, data);
      return;
    }
    vibrarSucesso();
    if (!(tarefa.historico || []).includes(data)) avisarFeito(comodo, tarefa, data);
    trocarTarefa(comodo, registrarFeita(tarefa, data));
  };

  const salvarTarefasCasaToda = (tarefas) =>
    salvarCasaToda({ tarefas }).catch((e) => {
      console.error('Erro ao salvar Casa toda:', e);
      erroAoSalvar();
    });

  // Tarefa mudou na aba Hoje: grava no cômodo dela (ou na Casa toda).
  const trocarTarefa = (comodo, editada) => {
    const tarefas = (comodo.tarefas || []).map((t) => (t.id === editada.id ? editada : t));
    salvarTarefasDe(comodo, tarefas).catch(erroAoSalvar);
  };
  const { avisarFeito, desmarcarUltima: desmarcarUltimaVez } = useDesfazerFeito({
    locais: [...comodos, casaToda],
    trocarTarefa,
    hoje,
    mostrarAviso,
  });

  const alternarTarefa = (comodo, tarefa) => {
    const feita = alternarFeita(tarefa, hoje);
    if (feita.ultimaVez === hoje) {
      vibrarSucesso();
      avisarFeito(comodo, tarefa, hoje);
    } else vibrarLeve();
    trocarTarefa(comodo, feita);
  };

  // Tarefa tocada na aba Hoje: abre onde ela está (o cômodo ou a aba Casa toda).
  const abrirOndeEsta = (comodo) => {
    if (comodo.id === CASA_TODA.id) setAba('casa');
    else abrirComodo(comodo);
  };

  // Agenda (aba Hoje): atrasadas, de hoje e dos próximos 7 dias.
  const agenda = agendaDaCasa([...comodos, casaToda], hoje);
  const urgentes = agenda.filter((x) => x.dias <= 0).length;
  const gruposAgenda = [
    { id: 'atrasadas', titulo: 'Atrasadas', itens: agenda.filter((x) => x.dias < 0) },
    { id: 'hoje', titulo: 'Para hoje', itens: agenda.filter((x) => x.dias === 0) },
    { id: 'proximos', titulo: 'Próximos 7 dias', itens: agenda.filter((x) => x.dias > 0) },
  ].filter((g) => g.itens.length > 0);

  const criar = async (nome) => {
    setSalvando(true);
    try {
      const id = await criarComodo(novoComodo(nome));
      setNovoVisivel(false);
      navigation.navigate('Comodo', { comodoId: id, nome: nome.trim() });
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
          { key: 'hoje', label: urgentes ? `Hoje (${urgentes})` : 'Hoje', icon: 'calendar-check-outline' },
          { key: 'comodos', label: 'Cômodos', icon: 'door' },
          { key: 'casa', label: 'Casa toda', icon: 'home-variant-outline' },
        ]}
        activeTab={aba}
        setActiveTab={setAba}
      >
        <ScrollView tabKey="hoje" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
          ) : gruposAgenda.length === 0 ? (
            <View style={globalStyles.emptyContainer}>
              <MaterialCommunityIcons name="calendar-check-outline" size={48} color={colors.textSecondary} />
              <Text style={globalStyles.noDataText}>Nada agendado</Text>
              <Text style={globalStyles.emptySubtext}>
                Toque numa tarefa e escolha "Repetir" (a cada X dias ou em dias da semana) ou "Agendar para um dia". Ela
                aparece aqui quando chegar a hora.
              </Text>
            </View>
          ) : (
            gruposAgenda.map((grupo) => (
              <View key={grupo.id} style={{ marginBottom: 12 }}>
                <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>{grupo.titulo}</Text>
                {grupo.itens.map(({ comodo, tarefa }) => (
                  <LinhaTarefa
                    key={`${comodo.id}-${tarefa.id}`}
                    tarefa={tarefa}
                    hoje={hoje}
                    onde={comodo.nome}
                    aoAlternar={() => alternarTarefa(comodo, tarefa)}
                    aoSegurar={() => escolherDia(comodo, tarefa)}
                    aoTocar={() => abrirOndeEsta(comodo)}
                  />
                ))}
              </View>
            ))
          )}
        </ScrollView>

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
                const atrasadas = atrasadasDoComodo(comodo, hoje);
                return (
                  <TouchableOpacity
                    key={comodo.id}
                    style={globalStyles.moduleCard}
                    onPress={() => abrirComodo(comodo)}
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
                    {atrasadas > 0 && (
                      <Text style={[globalStyles.moduleCardResumo, globalStyles.textExpense]}>
                        {atrasadas === 1 ? '1 atrasada' : `${atrasadas} atrasadas`}
                      </Text>
                    )}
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
              aoAvisar={mostrarAviso}
              textoVazio="Tarefas que não são de um cômodo: limpar ralos, trocar lâmpadas, lavar a roupa… Adicione acima ou toque numa sugestão."
            />
          )}
        </ScrollView>
      </ModernTabs>

      <DataFeitoModal
        visivel={dataVisivel}
        nome={alvoDaData ? alvoDaData.tarefa?.nome || `${alvoDaData.comodo.nome} inteiro` : ''}
        ultimaVez={alvoDaData ? (alvoDaData.tarefa ? alvoDaData.tarefa.ultimaVez : ultimaVezDoComodo(alvoDaData.comodo)) : null}
        aoEscolher={registrarDia}
        aoDesmarcar={desmarcarUltima}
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

      <AvisoDesfazer aviso={aviso} aoFechar={fecharAviso} />
    </SafeAreaView>
  );
}
