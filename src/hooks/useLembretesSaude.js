import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useConsultasExames } from './useConsultasExames';
import { useMembros } from './useMembros';
import { lembretesDaSaude, PREFIXO_SAUDE } from '../utils/lembretes';
import { agendarLembretes, apagarLembretes, ouvirMudancas } from '../services/notificacoes';

// Lembretes da Saúde (1.22.0): mantém os avisos do celular iguais às consultas
// e exames. Usado só pelo components/Lembretes.js, montado uma vez com a
// conta aberta — assim uma consulta marcada em outro celular também avisa.
// Refaz a lista quando: as consultas/membros mudam, a chave ou a permissão
// muda, e quando o app volta para a frente (repõe os que passaram do limite
// de 60 e tira os que já foram).
export function useLembretesSaude() {
  const { itens, loading } = useConsultasExames();
  const { membros, loading: carregandoMembros } = useMembros();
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

  const carregado = !loading && !carregandoMembros;
  const lembretes = useMemo(
    () => (carregado ? lembretesDaSaude(itens, membros, new Date()) : null),
    [carregado, itens, membros, vez]
  );

  useEffect(() => {
    if (lembretes) agendarLembretes(PREFIXO_SAUDE, lembretes);
  }, [lembretes]);

  // Saiu da conta: os avisos dela saem do celular.
  useEffect(() => () => apagarLembretes(PREFIXO_SAUDE), []);
}
