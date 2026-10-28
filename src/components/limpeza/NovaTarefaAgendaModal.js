import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import CampoRepetir, { valorRepetir, montarFrequencia } from './CampoRepetir';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { tarefasSugeridas, CASA_TODA } from '../../utils/limpeza';

// "Adicionar" do calendário da Limpeza (AgendaLimpezaScreen): o que fazer, onde
// (Casa toda ou um cômodo), quando (vem com o dia tocado) e se repete. Os
// botões de nome mostram as tarefas que o lugar já tem e as sugeridas — tocar
// numa que já existe só agenda a existente (decidido por quem usa:
// `aoSalvar({ comodo, nome, data, frequencia })`).

const SUGESTOES_VISIVEIS = 10;

export default function NovaTarefaAgendaModal({ visivel, dia, comodos, aoSalvar, aoFechar, onDismiss }) {
  const [nome, setNome] = useState('');
  const [ondeId, setOndeId] = useState(CASA_TODA.id);
  const [quando, setQuando] = useState('');
  const [repeticao, setRepeticao] = useState(valorRepetir(null));

  useEffect(() => {
    if (!visivel) return;
    setNome('');
    setOndeId(CASA_TODA.id);
    setQuando(dia ? formatarDataParaExibicao(dia) : '');
    setRepeticao(valorRepetir(null));
  }, [visivel]);

  const onde = comodos.find((c) => c.id === ondeId) || comodos[0];
  const nomesDoLugar = [...(onde?.tarefas || []).map((t) => t.nome), ...tarefasSugeridas(onde)].slice(0, SUGESTOES_VISIVEIS);
  const data = quando ? normalizarParaISO(quando) : null;
  const pronto = !!nome.trim() && !!data && !!onde;

  const salvar = () => {
    if (pronto) aoSalvar({ comodo: onde, nome: nome.trim(), data, frequencia: montarFrequencia(repeticao) });
  };

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Adicionar na agenda</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <AreaFormulario
          rodape={
            <View style={[globalStyles.buttonRow, { justifyContent: 'flex-end' }]}>
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]}
                  onPress={salvar}
                  disabled={!pronto}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.label}>Onde</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {comodos.map((comodo) => (
              <TouchableOpacity
                key={comodo.id}
                style={[
                  globalStyles.mercadoChip,
                  { paddingVertical: 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
                  ondeId === comodo.id && globalStyles.mercadoChipAtivo,
                ]}
                onPress={() => setOndeId(comodo.id)}
              >
                <MaterialCommunityIcons
                  name={comodo.icone || 'home-outline'}
                  size={16}
                  color={ondeId === comodo.id ? colors.primary : colors.textSecondary}
                />
                <Text style={[globalStyles.modalOptionText, ondeId === comodo.id && globalStyles.modalOptionTextSelected]}>
                  {comodo.nome}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[globalStyles.label, { marginTop: 16 }]}>O que fazer</Text>
          <TextInput
            style={globalStyles.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex: Limpar o sofá"
            placeholderTextColor={colors.textSecondary}
          />
          {nomesDoLugar.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {nomesDoLugar.map((sugestao) => (
                <TouchableOpacity
                  key={sugestao}
                  style={[
                    globalStyles.mercadoChip,
                    { paddingVertical: 6, paddingHorizontal: 12 },
                    nome === sugestao && globalStyles.mercadoChipAtivo,
                  ]}
                  onPress={() => setNome(sugestao)}
                >
                  <Text style={[globalStyles.modalOptionText, nome === sugestao && globalStyles.modalOptionTextSelected]}>
                    {sugestao}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={[globalStyles.label, { marginTop: 16 }]}>Quando</Text>
          <SeletorData value={quando} onChangeText={setQuando} />

          <Text style={[globalStyles.label, { marginTop: 16 }]}>Repetir</Text>
          <CampoRepetir valor={repeticao} aoMudar={setRepeticao} />
          {repeticao.repetir !== 'nao' && (
            <Text style={[globalStyles.helperText, { marginTop: 8 }]}>A primeira vez é no dia escolhido acima.</Text>
          )}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
