import { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import JanelaModal from './JanelaModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import MovimentacaoInvestModal from './MovimentacaoInvestModal';
import AlertaModal from './AlertaModal';
import { vibrarMedio } from '../utils/haptics';
import ModalEdicao from './ModalEdicao';
import ModalHistoricoParcelas from './ModalHistoricoParcelas';
import { calcularProgressoMeta } from '../utils/metas';

// `progress` aqui já vem em escala 0–100 (calcularProgressoMeta) — antes esta
// função recebia 0–1 e multiplicava por 100 de novo, um dos 3 cálculos
// divergentes unificados nesta sprint (ver SPRINT4_DISCOVERY.md, seção 7).
const ProgressBar = ({ progress, color }) => (
  <View style={globalStyles.progressBackground}>
    <View
      style={[
        globalStyles.progressFill,
        { width: `${progress}%`, backgroundColor: color },
      ]}
    />
  </View>
);

export default function DetalhesInvestimentoModal({
  visible,
  onClose,
  investment,
  onUpdateInvestment,
  onDeleteInvestment,
  addTransaction,        // ✅ recebidas como props
  updateTransaction,     // ✅
  deleteTransaction,     // ✅
}) {
  // Recuo da barra de navegação do sistema: o modal é translúcido e vai até
  // a borda de baixo da tela (mesma regra do AreaFormulario/UserMenu).
  const insets = useSafeAreaInsets();
  const [modalMovVisible, setModalMovVisible] = useState(false);
  const [movimentoEmEdicao, setMovimentoEmEdicao] = useState(null);
  const [modalEdicaoVisible, setModalEdicaoVisible] = useState(false);
  const [historicoVisible, setHistoricoVisible] = useState(false);

  const [alerta, setAlerta] = useState({
    visible: false,
    titulo: '',
    mensagem: '',
    icone: 'alert-circle-outline',
    corIcone: colors.expense,
    botoes: [],
  });

  if (!investment) return null;

  const {
    id,
    nome = 'Sem nome',
    valorAtual = 0,
    meta = 0,
    instituicao = '',
    movimentacoes = [],
  } = investment;

  const valorAtualSeguro = Number(valorAtual ?? 0);
  const metaSegura = Number(meta ?? 0);
  const progresso = calcularProgressoMeta(valorAtual, meta);

  const mostrarErro = (titulo, err) => {
    setAlerta({
      visible: true,
      titulo,
      mensagem: err?.message || 'Ocorreu um erro inesperado.',
      icone: 'alert-circle-outline',
      corIcone: colors.expense,
      botoes: [
        { texto: 'Entendi', onPress: () => setAlerta((a) => ({ ...a, visible: false })) },
      ],
    });
  };

  const handleSalvarMovimentacao = async (novaMovimentacao) => {
    try {
      if (movimentoEmEdicao) {
        // editar movimentação existente
        await updateTransaction(id, movimentoEmEdicao.id, {
          ...movimentoEmEdicao,
          ...novaMovimentacao,
          valor: Number(novaMovimentacao.valor ?? 0),
        });
        setMovimentoEmEdicao(null);
      } else {
        // adicionar movimentação nova
        await addTransaction(id, {
          ...novaMovimentacao,
          valor: Number(novaMovimentacao.valor ?? 0),
        });
      }
      setModalMovVisible(false);
    } catch (err) {
      // 🔹 Mantém o modal de movimentação aberto para o usuário corrigir o valor.
      mostrarErro('Não foi possível salvar', err);
    }
  };

  const handleLongPress = (mov) => {
    vibrarMedio();
    setAlerta({
      visible: true,
      titulo: 'Opções de Movimentação',
      mensagem: `${mov.descricao || 'Sem descrição'} - R$ ${(Number(
        mov.valor ?? 0
      )).toFixed(2)}`,
      botoes: [
        {
          texto: 'Editar',
          onPress: () => {
            setMovimentoEmEdicao(mov);
            setModalMovVisible(true);
            setAlerta((a) => ({ ...a, visible: false }));
          },
        },
        {
          texto: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(id, mov.id);
              setAlerta((a) => ({ ...a, visible: false }));
            } catch (err) {
              mostrarErro('Não foi possível excluir', err);
            }
          },
        },
        {
          texto: 'Cancelar',
          onPress: () => setAlerta((a) => ({ ...a, visible: false })),
        },
      ],
    });
  };

  return (
    <>
      <JanelaModal visivel={visible} aoFechar={onClose}>
        <View style={[globalStyles.modalContainer, { paddingBottom: 20 + insets.bottom }]}>
          {/* Header */}
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>{nome}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {/* 🕘 Botão para abrir a Linha do Tempo do investimento (ver
                  ARQUITETURA.md seção 18) — diferente do "Histórico de
                  Movimentações" abaixo, que é sobre aportes/resgates. */}
              <TouchableOpacity
                onPress={() => setHistoricoVisible(true)}
                style={{ marginRight: 15 }}
              >
                <MaterialCommunityIcons
                  name="history"
                  size={30}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
              {/* ✏️ Botão para abrir ModalEdicao do investimento */}
              <TouchableOpacity
                onPress={() => setModalEdicaoVisible(true)}
                style={{ marginRight: 15 }}
              >
                <MaterialCommunityIcons
                  name="pencil-circle-outline"
                  size={32}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose}>
                <MaterialCommunityIcons
                  name="close-circle"
                  size={32}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* "Onde está guardado" é opcional; "Não Informado" é o que as metas
              antigas gravavam quando o campo ficava vazio. */}
          {!!instituicao && instituicao !== 'Não Informado' && (
            <Text style={globalStyles.modalSubtitle}>{instituicao}</Text>
          )}

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          >
            <Text style={globalStyles.modalSectionTitle}>Valor Atual</Text>
            <Text style={globalStyles.modalValorAtual}>
              R${' '}
              {valorAtualSeguro.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
              })}
            </Text>

            {metaSegura > 0 && (
              <>
                <ProgressBar progress={progresso} color={colors.primary} />
                <View style={globalStyles.modalProgressLabels}>
                  <Text style={globalStyles.textSecondary}>
                    Meta: R${' '}
                    {metaSegura.toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                    })}
                  </Text>
                  <Text style={globalStyles.textSecondary}>
                    {progresso.toFixed(1)}%
                  </Text>
                </View>
              </>
            )}

            <Text style={globalStyles.modalSectionTitle}>
              Histórico de Movimentações
            </Text>
            {movimentacoes.length > 0 ? (
              <FlatList
                data={[...movimentacoes].reverse()}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity onLongPress={() => handleLongPress(item)}>
                    <View style={globalStyles.listItem}>
                      <MaterialCommunityIcons
                        name={
                          item.tipo === 'Aporte'
                            ? 'arrow-up-circle'
                            : 'arrow-down-circle'
                        }
                        size={28}
                        color={
                          item.tipo === 'Aporte'
                            ? colors.balance
                            : colors.decorativeRed
                        }
                        style={globalStyles.listItemIcon}
                      />
                      <View style={globalStyles.listItemInfo}>
                        <Text style={globalStyles.listItemTitle}>
                          {item.descricao || 'Sem descrição'}
                        </Text>
                        <Text style={globalStyles.listItemSubtitle}>
                          {item.data
                            ? new Date(item.data).toLocaleDateString(
                                'pt-BR',
                                { timeZone: 'UTC' }
                              )
                            : ''}
                        </Text>
                      </View>
                      <Text
                        style={[
                          globalStyles.value,
                          {
                            color:
                              item.tipo === 'Aporte'
                                ? colors.income
                                : colors.expense,
                          },
                        ]}
                      >
                        {item.tipo === 'Aporte' ? '+' : '-'} R${' '}
                        {Number(item.valor ?? 0).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                        })}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
                scrollEnabled={false}
              />
            ) : (
              <Text style={globalStyles.noDataText}>
                Nenhuma movimentação registrada.
              </Text>
            )}
          </ScrollView>

          <TouchableOpacity
            style={globalStyles.modalBotaoAdd}
            onPress={() => {
              setMovimentoEmEdicao(null);
              setModalMovVisible(true);
            }}
          >
            <MaterialCommunityIcons name="plus" size={20} color={colors.textOnColor} />
            <Text style={globalStyles.modalBotaoAddTexto}>
              {' '}
              Adicionar Movimentação
            </Text>
          </TouchableOpacity>
        </View>

        {/* As janelas abaixo ficam DENTRO da janela de detalhes: no iPhone, uma
            janela aberta ao lado de outra não aparece e trava a tela (era o
            lápis de editar que não abria). */}
        {/* Modal para adicionar/editar movimentação */}
        <MovimentacaoInvestModal
          visible={modalMovVisible}
          onClose={() => {
            setMovimentoEmEdicao(null);
            setModalMovVisible(false);
          }}
          onSave={handleSalvarMovimentacao}
          initialData={movimentoEmEdicao}
          saldoAtual={valorAtualSeguro}
        />

        <AlertaModal
          visible={alerta.visible}
          titulo={alerta.titulo}
          mensagem={alerta.mensagem}
          botoes={alerta.botoes}
          onClose={() => setAlerta((a) => ({ ...a, visible: false }))}
        />

        <ModalEdicao
          visivel={modalEdicaoVisible}
          aoFechar={() => setModalEdicaoVisible(false)}
          aoSalvar={async (dados) => {
            try {
              // ✅ Corrigido: passa apenas id e dados, conforme assinatura do hook
              await onUpdateInvestment(id, dados);
              setModalEdicaoVisible(false);
            } catch (err) {
              // Mantém o ModalEdicao aberto para o usuário corrigir o valor.
              mostrarErro('Não foi possível salvar', err);
            }
          }}
          aoExcluir={async () => {
            await onDeleteInvestment(id);
            setModalEdicaoVisible(false);
            onClose();
          }}
          item={investment}
          tipo="investimento"
          titulo="Editar Meta"
        />

        <ModalHistoricoParcelas
          visible={historicoVisible}
          onClose={() => setHistoricoVisible(false)}
          item={{
            entidadeId: id,
            entidade: 'investimento',
            descricao: nome,
            collectionName: 'investimentos',
          }}
        />
      </JanelaModal>
    </>
  );
}
