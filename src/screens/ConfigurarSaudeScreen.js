import { useState, useEffect, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import { membrosAtivos } from '../utils/membros';
import {
  VERSAO_CONSENTIMENTO_SAUDE,
  consentiuSaude,
  membrosSemFicha,
  planoParaSalvar,
  nascimentoNoFuturo,
  AVISO_NASCIMENTO_FUTURO,
} from '../utils/saude';
import { useAuth } from '../auth/useAuth';
import { useMembros } from '../hooks/useMembros';
import { useFichasSaude } from '../hooks/useFichasSaude';
import AvatarRenderer from '../components/AvatarRenderer';
import SeletorData from '../components/SeletorData';
import EscolherSexo from '../components/saude/EscolherSexo';
import EscolherEstado from '../components/saude/EscolherEstado';
import OutrosEstados from '../components/saude/OutrosEstados';
import { estadosParaSalvar } from '../utils/vacinas';
import { comDicaVista, DICA_PERGUNTAR_ESTADO } from '../utils/dicas';
import AlertaModal from '../components/AlertaModal';

// Primeiro acesso da Saúde (2026-11-25, decisões do usuário):
//   1. consentimento (LGPD — dado de saúde é sensível), uma vez por conta;
//   2. data de nascimento de quem ainda não respondeu (opcional: com data =
//      acompanhamento completo, vacinas pela idade; sem = só registrar);
//   3. plano de saúde: quem tem e os dados (ou "preencher depois" → bolinha
//      na Ficha). Quem tem plano já vem com "Plano" marcado nas consultas.
// 1.20.25: no passo 1, o estado onde moram (`uf` no perfil, opcional) — escolhe
// as datas das campanhas de vacinação da região. Quem já passou por aqui
// responde na aba Vacinas.
// 1.21.3: com mais de um membro, "Todos moram em X?" (OutrosEstados; o estado
// de quem mora em outro vai na ficha dele). Responder aqui conta como a vez
// única da pergunta (dicasVistas) — a tela da Saúde não pergunta de novo.
// Só aparecem os membros sem ficha — quem for cadastrado depois passa por
// aqui na próxima vez. Regras: utils/saude.js.

const planoVazio = { operadora: '', nome: '', carteirinha: '' };

export default function ConfigurarSaudeScreen({ navigation, route }) {
  // Veio da Gestação (1.21.2): aviso de que aqui é a data em que cada um
  // nasceu, não a do bebê (uma pessoa pôs a data prevista do parto como a dela).
  const vindoDaGestacao = !!route?.params?.vindoDaGestacao;
  const { profile, atualizarPerfil } = useAuth();
  const { membros, loading: carregandoMembros, atualizarMembro } = useMembros();
  const { fichas, loading: carregandoFichas, salvarFicha, definirEstado } = useFichasSaude();
  const consentiu = consentiuSaude(profile);

  // A lista de quem responde é fixada ao abrir (senão, ao salvar a primeira
  // ficha, a pessoa sumiria da tela no meio do caminho).
  const [pendentes, setPendentes] = useState(null);
  useEffect(() => {
    if (pendentes || carregandoMembros || carregandoFichas) return;
    setPendentes(membrosSemFicha(membrosAtivos(membros), fichas));
  }, [carregandoMembros, carregandoFichas]);

  const [etapa, setEtapa] = useState(consentiu ? 'nascimento' : 'consentimento');
  // Já autorizou e não falta ninguém: nada a fazer aqui.
  useEffect(() => {
    if (pendentes && consentiu && pendentes.length === 0) navigation.goBack();
  }, [pendentes]);
  const [aceito, setAceito] = useState(false);
  // Data escolhida por membro (dd-mm-aaaa da roleta, '' = sem data).
  const [datas, setDatas] = useState({});
  // Sexo escolhido por membro (1.19.4; null = não respondeu).
  const [sexos, setSexos] = useState({});
  const [temPlano, setTemPlano] = useState(null);
  const [comPlano, setComPlano] = useState([]);
  const [planos, setPlanos] = useState({});
  const [depois, setDepois] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  // Estado onde moram (1.20.25): só pergunta se a conta ainda não respondeu.
  const perguntarEstado = profile?.uf === undefined;
  const [uf, setUf] = useState(undefined);
  const [todos, setTodos] = useState(null);
  const [outros, setOutros] = useState({});
  const ativos = membrosAtivos(membros);
  const perguntarTodos = perguntarEstado && !!uf && ativos.length > 1;

  const sexoDe = (m) => (sexos[m.id] !== undefined ? sexos[m.id] : m.sexo || null);
  const dataDe = (m) =>
    datas[m.id] !== undefined ? datas[m.id] : m.dataNascimento ? formatarDataParaExibicao(m.dataNascimento) : '';
  // Data depois de hoje (1.21.1): aviso e "Continuar" desligado até corrigir.
  const hoje = normalizarParaISO(new Date());
  const noFuturo = (m) => !!dataDe(m) && nascimentoNoFuturo(normalizarParaISO(dataDe(m)), hoje);
  const marcadosComPlano = useMemo(
    () => (pendentes || []).filter((m) => comPlano.includes(m.id)),
    [pendentes, comPlano]
  );

  const aceitar = async () => {
    setSalvando(true);
    try {
      await atualizarPerfil({
        consentimentoSaude: { versao: VERSAO_CONSENTIMENTO_SAUDE, aceitoEm: new Date().toISOString() },
      });
      vibrarSucesso();
      if (pendentes && pendentes.length === 0) navigation.goBack();
      else setEtapa('nascimento');
    } catch (e) {
      console.error('Erro ao guardar o consentimento:', e);
      setErro('Não foi possível continuar. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  const mudarPlano = (membroId, campo, valor) =>
    setPlanos((p) => ({ ...p, [membroId]: { ...planoVazio, ...p[membroId], [campo]: valor } }));

  // Copia operadora e plano do primeiro marcado para os outros (família no
  // mesmo plano); a carteirinha é de cada um.
  const usarMesmoPlano = () => {
    vibrarLeve();
    const base = planos[marcadosComPlano[0]?.id] || planoVazio;
    setPlanos((p) => {
      const novo = { ...p };
      marcadosComPlano.slice(1).forEach((m) => {
        novo[m.id] = { ...planoVazio, ...p[m.id], operadora: base.operadora, nome: base.nome };
      });
      return novo;
    });
  };

  const concluir = async () => {
    setSalvando(true);
    try {
      if (perguntarEstado) {
        await atualizarPerfil({
          ...(uf !== undefined ? { uf } : {}),
          dicasVistas: comDicaVista(profile?.dicasVistas, DICA_PERGUNTAR_ESTADO),
        });
      }
      await Promise.all(
        pendentes.map(async (m) => {
          const escolhida = dataDe(m) ? normalizarParaISO(dataDe(m)) : null;
          const mudou = {};
          if (escolhida !== (m.dataNascimento || null)) mudou.dataNascimento = escolhida;
          if (sexoDe(m) !== (m.sexo || null)) mudou.sexo = sexoDe(m);
          if (Object.keys(mudou).length) await atualizarMembro(m.id, mudou);
          const tem = temPlano === true && comPlano.includes(m.id);
          await salvarFicha(m.id, {
            temPlano: tem,
            plano: tem && !depois ? planoParaSalvar(planos[m.id]) : null,
            respondidoEm: hoje,
          });
        })
      );
      // Quem mora em outro estado (só os que já têm o estado escolhido).
      if (perguntarTodos && todos === false) {
        const escolhidos = Object.fromEntries(Object.entries(outros).filter(([, v]) => v !== undefined));
        await Promise.all(estadosParaSalvar(ativos, fichas, uf, false, escolhidos).map((m) => definirEstado(m.membroId, m.uf)));
      }
      vibrarSucesso();
      navigation.goBack();
    } catch (e) {
      console.error('Erro ao salvar o primeiro acesso da Saúde:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  if (!pendentes) {
    return (
      <View style={globalStyles.loadingContainer}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const botao = (texto, aoTocar, habilitado = true) => (
    <TouchableOpacity
      style={[globalStyles.botaoPrimarioLargo, (!habilitado || salvando) && globalStyles.botaoDesabilitado]}
      onPress={aoTocar}
      disabled={!habilitado || salvando}
    >
      {salvando ? (
        <ActivityIndicator color={colors.textOnColor} />
      ) : (
        <Text style={globalStyles.saveButtonText}>{texto}</Text>
      )}
    </TouchableOpacity>
  );

  const caixa = (marcado, texto, aoTocar, chave) => (
    <TouchableOpacity key={chave} style={[globalStyles.listItem, { flexDirection: 'row', alignItems: 'center' }]} onPress={aoTocar}>
      <MaterialCommunityIcons
        name={marcado ? 'checkbox-marked' : 'checkbox-blank-outline'}
        size={24}
        color={marcado ? colors.primary : colors.textSecondary}
        style={{ marginRight: 12 }}
      />
      <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{texto}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <KeyboardAwareScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} bottomOffset={24}>
        {etapa === 'consentimento' && (
          <>
            <MaterialCommunityIcons name="shield-lock-outline" size={48} color={colors.primary} style={{ alignSelf: 'center', marginBottom: 12 }} />
            <Text style={globalStyles.saudeEtapaTitulo}>Antes de começar</Text>
            <Text style={globalStyles.saudeEtapaTexto}>
              No módulo Saúde você vai guardar informações de saúde da família: consultas, exames, vacinas, data de nascimento
              e plano de saúde. Pela Lei Geral de Proteção de Dados (LGPD), esses são dados sensíveis, então precisamos
              da sua autorização.
            </Text>
            <Text style={globalStyles.saudeEtapaTexto}>
              • Servem só para organizar a saúde da sua família aqui no app.{'\n'}• Ficam guardados na sua conta e só
              você vê. Não vendemos nem compartilhamos com ninguém.{'\n'}• Você pode apagar quando quiser: excluindo o
              registro, o membro ou a conta inteira (Menu → Conta).{'\n'}• Você confirma ter autorização das pessoas
              que cadastrar (ou ser responsável por elas, no caso de crianças).
            </Text>
            {caixa(aceito, 'Li e autorizo o uso desses dados para organizar a saúde da minha família.', () => setAceito((a) => !a), 'aceito')}
            <View style={{ marginTop: 16 }}>{botao('Continuar', aceitar, aceito)}</View>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 16, alignSelf: 'center' }}>
              <Text style={globalStyles.cancelButtonText}>Agora não</Text>
            </TouchableOpacity>
          </>
        )}

        {etapa === 'nascimento' && (
          <>
            <Text style={globalStyles.saudeEtapaPasso}>Passo 1 de 2</Text>
            <Text style={globalStyles.saudeEtapaTitulo}>Data de nascimento e sexo</Text>
            <Text style={globalStyles.saudeEtapaTexto}>
              Com a data, o app mostra as vacinas certas para a idade de cada um (calendário do SUS e da SBIm) e o que
              está atrasado. Sem ela, você ainda registra consultas, exames e vacinas, só não recebe o acompanhamento.
              O sexo escolhe a curva de crescimento certa (é diferente para meninos e meninas). Pode deixar em branco e
              preencher depois na Ficha de cada um ou no Menu → Membros.
            </Text>
            {vindoDaGestacao && (
              <View style={[globalStyles.card, { flexDirection: 'row', alignItems: 'center', marginBottom: 12 }]}>
                <MaterialCommunityIcons name="information-outline" size={24} color={colors.primary} style={{ marginRight: 10 }} />
                <Text style={[globalStyles.gestacaoTexto, { flex: 1 }]}>
                  Aqui vai o dia em que cada pessoa nasceu, inclusive a gestante. A data prevista do parto você coloca
                  logo depois, na Gestação.
                </Text>
              </View>
            )}
            {pendentes.map((m) => (
              <View key={m.id} style={[globalStyles.card, { marginBottom: 12 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                  <AvatarRenderer avatar={m.avatar} nome={m.nome} variante="mini" />
                  <Text style={[globalStyles.listItemTitle, { marginLeft: 8, flex: 1 }]}>{m.nome}</Text>
                  {!!dataDe(m) && (
                    <TouchableOpacity onPress={() => setDatas((d) => ({ ...d, [m.id]: '' }))}>
                      <Text style={globalStyles.cancelButtonText}>Limpar</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <SeletorData value={dataDe(m)} onChangeText={(v) => setDatas((d) => ({ ...d, [m.id]: v }))} />
                {noFuturo(m) ? (
                  <Text style={globalStyles.errorText}>{AVISO_NASCIMENTO_FUTURO}</Text>
                ) : (
                  <Text style={globalStyles.helperText}>
                    {dataDe(m) ? 'Acompanhamento completo' : 'Sem data: só registrar'}
                  </Text>
                )}
                <EscolherSexo valor={sexoDe(m)} aoEscolher={(s) => setSexos((x) => ({ ...x, [m.id]: s }))} />
              </View>
            ))}
            {perguntarEstado && (
              <View style={[globalStyles.card, { marginBottom: 12 }]}>
                <Text style={globalStyles.listItemTitle}>Em que estado vocês moram?</Text>
                <Text style={globalStyles.helperText}>
                  As campanhas de vacinação (como a da gripe) têm datas diferentes conforme a região. Com o estado, o app
                  mostra as da sua. Opcional.
                </Text>
                <EscolherEstado valor={uf} aoEscolher={setUf} />
                {perguntarTodos && (
                  <OutrosEstados
                    membros={ativos}
                    ufFamilia={uf}
                    todos={todos}
                    outros={outros}
                    aoMudarTodos={setTodos}
                    aoMudarOutros={setOutros}
                  />
                )}
              </View>
            )}
            <View style={{ marginTop: 8 }}>{botao('Continuar', () => setEtapa('plano'), !pendentes.some(noFuturo))}</View>
          </>
        )}

        {etapa === 'plano' && (
          <>
            <Text style={globalStyles.saudeEtapaPasso}>Passo 2 de 2</Text>
            <Text style={globalStyles.saudeEtapaTitulo}>Plano de saúde</Text>
            <Text style={globalStyles.saudeEtapaTexto}>
              Alguém da família tem plano de saúde? Para quem tem, as consultas já vêm marcadas como "Plano"; para
              quem não tem, como "SUS". Dá para trocar em cada consulta.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              {[
                { valor: true, rotulo: 'Sim' },
                { valor: false, rotulo: 'Não' },
              ].map((opcao) => (
                <TouchableOpacity
                  key={opcao.rotulo}
                  style={[
                    globalStyles.mercadoChip,
                    { flex: 1, alignItems: 'center', paddingVertical: 12 },
                    temPlano === opcao.valor && globalStyles.mercadoChipAtivo,
                  ]}
                  onPress={() => setTemPlano(opcao.valor)}
                >
                  <Text style={[globalStyles.modalOptionText, temPlano === opcao.valor && globalStyles.modalOptionTextSelected]}>
                    {opcao.rotulo}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {temPlano === true && (
              <>
                <Text style={globalStyles.modalSectionTitle}>Quem tem?</Text>
                {pendentes.map((m) =>
                  caixa(
                    comPlano.includes(m.id),
                    m.nome,
                    () => setComPlano((l) => (l.includes(m.id) ? l.filter((id) => id !== m.id) : [...l, m.id])),
                    m.id
                  )
                )}

                {marcadosComPlano.length > 0 && (
                  <>
                    {caixa(depois, 'Preencher os dados do plano depois', () => setDepois((d) => !d), 'depois')}
                    {depois ? (
                      <Text style={globalStyles.helperText}>
                        A Ficha de cada um vai mostrar um aviso até os dados serem preenchidos.
                      </Text>
                    ) : (
                      marcadosComPlano.map((m, i) => (
                        <View key={m.id} style={[globalStyles.card, { marginTop: 12 }]}>
                          <Text style={globalStyles.listItemTitle}>{m.nome}</Text>
                          {[
                            { campo: 'operadora', rotulo: 'Operadora', exemplo: 'Ex: Unimed, Amil, Bradesco Saúde' },
                            { campo: 'nome', rotulo: 'Plano (opcional)', exemplo: 'Ex: Nacional Flex' },
                            { campo: 'carteirinha', rotulo: 'Nº da carteirinha (opcional)', exemplo: '' },
                          ].map((c) => (
                            <View key={c.campo}>
                              <Text style={globalStyles.label}>{c.rotulo}</Text>
                              <TextInput
                                style={globalStyles.input}
                                value={planos[m.id]?.[c.campo] || ''}
                                onChangeText={(v) => mudarPlano(m.id, c.campo, v)}
                                placeholder={c.exemplo}
                                placeholderTextColor={colors.textSecondary}
                              />
                            </View>
                          ))}
                          {i === 0 && marcadosComPlano.length > 1 && (
                            <TouchableOpacity onPress={usarMesmoPlano} style={{ marginTop: 12 }}>
                              <Text style={globalStyles.confirmButtonText}>Usar este plano para todos</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      ))
                    )}
                  </>
                )}
              </>
            )}

            <View style={{ marginTop: 20 }}>{botao('Concluir', concluir, temPlano !== null)}</View>
            <TouchableOpacity onPress={() => setEtapa('nascimento')} style={{ marginTop: 16, alignSelf: 'center' }}>
              <Text style={globalStyles.cancelButtonText}>Voltar</Text>
            </TouchableOpacity>
          </>
        )}
      </KeyboardAwareScrollView>

      <AlertaModal visible={!!erro} onClose={() => setErro(null)} titulo="Ops" mensagem={erro || ''} />
    </SafeAreaView>
  );
}
