import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import { CameraDeCodigo } from './LeitorCodigoModal';
import { SECOES_MERCADO } from '../../config/catalogoMercado';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { useCurrencyInput } from '../../hooks/useCurrencyInput';
import { formatarBRL } from '../../utils/formatarValor';
import { formatarDataParaExibicao } from '../../utils/formatarData';
import {
  UNIDADES_MERCADO,
  unidadeMercado,
  paraNumero,
  formatarQuantidade,
  reaisParaCentavos,
  centavosParaReais,
  totalItemCentavos,
  compararPreco,
  precoDoTotal,
  codigoBateComItem,
  camposAoVincular,
} from '../../utils/mercado';

// Editar um item da lista de compras (Mercado): nome, tamanho, quantidade,
// unidade e preço — da unidade, ou o TOTAL pago ("3 pães deram R$ 10,00": o app
// calcula quanto saiu cada um) —, com o total do item na hora e os preços das
// compras anteriores. `historico` vem da tela (historicoDePrecos de utils/mercado.js).

// Passo dos botões − / + por unidade (granel anda de 100 g / 0,1 kg).
const PASSO = { kg: 0.1, L: 0.5, g: 100 };
const HISTORICO_VISIVEL = 3;

const dataCurta = (iso) => formatarDataParaExibicao(iso).slice(0, 5).replace('-', '/');
const reais = (centavos) => formatarBRL(centavosParaReais(centavos));

// 1.25.4: o ícone ao lado do nome escaneia o código do produto (cinza sem
// código, verde com ✓ quando já vinculado; tocar troca). A câmera e a resposta
// aparecem DENTRO desta janela (nunca outra por cima: iPhone). `aoBuscarCodigo
// (codigo, item)` vem da tela → { tipo: 'repetido', nomeOutro } | { tipo:
// 'achado', produto, origem } | { tipo: 'novo' }. O vínculo só vale ao Salvar:
// `aoSalvar(item, vinculo)`, com vinculo = { produtoDaBusca, origem } quando
// um código foi vinculado agora (a tela guarda nos catálogos).
const nomeDaSecao = (id) => SECOES_MERCADO.find((x) => x.id === id)?.nome || '';
const detalheDoProduto = (p) => [p?.tamanho, nomeDaSecao(p?.secao)].filter(Boolean).join(' · ');

// `aviso`: dica no topo (ex.: produto lido pelo código e não encontrado).
// `aoAvisarProdutoErrado(nomeDigitado)`: só quando o produto veio do catálogo
// compartilhado — mostra "Produto errado? Nos avise!".
export default function ItemCompraModal({
  visivel,
  item,
  aviso,
  historico = [],
  aoSalvar,
  aoExcluir,
  aoFechar,
  aoAvisarProdutoErrado,
  aoBuscarCodigo,
}) {
  const [nome, setNome] = useState('');
  const [tamanho, setTamanho] = useState('');
  const [unidade, setUnidade] = useState('un');
  const [quantidade, setQuantidade] = useState('1');
  // 'unidade': o valor digitado é o preço por un/kg/L…; 'total': é o total pago.
  const [modoPreco, setModoPreco] = useState('unidade');
  const [valorReais, setValorReais] = useState(0);
  const { texto: valorTexto, handleChange: mudarValor, setTexto: setValorTexto } = useCurrencyInput(0, setValorReais);
  // O agradecimento aparece no lugar do link (sem abrir outra janela por cima).
  const [avisoEnviado, setAvisoEnviado] = useState(false);
  // Código de barras: o do item e o vínculo feito agora (vale ao Salvar).
  const [codigoBarras, setCodigoBarras] = useState(null);
  const [vinculo, setVinculo] = useState(null);
  const [secao, setSecao] = useState(null);
  // null (formulário) | 'camera' | 'buscando' | { tipo, codigo, produto, bate }
  const [etapa, setEtapa] = useState(null);
  const [nomeNovo, setNomeNovo] = useState('');

  // Preenche ao abrir com os dados do item tocado.
  useEffect(() => {
    if (!visivel || !item) return;
    setNome(item.nome || '');
    setAvisoEnviado(false);
    setCodigoBarras(item.codigoBarras || null);
    setVinculo(null);
    setSecao(item.secao || null);
    setEtapa(null);
    setTamanho(item.tamanho || '');
    setUnidade(item.unidade || 'un');
    setQuantidade(formatarQuantidade(item.quantidade || 1));
    const porTotal = Number.isFinite(item.totalInformadoCentavos);
    setModoPreco(porTotal ? 'total' : 'unidade');
    const centavos = porTotal ? item.totalInformadoCentavos : item.precoCentavos;
    const valor = Number.isFinite(centavos) ? centavosParaReais(centavos) : 0;
    setValorReais(valor);
    setValorTexto(formatarBRL(valor));
  }, [visivel, item]);

  const u = unidadeMercado(unidade);
  const valorCentavos = valorReais > 0 ? reaisParaCentavos(valorReais) : null;
  const totalInformadoCentavos = modoPreco === 'total' ? valorCentavos : null;
  let precoCentavos = valorCentavos;
  if (modoPreco === 'total') {
    precoCentavos = valorCentavos === null ? null : precoDoTotal(valorCentavos, quantidade, unidade);
  }
  const totalCentavos = totalItemCentavos({ quantidade, unidade, precoCentavos, totalInformadoCentavos });
  const comparacao = compararPreco(historico, precoCentavos, unidade);
  const historicoMesmaUnidade = historico.filter((h) => h.precoPor === u.precoPor);

  // Trocar o modo converte o valor já digitado (preço ↔ total), para não perder.
  const trocarModo = (novo) => {
    if (novo === modoPreco) return;
    let centavos = 0;
    if (valorCentavos !== null) centavos = novo === 'total' ? totalCentavos : precoCentavos || 0;
    setModoPreco(novo);
    setValorReais(centavosParaReais(centavos));
    setValorTexto(formatarBRL(centavosParaReais(centavos)));
  };

  const mudarQuantidade = (sinal) => {
    const passo = PASSO[unidade] || 1;
    const nova = Math.max(0, Math.round((paraNumero(quantidade) + sinal * passo) * 1000) / 1000);
    setQuantidade(formatarQuantidade(nova));
  };

  const salvar = () => {
    if (!nome.trim()) return;
    aoSalvar({
      ...item,
      codigoBarras: codigoBarras || null,
      secao: secao || item.secao || 'outros',
      nome: nome.trim(),
      tamanho: tamanho.trim(),
      unidade,
      quantidade: paraNumero(quantidade) || 1,
      precoCentavos,
      // null (não undefined): o Firestore recusa campo undefined.
      totalInformadoCentavos: Number.isFinite(totalInformadoCentavos) ? totalInformadoCentavos : null,
    }, vinculo);
  };

  // ---------- Código de barras ----------
  const lerCodigo = async (codigo) => {
    setEtapa('buscando');
    try {
      const r = (await aoBuscarCodigo?.(codigo, item)) || { tipo: 'novo' };
      if (r.tipo === 'achado') {
        setEtapa({ ...r, codigo, bate: codigoBateComItem(nome, r.produto?.nome) });
      } else {
        if (r.tipo === 'novo') setNomeNovo(nome);
        setEtapa({ ...r, codigo });
      }
    } catch (e) {
      console.warn('Busca do código falhou:', e?.message);
      setNomeNovo(nome);
      setEtapa({ tipo: 'novo', codigo });
    }
  };

  // Vincula o código lido; `usarNomeDaBusca`: troca o nome pelo do produto lido.
  const vincular = ({ usarNomeDaBusca = false, nomeDigitado } = {}) => {
    const produto = etapa?.produto || null;
    const campos = camposAoVincular({ nome, tamanho }, produto, usarNomeDaBusca);
    setNome(nomeDigitado !== undefined ? nomeDigitado.trim() || nome : campos.nome);
    setTamanho(campos.tamanho);
    if (usarNomeDaBusca && produto?.secao && (!secao || secao === 'outros')) setSecao(produto.secao);
    setCodigoBarras(etapa.codigo);
    setVinculo({ produtoDaBusca: produto, origem: etapa.origem || null });
    setEtapa(null);
  };

  const botao = (rotulo, aoTocar, tipo = 'primario') => {
    let estilo = globalStyles.botaoTextoLargo;
    let texto = globalStyles.cancelButtonText;
    if (tipo === 'primario') {
      estilo = globalStyles.botaoPrimarioLargo;
      texto = globalStyles.saveButtonText;
    } else if (tipo === 'secundario') {
      estilo = globalStyles.botaoSecundarioLargo;
      texto = globalStyles.botaoSecundarioLargoTexto;
    }
    return (
      <TouchableOpacity style={estilo} onPress={aoTocar} accessibilityRole="button">
        <Text style={texto}>{rotulo}</Text>
      </TouchableOpacity>
    );
  };

  const caixaLida = (estiloCaixa, estiloTitulo, corDoIcone, icone, titulo, texto) => (
    <View style={[globalStyles.codigoLidoCaixa, estiloCaixa]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <MaterialCommunityIcons name={icone} size={20} color={corDoIcone} />
        <Text style={[globalStyles.codigoLidoTitulo, estiloTitulo]}>{titulo}</Text>
      </View>
      <Text style={[globalStyles.codigoLidoTexto, { marginTop: 8 }]}>{texto}</Text>
    </View>
  );

  const produtoLido = (p) => (
    <View style={[globalStyles.produtoLidoCaixa, { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }]}>
      <MaterialCommunityIcons name="barcode" size={26} color={colors.textSecondary} />
      <View style={{ flex: 1 }}>
        <Text style={globalStyles.produtoLidoNome}>{p?.nome}</Text>
        {!!detalheDoProduto(p) && <Text style={[globalStyles.produtoLidoDetalhe, { marginTop: 2 }]}>{detalheDoProduto(p)}</Text>}
      </View>
    </View>
  );

  const nomeDoItem = <Text style={globalStyles.codigoLidoDestaque}>{nome.trim() || 'item'}</Text>;

  let telaDoCodigo = null;
  if (etapa === 'camera') {
    telaDoCodigo = (
      <View>
        <CameraDeCodigo ativo={visivel} aoLer={lerCodigo} altura={300} />
        <Text style={[globalStyles.textSecondary, globalStyles.textCenter, { marginTop: 12 }]}>
          {nome.trim() ? <>Aponte para o código de barras do {nomeDoItem}</> : 'Aponte para o código de barras do produto'}
        </Text>
        {botao('Cancelar', () => setEtapa(null), 'texto')}
      </View>
    );
  } else if (etapa === 'buscando') {
    telaDoCodigo = (
      <View style={{ paddingVertical: 40, alignItems: 'center', gap: 12 }}>
        <ActivityIndicator color={colors.primary} />
        <Text style={globalStyles.textSecondary}>Procurando o produto…</Text>
      </View>
    );
  } else if (etapa?.tipo === 'repetido') {
    telaDoCodigo = (
      <View>
        {caixaLida(globalStyles.codigoLidoCaixaNaoBate, globalStyles.codigoLidoTituloNaoBate, colors.pending, 'alert-outline', 'Código repetido',
          <>Este código já está no item <Text style={globalStyles.codigoLidoDestaque}>{etapa.nomeOutro}</Text> desta lista.</>)}
        {botao('Escanear de novo', () => setEtapa('camera'))}
        {botao('Cancelar', () => setEtapa(null), 'texto')}
      </View>
    );
  } else if (etapa?.tipo === 'achado' && etapa.bate) {
    telaDoCodigo = (
      <View>
        {caixaLida(globalStyles.codigoLidoCaixaBateu, globalStyles.codigoLidoTituloBateu, colors.success, 'check-circle-outline', 'Encontramos este produto',
          <>É o mesmo do item {nomeDoItem}?</>)}
        {produtoLido(etapa.produto)}
        {botao('Vincular e usar este nome', () => vincular({ usarNomeDaBusca: true }))}
        {!!nome.trim() && botao(`Vincular e manter “${nome.trim()}”`, () => vincular(), 'secundario')}
        {botao('Não é este produto', () => setEtapa(null), 'texto')}
      </View>
    );
  } else if (etapa?.tipo === 'achado') {
    telaDoCodigo = (
      <View>
        {caixaLida(globalStyles.codigoLidoCaixaNaoBate, globalStyles.codigoLidoTituloNaoBate, colors.pending, 'alert-outline', 'Parece outro produto',
          <>Você escaneou um produto diferente do item {nomeDoItem}:</>)}
        {produtoLido(etapa.produto)}
        {botao('Escanear de novo', () => setEtapa('camera'))}
        {botao('Vincular mesmo assim', () => vincular(), 'secundario')}
        {botao('Cancelar', () => setEtapa(null), 'texto')}
      </View>
    );
  } else if (etapa?.tipo === 'novo') {
    telaDoCodigo = (
      <View>
        {caixaLida(globalStyles.codigoLidoCaixaNovo, globalStyles.codigoLidoTituloNovo, colors.primary, 'star-four-points-outline', 'Produto novo na base',
          'Ninguém cadastrou este código ainda. Complete o nome para ajudar quem escanear depois.')}
        <Text style={[globalStyles.label, { marginTop: 12 }]}>Nome completo</Text>
        <TextInput
          style={globalStyles.input}
          value={nomeNovo}
          onChangeText={setNomeNovo}
          placeholder="Ex: Leite Integral Italac 1 L"
          placeholderTextColor={colors.textSecondary}
        />
        <Text style={[globalStyles.helperText, { marginTop: 6 }]}>Marca, tipo e tamanho. Ex.: Leite Integral Italac 1 L</Text>
        {botao('Vincular', () => vincular({ nomeDigitado: nomeNovo }))}
        {botao('Cancelar', () => setEtapa(null), 'texto')}
      </View>
    );
  }

  let tituloDaJanela = 'Item';
  if (etapa === 'camera') tituloDaJanela = 'Escanear código';
  else if (etapa) tituloDaJanela = 'Código lido';

  let resultado = '—';
  if (valorCentavos !== null) {
    if (modoPreco === 'unidade') resultado = reais(totalCentavos);
    else if (precoCentavos !== null) resultado = `${reais(precoCentavos)}/${u.precoPor}`;
  }

  const modos = [
    { id: 'unidade', rotulo: `Preço por ${u.precoPor}` },
    { id: 'total', rotulo: 'Total pago' },
  ];

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{tituloDaJanela}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            telaDoCodigo ? null : (
            <View style={globalStyles.buttonRow}>
              <TouchableOpacity style={globalStyles.deleteButton} onPress={() => aoExcluir(item.id)}>
                <Text style={globalStyles.deleteButtonText}>Excluir</Text>
              </TouchableOpacity>
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={globalStyles.saveButton} onPress={salvar}>
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
            )
          }
        >
          {telaDoCodigo}
          {!telaDoCodigo && (
          <>
          {!!aviso && <Text style={[globalStyles.helperText, { marginBottom: 10 }]}>{aviso}</Text>}
          {!!aoAvisarProdutoErrado &&
            (avisoEnviado ? (
              <Text style={[globalStyles.helperText, { marginBottom: 10 }]}>
                Obrigado! Vamos conferir este produto. Se quiser, corrija o nome abaixo: para você, vale na hora.
              </Text>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  aoAvisarProdutoErrado(nome);
                  setAvisoEnviado(true);
                }}
                style={{ alignSelf: 'flex-start', paddingVertical: 4, marginBottom: 10 }}
                accessibilityRole="button"
              >
                <Text style={globalStyles.mercadoAvisarProduto}>Produto errado? Nos avise!</Text>
              </TouchableOpacity>
            ))}
          <Text style={globalStyles.label}>Produto</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TextInput
              style={[globalStyles.input, { flex: 1 }]}
              value={nome}
              onChangeText={setNome}
              placeholder="Ex: Arroz"
              placeholderTextColor={colors.textSecondary}
            />
            {!!aoBuscarCodigo && (
              <TouchableOpacity
                style={[
                  globalStyles.botaoCodigoItem,
                  codigoBarras && globalStyles.botaoCodigoItemVinculado,
                  { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
                ]}
                onPress={() => setEtapa('camera')}
                accessibilityRole="button"
                accessibilityLabel={codigoBarras ? 'Código de barras vinculado. Tocar para trocar' : 'Escanear código de barras'}
              >
                <MaterialCommunityIcons name="barcode-scan" size={24} color={codigoBarras ? colors.success : colors.textSecondary} />
                {!!codigoBarras && (
                  <View
                    style={[
                      globalStyles.seloCodigoVinculado,
                      { position: 'absolute', right: -6, top: -6, width: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
                    ]}
                  >
                    <MaterialCommunityIcons name="check-bold" size={12} color={colors.background} />
                  </View>
                )}
              </TouchableOpacity>
            )}
          </View>

          <Text style={[globalStyles.label, { marginTop: 12 }]}>Tamanho ou peso da embalagem (opcional)</Text>
          <TextInput
            style={globalStyles.input}
            value={tamanho}
            onChangeText={setTamanho}
            placeholder="Ex: 5 kg, 1 L, 400 g"
            placeholderTextColor={colors.textSecondary}
          />

          <Text style={[globalStyles.label, { marginTop: 12 }]}>Quantidade</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TouchableOpacity
              style={[globalStyles.mercadoQuantidadeBotao, { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }]}
              onPress={() => mudarQuantidade(-1)}
              accessibilityLabel="Diminuir quantidade"
            >
              <MaterialCommunityIcons name="minus" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
            <TextInput
              style={[globalStyles.input, globalStyles.mercadoQuantidadeTexto, { flex: 1 }]}
              value={quantidade}
              onChangeText={setQuantidade}
              keyboardType={u.decimal ? 'decimal-pad' : 'number-pad'}
            />
            <TouchableOpacity
              style={[globalStyles.mercadoQuantidadeBotao, { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }]}
              onPress={() => mudarQuantidade(1)}
              accessibilityLabel="Aumentar quantidade"
            >
              <MaterialCommunityIcons name="plus" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {UNIDADES_MERCADO.map((opcao) => (
              <TouchableOpacity
                key={opcao.id}
                style={[
                  globalStyles.mercadoChip,
                  { paddingVertical: 6, paddingHorizontal: 14 },
                  unidade === opcao.id && globalStyles.mercadoChipAtivo,
                ]}
                onPress={() => setUnidade(opcao.id)}
              >
                <Text style={[globalStyles.modalOptionText, unidade === opcao.id && globalStyles.modalOptionTextSelected]}>
                  {opcao.id}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 8 }}>
            {modos.map((opcao) => (
              <TouchableOpacity
                key={opcao.id}
                style={[
                  globalStyles.mercadoChip,
                  { paddingVertical: 6, paddingHorizontal: 14 },
                  modoPreco === opcao.id && globalStyles.mercadoChipAtivo,
                ]}
                onPress={() => trocarModo(opcao.id)}
              >
                <Text style={[globalStyles.modalOptionText, modoPreco === opcao.id && globalStyles.modalOptionTextSelected]}>
                  {opcao.rotulo}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={globalStyles.input}
            value={valorTexto}
            onChangeText={mudarValor}
            placeholder="R$ 0,00"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
          />

          <View style={[globalStyles.mercadoCaixaTotal, globalStyles.rowBetween, { marginTop: 14, padding: 14 }]}>
            <Text style={globalStyles.mercadoTotalRotulo}>
              {modoPreco === 'total' ? 'Cada um saiu por' : 'Total do item'}
            </Text>
            <Text style={globalStyles.mercadoTotalValor}>{resultado}</Text>
          </View>

          {historicoMesmaUnidade.length > 0 && (
            <View style={[globalStyles.mercadoCaixaHistorico, { marginTop: 16, padding: 12 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <MaterialCommunityIcons name="history" size={16} color={colors.textSecondary} />
                <Text style={globalStyles.mercadoSecaoTitulo}>Compras anteriores</Text>
              </View>
              {historicoMesmaUnidade.slice(0, HISTORICO_VISIVEL).map((h, i) => (
                <View key={`${h.data}-${i}`} style={[globalStyles.rowBetween, { paddingVertical: 4 }]}>
                  <Text style={globalStyles.listItemSubtitle}>
                    {dataCurta(h.data)}{h.mercado ? ` · ${h.mercado}` : ''}
                  </Text>
                  <Text style={globalStyles.listItemTitle}>
                    {reais(h.precoCentavos)}/{h.precoPor}
                  </Text>
                </View>
              ))}
              {comparacao && historicoMesmaUnidade.length > 1 && (
                <Text style={[globalStyles.listItemSubtitle, globalStyles.textPositive, { marginTop: 4 }]}>
                  Menor preço: {reais(comparacao.menor.precoCentavos)}
                  {comparacao.menor.mercado ? ` no ${comparacao.menor.mercado}` : ''} ({dataCurta(comparacao.menor.data)})
                </Text>
              )}
            </View>
          )}
          </>
          )}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
