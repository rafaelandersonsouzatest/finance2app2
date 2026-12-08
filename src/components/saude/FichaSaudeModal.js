import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import SeletorHora from '../SeletorHora';
import SeletorNumero from '../SeletorNumero';
import ListaEditavel from './ListaEditavel';
import EscolherSexo from './EscolherSexo';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import ContatosEmergencia from './ContatosEmergencia';
import ContatoEmergenciaModal from './ContatoEmergenciaModal';
import {
  planoParaSalvar,
  fichaCompletaParaSalvar,
  contatosDaFicha,
  nascimentoParaFormulario,
  nascimentoParaSalvar,
  PARTOS,
  IDADE_MAXIMA_NASCIMENTO,
  TIPOS_SANGUINEOS,
  TIPOS_ALERGIA,
} from '../../utils/saude';
import { idadeEmMeses } from '../../utils/vacinas';
import { nascimentoNoFuturo, AVISO_NASCIMENTO_FUTURO } from '../../utils/saude';

// Roletas das medidas do nascimento (as mesmas do "O bebê nasceu!").
const ROLETA_NASCIMENTO = {
  peso: { min: 0, max: 7, casas: 3, digitos: true }, // 3,420 kg (1.20.10)
  comprimento: { min: 20, max: 65, casas: 1 },
  cabeca: { min: 20, max: 45, casas: 1 },
  semanas: { partes: [[20, 45], [0, 6]], separador: '+' }, // "39+3" = 39 semanas e 3 dias
  apgar: { min: 0, max: 10, passo: 1, casas: 0 },
};

// Saúde: editar a ficha de um membro (2026-11-25; completa na 1.19.1) —
// nascimento (fica no membro), plano, tipo sanguíneo, alergias, condições,
// remédios de uso contínuo, contatos de emergência (cards, 1.20.2), médico de referência e
// outras informações (ficam em fichasSaude). Formato: utils/saude.js.
// `aoSalvar({ dataNascimento, sexo, temPlano, plano, ...fichaCompleta })` —
// sexo (1.19.4) também fica no membro. 1.20.8: bloco "Nascimento" (só
// criança) → { nascimento, medicoes } (utils/saude.js nascimentoParaSalvar).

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
  const [contatos, setContatos] = useState([]);
  // Janela do contato, desenhada DENTRO desta (filha): { contato } | null.
  const [contatoAberto, setContatoAberto] = useState(null);
  const [medico, setMedico] = useState(vazio);
  const [outrasInfos, setOutrasInfos] = useState('');
  const [nasc, setNasc] = useState(nascimentoParaFormulario(null, null));
  const mudarNasc = (campo) => (v) => setNasc((n) => ({ ...n, [campo]: v }));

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
    setContatos(contatosDaFicha(ficha));
    setContatoAberto(null);
    setMedico({ ...vazio, ...(ficha?.medico || {}) });
    setOutrasInfos(ficha?.outrasInfos || '');
    setNasc(nascimentoParaFormulario(ficha, membro?.dataNascimento || null));
  }, [visivel]);

  // Bloco "Nascimento": só com data de nascimento e menor de 18 anos.
  const dataIso = data ? normalizarParaISO(data) : null;
  const idade = dataIso ? idadeEmMeses(dataIso, normalizarParaISO(new Date())) : null;
  const mostraNascimento = idade !== null && idade >= 0 && idade < IDADE_MAXIMA_NASCIMENTO;
  const dataNoFuturo = nascimentoNoFuturo(dataIso, normalizarParaISO(new Date()));
  const podeSalvar = !ocupado && temPlano !== null && !dataNoFuturo;

  // Contatos ficam na lista local e vão para a ficha no Salvar dela.
  const salvarContato = (dados) => {
    const id = dados.id || Date.now().toString(36);
    setContatos((lista) =>
      lista.some((c) => c.id === id) ? lista.map((c) => (c.id === id ? { ...dados, id } : c)) : [...lista, { ...dados, id }]
    );
    setContatoAberto(null);
  };
  const excluirContato = (id) => {
    setContatos((lista) => lista.filter((c) => c.id !== id));
    setContatoAberto(null);
  };

  const salvar = () =>
    aoSalvar({
      dataNascimento: dataIso,
      sexo,
      temPlano: !!temPlano,
      plano: temPlano ? planoParaSalvar(plano) : null,
      ...fichaCompletaParaSalvar({ tipoSanguineo, alergias, semAlergias, condicoes, remedios, contatos, medico, outrasInfos }),
      ...(mostraNascimento ? nascimentoParaSalvar(nasc, dataIso, ficha) : {}),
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
                  style={[globalStyles.saveButton, !podeSalvar && globalStyles.botaoDesabilitado]}
                  onPress={salvar}
                  disabled={!podeSalvar}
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
          {dataNoFuturo ? (
            <Text style={globalStyles.errorText}>{AVISO_NASCIMENTO_FUTURO}</Text>
          ) : (
            <Text style={globalStyles.helperText}>
              {data ? 'Acompanhamento completo: vacinas pela idade.' : 'Sem data: só registrar.'}
            </Text>
          )}

          <Text style={[globalStyles.label, { marginTop: 14 }]}>Sexo (opcional)</Text>
          <EscolherSexo valor={sexo} aoEscolher={setSexo} />

          {mostraNascimento && (
            <>
              {titulo('Nascimento (opcional)')}
              <Text style={globalStyles.helperText}>As medidas entram nas curvas de crescimento.</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.label}>Peso</Text>
                  <SeletorNumero value={nasc.peso} onChange={mudarNasc('peso')} config={ROLETA_NASCIMENTO.peso} inicial={3.2} titulo="Peso ao nascer" unidade="kg" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.label}>Comprimento</Text>
                  <SeletorNumero value={nasc.comprimento} onChange={mudarNasc('comprimento')} config={ROLETA_NASCIMENTO.comprimento} inicial={49} titulo="Comprimento" unidade="cm" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.label}>Cabeça</Text>
                  <SeletorNumero value={nasc.cabeca} onChange={mudarNasc('cabeca')} config={ROLETA_NASCIMENTO.cabeca} inicial={34} titulo="Perímetro da cabeça" unidade="cm" />
                </View>
              </View>
              {/* 1.20.9: semanas e Apgar em roleta, todos com a mesma altura */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.label}>Semanas</Text>
                  <SeletorNumero value={nasc.semanas} onChange={mudarNasc('semanas')} config={ROLETA_NASCIMENTO.semanas} inicial="39+0" titulo="Semanas + dias" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.label}>Apgar 1'</Text>
                  <SeletorNumero value={nasc.apgar1} onChange={mudarNasc('apgar1')} config={ROLETA_NASCIMENTO.apgar} inicial={8} titulo="Apgar no 1º minuto" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.label}>Apgar 5'</Text>
                  <SeletorNumero value={nasc.apgar5} onChange={mudarNasc('apgar5')} config={ROLETA_NASCIMENTO.apgar} inicial={9} titulo="Apgar no 5º minuto" />
                </View>
              </View>
              <Text style={globalStyles.helperText}>Apgar: nota de 0 a 10 dada logo após o parto (na folha: 1'8 5'9). 7 ou mais é normal.</Text>
              <Text style={globalStyles.label}>Hora</Text>
              <SeletorHora value={nasc.hora} onChange={mudarNasc('hora')} minutoAMinuto />
              <Text style={globalStyles.label}>Tipo de parto</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {PARTOS.map((p) => chip(p.id, p.rotulo, nasc.parto === p.id, () => mudarNasc('parto')(nasc.parto === p.id ? null : p.id)))}
              </View>
              <Text style={globalStyles.label}>Maternidade (opcional)</Text>
              {entrada(nasc.maternidade, mudarNasc('maternidade'), 'Nome do hospital')}
            </>
          )}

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

          {titulo('Contatos de emergência')}
          <ContatosEmergencia
            contatos={contatos}
            aoTocar={(c) => setContatoAberto({ contato: c })}
            aoAdicionar={() => setContatoAberto({ contato: null })}
            dica="Toque num contato para editar."
          />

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
        <ContatoEmergenciaModal
          visivel={!!contatoAberto}
          contato={contatoAberto?.contato || null}
          aoSalvar={salvarContato}
          aoExcluir={excluirContato}
          aoFechar={() => setContatoAberto(null)}
        />
      </View>
    </JanelaModal>
  );
}
