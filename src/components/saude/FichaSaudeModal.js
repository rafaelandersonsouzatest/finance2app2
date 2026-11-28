import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import ListaEditavel from './ListaEditavel';
import EscolherSexo from './EscolherSexo';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { escolherContatoDaAgenda } from '../../utils/agendaDoCelular';
import { planoParaSalvar, fichaCompletaParaSalvar, TIPOS_SANGUINEOS, TIPOS_ALERGIA } from '../../utils/saude';

// Saúde: editar a ficha de um membro (2026-11-25; completa na 1.19.1) —
// nascimento (fica no membro), plano, tipo sanguíneo, alergias, condições,
// remédios de uso contínuo, contato de emergência, médico de referência e
// outras informações (ficam em fichasSaude). Formato: utils/saude.js.
// `aoSalvar({ dataNascimento, sexo, temPlano, plano, ...fichaCompleta })` —
// sexo (1.19.4) também fica no membro.

const vazio = { nome: '', telefone: '', parentesco: '', especialidade: '' };
const SIM_NAO = [
  { valor: true, rotulo: 'Sim' },
  { valor: false, rotulo: 'Não' },
];

export default function FichaSaudeModal({ visivel, membro, ficha, ocupado = false, aoSalvar, aoFechar, onDismiss }) {
  const [data, setData] = useState('');
  const [sexo, setSexo] = useState(null);
  // null = ainda não respondeu (membro sem ficha): precisa escolher Sim ou Não.
  const [temPlano, setTemPlano] = useState(null);
  const [plano, setPlano] = useState({ operadora: '', nome: '', carteirinha: '' });
  const [tipoSanguineo, setTipoSanguineo] = useState(null);
  const [alergias, setAlergias] = useState([]);
  const [semAlergias, setSemAlergias] = useState(false);
  const [condicoes, setCondicoes] = useState([]);
  const [remedios, setRemedios] = useState([]);
  const [contato, setContato] = useState(vazio);
  const [medico, setMedico] = useState(vazio);
  const [outrasInfos, setOutrasInfos] = useState('');
  const [telefonesDaAgenda, setTelefonesDaAgenda] = useState([]);
  const [agendaIndisponivel, setAgendaIndisponivel] = useState(false);

  useEffect(() => {
    if (!visivel) return;
    setData(membro?.dataNascimento ? formatarDataParaExibicao(membro.dataNascimento) : '');
    setSexo(membro?.sexo || null);
    setTemPlano(ficha?.respondidoEm ? !!ficha.temPlano : null);
    setPlano({
      operadora: ficha?.plano?.operadora || '',
      nome: ficha?.plano?.nome || '',
      carteirinha: ficha?.plano?.carteirinha || '',
    });
    setTipoSanguineo(ficha?.tipoSanguineo || null);
    setAlergias(ficha?.alergias || []);
    setSemAlergias(!!ficha?.semAlergias);
    setCondicoes(ficha?.condicoes || []);
    setRemedios(ficha?.remedios || []);
    setContato({ ...vazio, ...(ficha?.contato || {}) });
    setMedico({ ...vazio, ...(ficha?.medico || {}) });
    setOutrasInfos(ficha?.outrasInfos || '');
    setTelefonesDaAgenda([]);
    setAgendaIndisponivel(false);
  }, [visivel]);

  // Contato de emergência da agenda do celular (1.20.1). Mais de um número:
  // a pessoa escolhe qual nos chips. Sem agenda: continua digitando.
  const escolherDaAgenda = async () => {
    const r = await escolherContatoDaAgenda();
    if (!r) return;
    setAgendaIndisponivel(!!r.indisponivel);
    if (r.indisponivel) return;
    setTelefonesDaAgenda(r.telefones);
    setContato((c) => ({ ...c, nome: r.nome || c.nome, telefone: r.telefones[0] || '' }));
  };

  const salvar = () =>
    aoSalvar({
      dataNascimento: data ? normalizarParaISO(data) : null,
      sexo,
      temPlano: !!temPlano,
      plano: temPlano ? planoParaSalvar(plano) : null,
      ...fichaCompletaParaSalvar({ tipoSanguineo, alergias, semAlergias, condicoes, remedios, contato, medico, outrasInfos }),
    });

  const entrada = (valor, mudar, exemplo, extra = {}) => (
    <TextInput
      style={globalStyles.input}
      value={valor}
      onChangeText={mudar}
      placeholder={exemplo}
      placeholderTextColor={colors.textSecondary}
      {...extra}
    />
  );

  const titulo = (texto) => <Text style={[globalStyles.modalSectionTitle, { marginTop: 24 }]}>{texto}</Text>;

  const chip = (chave, rotulo, ativo, aoTocar) => (
    <TouchableOpacity
      key={chave}
      style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 8 }, ativo && globalStyles.mercadoChipAtivo]}
      onPress={aoTocar}
    >
      <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{rotulo}</Text>
    </TouchableOpacity>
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

          <Text style={[globalStyles.label, { marginTop: 14 }]}>Sexo (opcional)</Text>
          <EscolherSexo valor={sexo} aoEscolher={setSexo} />

          {titulo('Tipo sanguíneo')}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TIPOS_SANGUINEOS.map((t) => chip(t, t, tipoSanguineo === t, () => setTipoSanguineo(tipoSanguineo === t ? null : t)))}
            {chip('naoSei', 'Não sei', tipoSanguineo === 'naoSei', () =>
              setTipoSanguineo(tipoSanguineo === 'naoSei' ? null : 'naoSei')
            )}
          </View>

          {titulo('Alergias')}
          {alergias.length === 0 && (
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}
              onPress={() => setSemAlergias((s) => !s)}
            >
              <MaterialCommunityIcons
                name={semAlergias ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={22}
                color={semAlergias ? colors.primary : colors.textSecondary}
                style={{ marginRight: 8 }}
              />
              <Text style={globalStyles.listItemTitle}>Sem alergias conhecidas</Text>
            </TouchableOpacity>
          )}
          <ListaEditavel
            itens={alergias}
            setItens={setAlergias}
            campos={[
              { chave: 'nome', exemplo: 'A quê? Ex: Dipirona, camarão' },
              { chave: 'reacao', exemplo: 'Reação (opcional). Ex: falta de ar' },
            ]}
            rotuloAdicionar="Adicionar alergia"
            depoisDoItem={(item, mudar) => (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                {TIPOS_ALERGIA.map((t) => chip(t.id, t.rotulo, (item.tipo || 'outro') === t.id, () => mudar('tipo', t.id)))}
              </View>
            )}
          />

          {titulo('Condições de saúde')}
          <Text style={globalStyles.helperText}>Ex: diabetes, asma, hipertensão.</Text>
          <ListaEditavel
            itens={condicoes}
            setItens={setCondicoes}
            campos={[{ chave: 'nome', exemplo: 'Qual?' }]}
            rotuloAdicionar="Adicionar condição"
          />

          {titulo('Remédios de uso contínuo')}
          <ListaEditavel
            itens={remedios}
            setItens={setRemedios}
            campos={[
              { chave: 'nome', exemplo: 'Remédio. Ex: Vitamina D' },
              { chave: 'uso', exemplo: 'Como usa. Ex: 2 gotas por dia' },
            ]}
            rotuloAdicionar="Adicionar remédio"
          />

          {titulo('Contato de emergência')}
          <TouchableOpacity style={[globalStyles.botaoContorno, { paddingVertical: 10, marginBottom: 8 }]} onPress={escolherDaAgenda}>
            <MaterialCommunityIcons name="account-search-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={globalStyles.botaoContornoTexto}>Escolher da agenda</Text>
          </TouchableOpacity>
          {agendaIndisponivel && (
            <Text style={globalStyles.helperText}>Não deu para abrir a agenda. Digite o nome e o telefone.</Text>
          )}
          {entrada(contato.nome, (v) => setContato((c) => ({ ...c, nome: v })), 'Nome')}
          {telefonesDaAgenda.length > 1 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {telefonesDaAgenda.map((t) =>
                chip(t, t, contato.telefone === t, () => setContato((c) => ({ ...c, telefone: t })))
              )}
            </View>
          )}
          <View style={{ marginTop: 8 }}>
            {entrada(contato.telefone, (v) => setContato((c) => ({ ...c, telefone: v })), 'Telefone', {
              keyboardType: 'phone-pad',
            })}
          </View>
          <View style={{ marginTop: 8 }}>
            {entrada(contato.parentesco, (v) => setContato((c) => ({ ...c, parentesco: v })), 'Parentesco. Ex: mãe, tio')}
          </View>

          {titulo('Médico de referência (opcional)')}
          {entrada(medico.nome, (v) => setMedico((m) => ({ ...m, nome: v })), 'Nome. Ex: Dra. Ana')}
          <View style={{ marginTop: 8 }}>
            {entrada(medico.especialidade, (v) => setMedico((m) => ({ ...m, especialidade: v })), 'Especialidade. Ex: Pediatra')}
          </View>
          <View style={{ marginTop: 8 }}>
            {entrada(medico.telefone, (v) => setMedico((m) => ({ ...m, telefone: v })), 'Telefone', {
              keyboardType: 'phone-pad',
            })}
          </View>

          {titulo('Plano de saúde')}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {SIM_NAO.map((o) => chip(o.rotulo, o.rotulo, temPlano === o.valor, () => setTemPlano(o.valor)))}
          </View>
          {temPlano && (
            <>
              <Text style={globalStyles.label}>Operadora</Text>
              {entrada(plano.operadora, (v) => setPlano((p) => ({ ...p, operadora: v })), 'Ex: Unimed, Amil, Bradesco Saúde')}
              <Text style={globalStyles.label}>Plano (opcional)</Text>
              {entrada(plano.nome, (v) => setPlano((p) => ({ ...p, nome: v })), 'Ex: Nacional Flex')}
              <Text style={globalStyles.label}>Nº da carteirinha (opcional)</Text>
              {entrada(plano.carteirinha, (v) => setPlano((p) => ({ ...p, carteirinha: v })), '')}
            </>
          )}

          {titulo('Outras informações importantes')}
          {entrada(outrasInfos, setOutrasInfos, 'Ex: usa aparelho auditivo, doador de órgãos', {
            multiline: true,
            style: [globalStyles.input, globalStyles.inputObservacoes],
          })}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
