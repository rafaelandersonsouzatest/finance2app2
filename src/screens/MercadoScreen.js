import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { useVisibility } from '../contexts/VisibilityContext';
import { useMercado } from '../hooks/useMercado';
import { resumoLista, centavosParaReais } from '../utils/mercado';
import { formatarDataParaExibicao } from '../utils/formatarData';
import JanelaModal from '../components/JanelaModal';
import AreaFormulario from '../components/AreaFormulario';
import AlertaModal from '../components/AlertaModal';
import DetalhesCompraModal from '../components/mercado/DetalhesCompraModal';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';

// Módulo Mercado (2026-10-26): as listas de compras da pessoa ("Mercado do
// mês", "Feira"…) e as últimas compras finalizadas. Tocar numa lista abre a
// ListaComprasScreen. Dados: hooks/useMercado.js.

// Sugestões de nome para a lista nova (um toque preenche).
const NOMES_SUGERIDOS = ['Mercado do mês', 'Feira', 'Padaria', 'Farmácia', 'Churrasco'];
const COMPRAS_RECENTES = 5;

export default function MercadoScreen({ navigation }) {
  const { formatValue } = useVisibility();
  const { listas, compras, loading, criarLista } = useMercado();
  const [novaVisivel, setNovaVisivel] = useState(false);
  const [nome, setNome] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  // Compra tocada em "Últimas compras" (fica guardada enquanto a janela fecha).
  const [compraVisivel, setCompraVisivel] = useState(false);
  const [compraAberta, setCompraAberta] = useState(null);
  // O aviso de erro só abre depois que a janela da lista nova terminou de
  // fechar (iPhone: hooks/useTrocaDeModal.js).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  // O nome vai junto para o título já aparecer certo, sem "Lista" antes de carregar.
  const abrirLista = (lista) => {
    vibrarLeve();
    navigation.navigate('ListaCompras', { listaId: lista.id, nome: lista.nome });
  };

  const abrirCompra = (compra) => {
    vibrarLeve();
    setCompraAberta(compra);
    setCompraVisivel(true);
  };

  const fecharNova = () => {
    setNovaVisivel(false);
    setNome('');
  };

  const salvarNova = async () => {
    if (!nome.trim() || salvando) return;
    setSalvando(true);
    try {
      const id = await criarLista(nome);
      fecharNova();
      navigation.navigate('ListaCompras', { listaId: id, nome: nome.trim() });
    } catch (e) {
      console.error('Erro ao criar lista:', e);
      fecharNova();
      abrirDepoisDeFechar(() => setErro('Não foi possível criar a lista. Confira a internet e tente de novo.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 2, paddingBottom: 32 }}>
        {/* 1º título da tela: sem a margem de cima das seções do meio (1.25.1); títulos centralizados (1.25.2, teste do usuário) */}
        <Text style={[globalStyles.inicioSecaoTitulo, globalStyles.textCenter, { marginTop: 0 }]}>Minhas listas</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : listas.length === 0 ? (
          <View style={globalStyles.emptyContainer}>
            <MaterialCommunityIcons name="cart-outline" size={48} color={colors.textSecondary} />
            <Text style={globalStyles.noDataText}>Nenhuma lista ainda</Text>
            <Text style={globalStyles.emptySubtext}>
              Monte sua lista, veja o total enquanto compra e compare com os preços das compras anteriores.
            </Text>
          </View>
        ) : (
          listas.map((lista) => {
            const r = resumoLista(lista.itens);
            const faltam = r.totalItens;
            return (
              <TouchableOpacity key={lista.id} style={globalStyles.listItem} onPress={() => abrirLista(lista)}>
                <View style={globalStyles.listItemContent}>
                  <MaterialCommunityIcons
                    name="format-list-checks"
                    size={24}
                    color={colors.primary}
                    style={globalStyles.listItemIcon}
                  />
                  <View style={globalStyles.listItemInfo}>
                    <Text style={globalStyles.listItemTitle}>{lista.nome}</Text>
                    <Text style={globalStyles.listItemSubtitle}>
                      {faltam === 0
                        ? r.itensComprados > 0 ? 'Tudo comprado' : 'Lista vazia'
                        : faltam === 1 ? '1 item' : `${faltam} itens`}
                      {lista.mercado ? ` · ${lista.mercado}` : ''}
                    </Text>
                  </View>
                </View>
                {r.totalPrevistoCentavos > 0 && (
                  <Text style={globalStyles.listItemAmount}>
                    {formatValue(centavosParaReais(r.totalPrevistoCentavos))}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })
        )}

        <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={() => setNovaVisivel(true)}>
          <MaterialCommunityIcons name="plus" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
          <Text style={globalStyles.saveButtonText}>Nova lista</Text>
        </TouchableOpacity>

        {compras.length > 0 && (
          <>
            <Text style={[globalStyles.inicioSecaoTitulo, globalStyles.textCenter, { marginTop: 28 }]}>Últimas compras</Text>
            {compras.slice(0, COMPRAS_RECENTES).map((compra) => (
              <TouchableOpacity key={compra.id} style={globalStyles.listItem} onPress={() => abrirCompra(compra)}>
                <View style={globalStyles.listItemContent}>
                  <MaterialCommunityIcons
                    name="cart-check"
                    size={24}
                    color={colors.textSecondary}
                    style={globalStyles.listItemIcon}
                  />
                  <View style={globalStyles.listItemInfo}>
                    <Text style={globalStyles.listItemTitle}>{compra.mercado || compra.listaNome}</Text>
                    <Text style={globalStyles.listItemSubtitle}>
                      {formatarDataParaExibicao(compra.data).replace(/-/g, '/')} ·{' '}
                      {compra.itens?.length === 1 ? '1 item' : `${compra.itens?.length || 0} itens`}
                    </Text>
                  </View>
                </View>
                <Text style={globalStyles.listItemAmount}>
                  {formatValue(centavosParaReais(compra.totalCentavos))}
                </Text>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>

      <JanelaModal visivel={novaVisivel} aoFechar={fecharNova} onDismiss={aoTerminarDeFechar}>
        <View style={globalStyles.modalContainer}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>Nova lista</Text>
            <TouchableOpacity onPress={fecharNova}>
              <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <AreaFormulario>
            <Text style={globalStyles.label}>Nome da lista</Text>
            <TextInput
              style={globalStyles.input}
              value={nome}
              onChangeText={setNome}
              placeholder="Ex: Mercado do mês"
              placeholderTextColor={colors.textSecondary}
              onSubmitEditing={salvarNova}
              autoFocus
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {NOMES_SUGERIDOS.map((sugestao) => (
                <TouchableOpacity
                  key={sugestao}
                  style={[globalStyles.mercadoChip, { paddingVertical: 8, paddingHorizontal: 14 }]}
                  onPress={() => setNome(sugestao)}
                >
                  <Text style={globalStyles.modalOptionText}>{sugestao}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[globalStyles.botaoPrimarioLargo, (!nome.trim() || salvando) && globalStyles.botaoDesabilitado]}
              onPress={salvarNova}
              disabled={!nome.trim() || salvando}
            >
              <Text style={globalStyles.saveButtonText}>Criar lista</Text>
            </TouchableOpacity>
          </AreaFormulario>
        </View>
      </JanelaModal>

      <DetalhesCompraModal visivel={compraVisivel} compra={compraAberta} aoFechar={() => setCompraVisivel(false)} />

      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />
    </SafeAreaView>
  );
}
