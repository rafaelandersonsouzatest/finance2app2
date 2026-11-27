import { useState, useMemo, useLayoutEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO } from '../utils/formatarData';
import { separarProximosEHistorico, atendimentoInicial } from '../utils/saude';
import {
  resumoDaGestacao,
  itensDoPreNatal,
  consultasFeitas,
  examesDoTrimestre,
  examesQueFaltam,
  itensParaAgendar,
} from '../utils/gestacao';
import { CONSULTAS_RECOMENDADAS } from '../data/gestacaoReferencias';
import { useGestacoes } from '../hooks/useGestacoes';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useFichasSaude } from '../hooks/useFichasSaude';
import LinhaConsultaExame from '../components/saude/LinhaConsultaExame';
import AlertaModal from '../components/AlertaModal';

// Pré-natal da gestação (1.20.0): consultas feitas × recomendadas (7, MS),
// exames de cada trimestre (rotina do Ministério da Saúde × "seu médico pode
// pedir", que nunca vira pendência) e a lista das consultas e exames
// marcados "pré-natal". Os itens são os da Saúde (consultasExames): tocar
// abre a tela do membro na Saúde, que é a dona do formulário, do "Como foi"
// e do gasto (nada duplicado aqui). 📅 = calendário da saúde só da gestação.
const ESTADO = {
  feito: { icone: 'checkbox-marked', cor: colors.success, texto: 'Feito', estilo: globalStyles.gestacaoEstadoFeito },
  agendado: { icone: 'calendar-check', cor: colors.primary, texto: 'Agendado', estilo: globalStyles.gestacaoEstadoAgendado },
  aAgendar: { icone: 'calendar-alert', cor: colors.pending, texto: 'A agendar', estilo: globalStyles.gestacaoEstadoAAgendar },
  falta: { icone: 'checkbox-blank-outline', cor: colors.textSecondary, texto: 'Falta', estilo: globalStyles.listItemSubtitle },
};

export default function GestacaoPreNatalScreen({ navigation, route }) {
  const { gestacoes, ativas, loading } = useGestacoes();
  const gestacao = gestacoes.find((g) => g.id === route.params?.gestacaoId) || ativas[0] || null;
  const { itens, loading: carregandoItens, criarItem } = useConsultasExames();
  const { fichaDe } = useFichasSaude();
  const hoje = normalizarParaISO(new Date());
  const resumo = gestacao ? resumoDaGestacao(gestacao, hoje) : null;
  const [trimestre, setTrimestre] = useState(null);
  const [agendando, setAgendando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const numero = trimestre || resumo?.trimestre || 1;

  useLayoutEffect(() => {
    if (!gestacao) return;
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => {
            vibrarLeve();
            navigation.navigate('AgendaSaude', { gestacaoId: gestacao.id, membroId: gestacao.membroId });
          }}
          style={globalStyles.cabecalhoBotao}
          accessibilityLabel="Calendário do pré-natal"
        >
          <MaterialCommunityIcons name="calendar-month-outline" size={16} color={colors.textPrimary} />
        </TouchableOpacity>
      ),
    });
  }, [gestacao?.id]);

  const ficha = gestacao ? fichaDe(gestacao.membroId) : null;
  const exames = useMemo(
    () => (gestacao ? examesDoTrimestre(itens, gestacao, numero, hoje, ficha?.tipoSanguineo) : []),
    [itens, gestacao, numero, hoje, ficha?.tipoSanguineo]
  );
  const itensDaGestacao = useMemo(() => (gestacao ? itensDoPreNatal(itens, gestacao) : []), [itens, gestacao]);
  const { proximos, historico } = useMemo(() => separarProximosEHistorico(itensDaGestacao, hoje), [itensDaGestacao, hoje]);

  if (loading || carregandoItens) {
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

  const feitas = consultasFeitas(itens, gestacao, hoje);
  const faltam = examesQueFaltam(exames);
  const abrirItem = (item) => {
    vibrarLeve();
    navigation.navigate('MembroSaude', { membroId: gestacao.membroId, abrirItemId: item.id });
  };
  const novaConsulta = () => {
    vibrarLeve();
    navigation.navigate('MembroSaude', { membroId: gestacao.membroId, novaData: hoje, novoPreNatal: gestacao.id });
  };
  const agendarQueFaltam = async () => {
    if (!faltam.length || agendando) return;
    setAgendando(true);
    try {
      const atendimento = atendimentoInicial(null, ficha);
      for (const dados of itensParaAgendar(gestacao, faltam.map((e) => ({ exame: e.exame, nome: e.nome })), atendimento)) {
        await criarItem(dados);
      }
      vibrarSucesso();
      setAviso(
        faltam.length === 1
          ? 'O exame entrou na lista como "a agendar". Toque nele para marcar o dia.'
          : 'Os exames entraram na lista como "a agendar" (os de laboratório juntos, numa coleta só). Toque em cada um para marcar o dia.'
      );
    } catch (e) {
      console.error('Erro ao agendar os exames:', e);
      setAviso('Não foi possível salvar. Confira a internet e tente de novo.');
    } finally {
      setAgendando(false);
    }
  };

  const linhaExame = (e) => {
    const est = ESTADO[e.estado];
    return (
      <TouchableOpacity
        key={`${e.grupo}-${e.exame}`}
        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7 }}
        disabled={!e.item}
        onPress={() => e.item && abrirItem(e.item)}
      >
        <MaterialCommunityIcons name={est.icone} size={22} color={est.cor} style={{ marginRight: 10 }} />
        <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{e.nome}</Text>
        <Text style={est.estilo}>
          {e.grupo === 'podePedir' && e.estado === 'falta' ? 'Se pedir' : est.texto}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={globalStyles.card}>
          <Text style={globalStyles.mercadoOpcaoTitulo}>
            Consultas feitas: {feitas} de {CONSULTAS_RECOMENDADAS} recomendadas
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
            {Array.from({ length: CONSULTAS_RECOMENDADAS }, (_, i) => (
              <View key={i} style={[globalStyles.gestacaoBarraFundo, { flex: 1 }, i < feitas && globalStyles.gestacaoBarraFeita]} />
            ))}
          </View>
          <Text style={[globalStyles.listItemSubtitle, { marginTop: 8 }]}>
            O Ministério da Saúde recomenda começar até 12 semanas e fazer no mínimo 7 consultas: uma por mês até 28
            semanas, a cada 15 dias até 36 e toda semana depois.
          </Text>
          <TouchableOpacity style={[globalStyles.botaoPrimarioLargo, { marginTop: 12 }]} onPress={novaConsulta}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.textOnColor} style={{ marginRight: 6 }} />
            <Text style={globalStyles.saveButtonText}>Nova consulta ou exame</Text>
          </TouchableOpacity>
        </View>

        <View style={globalStyles.card}>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            {[1, 2, 3].map((n) => (
              <TouchableOpacity
                key={n}
                style={[globalStyles.mercadoChip, numero === n && globalStyles.mercadoChipAtivo, { paddingHorizontal: 14, paddingVertical: 8 }]}
                onPress={() => setTrimestre(n)}
              >
                <Text style={numero === n ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{n}º trimestre</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[globalStyles.fichaRotulo, { marginTop: 6 }]}>ROTINA DO MINISTÉRIO DA SAÚDE</Text>
          {exames.filter((e) => e.grupo === 'rotina').map(linhaExame)}
          <Text style={[globalStyles.fichaRotulo, { marginTop: 14 }]}>SEU MÉDICO PODE PEDIR TAMBÉM</Text>
          {exames.filter((e) => e.grupo === 'podePedir').map(linhaExame)}
          {faltam.length > 0 && (
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { paddingVertical: 12, marginTop: 12 }, agendando && globalStyles.botaoDesabilitado]}
              onPress={agendarQueFaltam}
              disabled={agendando}
            >
              <Text style={globalStyles.botaoContornoTexto}>
                {faltam.length === 1 ? 'Pôr o que falta na lista' : `Pôr os ${faltam.length} que faltam na lista`}
              </Text>
            </TouchableOpacity>
          )}
          <Text style={[globalStyles.listItemSubtitle, { marginTop: 8 }]}>
            Conta qualquer exame da Saúde feito no período do trimestre. O Coombs aparece para quem tem sangue Rh
            negativo ou ainda não informou o tipo na Ficha.
          </Text>
        </View>

        <Text style={globalStyles.inicioSecaoTitulo}>Próximos</Text>
        {proximos.length === 0 ? (
          <Text style={[globalStyles.emptySubtext, { marginBottom: 12 }]}>Nada marcado.</Text>
        ) : (
          proximos.map((item) => <LinhaConsultaExame key={item.id} item={item} hoje={hoje} aoTocar={() => abrirItem(item)} />)
        )}
        {historico.length > 0 && (
          <>
            <Text style={globalStyles.inicioSecaoTitulo}>Já aconteceram</Text>
            {historico.map((item) => (
              <LinhaConsultaExame key={item.id} item={item} hoje={hoje} aoTocar={() => abrirItem(item)} />
            ))}
          </>
        )}
      </ScrollView>
      <AlertaModal
        visible={!!aviso}
        onClose={() => setAviso(null)}
        titulo="Pronto"
        mensagem={aviso || ''}
        icone="calendar-check"
        corIcone={colors.primary}
        botoes={[{ texto: 'OK', onPress: () => setAviso(null) }]}
      />
    </SafeAreaView>
  );
}
