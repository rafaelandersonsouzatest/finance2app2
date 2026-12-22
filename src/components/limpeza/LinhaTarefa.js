import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { textoUltimaVez, textoProxima, diasParaProxima, textoFrequencia } from '../../utils/limpeza';

// Uma tarefa da Limpeza (lista do cômodo/Casa toda e aba Hoje): o círculo de
// feito (toque = hoje; segurar = escolher o dia), a última vez e, se tiver
// agenda, a próxima (vermelho atrasada, amarelo hoje). `onde`: nome do cômodo
// (aba Hoje). Com `aoExcluir`, arrastar para a esquerda mostra a lixeira.
export default function LinhaTarefa({ tarefa, hoje, onde, aoAlternar, aoSegurar, aoTocar, aoExcluir }) {
  const feitaHoje = tarefa.ultimaVez === hoje;
  const proxima = textoProxima(tarefa, hoje);
  const dias = diasParaProxima(tarefa, hoje);
  let estiloProxima = null;
  if (dias !== null && dias < 0) estiloProxima = globalStyles.textExpense;
  else if (dias === 0) estiloProxima = globalStyles.textPending;
  const repeticao = textoFrequencia(tarefa.frequencia);

  const linha = (
    <TouchableOpacity style={globalStyles.listItem} onPress={aoTocar}>
      <View style={globalStyles.listItemContent}>
        <TouchableOpacity
          onPress={aoAlternar}
          onLongPress={aoSegurar}
          delayLongPress={350}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={{ marginRight: 12 }}
          accessibilityLabel={feitaHoje ? `Desfazer: ${tarefa.nome}` : `Marcar como feito: ${tarefa.nome}`}
          accessibilityHint="Segure para escolher o dia em que foi feito ou desmarcar"
        >
          <MaterialCommunityIcons
            name={feitaHoje ? 'check-circle' : 'checkbox-blank-circle-outline'}
            size={26}
            color={feitaHoje ? colors.balance : colors.textSecondary}
          />
        </TouchableOpacity>
        <View style={globalStyles.listItemInfo}>
          <Text style={globalStyles.listItemTitle}>{tarefa.nome}</Text>
          <Text style={[globalStyles.listItemSubtitle, feitaHoje && globalStyles.textPositive]}>
            {onde ? `${onde} · ` : ''}
            {textoUltimaVez(tarefa.ultimaVez, hoje)}
          </Text>
          {!!(proxima || repeticao) && (
            <Text style={[globalStyles.listItemSubtitle, estiloProxima]}>
              {[proxima && `Próxima: ${proxima}`, repeticao].filter(Boolean).join(' · ')}
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (!aoExcluir) return linha;
  return (
    // Arrastar para a esquerda mostra o botão de excluir.
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={() => (
        <TouchableOpacity
          style={[
            globalStyles.mercadoArrastarExcluir,
            { width: 76, marginLeft: 8, marginTop: 2, marginRight: 2, marginBottom: 10, justifyContent: 'center', alignItems: 'center' },
          ]}
          onPress={aoExcluir}
          accessibilityLabel={`Excluir ${tarefa.nome}`}
        >
          <MaterialCommunityIcons name="trash-can-outline" size={24} color={colors.textOnColor} />
        </TouchableOpacity>
      )}
    >
      {linha}
    </ReanimatedSwipeable>
  );
}
