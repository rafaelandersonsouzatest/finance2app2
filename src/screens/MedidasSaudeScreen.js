import { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import { useMembros } from '../hooks/useMembros';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useConsultasExames } from '../hooks/useConsultasExames';
import {
  INDICADORES,
  indicadorPorId,
  mesesEntre,
  lmsNaIdade,
  zDoValor,
  faixasDoIndicador,
  faixaDaIdade,
  curvaNaFaixa,
  linhasZ,
  temCurva,
  situacaoDoPonto,
  registrosDoMembro,
  serieDoIndicador,
  indicadoresComDados,
  valorDoRegistro,
  textoDoValor,
  textoIdadeNaData,
  comMedicao,
  semMedicao,
  REFERENCIA_PRESSAO,
  situacaoDaPressao,
  usaReferenciaDePressao,
  diaComHora,
  sexoDaCurva,
  ondeSalvarSexoDaCurva,
} from '../utils/crescimento';
import GraficoMedidas from '../components/saude/GraficoMedidas';
import AdicionarMedidaModal from '../components/saude/AdicionarMedidaModal';
import EscolherSexo from '../components/saude/EscolherSexo';

// Medidas e gráficos de um membro (1.19.4, 2026-11-27). Abre pela Ficha.
// Abas com os tipos que têm registro (peso, altura, IMC, cabeça, pressão,
// glicemia, grau...). Criança e adolescente: peso, altura, IMC e cabeça
// sobre as curvas da OMS (escore-z, faixas de idade como na Caderneta) e uma
// frase neutra sobre a última medida; o resto, e adulto, ao longo do tempo.
// Medidas vêm das consultas ("Como foi") e dos registros avulsos
// ("+ Adicionar medida", ficha.medicoes). Regras: utils/crescimento.js.

const SEXO_DA_CURVA = [
  { id: 'feminino', rotulo: 'Menina' },
  { id: 'masculino', rotulo: 'Menino' },
];

const corDaLinha = (z) => (z === 0 ? colors.chartMedian : Math.abs(z) === 3 ? colors.chartExtreme : colors.chartLimit);
const rotuloDaLinha = (z) => (z > 0 ? `+${z}` : String(z));
const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');
// Posição no eixo do tempo: dia + hora (1.19.6 — duas medidas no mesmo dia).
const xDoRegistro = (r) => diaComHora(r.data, r.hora);
const FRASE_PRESSAO = {
  dentro: 'A última medida está dentro da faixa de referência (até 12 por 8).',
  umPoucoAcima: 'A última medida está um pouco acima da referência. Vale acompanhar e conversar com o médico.',
  acima: 'A última medida está acima da referência. Vale conversar com o médico.',
};
// "mm/aa" de um dia (contado em UTC, como diaDe).
const mesAnoDoDia = (dia) => {
  const d = new Date(dia * 86400000);
  return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCFullYear()).slice(2)}`;
};

// Marcas do eixo x na faixa de idade: de 3 em 3 meses até 2 anos; depois, anos.
function ticksDaFaixa(faixa) {
  const passo = faixa.ate <= 24 ? 3 : faixa.ate - faixa.de > 60 ? 24 : 12;
  const t = [];
  for (let m = faixa.de; m <= faixa.ate; m += passo) t.push({ x: m, rotulo: m % 12 === 0 ? `${m / 12}a` : `${m}m` });
  return t;
}

export default function MedidasSaudeScreen({ route, navigation }) {
  const { membroId } = route.params || {};
  const { membros, loading, atualizarMembro } = useMembros();
  const { fichaDe, salvarFicha } = useFichasSaude();
  const { itens } = useConsultasExames();
  const membro = membros.find((m) => m.id === membroId);
  const ficha = fichaDe(membroId);
  const hoje = normalizarParaISO(new Date());

  const [indicador, setIndicador] = useState(null);
  const [faixaId, setFaixaId] = useState(null);
  const [sexoTemp, setSexoTemp] = useState(null);
  const [modalVisivel, setModalVisivel] = useState(false);
  const [editando, setEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (membro) navigation.setOptions({ title: `Medidas · ${membro.nome}` });
  }, [membro?.nome]);

  const nascimento = membro?.dataNascimento || null;
  const idadeHoje = mesesEntre(nascimento, hoje);
  const crianca = idadeHoje !== null && idadeHoje < 228;
  const registros = useMemo(() => registrosDoMembro(itens, ficha, membroId), [itens, ficha, membroId]);
  const abas = useMemo(() => {
    const comDados = indicadoresComDados(registros);
    // Criança: peso e altura sempre aparecem (mesmo sem registro, para ver a curva).
    const base = crianca ? ['peso', 'altura'] : [];
    return INDICADORES.map((i) => i.id).filter((id) => base.includes(id) || comDados.includes(id));
  }, [registros, crianca]);

  const atual = abas.includes(indicador) ? indicador : abas[0] || null;
  const ind = indicadorPorId(atual);
  // Curva de menina/menino (1.20.3): a escolha fica salva — no cadastro, ou
  // só nos gráficos para quem preferiu não informar (sexoDaCurva).
  const curvaSalva = sexoDaCurva(membro, ficha);
  const sexoCurva = curvaSalva.sexo || sexoTemp;
  const usaCurva = !!ind?.curva && nascimento && idadeHoje !== null && idadeHoje <= ind.curva;
  const comCurva = usaCurva && temCurva(atual, sexoCurva, idadeHoje);
  const faixas = usaCurva ? faixasDoIndicador(atual) : [];
  const faixa = faixas.find((f) => f.id === faixaId) || (usaCurva ? faixaDaIdade(atual, idadeHoje) : null);
  const serie = atual ? serieDoIndicador(registros, atual) : [];

  if (!membro) {
    return (
      <View style={globalStyles.loadingContainer}>
        {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={globalStyles.noDataText}>Membro não encontrado</Text>}
      </View>
    );
  }

  // ---------- Gráfico ----------
  // Balão ao tocar num ponto: valor, data e (criança) idade na época.
  const textoDoPonto = (p) =>
    [
      textoDoValor(atual, p),
      [
        `${dataCurta(p.registro.data)}${p.registro.hora ? ` ${p.registro.hora}` : ''}`,
        crianca ? textoIdadeNaData(nascimento, p.registro.data) : null,
      ]
        .filter(Boolean)
        .join(' · '),
    ].join('\n');
  let grafico = null;
  let frase = null;
  if (comCurva && faixa) {
    const curvas = curvaNaFaixa(atual, sexoCurva, faixa);
    const [zMin, zMax] = ind.faixaEsperada;
    const naCurva = serie.filter((p) => {
      const m = mesesEntre(nascimento, p.registro.data);
      return m !== null && m >= 0 && m <= ind.curva && p.valor !== null;
    });
    const pontos = naCurva.map((p) => [mesesEntre(nascimento, p.registro.data), p.valor]);
    grafico = (
      <GraficoMedidas
        key={`${atual}-${faixa.id}-${sexoCurva}`}
        xMin={faixa.de}
        xMax={faixa.ate}
        ticksX={ticksDaFaixa(faixa)}
        linhas={linhasZ(atual).map((z) => ({ pontos: curvas[z], cor: corDaLinha(z), rotulo: rotuloDaLinha(z) }))}
        faixa={{ baixo: curvas[zMin], alto: curvas[Math.min(zMax, 3)] }}
        series={[{ pontos, cor: colors.chartPoint, rotulos: naCurva.map(textoDoPonto) }]}
      />
    );
    const ultimo = pontos[pontos.length - 1];
    const lms = ultimo && lmsNaIdade(atual, sexoCurva, ultimo[0]);
    if (lms) {
      const dentro = situacaoDoPonto(atual, zDoValor(lms, ultimo[1], atual)) === 'dentro';
      frase = dentro
        ? 'A última medida está dentro da faixa esperada para a idade.'
        : 'A última medida está fora da faixa esperada para a idade. Vale conversar com o pediatra.';
    }
  } else if (!usaCurva && serie.length > 0) {
    const dias = serie.map((p) => xDoRegistro(p.registro));
    let xMin = Math.floor(Math.min(...dias));
    let xMax = Math.ceil(Math.max(...dias));
    if (xMax - xMin < 2) {
      xMin -= 15;
      xMax += 15;
    }
    const ticks = [0, 0.5, 1].map((f) => {
      const d = Math.round(xMin + (xMax - xMin) * f);
      return { x: d, rotulo: mesAnoDoDia(d) };
    });
    const duas = atual === 'pressao' || atual === 'grau';
    const com1 = serie.filter((p) => p.valor !== null);
    const com2 = serie.filter((p) => p.valor2 !== null && p.valor2 !== undefined);
    // Pressão de adulto: linhas de referência (12 e 8 = fim do normal; 14 e 9
    // = começo da hipertensão) e frase neutra sobre a última medida.
    const comReferencia = atual === 'pressao' && usaReferenciaDePressao(idadeHoje);
    const horizontal = (y, cor, rotulo) => ({ pontos: [[xMin, y], [xMax, y]], cor, rotulo });
    const linhasPressao = comReferencia
      ? [
          horizontal(REFERENCIA_PRESSAO.normal[0], colors.chartMedian, '12'),
          horizontal(REFERENCIA_PRESSAO.normal[1], colors.chartMedian, '8'),
          horizontal(REFERENCIA_PRESSAO.hipertensao[0], colors.chartLimit, '14'),
          horizontal(REFERENCIA_PRESSAO.hipertensao[1], colors.chartLimit, '9'),
        ]
      : [];
    if (comReferencia) {
      const ultima = serie[serie.length - 1];
      const situacao = ultima && situacaoDaPressao(ultima.valor, ultima.valor2);
      if (situacao) frase = FRASE_PRESSAO[situacao];
    }
    grafico = (
      <GraficoMedidas
        key={atual}
        xMin={xMin}
        xMax={xMax}
        ticksX={ticks}
        linhas={linhasPressao}
        series={[
          { pontos: com1.map((p) => [xDoRegistro(p.registro), p.valor]), cor: colors.chartPoint, rotulos: com1.map(textoDoPonto) },
          ...(duas
            ? [
                {
                  pontos: com2.map((p) => [xDoRegistro(p.registro), p.valor2]),
                  cor: colors.chartSecondSeries,
                  rotulos: com2.map(textoDoPonto),
                },
              ]
            : []),
        ]}
      />
    );
  }

  // ---------- Salvar / excluir registro avulso ----------
  const abrirNovo = () => {
    setEditando(null);
    setModalVisivel(true);
  };
  const escolherCurva = async (sexo) => {
    if (!sexo) return;
    setSexoTemp(sexo); // mostra na hora, enquanto salva
    setErro(null);
    try {
      if (ondeSalvarSexoDaCurva(membro) === 'ficha') await salvarFicha(membroId, { sexoCurva: sexo });
      else await atualizarMembro(membroId, { sexo });
    } catch (e) {
      console.error('Erro ao salvar a curva:', e);
      setErro('Não foi possível guardar a escolha. Confira a internet e tente de novo.');
    }
  };

  const salvarMedicao = async (medicao) => {
    setSalvando(true);
    setErro(null);
    try {
      await salvarFicha(membroId, { medicoes: comMedicao(ficha?.medicoes, medicao) });
      vibrarSucesso();
      setModalVisivel(false);
    } catch (e) {
      console.error('Erro ao salvar a medida:', e);
      setModalVisivel(false);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };
  const excluirMedicao = async () => {
    if (!editando) return;
    setSalvando(true);
    try {
      await salvarFicha(membroId, { medicoes: semMedicao(ficha?.medicoes, editando.id) });
      setModalVisivel(false);
    } catch (e) {
      console.error('Erro ao excluir a medida:', e);
      setModalVisivel(false);
      setErro('Não foi possível excluir. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  const chip = (chave, rotulo, ativo, aoTocar) => (
    <TouchableOpacity
      key={chave}
      style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 8 }, ativo && globalStyles.mercadoChipAtivo]}
      onPress={aoTocar}
    >
      <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{rotulo}</Text>
    </TouchableOpacity>
  );

  const lista = registros.filter((r) => atual && valorDoRegistro(r, atual));

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <TouchableOpacity style={[globalStyles.botaoContorno, { paddingVertical: 10, marginBottom: 12 }]} onPress={abrirNovo}>
          <MaterialCommunityIcons name="plus" size={18} color={colors.primary} style={{ marginRight: 8 }} />
          <Text style={globalStyles.botaoContornoTexto}>Adicionar medida</Text>
        </TouchableOpacity>
        {!!erro && <Text style={globalStyles.fichaAviso}>{erro}</Text>}

        {abas.length === 0 ? (
          <Text style={globalStyles.noDataText}>
            Nenhuma medida ainda. Elas vêm das consultas ("Como foi") e do "Adicionar medida" — pressão, glicemia, peso, grau
            dos óculos...
          </Text>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
              {abas.map((id) =>
                chip(id, indicadorPorId(id).rotulo, id === atual, () => {
                  setIndicador(id);
                  setFaixaId(null);
                })
              )}
            </ScrollView>

            <View style={[globalStyles.card, { marginTop: 8 }]}>
              {usaCurva && !sexoCurva ? (
                <>
                  <Text style={globalStyles.listItemTitle}>Qual curva mostrar?</Text>
                  <Text style={globalStyles.listItemSubtitle}>
                    {ondeSalvarSexoDaCurva(membro) === 'ficha'
                      ? 'As curvas de crescimento são diferentes para meninos e meninas. A escolha vale só para os gráficos (o cadastro continua "Prefiro não informar").'
                      : `As curvas de crescimento são diferentes para meninos e meninas. A escolha fica salva no cadastro de ${membro.nome} (dá para mudar na Ficha).`}
                  </Text>
                  <EscolherSexo valor={sexoTemp} aoEscolher={escolherCurva} opcoes={SEXO_DA_CURVA} />
                </>
              ) : (
                <>
                  {usaCurva && curvaSalva.soNosGraficos && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={globalStyles.listItemSubtitle}>
                        Curva de {curvaSalva.sexo === 'feminino' ? 'menina' : 'menino'} ·{' '}
                      </Text>
                      <TouchableOpacity
                        onPress={() => escolherCurva(curvaSalva.sexo === 'feminino' ? 'masculino' : 'feminino')}
                        style={{ paddingVertical: 4 }}
                      >
                        <Text style={globalStyles.gestacaoLink}>Trocar</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  {usaCurva && faixas.length > 1 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
                      {faixas.map((f) => chip(f.id, f.rotulo, f.id === faixa?.id, () => setFaixaId(f.id)))}
                    </ScrollView>
                  )}
                  {grafico || <Text style={globalStyles.listItemSubtitle}>Sem registro de {ind.rotulo.toLowerCase()} ainda.</Text>}
                  {(atual === 'pressao' || atual === 'grau') && !!grafico && (
                    <View style={{ flexDirection: 'row', gap: 16, marginTop: 6 }}>
                      <Text style={globalStyles.graficoLegenda1}>● {atual === 'pressao' ? 'Máxima' : 'Olho direito'}</Text>
                      <Text style={globalStyles.graficoLegenda2}>● {atual === 'pressao' ? 'Mínima' : 'Olho esquerdo'}</Text>
                    </View>
                  )}
                  {!!grafico && (
                    <Text style={[globalStyles.helperText, { marginTop: 6 }]}>Toque num ponto para ver o valor e a data.</Text>
                  )}
                  {comCurva && (
                    <Text style={[globalStyles.helperText, { marginTop: 6 }]}>
                      Curvas da OMS (as mesmas da Caderneta da Criança). A faixa colorida é a esperada para a idade.
                      {atual === 'altura' && faixa?.ate <= 24 ? ' Até 2 anos, a medida é deitado (comprimento).' : ''}
                    </Text>
                  )}
                  {!!frase && <Text style={[globalStyles.fichaValor, { marginTop: 10 }]}>{frase}</Text>}
                  {crianca && atual === 'peso' && !usaCurva && (
                    <Text style={[globalStyles.helperText, { marginTop: 6 }]}>
                      A OMS tem curva de peso só até 10 anos. Depois disso, acompanhe pelo IMC.
                    </Text>
                  )}
                  {atual === 'pressao' && !!grafico && (
                    <Text style={[globalStyles.helperText, { marginTop: 6 }]}>
                      {usaReferenciaDePressao(idadeHoje)
                        ? 'Linhas verdes: até 12 por 8 é a referência. Laranjas: 14 por 9 ou mais é considerado alto. Referência das Diretrizes Brasileiras de Hipertensão (2020), para adultos; uma medida só não basta para diagnóstico.'
                        : 'Até 18 anos a referência de pressão depende da idade, do sexo e da altura — quem avalia é o pediatra.'}
                    </Text>
                  )}
                  {atual === 'grau' && (
                    <Text style={[globalStyles.helperText, { marginTop: 6 }]}>O gráfico mostra o grau esférico de cada olho.</Text>
                  )}
                </>
              )}
            </View>

            <Text style={[globalStyles.modalSectionTitle, { marginTop: 20 }]}>Histórico</Text>
            {lista.length === 0 && <Text style={globalStyles.listItemSubtitle}>Nenhum registro de {ind?.rotulo.toLowerCase()}.</Text>}
            {lista.map((r) => {
              const avulsa = r.origem === 'avulsa';
              const detalhes = [
                `${dataCurta(r.data)}${r.hora ? ` ${r.hora}` : ''}`,
                crianca || (idadeHoje !== null && mesesEntre(nascimento, r.data) < 228) ? textoIdadeNaData(nascimento, r.data) : null,
                avulsa ? r.observacao || 'Registro avulso' : `Consulta: ${r.titulo}`,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <TouchableOpacity
                  key={`${r.origem}-${r.id}`}
                  style={globalStyles.listItem}
                  activeOpacity={avulsa ? 0.8 : 1}
                  onPress={() => {
                    if (!avulsa) return;
                    setEditando(r);
                    setModalVisivel(true);
                  }}
                >
                  <View style={globalStyles.listItemContent}>
                    <View style={globalStyles.listItemInfo}>
                      <Text style={globalStyles.listItemTitle}>{textoDoValor(atual, valorDoRegistro(r, atual))}</Text>
                      <Text style={globalStyles.listItemSubtitle}>{detalhes}</Text>
                    </View>
                    {avulsa && <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.textSecondary} />}
                  </View>
                </TouchableOpacity>
              );
            })}
            {lista.some((r) => r.origem === 'consulta') && (
              <Text style={globalStyles.helperText}>As medidas de consulta se corrigem no "Como foi" da consulta.</Text>
            )}
          </>
        )}
      </ScrollView>

      <AdicionarMedidaModal
        visivel={modalVisivel}
        medicao={editando}
        grupoInicial={ind?.grupo}
        idadeMeses={idadeHoje}
        historico={{ registros, sexo: sexoCurva, nascimento }}
        hoje={hoje}
        ocupado={salvando}
        aoSalvar={salvarMedicao}
        aoExcluir={excluirMedicao}
        aoFechar={() => setModalVisivel(false)}
      />
    </SafeAreaView>
  );
}
