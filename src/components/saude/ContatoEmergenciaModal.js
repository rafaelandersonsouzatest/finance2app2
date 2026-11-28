import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import AlertaModal from '../AlertaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { contatoValido } from '../../utils/gestacao';
import { escolherContatoDaAgenda } from '../../utils/agendaDoCelular';

// Contato de emergência (Gestação 1.20.0; Ficha de Saúde 1.20.2). "Escolher
// da agenda" preenche nome e telefone; se o contato tem mais de um número
// (já sem repetição), a pessoa escolhe qual. `relacoes`: os botões de "Quem
// é" (a Doula só na Gestação). `aoSalvar({ id?, nome, relacao, telefone })`.
// A confirmação de exclusão é desenhada dentro desta janela.
export const RELACOES_CONTATO = ['Marido', 'Esposa', 'Companheiro(a)', 'Mãe', 'Pai', 'Irmã(o)', 'Filho(a)', 'Amiga(o)', 'Outro'];

export default function ContatoEmergenciaModal({ visivel, contato = null, relacoes = RELACOES_CONTATO, aoSalvar, aoExcluir, aoFechar, onDismiss }) {
  const [nome, setNome] = useState('');
  const [relacao, setRelacao] = useState('');
  const [telefone, setTelefone] = useState('');
  const [telefones, setTelefones] = useState([]);
  const [agendaIndisponivel, setAgendaIndisponivel] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  useEffect(() => {
    if (!visivel) return;
    setNome(contato?.nome || '');
    setRelacao(contato?.relacao || '');
    setTelefone(contato?.telefone || '');
    setTelefones([]);
    setAgendaIndisponivel(false);
    setConfirmarExclusao(false);
  }, [visivel]);

  const escolherDaAgenda = async () => {
    const r = await escolherContatoDaAgenda();
    if (!r) return;
    setAgendaIndisponivel(!!r.indisponivel);
    if (r.indisponivel) return;
    if (r.nome) setNome(r.nome);
    setTelefones(r.telefones);
    setTelefone(r.telefones[0] || '');
  };

  // Relação antiga digitada à mão (ex.: "tia") continua aparecendo.
  const opcoesRelacao = relacao && !relacoes.includes(relacao) ? [relacao, ...relacoes] : relacoes;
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
          <TouchableOpacity style={[globalStyles.botaoContorno, { paddingVertical: 11 }]} onPress={escolherDaAgenda}>
            <MaterialCommunityIcons name="account-search-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={globalStyles.botaoContornoTexto}>Escolher da agenda</Text>
          </TouchableOpacity>
          {agendaIndisponivel && (
            <Text style={[globalStyles.helperText, { marginTop: 6 }]}>Não deu para abrir a agenda. Digite o nome e o telefone.</Text>
          )}

          <Text style={globalStyles.label}>Nome no app</Text>
          <TextInput
            style={globalStyles.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex: Rafael"
            placeholderTextColor={colors.textSecondary}
          />

          <Text style={globalStyles.label}>{telefones.length > 1 ? 'Qual telefone?' : 'Telefone'}</Text>
          {telefones.length > 1 && (
            <View style={[globalStyles.contatoTelefoneLista, { marginBottom: 8 }]}>
              {telefones.map((t, i) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 14 },
                    i > 0 && globalStyles.contatoTelefoneOpcaoDivisoria,
                    telefone === t && globalStyles.contatoTelefoneOpcaoAtiva,
                  ]}
                  onPress={() => setTelefone(t)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: telefone === t }}
                >
                  <MaterialCommunityIcons
                    name={telefone === t ? 'radiobox-marked' : 'radiobox-blank'}
                    size={22}
                    color={telefone === t ? colors.primary : colors.textSecondary}
                    style={{ marginRight: 12 }}
                  />
                  <Text style={globalStyles.listItemTitle}>{t}</Text>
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

          <Text style={globalStyles.label}>Quem é</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {opcoesRelacao.map((r) => (
              <TouchableOpacity
                key={r}
                style={[globalStyles.mercadoChip, relacao === r && globalStyles.mercadoChipAtivo, { paddingHorizontal: 12, paddingVertical: 7 }]}
                onPress={() => setRelacao(relacao === r ? '' : r)}
              >
                <Text style={relacao === r ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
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
