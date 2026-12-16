import { useEffect } from 'react';
import { agendarLembretes, apagarLembretes } from '../services/notificacoes';

// Mantém os avisos do celular de um módulo (prefixo 'saude:', 'financas:')
// iguais à lista calculada (utils/lembretes.js). Usado só pelo
// LembretesContext. `lembretes` null = ainda carregando (não mexe em nada).
// Era useLembretesSaude (1.22.0); genérico desde a 1.22.4 (contas).
export function useAgendaDeLembretes(prefixo, lembretes) {
  useEffect(() => {
    if (lembretes) agendarLembretes(prefixo, lembretes);
  }, [prefixo, lembretes]);

  // Saiu da conta: os avisos dela saem do celular.
  useEffect(() => () => apagarLembretes(prefixo), [prefixo]);
}
