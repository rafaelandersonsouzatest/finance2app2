import { useState, useMemo, useLayoutEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, Keyboard } from 'react-native';
// Rolagem do gesture-handler: quando a lista começa a rolar, o "arrastar para
// excluir" dos itens desiste (com a do React Native, um dedo meio torto
// prendia o item em vez de rolar).
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { useVisibility } from '../contexts/VisibilityContext';
import { useMercado } from '../hooks/useMercado';
import { useGastos } from '../hooks/useGastos';
import { useCartoes } from '../hooks/useCartoes';
import { useCategorias } from '../hooks/useCategorias';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { formatarBRL } from '../utils/formatarValor';
import { normalizarParaISO } from '../utils/formatarData';
import {
  resumoLista,
  totalItemCentavos,
  centavosParaReais,
  formatarQuantidade,
  unidadeMercado,
  chaveProduto,
  historicoDePrecos,
  compararPreco,
  produtosConhecidos,
  sugerirItens,
  filtrarItensPorTexto,
  semItensDaLista,
  agruparPorSecao,
  mercadosConhecidos,
  normalizarTexto,
  novoItem,
  produtoPorCodigo,
  secaoDoNome,
  reaisParaCentavos,
  buscarEmFontes,
  produtoParaBaseCompartilhada,
} from '../utils/mercado';
import { buscarProdutoOpenFoodFacts } from '../utils/openFoodFacts';
import { useCurrencyInput } from '../hooks/useCurrencyInput';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import ItemCompraModal from '../components/mercado/ItemCompraModal';
import LeitorCodigoModal from '../components/mercado/LeitorCodigoModal';
import OrdemSecoesModal from '../components/mercado/OrdemSecoesModal';
import FinalizarCompraModal from '../components/mercado/FinalizarCompraModal';
import ModalCriacao from '../components/ModalCriacao';
import JanelaModal from '../components/JanelaModal';
import AreaFormulario from '../components/AreaFormulario';
import AlertaModal from '../components/AlertaModal';
import SeloTestador from '../components/SeloTestador';
import { BotoesDaTela } from '../components/CabecalhoDoModulo';

// Uma lista de compras do Mercado (2026-10-26): adicionar itens com
// autocompletar, marcar o que já está no carrinho, total na hora, comparação
// com o preço das compras anteriores e "Finalizar compra", que pode virar um
// gasto ou uma compra no cartão em Finanças (com o formulário de sempre, já
// preenchido). Regras e cálculos: utils/mercado.js; dados: hooks/useMercado.js.

const reais = (centavos) => formatarBRL(centavosParaReais(centavos)) || 'R$ 0,00';

// Item comprado volta para a lista. O total pago da última vez sai (a
// quantidade pode mudar); fica o preço da unidade, como estimativa.
const paraComprarDeNovo = (item) => ({ ...item, comprado: false, noCarrinho: false, totalInformadoCentavos: null });

// Linha de comparação de preço de um item (com a compra anterior mais recente).
function textoComparacao(item, historico) {
  const c = compararPreco(historico, item.precoCentavos, item.unidade);
  if (!c) return null;
  const onde = c.ultimo.mercado ? ` (${c.ultimo.mercado})` : '';
  if (c.diferencaCentavos === null) {
    return { texto: `Última vez: ${reais(c.ultimo.precoCentavos)}/${c.ultimo.precoPor}${onde}`, estilo: null };
  }
  if (c.diferencaCentavos > 0) {
    return { texto: `▲ ${reais(c.diferencaCentavos)} a mais que da última vez${onde}`, estilo: globalStyles.textExpense };
  }
  if (c.diferencaCentavos < 0) {
    return { texto: `▼ ${reais(-c.diferencaCentavos)} a menos que da última vez${onde}`, estilo: globalStyles.textPositive };
  }
  return { texto: `Mesmo preço da última vez${onde}`, estilo: null };
}

export default function ListaComprasScreen({ route, navigation }) {
  const { listaId } = route.params;
  const insets = useSafeAreaInsets();
  const { formatValue } = useVisibility();
  const {
    listas,
    compras,
    loading,
    atualizarLista,
    excluirLista,
    finalizarCompra,
    buscarCodigoPessoal,
    buscarCodigoCompartilhado,
    guardarCodigo,
    avisarProdutoErrado,
  } = useMercado();

  // A compra entra no mês de hoje em Finanças.
  const hoje = new Date();
  const mes = hoje.getMonth() + 1;
  const ano = hoje.getFullYear();
  const { addGasto } = useGastos(mes, ano);
  const { addCartao } = useCartoes(mes, ano);
  const { categorias } = useCategorias();

  const lista = listas.find((l) => l.id === listaId);
  const itens = lista?.itens || [];
  const resumo = resumoLista(itens);
  // Campo único "Adicionar ou procurar" (2026-11-15, antes havia uma lupa à
  // parte): enquanto digita, a lista mostra só os itens com aquele nome (os
  // totais continuam sendo da lista toda) e as sugestões, o que não está nela.
  const [texto, setTexto] = useState('');
  const itensVisiveis = useMemo(() => filtrarItensPorTexto(itens, texto), [itens, texto]);
  const grupos = useMemo(
    () => agruparPorSecao(itensVisiveis, lista?.ordemSecoes),
    [itensVisiveis, lista?.ordemSecoes]
  );
  const conhecidos = useMemo(() => produtosConhecidos(compras), [compras]);
  const mercados = useMemo(() => mercadosConhecidos(compras), [compras]);

  // Todas as sugestões (para aproveitar unidade/preço de um nome digitado) e
  // as mostradas (sem o que já está na lista, que aparece logo abaixo).
  const todasSugestoes = useMemo(() => sugerirItens(texto, conhecidos), [texto, conhecidos]);
  const sugestoes = useMemo(() => semItensDaLista(todasSugestoes, itens), [todasSugestoes, itens]);

  // Item aberto na janela (fica guardado enquanto ela fecha). `avisoItem`: dica
  // no topo da janela (ex.: código lido, produto não encontrado).
  const [itemVisivel, setItemVisivel] = useState(false);
  const [itemEmEdicao, setItemEmEdicao] = useState(null);
  const [avisoItem, setAvisoItem] = useState(null);
  const [leitorVisivel, setLeitorVisivel] = useState(false);
  const [buscandoCodigo, setBuscandoCodigo] = useState(false);
  const [orcamentoVisivel, setOrcamentoVisivel] = useState(false);
  const [orcamentoReais, setOrcamentoReais] = useState(0);
  const {
    texto: orcamentoTexto,
    handleChange: mudarOrcamento,
    setTexto: setOrcamentoTexto,
  } = useCurrencyInput(0, setOrcamentoReais);
  const [corredoresVisivel, setCorredoresVisivel] = useState(false);
  const [finalizarVisivel, setFinalizarVisivel] = useState(false);
  // Formulário de Finanças já preenchido (gasto ou cartão). `criacao` fica
  // guardado enquanto a janela fecha, para o formulário não mudar no meio.
  const [criacaoVisivel, setCriacaoVisivel] = useState(false);
  const [criacao, setCriacao] = useState(null);
  const [renomearVisivel, setRenomearVisivel] = useState(false);
  const [novoNome, setNovoNome] = useState('');
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [aviso, setAviso] = useState(null);
  // Uma janela só abre depois que a anterior terminou de fechar (iPhone:
  // hooks/useTrocaDeModal.js).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  const historicoDoItem = (item) => historicoDePrecos(compras, chaveProduto(item.nome, item.tamanho));

  useLayoutEffect(() => {
    navigation.setOptions({
      title: lista?.nome || route.params?.nome || 'Lista',
      headerRight: () =>
        lista ? (
          <BotoesDaTela>
            <SeloTestador recurso="mercado" />
            <TouchableOpacity
              style={globalStyles.cabecalhoBotao}
              onPress={() => {
                setNovoNome(lista.nome);
                setRenomearVisivel(true);
              }}
              accessibilityLabel="Renomear lista"
            >
              <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={globalStyles.cabecalhoBotao} onPress={() => setConfirmarExclusao(true)} accessibilityLabel="Excluir lista">
              <MaterialCommunityIcons name="trash-can-outline" size={16} color={colors.textPrimary} />
            </TouchableOpacity>
          </BotoesDaTela>
        ) : null,
    });
  }, [navigation, lista?.nome, !!lista]);

  const mostrarErro = (mensagem) => setAviso({ titulo: 'Ops', mensagem, icone: 'alert-circle-outline', cor: colors.expense });

  const salvarItens = (novos) =>
    atualizarLista(listaId, { itens: novos }).catch((e) => {
      console.error('Erro ao salvar a lista:', e);
      mostrarErro('Não foi possível salvar a lista. Confira a internet e tente de novo.');
    });

  // Adiciona um item (sugestão tocada ou nome digitado) abrindo a janela do
  // item, para já pôr quantidade, unidade e preço — só entra na lista ao
  // Salvar. Se o mesmo produto já está na lista, abre o que existe (não
  // duplica); se já foi comprado nesta lista, ao salvar volta para a lista.
  const adicionar = (base) => {
    vibrarLeve();
    Keyboard.dismiss();
    const chave = chaveProduto(base.nome, base.tamanho);
    const existente = itens.find((i) => chaveProduto(i.nome, i.tamanho) === chave);
    setTexto('');
    if (existente?.comprado) {
      abrirItem(paraComprarDeNovo(existente), 'Você já comprou este produto nesta lista. Ao salvar, ele volta para a lista.');
    } else if (existente) {
      abrirItem(existente, 'Este produto já está na lista.');
    } else {
      abrirItem(novoItem(base));
    }
  };

  const adicionarDigitado = () => {
    const nome = texto.trim();
    if (!nome) return;
    // Nome igual a uma sugestão: aproveita unidade, seção e último preço dela.
    const igual = todasSugestoes.find((s) => normalizarTexto(s.nome) === normalizarTexto(nome));
    adicionar(igual || { nome });
  };

  // Círculo: na lista → carrinho → na lista; um item já comprado volta para a lista.
  const alternarCarrinho = (item) => {
    vibrarLeve();
    salvarItens(
      itens.map((i) => {
        if (i.id !== item.id) return i;
        return i.comprado ? paraComprarDeNovo(i) : { ...i, noCarrinho: !i.noCarrinho };
      })
    );
  };

  // "Comprar de novo": todos os comprados voltam para a lista.
  const comprarTudoDeNovo = () => {
    vibrarLeve();
    salvarItens(itens.map((i) => (i.comprado ? paraComprarDeNovo(i) : i)));
  };

  const abrirItem = (item, avisoDoItem = null) => {
    setItemEmEdicao(item);
    setAvisoItem(avisoDoItem);
    setItemVisivel(true);
  };

  // Salvar: atualiza o item, ou acrescenta (item novo, vindo do leitor).
  // `vinculo` ({ produtoDaBusca, origem }): um código foi vinculado agora —
  // pelo ícone dentro do item ou pelo leitor do topo.
  const salvarItem = (editado, vinculo = null) => {
    setItemVisivel(false);
    // Item com código de barras: guarda no catálogo pessoal (fica mesmo que o
    // item seja apagado). Se o código foi vinculado agora, tenta também o
    // compartilhado com o nome mais completo conhecido (1.25.4) — menos quando
    // o produto veio de lá mesmo (já está cadastrado).
    if (editado.codigoBarras) {
      const doLeitor = buscaDoLeitor.current?.itemId === editado.id ? buscaDoLeitor.current : null;
      if (doLeitor) buscaDoLeitor.current = null;
      const vinculoAgora = vinculo || doLeitor;
      const compartilhado =
        vinculoAgora && vinculoAgora.origem !== 'compartilhado'
          ? produtoParaBaseCompartilhada(editado, vinculoAgora.produtoDaBusca)
          : null;
      guardarCodigo(editado, { compartilhado });
    }
    if (itens.some((i) => i.id === editado.id)) {
      salvarItens(itens.map((i) => (i.id === editado.id ? editado : i)));
    } else {
      const secao = editado.secao && editado.secao !== 'outros' ? editado.secao : secaoDoNome(editado.nome);
      salvarItens([...itens, { ...editado, secao }]);
    }
  };

  const excluirItem = (id) => {
    setItemVisivel(false);
    if (itens.some((i) => i.id === id)) salvarItens(itens.filter((i) => i.id !== id));
  };

  // ---------- Código de barras ----------
  // Ordem da busca (2026-11-14): lista atual → catálogo pessoal → compras
  // finalizadas → Open Food Facts (base revisada) → catálogo compartilhado
  // (digitado por usuários; por isso depois da Open Food Facts). Abre o item
  // já preenchido para conferir quantidade e preço. A busca corre enquanto a
  // câmera fecha.
  // `buscaDoLeitor`: item aberto pelo leitor do topo e o que a busca trouxe
  // ({ itemId, produtoDaBusca, origem }) — ao salvar, vira o vínculo (catálogos).
  const buscaDoLeitor = useRef(null);
  // Item cujo produto veio do catálogo compartilhado: { itemId, codigo, nome }
  // — a janela do item mostra "Produto errado? Nos avise!".
  const [doCompartilhado, setDoCompartilhado] = useState(null);
  // Procura o código nas fontes (sem a lista atual) → { achado, dasCompras }.
  const buscarProduto = async (codigo) => {
    const dasCompras = produtoPorCodigo(codigo, [], compras);
    const achado = await buscarEmFontes(codigo, [
      { origem: 'pessoal', buscar: buscarCodigoPessoal },
      { origem: 'compras', buscar: async () => dasCompras },
      { origem: 'openFoodFacts', buscar: buscarProdutoOpenFoodFacts },
      { origem: 'compartilhado', buscar: buscarCodigoCompartilhado },
    ]);
    return { achado, dasCompras };
  };

  // Ícone de escanear DENTRO do item (1.25.4): a janela do item mostra a
  // resposta. Código em OUTRO item desta lista → repetido.
  const buscarCodigoDoItem = async (codigo, item) => {
    const outro = itens.find((i) => i.codigoBarras === codigo && i.id !== item?.id);
    if (outro) return { tipo: 'repetido', nomeOutro: outro.nome };
    const { achado } = await buscarProduto(codigo);
    if (!achado) return { tipo: 'novo' };
    return { tipo: 'achado', produto: achado.produto, origem: achado.origem };
  };

  const lerCodigo = (codigo) => {
    vibrarLeve();
    setLeitorVisivel(false);
    setBuscandoCodigo(true);
    const busca = (async () => {
      const naLista = itens.find((i) => i.codigoBarras === codigo);
      if (naLista) {
        const item = naLista.comprado ? paraComprarDeNovo(naLista) : naLista;
        return { item, aviso: 'Este produto já está na lista.' };
      }
      // Já comprado antes: o último preço pago vem junto, como estimativa.
      const { achado, dasCompras } = await buscarProduto(codigo);
      if (achado) {
        const daPessoa = achado.origem === 'pessoal' || achado.origem === 'compras';
        const item = novoItem({
          ...achado.produto,
          precoCentavos: dasCompras?.precoCentavos ?? null,
          codigoBarras: codigo,
        });
        if (achado.origem === 'compartilhado') {
          setDoCompartilhado({ itemId: item.id, codigo, nome: achado.produto.nome });
        }
        buscaDoLeitor.current = { itemId: item.id, produtoDaBusca: achado.produto, origem: achado.origem };
        return { item, aviso: daPessoa ? null : 'Confira o nome, a quantidade e o preço.' };
      }
      const item = { ...novoItem({ nome: '', codigoBarras: codigo }), nome: '' };
      buscaDoLeitor.current = { itemId: item.id, produtoDaBusca: null, origem: null };
      return {
        item,
        aviso: 'Produto não encontrado. Digite o nome completo (marca, tipo e tamanho): da próxima vez o app reconhece este código.',
      };
    })();
    abrirDepoisDeFechar(() =>
      busca.then(({ item, aviso: avisoDoItem }) => {
        setBuscandoCodigo(false);
        abrirItem(item, avisoDoItem);
      })
    );
  };

  // ---------- Orçamento e corredores ----------
  const abrirOrcamento = () => {
    const atual = centavosParaReais(lista.orcamentoCentavos);
    setOrcamentoReais(atual);
    setOrcamentoTexto(formatarBRL(atual));
    setOrcamentoVisivel(true);
  };

  const salvarOrcamento = (remover = false) => {
    setOrcamentoVisivel(false);
    const orcamentoCentavos = remover || !orcamentoReais ? null : reaisParaCentavos(orcamentoReais);
    atualizarLista(listaId, { orcamentoCentavos }).catch(() =>
      abrirDepoisDeFechar(() => mostrarErro('Não foi possível salvar o orçamento.'))
    );
  };

  // Nova ordem dos corredores (arrastada na OrdemSecoesModal). O erro só aparece
  // depois que a janela fechar (iPhone: dois modais travam a tela).
  const salvarOrdemSecoes = (ids) => {
    atualizarLista(listaId, { ordemSecoes: ids }).catch(() => {
      setCorredoresVisivel(false);
      abrirDepoisDeFechar(() => mostrarErro('Não foi possível mudar a ordem.'));
    });
  };

  // ---------- Finalizar ----------
  const concluir = async (mercado, lancamento) => {
    try {
      await finalizarCompra(lista, { mercado, lancamento });
      vibrarSucesso();
      return true;
    } catch (e) {
      console.error('Erro ao finalizar a compra:', e);
      return false;
    }
  };

  const escolherPagamento = (opcao, mercado) => {
    setFinalizarVisivel(false);
    if (opcao === 'nenhum') {
      concluir(mercado, null).then((ok) =>
        abrirDepoisDeFechar(() =>
          ok
            ? setAviso({
                titulo: 'Compra finalizada!',
                mensagem: 'Os preços ficaram guardados para comparar na próxima compra.',
                icone: 'check-circle-outline',
                cor: colors.balance,
              })
            : mostrarErro('Não foi possível finalizar a compra. Confira a internet e tente de novo.')
        )
      );
      return;
    }
    const totalReais = centavosParaReais(resumo.totalCarrinhoCentavos);
    const categoriaMercado = categorias.find((c) => normalizarTexto(c.nome) === 'mercado');
    const comuns = {
      descricao: mercado ? `${lista.nome} - ${mercado}` : lista.nome,
      categoria: categoriaMercado ? { id: categoriaMercado.id, nome: categoriaMercado.nome } : null,
    };
    setCriacao(
      opcao === 'gasto'
        ? {
            tipo: 'gasto',
            mercado,
            // Pago no caixa: já entra como pago, com a data de hoje.
            valoresIniciais: { ...comuns, valor: totalReais, pago: true, dataPagamento: normalizarParaISO(hoje) },
          }
        : {
            tipo: 'cartao',
            mercado,
            modoCalculoInicial: 'total',
            valoresIniciais: { ...comuns, valorTotal: totalReais },
          }
    );
    abrirDepoisDeFechar(() => setCriacaoVisivel(true));
  };

  // Formulário de Finanças salvo: grava o lançamento e só então finaliza a
  // compra (cancelar o formulário não finaliza nada).
  const salvarLancamento = async (valores) => {
    setCriacaoVisivel(false);
    try {
      if (criacao.tipo === 'gasto') await addGasto({ ...valores, mes, ano });
      else await addCartao({ ...valores, mes, ano });
    } catch (e) {
      console.error('Erro ao registrar a compra em Finanças:', e);
      abrirDepoisDeFechar(() => mostrarErro('Não foi possível registrar em Finanças. A lista continua como estava.'));
      return;
    }
    const ok = await concluir(criacao.mercado, criacao.tipo);
    if (!ok) {
      abrirDepoisDeFechar(() =>
        mostrarErro('A compra foi registrada em Finanças, mas a lista não foi atualizada. Desmarque os itens à mão.')
      );
    }
  };

  // ---------- Lista: renomear / excluir ----------
  const salvarNome = () => {
    if (!novoNome.trim()) return;
    setRenomearVisivel(false);
    atualizarLista(listaId, { nome: novoNome.trim() }).catch(() =>
      abrirDepoisDeFechar(() => mostrarErro('Não foi possível renomear a lista.'))
    );
  };

  const excluir = async () => {
    setConfirmarExclusao(false);
    try {
      await excluirLista(listaId);
      navigation.goBack();
    } catch (e) {
      console.error('Erro ao excluir lista:', e);
    }
  };

  // Orçamento da lista (opcional): barra pelo carrinho; aviso se o carrinho ou
  // a lista toda passam dele.
  const orcamento = lista?.orcamentoCentavos || 0;
  const passouCarrinho = orcamento > 0 && resumo.totalCarrinhoCentavos > orcamento;
  const passouLista = orcamento > 0 && resumo.totalPrevistoCentavos > orcamento;

  if (!lista) {
    return (
      <View style={globalStyles.loadingContainer}>
        {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={globalStyles.noDataText}>Lista não encontrada</Text>}
      </View>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container} edges={[]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {/* Adicionar item, com autocompletar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput
            style={[globalStyles.input, { flex: 1 }]}
            value={texto}
            onChangeText={setTexto}
            placeholder="Adicionar ou procurar item…"
            placeholderTextColor={colors.textSecondary}
            onSubmitEditing={adicionarDigitado}
            returnKeyType="done"
            blurOnSubmit={false}
          />
          <TouchableOpacity
            style={[globalStyles.saveButton, { paddingHorizontal: 14 }, !texto.trim() && globalStyles.botaoDesabilitado]}
            onPress={adicionarDigitado}
            disabled={!texto.trim()}
            accessibilityLabel="Adicionar"
          >
            <MaterialCommunityIcons name="plus" size={22} color={colors.textOnColor} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[globalStyles.mercadoQuantidadeBotao, { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' }]}
            onPress={() => setLeitorVisivel(true)}
            accessibilityLabel="Ler código de barras"
          >
            <MaterialCommunityIcons name="barcode-scan" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Ações da lista: orçamento e ordem dos corredores */}
        <View style={{ flexDirection: 'row', gap: 20, marginTop: 10 }}>
          <TouchableOpacity onPress={abrirOrcamento} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <MaterialCommunityIcons name="wallet-outline" size={16} color={colors.primary} />
            <Text style={[globalStyles.textoAcaoPequena, globalStyles.textAccent]}>
              {lista.orcamentoCentavos ? `Orçamento: ${reais(lista.orcamentoCentavos)}` : 'Definir orçamento'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setCorredoresVisivel(true)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            <MaterialCommunityIcons name="swap-vertical" size={16} color={colors.primary} />
            <Text style={[globalStyles.textoAcaoPequena, globalStyles.textAccent]}>Ordem dos corredores</Text>
          </TouchableOpacity>
        </View>

        {buscandoCodigo && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
            <ActivityIndicator color={colors.primary} />
            <Text style={globalStyles.textSecondary}>Procurando o produto…</Text>
          </View>
        )}

        {sugestoes.length > 0 && (
          <View style={[globalStyles.mercadoSugestoes, { marginTop: 4 }]}>
            {sugestoes.map((s) => (
              <TouchableOpacity
                key={`${s.nome}|${s.tamanho}|${s.conhecido ? 1 : 0}`}
                style={[globalStyles.mercadoSugestaoItem, globalStyles.rowBetween]}
                onPress={() => adicionar(s)}
              >
                <Text style={globalStyles.listItemTitle}>
                  {s.nome}
                  {s.tamanho ? <Text style={globalStyles.listItemSubtitle}> {s.tamanho}</Text> : null}
                </Text>
                {Number.isFinite(s.precoCentavos) && (
                  <Text style={globalStyles.listItemSubtitle}>
                    {reais(s.precoCentavos)}/{unidadeMercado(s.unidade).precoPor}
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {itens.length === 0 ? (
          <View style={globalStyles.emptyContainer}>
            <MaterialCommunityIcons name="cart-outline" size={48} color={colors.textSecondary} />
            <Text style={globalStyles.noDataText}>Lista vazia</Text>
            <Text style={globalStyles.emptySubtext}>
              Digite acima o que precisa comprar. No mercado, toque no círculo para pôr no carrinho.
            </Text>
          </View>
        ) : itensVisiveis.length === 0 ? (
          <View style={globalStyles.emptyContainer}>
            <Text style={globalStyles.emptySubtext}>
              “{texto.trim()}” ainda não está na lista. Toque em + para adicionar.
            </Text>
          </View>
        ) : (
          grupos.map(({ secao, itens: doGrupo }) => (
            <View key={secao.id} style={{ marginTop: 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <MaterialCommunityIcons name={secao.icone} size={16} color={colors.textSecondary} />
                <Text style={[globalStyles.mercadoSecaoTitulo, { flex: 1 }]}>{secao.nome}</Text>
                {secao.id === 'comprados' && (
                  <TouchableOpacity onPress={comprarTudoDeNovo} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Text style={[globalStyles.textoAcaoPequena, globalStyles.textAccent]}>Comprar de novo</Text>
                  </TouchableOpacity>
                )}
              </View>
              {doGrupo.map((item) => {
                // Comprado: sem comparação (acabou de ser o "da última vez").
                const comparacao = item.comprado ? null : textoComparacao(item, historicoDoItem(item));
                const temPreco = Number.isFinite(item.precoCentavos);
                const porTotal = Number.isFinite(item.totalInformadoCentavos);
                const marcado = item.noCarrinho || item.comprado;
                const u = unidadeMercado(item.unidade);
                let detalhePreco = ' · toque para pôr o preço';
                if (porTotal) detalhePreco = ` · total pago (${reais(item.precoCentavos)}/${u.precoPor})`;
                else if (temPreco) detalhePreco = ` × ${reais(item.precoCentavos)}${u.precoPor !== item.unidade ? `/${u.precoPor}` : ''}`;
                return (
                  // Arrastar para a esquerda mostra o botão de excluir. Só começa
                  // depois de 30 px para o lado (o padrão, 10 px, pegava o dedo
                  // de quem só queria rolar a lista).
                  <ReanimatedSwipeable
                    key={item.id}
                    dragOffsetFromRight={-30}
                    dragOffsetFromLeft={30}
                    friction={2}
                    rightThreshold={40}
                    overshootRight={false}
                    renderRightActions={() => (
                      <TouchableOpacity
                        style={[
                          globalStyles.mercadoArrastarExcluir,
                          { width: 76, marginLeft: 8, marginTop: 2, marginRight: 2, marginBottom: 10, justifyContent: 'center', alignItems: 'center' },
                        ]}
                        onPress={() => excluirItem(item.id)}
                        accessibilityLabel={`Excluir ${item.nome}`}
                      >
                        <MaterialCommunityIcons name="trash-can-outline" size={24} color={colors.textOnColor} />
                      </TouchableOpacity>
                    )}
                  >
                  <TouchableOpacity
                    style={globalStyles.listItem}
                    onPress={() => abrirItem(item)}
                  >
                    <View style={[globalStyles.listItemContent, marcado && globalStyles.mercadoItemNoCarrinho]}>
                      <TouchableOpacity
                        onPress={() => alternarCarrinho(item)}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        style={{ marginRight: 12 }}
                        accessibilityLabel={
                          item.comprado ? 'Comprar de novo' : item.noCarrinho ? 'Tirar do carrinho' : 'Pôr no carrinho'
                        }
                      >
                        <MaterialCommunityIcons
                          name={marcado ? 'check-circle' : 'checkbox-blank-circle-outline'}
                          size={26}
                          color={marcado ? colors.balance : colors.textSecondary}
                        />
                      </TouchableOpacity>
                      <View style={globalStyles.listItemInfo}>
                        <Text style={[globalStyles.listItemTitle, marcado && globalStyles.mercadoTextoRiscado]}>
                          {item.nome}
                          {item.tamanho ? <Text style={globalStyles.listItemSubtitle}> {item.tamanho}</Text> : null}
                        </Text>
                        <Text style={globalStyles.listItemSubtitle}>
                          {formatarQuantidade(item.quantidade)} {item.unidade}
                          {detalhePreco}
                        </Text>
                        {comparacao && (
                          <Text style={[globalStyles.listItemSubtitle, comparacao.estilo]}>{comparacao.texto}</Text>
                        )}
                      </View>
                    </View>
                    {temPreco && (
                      <Text style={[globalStyles.listItemAmount, marcado && globalStyles.mercadoItemNoCarrinho]}>
                        {formatValue(centavosParaReais(totalItemCentavos(item)))}
                      </Text>
                    )}
                  </TouchableOpacity>
                  </ReanimatedSwipeable>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      {/* Barra de baixo: total do carrinho e Finalizar */}
      {itens.length > 0 && (
        <View style={[globalStyles.mercadoRodape, { padding: 16, paddingBottom: 16 + insets.bottom }]}>
          {!!orcamento && (
            <View style={[globalStyles.progressBackground, { marginBottom: 10 }]}>
              <View
                style={[
                  globalStyles.progressFill,
                  passouCarrinho && globalStyles.mercadoOrcamentoEstourado,
                  { width: `${Math.min(100, (resumo.totalCarrinhoCentavos / orcamento) * 100)}%` },
                ]}
              />
            </View>
          )}
          <View style={[globalStyles.rowBetween, { alignItems: 'flex-end' }]}>
            <View>
              <Text style={globalStyles.textSecondary}>
                No carrinho · {resumo.itensNoCarrinho} de {resumo.totalItens}
              </Text>
              <Text style={globalStyles.mercadoRodapeTotal}>{formatValue(centavosParaReais(resumo.totalCarrinhoCentavos))}</Text>
              <Text style={globalStyles.textSecondary}>
                Lista toda: {formatValue(centavosParaReais(resumo.totalPrevistoCentavos))}
                {resumo.itensSemPreco > 0 ? ` (${resumo.itensSemPreco} sem preço)` : ''}
              </Text>
              {!!orcamento && (
                <Text style={[globalStyles.textSecondary, passouCarrinho || passouLista ? globalStyles.textPending : null]}>
                  {passouCarrinho
                    ? `Passou ${formatValue(centavosParaReais(resumo.totalCarrinhoCentavos - orcamento))} do orçamento`
                    : passouLista
                      ? `A lista toda passa ${formatValue(centavosParaReais(resumo.totalPrevistoCentavos - orcamento))} do orçamento`
                      : `Restam ${formatValue(centavosParaReais(orcamento - resumo.totalCarrinhoCentavos))} do orçamento`}
                </Text>
              )}
            </View>
            <TouchableOpacity
              style={[globalStyles.saveButton, resumo.itensNoCarrinho === 0 && globalStyles.botaoDesabilitado]}
              disabled={resumo.itensNoCarrinho === 0}
              onPress={() => setFinalizarVisivel(true)}
            >
              <Text style={globalStyles.saveButtonText}>Finalizar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <ItemCompraModal
        visivel={itemVisivel}
        item={itemEmEdicao}
        aviso={avisoItem}
        historico={itemEmEdicao ? historicoDoItem(itemEmEdicao) : []}
        aoSalvar={salvarItem}
        aoExcluir={excluirItem}
        aoBuscarCodigo={buscarCodigoDoItem}
        aoFechar={() => setItemVisivel(false)}
        aoAvisarProdutoErrado={
          doCompartilhado && itemEmEdicao?.id === doCompartilhado.itemId
            ? (nomeDigitado) => avisarProdutoErrado(doCompartilhado.codigo, doCompartilhado.nome, nomeDigitado)
            : undefined
        }
      />

      <LeitorCodigoModal
        visivel={leitorVisivel}
        aoLer={lerCodigo}
        aoFechar={() => setLeitorVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <JanelaModal visivel={orcamentoVisivel} aoFechar={() => setOrcamentoVisivel(false)} onDismiss={aoTerminarDeFechar}>
        <View style={globalStyles.modalContainer}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>Orçamento da lista</Text>
            <TouchableOpacity onPress={() => setOrcamentoVisivel(false)}>
              <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <AreaFormulario>
            <Text style={globalStyles.label}>Quanto quer gastar nesta compra?</Text>
            <TextInput
              style={globalStyles.input}
              value={orcamentoTexto}
              onChangeText={mudarOrcamento}
              placeholder="R$ 0,00"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
              autoFocus
            />
            <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={() => salvarOrcamento()}>
              <Text style={globalStyles.saveButtonText}>Salvar</Text>
            </TouchableOpacity>
            {!!lista.orcamentoCentavos && (
              <TouchableOpacity style={{ alignItems: 'center', paddingVertical: 14 }} onPress={() => salvarOrcamento(true)}>
                <Text style={globalStyles.textoAcaoPequenaPerigo}>Tirar o orçamento</Text>
              </TouchableOpacity>
            )}
          </AreaFormulario>
        </View>
      </JanelaModal>

      <OrdemSecoesModal
        visivel={corredoresVisivel}
        ordem={lista.ordemSecoes}
        aoMudar={salvarOrdemSecoes}
        aoFechar={() => setCorredoresVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <FinalizarCompraModal
        visivel={finalizarVisivel}
        totalCentavos={resumo.totalCarrinhoCentavos}
        itensNoCarrinho={resumo.itensNoCarrinho}
        mercadoInicial={lista.mercado}
        mercadosSugeridos={mercados}
        aoEscolher={escolherPagamento}
        aoFechar={() => setFinalizarVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <ModalCriacao
        visivel={criacaoVisivel}
        aoFechar={() => setCriacaoVisivel(false)}
        aoSalvar={salvarLancamento}
        tipo={criacao?.tipo}
        titulo={criacao?.tipo === 'cartao' ? 'Compra no cartão' : 'Novo gasto'}
        valoresIniciais={criacao?.valoresIniciais}
        modoCalculoInicial={criacao?.modoCalculoInicial}
      />

      <JanelaModal visivel={renomearVisivel} aoFechar={() => setRenomearVisivel(false)} onDismiss={aoTerminarDeFechar}>
        <View style={globalStyles.modalContainer}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>Renomear lista</Text>
            <TouchableOpacity onPress={() => setRenomearVisivel(false)}>
              <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <AreaFormulario>
            <TextInput
              style={globalStyles.input}
              value={novoNome}
              onChangeText={setNovoNome}
              onSubmitEditing={salvarNome}
              placeholderTextColor={colors.textSecondary}
              autoFocus
            />
            <TouchableOpacity
              style={[globalStyles.botaoPrimarioLargo, !novoNome.trim() && globalStyles.botaoDesabilitado]}
              onPress={salvarNome}
              disabled={!novoNome.trim()}
            >
              <Text style={globalStyles.saveButtonText}>Salvar</Text>
            </TouchableOpacity>
          </AreaFormulario>
        </View>
      </JanelaModal>

      <AlertaModal
        visible={confirmarExclusao}
        onClose={() => setConfirmarExclusao(false)}
        titulo="Excluir lista?"
        mensagem={`"${lista.nome}" e os itens dela serão apagados. As compras já finalizadas continuam guardadas.`}
        icone="trash-can-outline"
        botoes={[
          { texto: 'Cancelar', onPress: () => setConfirmarExclusao(false) },
          { texto: 'Excluir', style: 'destructive', onPress: excluir },
        ]}
      />

      <AlertaModal
        visible={!!aviso}
        onClose={() => setAviso(null)}
        titulo={aviso?.titulo}
        mensagem={aviso?.mensagem}
        icone={aviso?.icone}
        corIcone={aviso?.cor}
      />
    </SafeAreaView>
  );
}
