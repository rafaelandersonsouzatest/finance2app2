import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';

function escurecerCor(hex, fator = 0.35) {
  if (typeof hex !== 'string') return colors.cardFallback;
  const limpo = hex.replace('#', '');
  const normalizado =
    limpo.length === 3 ? limpo.split('').map((c) => c + c).join('') : limpo;
  const bigint = parseInt(normalizado, 16);
  if (isNaN(bigint) || normalizado.length !== 6) return hex;

  const r = Math.max(0, Math.floor(((bigint >> 16) & 255) * (1 - fator)));
  const g = Math.max(0, Math.floor(((bigint >> 8) & 255) * (1 - fator)));
  const b = Math.max(0, Math.floor((bigint & 255) * (1 - fator)));
  return `rgb(${r}, ${g}, ${b})`;
}

// Logo da bandeira escolhida no cadastro, desenhado com texto/formas (não as
// imagens oficiais das marcas). Sem bandeira (cartões antigos) ou "outra":
// ícone genérico de cartão.
function Bandeira({ bandeira }) {
  if (bandeira === 'mastercard') {
    return (
      <View style={globalStyles.row}>
        <View style={[globalStyles.bandeiraCirculo, globalStyles.bandeiraMastercardVermelho]} />
        <View style={[globalStyles.bandeiraCirculo, globalStyles.bandeiraMastercardLaranja]} />
      </View>
    );
  }
  const textos = { visa: 'VISA', elo: 'elo', amex: 'AMEX', hipercard: 'Hipercard' };
  if (textos[bandeira]) {
    return (
      <Text style={[globalStyles.bandeiraTexto, bandeira === 'visa' && globalStyles.bandeiraTextoVisa]}>
        {textos[bandeira]}
      </Text>
    );
  }
  return <MaterialCommunityIcons name="credit-card-wireless-outline" size={24} color={colors.textOnColor} />;
}

// Desenho do cartão de crédito (2026-10-21, inspirado numa referência do
// usuário): bandeira e "•••• 1234" no topo; valor em destaque no meio; nome e
// vencimento embaixo. O fundo é o degradê na cor escolhida pelo usuário.
//   - destaque: { rotulo, valor } já formatados por quem chama — "Fatura do
//     mês" (Cartões → Por cartão, escolha de cartão no formulário) ou
//     "Limite" (Gerenciar cartões, prévia do cadastro);
//   - resumoMes: linha pequena opcional ("3 compras este mês");
//   - etiqueta: selo opcional ("Não cadastrado"); arquivado mostra "Arquivado";
//   - nomeNoTopo: nome também na faixa de cima — na carteira empilhada só essa
//     faixa aparece dos cartões de trás (cartão antigo pode não ter bandeira
//     nem dígitos para identificar);
//   - atras: cartão de trás na carteira empilhada — fica um pouco mais escuro;
//   - selecionado: cartão da frente na carteira — borda na cor do app.
export default function CartaoVisual({ cartao, tamanho = 'normal', onPress, arquivado = false, destaque, resumoMes, etiqueta, nomeNoTopo = false, atras = false, selecionado = false }) {
  const compacto = tamanho === 'compacto';
  const cor = cartao?.cor || colors.primary;
  const digitos = `•••• ${cartao?.ultimos4Digitos || '••••'}`;

  const conteudo = (
    <LinearGradient
      colors={[cor, escurecerCor(cor)]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        globalStyles.cartaoVisual,
        compacto ? globalStyles.cartaoVisualCompacto : globalStyles.cartaoVisualNormal,
        arquivado && globalStyles.cartaoVisualArquivado,
        selecionado && globalStyles.cartaoVisualSelecionado,
      ]}
    >
      <View style={[globalStyles.rowBetween, globalStyles.alignCenter]}>
        <Bandeira bandeira={cartao?.bandeira} />
        {nomeNoTopo && (
          <Text style={globalStyles.cartaoVisualNomeTopo} numberOfLines={1}>
            {cartao?.nome || 'Cartão'}
          </Text>
        )}
        <Text style={globalStyles.cartaoVisualDigitos}>{digitos}</Text>
      </View>

      {!compacto && (
        <View>
          {!!destaque && (
            <>
              <Text style={globalStyles.cartaoVisualRotulo}>{destaque.rotulo}</Text>
              <Text style={globalStyles.cartaoVisualValor} numberOfLines={1}>
                {destaque.valor}
              </Text>
            </>
          )}
          {!!resumoMes && <Text style={globalStyles.cartaoVisualResumo}>{resumoMes}</Text>}
        </View>
      )}

      <View style={[globalStyles.rowBetween, { alignItems: 'flex-end' }]}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text style={[globalStyles.cartaoVisualNome, compacto && globalStyles.cartaoVisualNomeCompacto]} numberOfLines={1}>
            {cartao?.nome || 'Cartão'}
          </Text>
          {!!cartao?.banco && !compacto && (
            <Text style={globalStyles.cartaoVisualBanco} numberOfLines={1}>
              {cartao.banco}
            </Text>
          )}
        </View>
        {compacto && !!destaque ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={globalStyles.cartaoVisualRotulo}>{destaque.rotulo}</Text>
            <Text style={globalStyles.cartaoVisualValorCompacto}>{destaque.valor}</Text>
          </View>
        ) : (
          !!cartao?.diaVencimento && (
            <Text style={globalStyles.cartaoVisualVencimento}>Vence dia {cartao.diaVencimento}</Text>
          )
        )}
      </View>

      {/* Véu POR CIMA de tudo (texto incluso): o cartão de trás fica
          esmaecido por inteiro — por baixo do texto, só o fundo escurecia e
          não parecia "apagado" (usuário, 2026-10-23). */}
      {atras && <View style={globalStyles.cartaoVisualVeuAtras} pointerEvents="none" />}

      {(arquivado || !!etiqueta) && (
        <View style={globalStyles.cartaoVisualSelo}>
          <Text style={globalStyles.cartaoVisualSeloTexto}>{arquivado ? 'Arquivado' : etiqueta}</Text>
        </View>
      )}
    </LinearGradient>
  );

  if (!onPress) return conteudo;

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress}>
      {conteudo}
    </TouchableOpacity>
  );
}
