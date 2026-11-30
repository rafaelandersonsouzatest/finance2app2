import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarBRL } from '../../utils/formatarValor';
import { tipoSaude, textoQuando, ATENDIMENTOS, tarefasPendentes, textoDosExames, jaPassou } from '../../utils/saude';

// Uma consulta ou exame numa lista da Saúde. `nomeMembro`: mostrado na tela
// Saúde (lista de todos); na tela do membro, não.
// 1.20.19 (pedido do usuário): o que já passou fica apagado (sem sombra, ícone
// e título cinza, check), para não parecer algo a fazer; o que precisa agendar
// tem o ícone de calendário com "?" em laranja.
export default function LinhaConsultaExame({ item, hoje, nomeMembro, aoTocar }) {
  const tipo = tipoSaude(item.tipo);
  const passou = jaPassou(item, hoje);
  const icone = passou
    ? { nome: item.comparecimento === 'naoFoi' || item.comparecimento === 'cancelada' ? 'close-circle-outline' : 'check-circle-outline', cor: colors.textSecondary }
    : item.aAgendar
      ? { nome: 'calendar-question', cor: colors.pending }
      : { nome: tipo.icone, cor: colors.primary };
  const aFazer = tarefasPendentes(item);
  const detalhes = [
    textoQuando(item, hoje),
    textoDosExames(item),
    item.comparecimento === 'naoFoi' ? 'Não foi' : item.comparecimento === 'cancelada' ? 'Cancelada' : null,
    item.motivo,
    aFazer > 0 ? (aFazer === 1 ? '1 recomendação' : `${aFazer} recomendações`) : null,
    item.profissional,
    item.local,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <TouchableOpacity style={[globalStyles.listItem, passou && globalStyles.listItemPassado]} onPress={aoTocar} activeOpacity={0.8}>
      <View style={globalStyles.listItemContent}>
        <MaterialCommunityIcons name={icone.nome} size={24} color={icone.cor} style={globalStyles.listItemIcon} />
        <View style={globalStyles.listItemInfo}>
          <Text style={[globalStyles.listItemTitle, passou && globalStyles.listItemTitlePassado]} numberOfLines={1}>
            {nomeMembro ? `${nomeMembro} · ${item.titulo}` : item.titulo}
          </Text>
          <Text style={globalStyles.listItemSubtitle} numberOfLines={2}>
            {item.preNatal ? 'Pré-natal · ' : ''}
            {tipo.rotulo} · {detalhes}
          </Text>
        </View>
        {/* Particular com valor: o valor; plano/SUS: de onde foi. */}
        {item.valor ? (
          <Text style={globalStyles.listItemSubtitle}>{formatarBRL(item.valor)}</Text>
        ) : (
          ATENDIMENTOS[item.atendimento] &&
          item.atendimento !== 'particular' && (
            <Text style={globalStyles.listItemSubtitle}>{ATENDIMENTOS[item.atendimento].rotulo}</Text>
          )
        )}
      </View>
    </TouchableOpacity>
  );
}
