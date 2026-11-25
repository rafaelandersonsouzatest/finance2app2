import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import SeletorHora from '../SeletorHora';
import CampoMonetario from '../CampoMonetario';
import AlertaModal from '../AlertaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { TIPOS_SAUDE, tipoSaude } from '../../utils/saude';

// Saúde (2026-11-25): criar ou editar uma consulta ou um exame. `item` vazio =
// novo. `aoSalvar(form)` recebe o formulário como está (a data no formato da
// roleta, dd-mm-aaaa); quem chama converte com dadosParaSalvar (utils/saude.js).
const formVazio = () => ({
  tipo: 'consulta',
  titulo: '',
  data: formatarDataParaExibicao(normalizarParaISO(new Date())),
  hora: '',
  profissional: '',
  local: '',
  valor: 0,
  observacoes: '',
});

export default function ConsultaExameModal({ visivel, item, ocupado = false, aoSalvar, aoExcluir, aoFechar, onDismiss }) {
  const [form, setForm] = useState(formVazio);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  // Só recarrega ao abrir (não a cada mudança do item na lista).
  useEffect(() => {
    if (!visivel) return;
    setConfirmarExclusao(false);
    setForm(
      item
        ? {
            tipo: item.tipo || 'consulta',
            titulo: item.titulo || '',
            data: formatarDataParaExibicao(item.data),
            hora: item.hora || '',
            profissional: item.profissional || '',
            local: item.local || '',
            valor: item.valor || 0,
            observacoes: item.observacoes || '',
          }
        : formVazio()
    );
  }, [visivel]);

  const mudar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  const pronto = !!form.titulo.trim() && !!form.data && !ocupado;
  const tipo = tipoSaude(form.tipo);
  // Ligada a um lançamento (financasRef): pergunta se exclui os dois.
  // Registrada antes do vínculo existir: só avisa que fica lá.
  const ligadoAFinancas = !!item?.financasRef;
  const registradoSemLigacao = !ligadoAFinancas && (item?.financas === 'gasto' || item?.financas === 'cartao');
  const excluir = (comFinancas) => {
    setConfirmarExclusao(false);
    aoExcluir(comFinancas);
  };

  const campo = (rotulo, chave, placeholder, extra = {}) => (
    <>
      <Text style={[globalStyles.label, { marginTop: 14 }]}>{rotulo}</Text>
      <TextInput
        style={globalStyles.input}
        value={form[chave]}
        onChangeText={(v) => mudar(chave, v)}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        {...extra}
      />
    </>
  );

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{item ? `Editar ${tipo.rotulo.toLowerCase()}` : 'Consulta ou exame'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {item ? (
                <TouchableOpacity style={globalStyles.deleteButton} onPress={() => setConfirmarExclusao(true)}>
                  <Text style={globalStyles.deleteButtonText}>Excluir</Text>
                </TouchableOpacity>
              ) : (
                <View />
              )}
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]}
                  onPress={() => pronto && aoSalvar(form)}
                  disabled={!pronto}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          {/* Consulta ou exame */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {Object.values(TIPOS_SAUDE).map((opcao) => {
              const ativo = form.tipo === opcao.id;
              return (
                <TouchableOpacity
                  key={opcao.id}
                  style={[
                    globalStyles.mercadoChip,
                    { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 10 },
                    ativo && globalStyles.mercadoChipAtivo,
                  ]}
                  onPress={() => mudar('tipo', opcao.id)}
                >
                  <MaterialCommunityIcons
                    name={opcao.icone}
                    size={18}
                    color={ativo ? colors.primary : colors.textSecondary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>
                    {opcao.rotulo}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {campo(form.tipo === 'exame' ? 'Qual exame?' : 'Especialidade ou motivo', 'titulo', tipo.exemplo)}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 3 }}>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Data</Text>
              <SeletorData value={form.data} onChangeText={(v) => mudar('data', v)} />
            </View>
            <View style={{ flex: 2 }}>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Hora (opcional)</Text>
              <SeletorHora value={form.hora} onChange={(v) => mudar('hora', v)} />
            </View>
          </View>

          {campo(form.tipo === 'exame' ? 'Laboratório ou clínica (opcional)' : 'Profissional (opcional)', 'profissional', form.tipo === 'exame' ? 'Ex: Laboratório São Lucas' : 'Ex: Dra. Ana')}
          {campo('Local (opcional)', 'local', 'Ex: Clínica Centro, sala 12')}

          <CampoMonetario
            label="Valor (opcional)"
            valor={form.valor}
            onChange={(v) => mudar('valor', v)}
            style={{ marginTop: 14 }}
          />

          {campo('Observações (opcional)', 'observacoes', 'Ex: levar exames anteriores, ir em jejum', {
            multiline: true,
            style: [globalStyles.input, globalStyles.inputObservacoes],
          })}
        </AreaFormulario>

        <AlertaModal
          visible={confirmarExclusao}
          onClose={() => setConfirmarExclusao(false)}
          titulo={`Excluir ${tipo.rotulo.toLowerCase()}`}
          mensagem={`Deseja realmente excluir "${item?.titulo || ''}"?${
            ligadoAFinancas
              ? '\n\nTambém foi registrado em Finanças. Excluir o lançamento de lá junto?'
              : registradoSemLigacao
                ? '\n\nO que foi registrado em Finanças continua lá.'
                : ''
          }`}
          icone="trash-can-outline"
          corIcone={colors.error}
          botoes={
            ligadoAFinancas
              ? [
                  { texto: 'Cancelar', onPress: () => setConfirmarExclusao(false) },
                  { texto: 'Só na Saúde', onPress: () => excluir(false) },
                  { texto: 'Os dois', style: 'destructive', onPress: () => excluir(true) },
                ]
              : [
                  { texto: 'Cancelar', onPress: () => setConfirmarExclusao(false) },
                  { texto: 'Excluir', style: 'destructive', onPress: () => excluir(false) },
                ]
          }
        />
      </View>
    </JanelaModal>
  );
}
