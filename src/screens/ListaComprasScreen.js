import { useState, useMemo, useLayoutEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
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
  agruparPorSecao,
  mercadosConhecidos,
  normalizarTexto,
  novoItem,
} from '../utils/mercado';
import ItemCompraModal from '../components/mercado/ItemCompraModal';
import FinalizarCompraModal from '../components/mercado/FinalizarCompraModal';
import ModalCriacao from '../components/ModalCriacao';
import JanelaModal from '../components/JanelaModal';
import AreaFormulario from '../components/AreaFormulario';
import AlertaModal from '../components/AlertaModal';
import SeloTestador from '../components/SeloTestador';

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
  const { listas, compras, loading, atualizarLista, excluirLista, finalizarCompra } = useMercado();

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
  const grupos = useMemo(() => agruparPorSecao(itens), [itens]);
  const conhecidos = useMemo(() => produtosConhecidos(compras), [compras]);
  const mercados = useMemo(() => mercadosConhecidos(compras), [compras]);

  const [texto, setTexto] = useState('');
  const sugestoes = useMemo(() => sugerirItens(texto, conhecidos), [texto, conhecidos]);

  const [itemEmEdicao, setItemEmEdicao] = useState(null);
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
      title: lista?.nome || 'Lista',
      headerRight: () =>
        lista ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <SeloTestador recurso="mercado" />
            <TouchableOpacity
              onPress={() => {
                setNovoNome(lista.nome);
                setRenomearVisivel(true);
              }}
              accessibilityLabel="Renomear lista"
            >
              <MaterialCommunityIcons name="pencil-outline" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setConfirmarExclusao(true)} accessibilityLabel="Excluir lista">
              <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        ) : null,
    });
  }, [navigation, lista?.nome, !!lista]);

  const mostrarErro = (mensagem) => setAviso({ titulo: 'Ops', mensagem, icone: 'alert-circle-outline', cor: colors.expense });

  const salvarItens = (novos) =>
    atualizarLista(listaId, { itens: novos }).catch((e) => {
      console.error('Erro ao salvar a lista:', e);
      mostrarErro('Não foi possível salvar a lista. Confira a internet e tente de novo.');
    });

  // Adiciona um item (sugestão tocada ou nome digitado). Se o mesmo produto já
  // está na lista e ainda não foi pego, soma 1 na quantidade em vez de repetir.
  // Se já foi comprado nesta lista, volta para a lista (não duplica).
  const adicionar = (base) => {
    vibrarLeve();
    const chave = chaveProduto(base.nome, base.tamanho);
    const existente = itens.find((i) => chaveProduto(i.nome, i.tamanho) === chave);
    if (existente?.comprado) {
      salvarItens(itens.map((i) => (i.id === existente.id ? paraComprarDeNovo(i) : i)));
    } else if (existente) {
      if (!unidadeMercado(existente.unidade).decimal) {
        salvarItens(itens.map((i) => (i.id === existente.id ? { ...i, quantidade: (Number(i.quantidade) || 0) + 1 } : i)));
      }
    } else {
      salvarItens([...itens, novoItem(base)]);
    }
    setTexto('');
  };

  const adicionarDigitado = () => {
    const nome = texto.trim();
    if (!nome) return;
    // Nome igual a uma sugestão: aproveita unidade, seção e último preço dela.
    const igual = sugestoes.find((s) => normalizarTexto(s.nome) === normalizarTexto(nome));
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

  const salvarItem = (editado) => {
    setItemEmEdicao(null);
    salvarItens(itens.map((i) => (i.id === editado.id ? editado : i)));
  };

  const excluirItem = (id) => {
    setItemEmEdicao(null);
    salvarItens(itens.filter((i) => i.id !== id));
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
            placeholder="Adicionar item…"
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
        </View>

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
                  <TouchableOpacity
                    key={item.id}
                    style={[globalStyles.listItem, marcado && globalStyles.mercadoItemNoCarrinho]}
                    onPress={() => setItemEmEdicao(item)}
                  >
                    <View style={globalStyles.listItemContent}>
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
                      <Text style={globalStyles.listItemAmount}>{formatValue(centavosParaReais(totalItemCentavos(item)))}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      {/* Barra de baixo: total do carrinho e Finalizar */}
      {itens.length > 0 && (
        <View style={[globalStyles.mercadoRodape, { padding: 16, paddingBottom: 16 + insets.bottom }]}>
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
        visivel={!!itemEmEdicao}
        item={itemEmEdicao}
        historico={itemEmEdicao ? historicoDoItem(itemEmEdicao) : []}
        aoSalvar={salvarItem}
        aoExcluir={excluirItem}
        aoFechar={() => setItemEmEdicao(null)}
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
