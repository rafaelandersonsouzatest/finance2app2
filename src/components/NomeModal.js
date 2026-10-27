import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from './JanelaModal';
import AreaFormulario from './AreaFormulario';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';

// Janela de um campo só: criar ou renomear algo pelo nome (cômodo, mala…).
// Preenche com `nomeInicial` ao abrir; `sugestoes` viram botões que preenchem
// o campo. `aoSalvar(nome)` recebe o nome já sem espaços nas pontas.
export default function NomeModal({
  visivel,
  titulo,
  rotulo,
  placeholder,
  nomeInicial = '',
  sugestoes = [],
  textoBotao = 'Salvar',
  ocupado = false,
  aoSalvar,
  aoFechar,
  onDismiss,
}) {
  const [nome, setNome] = useState('');

  useEffect(() => {
    if (visivel) setNome(nomeInicial);
  }, [visivel]);

  const pronto = !!nome.trim() && !ocupado;
  const salvar = () => {
    if (pronto) aoSalvar(nome.trim());
  };

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{titulo}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <AreaFormulario>
          {!!rotulo && <Text style={globalStyles.label}>{rotulo}</Text>}
          <TextInput
            style={globalStyles.input}
            value={nome}
            onChangeText={setNome}
            onSubmitEditing={salvar}
            placeholder={placeholder}
            placeholderTextColor={colors.textSecondary}
            autoFocus
          />
          {sugestoes.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {sugestoes.map((sugestao) => (
                <TouchableOpacity
                  key={sugestao}
                  style={[globalStyles.mercadoChip, { paddingVertical: 8, paddingHorizontal: 14 }]}
                  onPress={() => setNome(sugestao)}
                >
                  <Text style={globalStyles.modalOptionText}>{sugestao}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <TouchableOpacity
            style={[globalStyles.botaoPrimarioLargo, !pronto && globalStyles.botaoDesabilitado]}
            onPress={salvar}
            disabled={!pronto}
          >
            <Text style={globalStyles.saveButtonText}>{textoBotao}</Text>
          </TouchableOpacity>
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
