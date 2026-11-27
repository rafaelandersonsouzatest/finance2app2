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
import {
  TIPOS_SAUDE,
  tipoSaude,
  ATENDIMENTOS,
  atendimentoInicial,
  textoMes,
  especialidadePorId,
  especialidadeParaFormulario,
  buscarEspecialidades,
  nomeCompleto,
  examesDoItem,
} from '../../utils/saude';
import { ESPECIALIDADE_OUTRA } from '../../data/especialidades';
import EscolherExames from './EscolherExames';

// Saúde (2026-11-25): criar ou editar uma consulta ou um exame. `item` vazio =
// novo. `aoSalvar(form)` recebe o formulário como está (a data no formato da
// roleta, dd-mm-aaaa); quem chama converte com dadosParaSalvar (utils/saude.js).
// `ficha`: a ficha do membro — define o atendimento já marcado numa consulta
// nova (Plano para quem tem plano, SUS para quem não tem). Valor só no particular.
// 1.19.3: consulta escolhe a especialidade numa lista (aberta aqui dentro —
// nada de janela por cima, por causa do iPhone) + motivo opcional; "Outra"
// abre texto livre. 1.19.7: exame também vem de uma lista (EscolherExames —
// um ou vários, ex.: os de sangue coletados juntos); "Outro" digita.
const formVazio = (ficha, dataInicial) => ({
  tipo: 'consulta',
  titulo: '',
  exames: [],
  especialidade: null,
  outra: '',
  motivo: '',
  data: formatarDataParaExibicao(dataInicial || normalizarParaISO(new Date())),
  hora: '',
  profissional: '',
  local: '',
  atendimento: atendimentoInicial(null, ficha),
  valor: 0,
  observacoes: '',
  preNatal: false,
  gestacaoId: null,
});

// `dataInicial` (ISO): data já escolhida para um item novo (calendário).
// `gestacao`: a gestação ativa da ficha (mostra a opção "Pré-natal").
// `preNatalInicial` (1.20.0): id da gestação — item novo já marcado "pré-natal"
// (veio do módulo Gestação).
export default function ConsultaExameModal({ visivel, item, dataInicial, ficha, gestacao, preNatalInicial = null, ocupado = false, aoSalvar, aoExcluir, aoFechar, onDismiss }) {
  const [form, setForm] = useState(() => formVazio(ficha));
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  const [busca, setBusca] = useState('');

  // Só recarrega ao abrir (não a cada mudança do item na lista).
  useEffect(() => {
    if (!visivel) return;
    setConfirmarExclusao(false);
    setBusca('');
    // Consulta nova começa com a lista aberta (é a primeira coisa a escolher).
    setEscolhendo(!item);
    setForm(
      item
        ? {
            tipo: item.tipo || 'consulta',
            titulo: item.tipo === 'exame' ? item.titulo || '' : '',
            exames: examesDoItem(item).map((e, i) => ({ ...e, id: `e${i}` })),
            ...especialidadeParaFormulario(item),
            // A agendar (1.19.2): sem dia ainda — o campo começa vazio.
            data: item.aAgendar ? '' : formatarDataParaExibicao(item.data),
            hora: item.hora || '',
            profissional: item.profissional || '',
            local: item.local || '',
            atendimento: atendimentoInicial(item, ficha),
            valor: item.valor || 0,
            observacoes: item.observacoes || '',
            preNatal: !!item.preNatal,
            gestacaoId: item.gestacaoId || null,
          }
        : { ...formVazio(ficha, dataInicial), ...(preNatalInicial ? { preNatal: true, gestacaoId: preNatalInicial } : {}) }
    );
  }, [visivel]);

  const hoje = normalizarParaISO(new Date());
  const mudar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  // A agendar: pode salvar sem dia (continua a agendar); com dia, vira normal.
  const aAgendar = !!item?.aAgendar && !form.data;
  const pronto = nomeCompleto(form) && (!!form.data || aAgendar) && !ocupado;
  const escolhida = especialidadePorId(form.especialidade);
  const escolher = (id) => {
    setForm((f) => ({ ...f, especialidade: id }));
    setEscolhendo(false);
    setBusca('');
  };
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
                  onPress={() => pronto && aoSalvar({ ...form, aAgendar, dataAgendar: item?.data || null })}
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

          {form.tipo === 'exame' ? (
            <>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Qual exame?</Text>
              <EscolherExames
                key={`${item?.id || 'novo'}-${visivel}`}
                exames={form.exames}
                aoMudar={(lista) => mudar('exames', lista)}
                abertoInicial={!item}
              />
              {form.exames.length > 1 && (
                <Text style={globalStyles.helperText}>Vários exames no mesmo dia e lugar (ex.: coleta de sangue) ficam num item só.</Text>
              )}
            </>
          ) : (
            <>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Especialidade</Text>
              <TouchableOpacity style={globalStyles.dataButton} onPress={() => setEscolhendo((e) => !e)}>
                <MaterialCommunityIcons name="stethoscope" size={22} color={colors.primary} style={globalStyles.dataIcon} />
                <Text style={[form.especialidade ? globalStyles.dataValue : globalStyles.dataValueVazio, { flex: 1 }]}>
                  {escolhida ? escolhida.rotulo : form.especialidade === ESPECIALIDADE_OUTRA ? 'Outra' : 'Escolher'}
                </Text>
                <MaterialCommunityIcons
                  name={escolhendo ? 'chevron-up' : 'chevron-down'}
                  size={22}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>

              {escolhendo && (
                <View style={[globalStyles.mercadoOpcao, { padding: 10, marginTop: 6 }]}>
                  <TextInput
                    style={globalStyles.input}
                    value={busca}
                    onChangeText={setBusca}
                    placeholder="Buscar. Ex: pediatra, dentista"
                    placeholderTextColor={colors.textSecondary}
                  />
                  {buscarEspecialidades(busca).map((grupo) => (
                    <View key={grupo.id}>
                      <Text style={[globalStyles.fichaRotulo, { marginTop: 10, marginBottom: 2 }]}>{grupo.rotulo}</Text>
                      {grupo.itens.map((e) => (
                        <TouchableOpacity key={e.id} onPress={() => escolher(e.id)} style={{ paddingVertical: 9 }}>
                          <Text
                            style={[
                              globalStyles.dataValue,
                              form.especialidade === e.id && globalStyles.modalOptionTextSelected,
                            ]}
                          >
                            {e.rotulo}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ))}
                  <TouchableOpacity onPress={() => escolher(ESPECIALIDADE_OUTRA)} style={{ paddingVertical: 9, marginTop: 6 }}>
                    <Text
                      style={[
                        globalStyles.dataValue,
                        form.especialidade === ESPECIALIDADE_OUTRA && globalStyles.modalOptionTextSelected,
                      ]}
                    >
                      Outra (digitar)
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {form.especialidade === ESPECIALIDADE_OUTRA && campo('Qual?', 'outra', 'Ex: Nutricionista esportivo')}
              {campo('Motivo (opcional)', 'motivo', 'Ex: rotina, dor de garganta')}
            </>
          )}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 3 }}>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Data</Text>
              <SeletorData value={form.data} onChangeText={(v) => mudar('data', v)} />
              {aAgendar && (
                <Text style={globalStyles.helperText}>
                  {item.data ? `A agendar em ${textoMes(item.data.slice(0, 7), hoje).toLowerCase()}. ` : 'A agendar. '}
                  Escolha o dia quando marcar.
                </Text>
              )}
            </View>
            <View style={{ flex: 2 }}>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Hora (opcional)</Text>
              <SeletorHora value={form.hora} onChange={(v) => mudar('hora', v)} />
            </View>
          </View>

          {campo(form.tipo === 'exame' ? 'Laboratório ou clínica (opcional)' : 'Profissional (opcional)', 'profissional', form.tipo === 'exame' ? 'Ex: Laboratório São Lucas' : 'Ex: Dra. Ana')}
          {campo('Local (opcional)', 'local', 'Ex: Clínica Centro, sala 12')}

          <Text style={[globalStyles.label, { marginTop: 14 }]}>Atendimento</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {Object.values(ATENDIMENTOS).map((opcao) => {
              const ativo = form.atendimento === opcao.id;
              return (
                <TouchableOpacity
                  key={opcao.id}
                  style={[
                    globalStyles.mercadoChip,
                    { flex: 1, alignItems: 'center', paddingVertical: 10 },
                    ativo && globalStyles.mercadoChipAtivo,
                  ]}
                  onPress={() => mudar('atendimento', opcao.id)}
                >
                  <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>
                    {opcao.rotulo}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {form.atendimento === 'particular' && (
            <CampoMonetario
              label="Valor (opcional)"
              valor={form.valor}
              onChange={(v) => mudar('valor', v)}
              style={{ marginTop: 14 }}
            />
          )}

          {/* Pré-natal (1.19.0): com gestação ativa na Ficha (ou item já marcado). */}
          {(gestacao?.ativa || form.preNatal) && (
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, marginTop: 10 }}
              onPress={() =>
                setForm((f) => ({
                  ...f,
                  preNatal: !f.preNatal,
                  gestacaoId: f.gestacaoId || (gestacao?.ativa ? gestacao.id : null),
                }))
              }
            >
              <MaterialCommunityIcons
                name={form.preNatal ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={22}
                color={form.preNatal ? colors.primary : colors.textSecondary}
                style={{ marginRight: 8 }}
              />
              <Text style={globalStyles.listItemTitle}>Pré-natal</Text>
            </TouchableOpacity>
          )}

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
                  { texto: 'Só aqui', onPress: () => excluir(false) },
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
