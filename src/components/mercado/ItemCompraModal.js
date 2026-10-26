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
} from '../../utils/mercado';

// Editar um item da lista de compras (Mercado): nome, tamanho, quantidade,
// unidade e preço, com o total do item na hora e os preços das compras
// anteriores. `historico` vem da tela (historicoDePrecos de utils/mercado.js).

// Passo dos botões − / + por unidade (granel anda de 100 g / 0,1 kg).
const PASSO = { kg: 0.1, L: 0.5, g: 100 };
const HISTORICO_VISIVEL = 3;

const dataCurta = (iso) => formatarDataParaExibicao(iso).slice(0, 5).replace('-', '/');

export default function ItemCompraModal({ visivel, item, historico = [], aoSalvar, aoExcluir, aoFechar }) {
  const [nome, setNome] = useState('');
  const [tamanho, setTamanho] = useState('');
  const [unidade, setUnidade] = useState('un');
  const [quantidade, setQuantidade] = useState('1');
  const [precoReais, setPrecoReais] = useState(0);
  const { texto: precoTexto, handleChange: mudarPreco, setTexto: setPrecoTexto } = useCurrencyInput(0, setPrecoReais);

  // Preenche ao abrir com os dados do item tocado.
  useEffect(() => {
    if (!visivel || !item) return;
    setNome(item.nome || '');
    setTamanho(item.tamanho || '');
    setUnidade(item.unidade || 'un');
    setQuantidade(formatarQuantidade(item.quantidade || 1));
    const reais = Number.isFinite(item.precoCentavos) ? centavosParaReais(item.precoCentavos) : 0;
    setPrecoReais(reais);
    setPrecoTexto(formatarBRL(reais));
  }, [visivel, item]);

  const u = unidadeMercado(unidade);
  const precoCentavos = precoReais > 0 ? reaisParaCentavos(precoReais) : null;
  const totalCentavos = totalItemCentavos({ quantidade, unidade, precoCentavos });
  const comparacao = compararPreco(historico, precoCentavos, unidade);
  const historicoMesmaUnidade = historico.filter((h) => h.precoPor === u.precoPor);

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
    });
  };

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

          <Text style={[globalStyles.label, { marginTop: 12 }]}>Preço por {u.precoPor}</Text>
          <TextInput
            style={globalStyles.input}
            value={precoTexto}
            onChangeText={mudarPreco}
            placeholder="R$ 0,00"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
          />

          <View style={[globalStyles.rowBetween, { marginTop: 14 }]}>
            <Text style={globalStyles.listItemSubtitle}>Total do item</Text>
            <Text style={globalStyles.valorDestaque}>
              {precoCentavos ? formatarBRL(centavosParaReais(totalCentavos)) : '—'}
            </Text>
          </View>

          {historicoMesmaUnidade.length > 0 && (
            <View style={{ marginTop: 16 }}>
              <Text style={globalStyles.modalSectionTitle}>Compras anteriores</Text>
              {historicoMesmaUnidade.slice(0, HISTORICO_VISIVEL).map((h, i) => (
                <View key={`${h.data}-${i}`} style={[globalStyles.rowBetween, { paddingVertical: 4 }]}>
                  <Text style={globalStyles.listItemSubtitle}>
                    {dataCurta(h.data)}{h.mercado ? ` · ${h.mercado}` : ''}
                  </Text>
                  <Text style={globalStyles.listItemTitle}>
                    {formatarBRL(centavosParaReais(h.precoCentavos))}/{h.precoPor}
                  </Text>
                </View>
              ))}
              {comparacao && historicoMesmaUnidade.length > 1 && (
                <Text style={[globalStyles.listItemSubtitle, globalStyles.textPositive, { marginTop: 4 }]}>
                  Menor preço: {formatarBRL(centavosParaReais(comparacao.menor.precoCentavos))}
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
