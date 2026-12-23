import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { resumoMala } from '../utils/malas';
import { useMalas } from '../hooks/useMalas';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import NomeModal from '../components/NomeModal';
import AlertaModal from '../components/AlertaModal';

// Módulo Malas (2026-10-27): uma mala por viagem, com o que levar. Tocar numa
// mala abre a MalaScreen. Regras: utils/malas.js; dados: hooks/useMalas.js.

export default function MalasScreen({ navigation }) {
  const { malas, loading, criarMala } = useMalas();
  const [novaVisivel, setNovaVisivel] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  // O aviso de erro só abre depois que a janela terminou de fechar (iPhone).
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  // O nome vai junto para o título já aparecer certo, sem "Mala" antes de carregar.
  const abrirMala = (mala) => {
    vibrarLeve();
    navigation.navigate('Mala', { malaId: mala.id, nome: mala.nome });
  };

  const criar = async (nome) => {
    setSalvando(true);
    try {
      const id = await criarMala({ nome, itens: [] });
      setNovaVisivel(false);
      navigation.navigate('Mala', { malaId: id, nome: nome.trim() });
    } catch (e) {
      console.error('Erro ao criar mala:', e);
      setNovaVisivel(false);
      abrirDepoisDeFechar(() => setErro('Não foi possível criar a mala. Confira a internet e tente de novo.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 2, paddingBottom: 32 }}>
        {/* 1º título da tela: sem a margem de cima das seções do meio (1.25.1); títulos centralizados (1.25.2, teste do usuário) */}
        <Text style={[globalStyles.inicioSecaoTitulo, globalStyles.textCenter, { marginTop: 0 }]}>Minhas malas</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : malas.length === 0 ? (
          <View style={globalStyles.emptyContainer}>
            <MaterialCommunityIcons name="bag-suitcase-outline" size={48} color={colors.textSecondary} />
            <Text style={globalStyles.noDataText}>Nenhuma mala ainda</Text>
            <Text style={globalStyles.emptySubtext}>
              Crie uma mala para a viagem, liste o que levar e marque o que já guardou. Assim nada fica para trás.
            </Text>
          </View>
        ) : (
          malas.map((mala) => {
            const r = resumoMala(mala.itens);
            const pronta = r.total > 0 && r.naMala === r.total;
            return (
              <TouchableOpacity key={mala.id} style={globalStyles.listItem} onPress={() => abrirMala(mala)}>
                <View style={globalStyles.listItemContent}>
                  <MaterialCommunityIcons
                    name={pronta ? 'bag-checked' : 'bag-suitcase-outline'}
                    size={24}
                    color={pronta ? colors.balance : colors.primary}
                    style={globalStyles.listItemIcon}
                  />
                  <View style={globalStyles.listItemInfo}>
                    <Text style={globalStyles.listItemTitle}>{mala.nome}</Text>
                    <Text style={[globalStyles.listItemSubtitle, pronta && globalStyles.textPositive]}>
                      {r.total === 0 ? 'Mala vazia' : pronta ? 'Tudo na mala' : `${r.naMala} de ${r.total} na mala`}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={() => setNovaVisivel(true)}>
          <MaterialCommunityIcons name="plus" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
          <Text style={globalStyles.saveButtonText}>Nova mala</Text>
        </TouchableOpacity>
      </ScrollView>

      <NomeModal
        visivel={novaVisivel}
        titulo="Nova mala"
        rotulo="Para qual viagem?"
        placeholder="Ex: Praia em dezembro"
        textoBotao="Criar mala"
        ocupado={salvando}
        aoSalvar={criar}
        aoFechar={() => setNovaVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />
    </SafeAreaView>
  );
}
