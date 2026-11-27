import { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import {
  textoIdade,
  percentilDoPeso,
  pesoNoPercentil,
  fraseDoPercentil,
  avisoPesoUltrassom,
  sugestaoDoUltrassom,
  dumDaDpp,
} from '../utils/gestacao';
import { CURVAS_PFE } from '../data/gestacaoReferencias';
import { useGestacoes } from '../hooks/useGestacoes';
import { useMembros } from '../hooks/useMembros';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import GraficoMedidas from '../components/saude/GraficoMedidas';
import UltrassomModal from '../components/gestacao/UltrassomModal';
import AlertaModal from '../components/AlertaModal';

// Ultrassons da gestação (1.20.0): o peso estimado do bebê sobre a curva de
// Hadlock (percentis 10, 50 e 90), com o percentil e uma frase neutra; os
// pontos da gestação anterior da mesma pessoa aparecem em outra cor para
// comparar. Ao salvar, se a idade do laudo indicar outra data provável além
// do limite da fase, o app sugere trocar (a pessoa decide).
// Curva: Hadlock (padrão, a mais usada nos laudos brasileiros) ou OMS 2017
// (tabela em data/gestacaoReferencias.js) — escolha guardada na gestação.
const dataBR = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');
const semanasDaCurva = (c) => Array.from({ length: Math.min(42, c.semanaMax) - 14 + 1 }, (_, i) => i + 14);
const pesoTexto = (g) => (g >= 1000 ? `${String(Math.round(g / 10) / 100).replace('.', ',')} kg` : `${Math.round(g)} g`);

export default function GestacaoUltrassonsScreen({ route }) {
  const { gestacoes, ativas, loading, atualizarGestacao } = useGestacoes();
  const { membros } = useMembros();
  const gestacao = gestacoes.find((g) => g.id === route.params?.gestacaoId) || ativas[0] || null;
  const hoje = normalizarParaISO(new Date());
  const [modalVisivel, setModalVisivel] = useState(false);
  const [editando, setEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [sugestao, setSugestao] = useState(null);
  const [erro, setErro] = useState(null);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  const ultrassons = useMemo(
    () => [...(gestacao?.ultrassons || [])].sort((a, b) => b.data.localeCompare(a.data)),
    [gestacao?.ultrassons]
  );
  // Gestação anterior da mesma pessoa (a mais recente encerrada), para comparar.
  const anterior = useMemo(() => {
    if (!gestacao) return null;
    return (
      gestacoes
        .filter((g) => g.membroId === gestacao.membroId && g.id !== gestacao.id && !g.ativa && (g.ultrassons || []).some((u) => u.peso))
        .sort((a, b) => (b.encerradaEm || b.dpp).localeCompare(a.encerradaEm || a.dpp))[0] || null
    );
  }, [gestacoes, gestacao?.id]);

  if (loading) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }
  if (!gestacao) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <Text style={[globalStyles.emptySubtext, { margin: 24 }]}>Nenhuma gestação sendo acompanhada.</Text>
      </SafeAreaView>
    );
  }

  const curva = CURVAS_PFE[gestacao.curva] ? gestacao.curva : 'hadlock';
  const SEMANAS_CURVA = semanasDaCurva(CURVAS_PFE[curva]);
  const mudarCurva = (id) => {
    vibrarLeve();
    atualizarGestacao(gestacao.id, { curva: id }).catch((e) => {
      console.error('Erro ao trocar a curva:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    });
  };
  const comPeso = ultrassons.filter((u) => u.peso > 0).sort((a, b) => a.igDias - b.igDias);
  const ultimo = [...comPeso].sort((a, b) => b.data.localeCompare(a.data))[0] || null;
  const percentilUltimo = ultimo ? percentilDoPeso(ultimo.peso, ultimo.igDias, curva) : null;
  const pontosAnterior = (anterior?.ultrassons || []).filter((u) => u.peso > 0).sort((a, b) => a.igDias - b.igDias);
  const nomeBebeAnterior = anterior?.bebeMembroId ? membros.find((m) => m.id === anterior.bebeMembroId)?.nome : null;
  const textoPonto = (u) =>
    `${pesoTexto(u.peso)} · ${textoIdade({ semanas: Math.floor(u.igDias / 7), dias: u.igDias % 7 })}\n${dataBR(u.data)} · percentil ${percentilDoPeso(u.peso, u.igDias, curva) ?? '—'}`;
  const xMin = Math.max(14, Math.floor(Math.min(...[...comPeso, ...pontosAnterior].map((u) => u.igDias / 7), 20)) - 1);

  const abrir = (u) => {
    vibrarLeve();
    setEditando(u);
    setModalVisivel(true);
  };
  const gravar = async (lista) => atualizarGestacao(gestacao.id, { ultrassons: lista });

  const salvar = async (u) => {
    setSalvando(true);
    try {
      const id = u.id || Date.now().toString(36);
      const registro = { ...u, id };
      await gravar([...(gestacao.ultrassons || []).filter((x) => x.id !== id), registro]);
      vibrarSucesso();
      setModalVisivel(false);
      const s = sugestaoDoUltrassom(gestacao.dpp, u.data, u.igDias);
      if (s && gestacao.dppPor !== 'ultrassom') abrirDepoisDeFechar(() => setSugestao(s));
    } catch (e) {
      console.error('Erro ao salvar o ultrassom:', e);
      setModalVisivel(false);
      abrirDepoisDeFechar(() => setErro('Não foi possível salvar. Confira a internet e tente de novo.'));
    } finally {
      setSalvando(false);
    }
  };
  const excluir = async (id) => {
    setModalVisivel(false);
    try {
      await gravar((gestacao.ultrassons || []).filter((x) => x.id !== id));
    } catch (e) {
      console.error('Erro ao excluir o ultrassom:', e);
      abrirDepoisDeFechar(() => setErro('Não foi possível excluir. Confira a internet e tente de novo.'));
    }
  };
  const usarDataDoUltrassom = async () => {
    const s = sugestao;
    setSugestao(null);
    try {
      await atualizarGestacao(gestacao.id, { dpp: s.dpp, dum: dumDaDpp(s.dpp), dppPor: 'ultrassom' });
    } catch (e) {
      console.error('Erro ao trocar a data:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    }
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={globalStyles.card}>
          <Text style={globalStyles.mercadoOpcaoTitulo}>Peso estimado do bebê</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 4 }}>
            {Object.values(CURVAS_PFE).map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[globalStyles.mercadoChip, curva === c.id && globalStyles.mercadoChipAtivo, { paddingHorizontal: 14, paddingVertical: 7 }]}
                onPress={() => mudarCurva(c.id)}
              >
                <Text style={curva === c.id ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>Curva {c.rotulo}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[globalStyles.listItemSubtitle, { marginBottom: 8 }]}>
            {curva === 'oms' ? 'OMS 2017 (14 a 40 semanas)' : 'Hadlock 1991, a mais usada nos laudos'} · semanas de gestação
          </Text>
          {comPeso.length === 0 && pontosAnterior.length === 0 ? (
            <Text style={globalStyles.emptySubtext}>Registre um ultrassom com o peso estimado para ver o gráfico.</Text>
          ) : (
            <>
              <GraficoMedidas
                xMin={xMin}
                xMax={42}
                ticksX={[16, 20, 24, 28, 32, 36, 40].filter((x) => x >= xMin).map((x) => ({ x, rotulo: String(x) }))}
                linhas={[
                  { pontos: SEMANAS_CURVA.map((s) => [s, pesoNoPercentil(s, 50, curva)]), cor: colors.chartMedian, rotulo: '50' },
                  { pontos: SEMANAS_CURVA.map((s) => [s, pesoNoPercentil(s, 10, curva)]), cor: colors.chartLimit, rotulo: '10' },
                  { pontos: SEMANAS_CURVA.map((s) => [s, pesoNoPercentil(s, 90, curva)]), cor: colors.chartLimit, rotulo: '90' },
                ]}
                faixa={{
                  baixo: SEMANAS_CURVA.map((s) => [s, pesoNoPercentil(s, 10, curva)]),
                  alto: SEMANAS_CURVA.map((s) => [s, pesoNoPercentil(s, 90, curva)]),
                }}
                series={[
                  ...(pontosAnterior.length
                    ? [{ pontos: pontosAnterior.map((u) => [u.igDias / 7, u.peso]), cor: colors.chartSecondSeries, rotulos: pontosAnterior.map(textoPonto) }]
                    : []),
                  { pontos: comPeso.map((u) => [u.igDias / 7, u.peso]), cor: colors.chartPoint, rotulos: comPeso.map(textoPonto) },
                ]}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={[globalStyles.gestacaoPonto, globalStyles.gestacaoPontoAtual, { marginRight: 6 }]} />
                  <Text style={globalStyles.listItemSubtitle}>Esta gestação</Text>
                </View>
                {pontosAnterior.length > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={[globalStyles.gestacaoPonto, globalStyles.gestacaoPontoAnterior, { marginRight: 6 }]} />
                    <Text style={globalStyles.listItemSubtitle}>Gestação anterior{nomeBebeAnterior ? ` (${nomeBebeAnterior})` : ''}</Text>
                  </View>
                )}
              </View>
              <Text style={[globalStyles.listItemSubtitle, { marginTop: 4 }]}>
                Linha verde: média. Laranja: percentis 10 e 90. Toque num ponto para ver o valor.
              </Text>
            </>
          )}
          {ultimo && (
            <View style={[globalStyles.mercadoOpcao, { padding: 12, marginTop: 12 }]}>
              <Text style={globalStyles.gestacaoTexto}>
                {textoIdade({ semanas: Math.floor(ultimo.igDias / 7), dias: ultimo.igDias % 7 })} · {pesoTexto(ultimo.peso)} · percentil{' '}
                {percentilUltimo ?? '—'}. {fraseDoPercentil(percentilUltimo) || 'Fora das semanas desta curva.'}
              </Text>
              <Text style={[globalStyles.listItemSubtitle, { marginTop: 6 }]}>{avisoPesoUltrassom(curva)}</Text>
            </View>
          )}
        </View>

        <View style={globalStyles.card}>
          <Text style={globalStyles.mercadoOpcaoTitulo}>Ultrassons registrados</Text>
          {ultrassons.length === 0 && <Text style={[globalStyles.emptySubtext, { marginTop: 8 }]}>Nenhum ainda.</Text>}
          {ultrassons.map((u) => (
            <TouchableOpacity key={u.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }} onPress={() => abrir(u)}>
              <View style={{ flex: 1 }}>
                <Text style={globalStyles.listItemTitle}>
                  {u.tipo} · {textoIdade({ semanas: Math.floor(u.igDias / 7), dias: u.igDias % 7 })}
                </Text>
                <Text style={globalStyles.listItemSubtitle}>
                  {[dataBR(u.data), u.peso ? pesoTexto(u.peso) : null, u.bcf ? `batimentos ${u.bcf}` : null].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={() => abrir(null)}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.textOnColor} style={{ marginRight: 6 }} />
            <Text style={globalStyles.saveButtonText}>Registrar ultrassom</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <UltrassomModal
        visivel={modalVisivel}
        ultrassom={editando}
        dpp={gestacao.dpp}
        hoje={hoje}
        ocupado={salvando}
        aoSalvar={salvar}
        aoExcluir={excluir}
        aoFechar={() => setModalVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />
      <AlertaModal
        visible={!!sugestao}
        onClose={() => setSugestao(null)}
        titulo="Usar a data do ultrassom?"
        mensagem={
          sugestao
            ? `Pelo ultrassom, a data provável do parto fica em ${dataBR(sugestao.dpp)} (${sugestao.diferenca} dias de diferença da atual, ${dataBR(gestacao.dpp)}). Quando a diferença é grande assim, o médico costuma usar a do ultrassom. Confirme com quem acompanha seu pré-natal.`
            : ''
        }
        icone="calendar-sync"
        corIcone={colors.primary}
        botoes={[
          { texto: 'Manter a atual', onPress: () => setSugestao(null) },
          { texto: 'Usar a do ultrassom', onPress: usarDataDoUltrassom },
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
    </SafeAreaView>
  );
}
