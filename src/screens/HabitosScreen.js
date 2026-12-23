import { useState, useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, AppState, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { barraCor } from '../styles/coresDoHabito';
import { vibrarLeve } from '../utils/haptics';
import { useHabitos } from '../hooks/useHabitos';
import { pedirPermissaoSeNuncaPediu } from '../services/notificacoes';
import { compartilharSvgComoImagem } from '../services/compartilharImagem';
import AlertaModal from '../components/AlertaModal';
import { DireitaDoModulo } from '../components/CabecalhoDoModulo';
import OrdemArrastavelModal from '../components/OrdemArrastavelModal';
import CartaoHabito from '../components/habitos/CartaoHabito';
import RodaDoMes from '../components/habitos/RodaDoMes';
import ComemoracaoMarco from '../components/habitos/ComemoracaoMarco';
import HabitoFormModal from '../components/habitos/HabitoFormModal';
import MarcarHabitoModal from '../components/habitos/MarcarHabitoModal';
import PausaModal from '../components/habitos/PausaModal';
import ArquivadosModal from '../components/habitos/ArquivadosModal';
import {
  isoDe, somarDiasISO, domingoDe, textoDaSemana, DIAS_CURTOS, diaDaSemanaISO, dataCurta, textoDoMes, diasDoMes, isoDoMes,
  ativos, resumoDeHoje, gruposPorPeriodo, marcoNovo, percentualDoMes, percentualGeralDoMes,
  diasPerfeitos, chamaDoHabito, textoChama, comRegistro, somar, alternarFeito, comPausa, habitoNovo,
  habitoParaSalvar, dadosDeArquivar, dadosDeRetomar, habitoDoZero, proximaOrdem, ordensDe,
  jejumAtual, comecarJejum, terminarJejum, quebrarJejum, metaDoJejum, passouDaMeta,
  registrosRetroativos, dadosDaEdicao, soArquivados, concluidos as filtrarConcluidos, chegouAoFim, dadosDeConcluir, resumoDoConcluido, textoDoFim,
} from '../utils/habitos';

// Módulo Hábitos (1.24.0) — tela principal. Abre na Semana (decisão do
// usuário): um card por hábito com os 7 quadradinhos, agrupados por período do
// dia; o botão do topo troca para a Roda do mês (com "Compartilhar"). É a dona
// dos dados (useHabitos); cards e janelas só mostram e avisam. Regras em
// utils/habitos.js. Todas as janelas abrem a partir desta tela (nunca uma por
// cima da outra — CLAUDE.md, iPhone).
const SEMANAS_PARA_TRAS = 52;

export default function HabitosScreen({ navigation }) {
  const { habitos, loading, criarHabito, atualizarHabito, excluirHabito } = useHabitos();
  const { width } = useWindowDimensions();

  // "Hoje" muda à meia-noite: refeito ao voltar para a tela ou para o app.
  const [hoje, setHoje] = useState(() => isoDe(new Date()));
  useFocusEffect(useCallback(() => setHoje(isoDe(new Date())), []));
  useEffect(() => {
    const s = AppState.addEventListener('change', (e) => e === 'active' && setHoje(isoDe(new Date())));
    return () => s.remove();
  }, []);

  const [modo, setModo] = useState('semana');
  const [domingo, setDomingo] = useState(() => domingoDe(isoDe(new Date())));
  const [mesVisto, setMesVisto] = useState(() => ({ ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) }));
  const [form, setForm] = useState({ visivel: false, habito: null });
  const [marcando, setMarcando] = useState({ visivel: false, id: null, dia: null });
  const [pausarTodos, setPausarTodos] = useState(false);
  const [ordemVisivel, setOrdemVisivel] = useState(false);
  const [arquivadosVisivel, setArquivadosVisivel] = useState(false);
  const [concluidosVisivel, setConcluidosVisivel] = useState(false);
  const [parabens, setParabens] = useState(null); // { nome, texto } depois de concluir
  const [escorregar, setEscorregar] = useState(null);
  const [erro, setErro] = useState('');
  const rodaRef = useRef(null);

  const lista = ativos(habitos);
  const arquivados = soArquivados(habitos);
  const concluidosLista = filtrarConcluidos(habitos);
  const domingoDeHoje = domingoDe(hoje);
  // As setinhas voltam até a semana do hábito mais antigo (o começo pode ser retroativo, 1.24.3).
  const semanaMaisAntiga = domingoDe(habitos.reduce((m, h) => (h.inicio && h.inicio < m ? h.inicio : m), somarDiasISO(hoje, -7 * SEMANAS_PARA_TRAS)));

  const tentar = async (promessa) => {
    try {
      await promessa;
    } catch (e) {
      console.error('Erro nos hábitos:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    }
  };
  const gravarRegistros = (h, registros) => tentar(atualizarHabito(h.id, { registros }));

  useLayoutEffect(() => {
    navigation.setOptions({
      // Botões dos Hábitos + 🔔 ⚙️ do padrão do app (DireitaDoModulo).
      headerRight: () => (
        <DireitaDoModulo>
          <TouchableOpacity
            onPress={() => {
              vibrarLeve();
              setModo((m) => (m === 'semana' ? 'roda' : 'semana'));
            }}
            style={globalStyles.cabecalhoBotao}
            accessibilityLabel={modo === 'semana' ? 'Ver a roda do mês' : 'Ver a semana'}
          >
            <MaterialCommunityIcons name={modo === 'semana' ? 'chart-donut' : 'view-week-outline'} size={16} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              vibrarLeve();
              setForm({ visivel: true, habito: null });
            }}
            style={globalStyles.cabecalhoBotao}
            accessibilityLabel="Novo hábito"
          >
            <MaterialCommunityIcons name="plus" size={18} color={colors.primary} />
          </TouchableOpacity>
        </DireitaDoModulo>
      ),
    });
  }, [navigation, modo]);

  // ---------- Ações ----------
  const abrirDia = (h, dia) => setMarcando({ visivel: true, id: h.id, dia });
  const acaoRapida = (h) => {
    vibrarLeve();
    if (h.tipo === 'jejum' && h.jejum?.modo === 'horas') {
      const correndo = jejumAtual(h, Date.now());
      if (!correndo) gravarRegistros(h, comecarJejum(h, Date.now()));
      else if (metaDoJejum(h, correndo.reg) && !passouDaMeta(h, correndo.reg, Date.now())) setEscorregar(h);
      else gravarRegistros(h, terminarJejum(h, correndo.dia, Date.now()));
      if (!correndo && h.jejum.horas) pedirPermissaoSeNuncaPediu(); // o aviso "Jejum completo!"
    } else if (h.tipo === 'simNao' || h.tipo === 'jejum') gravarRegistros(h, alternarFeito(h, hoje));
    else if (h.tipo === 'quantidade') gravarRegistros(h, somar(h, hoje, 1));
    else if (h.tipo === 'parar') setEscorregar(h);
    else abrirDia(h, hoje);
  };
  const habitoMarcando = habitos.find((h) => h.id === marcando.id) || null;
  const salvarMarcacao = (reg) => {
    const h = habitoMarcando;
    setMarcando((m) => ({ ...m, visivel: false }));
    if (h) gravarRegistros(h, comRegistro(h, marcando.dia, reg));
  };

  const salvarForm = async (dados) => {
    const editando = form.habito;
    setForm((f) => ({ ...f, visivel: false }));
    if (editando) await tentar(atualizarHabito(editando.id, dadosDaEdicao(editando, dados, hoje)));
    else {
      // Começo no passado com "Cumpri todos os dias": preenche até ontem.
      const novo = habitoNovo(dados, dados.inicio || hoje, proximaOrdem(habitos));
      if (dados.preencher && novo.inicio < hoje) novo.registros = registrosRetroativos(novo, novo.inicio, somarDiasISO(hoje, -1));
      await tentar(criarHabito(novo));
    }
    if (dados.lembrete) pedirPermissaoSeNuncaPediu();
  };
  const retomarComForm = (arquivado, dados) => {
    setForm((f) => ({ ...f, visivel: false }));
    tentar(atualizarHabito(arquivado.id, { ...habitoParaSalvar(dados, arquivado.inicio), ...dadosDeRetomar(arquivado, hoje), ordem: proximaOrdem(habitos) }));
  };
  const retomar = (h) => tentar(atualizarHabito(h.id, { ...dadosDeRetomar(h, hoje), ordem: proximaOrdem(habitos) }));
  const doZero = (h) => tentar(criarHabito(habitoDoZero(h, hoje, proximaOrdem(habitos))));
  const arquivar = (h) => {
    setForm((f) => ({ ...f, visivel: false }));
    tentar(atualizarHabito(h.id, dadosDeArquivar(hoje)));
  };
  const excluir = (h) => {
    setForm((f) => ({ ...f, visivel: false }));
    tentar(excluirHabito(h.id));
  };
  const pausar = (de, ate, motivo, quais) => {
    setPausarTodos(false);
    quais.forEach((h) => tentar(atualizarHabito(h.id, { pausas: comPausa(h, de, ate, motivo) })));
  };
  const mudarOrdem = (ids) => {
    const ordens = ordensDe(ids);
    lista.forEach((h) => ordens[h.id] !== h.ordem && tentar(atualizarHabito(h.id, { ordem: ordens[h.id] })));
  };

  // Marco novo da Chama (o primeiro da lista): comemora no topo da tela.
  const comMarco = lista.map((h) => ({ h, marco: marcoNovo(h, hoje) })).find((x) => x.marco);
  const fecharMarco = () => {
    const { h, marco } = comMarco;
    tentar(atualizarHabito(h.id, { marcosVistos: [...new Set([...(h.marcosVistos || []), ...marco.chavesAte])] }));
  };

  // Hábito com fim que chegou ao último dia (1.24.1): pergunta se concluiu.
  const fimChegou = lista.find((h) => chegouAoFim(h, hoje));
  const concluir = (h) => {
    const dados = dadosDeConcluir(h, hoje);
    setParabens({ nome: h.nome, texto: resumoDoConcluido({ ...h, ...dados }, hoje).texto });
    tentar(atualizarHabito(h.id, dados));
  };

  // ---------- Roda ----------
  const { ano, mes } = mesVisto;
  const inicioMes = isoDoMes(ano, mes, 1);
  const fimMes = isoDoMes(ano, mes, diasDoMes(ano, mes));
  const daRoda = habitos
    .filter((h) => (h.inicio || '') <= fimMes && (!h.arquivadoEm || h.arquivadoEm > inicioMes))
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  const tamanhoRoda = Math.min(width - 34, 380);
  const mesAtual = hoje.slice(0, 7) === inicioMes.slice(0, 7);
  const mudarMes = (n) =>
    setMesVisto(({ ano: a, mes: m }) => {
      const d = new Date(a, m - 1 + n, 1);
      return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
    });
  const compartilhar = async () => {
    try {
      const ok = await compartilharSvgComoImagem(rodaRef.current, {
        tamanho: tamanhoRoda,
        nomeArquivo: `habitos-${inicioMes.slice(0, 7)}.png`,
        titulo: 'Compartilhar a roda do mês',
      });
      if (!ok) setErro('Este celular não deixou compartilhar a imagem.');
    } catch (e) {
      console.error('Erro ao compartilhar a roda:', e);
      setErro('Não foi possível gerar a imagem da roda.');
    }
  };

  if (loading) {
    return (
      <View style={globalStyles.loadingContainer}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const resumo = resumoDeHoje(habitos, hoje);
  const melhor = lista
    .map((h) => ({ h, ...chamaDoHabito(h, hoje) }))
    .sort((a, b) => b.melhor - a.melhor)[0];

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {comMarco && <ComemoracaoMarco marco={comMarco.marco} nome={comMarco.h.nome} aoFechar={fecharMarco} />}
        {fimChegou && (
          <View style={[globalStyles.card, globalStyles.habitoChegouAoFim, { padding: 14, marginBottom: 12 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <MaterialCommunityIcons name="flag-checkered" size={22} color={colors.success} />
              <Text style={[globalStyles.habitoMarcoTitulo, { flex: 1 }]}>{fimChegou.nome} chegou ao fim</Text>
            </View>
            <Text style={[globalStyles.listItemSubtitle, { marginTop: 4 }]}>
              {textoDoFim(fimChegou, hoje)}. Concluiu? Se quiser continuar mais um tempo, é só estender.
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]} onPress={() => setForm({ visivel: true, habito: fimChegou })}>
                <Text style={globalStyles.botaoContornoTexto}>Estender</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[globalStyles.saveButton, { flex: 1, paddingVertical: 10 }]} onPress={() => concluir(fimChegou)}>
                <Text style={globalStyles.saveButtonText}>Concluí</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {!lista.length ? (
          <View style={globalStyles.emptyContainer}>
            <MaterialCommunityIcons name="calendar-check-outline" size={56} color={colors.textEmpty} />
            <Text style={globalStyles.noDataText}>Nenhum hábito ainda</Text>
            <Text style={[globalStyles.emptySubtext, globalStyles.textCenter, { marginHorizontal: 24 }]}>
              Beber água, ler, academia, parar com o refrigerante… marque todo dia e veja a chama crescer.
            </Text>
            <TouchableOpacity style={[globalStyles.saveButton, { marginTop: 20, paddingHorizontal: 20 }]} onPress={() => setForm({ visivel: true, habito: null })}>
              <Text style={globalStyles.saveButtonText}>Criar o primeiro hábito</Text>
            </TouchableOpacity>
          </View>
        ) : modo === 'semana' ? (
          <>
            <View style={[globalStyles.card, { padding: 14, marginBottom: 12 }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={globalStyles.listItemTitle}>Hoje · {DIAS_CURTOS[diaDaSemanaISO(hoje)].toLowerCase()}, {dataCurta(hoje)}</Text>
                <Text style={globalStyles.listItemSubtitle}>
                  {resumo.feitos} de {resumo.total} {resumo.total === 1 ? 'feito' : 'feitos'}
                </Text>
              </View>
              <View style={[globalStyles.progressBackground, { marginTop: 10 }]}>
                <View style={[globalStyles.progressFill, barraCor(colors.success, resumo.total ? (100 * resumo.feitos) / resumo.total : 0)]} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                <TouchableOpacity
                  onPress={() => setDomingo((d) => somarDiasISO(d, -7))}
                  disabled={domingo <= semanaMaisAntiga}
                  style={[{ padding: 8 }, domingo <= semanaMaisAntiga && globalStyles.remediosSetaInativa]}
                  accessibilityLabel="Semana anterior"
                >
                  <MaterialCommunityIcons name="chevron-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={[globalStyles.remediosSemanaTexto, { flex: 1 }]}>{textoDaSemana(domingo)}</Text>
                {domingo !== domingoDeHoje && (
                  <TouchableOpacity onPress={() => setDomingo(domingoDeHoje)} style={{ padding: 8 }}>
                    <Text style={globalStyles.gestacaoLink}>Hoje</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setDomingo((d) => somarDiasISO(d, 7))}
                  disabled={domingo >= domingoDeHoje}
                  style={[{ padding: 8 }, domingo >= domingoDeHoje && globalStyles.remediosSetaInativa]}
                  accessibilityLabel="Próxima semana"
                >
                  <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>

            {gruposPorPeriodo(lista).map((g) => (
              <View key={g.id}>
                {!!g.nome && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, marginBottom: 8 }}>
                    <MaterialCommunityIcons name={g.icone} size={16} color={colors.textSecondary} />
                    <Text style={globalStyles.mercadoSecaoTitulo}>{g.nome}</Text>
                  </View>
                )}
                {g.habitos.map((h) => (
                  <CartaoHabito
                    key={h.id}
                    habito={h}
                    domingo={domingo}
                    hoje={hoje}
                    aoAbrir={(x) => navigation.navigate(jejumAtual(x, Date.now()) ? 'Jejum' : 'Habito', { habitoId: x.id, nome: x.nome })}
                    aoTocarDia={abrirDia}
                    aoAcaoRapida={acaoRapida}
                  />
                ))}
              </View>
            ))}
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <TouchableOpacity onPress={() => mudarMes(-1)} style={{ padding: 8 }} accessibilityLabel="Mês anterior">
                <MaterialCommunityIcons name="chevron-left" size={26} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={[globalStyles.remediosSemanaTexto, { flex: 1 }]}>{textoDoMes(ano, mes)}</Text>
              <TouchableOpacity
                onPress={() => mudarMes(1)}
                disabled={mesAtual}
                style={[{ padding: 8 }, mesAtual && globalStyles.remediosSetaInativa]}
                accessibilityLabel="Próximo mês"
              >
                <MaterialCommunityIcons name="chevron-right" size={26} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={[globalStyles.card, { alignItems: 'center', paddingHorizontal: 0, paddingVertical: 12 }]}>
              {daRoda.length ? (
                <RodaDoMes
                  ref={rodaRef}
                  habitos={daRoda}
                  ano={ano}
                  mes={mes}
                  hoje={hoje}
                  percentual={percentualGeralDoMes(daRoda, ano, mes, hoje)}
                  tamanho={tamanhoRoda}
                  aoTocar={abrirDia}
                />
              ) : (
                <Text style={globalStyles.helperText}>Nenhum hábito neste mês.</Text>
              )}
              <Text style={[globalStyles.helperText, { marginTop: 8 }]}>Toque num pedaço para ver ou marcar aquele dia</Text>
            </View>
            <Text style={[globalStyles.helperText, { marginTop: -6, marginBottom: 12, marginHorizontal: 4 }]}>
              Cheio = cumpriu · claro = parte · cinza = não fez · vermelho = escorregou · escuro = folga ou pausa
            </Text>
            {daRoda.length > 0 && (
              <TouchableOpacity style={[globalStyles.botaoContorno, { paddingVertical: 10, marginBottom: 16 }]} onPress={compartilhar}>
                <MaterialCommunityIcons name="share-variant" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={globalStyles.botaoContornoTexto}>Compartilhar a roda</Text>
              </TouchableOpacity>
            )}
            <View style={globalStyles.card}>
              <Text style={[globalStyles.listItemTitle, { marginBottom: 12 }]}>{mesAtual ? 'Este mês' : textoDoMes(ano, mes)}</Text>
              {daRoda.map((h) => {
                const p = percentualDoMes(h, ano, mes, hoje);
                return (
                  <View key={h.id} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={globalStyles.listItemSubtitle}>{h.nome}</Text>
                      <Text style={globalStyles.listItemSubtitle}>{p === null ? '—' : `${p}%`}</Text>
                    </View>
                    <View style={[globalStyles.progressBackground, { height: 6 }]}>
                      <View style={[globalStyles.progressFill, barraCor(h.cor, p || 0)]} />
                    </View>
                  </View>
                );
              })}
              <Text style={globalStyles.helperText}>
                {diasPerfeitos(daRoda, ano, mes, hoje)} {diasPerfeitos(daRoda, ano, mes, hoje) === 1 ? 'dia perfeito' : 'dias perfeitos'}
                {melhor?.melhor > 0 ? ` · maior chama: ${textoChama(melhor.melhor, melhor.unidade)} (${melhor.h.nome})` : ''}
              </Text>
            </View>
          </>
        )}

        {lista.length > 0 || arquivados.length > 0 || concluidosLista.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 20, marginTop: 8 }}>
            {lista.length > 1 && (
              <TouchableOpacity onPress={() => setOrdemVisivel(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8 }}>
                <MaterialCommunityIcons name="reorder-horizontal" size={16} color={colors.primary} />
                <Text style={globalStyles.textoAcaoPequena}>Organizar</Text>
              </TouchableOpacity>
            )}
            {lista.length > 0 && (
              <TouchableOpacity onPress={() => setPausarTodos(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8 }}>
                <MaterialCommunityIcons name="pause-circle-outline" size={16} color={colors.primary} />
                <Text style={globalStyles.textoAcaoPequena}>Pausar todos</Text>
              </TouchableOpacity>
            )}
            {concluidosLista.length > 0 && (
              <TouchableOpacity onPress={() => setConcluidosVisivel(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8 }}>
                <MaterialCommunityIcons name="flag-checkered" size={16} color={colors.primary} />
                <Text style={globalStyles.textoAcaoPequena}>Concluídos ({concluidosLista.length})</Text>
              </TouchableOpacity>
            )}
            {arquivados.length > 0 && (
              <TouchableOpacity onPress={() => setArquivadosVisivel(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8 }}>
                <MaterialCommunityIcons name="archive-outline" size={16} color={colors.primary} />
                <Text style={globalStyles.textoAcaoPequena}>Arquivados ({arquivados.length})</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}
      </ScrollView>

      <HabitoFormModal
        visivel={form.visivel}
        habito={form.habito}
        habitos={habitos}
        aoSalvar={salvarForm}
        aoRetomar={retomarComForm}
        aoArquivar={arquivar}
        aoExcluir={excluir}
        aoFechar={() => setForm((f) => ({ ...f, visivel: false }))}
      />
      <MarcarHabitoModal
        visivel={marcando.visivel && !!habitoMarcando}
        habito={habitoMarcando}
        dia={marcando.dia}
        hoje={hoje}
        aoSalvar={salvarMarcacao}
        aoFechar={() => setMarcando((m) => ({ ...m, visivel: false }))}
      />
      <PausaModal visivel={pausarTodos} habitos={habitos} hoje={hoje} aoPausar={pausar} aoFechar={() => setPausarTodos(false)} />
      <OrdemArrastavelModal
        visivel={ordemVisivel}
        titulo="Ordem dos hábitos"
        texto="Segure o ☰ e arraste cada hábito para a ordem que preferir."
        itens={lista.map((h) => ({ id: h.id, nome: h.nome, icone: h.icone, cor: h.cor }))}
        aoMudar={mudarOrdem}
        aoFechar={() => setOrdemVisivel(false)}
      />
      <ArquivadosModal
        visivel={arquivadosVisivel}
        arquivados={arquivados}
        hoje={hoje}
        aoRetomar={(h) => {
          setArquivadosVisivel(false);
          retomar(h);
        }}
        aoDoZero={(h) => {
          setArquivadosVisivel(false);
          doZero(h);
        }}
        aoExcluir={(h) => tentar(excluirHabito(h.id))}
        aoFechar={() => setArquivadosVisivel(false)}
      />
      <ArquivadosModal
        visivel={concluidosVisivel}
        concluidos
        arquivados={concluidosLista}
        hoje={hoje}
        aoDoZero={(h) => {
          setConcluidosVisivel(false);
          doZero(h);
        }}
        aoExcluir={(h) => tentar(excluirHabito(h.id))}
        aoFechar={() => setConcluidosVisivel(false)}
      />
      <AlertaModal
        visible={!!parabens}
        onClose={() => setParabens(null)}
        titulo="Parabéns!"
        mensagem={parabens ? `${parabens.nome} concluído: ${parabens.texto}. Fica guardado em Concluídos.` : ''}
        icone="flag-checkered"
        corIcone={colors.success}
        textoBotao="Legal!"
      />
      <AlertaModal
        visible={!!escorregar}
        onClose={() => setEscorregar(null)}
        titulo={escorregar?.tipo === 'jejum' ? 'Quebrou o jejum?' : 'Escorregou hoje?'}
        mensagem={escorregar ? `A chama de ${escorregar.nome} recomeça do zero, mas a % do mês continua contando. Acontece — amanhã é outro dia.` : ''}
        icone="fire-off"
        corIcone={colors.habitSlip}
        botoes={[
          { texto: 'Cancelar', onPress: () => setEscorregar(null) },
          {
            texto: escorregar?.tipo === 'jejum' ? 'Quebrei o jejum' : 'Escorreguei',
            style: 'destructive',
            onPress: () => {
              const h = escorregar;
              setEscorregar(null);
              if (h.tipo === 'jejum') gravarRegistros(h, quebrarJejum(h, jejumAtual(h, Date.now())?.dia || hoje, Date.now()));
              else gravarRegistros(h, comRegistro(h, hoje, { ...(h.registros?.[hoje] || {}), escorregou: true }));
            },
          },
        ]}
      />
      <AlertaModal visible={!!erro} onClose={() => setErro('')} titulo="Ops" mensagem={erro} icone="alert-circle-outline" corIcone={colors.error} textoBotao="Entendi" />
    </SafeAreaView>
  );
}
