import { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import { idade } from '../utils/saude';
import { registrosDoMembro, comMedicao } from '../utils/crescimento';
import { idadeEmMeses } from '../utils/vacinas';
import {
  imcDe,
  categoriaDoImc,
  faixaDeGanho,
  temFaixaDeGanho,
  situacaoDoGanho,
  FRASE_GANHO,
  pontosDeGanho,
  situacaoDaPressaoNaGestacao,
  FRASE_PRESSAO_GESTACAO,
  dumDaDpp,
  diasEntre,
} from '../utils/gestacao';
import { useGestacoes } from '../hooks/useGestacoes';
import { useMembros } from '../hooks/useMembros';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import GraficoMedidas from '../components/saude/GraficoMedidas';
import AdicionarMedidaModal from '../components/saude/AdicionarMedidaModal';
import GestacaoModal from '../components/saude/GestacaoModal';
import AlertaModal from '../components/AlertaModal';

// A gestante (1.20.0): ganho de peso com a faixa recomendada pelo IMC de antes
// da gravidez (Caderneta 2026 — faixa APROXIMADA, avisada), pressão com a
// referência da gestação (14 por 9 avisa; 16 por 11 procura atendimento) e as
// outras medidas. As medidas são as mesmas da Saúde (consultas + ficha.medicoes):
// registrar aqui aparece em "Medidas e gráficos" da pessoa, e vice-versa.
const dataBR = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');
const kg = (n) => `${n > 0 ? '+' : ''}${String(n).replace('.', ',')} kg`;
const SEMANAS = Array.from({ length: 41 }, (_, i) => i);
const COR_PRESSAO = {
  normal: globalStyles.gestacaoEstadoFeito,
  alta: globalStyles.gestacaoEstadoAAgendar,
  urgente: globalStyles.gestacaoEstadoUrgente,
};

export default function GestacaoGestanteScreen({ navigation, route }) {
  const { gestacoes, ativas, loading, atualizarGestacao } = useGestacoes();
  const { membros } = useMembros();
  const { fichaDe, salvarFicha } = useFichasSaude();
  const { itens } = useConsultasExames();
  const gestacao = gestacoes.find((g) => g.id === route.params?.gestacaoId) || ativas[0] || null;
  const membro = gestacao ? membros.find((m) => m.id === gestacao.membroId) : null;
  const ficha = gestacao ? fichaDe(gestacao.membroId) : null;
  const hoje = normalizarParaISO(new Date());
  const [medidaVisivel, setMedidaVisivel] = useState(false);
  const [dadosVisivel, setDadosVisivel] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();

  const registros = useMemo(
    () => (gestacao ? registrosDoMembro(itens, ficha, gestacao.membroId) : []),
    [itens, ficha, gestacao?.membroId]
  );

  if (loading) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }
  if (!gestacao || !membro) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <Text style={[globalStyles.emptySubtext, { margin: 24 }]}>Nenhuma gestação sendo acompanhada.</Text>
      </SafeAreaView>
    );
  }

  const imc = imcDe(gestacao.pesoAntes, gestacao.altura);
  const categoria = categoriaDoImc(imc);
  const comFaixa = !!categoria && temFaixaDeGanho(idade(membro.dataNascimento, hoje));
  const pontos = pontosDeGanho(registros, gestacao, gestacao.pesoAntes);
  const ultimo = pontos[pontos.length - 1] || null;
  const situacao = comFaixa && ultimo ? situacaoDoGanho(categoria, ultimo.semana, ultimo.ganho) : null;
  const semanaHoje = diasEntre(dumDaDpp(gestacao.dpp), hoje) / 7;
  const desdeDum = (r) => r.data >= dumDaDpp(gestacao.dpp);
  const pressoes = registros.filter((r) => desdeDum(r) && (r.sinais?.pressaoSistolica || r.sinais?.pressaoDiastolica)).slice(0, 5);
  const ultimoCom = (campo) => registros.find((r) => desdeDum(r) && r.sinais?.[campo]);
  const glicemia = ultimoCom('glicemia');
  const alturaUterina = ultimoCom('alturaUterina');

  const salvarMedida = async (medicao) => {
    setSalvando(true);
    try {
      await salvarFicha(gestacao.membroId, { medicoes: comMedicao(ficha?.medicoes, medicao) });
      vibrarSucesso();
      setMedidaVisivel(false);
    } catch (e) {
      console.error('Erro ao salvar a medida:', e);
      setMedidaVisivel(false);
      abrirDepoisDeFechar(() => setErro('Não foi possível salvar. Confira a internet e tente de novo.'));
    } finally {
      setSalvando(false);
    }
  };
  const salvarDados = async ({ membroId, ...dados }) => {
    setSalvando(true);
    try {
      await atualizarGestacao(gestacao.id, dados);
      vibrarSucesso();
      setDadosVisivel(false);
    } catch (e) {
      console.error('Erro ao salvar a gestação:', e);
      setDadosVisivel(false);
      abrirDepoisDeFechar(() => setErro('Não foi possível salvar. Confira a internet e tente de novo.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={globalStyles.card}>
          <Text style={globalStyles.mercadoOpcaoTitulo}>Ganho de peso</Text>
          {imc ? (
            <Text style={globalStyles.listItemSubtitle}>
              Antes da gravidez: {String(gestacao.pesoAntes).replace('.', ',')} kg · {gestacao.altura} cm · IMC{' '}
              {String(imc).replace('.', ',')} ({categoria.rotulo})
            </Text>
          ) : (
            <TouchableOpacity onPress={() => setDadosVisivel(true)} style={{ paddingVertical: 6 }}>
              <Text style={globalStyles.gestacaoLink}>Informe o peso de antes da gravidez e a altura para ver a faixa recomendada</Text>
            </TouchableOpacity>
          )}
          {ultimo && (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 8 }}>
              <Text style={globalStyles.gestacaoSemanaTitulo}>{kg(ultimo.ganho)}</Text>
              <Text style={[globalStyles.listItemSubtitle, { marginLeft: 8 }]}>
                até {dataBR(ultimo.data)} ({String(ultimo.peso).replace('.', ',')} kg)
              </Text>
            </View>
          )}
          {pontos.length > 0 || comFaixa ? (
            <GraficoMedidas
              xMin={0}
              xMax={40}
              ticksX={[0, 10, 20, 30, 40].map((x) => ({ x, rotulo: String(x) }))}
              linhas={
                comFaixa
                  ? [
                      { pontos: SEMANAS.map((s) => [s, faixaDeGanho(categoria, s)[0]]), cor: colors.chartMedian, rotulo: 'mín' },
                      { pontos: SEMANAS.map((s) => [s, faixaDeGanho(categoria, s)[1]]), cor: colors.chartMedian, rotulo: 'máx' },
                    ]
                  : []
              }
              faixa={
                comFaixa
                  ? { baixo: SEMANAS.map((s) => [s, faixaDeGanho(categoria, s)[0]]), alto: SEMANAS.map((s) => [s, faixaDeGanho(categoria, s)[1]]) }
                  : null
              }
              series={[
                {
                  pontos: pontos.map((p) => [p.semana, p.ganho]),
                  cor: colors.chartPoint,
                  rotulos: pontos.map((p) => `${kg(p.ganho)} · ${String(p.peso).replace('.', ',')} kg\n${dataBR(p.data)} · ${Math.floor(p.semana)} semanas`),
                },
              ]}
            />
          ) : (
            <Text style={[globalStyles.emptySubtext, { marginTop: 8 }]}>Registre o peso para ver o gráfico.</Text>
          )}
          {situacao && (
            <View style={[globalStyles.mercadoOpcao, { padding: 12, marginTop: 8 }]}>
              <Text style={globalStyles.gestacaoTexto}>{FRASE_GANHO[situacao]}</Text>
              {categoria && semanaHoje < 40 && (
                <Text style={[globalStyles.listItemSubtitle, { marginTop: 4 }]}>
                  Até o fim da gestação, o esperado é ganhar de {String(categoria.faixas[40][0]).replace('.', ',')} a{' '}
                  {String(categoria.faixas[40][1]).replace('.', ',')} kg no total.
                </Text>
              )}
            </View>
          )}
          {comFaixa && (
            <Text style={[globalStyles.listItemSubtitle, { marginTop: 8 }]}>
              Faixa aproximada, feita a partir da Caderneta da Gestante (Ministério da Saúde, 2026). Toque num ponto para
              ver o valor.
            </Text>
          )}
          {categoria && !comFaixa && (
            <Text style={[globalStyles.listItemSubtitle, { marginTop: 8 }]}>
              Para gestantes com menos de 19 anos, a Caderneta não traz a faixa — o gráfico mostra só os seus pesos.
            </Text>
          )}
        </View>

        <View style={globalStyles.card}>
          <Text style={globalStyles.mercadoOpcaoTitulo}>Pressão</Text>
          {pressoes.length === 0 ? (
            <Text style={[globalStyles.emptySubtext, { marginTop: 8 }]}>Nenhuma medida na gestação ainda.</Text>
          ) : (
            pressoes.map((r) => {
              const s = situacaoDaPressaoNaGestacao(r.sinais.pressaoSistolica, r.sinais.pressaoDiastolica);
              return (
                <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
                  <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>
                    {r.sinais.pressaoSistolica || '?'} por {r.sinais.pressaoDiastolica || '?'}
                  </Text>
                  <Text style={COR_PRESSAO[s] || globalStyles.listItemSubtitle}>{dataBR(r.data)}</Text>
                </View>
              );
            })
          )}
          {pressoes[0] && (
            <Text style={[globalStyles.gestacaoTexto, { marginTop: 6 }]}>
              {FRASE_PRESSAO_GESTACAO[situacaoDaPressaoNaGestacao(pressoes[0].sinais.pressaoSistolica, pressoes[0].sinais.pressaoDiastolica)]}
            </Text>
          )}
          <Text style={[globalStyles.listItemSubtitle, { marginTop: 6 }]}>
            Na gestação: abaixo de 14 por 9 é o esperado; 14 por 9 ou mais, avise o médico; 16 por 11 ou mais, procure
            atendimento na hora.
          </Text>
        </View>

        <View style={globalStyles.card}>
          <Text style={globalStyles.mercadoOpcaoTitulo}>Outras medidas</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={globalStyles.listItemTitle}>Glicemia</Text>
            <Text style={globalStyles.listItemSubtitle}>{glicemia ? `${glicemia.sinais.glicemia} mg/dL · ${dataBR(glicemia.data)}` : '—'}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={globalStyles.listItemTitle}>Altura uterina</Text>
            <Text style={globalStyles.listItemSubtitle}>
              {alturaUterina ? `${alturaUterina.sinais.alturaUterina} cm · ${dataBR(alturaUterina.data)}` : '—'}
            </Text>
          </View>
          <Text style={[globalStyles.listItemSubtitle, { marginTop: 8 }]}>
            Tudo aparece também na Saúde, em Medidas e gráficos de {membro.nome}. A altura uterina vem do "Como foi" da
            consulta de pré-natal.
          </Text>
          <TouchableOpacity style={globalStyles.botaoPrimarioLargo} onPress={() => setMedidaVisivel(true)}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.textOnColor} style={{ marginRight: 6 }} />
            <Text style={globalStyles.saveButtonText}>Registrar peso ou pressão</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[globalStyles.botaoContorno, { paddingVertical: 12, marginTop: 10 }]}
            onPress={() => {
              vibrarLeve();
              navigation.navigate('MedidasSaude', { membroId: gestacao.membroId });
            }}
          >
            <Text style={globalStyles.botaoContornoTexto}>Todas as medidas</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <AdicionarMedidaModal
        visivel={medidaVisivel}
        medicao={null}
        grupoInicial="corpo"
        idadeMeses={idadeEmMeses(membro.dataNascimento, hoje)}
        historico={{ registros, sexo: membro.sexo || null, nascimento: membro.dataNascimento }}
        hoje={hoje}
        ocupado={salvando}
        aoSalvar={salvarMedida}
        aoFechar={() => setMedidaVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />
      <GestacaoModal
        visivel={dadosVisivel}
        gestacao={gestacao}
        hoje={hoje}
        ocupado={salvando}
        aoSalvar={salvarDados}
        aoFechar={() => setDadosVisivel(false)}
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
