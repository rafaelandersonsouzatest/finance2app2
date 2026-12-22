import { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import { normalizarTexto } from '../utils/mercado';
import {
  doMembro,
  separarProximosEHistorico,
  dadosParaSalvar,
  devePerguntarGasto,
  descricaoDoGasto,
  mudancasParaFinancas,
  planoPendente,
  fichaPendente,
  podeTerGestacao,
  preNatalDaGestacao,
  podeRegistrarComoFoi,
  comoFoiParaSalvar,
  itensACriar,
  comIdsCriados,
  ultimaVez,
  medidasDoMembro,
} from '../utils/saude';
import { semanasDeGestacao, idadeEmMeses, ufDoMembro, ufParaFicha, estadoPendente } from '../utils/vacinas';
import { nomeDoEstado } from '../data/estados';
import { useAuth } from '../auth/useAuth';
import { isMembroProprietario } from '../utils/membros';
import EstadoModal from '../components/saude/EstadoModal';
import { mostraDesenvolvimento, resumoDesenvolvimento } from '../utils/desenvolvimento';
import { useVacinas } from '../hooks/useVacinas';
import AbaVacinas from '../components/saude/AbaVacinas';
import AbaRemedios from '../components/saude/AbaRemedios';
import { useRemedios } from '../hooks/useRemedios';
import { remediosDaConsulta, remediosDaFichaAntiga, estaNaLista, temDoseSemMarcar } from '../utils/remedios';
import ResumoFicha from '../components/saude/ResumoFicha';
import ComoFoiModal from '../components/saude/ComoFoiModal';
import { registrosDoMembro, sexoDaCurva } from '../utils/crescimento';
import ConfirmarComparecimentoModal from '../components/saude/ConfirmarComparecimentoModal';
import { useMembros } from '../hooks/useMembros';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useGestacoes } from '../hooks/useGestacoes';
import { useGastos } from '../hooks/useGastos';
import { useCartoes } from '../hooks/useCartoes';
import { useCategorias } from '../hooks/useCategorias';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { pedirPermissaoSeNuncaPediu } from '../services/notificacoes';
import { useAvisoDesfazer } from '../hooks/useAvisoDesfazer';
import ModernTabs from '../components/ModernTabs';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';
import ConsultaExameModal from '../components/saude/ConsultaExameModal';
import RegistrarGastoModal from '../components/saude/RegistrarGastoModal';
import FichaSaudeModal from '../components/saude/FichaSaudeModal';
import ModalCriacao from '../components/ModalCriacao';
import AlertaModal from '../components/AlertaModal';
import { formatarBRL } from '../utils/formatarValor';
import AvisoDesfazer from '../components/AvisoDesfazer';

// Saúde de um membro (2026-11-25). Abas: Consultas e exames; Vacinas
// (1.19.0, components/saude/AbaVacinas.js); Ficha (nascimento, plano e
// gestação — com gestação ativa, consultas podem ser "Pré-natal").
// Tocar numa consulta/exame de hoje ou que já passou pergunta antes como
// ficou (fui / remarcada / cancelada / não consegui ir — pedido do usuário);
// "Fui" abre "Como foi" (1.19.2: o que foi dito, o que fazer, remédios,
// exames pedidos, retorno). Já confirmada como "fui", abre direto. O resto
// abre o agendamento. Consulta/exame com valor → pergunta se vira gasto
// (RegistrarGastoModal) — desde a 1.19.5 só quando ACONTECEU: depois do
// "Fui" ou ao salvar uma de hoje/passada (devePerguntarGasto); cancelada
// já lançada pergunta se exclui de Finanças — e abre o formulário já preenchido,
// como o Mercado faz; o lançamento criado fica ligado à consulta
// (`financasRef`): editar a consulta atualiza Finanças e excluir pergunta se
// exclui os dois. Regras: utils/saude.js.

export default function MembroSaudeScreen({ route, navigation }) {
  const { membroId, abrirItemId, novaData, novoPreNatal, aba: abaInicial } = route.params || {};
  const { membros, loading: carregandoMembros, atualizarMembro } = useMembros();
  const { fichas, fichaDe, salvarFicha, definirEstado, loading: carregandoFichas } = useFichasSaude();
  const ficha = fichaDe(membroId);
  // Estado do membro (1.21.3): o da ficha, se mora em outro estado; senão, o da família.
  const { profile } = useAuth();
  const ufFamilia = profile?.uf;
  const uf = ufDoMembro(ufFamilia, ficha);
  const [estadoVisivel, setEstadoVisivel] = useState(false);
  // Gestação (1.20.0): mora no módulo Gestação (coleção gestacoes); a da Ficha
  // (1.19.0) é copiada para lá sozinha, com o mesmo id.
  const { ativaDe } = useGestacoes(fichas);
  const gestacao = ativaDe(membroId, ficha);
  const { registroDe, salvarRegistro } = useVacinas();
  // Remédios (1.23.0): aba própria; esta tela é a dona (passa por prop).
  const { doMembro: remediosDe, loading: carregandoRemedios, criarRemedio, atualizarRemedio, excluirRemedio, definirRemedio } =
    useRemedios();
  const remediosDoMembro = remediosDe(membroId);
  const { itens, loading, criarItem, atualizarItem, excluirItem } = useConsultasExames();
  const membro = membros.find((m) => m.id === membroId);
  const hoje = normalizarParaISO(new Date());
  const { agendados, aAgendar, historico } = useMemo(
    () => separarProximosEHistorico(doMembro(itens, membroId), hoje),
    [itens, membroId, hoje]
  );

  // Finanças: o lançamento entra pelo formulário de Finanças, já preenchido.
  const mesAtual = new Date().getMonth() + 1;
  const anoAtual = new Date().getFullYear();
  const { addGasto, updateGasto, deleteGasto } = useGastos(mesAtual, anoAtual);
  const { addCartao, updateCartao, excluirGrupoInteiro } = useCartoes(mesAtual, anoAtual);
  const { categorias } = useCategorias();

  const [aba, setAba] = useState(abaInicial || 'consultas');
  const [formVisivel, setFormVisivel] = useState(false);
  // Item aberto no formulário (null = novo). Fica guardado enquanto a janela fecha.
  const [editando, setEditando] = useState(null);
  // Data já escolhida para um item novo (veio do calendário; null = hoje).
  const [dataNova, setDataNova] = useState(null);
  // Item novo já marcado "pré-natal" (veio do módulo Gestação): id da gestação.
  const [preNatalNovo, setPreNatalNovo] = useState(null);
  const [salvando, setSalvando] = useState(false);
  // Pergunta "Registrar em Finanças?" sobre este item (já salvo, com id).
  const [perguntaItem, setPerguntaItem] = useState(null);
  const [perguntaVisivel, setPerguntaVisivel] = useState(false);
  const [criacao, setCriacao] = useState(null);
  const [criacaoVisivel, setCriacaoVisivel] = useState(false);
  const [erro, setErro] = useState(null);
  const [fichaVisivel, setFichaVisivel] = useState(false);
  // "Como foi" (1.19.2): o item fica guardado enquanto a janela fecha.
  const [comoFoiItem, setComoFoiItem] = useState(null);
  const [comoFoiVisivel, setComoFoiVisivel] = useState(false);
  const [confirmarVisivel, setConfirmarVisivel] = useState(false);
  // Cancelada com lançamento ligado (1.19.5): pergunta se exclui de Finanças.
  const [canceladaComGasto, setCanceladaComGasto] = useState(null);
  // Troca de janela (iPhone): a próxima só abre depois que a atual fechou.
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const { aviso, mostrarAviso, fecharAviso } = useAvisoDesfazer();

  useEffect(() => {
    if (membro) navigation.setOptions({ title: membro.nome });
  }, [membro?.nome]);

  // Remédios da Ficha antiga (até 1.22): copiados uma vez para a aba, sem
  // horário (id fixo: copiar de novo não duplica).
  const copiandoRemedios = useRef(false);
  useEffect(() => {
    if (carregandoRemedios || carregandoFichas || !ficha || ficha.remediosCopiados || copiandoRemedios.current) return;
    if (!ficha.remedios?.length) return;
    copiandoRemedios.current = true;
    const novos = remediosDaFichaAntiga(ficha, membroId, remediosDoMembro, new Date());
    Promise.all(novos.map((r) => definirRemedio(`f-${membroId}-${r.copiadoDaFicha}`, r)))
      .then(() => salvarFicha(membroId, { remediosCopiados: true }))
      .catch((e) => {
        copiandoRemedios.current = false;
        console.warn('Remédios da ficha não copiados:', e?.message);
      });
  }, [carregandoRemedios, carregandoFichas, ficha]);

  // Veio de um aviso de vacina (1.22.5) com a tela já aberta: vai para a aba pedida.
  useEffect(() => {
    if (!abaInicial) return;
    setAba(abaInicial);
    navigation.setParams({ aba: undefined });
  }, [abaInicial]);

  // Veio da tela Saúde tocando num item: abre ele direto.
  useEffect(() => {
    if (!abrirItemId || loading) return;
    const alvo = itens.find((i) => i.id === abrirItemId);
    navigation.setParams({ abrirItemId: undefined });
    if (alvo) abrir(alvo);
  }, [abrirItemId, loading]);

  // Veio do calendário em "Adicionar neste dia": formulário novo já na data.
  // Espera a ficha e o membro: o atendimento já marcado depende do plano.
  useEffect(() => {
    if (!novaData || carregandoFichas || !membro) return;
    navigation.setParams({ novaData: undefined, novoPreNatal: undefined });
    vibrarLeve();
    setEditando(null);
    setDataNova(novaData);
    setPreNatalNovo(novoPreNatal || null);
    setFormVisivel(true);
  }, [novaData, carregandoFichas, !!membro]);

  const mostrarErro = (mensagem) => abrirDepoisDeFechar(() => setErro(mensagem));

  const abrirEstado = () => {
    vibrarLeve();
    setEstadoVisivel(true);
  };
  const salvarEstado = ({ uf: novo }) => {
    setEstadoVisivel(false);
    // O mesmo estado da família = acompanha a família (não grava estado próprio).
    definirEstado(membroId, ufParaFicha(novo, ufFamilia)).catch(() => mostrarErro('Não foi possível salvar o estado. Confira a internet e tente de novo.'));
  };

  const abrir = (item) => {
    vibrarLeve();
    if (podeRegistrarComoFoi(item, hoje)) {
      setComoFoiItem(item);
      if (item.comparecimento === 'foi') setComoFoiVisivel(true);
      else setConfirmarVisivel(true);
      return;
    }
    abrirAgendamento(item);
  };

  const abrirAgendamento = (item) => {
    setEditando(item);
    setDataNova(null);
    setPreNatalNovo(null);
    setFormVisivel(true);
  };

  // ---------- Como foi ----------
  // Salva o que aconteceu; cria os "a agendar" (retorno, exames pedidos) uma
  // vez só; remédio de uso contínuo vai sozinho para a Ficha.
  const salvarComoFoi = async (form) => {
    const item = comoFoiItem;
    const comoFoi = comoFoiParaSalvar(form);
    setSalvando(true);
    try {
      const criados = {};
      for (const { chave, dados } of itensACriar(item, comoFoi)) {
        criados[chave] = await criarItem(dados);
      }
      await atualizarItem(item.id, comIdsCriados(comoFoi, criados));
      // 1.23.0: os receitados entram na aba Remédios (ainda não começados).
      const adicionados = remediosDaConsulta(comoFoi.remediosReceitados, membroId, item.id, remediosDoMembro);
      for (const r of adicionados) await criarRemedio(r);
      vibrarSucesso();
      setComoFoiVisivel(false);
      // 1.19.5: o gasto nasce aqui, depois do "Fui" (não mais ao agendar).
      const foi = { ...item, comparecimento: 'foi' };
      if (devePerguntarGasto(foi, hoje)) {
        setPerguntaItem(foi);
        abrirDepoisDeFechar(() => setPerguntaVisivel(true));
      }
      const avisos = [];
      if (Object.keys(criados).length > 0) avisos.push('A agendar adicionado aos próximos');
      if (adicionados.length > 0) avisos.push(`${adicionados.map((r) => r.nome).join(', ')} em Remédios`);
      if (avisos.length > 0) mostrarAviso(`${avisos.join(' · ')}.`);
    } catch (e) {
      console.error('Erro ao salvar como foi:', e);
      setComoFoiVisivel(false);
      mostrarErro('Não foi possível salvar. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  // Resposta do "Você foi?": fui → Como foi; remarcada → agendamento (nova
  // data, volta a ser só agendada); cancelada / não fui → só marca.
  const confirmarComparecimento = (opcao) => {
    const item = comoFoiItem;
    setConfirmarVisivel(false);
    if (opcao === 'foi') {
      abrirDepoisDeFechar(() => setComoFoiVisivel(true));
      return;
    }
    if (opcao === 'remarcada') {
      // Volta a ser só agendada (tira um "cancelada"/"não fui" de antes).
      if (item.comparecimento) {
        atualizarItem(item.id, { comparecimento: null }).catch((e) => console.warn('Comparecimento não limpo:', e?.message));
      }
      abrirDepoisDeFechar(() => abrirAgendamento({ ...item, comparecimento: null }));
      return;
    }
    vibrarSucesso();
    atualizarItem(item.id, { comparecimento: opcao }).catch((e) => {
      console.error('Erro ao marcar comparecimento:', e);
      mostrarErro('Não foi possível salvar. Confira a internet e tente de novo.');
    });
    // Cancelada e já lançada em Finanças (lançada antes da 1.19.5, ou na
    // data de hoje): pergunta se exclui de lá também.
    if (opcao === 'cancelada' && item.financasRef) {
      abrirDepoisDeFechar(() => setCanceladaComGasto(item));
      return;
    }
    mostrarAviso(opcao === 'cancelada' ? 'Marcada como cancelada.' : 'Marcada como não comparecida.');
  };

  // Exclui o lançamento ligado (gasto, ou a compra inteira no cartão).
  const excluirLancamento = async (ref) => {
    if (ref.tipo === 'gasto') await deleteGasto(ref.id);
    else await excluirGrupoInteiro(ref.idCompra);
  };

  const excluirGastoDaCancelada = async () => {
    const item = canceladaComGasto;
    setCanceladaComGasto(null);
    try {
      await excluirLancamento(item.financasRef);
      // Desliga e marca como respondido: editar depois não pergunta de novo.
      await atualizarItem(item.id, { financas: 'nao', financasRef: null });
      mostrarAviso('Marcada como cancelada e excluída de Finanças.');
    } catch (e) {
      console.error('Erro ao excluir o lançamento da cancelada:', e);
      mostrarErro('Não foi possível excluir de Finanças. Confira lá e exclua à mão.');
    }
  };

  // "Agendamento" dentro do Como foi: troca de janela.
  const comoFoiParaAgendamento = () => {
    const item = comoFoiItem;
    setComoFoiVisivel(false);
    abrirDepoisDeFechar(() => abrirAgendamento(item));
  };

  const salvar = async (form) => {
    const dados = dadosParaSalvar(form, membroId);
    setSalvando(true);
    try {
      let salvo;
      if (editando) {
        await atualizarItem(editando.id, dados);
        salvo = { ...editando, ...dados };
        levarParaFinancas(editando, salvo);
      } else {
        const id = await criarItem(dados);
        salvo = { id, ...dados };
      }
      vibrarSucesso();
      setFormVisivel(false);
      if (devePerguntarGasto(salvo, hoje)) {
        setPerguntaItem(salvo);
        abrirDepoisDeFechar(() => setPerguntaVisivel(true));
      } else if (!salvo.aAgendar && salvo.data >= hoje) {
        // Lembretes (1.22.0): a permissão do celular é pedida aqui, quando a
        // pessoa acabou de marcar algo — depois de o formulário fechar.
        abrirDepoisDeFechar(() => pedirPermissaoSeNuncaPediu());
      }
    } catch (e) {
      console.error('Erro ao salvar consulta/exame:', e);
      setFormVisivel(false);
      mostrarErro('Não foi possível salvar. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  // Consulta ligada a um lançamento: o que mudou vai junto para Finanças.
  // Falhar aqui não desfaz a consulta (já salva) — só avisa.
  const levarParaFinancas = async (antes, depois) => {
    const mudancas = mudancasParaFinancas(antes, depois, membro?.nome);
    if (!mudancas) return;
    const { ref, campos, pendente } = mudancas;
    try {
      if (Object.keys(campos).length > 0) {
        if (ref.tipo === 'gasto') await updateGasto(ref.id, campos);
        else await updateCartao(ref.parcelaId, campos);
      }
      mostrarAviso(
        pendente.length > 0
          ? `No cartão, ${pendente.join(' e ')} não mudam sozinhos: ajuste a compra em Finanças.`
          : 'Atualizado também em Finanças.'
      );
    } catch (e) {
      console.error('Erro ao atualizar Finanças pela consulta:', e);
      mostrarAviso('Não foi possível atualizar Finanças. Confira lá e ajuste à mão.');
    }
  };

  // `comFinancas`: exclui também o lançamento ligado (a pessoa escolheu).
  const excluir = async (comFinancas = false) => {
    setFormVisivel(false);
    const ref = editando.financasRef;
    try {
      await excluirItem(editando.id);
    } catch (e) {
      console.error('Erro ao excluir consulta/exame:', e);
      mostrarErro('Não foi possível excluir. Confira a internet e tente de novo.');
      return;
    }
    if (!comFinancas || !ref) return;
    try {
      await excluirLancamento(ref);
      mostrarAviso('Excluído também de Finanças.');
    } catch (e) {
      console.error('Erro ao excluir o lançamento ligado:', e);
      mostrarErro('A consulta foi excluída, mas o lançamento continua em Finanças. Exclua por lá.');
    }
  };

  // ---------- Ficha ----------
  const salvarFichaDoMembro = async ({ dataNascimento, sexo, ...restoDaFicha }) => {
    setSalvando(true);
    try {
      const mudou = {};
      if (dataNascimento !== (membro.dataNascimento || null)) mudou.dataNascimento = dataNascimento;
      if ((sexo || null) !== (membro.sexo || null)) mudou.sexo = sexo || null;
      if (Object.keys(mudou).length) await atualizarMembro(membroId, mudou);
      await salvarFicha(membroId, { ...restoDaFicha, respondidoEm: ficha?.respondidoEm || hoje });
      vibrarSucesso();
      setFichaVisivel(false);
    } catch (e) {
      console.error('Erro ao salvar a ficha:', e);
      setFichaVisivel(false);
      mostrarErro('Não foi possível salvar a ficha. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  // ---------- Registrar em Finanças ----------
  const escolherFinancas = (opcao) => {
    setPerguntaVisivel(false);
    const item = perguntaItem;
    if (opcao === 'nao') {
      atualizarItem(item.id, { financas: 'nao' }).catch((e) => console.warn('Resposta não guardada:', e?.message));
      return;
    }
    const categoriaSaude = categorias.find((c) => normalizarTexto(c.nome) === 'saude');
    const data = formatarDataParaExibicao(item.data);
    const comuns = {
      descricao: descricaoDoGasto(item, membro?.nome),
      categoria: categoriaSaude ? { id: categoriaSaude.id, nome: categoriaSaude.nome } : null,
    };
    // "Pago" vem sempre desmarcado: a pessoa confirma no formulário se já
    // pagou (antes, data passada entrava como paga — 2026-11-25).
    setCriacao({
      tipo: opcao,
      item,
      valoresIniciais:
        opcao === 'gasto'
          ? { ...comuns, valor: item.valor, dataVencimento: data }
          : { ...comuns, valorTotal: item.valor, dataCompra: data },
    });
    abrirDepoisDeFechar(() => setCriacaoVisivel(true));
  };

  // Formulário de Finanças salvo: grava o lançamento e marca a consulta como
  // registrada (não pergunta de novo). Cancelar não marca nada.
  const salvarLancamento = async (valores) => {
    setCriacaoVisivel(false);
    const [ano, mes] = criacao.item.data.split('-').map(Number);
    let financasRef;
    try {
      if (criacao.tipo === 'gasto') {
        const id = await addGasto({ ...valores, mes, ano });
        financasRef = { tipo: 'gasto', id };
      } else {
        const criado = await addCartao({ ...valores, mes, ano });
        financasRef = { tipo: 'cartao', ...criado };
      }
    } catch (e) {
      console.error('Erro ao registrar em Finanças:', e);
      mostrarErro('Não foi possível registrar em Finanças. Tente de novo editando a consulta.');
      return;
    }
    atualizarItem(criacao.item.id, { financas: criacao.tipo, financasRef }).catch((e) =>
      console.warn('Registro em Finanças não marcado na consulta:', e?.message)
    );
  };

  if (!membro) {
    return (
      <View style={globalStyles.loadingContainer}>
        {carregandoMembros ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Text style={globalStyles.noDataText}>Membro não encontrado</Text>
        )}
      </View>
    );
  }

  const secao = (titulo, lista, explicacao = null) =>
    lista.length > 0 && (
      <View style={{ marginBottom: 12 }}>
        <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: explicacao ? 2 : 8 }]}>{titulo}</Text>
        {!!explicacao && <Text style={[globalStyles.helperText, { marginTop: 0, marginBottom: 8 }]}>{explicacao}</Text>}
        {lista.map((item) => (
          <LinhaConsultaExame key={item.id} item={item} hoje={hoje} aoTocar={() => abrir(item)} />
        ))}
      </View>
    );

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ModernTabs
        tabs={[
          { key: 'consultas', label: 'Consultas', icon: 'stethoscope' },
          { key: 'vacinas', label: 'Vacinas', icon: 'needle' },
          { key: 'remedios', label: 'Remédios', icon: 'pill', pendente: temDoseSemMarcar(remediosDoMembro, new Date()) },
          { key: 'ficha', label: 'Ficha', icon: 'card-account-details-outline', pendente: fichaPendente(ficha) },
        ]}
        activeTab={aba}
        setActiveTab={setAba}
      >
        <ScrollView tabKey="consultas" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <TouchableOpacity
            style={[globalStyles.botaoPrimarioLargo, { marginTop: 0, marginBottom: 16 }]}
            onPress={() => abrir(null)}
          >
            <MaterialCommunityIcons name="plus" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
            <Text style={globalStyles.saveButtonText}>Consulta ou exame</Text>
          </TouchableOpacity>

          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
          ) : agendados.length + aAgendar.length + historico.length === 0 ? (
            <View style={globalStyles.emptyContainer}>
              <MaterialCommunityIcons name="stethoscope" size={48} color={colors.textSecondary} />
              <Text style={globalStyles.noDataText}>Nada registrado ainda</Text>
              <Text style={globalStyles.emptySubtext}>
                Anote as consultas e exames marcados e os que já aconteceram. Os próximos aparecem em cima; quando a
                data passa, eles vão sozinhos para o histórico.
              </Text>
            </View>
          ) : (
            <>
              {secao('Agendados', agendados)}
              {secao('Precisa agendar', aAgendar, 'Ainda sem dia marcado. Quando marcar, abra e escolha a data.')}
              {secao('Histórico', historico, 'Já aconteceram.')}
            </>
          )}
        </ScrollView>

        <ScrollView tabKey="vacinas" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <AbaVacinas
            membro={membro}
            registro={registroDe(membroId)}
            gestacao={gestacao}
            hoje={hoje}
            aoSalvar={(novo) => salvarRegistro(membroId, novo)}
            aoErro={mostrarErro}
            uf={uf}
            aoMudarEstado={abrirEstado}
          />
        </ScrollView>

        <ScrollView tabKey="remedios" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <AbaRemedios
            membroId={membroId}
            proprio={isMembroProprietario(membro)}
            remedios={remediosDoMembro}
            aoCriar={criarRemedio}
            aoAtualizar={atualizarRemedio}
            aoExcluir={excluirRemedio}
            aoErro={mostrarErro}
          />
        </ScrollView>

        <ScrollView tabKey="ficha" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <TouchableOpacity
            style={[globalStyles.botaoPrimarioLargo, { marginTop: 0, marginBottom: 16 }]}
            onPress={() => {
              vibrarLeve();
              navigation.navigate('MostrarFicha', { membroId });
            }}
          >
            <MaterialCommunityIcons name="card-account-details-outline" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
            <Text style={globalStyles.saveButtonText}>Mostrar ficha</Text>
          </TouchableOpacity>

          <View style={globalStyles.card}>
            {!ficha?.respondidoEm ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={globalStyles.pontoPendente} />
                <Text style={globalStyles.fichaAviso}>Falta responder se tem plano</Text>
              </View>
            ) : planoPendente(ficha) ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={globalStyles.pontoPendente} />
                <Text style={globalStyles.fichaAviso}>Tem plano: falta preencher os dados</Text>
              </View>
            ) : !ficha.temPlano ? (
              <Text style={globalStyles.listItemSubtitle}>Sem plano de saúde (consultas vêm como SUS).</Text>
            ) : null}

            <ResumoFicha
              membro={membro}
              ficha={ficha}
              hoje={hoje}
              ultimaMedida={medidasDoMembro(itens, membroId, ficha)[0]}
              remediosEmUso={remediosDoMembro.filter((r) => estaNaLista(r, new Date()))}
              estado={{ uf, daFamilia: ficha?.uf === undefined, pendente: estadoPendente(ufFamilia, ficha), aoMudar: abrirEstado }}
            />

            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 20, paddingVertical: 10 }]}
              onPress={() => {
                vibrarLeve();
                setFichaVisivel(true);
              }}
            >
              <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={globalStyles.botaoContornoTexto}>Editar ficha</Text>
            </TouchableOpacity>
            {/* Medidas e gráficos (1.19.4): peso, altura, curvas da OMS, pressão, glicemia, grau... */}
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 10, paddingVertical: 10 }]}
              onPress={() => {
                vibrarLeve();
                navigation.navigate('MedidasSaude', { membroId });
              }}
            >
              <MaterialCommunityIcons name="chart-line" size={18} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={globalStyles.botaoContornoTexto}>Medidas e gráficos</Text>
            </TouchableOpacity>
            {/* Marcos do desenvolvimento (1.20.15): criança até 6 anos */}
            {mostraDesenvolvimento(membro.dataNascimento, hoje, ficha) && (
              <>
                <TouchableOpacity
                  style={[globalStyles.botaoContorno, { marginTop: 10, paddingVertical: 10 }]}
                  onPress={() => {
                    vibrarLeve();
                    navigation.navigate('DesenvolvimentoSaude', { membroId });
                  }}
                >
                  <MaterialCommunityIcons name="human-child" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                  <Text style={globalStyles.botaoContornoTexto}>Desenvolvimento</Text>
                </TouchableOpacity>
                {!!resumoDesenvolvimento(ficha, membro.dataNascimento, hoje) && (
                  <Text style={globalStyles.helperText}>{resumoDesenvolvimento(ficha, membro.dataNascimento, hoje)}</Text>
                )}
              </>
            )}
          </View>
          {podeTerGestacao(membro.dataNascimento, hoje, membro.sexo) && (
            <View style={[globalStyles.card, { marginTop: 16 }]}>
              <Text style={globalStyles.fichaRotulo}>Gestação</Text>
              {gestacao ? (
                <>
                  <Text style={globalStyles.fichaValor}>
                    {semanasDeGestacao(gestacao.dpp, hoje)}ª semana · parto previsto para{' '}
                    {formatarDataParaExibicao(gestacao.dpp).replace(/-/g, '/')}
                  </Text>
                  <Text style={globalStyles.listItemSubtitle}>
                    {(() => {
                      const n = preNatalDaGestacao(doMembro(itens, membroId), gestacao.id).length;
                      return n === 0
                        ? 'Nenhuma consulta ou exame de pré-natal ainda. Marque "Pré-natal" ao anotar.'
                        : n === 1
                          ? '1 consulta ou exame de pré-natal.'
                          : `${n} consultas e exames de pré-natal.`;
                    })()}
                  </Text>
                  <TouchableOpacity
                    style={[globalStyles.botaoContorno, { marginTop: 16, paddingVertical: 10 }]}
                    onPress={() => {
                      vibrarLeve();
                      navigation.navigate('Gestacao', { gestacaoId: gestacao.id });
                    }}
                  >
                    <MaterialCommunityIcons name="human-pregnant" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                    <Text style={globalStyles.botaoContornoTexto}>Abrir a Gestação</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={[globalStyles.botaoContorno, { marginTop: 12, paddingVertical: 10 }]}
                  onPress={() => {
                    vibrarLeve();
                    navigation.navigate('Gestacao', { novaPara: membroId, membroInicial: membroId });
                  }}
                >
                  <MaterialCommunityIcons name="baby-carriage" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                  <Text style={globalStyles.botaoContornoTexto}>Acompanhar gestação</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

        </ScrollView>

      </ModernTabs>

      <ConsultaExameModal
        visivel={formVisivel}
        item={editando}
        dataInicial={dataNova}
        preNatalInicial={preNatalNovo}
        ficha={ficha}
        gestacao={gestacao}
        ocupado={salvando}
        aoSalvar={salvar}
        aoExcluir={excluir}
        aoFechar={() => setFormVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <ConfirmarComparecimentoModal
        visivel={confirmarVisivel}
        item={comoFoiItem}
        aoEscolher={confirmarComparecimento}
        aoFechar={() => setConfirmarVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <ComoFoiModal
        visivel={comoFoiVisivel}
        item={comoFoiItem}
        anterior={comoFoiItem ? ultimaVez(itens, comoFoiItem) : null}
        hoje={hoje}
        idadeMeses={idadeEmMeses(membro.dataNascimento, hoje)}
        historico={
          comoFoiVisivel
            ? { registros: registrosDoMembro(itens, ficha, membroId), sexo: sexoDaCurva(membro, ficha).sexo, nascimento: membro.dataNascimento || null }
            : null
        }
        ocupado={salvando}
        aoSalvar={salvarComoFoi}
        aoEditarAgendamento={comoFoiParaAgendamento}
        aoFechar={() => setComoFoiVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />


      <AlertaModal
        visible={!!canceladaComGasto}
        onClose={() => setCanceladaComGasto(null)}
        titulo="Excluir de Finanças?"
        mensagem={
          canceladaComGasto
            ? `"${canceladaComGasto.titulo}" foi lançada em Finanças${
                Number(canceladaComGasto.valor) > 0 ? ` (${formatarBRL(canceladaComGasto.valor)})` : ''
              }. Como foi cancelada, excluir o lançamento de lá também?${
                canceladaComGasto.financasRef?.tipo === 'cartao' ? ' No cartão, sai a compra inteira (todas as parcelas).' : ''
              }\n\nSe já pagou e não teve reembolso, mantenha.`
            : ''
        }
        icone="cash-remove"
        corIcone={colors.error}
        botoes={[
          { texto: 'Manter', onPress: () => setCanceladaComGasto(null) },
          { texto: 'Excluir', style: 'destructive', onPress: excluirGastoDaCancelada },
        ]}
      />


      <FichaSaudeModal
        visivel={fichaVisivel}
        membro={membro}
        ficha={ficha}
        ocupado={salvando}
        aoSalvar={salvarFichaDoMembro}
        aoFechar={() => setFichaVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <EstadoModal
        visivel={estadoVisivel}
        titulo={`Estado de ${membro?.nome || ''}`}
        valor={ficha?.uf}
        familia={nomeDoEstado(ufFamilia) || ''}
        aoSalvar={salvarEstado}
        aoFechar={() => setEstadoVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <RegistrarGastoModal
        visivel={perguntaVisivel}
        item={perguntaItem}
        aoEscolher={escolherFinancas}
        aoFechar={() => setPerguntaVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <ModalCriacao
        visivel={criacaoVisivel}
        aoFechar={() => setCriacaoVisivel(false)}
        aoSalvar={salvarLancamento}
        tipo={criacao?.tipo}
        titulo={criacao?.tipo === 'cartao' ? 'Compra no cartão' : 'Novo gasto'}
        valoresIniciais={criacao?.valoresIniciais}
        modoCalculoInicial={criacao?.tipo === 'cartao' ? 'total' : undefined}
      />

      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />
      <AvisoDesfazer aviso={aviso} aoFechar={fecharAviso} />
    </SafeAreaView>
  );
}
