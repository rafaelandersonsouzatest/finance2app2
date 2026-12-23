import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useMembros } from '../hooks/useMembros';
import { useAgendaDeLembretes } from '../hooks/useAgendaDeLembretes';
import { useProximosEventos, useVencidosAnteriores } from '../hooks/useEventosFinanceiros';
import { useVacinas } from '../hooks/useVacinas';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { useGestacoes } from '../hooks/useGestacoes';
import { useRemedios } from '../hooks/useRemedios';
import { useHabitos } from '../hooks/useHabitos';
import { lembretesDeHabitos, PREFIXO_HABITOS, configHabitosDaConta, registrosDoBotao, isoDe } from '../utils/habitos';
import { lembretesDeRemedios, PREFIXO_REMEDIOS, chaveDaNotificacao, comMarca, paraDataHora, remediosDoSino } from '../utils/remedios';
import {
  consultasDoSino,
  avisosDaConta,
  lembretesDaSaude,
  PREFIXO_SAUDE,
  lembretesDeContas,
  lembretesDeContasAtrasadas,
  contasAtrasadasDaConta,
  DIAS_CONTA_ATRASADA,
  avisosDeContasDaConta,
  PREFIXO_FINANCAS,
  vacinasDaFamilia,
  lembretesDeVacinas,
  vacinasDoSino,
  configVacinasDaConta,
  PREFIXO_VACINAS,
  contasDoSino,
} from '../utils/lembretes';
import { ufDoMembro } from '../utils/vacinas';
import { useAuth } from '../auth/useAuth';
import { normalizarParaISO } from '../utils/formatarData';
import { ouvirMudancas, ouvirToques, lembrarDeNovo, ACAO_TOMEI, ACAO_ADIAR, ACAO_PAGUEI, ACAO_FEITO, ACAO_MAIS, ACAO_META, ACAO_CONSEGUI, ACAO_QUEBREI, ACAO_COMECEI } from '../services/notificacoes';
import { navigationRef } from '../navigation/navigationRef';

// Lembretes do app (1.22.0; contexto desde a 1.22.1). Montado uma vez no
// App.js com a conta aberta, é o ÚNICO dono das consultas/membros fora das
// telas da Saúde:
//   - mantém os avisos agendados no celular (useAgendaDeLembretes): consultas
//     e exames e, desde a 1.22.4, contas a pagar (useProximosEventos — a
//     mesma busca da Central de Avisos e do card de Finanças);
//   - abre a consulta quando a pessoa toca num aviso;
//   - entrega ao sino (CabecalhoUsuario) e à Central de Avisos as consultas
//     de hoje e de amanhã — `useLembretes()`; ninguém busca de novo.
// 1.22.5: vacinas da família (avisos no celular + cards no sino).
// 1.23.2: contas atrasadas (avisos no celular) e as dos 2 meses anteriores na
// seção "Vencidos" da Central (`vencidosAnteriores`).
// 1.24.0: hábitos — o aviso de cada um no horário dele e o resumo do fim do
// dia; os botões "Feito" / "+1" / "Fiz a meta" marcam o dia do aviso.
const VAZIO = { vencidosAnteriores: [], contasNoSino: [], saudeHoje: [], saudeAmanha: [], vacinasPessoas: [], vacinasParticulares: [], remediosPessoas: [], dispensarParticular: () => {} };
const LembretesContext = createContext(VAZIO);

export const useLembretes = () => useContext(LembretesContext);

// Ao abrir pelo aviso com o app fechado, a navegação ainda está montando:
// tenta por até ~5 s.
function abrirQuandoPronto(abrir, tentativas = 25) {
  if (navigationRef.isReady()) abrir();
  else if (tentativas > 0) setTimeout(() => abrirQuandoPronto(abrir, tentativas - 1), 200);
}

const diaISO = (somarDias = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + somarDias);
  return normalizarParaISO(d);
};

export function LembretesProvider({ children }) {
  const { itens, loading } = useConsultasExames();
  const { membros, loading: carregandoMembros } = useMembros();
  const carregado = !loading && !carregandoMembros;

  // Refaz quando a chave/permissão muda e quando o app volta para a frente
  // (também troca o "hoje" do sino depois da meia-noite).
  const [vez, setVez] = useState(0);
  useEffect(() => {
    const deixarDeOuvir = ouvirMudancas(() => setVez((v) => v + 1));
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') setVez((v) => v + 1);
    });
    return () => {
      deixarDeOuvir();
      app.remove();
    };
  }, []);

  // Horários dos avisos (1.22.2): os da conta, ou o padrão.
  const { profile, atualizarPerfil } = useAuth();
  const avisos = useMemo(() => avisosDaConta(profile?.lembretesSaude), [profile?.lembretesSaude]);

  const lembretesSaude = useMemo(
    () => (carregado ? lembretesDaSaude(itens, membros, new Date(), avisos) : null),
    [carregado, itens, membros, vez, avisos]
  );
  useAgendaDeLembretes(PREFIXO_SAUDE, lembretesSaude);

  // Contas a pagar (1.22.4): de hoje até o fim do mês seguinte.
  // Contas atrasadas (1.23.2): as vencidas do mês atual + as dos 2 meses
  // anteriores (até 60 dias) + as que ainda vão vencer (o aviso do dia
  // seguinte fica agendado). Mesmo prefixo: uma lista só.
  const { vencidos, venceHoje, proximosDias, loading: carregandoContas, toggleStatus } = useProximosEventos(62);
  const { vencidosAnteriores, loading: carregandoAnteriores } = useVencidosAnteriores(DIAS_CONTA_ATRASADA);
  const avisosContas = useMemo(() => avisosDeContasDaConta(profile?.lembretesContas), [profile?.lembretesContas]);
  const atrasadasCada = contasAtrasadasDaConta(profile?.lembretesContasAtrasadas);
  const lembretesContas = useMemo(() => {
    if (carregandoContas || carregandoAnteriores) return null;
    const agora = new Date();
    const futuras = [...venceHoje, ...proximosDias];
    return [
      ...lembretesDeContas(futuras, agora, avisosContas),
      ...lembretesDeContasAtrasadas([...vencidosAnteriores, ...vencidos, ...futuras], agora, atrasadasCada, avisosContas),
    ];
  }, [carregandoContas, carregandoAnteriores, vencidos, venceHoje, proximosDias, vencidosAnteriores, avisosContas, atrasadasCada, vez]);
  useAgendaDeLembretes(PREFIXO_FINANCAS, lembretesContas);

  // "Paguei" no aviso de uma conta (1.23.7): acha a conta nas listas atuais e
  // marca como paga (o mesmo toggleStatus da Central) — só se ainda não paga.
  const contasAtuais = useRef([]);
  contasAtuais.current = carregandoContas || carregandoAnteriores ? [] : [...vencidosAnteriores, ...vencidos, ...venceHoje, ...proximosDias];
  const pagarRef = useRef(null);
  pagarRef.current = (conta) => {
    const evento = contasAtuais.current.find((e) => e.tipo === conta.tipo && e.itemOriginal?.id === conta.id);
    if (!evento) return false;
    if (!evento.pago) Promise.resolve(toggleStatus(evento)).catch((e) => console.warn('Conta não marcada pelo aviso:', e?.message));
    return true;
  };

  // Vacinas (1.22.5): a família toda, com o estado de cada um. Sem passar as
  // fichas ao useGestacoes — a cópia da gestação antiga fica com as telas.
  const { registros, loading: carregandoVacinas } = useVacinas();
  const { fichas, loading: carregandoFichas } = useFichasSaude();
  const { gestacoes, ativaDe, loading: carregandoGestacoes } = useGestacoes();
  const vacinasCarregadas = carregado && !carregandoVacinas && !carregandoFichas && !carregandoGestacoes;
  const familiaVacinas = useMemo(() => {
    if (!vacinasCarregadas) return null;
    const pessoas = membros.map((m) => {
      const ficha = fichas.find((f) => f.id === m.id) || null;
      return {
        membro: m,
        nascimento: m.dataNascimento || null,
        registro: registros.find((r) => r.id === m.id) || null,
        gestacao: ativaDe(m.id, ficha),
        uf: ufDoMembro(profile?.uf, ficha),
      };
    });
    return vacinasDaFamilia(pessoas, diaISO(0));
  }, [vacinasCarregadas, membros, fichas, registros, gestacoes, profile?.uf, vez]);
  const configVacinas = useMemo(() => configVacinasDaConta(profile?.lembretesVacinas), [profile?.lembretesVacinas]);
  const lembretesVacinas = useMemo(
    () => (familiaVacinas ? lembretesDeVacinas(familiaVacinas, new Date(), configVacinas) : null),
    [familiaVacinas, configVacinas]
  );
  useAgendaDeLembretes(PREFIXO_VACINAS, lembretesVacinas);

  // Remédios (1.23.0): aviso de cada dose + segundo aviso; "Tomei" no aviso.
  const { remedios, loading: carregandoRemedios, atualizarRemedio } = useRemedios();
  const lembretesRemedios = useMemo(
    () => (carregado && !carregandoRemedios ? lembretesDeRemedios(remedios, membros, new Date()) : null),
    [carregado, carregandoRemedios, remedios, membros, vez]
  );
  useAgendaDeLembretes(PREFIXO_REMEDIOS, lembretesRemedios);
  // O toque chega por um ouvinte criado uma vez: lê sempre a lista atual.
  const remediosAtuais = useRef(remedios);
  remediosAtuais.current = remedios;
  const marcarTomeiDoAviso = (dados, notificacao) => {
    const r = remediosAtuais.current.find((x) => x.id === dados.remedioId);
    if (!r) return;
    const agora = new Date();
    const entregue = notificacao?.date ? new Date(notificacao.date) : agora;
    const chave = chaveDaNotificacao(dados, entregue);
    atualizarRemedio(r.id, { tomadas: comMarca(r, chave, { em: paraDataHora(agora) }, agora) }).catch((e) =>
      console.warn('Dose não marcada pelo aviso:', e?.message)
    );
  };
  const marcarRef = useRef(marcarTomeiDoAviso);
  marcarRef.current = marcarTomeiDoAviso;

  // Hábitos (1.24.0): avisos de hoje e dos próximos 2 dias + resumo do fim do dia.
  const { habitos, loading: carregandoHabitos, atualizarHabito } = useHabitos();
  const configHabitos = useMemo(() => configHabitosDaConta(profile?.lembretesHabitos), [profile?.lembretesHabitos]);
  const lembretesHabitos = useMemo(
    () => (carregandoHabitos ? null : lembretesDeHabitos(habitos, new Date(), configHabitos)),
    [carregandoHabitos, habitos, configHabitos, vez]
  );
  useAgendaDeLembretes(PREFIXO_HABITOS, lembretesHabitos);
  const habitosAtuais = useRef(habitos);
  habitosAtuais.current = habitos;
  // Botão do aviso: marca o dia do aviso (não o de hoje, se tocou depois).
  const marcarHabitoDoAviso = (dados, botao) => {
    const h = habitosAtuais.current.find((x) => x.id === dados.habitoId);
    if (!h) return false;
    const registros = registrosDoBotao(h, dados.dia || isoDe(new Date()), botao);
    if (registros) atualizarHabito(h.id, { registros }).catch((e) => console.warn('Hábito não marcado pelo aviso:', e?.message));
    return true;
  };
  const marcarHabitoRef = useRef(marcarHabitoDoAviso);
  marcarHabitoRef.current = marcarHabitoDoAviso;

  useEffect(
    () =>
      ouvirToques((dados, acao, notificacao) => {
        if (dados.modulo === 'remedios') {
          if (acao === ACAO_ADIAR) {
            lembrarDeNovo(notificacao);
            return;
          }
          // A lista pode ainda estar carregando (app fechado): tenta por ~5 s.
          if (acao === ACAO_TOMEI) {
            const tentar = (n) =>
              remediosAtuais.current.some((x) => x.id === dados.remedioId)
                ? marcarRef.current(dados, notificacao)
                : n > 0 && setTimeout(() => tentar(n - 1), 200);
            tentar(25);
          }
          abrirQuandoPronto(() =>
            navigationRef.navigate('MembroSaude', { membroId: dados.membroId, aba: 'remedios' })
          );
          return;
        }
        if (dados.modulo === 'habitos') {
          const botao = { [ACAO_FEITO]: 'feito', [ACAO_MAIS]: 'mais', [ACAO_META]: 'meta', [ACAO_CONSEGUI]: 'consegui', [ACAO_QUEBREI]: 'quebrei', [ACAO_COMECEI]: 'comecei' }[acao];
          if (botao && dados.habitoId) {
            // A lista pode ainda estar carregando (app fechado): tenta por ~5 s.
            const tentar = (n) => !marcarHabitoRef.current(dados, botao) && n > 0 && setTimeout(() => tentar(n - 1), 200);
            tentar(25);
          }
          abrirQuandoPronto(() =>
            dados.habitoId && (dados.tela === 'jejum' || botao === 'comecei')
              ? navigationRef.navigate('Jejum', { habitoId: dados.habitoId })
              : dados.habitoId && !botao
                ? navigationRef.navigate('Habito', { habitoId: dados.habitoId })
                : navigationRef.navigate('Habitos')
          );
          return;
        }
        if (acao === ACAO_PAGUEI && dados.modulo === 'financas' && dados.conta) {
          // As contas podem ainda estar carregando (app fechado): tenta por ~10 s.
          const tentar = (n) => !pagarRef.current(dados.conta) && n > 0 && setTimeout(() => tentar(n - 1), 400);
          tentar(25);
          abrirQuandoPronto(() => navigationRef.navigate('CentralAvisos'));
          return;
        }
        if (acao) return;
        if (dados.modulo === 'vacinas') {
          abrirQuandoPronto(() =>
            dados.membroId
              ? navigationRef.navigate('MembroSaude', { membroId: dados.membroId, aba: 'vacinas' })
              : navigationRef.navigate('CentralAvisos')
          );
          return;
        }
        if (dados.modulo === 'financas') {
          abrirQuandoPronto(() => navigationRef.navigate('CentralAvisos'));
          return;
        }
        if (dados.modulo !== 'saude' || !dados.membroId) return;
        abrirQuandoPronto(() =>
          navigationRef.navigate('MembroSaude', { membroId: dados.membroId, abrirItemId: dados.itemId })
        );
      }),
    []
  );

  // Particular vista (1.22.5): "Ok, entendi" guarda na conta e não volta.
  const vistas = profile?.vacinasVistas;
  const dispensarParticular = (chaves) =>
    atualizarPerfil({ vacinasVistas: [...new Set([...(vistas || []), ...chaves])] }).catch((e) =>
      console.warn('Vacina vista não gravada:', e?.message)
    );

  // Número do sino (1.23.7): contas não pagas vencidas ou que vencem hoje.
  const contasNoSino = useMemo(
    () =>
      carregandoContas || carregandoAnteriores
        ? []
        : contasDoSino([...vencidosAnteriores, ...vencidos, ...venceHoje], normalizarParaISO(new Date())),
    [carregandoContas, carregandoAnteriores, vencidosAnteriores, vencidos, venceHoje, vez]
  );

  const valor = useMemo(() => {
    if (!carregado) return { ...VAZIO, vencidosAnteriores, contasNoSino };
    const { hoje, amanha } = consultasDoSino(itens, membros, diaISO(0), diaISO(1));
    const sino = familiaVacinas ? vacinasDoSino(familiaVacinas, diaISO(0), vistas) : { pessoas: [], particulares: [] };
    return {
      vencidosAnteriores,
      contasNoSino,
      saudeHoje: hoje,
      saudeAmanha: amanha,
      vacinasPessoas: sino.pessoas,
      vacinasParticulares: sino.particulares,
      // 1.23.6: doses dos últimos 7 dias sem marcar, por pessoa (não contam no sino).
      remediosPessoas: carregandoRemedios ? [] : remediosDoSino(remedios, membros, new Date()),
      dispensarParticular,
    };
  }, [carregado, itens, membros, vez, familiaVacinas, vistas, vencidosAnteriores, contasNoSino, remedios, carregandoRemedios]);

  return <LembretesContext.Provider value={valor}>{children}</LembretesContext.Provider>;
}
