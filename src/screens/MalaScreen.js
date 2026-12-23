import { useState, useMemo, useLayoutEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { normalizarTexto } from '../utils/mercado';
import { novoItemMala, sugerirItensMala, agruparMala, resumoMala } from '../utils/malas';
import { useMalas } from '../hooks/useMalas';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import NomeModal from '../components/NomeModal';
import AlertaModal from '../components/AlertaModal';
import SeloTestador from '../components/SeloTestador';
import { BotoesDaTela } from '../components/CabecalhoDoModulo';

// Uma mala do módulo Malas (2026-10-27): o que levar na viagem, por categoria,
// com sugestões enquanto digita. Tocar no círculo marca "já está na mala";
// arrastar para a esquerda exclui; "Usar de novo" desmarca tudo para a próxima
// viagem. Mais tarde: sugestões pela viagem (dias, clima, tipo).

export default function MalaScreen({ route, navigation }) {
  const { malaId } = route.params;
  const { malas, loading, atualizarMala, excluirMala } = useMalas();
  const mala = malas.find((m) => m.id === malaId);
  const itens = mala?.itens || [];
  const grupos = useMemo(() => agruparMala(itens), [itens]);
  const resumo = resumoMala(itens);

  const [texto, setTexto] = useState('');
  const sugestoes = useMemo(() => sugerirItensMala(texto, itens), [texto, itens]);
  const [renomearVisivel, setRenomearVisivel] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [erro, setErro] = useState(null);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  useLayoutEffect(() => {
    navigation.setOptions({
      title: mala?.nome || route.params?.nome || 'Mala',
      headerRight: () =>
        mala ? (
          <BotoesDaTela>
            <SeloTestador recurso="malas" />
            <TouchableOpacity style={globalStyles.cabecalhoBotao} onPress={() => setRenomearVisivel(true)} accessibilityLabel="Renomear mala">
              <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={globalStyles.cabecalhoBotao} onPress={() => setConfirmarExclusao(true)} accessibilityLabel="Excluir mala">
              <MaterialCommunityIcons name="trash-can-outline" size={16} color={colors.textPrimary} />
            </TouchableOpacity>
          </BotoesDaTela>
        ) : null,
    });
  }, [navigation, mala?.nome, !!mala]);

  const erroAoSalvar = () => setErro('Não foi possível salvar. Confira a internet e tente de novo.');

  const salvarItens = (novos) =>
    atualizarMala(malaId, { itens: novos }).catch((e) => {
      console.error('Erro ao salvar a mala:', e);
      erroAoSalvar();
    });

  // Adiciona pelo nome (sugestão ou digitado). Já está na lista: não repete.
  const adicionar = (nome, categoria) => {
    if (!nome.trim()) return;
    vibrarLeve();
    setTexto('');
    if (itens.some((i) => normalizarTexto(i.nome) === normalizarTexto(nome))) return;
    salvarItens([...itens, novoItemMala(nome, categoria)]);
  };

  const alternar = (item) => {
    vibrarLeve();
    salvarItens(itens.map((i) => (i.id === item.id ? { ...i, naMala: !i.naMala } : i)));
  };

  const excluirItem = (id) => salvarItens(itens.filter((i) => i.id !== id));

  const usarDeNovo = () => {
    vibrarLeve();
    salvarItens(itens.map((i) => ({ ...i, naMala: false })));
  };

  const renomear = (nome) => {
    setRenomearVisivel(false);
    atualizarMala(malaId, { nome }).catch(() => abrirDepoisDeFechar(erroAoSalvar));
  };

  const excluir = async () => {
    setConfirmarExclusao(false);
    try {
      await excluirMala(malaId);
      navigation.goBack();
    } catch (e) {
      console.error('Erro ao excluir mala:', e);
    }
  };

  if (!mala) {
    return (
      <View style={globalStyles.loadingContainer}>
        {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={globalStyles.noDataText}>Mala não encontrada</Text>}
      </View>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {/* Quanto já está na mala */}
        {resumo.total > 0 && (
          <View style={{ marginBottom: 16 }}>
            <View style={[globalStyles.rowBetween, { marginBottom: 6 }]}>
              <Text style={globalStyles.textSecondary}>
                {resumo.naMala === resumo.total ? 'Tudo na mala!' : `${resumo.naMala} de ${resumo.total} na mala`}
              </Text>
              {resumo.naMala > 0 && (
                <TouchableOpacity onPress={usarDeNovo} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Text style={[globalStyles.textoAcaoPequena, globalStyles.textAccent]}>Usar de novo</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={globalStyles.progressBackground}>
              <View style={[globalStyles.progressFill, { width: `${(resumo.naMala / resumo.total) * 100}%` }]} />
            </View>
          </View>
        )}

        {/* Adicionar item, com sugestões */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput
            style={[globalStyles.input, { flex: 1 }]}
            value={texto}
            onChangeText={setTexto}
            placeholder="O que levar?"
            placeholderTextColor={colors.textSecondary}
            onSubmitEditing={() => adicionar(texto)}
            returnKeyType="done"
            blurOnSubmit={false}
          />
          <TouchableOpacity
            style={[globalStyles.saveButton, { paddingHorizontal: 14 }, !texto.trim() && globalStyles.botaoDesabilitado]}
            onPress={() => adicionar(texto)}
            disabled={!texto.trim()}
            accessibilityLabel="Adicionar"
          >
            <MaterialCommunityIcons name="plus" size={22} color={colors.textOnColor} />
          </TouchableOpacity>
        </View>

        {sugestoes.length > 0 && (
          <View style={[globalStyles.mercadoSugestoes, { marginTop: 4 }]}>
            {sugestoes.map((s) => (
              <TouchableOpacity key={s.nome} style={globalStyles.mercadoSugestaoItem} onPress={() => adicionar(s.nome, s.categoria)}>
                <Text style={globalStyles.listItemTitle}>{s.nome}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {itens.length === 0 ? (
          <View style={globalStyles.emptyContainer}>
            <MaterialCommunityIcons name="bag-suitcase-outline" size={48} color={colors.textSecondary} />
            <Text style={globalStyles.noDataText}>Mala vazia</Text>
            <Text style={globalStyles.emptySubtext}>
              Digite acima o que levar. Na hora de arrumar, toque no círculo de cada item que já guardou.
            </Text>
          </View>
        ) : (
          grupos.map(({ categoria, itens: doGrupo }) => (
            <View key={categoria.id} style={{ marginTop: 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <MaterialCommunityIcons name={categoria.icone} size={16} color={colors.textSecondary} />
                <Text style={globalStyles.mercadoSecaoTitulo}>{categoria.nome}</Text>
              </View>
              {doGrupo.map((item) => (
                // Arrastar para a esquerda mostra o botão de excluir.
                <ReanimatedSwipeable
                  key={item.id}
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
                    onPress={() => alternar(item)}
                    accessibilityLabel={item.naMala ? `Tirar da mala: ${item.nome}` : `Já está na mala: ${item.nome}`}
                  >
                    <View style={[globalStyles.listItemContent, item.naMala && globalStyles.mercadoItemNoCarrinho]}>
                      <MaterialCommunityIcons
                        name={item.naMala ? 'check-circle' : 'checkbox-blank-circle-outline'}
                        size={26}
                        color={item.naMala ? colors.balance : colors.textSecondary}
                        style={{ marginRight: 12 }}
                      />
                      <Text style={[globalStyles.listItemTitle, item.naMala && globalStyles.mercadoTextoRiscado]}>
                        {item.nome}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </ReanimatedSwipeable>
              ))}
            </View>
          ))
        )}
      </ScrollView>

      <NomeModal
        visivel={renomearVisivel}
        titulo="Renomear mala"
        nomeInicial={mala.nome}
        aoSalvar={renomear}
        aoFechar={() => setRenomearVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <AlertaModal
        visible={confirmarExclusao}
        onClose={() => setConfirmarExclusao(false)}
        titulo="Excluir mala?"
        mensagem={`"${mala.nome}" e a lista dela serão apagadas.`}
        icone="trash-can-outline"
        botoes={[
          { texto: 'Cancelar', onPress: () => setConfirmarExclusao(false) },
          { texto: 'Excluir', style: 'destructive', onPress: excluir },
        ]}
      />

      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />
    </SafeAreaView>
  );
}
