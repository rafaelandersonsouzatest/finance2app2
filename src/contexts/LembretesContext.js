import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useConsultasExames } from '../hooks/useConsultasExames';
import { useMembros } from '../hooks/useMembros';
import { useAgendaDeLembretes } from '../hooks/useAgendaDeLembretes';
import { useProximosEventos } from '../hooks/useEventosFinanceiros';
import {
  consultasDoSino,
  avisosDaConta,
  lembretesDaSaude,
  PREFIXO_SAUDE,
  lembretesDeContas,
  avisosDeContasDaConta,
  PREFIXO_FINANCAS,
} from '../utils/lembretes';
import { useAuth } from '../auth/useAuth';
import { normalizarParaISO } from '../utils/formatarData';
import { ouvirMudancas, ouvirToques } from '../services/notificacoes';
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
const LembretesContext = createContext({ saudeHoje: [], saudeAmanha: [] });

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
  const { profile } = useAuth();
  const avisos = useMemo(() => avisosDaConta(profile?.lembretesSaude), [profile?.lembretesSaude]);

  const lembretesSaude = useMemo(
    () => (carregado ? lembretesDaSaude(itens, membros, new Date(), avisos) : null),
    [carregado, itens, membros, vez, avisos]
  );
  useAgendaDeLembretes(PREFIXO_SAUDE, lembretesSaude);

  // Contas a pagar (1.22.4): de hoje até o fim do mês seguinte.
  const { venceHoje, proximosDias, loading: carregandoContas } = useProximosEventos(62);
  const avisosContas = useMemo(() => avisosDeContasDaConta(profile?.lembretesContas), [profile?.lembretesContas]);
  const lembretesContas = useMemo(
    () => (carregandoContas ? null : lembretesDeContas([...venceHoje, ...proximosDias], new Date(), avisosContas)),
    [carregandoContas, venceHoje, proximosDias, avisosContas, vez]
  );
  useAgendaDeLembretes(PREFIXO_FINANCAS, lembretesContas);

  useEffect(
    () =>
      ouvirToques((dados) => {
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

  const valor = useMemo(() => {
    if (!carregado) return { saudeHoje: [], saudeAmanha: [] };
    const { hoje, amanha } = consultasDoSino(itens, membros, diaISO(0), diaISO(1));
    return { saudeHoje: hoje, saudeAmanha: amanha };
  }, [carregado, itens, membros, vez]);

  return <LembretesContext.Provider value={valor}>{children}</LembretesContext.Provider>;
}
