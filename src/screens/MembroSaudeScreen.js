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
  mudancasParaFinancas,
  planoPendente,
  fichaPendente,
  textoIdade,
} from '../utils/saude';
import { useMembros } from '../hooks/useMembros';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useGastos } from '../hooks/useGastos';
import { useCartoes } from '../hooks/useCartoes';
import { useCategorias } from '../hooks/useCategorias';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { useAvisoDesfazer } from '../hooks/useAvisoDesfazer';
import ModernTabs from '../components/ModernTabs';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';
import ConsultaExameModal from '../components/saude/ConsultaExameModal';
import RegistrarGastoModal from '../components/saude/RegistrarGastoModal';
import FichaSaudeModal from '../components/saude/FichaSaudeModal';
import ModalCriacao from '../components/ModalCriacao';
import AlertaModal from '../components/AlertaModal';
import AvisoDesfazer from '../components/AvisoDesfazer';

// Saúde de um membro (2026-11-25). Abas: Consultas e exames (entrega 1);
// Vacinas e Ficha já ocupam o lugar, com o conteúdo nas próximas entregas
// (decisão do usuário). Consulta/exame salvo com valor → pergunta se vira
// gasto (RegistrarGastoModal) e abre o formulário de Finanças já preenchido,
// como o Mercado faz; o lançamento criado fica ligado à consulta
// (`financasRef`): editar a consulta atualiza Finanças e excluir pergunta se
// exclui os dois. Regras: utils/saude.js.

const EM_BREVE = {
  vacinas: {
    icone: 'needle',
    titulo: 'Vacinas: em breve',
    texto:
      'O calendário de vacinação do SUS e da SBIm para a idade de cada um, com o que já foi tomado, o que está atrasado e as campanhas do ano.',
  },
};

export default function MembroSaudeScreen({ route, navigation }) {
  const { membroId, abrirItemId, novaData } = route.params || {};
  const { membros, loading: carregandoMembros, atualizarMembro } = useMembros();
  const { fichaDe, salvarFicha, loading: carregandoFichas } = useFichasSaude();
  const ficha = fichaDe(membroId);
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
  const { addGasto, updateGasto, deleteGasto } = useGastos(mesAtual, anoAtual);
  const { addCartao, updateCartao, excluirGrupoInteiro } = useCartoes(mesAtual, anoAtual);
  const { categorias } = useCategorias();

  const [aba, setAba] = useState('consultas');
  const [formVisivel, setFormVisivel] = useState(false);
  // Item aberto no formulário (null = novo). Fica guardado enquanto a janela fecha.
  const [editando, setEditando] = useState(null);
  // Data já escolhida para um item novo (veio do calendário; null = hoje).
  const [dataNova, setDataNova] = useState(null);
  const [salvando, setSalvando] = useState(false);
  // Pergunta "Registrar em Finanças?" sobre este item (já salvo, com id).
  const [perguntaItem, setPerguntaItem] = useState(null);
  const [perguntaVisivel, setPerguntaVisivel] = useState(false);
  const [criacao, setCriacao] = useState(null);
  const [criacaoVisivel, setCriacaoVisivel] = useState(false);
  const [erro, setErro] = useState(null);
  const [fichaVisivel, setFichaVisivel] = useState(false);
  // Troca de janela (iPhone): a próxima só abre depois que a atual fechou.
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const { aviso, mostrarAviso, fecharAviso } = useAvisoDesfazer();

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

  // Veio do calendário em "Adicionar neste dia": formulário novo já na data.
  // Espera a ficha e o membro: o atendimento já marcado depende do plano.
  useEffect(() => {
    if (!novaData || carregandoFichas || !membro) return;
    navigation.setParams({ novaData: undefined });
    vibrarLeve();
    setEditando(null);
    setDataNova(novaData);
    setFormVisivel(true);
  }, [novaData, carregandoFichas, !!membro]);

  const mostrarErro = (mensagem) => abrirDepoisDeFechar(() => setErro(mensagem));

  const abrir = (item) => {
    vibrarLeve();
    setEditando(item);
    setDataNova(null);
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
        levarParaFinancas(editando, salvo);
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

  // Consulta ligada a um lançamento: o que mudou vai junto para Finanças.
  // Falhar aqui não desfaz a consulta (já salva) — só avisa.
  const levarParaFinancas = async (antes, depois) => {
    const mudancas = mudancasParaFinancas(antes, depois, membro?.nome);
    if (!mudancas) return;
    const { ref, campos, pendente } = mudancas;
    try {
      if (Object.keys(campos).length > 0) {
        if (ref.tipo === 'gasto') await updateGasto(ref.id, campos);
        else await updateCartao(ref.parcelaId, campos);
      }
      mostrarAviso(
        pendente.length > 0
          ? `No cartão, ${pendente.join(' e ')} não mudam sozinhos: ajuste a compra em Finanças.`
          : 'Atualizado também em Finanças.'
      );
    } catch (e) {
      console.error('Erro ao atualizar Finanças pela consulta:', e);
      mostrarAviso('Não foi possível atualizar Finanças. Confira lá e ajuste à mão.');
    }
  };

  // `comFinancas`: exclui também o lançamento ligado (a pessoa escolheu).
  const excluir = async (comFinancas = false) => {
    setFormVisivel(false);
    const ref = editando.financasRef;
    try {
      await excluirItem(editando.id);
    } catch (e) {
      console.error('Erro ao excluir consulta/exame:', e);
      mostrarErro('Não foi possível excluir. Confira a internet e tente de novo.');
      return;
    }
    if (!comFinancas || !ref) return;
    try {
      if (ref.tipo === 'gasto') await deleteGasto(ref.id);
      else await excluirGrupoInteiro(ref.idCompra);
      mostrarAviso('Excluído também de Finanças.');
    } catch (e) {
      console.error('Erro ao excluir o lançamento ligado:', e);
      mostrarErro('A consulta foi excluída, mas o lançamento continua em Finanças. Exclua por lá.');
    }
  };

  // ---------- Ficha ----------
  const salvarFichaDoMembro = async ({ dataNascimento, temPlano, plano }) => {
    setSalvando(true);
    try {
      if (dataNascimento !== (membro.dataNascimento || null)) await atualizarMembro(membroId, { dataNascimento });
      await salvarFicha(membroId, { temPlano, plano, respondidoEm: ficha?.respondidoEm || hoje });
      vibrarSucesso();
      setFichaVisivel(false);
    } catch (e) {
      console.error('Erro ao salvar a ficha:', e);
      setFichaVisivel(false);
      mostrarErro('Não foi possível salvar a ficha. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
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
    // "Pago" vem sempre desmarcado: a pessoa confirma no formulário se já
    // pagou (antes, data passada entrava como paga — 2026-11-25).
    setCriacao({
      tipo: opcao,
      item,
      valoresIniciais:
        opcao === 'gasto'
          ? { ...comuns, valor: item.valor, dataVencimento: data }
          : { ...comuns, valorTotal: item.valor, dataCompra: data },
    });
    abrirDepoisDeFechar(() => setCriacaoVisivel(true));
  };

  // Formulário de Finanças salvo: grava o lançamento e marca a consulta como
  // registrada (não pergunta de novo). Cancelar não marca nada.
  const salvarLancamento = async (valores) => {
    setCriacaoVisivel(false);
    const [ano, mes] = criacao.item.data.split('-').map(Number);
    let financasRef;
    try {
      if (criacao.tipo === 'gasto') {
        const id = await addGasto({ ...valores, mes, ano });
        financasRef = { tipo: 'gasto', id };
      } else {
        const criado = await addCartao({ ...valores, mes, ano });
        financasRef = { tipo: 'cartao', ...criado };
      }
    } catch (e) {
      console.error('Erro ao registrar em Finanças:', e);
      mostrarErro('Não foi possível registrar em Finanças. Tente de novo editando a consulta.');
      return;
    }
    atualizarItem(criacao.item.id, { financas: criacao.tipo, financasRef }).catch((e) =>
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
          { key: 'ficha', label: 'Ficha', icon: 'card-account-details-outline', pendente: fichaPendente(ficha) },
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

        <ScrollView tabKey="ficha" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <View style={globalStyles.card}>
            <Text style={globalStyles.fichaRotulo}>Data de nascimento</Text>
            <Text style={globalStyles.fichaValor}>
              {membro.dataNascimento
                ? `${formatarDataParaExibicao(membro.dataNascimento).replace(/-/g, '/')} · ${textoIdade(membro.dataNascimento, hoje)}`
                : 'Não informada (só registrar)'}
            </Text>

            <Text style={[globalStyles.fichaRotulo, { marginTop: 16 }]}>Plano de saúde</Text>
            {!ficha ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <View style={globalStyles.pontoPendente} />
                <Text style={globalStyles.fichaAviso}>Falta responder se tem plano</Text>
              </View>
            ) : !ficha.temPlano ? (
              <Text style={globalStyles.fichaValor}>Não tem (consultas vêm como SUS)</Text>
            ) : planoPendente(ficha) ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <View style={globalStyles.pontoPendente} />
                <Text style={globalStyles.fichaAviso}>Tem plano: falta preencher os dados</Text>
              </View>
            ) : (
              <Text style={globalStyles.fichaValor}>
                {[ficha.plano.operadora, ficha.plano.nome].filter(Boolean).join(' · ')}
                {ficha.plano.carteirinha ? `\nCarteirinha ${ficha.plano.carteirinha}` : ''}
              </Text>
            )}

            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 20, paddingVertical: 10 }]}
              onPress={() => {
                vibrarLeve();
                setFichaVisivel(true);
              }}
            >
              <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={globalStyles.botaoContornoTexto}>Editar ficha</Text>
            </TouchableOpacity>
          </View>
          <Text style={[globalStyles.emptySubtext, { marginTop: 16 }]}>
            Em breve: tipo sanguíneo, alergias, remédios de uso contínuo e contato de emergência.
          </Text>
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
        dataInicial={dataNova}
        ficha={ficha}
        ocupado={salvando}
        aoSalvar={salvar}
        aoExcluir={excluir}
        aoFechar={() => setFormVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />

      <FichaSaudeModal
        visivel={fichaVisivel}
        membro={membro}
        ficha={ficha}
        ocupado={salvando}
        aoSalvar={salvarFichaDoMembro}
        aoFechar={() => setFichaVisivel(false)}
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
      <AvisoDesfazer aviso={aviso} aoFechar={fecharAviso} />
    </SafeAreaView>
  );
}
