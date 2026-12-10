import { getBasePath } from '../utils/firestorePaths';
import { useColecaoDoUsuario } from './useColecaoDoUsuario';

// Avisos guardados para rever depois (1.21.5): users/{uid}/avisos — um
// documento por aviso, com `tipo`. Hoje: 'cartaoCorrigido' e 'cartaoConferir'
// (correção das parcelas de cartão, utils/corrigirVencimentosCartao.js). A
// Central de Avisos lista e o sino conta; "Entendi"/"Deixar como está" apaga.
// Serve para outros avisos no futuro (novo `tipo` + como mostrar).
export const caminhoAvisos = (user) => `${getBasePath(user)}/avisos`;

export const useAvisos = () => {
  const { documentos, loading, excluir } = useColecaoDoUsuario(caminhoAvisos, 'avisos');
  return { avisos: documentos, loading, excluirAviso: excluir };
};
