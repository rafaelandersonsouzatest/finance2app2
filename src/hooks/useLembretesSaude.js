import { useEffect, useMemo } from 'react';
import { lembretesDaSaude, PREFIXO_SAUDE } from '../utils/lembretes';
import { agendarLembretes, apagarLembretes } from '../services/notificacoes';

// Lembretes da Saúde (1.22.0): mantém os avisos do celular iguais às consultas
// e exames. Usado só pelo LembretesContext (dono das consultas e membros no
// nível do app — "um dono, vários apresentadores"). `vez` muda quando a chave
// ou a permissão muda e quando o app volta para a frente: a lista é refeita
// (repõe os que passaram do limite de 60 e tira os que já foram).
// `itens` null = ainda carregando (não mexe em nada). `avisos`: horários da
// conta (1.22.2, utils/lembretes.js avisosDaConta).
export function useLembretesSaude(itens, membros, vez, avisos) {
  const lembretes = useMemo(
    () => (itens ? lembretesDaSaude(itens, membros, new Date(), avisos) : null),
    [itens, membros, vez, avisos]
  );

  useEffect(() => {
    if (lembretes) agendarLembretes(PREFIXO_SAUDE, lembretes);
  }, [lembretes]);

  // Saiu da conta: os avisos dela saem do celular.
  useEffect(() => () => apagarLembretes(PREFIXO_SAUDE), []);
}
