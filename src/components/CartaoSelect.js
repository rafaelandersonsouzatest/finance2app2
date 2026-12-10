import { useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import JanelaModal from './JanelaModal';
import AreaFormulario from './AreaFormulario';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useCarteira } from '../hooks/useCarteira';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import CartaoVisual from './CartaoVisual';
import { useVisibility } from '../contexts/VisibilityContext';
import GerenciarCarteiraModal from './carteira/GerenciarCarteiraModal';
import FormularioCartaoModal from './carteira/FormularioCartaoModal';

// =========================================================
// 🔹 Seletor único de "qual cartão" está associado a uma compra — mesmo
// padrão de MembroSelect.js/CategoriaSelect.js (consumidor puro de
// useCarteira, nenhum acesso a Firestore aqui dentro; a seleção é sempre um
// objeto completo, não uma string, para quem usa o componente ter o `id`).
//
// Dentro do seletor só existem duas coisas: a lista de cartões cadastrados
// (+ "Outro cartão...", para o caso informal/pontual, mesmo tratamento de
// "Outra pessoa..." do MembroSelect) e o atalho "Gerenciar cartões" — não há
// criação rápida aqui dentro; quem precisa cadastrar um cartão de verdade
// acessa "Gerenciar cartões", cadastra, volta e continua o lançamento.
// 1.21.5 (pedido do usuário): a janela "Outro cartão" sugere cadastrar — sem
// cadastro, o mês das parcelas é estimado (utils/datasMensais.js). "Cadastrar
// este cartão" abre o formulário com o nome e, salvo, já escolhe o cartão.
// =========================================================
export const CartaoSelect = ({
  cartaoSelecionado,
  onSelecionar,
  label = 'Cartão',
  mostrarLabel = true,
  onBloquearFechamento,
  // { [cartaoId]: total } da fatura do mês, vindo de quem já tem os dados do
  // mês (SaidasScreen → ModalCriacao/ModalEdicao) — mostrado em cada cartão
  // da lista. Sem ele, os cartões aparecem sem o valor.
  faturasPorCartao,
}) => {
  const { formatValue } = useVisibility();
  // Recuo da barra de navegação do sistema: o modal é translúcido e vai até
  // a borda de baixo da tela (mesma regra do AreaFormulario/UserMenu).
  const insets = useSafeAreaInsets();
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const { cartoesCadastrados } = useCarteira();
  const cartoesAtivos = cartoesCadastrados.filter((c) => c.ativo !== false);

  const [modalVisivel, setModalVisivel] = useState(false);
  const [modalOutroVisivel, setModalOutroVisivel] = useState(false);
  const [modalGerenciarVisivel, setModalGerenciarVisivel] = useState(false);
  const [cadastroVisivel, setCadastroVisivel] = useState(false);
  const [nomeCadastro, setNomeCadastro] = useState(null);
  const [nomeOutro, setNomeOutro] = useState('');

  const fecharModal = () => {
    setModalVisivel(false);
    onBloquearFechamento?.(false);
  };

  const handleSelecionarCartao = (cartao) => {
    onSelecionar({ id: cartao.id, nome: cartao.nome, cor: cartao.cor, banco: cartao.banco || null });
    fecharModal();
  };

  const abrirOutro = () => {
    onBloquearFechamento?.(true);
    setModalOutroVisivel(true);
  };

  const fecharOutro = () => {
    setModalOutroVisivel(false);
    setNomeOutro('');
    onBloquearFechamento?.(false);
  };

  const confirmarOutro = () => {
    const nome = nomeOutro.trim();
    if (!nome) return;
    onSelecionar({ id: null, nome, cor: null, banco: null });
    fecharOutro();
    fecharModal();
  };

  // Troca a janela "Outro cartão" pelo formulário de cadastro (iPhone: uma
  // janela de cada vez — useTrocaDeModal).
  const cadastrarOutro = () => {
    setNomeCadastro({ nome: nomeOutro.trim() });
    setModalOutroVisivel(false);
    abrirDepoisDeFechar(() => setCadastroVisivel(true));
  };

  const fecharCadastro = () => {
    setCadastroVisivel(false);
    setNomeOutro('');
    onBloquearFechamento?.(false);
  };

  const cadastrado = (cartao) => {
    onSelecionar({ id: cartao.id, nome: cartao.nome, cor: cartao.cor, banco: cartao.banco || null });
    fecharModal();
  };

  const abrirGerenciar = () => {
    onBloquearFechamento?.(true);
    setModalGerenciarVisivel(true);
  };

  const fecharGerenciar = () => {
    setModalGerenciarVisivel(false);
    onBloquearFechamento?.(false);
  };

  const nomeExibido =
    (typeof cartaoSelecionado === 'object' ? cartaoSelecionado?.nome : cartaoSelecionado) || null;
  const corExibida = typeof cartaoSelecionado === 'object' ? cartaoSelecionado?.cor : null;

  return (
    <View style={{ marginBottom: -2 }}>
      {mostrarLabel && <Text style={globalStyles.label}>{label}</Text>}

      <TouchableOpacity
        onPress={() => {
          onBloquearFechamento?.(true);
          setModalVisivel(true);
        }}
        style={[
          globalStyles.input,
          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          {!!corExibida && (
            // 🔹 Miniatura no formato de cartão (não uma bolinha) — mais
            // imersivo, mesma cor cadastrada do CartaoVisual.
            <View
              style={{
                width: 22,
                height: 14,
                borderRadius: 3,
                backgroundColor: corExibida,
                marginRight: 8,
              }}
            />
          )}
          <Text
            style={{ color: nomeExibido ? colors.textPrimary : colors.textSecondary, fontSize: 16 }}
            numberOfLines={1}
          >
            {nomeExibido || `Selecionar ${label.toLowerCase()}`}
          </Text>
        </View>
        <MaterialCommunityIcons name="chevron-down" size={22} color={colors.textSecondary} />
      </TouchableOpacity>

      {/* Modal principal — lista de cartões cadastrados + "Outro cartão..." */}
      <JanelaModal visivel={modalVisivel} aoFechar={fecharModal} onDismiss={aoTerminarDeFechar}>
        <View style={[globalStyles.modalContainer, { maxHeight: '80%' }, { paddingBottom: 20 + insets.bottom }]}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>{label}</Text>
            <TouchableOpacity onPress={fecharModal}>
              <MaterialCommunityIcons name="close-circle" size={28} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={cartoesAtivos}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={{ marginBottom: 12 }}>
                <CartaoVisual
                  cartao={item}
                  tamanho="compacto"
                  onPress={() => handleSelecionarCartao(item)}
                  destaque={
                    faturasPorCartao
                      ? { rotulo: 'Fatura do mês', valor: formatValue(faturasPorCartao[item.id] || 0) }
                      : undefined
                  }
                />
              </View>
            )}
            ListEmptyComponent={
              <Text style={[globalStyles.noDataText, { marginBottom: 12 }]}>
                Nenhum cartão cadastrado ainda.
              </Text>
            }
            ListFooterComponent={
              <View>
                <TouchableOpacity
                  style={[globalStyles.listItem, { flexDirection: 'row', alignItems: 'center' }]}
                  onPress={() => {
                    // Lista fecha antes da janela do nome abrir (iPhone: ver
                    // hooks/useTrocaDeModal.js).
                    setModalVisivel(false);
                    abrirDepoisDeFechar(abrirOutro);
                  }}
                >
                  <MaterialCommunityIcons name="credit-card-outline" size={22} color={colors.textSecondary} />
                  <Text style={[globalStyles.listItemTitle, { marginLeft: 8, color: colors.textSecondary }]}>
                    Outro cartão...
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setModalVisivel(false);
                    abrirDepoisDeFechar(abrirGerenciar);
                  }}
                  style={{ alignItems: 'center', paddingVertical: 14 }}
                >
                  <Text style={globalStyles.textSecondary}>Gerenciar cartões</Text>
                </TouchableOpacity>
              </View>
            }
          />
        </View>
      </JanelaModal>

      {/* Modal pequeno — só pede o nome, para o caso pontual de um cartão
          não cadastrado (mesmo tratamento de "Outra pessoa..." em
          MembroSelect.js). */}
      <JanelaModal visivel={modalOutroVisivel} aoFechar={fecharOutro} onDismiss={aoTerminarDeFechar}>
        <View style={globalStyles.modalContainer}>
          <View style={globalStyles.modalHeader}>
            <Text style={globalStyles.modalTitle}>Outro cartão</Text>
            <TouchableOpacity onPress={fecharOutro}>
              <MaterialIcons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <AreaFormulario>
            <TextInput
              style={[globalStyles.input, { marginBottom: 12 }]}
              placeholder="Nome do cartão"
              placeholderTextColor={colors.textSecondary}
              value={nomeOutro}
              onChangeText={setNomeOutro}
              onSubmitEditing={confirmarOutro}
              autoFocus
            />
            <TouchableOpacity style={globalStyles.modalBotaoAdd} onPress={confirmarOutro}>
              <MaterialIcons name="check" size={20} color={colors.textOnColor} />
              <Text style={globalStyles.modalBotaoAddTexto}>Confirmar</Text>
            </TouchableOpacity>
            <Text style={[globalStyles.helperText, { marginTop: 16 }]}>
              Sem cadastro, o app estima o mês das parcelas. Cadastre o cartão com os dias de fechamento e vencimento
              para elas caírem no mês certo.
            </Text>
            <TouchableOpacity onPress={cadastrarOutro} style={{ marginTop: 8, paddingVertical: 8, alignSelf: 'flex-start' }}>
              <Text style={globalStyles.textAccent}>Cadastrar este cartão</Text>
            </TouchableOpacity>
          </AreaFormulario>
        </View>
      </JanelaModal>

      <FormularioCartaoModal
        visivel={cadastroVisivel}
        onFechar={fecharCadastro}
        valoresIniciais={nomeCadastro}
        onSalvo={cadastrado}
      />

      {modalGerenciarVisivel && (
        <GerenciarCarteiraModal visivel={modalGerenciarVisivel} onFechar={fecharGerenciar} />
      )}
    </View>
  );
};
