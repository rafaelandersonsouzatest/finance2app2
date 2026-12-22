import OrdemArrastavelModal from '../OrdemArrastavelModal';
import { secoesOrdenadas } from '../../utils/mercado';

// Ordem dos corredores de uma lista do Mercado (a janela de arrastar é a
// OrdemArrastavelModal, compartilhada com os Hábitos desde a 1.24.0).
export default function OrdemSecoesModal({ visivel, ordem, aoMudar, aoFechar, onDismiss }) {
  return (
    <OrdemArrastavelModal
      visivel={visivel}
      titulo="Ordem dos corredores"
      texto="Segure o ☰ e arraste cada seção para a ordem em que você anda no mercado."
      itens={secoesOrdenadas(ordem || [])}
      aoMudar={aoMudar}
      aoFechar={aoFechar}
      onDismiss={onDismiss}
    />
  );
}
