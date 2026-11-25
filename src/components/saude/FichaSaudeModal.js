import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { planoParaSalvar } from '../../utils/saude';

// Saúde (2026-11-25): editar a ficha de um membro — data de nascimento (fica
// no membro) e plano de saúde (fica em fichasSaude). `aoSalvar({
// dataNascimento, temPlano, plano })`; quem chama grava cada um no lugar.
export default function FichaSaudeModal({ visivel, membro, ficha, ocupado = false, aoSalvar, aoFechar, onDismiss }) {
  const [data, setData] = useState('');
  // null = ainda não respondeu (membro sem ficha): precisa escolher Sim ou Não.
  const [temPlano, setTemPlano] = useState(null);
  const [plano, setPlano] = useState({ operadora: '', nome: '', carteirinha: '' });

  useEffect(() => {
    if (!visivel) return;
    setData(membro?.dataNascimento ? formatarDataParaExibicao(membro.dataNascimento) : '');
    setTemPlano(ficha?.respondidoEm ? !!ficha.temPlano : null);
    setPlano({
      operadora: ficha?.plano?.operadora || '',
      nome: ficha?.plano?.nome || '',
      carteirinha: ficha?.plano?.carteirinha || '',
    });
  }, [visivel]);

  const salvar = () =>
    aoSalvar({
      dataNascimento: data ? normalizarParaISO(data) : null,
      temPlano: !!temPlano,
      plano: temPlano ? planoParaSalvar(plano) : null,
    });

  const campo = (rotulo, chave, exemplo) => (
    <>
      <Text style={globalStyles.label}>{rotulo}</Text>
      <TextInput
        style={globalStyles.input}
        value={plano[chave]}
        onChangeText={(v) => setPlano((p) => ({ ...p, [chave]: v }))}
        placeholder={exemplo}
        placeholderTextColor={colors.textSecondary}
      />
    </>
  );

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Ficha de {membro?.nome}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              <View />
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[globalStyles.saveButton, (ocupado || temPlano === null) && globalStyles.botaoDesabilitado]}
                  onPress={salvar}
                  disabled={ocupado || temPlano === null}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <View style={globalStyles.rowBetween}>
            <Text style={globalStyles.label}>Data de nascimento (opcional)</Text>
            {!!data && (
              <TouchableOpacity onPress={() => setData('')}>
                <Text style={globalStyles.cancelButtonText}>Limpar</Text>
              </TouchableOpacity>
            )}
          </View>
          <SeletorData value={data} onChangeText={setData} />
          <Text style={globalStyles.helperText}>
            {data ? 'Acompanhamento completo: vacinas pela idade.' : 'Sem data: só registrar.'}
          </Text>

          <Text style={[globalStyles.label, { marginTop: 20 }]}>Tem plano de saúde?</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { valor: true, rotulo: 'Sim' },
              { valor: false, rotulo: 'Não' },
            ].map((opcao) => (
              <TouchableOpacity
                key={opcao.rotulo}
                style={[
                  globalStyles.mercadoChip,
                  { flex: 1, alignItems: 'center', paddingVertical: 10 },
                  temPlano === opcao.valor && globalStyles.mercadoChipAtivo,
                ]}
                onPress={() => setTemPlano(opcao.valor)}
              >
                <Text style={[globalStyles.modalOptionText, temPlano === opcao.valor && globalStyles.modalOptionTextSelected]}>
                  {opcao.rotulo}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {temPlano && (
            <>
              {campo('Operadora', 'operadora', 'Ex: Unimed, Amil, Bradesco Saúde')}
              {campo('Plano (opcional)', 'nome', 'Ex: Nacional Flex')}
              {campo('Nº da carteirinha (opcional)', 'carteirinha', '')}
            </>
          )}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
