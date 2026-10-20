import { useEffect } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';

// Atalhos rápidos da tela inicial ("+ Gasto", "+ Entrada", "+ Compra"):
// InicioScreen navega para a aba com `params.abrirCriacao` ('gasto' |
// 'entrada' | 'cartao') e a própria tela de Finanças abre o formulário de
// sempre — ela continua sendo a única dona da criação (ARQUITETURA.md seção
// 19); a tela inicial só pede.
//
// Espera a troca de tela terminar antes de abrir o formulário (no iPhone,
// abrir um modal durante a animação de navegação pode deixar uma camada
// presa — ver a regra de modais do CLAUDE.md) e limpa o pedido depois, para
// não reabrir ao voltar para a aba.
export function useAtalhoCriacao(aoAbrir) {
  const route = useRoute();
  const navigation = useNavigation();
  const pedido = route.params?.abrirCriacao;

  useEffect(() => {
    if (!pedido) return undefined;
    const timer = setTimeout(() => {
      aoAbrir(pedido);
      navigation.setParams({ abrirCriacao: undefined, em: undefined });
    }, 400);
    return () => clearTimeout(timer);
    // `em` (instante do pedido) faz o mesmo atalho funcionar duas vezes seguidas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido, route.params?.em]);
}
