import { useState, useEffect, useMemo } from 'react';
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
} from '../utils/saude';
import { useMembros } from '../hooks/useMembros';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useGastos } from '../hooks/useGastos';
import { useCartoes } from '../hooks/useCartoes';
import { useCategorias } from '../hooks/useCategorias';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import ModernTabs from '../components/ModernTabs';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';
import ConsultaExameModal from '../components/saude/ConsultaExameModal';
import RegistrarGastoModal from '../components/saude/RegistrarGastoModal';
import ModalCriacao from '../components/ModalCriacao';
import AlertaModal from '../components/AlertaModal';

// Saúde de um membro (2026-11-25). Abas: Consultas e exames (entrega 1);
// Vacinas e Ficha já ocupam o lugar, com o conteúdo nas próximas entregas
// (decisão do usuário). Consulta/exame salvo com valor → pergunta se vira
// gasto (RegistrarGastoModal) e abre o formulário de Finanças já preenchido,
// como o Mercado faz. Regras: utils/saude.js.

const EM_BREVE = {
  vacinas: {
    icone: 'needle',
    titulo: 'Vacinas: em breve',
    texto:
      'O calendário de vacinação do SUS e da SBIm para a idade de cada um, com o que já foi tomado, o que está atrasado e as campanhas do ano.',
  },
  ficha: {
    icone: 'card-account-details-outline',
    titulo: 'Ficha: em breve',
    texto:
      'Tipo sanguíneo, alergias, remédios de uso contínuo, plano de saúde e contato de emergência, fáceis de mostrar quando precisar.',
  },
};

export default function MembroSaudeScreen({ route, navigation }) {
  const { membroId, abrirItemId } = route.params || {};
  const { membros, loading: carregandoMembros } = useMembros();
  const { itens, loading, criarItem, atualizarItem, excluirItem } = useConsultasExames();
  const membro = membros.find((m) => m.id === membroId);
  const hoje = normalizarParaISO(new Date());
  const { proximos, historico } = useMemo(
    () => separarProximosEHistorico(doMembro(itens, membroId), hoje),
    [itens, membroId, hoje]
  );

  // Finanças: o lançamento entra pelo formulário de Finanças, já preenchido.
  const mesAtual = new Date().getMonth() + 1;
  const anoAtual = new Date().getFullYear();
  const { addGasto } = useGastos(mesAtual, anoAtual);
  const { addCartao } = useCartoes(mesAtual, anoAtual);
  const { categorias } = useCategorias();

  const [aba, setAba] = useState('consultas');
  const [formVisivel, setFormVisivel] = useState(false);
  // Item aberto no formulário (null = novo). Fica guardado enquanto a janela fecha.
  const [editando, setEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  // Pergunta "Registrar em Finanças?" sobre este item (já salvo, com id).
  const [perguntaItem, setPerguntaItem] = useState(null);
  const [perguntaVisivel, setPerguntaVisivel] = useState(false);
  const [criacao, setCriacao] = useState(null);
  const [criacaoVisivel, setCriacaoVisivel] = useState(false);
  const [erro, setErro] = useState(null);
  // Troca de janela (iPhone): a próxima só abre depois que a atual fechou.
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  useEffect(() => {
    if (membro) navigation.setOptions({ title: membro.nome });
  }, [membro?.nome]);

  // Veio da tela Saúde tocando num item: abre ele direto.
  useEffect(() => {
    if (!abrirItemId || loading) return;
    const alvo = itens.find((i) => i.id === abrirItemId);
    navigation.setParams({ abrirItemId: undefined });
    if (alvo) abrir(alvo);
  }, [abrirItemId, loading]);

  const mostrarErro = (mensagem) => abrirDepoisDeFechar(() => setErro(mensagem));

  const abrir = (item) => {
    vibrarLeve();
    setEditando(item);
    setFormVisivel(true);
  };

  const salvar = async (form) => {
    const dados = dadosParaSalvar(form, membroId);
    setSalvando(true);
    try {
      let salvo;
      if (editando) {
        await atualizarItem(editando.id, dados);
        salvo = { ...editando, ...dados };
      } else {
        const id = await criarItem(dados);
        salvo = { id, ...dados };
      }
      vibrarSucesso();
      setFormVisivel(false);
      if (devePerguntarGasto(salvo)) {
        setPerguntaItem(salvo);
        abrirDepoisDeFechar(() => setPerguntaVisivel(true));
      }
    } catch (e) {
      console.error('Erro ao salvar consulta/exame:', e);
      setFormVisivel(false);
      mostrarErro('Não foi possível salvar. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    setFormVisivel(false);
    try {
      await excluirItem(editando.id);
    } catch (e) {
      console.error('Erro ao excluir consulta/exame:', e);
      mostrarErro('Não foi possível excluir. Confira a internet e tente de novo.');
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
    // Já aconteceu (ou é hoje): entra como pago nesse dia. Futura: a pagar.
    const jaFoi = item.data <= hoje;
    setCriacao({
      tipo: opcao,
      item,
      valoresIniciais:
        opcao === 'gasto'
          ? { ...comuns, valor: item.valor, dataVencimento: data, ...(jaFoi ? { pago: true, dataPagamento: item.data } : {}) }
          : { ...comuns, valorTotal: item.valor, dataCompra: data },
    });
    abrirDepoisDeFechar(() => setCriacaoVisivel(true));
  };

  // Formulário de Finanças salvo: grava o lançamento e marca a consulta como
  // registrada (não pergunta de novo). Cancelar não marca nada.
  const salvarLancamento = async (valores) => {
    setCriacaoVisivel(false);
    const [ano, mes] = criacao.item.data.split('-').map(Number);
    try {
      if (criacao.tipo === 'gasto') await addGasto({ ...valores, mes, ano });
      else await addCartao({ ...valores, mes, ano });
    } catch (e) {
      console.error('Erro ao registrar em Finanças:', e);
      mostrarErro('Não foi possível registrar em Finanças. Tente de novo editando a consulta.');
      return;
    }
    atualizarItem(criacao.item.id, { financas: criacao.tipo }).catch((e) =>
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

  const secao = (titulo, lista) =>
    lista.length > 0 && (
      <View style={{ marginBottom: 12 }}>
        <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>{titulo}</Text>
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
          { key: 'ficha', label: 'Ficha', icon: 'card-account-details-outline' },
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
          ) : proximos.length + historico.length === 0 ? (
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
              {secao('Agendados', proximos)}
              {secao('Histórico', historico)}
            </>
          )}
        </ScrollView>

        {Object.entries(EM_BREVE).map(([chave, conteudo]) => (
          <ScrollView key={chave} tabKey={chave} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
            <View style={globalStyles.emptyContainer}>
              <MaterialCommunityIcons name={conteudo.icone} size={48} color={colors.textSecondary} />
              <Text style={globalStyles.noDataText}>{conteudo.titulo}</Text>
              <Text style={globalStyles.emptySubtext}>{conteudo.texto}</Text>
            </View>
          </ScrollView>
        ))}
      </ModernTabs>

      <ConsultaExameModal
        visivel={formVisivel}
        item={editando}
        ocupado={salvando}
        aoSalvar={salvar}
        aoExcluir={excluir}
        aoFechar={() => setFormVisivel(false)}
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
    </SafeAreaView>
  );
}
