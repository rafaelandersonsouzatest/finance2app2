import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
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

  // Preenche ao abrir com os dados do item tocado.
  useEffect(() => {
    if (!visivel || !item) return;
    setNome(item.nome || '');
    setAvisoEnviado(false);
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
      nome: nome.trim(),
      tamanho: tamanho.trim(),
      unidade,
      quantidade: paraNumero(quantidade) || 1,
      precoCentavos,
      // null (não undefined): o Firestore recusa campo undefined.
      totalInformadoCentavos: Number.isFinite(totalInformadoCentavos) ? totalInformadoCentavos : null,
    });
  };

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
          <Text style={globalStyles.modalTitle}>Item</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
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
          }
        >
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
          <TextInput
            style={globalStyles.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex: Arroz"
            placeholderTextColor={colors.textSecondary}
          />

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
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
