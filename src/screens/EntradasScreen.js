import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import TelaPadrao from '../components/TelaPadrao';
import ModalCriacao from '../components/ModalCriacao';
import GerenciarModelosModal from '../components/GerenciarModelosModal';
import ModalHistoricoParcelas from '../components/ModalHistoricoParcelas';
import AlertaModal from '../components/AlertaModal';
import { useDateFilter } from '../contexts/DateFilterContext';
import { useEntradas } from "../hooks/useEntradas";
import { colors } from '../styles/colors';
import { useGerarFixos } from '../hooks/useGerarFixos';
import ModalGerarPendentes from '../components/ModalGerarPendentes';
import { useAtalhoCriacao } from '../hooks/useAtalhoCriacao';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMembros } from '../hooks/useMembros';
import { agruparPorPessoa, membroDoItem } from '../utils/porPessoa';
import CabecalhoPessoa, { RostoDaPessoa, AlternarPorPessoa } from '../components/CabecalhoPessoa';

// "Por data / Por pessoa" (1.25.3): a escolha fica guardada neste celular.
const CHAVE_VISAO = 'financas.entradas.visao';

export default function EntradasScreen() {
  // O estado do alerta agora precisa da prop 'botoes' para o caso de exclusão
  const [alerta, setAlerta] = useState({ visivel: false, titulo: '', mensagem: '', icone: '', corIcone: '', botoes: [] });

  const { selectedMonth, selectedYear } = useDateFilter();

  const {
    entradas,
    carregando: loading,
    adicionarEntrada: addEntrada,
    atualizarEntrada: updateEntrada,
    excluirEntrada: deleteEntrada,
    gerarFixosDoMes,
    listarModelosPendentes,
  } = useEntradas(selectedMonth, selectedYear);

  // Modais
  const [modalCriacaoVisivel, setModalCriacaoVisivel] = useState(false);
  // Atalho "+ Entrada" da tela inicial abre o formulário de sempre.
  useAtalhoCriacao(() => setModalCriacaoVisivel(true));
  const [modalModelosVisivel, setModalModelosVisivel] = useState(false);
  const [historicoModalVisivel, setHistoricoModalVisivel] = useState(false);
  const [itemHistorico, setItemHistorico] = useState(null);

  const entradasFiltradas = useMemo(() => entradas || [], [entradas]);

  // 1.25.3: rostinho do membro no lugar do ícone da categoria (a categoria
  // continua escrita no card) e a visão "Por pessoa", em blocos por membro.
  const { membros } = useMembros();
  const [visao, setVisao] = useState('data');
  useEffect(() => {
    AsyncStorage.getItem(CHAVE_VISAO)
      .then((v) => v === 'pessoa' && setVisao('pessoa'))
      .catch(() => {});
  }, []);
  const mudarVisao = (v) => {
    setVisao(v);
    AsyncStorage.setItem(CHAVE_VISAO, v).catch(() => {});
  };
  const grupos = useMemo(() => {
    if (visao !== 'pessoa') return null;
    return agruparPorPessoa(entradasFiltradas, membros, { rotuloSemNome: 'Sem cadastro' }).map((g) => ({
      chave: g.chave,
      itens: g.itens,
      cabecalho: <CabecalhoPessoa grupo={g} singular="entrada" plural="entradas" />,
    }));
  }, [visao, entradasFiltradas, membros]);
  // Sem membro ligado (entrada antiga ou de fora): o ícone da categoria, como antes.
  const renderIconeItem = (item) => {
    const membro = membroDoItem(item, membros);
    return membro ? (
      <View style={{ marginRight: 12 }}>
        <RostoDaPessoa membro={membro} tamanho={36} />
      </View>
    ) : null;
  };

  const total = useMemo(() => {
    return entradasFiltradas
      .filter((e) => e.pago)
      .reduce((soma, item) => soma + (item.valor || 0), 0);
  }, [entradasFiltradas]);

  // Handlers
  const handleAdicionar = async (nova) => {
    await addEntrada({
      ...nova,
      pago: false,
      mes: selectedMonth,
      ano: selectedYear,
      // A data já é tratada no hook, não precisa ser definida aqui
    });
    setModalCriacaoVisivel(false);
  };

  const handleEditar = async (editado) => {
    if (!editado?.id) return;
    await updateEntrada(editado.id, editado);
  };

  // ✨ FUNÇÃO DE EXCLUIR ATUALIZADA PARA USAR O AlertaModal
  const handleExcluir = async (item) => {
    if (!item?.id) return;
    setAlerta({
      visivel: true,
      titulo: 'Excluir Entrada',
      mensagem: `Tem certeza que deseja excluir "${item.descricao}"?`,
      icone: 'trash-can-outline',
      corIcone: colors.error,
      botoes: [
        {
          texto: 'Cancelar',
          onPress: () => setAlerta({ visivel: false }),
          style: 'primary',
        },
        {
          texto: 'Excluir',
          onPress: async () => {
            await deleteEntrada(item.id);
            setAlerta({ visivel: false });
          },
          style: 'destructive',
        },
      ],
    });
  };

  const handleToggleStatus = async (id) => {
    const item = entradas.find((e) => e.id === id);
    if (item) {
      await updateEntrada(id, { ...item, pago: !item.pago });
    }
  };

  const handleAbrirHistorico = (item) => {
    if (!item) return;
    setItemHistorico(item);
    setHistoricoModalVisivel(true);
  };

  const { iniciarGeracao: handleGerarFixos, modalGerarProps } = useGerarFixos(
    listarModelosPendentes,
    gerarFixosDoMes,
    setAlerta,
    'entrada'
  );
  const getIconePorCategoria = (categoria) => {
    const icones = {
      Renda: 'briefcase-outline',
      Extra: 'credit-card',
      Investimentos: 'trending-up',
      Vendas: 'cart-outline',
    };
    return icones[categoria] || 'trending-up';
  };

  // Ações do FAB
  const actions = [
    {
      icon: 'plus',
      label: 'Adicionar Entrada',
      onPress: () => setModalCriacaoVisivel(true),
      name: 'bt_add',
    },
    {
      icon: 'autorenew',
      label: 'Gerar Entradas do Mês',
      onPress: handleGerarFixos,
      name: 'bt_gerar',
    },
    {
      icon: 'cog-outline',
      label: 'Configurar Modelos',
      onPress: () => setModalModelosVisivel(true),
      name: 'bt_config',
    },
  ];

  return (
    <View style={{ flex: 1 }}>
      <TelaPadrao
        titulo="Entradas"
        tipo="entrada"
        dados={entradasFiltradas}
        total={total}
        onAdd={handleAdicionar}
        onEdit={handleEditar}
        onDelete={handleExcluir} // Passa a nova função de exclusão
        onToggleStatus={handleToggleStatus}
        getIconePorCategoria={getIconePorCategoria}
        refreshing={loading}
        loading={loading}
        fabActions={actions}
        onHistoryPress={handleAbrirHistorico}
        renderIconeItem={renderIconeItem}
        grupos={grupos}
      >
        {entradasFiltradas.length > 0 && <AlternarPorPessoa valor={visao} aoMudar={mudarVisao} />}
      </TelaPadrao>

      <ModalHistoricoParcelas
        visible={historicoModalVisivel}
        onClose={() => {
          setHistoricoModalVisivel(false);
          setItemHistorico(null);
        }}
        item={{
          entidadeId: itemHistorico?.id,
          entidade: 'entrada',
          descricao: itemHistorico?.descricao,
          collectionName: 'entradas',
        }}
      />

      <ModalCriacao
        visivel={modalCriacaoVisivel}
        aoFechar={() => setModalCriacaoVisivel(false)}
        aoSalvar={handleAdicionar}
        tipo="entrada"
        titulo="Nova Entrada"
        mesSelecionado={selectedMonth}
        anoSelecionado={selectedYear}
      />

      <GerenciarModelosModal
        visible={modalModelosVisivel}
        onClose={() => setModalModelosVisivel(false)}
        tipo="entrada"
        gerarFixosDoMes={gerarFixosDoMes}
      />

      <ModalGerarPendentes {...modalGerarProps} />

      <AlertaModal
        visible={alerta.visivel}
        onClose={() => setAlerta({ ...alerta, visivel: false })}
        titulo={alerta.titulo}
        mensagem={alerta.mensagem}
        icone={alerta.icone}
        corIcone={alerta.corIcone}
        botoes={alerta.botoes}
      />
    </View>
  );
}
