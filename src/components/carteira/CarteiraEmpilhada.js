import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';

// Carteira empilhada (2026-10-23, referência do usuário): os cartões de trás
// aparecem sobrepostos, só a faixa de cima (bandeira, nome e dígitos), mais
// apagados e mais estreitos em degraus; o da frente aparece inteiro, com borda
// na cor do app. Usada em Cartões → Por cartão e em Gerenciar cartões.
//
// Cada cartão é SEMPRE a mesma peça, posicionada pela ordem na pilha; ao tocar
// numa faixa, os cartões DESLIZAM para as posições novas (o tocado desce para
// a frente alargando, o da frente sobe para a pilha estreitando) — antes um
// sumia e outro aparecia, parecia só uma troca (usuário, 2026-10-23).
//   - itens: [{ chave, ... }]
//   - chaveInicial: cartão que começa na frente (quem chama decide: em Por
//     cartão, o mais usado no mês)
//   - renderCartao(item, { naFrente, atras, selecionado, trazerParaFrente }):
//     desenha o cartão (com o que a tela precisar); quando `atras`, o toque
//     deve chamar `trazerParaFrente`
//   - alturaExtra: o que o cartão da frente ocupa além do desenho (ex.: os
//     botões Arquivar/Excluir de Gerenciar cartões)
const ALTURA_CARTAO = 180;
const FAIXA_VISIVEL = 58;
const ESTREITAR_POR_NIVEL = 6;
const ESTREITAR_MAXIMO = 18;
const ANIMACAO = { duration: 380, easing: Easing.out(Easing.cubic) };

function ItemCarteira({ posicao, total, children }) {
  const naFrente = posicao === total - 1;
  const alvoTopo = posicao * FAIXA_VISIVEL;
  const alvoMargem = naFrente ? 0 : Math.min((total - 1 - posicao) * ESTREITAR_POR_NIVEL, ESTREITAR_MAXIMO);

  const topo = useSharedValue(alvoTopo);
  const margem = useSharedValue(alvoMargem);

  useEffect(() => {
    topo.value = withTiming(alvoTopo, ANIMACAO);
    margem.value = withTiming(alvoMargem, ANIMACAO);
  }, [alvoTopo, alvoMargem]);

  const estiloAnimado = useAnimatedStyle(() => ({
    position: 'absolute',
    top: topo.value,
    left: margem.value,
    right: margem.value,
  }));

  return <Animated.View style={estiloAnimado}>{children}</Animated.View>;
}

export default function CarteiraEmpilhada({ itens, chaveInicial, renderCartao, alturaExtra = 16 }) {
  const [escolhida, setEscolhida] = useState(null);

  if (!itens.length) return null;

  // Toque do usuário manda; sem toque (ou cartão que sumiu da lista), vale a
  // chave inicial; sem ela, o primeiro.
  const chaveFrente = [escolhida, chaveInicial].find((c) => c && itens.some((i) => i.chave === c)) || itens[0].chave;
  // Ordem na pilha: os de trás na ordem da lista, o da frente por último (em
  // cima de todos — desenhado depois).
  const ordem = [...itens.filter((i) => i.chave !== chaveFrente), itens.find((i) => i.chave === chaveFrente)];
  const total = ordem.length;

  return (
    <View style={{ height: (total - 1) * FAIXA_VISIVEL + ALTURA_CARTAO + alturaExtra }}>
      {ordem.map((item, posicao) => {
        const naFrente = posicao === total - 1;
        return (
          <ItemCarteira key={item.chave} posicao={posicao} total={total}>
            {renderCartao(item, {
              naFrente,
              atras: !naFrente,
              selecionado: naFrente && total > 1,
              trazerParaFrente: () => setEscolhida(item.chave),
            })}
          </ItemCarteira>
        );
      })}
    </View>
  );
}
