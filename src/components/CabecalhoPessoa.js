import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { useVisibility } from '../contexts/VisibilityContext';
import { vibrarLeve } from '../utils/haptics';
import { contarItens } from '../utils/porPessoa';
import AvatarRenderer from './AvatarRenderer';

// Rosto de quem é o lançamento (1.25.3): o avatar do membro ou, para quem não
// é membro (ou sem nome), o bonequinho no círculo cinza.
export function RostoDaPessoa({ membro, tamanho = 30 }) {
  if (membro) return <AvatarRenderer avatar={membro.avatar} nome={membro.nome} tamanho={tamanho} />;
  return (
    <View style={[globalStyles.rostoSemCadastro, { width: tamanho, height: tamanho }]}>
      <MaterialCommunityIcons name="account-outline" size={Math.round(tamanho * 0.6)} color={colors.textSecondary} />
    </View>
  );
}

// Linha de cima de cada bloco no "Por pessoa" (Entradas, Cartão, Resumo):
// rosto + nome + "2 compras · R$ 85,00 aguardando" + total. `grupo` vem de
// utils/porPessoa.js (agruparPorPessoa).
export default function CabecalhoPessoa({ grupo, singular, plural, textoAguardando = 'aguardando' }) {
  const { formatValue } = useVisibility();
  return (
    <View style={[globalStyles.row, globalStyles.alignCenter, { marginTop: 6, marginBottom: 10 }]}>
      <RostoDaPessoa membro={grupo.membro} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={globalStyles.cabecalhoPessoaNome} numberOfLines={1}>
          {grupo.nome}
        </Text>
        <Text style={globalStyles.cabecalhoPessoaInfo} numberOfLines={1}>
          {contarItens(grupo.itens.length, singular, plural)}
          {grupo.aguardando > 0 && (
            <Text style={globalStyles.textPending}>{` · ${formatValue(grupo.aguardando)} ${textoAguardando}`}</Text>
          )}
        </Text>
      </View>
      <Text style={globalStyles.cabecalhoPessoaTotal}>{formatValue(grupo.total)}</Text>
    </View>
  );
}

// "Por data / Por pessoa" (Entradas, 1.25.3).
export function AlternarPorPessoa({ valor, aoMudar }) {
  const botao = (chave, rotulo, icone) => {
    const ativo = valor === chave;
    return (
      <TouchableOpacity
        key={chave}
        onPress={() => {
          if (ativo) return;
          vibrarLeve();
          aoMudar(chave);
        }}
        style={[globalStyles.alternarVisaoBotao, ativo && globalStyles.alternarVisaoBotaoAtivo]}
        accessibilityRole="button"
        accessibilityState={{ selected: ativo }}
      >
        <MaterialCommunityIcons name={icone} size={16} color={ativo ? colors.primary : colors.textSecondary} />
        <Text style={[globalStyles.alternarVisaoTexto, ativo && globalStyles.alternarVisaoTextoAtivo]}>{rotulo}</Text>
      </TouchableOpacity>
    );
  };
  return (
    <View style={globalStyles.alternarVisao}>
      {botao('data', 'Por data', 'calendar-month-outline')}
      {botao('pessoa', 'Por pessoa', 'account-multiple-outline')}
    </View>
  );
}
