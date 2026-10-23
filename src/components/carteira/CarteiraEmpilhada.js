import { useState } from 'react';
import { View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { globalStyles } from '../../styles/globalStyles';
import CartaoVisual from '../CartaoVisual';

// Carteira empilhada (2026-10-23, referência do usuário): os cartões de trás
// aparecem sobrepostos, só a faixa de cima (bandeira, nome e dígitos); o da
// frente aparece inteiro. Tocar numa faixa traz aquele cartão para a frente,
// com animação (LinearTransition do react-native-reanimated, já instalado).
// Usada em Cartões → Por cartão e em Gerenciar cartões.
//   - itens: [{ chave, cartao, arquivado? }]
//   - chaveInicial: cartão que começa na frente (quem chama decide: em Por
//     cartão, o mais usado no mês)
//   - renderFrente(item, { selecionado }): o cartão da frente completo (com o
//     que mais a tela precisar: detalhes ao tocar, botões de arquivar/excluir…);
//     `selecionado` (há cartões atrás) pede a borda de destaque no desenho.
const TRANSICAO = LinearTransition.duration(250);

// Cada cartão de trás fica um pouco mais estreito que o da frente dele (em
// degraus, até um limite) — profundidade de pilha de verdade (2026-10-23).
const ESTREITAR_POR_NIVEL = 6;
const ESTREITAR_MAXIMO = 18;

export default function CarteiraEmpilhada({ itens, chaveInicial, renderFrente }) {
  const [escolhida, setEscolhida] = useState(null);

  if (!itens.length) return null;

  // Toque do usuário manda; sem toque (ou cartão que sumiu da lista), vale a
  // chave inicial; sem ela, o primeiro.
  const chaveFrente = [escolhida, chaveInicial].find((c) => c && itens.some((i) => i.chave === c)) || itens[0].chave;
  const frente = itens.find((i) => i.chave === chaveFrente);
  const tras = itens.filter((i) => i.chave !== chaveFrente);

  return (
    <View>
      {tras.map((item, i) => (
        <Animated.View
          key={item.chave}
          layout={TRANSICAO}
          style={[
            globalStyles.carteiraFaixa,
            { marginHorizontal: Math.min((tras.length - i) * ESTREITAR_POR_NIVEL, ESTREITAR_MAXIMO) },
          ]}
        >
          <CartaoVisual
            cartao={item.cartao}
            arquivado={item.arquivado}
            nomeNoTopo
            atras
            onPress={() => setEscolhida(item.chave)}
          />
        </Animated.View>
      ))}
      <Animated.View key={frente.chave} layout={TRANSICAO}>
        {renderFrente(frente, { selecionado: tras.length > 0 })}
      </Animated.View>
    </View>
  );
}
