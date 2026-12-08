import { useState, useMemo, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import { membrosAtivos } from '../utils/membros';
import { consentiuSaude, podeTerGestacao, foraDaGestacao } from '../utils/saude';
import { vacinasDoMembro } from '../utils/vacinas';
import {
  resumoDaGestacao,
  novaGestacaoCompleta,
  itensDoPreNatal,
  examesDoTrimestre,
  examesQueFaltam,
  dadosDoNascimento,
} from '../utils/gestacao';
import { semanaDaTabela, SEMANA_MINIMA, SEMANA_MAXIMA } from '../data/gestacaoSemanas';
import { useAuth } from '../auth/useAuth';
import { useMembros } from '../hooks/useMembros';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useGestacoes } from '../hooks/useGestacoes';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useVacinas } from '../hooks/useVacinas';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import GestacaoModal from '../components/saude/GestacaoModal';
import NascimentoModal from '../components/gestacao/NascimentoModal';
import AlertaModal from '../components/AlertaModal';
import EditarMembroModal, { acoesDoMembro } from '../components/EditarMembroModal';

// Módulo Gestação (1.20.0) — tela principal. Semana e dias, o tamanho do bebê
// comparado a um alimento (setas: ver outras semanas), "Esta semana" (bebê,
// corpo, dica + "Saiba mais"), próximos (consulta, exames que faltam, vacina
// da vez) e atalhos para as outras telas. Sem gestação ativa: convite para
// começar (o módulo aparece para todos — decisão do usuário).
// Dados: hooks/useGestacoes.js; regras: utils/gestacao.js. Consultas e exames
// continuam na Saúde (consultasExames), mostrados aqui filtrados.

const ATALHOS = [
  { rota: 'GestacaoPreNatal', rotulo: 'Pré-natal', icone: 'stethoscope' },
  { rota: 'GestacaoUltrassons', rotulo: 'Ultrassons', icone: 'baby-face-outline' },
  { rota: 'GestacaoGestante', rotulo: 'Peso e pressão', icone: 'scale-bathroom' },
  { rota: 'GestacaoFerramentas', rotulo: 'Contrações e movimentos', icone: 'timer-outline' },
  { rota: 'GestacaoFerramentas', rotulo: 'Sinais de alerta', icone: 'alert-outline', cor: colors.error, params: { secao: 'alerta' } },
  { rota: 'GestacaoFerramentas', rotulo: 'Mala e enxoval', icone: 'bag-suitcase-outline', params: { secao: 'mala' } },
];

const dataBR = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');

export default function GestacaoScreen({ navigation, route }) {
  const { gestacaoId: idPedido, novaPara } = route.params || {};
  const { profile, atualizarPerfil } = useAuth();
  const apiMembros = useMembros();
  const { membros: todosMembros, loading: carregandoMembros, adicionarMembro } = apiMembros;
  const membros = useMemo(() => membrosAtivos(todosMembros), [todosMembros]);
  const { fichas, fichaDe, salvarFicha } = useFichasSaude();
  const { gestacoes, ativas, loading, criarGestacao, atualizarGestacao } = useGestacoes(fichas);
  const { itens } = useConsultasExames();
  const { registroDe } = useVacinas();
  const hoje = normalizarParaISO(new Date());
  const consentiu = consentiuSaude(profile);

  const daFamilia = ativas.filter((g) => membros.some((m) => m.id === g.membroId));
  const [escolhida, setEscolhida] = useState(idPedido || null);
  const gestacao = daFamilia.find((g) => g.id === escolhida) || daFamilia[0] || null;
  const gestante = gestacao ? membros.find((m) => m.id === gestacao.membroId) : null;
  const candidatas = membros.filter(
    (m) => podeTerGestacao(m.dataNascimento, hoje, m.sexo) && !daFamilia.some((g) => g.membroId === m.id)
  );
  // Quem não aparece em "Quem está grávida?" e por quê, com "Corrigir" (1.21.1).
  const foraDaLista = foraDaGestacao(todosMembros, hoje);
  const [corrigindoId, setCorrigindoId] = useState(null);
  const [corrigirVisivel, setCorrigirVisivel] = useState(false);
  const corrigindo = todosMembros.find((m) => m.id === corrigindoId) || null;

  const [semanaVista, setSemanaVista] = useState(null); // null = a semana de hoje
  const [formVisivel, setFormVisivel] = useState(false);
  const [editando, setEditando] = useState(false);
  const [nascimentoVisivel, setNascimentoVisivel] = useState(false);
  const [encerrarVisivel, setEncerrarVisivel] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  useEffect(() => {
    if (idPedido) setEscolhida(idPedido);
  }, [idPedido]);
  useEffect(() => setSemanaVista(null), [gestacao?.id]);

  // Veio da Saúde ("Acompanhar gestação" de alguém): abre o formulário.
  useEffect(() => {
    if (!novaPara || loading || carregandoMembros) return;
    navigation.setParams({ novaPara: undefined });
    const ja = daFamilia.find((g) => g.membroId === novaPara);
    if (ja) setEscolhida(ja.id);
    else abrirForm(false);
  }, [novaPara, loading, carregandoMembros]);

  const abrirForm = (editar) => {
    vibrarLeve();
    setEditando(editar);
    setFormVisivel(true);
  };
  const ir = (rota, params = {}) => {
    vibrarLeve();
    navigation.navigate(rota, { gestacaoId: gestacao.id, ...params });
  };

  const salvarForm = async (dados) => {
    setSalvando(true);
    setErro(null);
    try {
      if (editando && gestacao) {
        const { membroId, ...resto } = dados;
        await atualizarGestacao(gestacao.id, resto);
      } else {
        const id = await criarGestacao(novaGestacaoCompleta({ ...dados, inicio: hoje }));
        setEscolhida(id);
      }
      vibrarSucesso();
      setFormVisivel(false);
    } catch (e) {
      console.error('Erro ao salvar a gestação:', e);
      setFormVisivel(false);
      abrirDepoisDeFechar(() => setErro('Não foi possível salvar. Confira a internet e tente de novo.'));
    } finally {
      setSalvando(false);
    }
  };

  const registrarNascimento = async (form) => {
    setSalvando(true);
    setErro(null);
    try {
      const { membro, medicao, parto } = dadosDoNascimento(form);
      const bebeId = await adicionarMembro(membro.nome, membro);
      if (medicao) await salvarFicha(bebeId, { medicoes: [medicao] });
      await atualizarGestacao(gestacao.id, {
        ativa: false,
        encerradaEm: membro.dataNascimento,
        desfecho: 'nascimento',
        bebeMembroId: bebeId,
        parto,
      });
      vibrarSucesso();
      setNascimentoVisivel(false);
    } catch (e) {
      console.error('Erro ao registrar o nascimento:', e);
      setNascimentoVisivel(false);
      const msg = e?.message?.includes('Já existe') ? e.message : 'Não foi possível salvar. Confira a internet e tente de novo.';
      abrirDepoisDeFechar(() => setErro(msg));
    } finally {
      setSalvando(false);
    }
  };

  const encerrar = async () => {
    setEncerrarVisivel(false);
    try {
      await atualizarGestacao(gestacao.id, { ativa: false, encerradaEm: hoje, desfecho: 'encerrada' });
    } catch (e) {
      console.error('Erro ao encerrar a gestação:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    }
  };

  // ---------- Sem autorização de dados de saúde ----------
  if (!carregandoMembros && !consentiu) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <View style={globalStyles.emptyContainer}>
          <MaterialCommunityIcons name="shield-lock-outline" size={48} color={colors.primary} />
          <Text style={globalStyles.noDataText}>Vamos configurar a Saúde primeiro</Text>
          <Text style={[globalStyles.emptySubtext, { marginBottom: 20 }]}>
            A gestação guarda dados de saúde. Antes, precisamos da sua autorização (LGPD). Leva um minutinho.
          </Text>
          <TouchableOpacity
            style={[globalStyles.botaoPrimarioLargo, { alignSelf: 'stretch' }]}
            onPress={() => navigation.navigate('ConfigurarSaude', { vindoDaGestacao: true })}
          >
            <Text style={globalStyles.saveButtonText}>Começar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (loading || carregandoMembros) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  const modais = (
    <>
      <GestacaoModal
        visivel={formVisivel}
        gestacao={editando ? gestacao : null}
        candidatas={candidatas}
        foraDaLista={foraDaLista}
        aoCorrigir={(m) => {
          vibrarLeve();
          setCorrigindoId(m.id);
          setCorrigirVisivel(true);
        }}
        membroInicial={route.params?.membroInicial || null}
        hoje={hoje}
        ocupado={salvando}
        aoSalvar={salvarForm}
        aoFechar={() => setFormVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      >
        <EditarMembroModal
          visivel={corrigirVisivel}
          onFechar={() => setCorrigirVisivel(false)}
          membro={corrigindo}
          seedPadraoAvatar={corrigindo?.id}
          {...acoesDoMembro(corrigindo, apiMembros, atualizarPerfil)}
        />
      </GestacaoModal>
      <NascimentoModal
        visivel={nascimentoVisivel}
        hoje={hoje}
        ocupado={salvando}
        aoSalvar={registrarNascimento}
        aoFechar={() => setNascimentoVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />
      <AlertaModal
        visible={encerrarVisivel}
        onClose={() => setEncerrarVisivel(false)}
        titulo="Encerrar o acompanhamento?"
        mensagem="A gestação sai da tela principal e vai para o histórico. Consultas, exames e vacinas continuam guardados na Saúde."
        icone="heart-outline"
        corIcone={colors.primary}
        botoes={[
          { texto: 'Cancelar', onPress: () => setEncerrarVisivel(false) },
          { texto: 'Encerrar', onPress: encerrar },
        ]}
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
    </>
  );

  // ---------- Sem gestação ativa: convite ----------
  if (!gestacao) {
    const anteriores = gestacoes.filter((g) => !g.ativa && membros.some((m) => m.id === g.membroId));
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <View style={[globalStyles.card, { alignItems: 'center' }]}>
            <MaterialCommunityIcons name="human-pregnant" size={48} color={colors.primary} />
            <Text style={[globalStyles.noDataText, { marginTop: 8 }]}>Acompanhe a gestação</Text>
            <Text style={[globalStyles.emptySubtext, { marginTop: 6 }]}>
              Semana a semana, o tamanho do bebê, consultas e exames do pré-natal, peso e pressão, contador de contrações
              e dúvidas e dicas.
            </Text>
            <TouchableOpacity style={[globalStyles.botaoPrimarioLargo, { alignSelf: 'stretch' }]} onPress={() => abrirForm(false)}>
              <Text style={globalStyles.saveButtonText}>Começar a acompanhar</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 14 }]} onPress={() => navigation.navigate('GestacaoGuia')}>
            <MaterialCommunityIcons name="help-circle-outline" size={24} color={colors.primary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.mercadoOpcaoTitulo}>Dúvidas e dicas</Text>
              <Text style={globalStyles.listItemSubtitle}>Direitos, alimentação, sinais de alerta e mais</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
          {anteriores.length > 0 && (
            <>
              <Text style={[globalStyles.inicioSecaoTitulo, { marginTop: 20 }]}>Histórico</Text>
              {anteriores.map((g) => (
                <Text key={g.id} style={[globalStyles.listItemSubtitle, { marginBottom: 6 }]}>
                  {membros.find((m) => m.id === g.membroId)?.nome} ·{' '}
                  {g.desfecho === 'nascimento'
                    ? `nasceu ${membros.find((m) => m.id === g.bebeMembroId)?.nome || 'o bebê'} em ${dataBR(g.encerradaEm)}`
                    : `encerrada em ${dataBR(g.encerradaEm || g.dpp)}`}
                </Text>
              ))}
            </>
          )}
        </ScrollView>
        {modais}
      </SafeAreaView>
    );
  }

  // ---------- Com gestação ----------
  const resumo = resumoDaGestacao(gestacao, hoje);
  const numeroVisto = semanaVista ?? resumo.semana.semana;
  const vista = semanaDaTabela(numeroVisto);
  const ehHoje = semanaVista === null || semanaVista === resumo.semana.semana;
  const tamanhoBola = Math.round(18 + ((vista.semana - SEMANA_MINIMA) / (SEMANA_MAXIMA - SEMANA_MINIMA)) * 92);
  const medidas = [vista.comprimento, vista.peso].filter(Boolean).join(' e ');

  const preNatal = itensDoPreNatal(itens, gestacao);
  const proximaConsulta = preNatal
    .filter((i) => i.tipo === 'consulta' && !i.aAgendar && i.data >= hoje)
    .sort((a, b) => a.data.localeCompare(b.data) || (a.hora || '').localeCompare(b.hora || ''))[0];
  const faltam = examesQueFaltam(examesDoTrimestre(itens, gestacao, resumo.trimestre, hoje, fichaDe(gestacao.membroId)?.tipoSanguineo));
  const vacinasAgora = gestante
    ? vacinasDoMembro({ nascimento: gestante.dataNascimento, hoje, registro: registroDe(gestante.id), gestacao }).filter(
        (v) => v.tipo === 'gestacao' && v.estado === 'agora'
      )
    : [];

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {daFamilia.length > 1 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {daFamilia.map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[globalStyles.mercadoChip, g.id === gestacao.id && globalStyles.mercadoChipAtivo, { paddingHorizontal: 14, paddingVertical: 8 }]}
                onPress={() => setEscolhida(g.id)}
              >
                <Text style={g.id === gestacao.id ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>
                  {membros.find((m) => m.id === g.membroId)?.nome}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Semana e dias */}
        <View style={globalStyles.card}>
          {daFamilia.length === 1 && gestante && <Text style={globalStyles.fichaRotulo}>{gestante.nome}</Text>}
          <Text style={globalStyles.gestacaoSemanaTitulo}>{resumo.texto}</Text>
          <Text style={globalStyles.listItemSubtitle}>{resumo.trimestre}º trimestre</Text>
          <View style={[globalStyles.gestacaoBarraFundo, { marginTop: 10 }]}>
            <View style={[globalStyles.gestacaoBarraCheia, { width: `${Math.round(resumo.progresso * 100)}%` }]} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={globalStyles.listItemSubtitle}>
              {resumo.faltam > 1 ? `Faltam ${resumo.faltam} dias` : resumo.faltam === 1 ? 'Falta 1 dia' : resumo.faltam === 0 ? 'É hoje a data prevista!' : 'Passou da data prevista'}
            </Text>
            <Text style={globalStyles.listItemSubtitle}>Parto previsto: {dataBR(gestacao.dpp)}</Text>
          </View>
        </View>

        {/* Tamanho do bebê */}
        <View style={[globalStyles.card, { alignItems: 'center' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' }}>
            <TouchableOpacity
              style={globalStyles.gestacaoBotaoRedondo}
              onPress={() => setSemanaVista(Math.max(SEMANA_MINIMA, numeroVisto - 1))}
              accessibilityLabel="Semana anterior"
            >
              <MaterialCommunityIcons name="chevron-left" size={24} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={{ flex: 1, alignItems: 'center' }} onPress={() => setSemanaVista(null)} disabled={ehHoje}>
              <Text style={globalStyles.listItemSubtitle}>Semana {vista.semana}</Text>
              {!ehHoje && <Text style={globalStyles.gestacaoLink}>Voltar para hoje</Text>}
            </TouchableOpacity>
            <TouchableOpacity
              style={globalStyles.gestacaoBotaoRedondo}
              onPress={() => setSemanaVista(Math.min(SEMANA_MAXIMA, numeroVisto + 1))}
              accessibilityLabel="Próxima semana"
            >
              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
            <View style={[globalStyles.gestacaoFrutaBola, { width: tamanhoBola, height: tamanhoBola }]} />
          </View>
          <Text style={globalStyles.listItemSubtitle}>Do tamanho de</Text>
          <Text style={globalStyles.gestacaoFruta}>{vista.comparacao}</Text>
          {!!medidas && <Text style={globalStyles.listItemSubtitle}>cerca de {medidas}</Text>}
        </View>

        {/* Esta semana */}
        <View style={globalStyles.card}>
          <Text style={[globalStyles.inicioSecaoTitulo, { marginTop: 0 }]}>{ehHoje ? 'Esta semana' : `Semana ${vista.semana}`}</Text>
          <Text style={globalStyles.gestacaoBlocoTitulo}>O bebê</Text>
          <Text style={globalStyles.gestacaoTexto}>{vista.bebe}</Text>
          <Text style={[globalStyles.gestacaoBlocoTitulo, { marginTop: 12 }]}>O seu corpo</Text>
          <Text style={globalStyles.gestacaoTexto}>{vista.corpo}</Text>
          <Text style={[globalStyles.gestacaoBlocoTitulo, { marginTop: 12 }]}>Dica</Text>
          <Text style={globalStyles.gestacaoTexto}>{vista.dica}</Text>
          {vista.tema && (
            <TouchableOpacity onPress={() => navigation.navigate('GestacaoGuia', { tema: vista.tema })} style={{ paddingVertical: 8 }}>
              <Text style={globalStyles.gestacaoLink}>Saiba mais em Dúvidas e dicas</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Próximos */}
        <View style={globalStyles.card}>
          <Text style={[globalStyles.inicioSecaoTitulo, { marginTop: 0 }]}>Próximos</Text>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }} onPress={() => ir('GestacaoPreNatal')}>
            <MaterialCommunityIcons name="calendar-month-outline" size={22} color={colors.primary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.listItemTitle}>{proximaConsulta ? proximaConsulta.titulo : 'Consulta de pré-natal'}</Text>
              <Text style={globalStyles.listItemSubtitle}>
                {proximaConsulta
                  ? `${dataBR(proximaConsulta.data)}${proximaConsulta.hora ? ` às ${proximaConsulta.hora}` : ''}`
                  : 'Nenhuma marcada. Toque para agendar.'}
              </Text>
            </View>
          </TouchableOpacity>
          {faltam.length > 0 && (
            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }} onPress={() => ir('GestacaoPreNatal')}>
              <MaterialCommunityIcons name="test-tube" size={22} color={colors.pending} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={globalStyles.listItemTitle}>
                  {faltam.length === 1 ? '1 exame do trimestre falta' : `${faltam.length} exames do trimestre faltam`}
                </Text>
                <Text style={globalStyles.listItemSubtitle} numberOfLines={1}>
                  {faltam.map((e) => e.nome).join(', ')}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          {vacinasAgora.map((v) => (
            <TouchableOpacity
              key={v.chave}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}
              onPress={() => navigation.navigate('MembroSaude', { membroId: gestacao.membroId, aba: 'vacinas' })}
            >
              <MaterialCommunityIcons name="needle" size={22} color={colors.success} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={globalStyles.listItemTitle}>Vacina {v.vacina?.nome}</Text>
                <Text style={globalStyles.listItemSubtitle}>Já pode tomar · {v.quando}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Atalhos */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {ATALHOS.map((a) => (
            <TouchableOpacity key={a.rotulo} style={[globalStyles.gestacaoAtalho, { width: '31%', paddingVertical: 12, paddingHorizontal: 4 }]} onPress={() => ir(a.rota, a.params)}>
              <MaterialCommunityIcons name={a.icone} size={24} color={a.cor || colors.primary} />
              <Text style={[globalStyles.gestacaoAtalhoTexto, { marginTop: 6 }]}>{a.rotulo}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 14, marginTop: 12 }]}
          onPress={() => navigation.navigate('GestacaoGuia')}
        >
          <MaterialCommunityIcons name="help-circle-outline" size={24} color={colors.primary} style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.mercadoOpcaoTitulo}>Dúvidas e dicas</Text>
            <Text style={globalStyles.listItemSubtitle}>Direitos, alimentação, sinais de alerta e mais</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Gestação */}
        <View style={{ marginTop: 24, gap: 10 }}>
          <TouchableOpacity style={[globalStyles.botaoContorno, { paddingVertical: 12 }]} onPress={() => abrirForm(true)}>
            <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={globalStyles.botaoContornoTexto}>Dados da gestação</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[globalStyles.botaoPrimarioLargo, { marginTop: 0 }]} onPress={() => setNascimentoVisivel(true)}>
            <MaterialCommunityIcons name="baby-carriage" size={18} color={colors.textOnColor} style={{ marginRight: 8 }} />
            <Text style={globalStyles.saveButtonText}>O bebê nasceu!</Text>
          </TouchableOpacity>
          {candidatas.length > 0 && (
            <TouchableOpacity onPress={() => abrirForm(false)} style={{ paddingVertical: 8, alignItems: 'center' }}>
              <Text style={globalStyles.gestacaoLink}>Acompanhar outra gestação da família</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => setEncerrarVisivel(true)} style={{ paddingVertical: 8, alignItems: 'center' }}>
            <Text style={globalStyles.listItemSubtitle}>Encerrar o acompanhamento</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      {modais}
    </SafeAreaView>
  );
}
