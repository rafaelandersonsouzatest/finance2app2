import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import AlertaModal from '../AlertaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { contatoValido } from '../../utils/gestacao';

// Contato de emergência da gestação (1.20.0, pedido do usuário: marido,
// mãe...). Vem preenchido quando escolhido da agenda do celular; se o contato
// tem mais de um número, a pessoa escolhe qual. `aoSalvar({ id?, nome,
// relacao, telefone })`.
const RELACOES = ['Marido', 'Esposa', 'Companheiro(a)', 'Mãe', 'Pai', 'Irmã(o)', 'Amiga(o)', 'Doula'];

export default function ContatoModal({ visivel, contato = null, telefones = [], aoSalvar, aoExcluir, aoFechar, onDismiss }) {
  const [nome, setNome] = useState('');
  const [relacao, setRelacao] = useState('');
  const [telefone, setTelefone] = useState('');
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  useEffect(() => {
    if (!visivel) return;
    setNome(contato?.nome || '');
    setRelacao(contato?.relacao || '');
    setTelefone(contato?.telefone || telefones[0] || '');
    setConfirmarExclusao(false);
  }, [visivel]);

  const dados = { id: contato?.id, nome: nome.trim(), relacao: relacao.trim() || null, telefone: telefone.trim() };
  const pronto = contatoValido(dados);

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Contato de emergência</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {contato?.id ? (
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
                  disabled={!pronto}
                  onPress={() => aoSalvar(dados)}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.label}>Nome</Text>
          <TextInput
            style={globalStyles.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex: Rafael"
            placeholderTextColor={colors.textSecondary}
          />
          <Text style={globalStyles.label}>Quem é</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {RELACOES.map((r) => (
              <TouchableOpacity
                key={r}
                style={[globalStyles.mercadoChip, relacao === r && globalStyles.mercadoChipAtivo, { paddingHorizontal: 12, paddingVertical: 7 }]}
                onPress={() => setRelacao(relacao === r ? '' : r)}
              >
                <Text style={relacao === r ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={globalStyles.label}>Telefone</Text>
          {telefones.length > 1 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              {telefones.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[globalStyles.mercadoChip, telefone === t && globalStyles.mercadoChipAtivo, { paddingHorizontal: 12, paddingVertical: 7 }]}
                  onPress={() => setTelefone(t)}
                >
                  <Text style={telefone === t ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <TextInput
            style={globalStyles.input}
            value={telefone}
            onChangeText={setTelefone}
            keyboardType="phone-pad"
            placeholder="Ex: (31) 99999-1234"
            placeholderTextColor={colors.textSecondary}
          />
        </AreaFormulario>
        <AlertaModal
          visible={confirmarExclusao}
          onClose={() => setConfirmarExclusao(false)}
          titulo="Excluir contato?"
          mensagem={`${contato?.nome || 'O contato'} sai da lista de emergência (não sai da agenda do celular).`}
          icone="trash-can-outline"
          corIcone={colors.error}
          botoes={[
            { texto: 'Cancelar', onPress: () => setConfirmarExclusao(false) },
            { texto: 'Excluir', style: 'destructive', onPress: () => aoExcluir(contato.id) },
          ]}
        />
      </View>
    </JanelaModal>
  );
}
