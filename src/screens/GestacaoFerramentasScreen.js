import { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Contact, requestPermissionsAsync } from 'expo-contacts';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { formatarBRL } from '../utils/formatarValor';
import { normalizarParaISO } from '../utils/formatarData';
import { novoItemMala } from '../utils/malas';
import { novoItem } from '../utils/mercado';
import { resumoDasContracoes, intervalosDasContracoes, telefoneParaLigar, itensDoPreNatal } from '../utils/gestacao';
import { MALA_MATERNIDADE, ENXOVAL } from '../data/gestacaoListas';
import { useGestacoes } from '../hooks/useGestacoes';
import { useMalas } from '../hooks/useMalas';
import { useMercado } from '../hooks/useMercado';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import ContatoModal from '../components/gestacao/ContatoModal';
import AlertaModal from '../components/AlertaModal';

// Ferramentas da gestação (1.20.0): cronômetro de contrações (a tela fica
// acesa enquanto conta), contador de movimentos (opcional, sem meta — as
// orientações divergem), sinais de alerta com SAMU e contatos de emergência
// (escolhidos da agenda ou digitados — pedido do usuário), mala da
// maternidade (vira uma mala no módulo Malas), enxoval (vira uma lista no
// Mercado) e o total de gastos do pré-natal lançados em Finanças.
// Tudo fica na gestação (contracoes, movimentos, contatos, malaId, enxovalId).
// A contagem de movimentos em andamento também (`contagemMovimentos`, salva a
// cada toque — pedido do usuário: não se perde se o app fechar no meio).
const TAG_TELA_ACESA = 'gestacao-contracoes';
const hora = (isoDataHora) => {
  const d = new Date(isoDataHora);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const diaDe = (isoDataHora) => normalizarParaISO(new Date(isoDataHora));
const relogio = (seg) => `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`;
const minutos = (m) => (m === null ? '—' : `${String(m).replace('.', ',')} min`);

export default function GestacaoFerramentasScreen({ navigation, route }) {
  const { gestacoes, ativas, loading, atualizarGestacao } = useGestacoes();
  const gestacao = gestacoes.find((g) => g.id === route.params?.gestacaoId) || ativas[0] || null;
  const { malas, criarMala } = useMalas();
  const { listas, criarLista, atualizarLista } = useMercado();
  const { itens } = useConsultasExames();
  const hoje = normalizarParaISO(new Date());
  const [agora, setAgora] = useState(Date.now());
  const [contagem, setContagem] = useState(null); // { inicio, quantidade } — sessão de movimentos
  const [contatoAberto, setContatoAberto] = useState(null); // { contato, telefones }
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const rolagem = useRef(null);
  const posicoes = useRef({});

  // Contagem em andamento salva na gestação: volta ao abrir a tela de novo.
  useEffect(() => {
    if (!contagem && gestacao?.contagemMovimentos?.inicio) setContagem(gestacao.contagemMovimentos);
  }, [gestacao?.id, !!gestacao?.contagemMovimentos]);

  const contracoes = gestacao?.contracoes || [];
  const emAndamento = contracoes.find((c) => !c.fim) || null;

  // Relógio da contração / da contagem (1 s) e tela acesa enquanto conta.
  useEffect(() => {
    if (!emAndamento && !contagem) return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [!!emAndamento, !!contagem]);
  useEffect(() => {
    if (!emAndamento && !contagem) return;
    activateKeepAwakeAsync(TAG_TELA_ACESA).catch(() => {});
    return () => deactivateKeepAwake(TAG_TELA_ACESA);
  }, [!!emAndamento, !!contagem]);

  const irPara = (secao) => {
    const y = posicoes.current[secao];
    if (y !== undefined) rolagem.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
  };
  useEffect(() => {
    const secao = route.params?.secao;
    if (!secao || loading) return;
    const t = setTimeout(() => irPara(secao), 300);
    return () => clearTimeout(t);
  }, [route.params?.secao, loading]);

  const deHoje = useMemo(
    () => intervalosDasContracoes(contracoes.filter((c) => c.fim && diaDe(c.inicio) === hoje)).slice(0, 12),
    [contracoes, hoje]
  );
  const resumo = resumoDasContracoes(contracoes, agora);
  const gastos = useMemo(
    () => (gestacao ? itensDoPreNatal(itens, gestacao).filter((i) => i.financasRef && Number(i.valor) > 0) : []),
    [itens, gestacao]
  );

  if (loading) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  const falhou = (e, msg = 'Não foi possível salvar. Confira a internet e tente de novo.') => {
    console.error(msg, e);
    setErro(msg);
  };
  const gravar = (dados) => atualizarGestacao(gestacao.id, dados);

  // ---------- Contrações ----------
  const tocarContracao = async () => {
    vibrarLeve();
    const momento = new Date().toISOString();
    const lista = emAndamento
      ? contracoes.map((c) => (c.id === emAndamento.id ? { ...c, fim: momento } : c))
      : [...contracoes, { id: Date.now().toString(36), inicio: momento, fim: null }];
    try {
      await gravar({ contracoes: lista.slice(-200) });
    } catch (e) {
      falhou(e);
    }
  };
  const limparContracoes = async () => {
    try {
      await gravar({ contracoes: [] });
    } catch (e) {
      falhou(e);
    }
  };

  // ---------- Movimentos ----------
  const salvarContagem = (c) => {
    setContagem(c);
    gravar({ contagemMovimentos: c }).catch((e) => console.warn('Contagem não salva:', e?.message));
  };
  const terminarContagem = async () => {
    const sessao = { id: Date.now().toString(36), inicio: contagem.inicio, fim: new Date().toISOString(), quantidade: contagem.quantidade };
    setContagem(null);
    try {
      await gravar(
        sessao.quantidade
          ? { movimentos: [...(gestacao.movimentos || []), sessao].slice(-100), contagemMovimentos: null }
          : { contagemMovimentos: null }
      );
      if (sessao.quantidade) vibrarSucesso();
    } catch (e) {
      falhou(e);
    }
  };
  const ultimasContagens = [...(gestacao?.movimentos || [])].sort((a, b) => b.inicio.localeCompare(a.inicio)).slice(0, 5);

  // ---------- Contatos ----------
  const ligar = (telefone) => {
    vibrarLeve();
    Linking.openURL(`tel:${telefoneParaLigar(telefone)}`).catch((e) => falhou(e, 'Não foi possível abrir a ligação neste aparelho.'));
  };
  const escolherDaAgenda = async () => {
    try {
      const { granted } = await requestPermissionsAsync();
      if (!granted) {
        setContatoAberto({ contato: null, telefones: [] });
        return;
      }
      const c = await Contact.presentPicker();
      if (!c) return;
      const [nome, fones] = await Promise.all([c.getFullName(), c.getPhones()]);
      const telefones = [...new Set((fones || []).map((f) => f.number).filter(Boolean))];
      setContatoAberto({ contato: { nome: nome || '', telefone: telefones[0] || '' }, telefones });
    } catch (e) {
      console.warn('Agenda indisponível:', e?.message);
      setContatoAberto({ contato: null, telefones: [] });
    }
  };
  const salvarContato = async (dados) => {
    const id = dados.id || Date.now().toString(36);
    const lista = [...(gestacao.contatos || []).filter((c) => c.id !== id), { ...dados, id }];
    setContatoAberto(null);
    try {
      await gravar({ contatos: lista });
      vibrarSucesso();
    } catch (e) {
      abrirDepoisDeFechar(() => setErro('Não foi possível salvar. Confira a internet e tente de novo.'));
    }
  };
  const excluirContato = async (id) => {
    setContatoAberto(null);
    try {
      await gravar({ contatos: (gestacao.contatos || []).filter((c) => c.id !== id) });
    } catch (e) {
      abrirDepoisDeFechar(() => setErro('Não foi possível excluir. Confira a internet e tente de novo.'));
    }
  };

  // ---------- Mala e enxoval ----------
  const mala = malas.find((m) => m.id === gestacao?.malaId) || null;
  const enxoval = listas.find((l) => l.id === gestacao?.enxovalId) || null;
  const abrirMala = async () => {
    vibrarLeve();
    if (mala) return navigation.navigate('Mala', { malaId: mala.id });
    setOcupado(true);
    try {
      const id = await criarMala({ nome: 'Maternidade', itens: MALA_MATERNIDADE.map(([nome, cat]) => novoItemMala(nome, cat)) });
      await gravar({ malaId: id });
      navigation.navigate('Mala', { malaId: id });
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  };
  const abrirEnxoval = async () => {
    vibrarLeve();
    if (enxoval) return navigation.navigate('ListaCompras', { listaId: enxoval.id });
    setOcupado(true);
    try {
      const id = await criarLista('Enxoval do bebê');
      await atualizarLista(id, { itens: ENXOVAL.map((nome) => novoItem({ nome })) });
      await gravar({ enxovalId: id });
      navigation.navigate('ListaCompras', { listaId: id });
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  };

  if (!gestacao) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <Text style={[globalStyles.emptySubtext, { margin: 24 }]}>Nenhuma gestação sendo acompanhada.</Text>
      </SafeAreaView>
    );
  }

  const segundos = emAndamento ? Math.max(0, Math.round((agora - Date.parse(emAndamento.inicio)) / 1000)) : 0;
  const segundosContagem = contagem ? Math.max(0, Math.round((agora - Date.parse(contagem.inicio)) / 1000)) : 0;
  const marcar = (secao) => (e) => {
    posicoes.current[secao] = e.nativeEvent.layout.y;
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView ref={rolagem} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Contrações */}
        <View style={[globalStyles.card, { alignItems: 'center' }]} onLayout={marcar('contracoes')}>
          <Text style={[globalStyles.mercadoOpcaoTitulo, { alignSelf: 'flex-start' }]}>Contrações</Text>
          <Text style={[globalStyles.listItemSubtitle, { alignSelf: 'flex-start', marginBottom: 10 }]}>
            Toque quando a contração começar e de novo quando terminar.
          </Text>
          <Text style={globalStyles.gestacaoCronometro}>{relogio(segundos)}</Text>
          <TouchableOpacity
            style={[globalStyles.gestacaoBotaoContracao, emAndamento && globalStyles.gestacaoBotaoContracaoAtivo, { width: 170, height: 170, marginVertical: 12 }]}
            onPress={tocarContracao}
            accessibilityLabel={emAndamento ? 'A contração terminou' : 'A contração começou'}
          >
            <Text style={globalStyles.gestacaoBotaoContracaoTexto}>{emAndamento ? 'Terminou' : 'Começou'}</Text>
          </TouchableOpacity>
          {resumo && (
            <Text style={globalStyles.listItemSubtitle}>
              Última hora: {resumo.quantidade} · duram {resumo.duracaoMedia} s · a cada {minutos(resumo.intervaloMedio)}
            </Text>
          )}
          {deHoje.length > 0 && (
            <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
              <View style={{ flexDirection: 'row', marginBottom: 4 }}>
                {['Começou', 'Durou', 'Intervalo'].map((t) => (
                  <Text key={t} style={[globalStyles.fichaRotulo, { flex: 1 }]}>{t}</Text>
                ))}
              </View>
              {deHoje.map((c) => (
                <View key={c.id} style={{ flexDirection: 'row', paddingVertical: 3 }}>
                  <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{hora(c.inicio)}</Text>
                  <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{c.duracao} s</Text>
                  <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{minutos(c.intervalo)}</Text>
                </View>
              ))}
              <TouchableOpacity onPress={limparContracoes} style={{ paddingVertical: 8 }}>
                <Text style={globalStyles.gestacaoLink}>Limpar a lista</Text>
              </TouchableOpacity>
            </View>
          )}
          <Text style={[globalStyles.listItemSubtitle, { marginTop: 8, alignSelf: 'flex-start' }]}>
            Contrações ritmadas e cada vez mais próximas: siga o que você combinou com quem acompanha seu pré-natal. Antes de
            37 semanas, procure atendimento.
          </Text>
        </View>

        {/* Movimentos */}
        <View style={globalStyles.card} onLayout={marcar('movimentos')}>
          <Text style={globalStyles.mercadoOpcaoTitulo}>Movimentos do bebê</Text>
          <Text style={[globalStyles.listItemSubtitle, { marginBottom: 10 }]}>
            Opcional, sem meta: conte quando quiser. Se perceber que o bebê está se mexendo menos que o normal dele, procure
            atendimento.
          </Text>
          {contagem ? (
            <>
              <Text style={[globalStyles.gestacaoCronometro, { alignSelf: 'center' }]}>{contagem.quantidade}</Text>
              <Text style={[globalStyles.listItemSubtitle, { alignSelf: 'center' }]}>movimentos em {relogio(segundosContagem)}</Text>
              <TouchableOpacity
                style={[globalStyles.botaoPrimarioLargo, { paddingVertical: 18 }]}
                onPress={() => {
                  vibrarLeve();
                  salvarContagem({ ...contagem, quantidade: contagem.quantidade + 1 });
                }}
              >
                <Text style={globalStyles.saveButtonText}>Mexeu!</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[globalStyles.botaoContorno, { paddingVertical: 12, marginTop: 10 }]} onPress={terminarContagem}>
                <Text style={globalStyles.botaoContornoTexto}>Terminar</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={() => salvarContagem({ inicio: new Date().toISOString(), quantidade: 0 })}>
              <Text style={globalStyles.saveButtonText}>Começar a contar</Text>
            </TouchableOpacity>
          )}
          {ultimasContagens.map((s) => (
            <Text key={s.id} style={[globalStyles.listItemSubtitle, { marginTop: 6 }]}>
              {diaDe(s.inicio).split('-').reverse().slice(0, 2).join('/')} {hora(s.inicio)} · {s.quantidade} movimentos em{' '}
              {Math.max(1, Math.round((Date.parse(s.fim) - Date.parse(s.inicio)) / 60000))} min
            </Text>
          ))}
        </View>

        {/* Sinais de alerta e contatos */}
        <View style={globalStyles.card} onLayout={marcar('alerta')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MaterialCommunityIcons name="alert-outline" size={24} color={colors.error} style={{ marginRight: 8 }} />
            <Text style={globalStyles.mercadoOpcaoTitulo}>Sinais de alerta</Text>
          </View>
          <Text style={[globalStyles.gestacaoTexto, { marginTop: 8 }]}>
            Procure atendimento na hora se tiver sangramento, perda de líquido, dor de cabeça forte ou visão embaçada,
            inchaço repentino, febre ou se o bebê estiver se mexendo menos.
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('GestacaoGuia', { tema: 'alerta' })} style={{ paddingVertical: 8 }}>
            <Text style={globalStyles.gestacaoLink}>Ver a lista completa</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[globalStyles.gestacaoBotaoEmergencia, { paddingVertical: 14 }]} onPress={() => ligar('192')}>
            <MaterialCommunityIcons name="phone" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
            <Text style={globalStyles.saveButtonText}>Ligar para o SAMU (192)</Text>
          </TouchableOpacity>

          <Text style={[globalStyles.fichaRotulo, { marginTop: 16, marginBottom: 6 }]}>Contatos de emergência</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(gestacao.contatos || []).map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[globalStyles.botaoContorno, { flexDirection: 'column', paddingVertical: 8, paddingHorizontal: 14, minWidth: 110 }]}
                onPress={() => ligar(c.telefone)}
                onLongPress={() => setContatoAberto({ contato: c, telefones: [] })}
                accessibilityLabel={`Ligar para ${c.nome}`}
              >
                <Text style={globalStyles.botaoContornoTexto}>{c.nome}</Text>
                {!!c.relacao && <Text style={globalStyles.listItemSubtitle}>{c.relacao}</Text>}
              </TouchableOpacity>
            ))}
          </View>
          {(gestacao.contatos || []).length > 0 && (
            <Text style={[globalStyles.listItemSubtitle, { marginTop: 6 }]}>Um toque liga. Segure para editar.</Text>
          )}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <TouchableOpacity style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]} onPress={escolherDaAgenda}>
              <MaterialCommunityIcons name="account-search-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={globalStyles.botaoContornoTexto}>Da agenda</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]} onPress={() => setContatoAberto({ contato: null, telefones: [] })}>
              <MaterialCommunityIcons name="keyboard-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={globalStyles.botaoContornoTexto}>Digitar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mala, enxoval e gastos */}
        <View style={globalStyles.card} onLayout={marcar('mala')}>
          <Text style={globalStyles.mercadoOpcaoTitulo}>Mala e enxoval</Text>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }} onPress={abrirMala} disabled={ocupado}>
            <MaterialCommunityIcons name="bag-suitcase-outline" size={22} color={colors.primary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.listItemTitle}>Mala da maternidade</Text>
              <Text style={globalStyles.listItemSubtitle}>
                {mala
                  ? `${(mala.itens || []).filter((i) => i.naMala).length} de ${(mala.itens || []).length} itens na mala · Malas`
                  : 'Criar a mala pronta no módulo Malas'}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }} onPress={abrirEnxoval} disabled={ocupado}>
            <MaterialCommunityIcons name="cart-outline" size={22} color={colors.primary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.listItemTitle}>Enxoval do bebê</Text>
              <Text style={globalStyles.listItemSubtitle}>
                {enxoval ? `${(enxoval.itens || []).length} itens na lista · Mercado` : 'Criar a lista pronta no Mercado'}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
            <MaterialCommunityIcons name="cash" size={22} color={colors.expense} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.listItemTitle}>Gastos do pré-natal</Text>
              <Text style={globalStyles.listItemSubtitle}>
                {gastos.length
                  ? `${formatarBRL(gastos.reduce((s, i) => s + Number(i.valor), 0))} em ${gastos.length} ${gastos.length === 1 ? 'consulta ou exame lançado' : 'consultas e exames lançados'} em Finanças`
                  : 'Nenhuma consulta ou exame lançado em Finanças ainda'}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <ContatoModal
        visivel={!!contatoAberto}
        contato={contatoAberto?.contato || null}
        telefones={contatoAberto?.telefones || []}
        aoSalvar={salvarContato}
        aoExcluir={excluirContato}
        aoFechar={() => setContatoAberto(null)}
        onDismiss={aoTerminarDeFechar}
      />
      <AlertaModal
        visible={!!erro}
        onClose={() => setErro(null)}
        titulo="Ops"
        mensagem={erro || ''}
        icone="alert-circle-outline"
        corIcone={colors.error}
        botoes={[{ texto: 'OK', onPress: () => setErro(null) }]}
      />
    </SafeAreaView>
  );
}
