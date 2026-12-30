// src/components/CartaoCard.js
// Resumo por cartão (Saídas → Cartões → Por Cartão) — deixou de ser um
// simples filtro (total + lista) para ser um resumo de verdade da entidade
// Cartão (Sprint 6): visual do cartão no topo (mesmo CartaoVisual usado em
// Gerenciar Cartões — nenhum componente duplicado), indicadores, e a lista
// de compras enriquecida (descrição, valor total, parcela atual, comprador,
// categoria, status). Ao abrir, busca todo o histórico do cartão (todos os
// meses), não só o mês em exibição — os indicadores (parcelas futuras,
// próximo vencimento) não têm como ser calculados só com os dados do mês
// atual (ver useCartoes.buscarParcelasDoCartao).
import { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import JanelaModal from './JanelaModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { resumoDoCartao, parcelasParaVincular, dadosDeVinculo } from '../utils/cartoes';
import FormularioCartaoModal from './carteira/FormularioCartaoModal';
import AlertaModal from './AlertaModal';
import CartaoVisual from './CartaoVisual';
import { useVisibility } from '../contexts/VisibilityContext';
import { RostoDaPessoa } from './CabecalhoPessoa';
import { membroDoItem } from '../utils/porPessoa';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';

function Indicador({ label, valor, estiloValor }) {
  return (
    <View style={{ width: '50%', paddingVertical: 8, paddingRight: 8 }}>
      <Text style={globalStyles.textSecondary}>{label}</Text>
      <Text style={[globalStyles.indicadorValor, estiloValor]}>{valor}</Text>
    </View>
  );
}

// Uma parcela do mês neste cartão (lista "Compras deste mês").
function ItemParcelaDoMes({ item, onPress, onAdiantar, membro = null }) {
  const { formatValue } = useVisibility();
  const nomeComprador = typeof item.pessoa === 'object' ? item.pessoa?.nome : item.pessoa;
  const nomeCategoria = typeof item.categoria === 'object' ? item.categoria?.nome : item.categoria;
  const status = item.adiantada
    ? { texto: 'Antecipada', estilo: globalStyles.textEarlyPayment }
    : item.pago
    ? { texto: 'Paga', estilo: globalStyles.textPositive }
    : { texto: 'Pendente', estilo: globalStyles.textPending };
  // 🔹 Mesma condição de GastoCartaoCard.js para mostrar o atalho de antecipar.
  const podeAntecipar = (item.totalParcelas || 1) > 1 && !item.pago && !item.adiantada && onAdiantar;

  return (
    <TouchableOpacity style={[globalStyles.listItem, { flexDirection: 'column', alignItems: 'stretch' }]} onPress={onPress}>
      <View style={globalStyles.rowBetween}>
        <Text style={[globalStyles.listItemTitle, { flex: 1, marginRight: 8 }]} numberOfLines={1}>
          {item.descricao}
        </Text>
        <Text style={globalStyles.listItemAmount}>{formatValue(Number(item.valor || 0))}</Text>
      </View>
      <View style={[globalStyles.rowBetween, globalStyles.alignCenter]}>
        {/* 1.25.3: rostinho pequeno de quem comprou, só para membros */}
        {!!membro && (
          <View style={{ marginRight: 6 }}>
            <RostoDaPessoa membro={membro} tamanho={18} />
          </View>
        )}
        <Text style={[globalStyles.textSecondary, { flex: 1, marginRight: 8 }]} numberOfLines={1}>
          {(item.totalParcelas || 1) > 1 ? `Parcela ${item.parcelaAtual}/${item.totalParcelas} · ` : ''}
          {nomeComprador || 'Sem comprador'} · {nomeCategoria || 'Sem categoria'}
        </Text>
        <View style={[globalStyles.row, globalStyles.alignCenter]}>
          {podeAntecipar && (
            <TouchableOpacity
              style={[globalStyles.iconButton, globalStyles.iconButtonWarning, { marginRight: 8 }]}
              onPress={(e) => {
                e.stopPropagation?.();
                onAdiantar(item);
              }}
            >
              <MaterialCommunityIcons name="rocket-launch-outline" size={14} color={colors.pending} />
            </TouchableOpacity>
          )}
          <Text style={[globalStyles.textSmallBold, status.estilo]}>{status.texto}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// =========================================================
// 🔹 `buscarParcelasDoCartao` e `onAdiantarParcelas` vêm de SaidasScreen.js
// (via CartoesScreen.js) — antes, este componente chamava `useCartoes()` e
// `useAdiantamento('cartoes')` por conta própria, criando um par extra de
// listeners do Firestore para CADA cartão cadastrado exibido na aba "Por
// Cartão" (ver ARQUITETURA.md seção 19, Sprint de Saneamento).
//
// Janela de detalhes reformulada (2026-10-22, pedido do usuário): só o MÊS
// selecionado daquele cartão — "Este mês" (fatura, pago, falta, vencimento),
// "Em aberto no cartão" (o que ainda falta pagar de qualquer mês + limite
// disponível) e as compras deste mês. A lista enorme de compras passadas e
// futuras saiu. Contas em utils/cartoes.js (resumoDoCartao, testado).
// =========================================================
export default function CartaoCard({
  cartao = {},
  gastos = [],
  onPressItem,
  onAdiantarParcelas,
  membros = [],
  buscarParcelasDoCartao,
  vincularParcelasAoCartao,
  // Carteira empilhada: `selecionado` = cartão da frente (borda de destaque);
  // `atras` = só a faixa aparece — o toque traz para a frente (aoSelecionar).
  selecionado = false,
  atras = false,
  aoSelecionar,
}) {
  // Recuo da barra de navegação do sistema: o modal é translúcido e vai até
  // a borda de baixo da tela (mesma regra do AreaFormulario/UserMenu).
  const insets = useSafeAreaInsets();
  const { formatValue } = useVisibility();
  const [modalVisivel, setModalVisivel] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [historicoCompleto, setHistoricoCompleto] = useState(null);
  // Tocar numa compra (detalhes) ou no 🚀 (antecipar) abre outra janela, que é
  // da SaidasScreen: no iPhone ela só pode abrir DEPOIS que esta terminar de
  // fechar — senão o iOS recusa e sobra uma camada invisível travando a tela
  // (2026-10-22, achado do usuário; ver useTrocaDeModal).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const trocarPara = (abrirOutra) => {
    setModalVisivel(false);
    abrirDepoisDeFechar(abrirOutra);
  };

  // Abre a janela e busca o histórico (de novo, ao voltar de uma edição).
  const abrirJanela = async () => {
    setModalVisivel(true);
    setCarregando(true);
    try {
      // Todas as parcelas do cartão — só para o "Em aberto no cartão".
      const dados = await buscarParcelasDoCartao({ cartaoId: cartao.id, nomeCartao: cartao.nome });
      setHistoricoCompleto(dados);
    } catch (err) {
      console.error('Erro ao buscar histórico do cartão:', err);
      setHistoricoCompleto(null);
    } finally {
      setCarregando(false);
    }
  };

  // Cartão cadastrado tem id (Carteira); cartão "antigo" é só um nome
  // agrupando compras feitas antes do cadastro de cartões.
  const cadastrado = !!cartao.id;

  // Tocar no cartão dentro da janela: cadastra (antigo) ou edita (cadastrado).
  // O formulário e a confirmação são desenhados DENTRO desta janela (o iPhone
  // aceita modal dentro de modal); entre os dois, troca segura.
  const [formCartaoVisivel, setFormCartaoVisivel] = useState(false);
  const [vinculo, setVinculo] = useState(null); // { cartao, ids, compras } aguardando confirmação
  const [vinculando, setVinculando] = useState(false);
  const trocaInterna = useTrocaDeModal();
  const valoresIniciais = useMemo(
    () => (cadastrado ? null : { nome: cartao.nome, cor: cartao.cor }),
    [cadastrado, cartao.nome, cartao.cor]
  );

  const aoSalvarCartao = async (cartaoSalvo) => {
    if (cadastrado) return;
    // Todas as compras do cartão antigo (não só as do mês): se o histórico
    // não carregou ao abrir a janela, busca agora.
    let todas = historicoCompleto;
    if (!todas) {
      try {
        todas = await buscarParcelasDoCartao({ nomeCartao: cartao.nome });
      } catch (err) {
        console.error('Erro ao buscar compras do cartão antigo:', err);
        return;
      }
    }
    const { ids, compras } = parcelasParaVincular(todas, cartao.nome);
    if (!ids.length || !vincularParcelasAoCartao) return;
    trocaInterna.abrirDepoisDeFechar(() => setVinculo({ cartao: cartaoSalvo, ids, compras }));
  };

  const confirmarVinculo = async () => {
    const pedido = vinculo;
    setVinculando(true);
    try {
      await vincularParcelasAoCartao(pedido.ids, dadosDeVinculo(pedido.cartao));
      setVinculo(null);
      // A lista "Por cartão" se reagrupa sozinha (as compras agora apontam
      // para o cartão cadastrado); esta janela era do cartão antigo.
      setModalVisivel(false);
    } catch (err) {
      console.error('Erro ao vincular compras ao cartão:', err);
      setVinculo({ ...pedido, erro: true });
    } finally {
      setVinculando(false);
    }
  };

  const handlePress = () => {
    vibrarLeve();
    abrirJanela();
  };

  const handleClose = () => setModalVisivel(false);

  const resumo = useMemo(
    () => resumoDoCartao({ parcelasDoMes: gastos, todasParcelas: historicoCompleto || gastos, limite: cartao.limite }),
    [gastos, historicoCompleto, cartao.limite]
  );

  // Vencimento: o dia do cadastro; cartão sem cadastro usa a data da 1ª
  // parcela do mês.
  const vencimentoTexto = cartao.diaVencimento
    ? `Dia ${cartao.diaVencimento}`
    : gastos[0]?.dataVencimento
    ? new Date(gastos[0].dataVencimento + 'T00:00:00').toLocaleDateString('pt-BR')
    : '—';

  // 🔹 Quantas compras (não parcelas) tiveram alguma parcela neste mês —
  // mostrado no próprio desenho do cartão na lista "Por Cartão".
  const comprasNoMesAtual = new Set(gastos.map((g) => g.idCompra || g.id)).size;
  const resumoMesTexto =
    comprasNoMesAtual > 0
      ? `${comprasNoMesAtual} ${comprasNoMesAtual === 1 ? 'compra' : 'compras'} este mês`
      : 'Nenhuma compra este mês';

  // Fatura do mês deste cartão — valor em destaque no desenho do cartão;
  // respeita o olho de ocultar valores.
  const destaqueFatura = { rotulo: 'Fatura do mês', valor: formatValue(resumo.fatura) };

  return (
    <>
      <View style={{ marginBottom: 16 }}>
        <CartaoVisual
          cartao={cartao}
          onPress={atras ? aoSelecionar : handlePress}
          atras={atras}
          nomeNoTopo={atras}
          destaque={destaqueFatura}
          resumoMes={resumoMesTexto}
          etiqueta={cadastrado ? undefined : 'Não cadastrado'}
          selecionado={selecionado}
        />
      </View>

      <JanelaModal visivel={modalVisivel} aoFechar={handleClose} onDismiss={aoTerminarDeFechar}>
        <View style={[globalStyles.modalContainer, { maxHeight: '88%' }, { paddingBottom: 20 + insets.bottom }]}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>{cartao.nome || 'Cartão'}</Text>
            <TouchableOpacity onPress={handleClose}>
              <MaterialCommunityIcons name="close-circle" size={28} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
            <CartaoVisual cartao={cartao} destaque={destaqueFatura} onPress={() => setFormCartaoVisivel(true)} />
            <Text style={[globalStyles.helperText, globalStyles.textCenter, { marginTop: 8 }]}>
              {cadastrado
                ? 'Toque no cartão para editar'
                : 'Cartão não cadastrado — toque no cartão para cadastrar'}
            </Text>

            <View style={globalStyles.divisoriaSecao}>
              <Text style={globalStyles.label}>Este mês</Text>
              <View style={[globalStyles.row, { flexWrap: 'wrap' }]}>
                <Indicador label="Fatura" valor={formatValue(resumo.fatura)} />
                <Indicador label="Vencimento" valor={vencimentoTexto} />
                <Indicador label="Pago" valor={formatValue(resumo.paga)} estiloValor={globalStyles.textPositive} />
                <Indicador label="Falta pagar" valor={formatValue(resumo.falta)} estiloValor={globalStyles.textPending} />
              </View>
            </View>

            <View style={globalStyles.divisoriaSecao}>
              <Text style={globalStyles.label}>Em aberto no cartão</Text>
              {carregando ? (
                <ActivityIndicator color={colors.primary} style={{ marginVertical: 12 }} />
              ) : (
                <View style={[globalStyles.row, { flexWrap: 'wrap' }]}>
                  <Indicador
                    label={`Falta pagar (${resumo.parcelasEmAberto} ${resumo.parcelasEmAberto === 1 ? 'parcela' : 'parcelas'})`}
                    valor={formatValue(resumo.emAberto)}
                  />
                  {resumo.limiteDisponivel !== null && (
                    <Indicador label="Limite disponível" valor={formatValue(resumo.limiteDisponivel)} />
                  )}
                </View>
              )}
            </View>

            <View style={globalStyles.divisoriaSecao}>
              <Text style={globalStyles.label}>Compras deste mês ({gastos.length})</Text>
              {gastos.length > 0 ? (
                gastos.map((item) => (
                  <ItemParcelaDoMes
                    key={item.id}
                    item={item}
                    membro={membroDoItem(item, membros)}
                    // Ao fechar os detalhes (ou a edição) da compra, a SaidasScreen
                    // reabre esta janela (`aoVoltar`, pedido do usuário).
                    onPress={() => trocarPara(() => onPressItem?.(item, { aoVoltar: abrirJanela }))}
                    onAdiantar={onAdiantarParcelas ? (i) => trocarPara(() => onAdiantarParcelas(i)) : undefined}
                  />
                ))
              ) : (
                <Text style={globalStyles.noDataText}>Nenhuma compra neste cartão este mês.</Text>
              )}
            </View>
          </ScrollView>
        </View>

        <FormularioCartaoModal
          visivel={formCartaoVisivel}
          onFechar={() => setFormCartaoVisivel(false)}
          cartao={cadastrado ? cartao : null}
          valoresIniciais={valoresIniciais}
          onSalvo={aoSalvarCartao}
          onDismiss={trocaInterna.aoTerminarDeFechar}
        />

        <AlertaModal
          visible={!!vinculo}
          onClose={() => !vinculando && setVinculo(null)}
          titulo={vinculo?.erro ? 'Não foi possível vincular' : 'Vincular compras antigas?'}
          mensagem={
            vinculo?.erro
              ? 'Tente de novo em instantes. O cartão já foi cadastrado.'
              : `O cartão "${vinculo?.cartao?.nome}" foi cadastrado. Vincular as ${vinculo?.compras} ${
                  vinculo?.compras === 1 ? 'compra antiga' : 'compras antigas'
                } do "${cartao.nome}" a ele? Elas passam a aparecer junto do cartão cadastrado.`
          }
          icone="credit-card-sync-outline"
          corIcone={colors.primary}
          botoes={[
            { texto: 'Agora não', onPress: () => setVinculo(null) },
            { texto: vinculando ? 'Vinculando…' : 'Vincular', onPress: () => !vinculando && confirmarVinculo() },
          ]}
        />
      </JanelaModal>
    </>
  );
}
