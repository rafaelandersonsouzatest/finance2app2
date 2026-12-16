import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import SeletorHora from '../SeletorHora';
import SeletorMesAno from '../SeletorMesAno';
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
  especialidadePorId,
  especialidadeParaFormulario,
  buscaRapidaEspecialidades,
  ESPECIALIDADES_COMUNS,
  nomeCompleto,
  examesDoItem,
} from '../../utils/saude';
import { ESPECIALIDADE_OUTRA } from '../../data/especialidades';
import EscolherExames from './EscolherExames';
import BuscaRapida from './BuscaRapida';
import EditorDeAvisos from '../EditorDeAvisos';
import { useAuth } from '../../auth/useAuth';
import { avisosDaConta, regrasValidas, resumoDosAvisos } from '../../utils/lembretes';

// Saúde (2026-11-25): criar ou editar uma consulta ou um exame. `item` vazio =
// novo. `aoSalvar(form)` recebe o formulário como está (a data no formato da
// roleta, dd-mm-aaaa); quem chama converte com dadosParaSalvar (utils/saude.js).
// `ficha`: a ficha do membro — define o atendimento já marcado numa consulta
// nova (Plano para quem tem plano, SUS para quem não tem). Valor só no particular.
// 1.19.3: consulta escolhe a especialidade (aqui dentro — nada de janela por
// cima, por causa do iPhone) + motivo opcional; "Outra" abre texto livre.
// 1.20.4: busca + botões dos mais comuns, no lugar da lista inteira aberta. 1.19.7: exame também vem de uma lista (EscolherExames —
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
  // 1.20.13: "Ainda sem dia marcado" → item "a agendar", só com o mês (aaaa-mm) ou nada
  semDia: false,
  mesAgendar: null,
  // 1.22.3: avisos só desta consulta (lista) ou null = os da conta
  lembretes: null,
});

// `dataInicial` (ISO): data já escolhida para um item novo (calendário).
// `gestacao`: a gestação ativa da ficha (mostra a opção "Pré-natal").
// `preNatalInicial` (1.20.0): id da gestação — item novo já marcado "pré-natal"
// (veio do módulo Gestação).
export default function ConsultaExameModal({ visivel, item, dataInicial, ficha, gestacao, preNatalInicial = null, ocupado = false, aoSalvar, aoExcluir, aoFechar, onDismiss }) {
  const [form, setForm] = useState(() => formVazio(ficha));
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [busca, setBusca] = useState('');

  // Só recarrega ao abrir (não a cada mudança do item na lista).
  useEffect(() => {
    if (!visivel) return;
    setConfirmarExclusao(false);
    setBusca('');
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
            semDia: !!item.aAgendar,
            mesAgendar: item.aAgendar && item.data ? item.data.slice(0, 7) : null,
            lembretes: Array.isArray(item.lembretes) ? item.lembretes : null,
          }
        : { ...formVazio(ficha, dataInicial), ...(preNatalInicial ? { preNatal: true, gestacaoId: preNatalInicial } : {}) }
    );
  }, [visivel]);

  const hoje = normalizarParaISO(new Date());
  const mudar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  // Sem dia marcado (1.20.13, pedido do usuário): vira "a agendar", só com o
  // mês previsto (ou nem isso) — igual ao retorno pedido no "Como foi". Ao
  // desmarcar, a data começa no mês previsto (ou hoje).
  const aAgendar = form.semDia;
  const pronto = nomeCompleto(form) && (!!form.data || aAgendar) && !ocupado;
  const alternarSemDia = () =>
    setForm((f) => {
      if (!f.semDia) return { ...f, semDia: true };
      const inicioDoMes = f.mesAgendar ? `${f.mesAgendar}-01` : null;
      const dia = inicioDoMes && inicioDoMes > hoje ? inicioDoMes : hoje;
      return { ...f, semDia: false, data: f.data || formatarDataParaExibicao(dia) };
    });
  const escolhida = especialidadePorId(form.especialidade);
  const escolher = (id) => {
    setForm((f) => ({ ...f, especialidade: id }));
    setBusca('');
  };
  const tipo = tipoSaude(form.tipo);
  // Lembretes (1.22.3, pedido do usuário): padrão da conta ou só desta consulta.
  const { profile } = useAuth();
  const comHora = !!form.hora;
  const avisosConta = avisosDaConta(profile?.lembretesSaude);
  const avisosPadrao = comHora ? avisosConta.comHora : avisosConta.semHora;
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
                  onPress={() =>
                    pronto &&
                    aoSalvar({
                      ...form,
                      aAgendar,
                      dataAgendar: aAgendar && form.mesAgendar ? `${form.mesAgendar}-01` : null,
                      lembretes: Array.isArray(form.lembretes) ? regrasValidas(form.lembretes, comHora) : null,
                    })
                  }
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
              />
              {form.exames.length > 1 && (
                <Text style={globalStyles.helperText}>Vários exames no mesmo dia e lugar (ex.: coleta de sangue) ficam num item só.</Text>
              )}
            </>
          ) : (
            <>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Especialidade</Text>
              {form.especialidade ? (
                <View style={globalStyles.dataButton}>
                  <MaterialCommunityIcons name="stethoscope" size={22} color={colors.primary} style={globalStyles.dataIcon} />
                  <Text style={[globalStyles.dataValue, { flex: 1 }]}>{escolhida ? escolhida.rotulo : 'Outra'}</Text>
                  <TouchableOpacity onPress={() => escolher(null)} accessibilityLabel="Trocar especialidade" style={{ padding: 4 }}>
                    <MaterialCommunityIcons name="close" size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              ) : (
                <BuscaRapida
                  busca={busca}
                  aoBuscar={setBusca}
                  placeholder="Buscar. Ex: pediatra, dentista"
                  comuns={ESPECIALIDADES_COMUNS.map((id) => ({ id, rotulo: especialidadePorId(id).rotulo }))}
                  resultados={buscaRapidaEspecialidades(busca).map((e) => ({ id: e.id, rotulo: e.rotulo }))}
                  aoEscolher={escolher}
                  rotuloOutro={(t) => `Outra: "${t}"`}
                  aoOutro={(t) => {
                    setForm((f) => ({ ...f, especialidade: ESPECIALIDADE_OUTRA, outra: t }));
                    setBusca('');
                  }}
                />
              )}

              {form.especialidade === ESPECIALIDADE_OUTRA && campo('Qual?', 'outra', 'Ex: Nutricionista esportivo')}
              {campo('Motivo (opcional)', 'motivo', 'Ex: rotina, dor de garganta')}
            </>
          )}

          {form.semDia ? (
            <>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Mês previsto (opcional)</Text>
              <SeletorMesAno
                value={form.mesAgendar}
                onChange={(v) => mudar('mesAgendar', v)}
                hoje={hoje}
                aPartirDe={0}
                titulo="Previsto para"
                rotuloVazio="Sem mês previsto"
              />
            </>
          ) : (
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
          )}
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, marginTop: 4 }} onPress={alternarSemDia}>
            <MaterialCommunityIcons
              name={form.semDia ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={22}
              color={form.semDia ? colors.primary : colors.textSecondary}
              style={{ marginRight: 8 }}
            />
            <Text style={globalStyles.listItemTitle}>Ainda sem dia marcado</Text>
          </TouchableOpacity>
          {form.semDia && (
            <Text style={globalStyles.helperText}>Fica nos próximos como "a agendar". Quando marcar o dia, é só desmarcar aqui e escolher a data.</Text>
          )}

          {!form.semDia && (
            <>
              <Text style={[globalStyles.label, { marginTop: 14 }]}>Lembretes</Text>
              {form.lembretes === null ? (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[globalStyles.helperText, { flex: 1, marginTop: 0 }]}>
                    Padrão da conta: {resumoDosAvisos(avisosPadrao)}
                  </Text>
                  <TouchableOpacity onPress={() => mudar('lembretes', avisosPadrao)} style={{ paddingLeft: 12, paddingVertical: 6 }}>
                    <Text style={globalStyles.botaoContornoTexto}>Mudar</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <EditorDeAvisos
                    regras={regrasValidas(form.lembretes, comHora)}
                    comHora={comHora}
                    aoMudar={(lista) => mudar('lembretes', lista)}
                  />
                  <TouchableOpacity onPress={() => mudar('lembretes', null)} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
                    <Text style={globalStyles.botaoContornoTexto}>Usar o padrão da conta</Text>
                  </TouchableOpacity>
                </>
              )}
            </>
          )}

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
