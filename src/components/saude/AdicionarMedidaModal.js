import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import SeletorHora from '../SeletorHora';
import AlertaModal from '../AlertaModal';
import CamposMedidas, { valoresParaFormulario } from './CamposMedidas';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { medicaoParaSalvar } from '../../utils/saude';
import { valoresIniciais, avisosDaMedicao, mesesEntre } from '../../utils/crescimento';

// Registro avulso de medidas (1.19.4, pedido do usuário): fora de consulta —
// copiar o histórico da caderneta (data livre, inclusive antiga), balança da
// farmácia, pressão ou glicemia medidas em casa, receita de óculos. Escolhe o
// que mediu (chips) e preenche só isso. Fica em ficha.medicoes.
// `medicao`: registro para editar (null = novo). `grupoInicial`: o que já vem
// marcado (a aba de onde veio). `idadeMeses`: cabeça só até 5 anos.
// `historico`: { registros, sexo, nascimento } — onde as roletas abrem
// (valoresIniciais) e o "Confere?" antes de salvar (avisosDaMedicao).
// `aoSalvar(medicaoLimpa)`; `aoExcluir()`.

const GRUPOS = [
  { id: 'corpo', rotulo: 'Peso e altura' },
  { id: 'cintura', rotulo: 'Cintura e gordura' },
  { id: 'pressao', rotulo: 'Pressão' },
  { id: 'batimentos', rotulo: 'Batimentos e saturação' },
  { id: 'glicemia', rotulo: 'Glicemia' },
  { id: 'grau', rotulo: 'Grau dos óculos' },
];

// Grupos que já têm valor num registro salvo (para abrir marcados ao editar).
function gruposComValor(m) {
  if (!m) return [];
  const g = [];
  if (m.medidas?.peso || m.medidas?.altura || m.medidas?.perimetroCefalico) g.push('corpo');
  if (m.medidas?.cintura || m.medidas?.gordura) g.push('cintura');
  if (m.sinais?.pressaoSistolica || m.sinais?.pressaoDiastolica) g.push('pressao');
  if (m.sinais?.frequencia || m.sinais?.saturacao) g.push('batimentos');
  if (m.sinais?.glicemia) g.push('glicemia');
  if (m.grau) g.push('grau');
  return g;
}

export default function AdicionarMedidaModal({
  visivel,
  medicao,
  grupoInicial,
  idadeMeses = null,
  historico = null,
  hoje,
  ocupado = false,
  aoSalvar,
  aoExcluir,
  aoFechar,
  onDismiss,
}) {
  const [data, setData] = useState('');
  const [hora, setHora] = useState('');
  const [grupos, setGrupos] = useState([]);
  const [valores, setValores] = useState(() => valoresParaFormulario(null));
  const [observacao, setObservacao] = useState('');
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [avisos, setAvisos] = useState([]);

  useEffect(() => {
    if (!visivel) return;
    setConfirmarExclusao(false);
    setAvisos([]);
    setData(formatarDataParaExibicao(medicao?.data || hoje || normalizarParaISO(new Date())));
    setHora(medicao?.hora || '');
    const jaTem = gruposComValor(medicao);
    setGrupos(jaTem.length ? jaTem : grupoInicial ? [grupoInicial] : ['corpo']);
    setValores(valoresParaFormulario(medicao));
    setObservacao(medicao?.observacao || '');
  }, [visivel]);

  const marcado = (g) => grupos.includes(g);
  const campos = {
    peso: marcado('corpo'),
    altura: marcado('corpo'),
    perimetroCefalico: marcado('corpo') && idadeMeses !== null && idadeMeses < 60,
    cintura: marcado('cintura'),
    gordura: marcado('cintura'),
    pressao: marcado('pressao'),
    frequencia: marcado('batimentos'),
    saturacao: marcado('batimentos'),
    glicemia: marcado('glicemia'),
    grau: marcado('grau'),
  };
  // Só vale o que está nos grupos marcados (desmarcar não deixa valor escondido).
  const formParaSalvar = () => ({
    id: medicao?.id,
    data,
    hora,
    observacao,
    medidas: {
      peso: campos.peso ? valores.medidas.peso : '',
      altura: campos.altura ? valores.medidas.altura : '',
      perimetroCefalico: campos.perimetroCefalico ? valores.medidas.perimetroCefalico : '',
      cintura: campos.cintura ? valores.medidas.cintura : '',
      gordura: campos.gordura ? valores.medidas.gordura : '',
    },
    sinais: {
      pressaoSistolica: campos.pressao ? valores.sinais.pressaoSistolica : '',
      pressaoDiastolica: campos.pressao ? valores.sinais.pressaoDiastolica : '',
      frequencia: campos.frequencia ? valores.sinais.frequencia : '',
      saturacao: campos.saturacao ? valores.sinais.saturacao : '',
      glicemia: campos.glicemia ? valores.sinais.glicemia : '',
    },
    grau: campos.grau ? valores.grau : null,
  });
  const limpa = data ? medicaoParaSalvar(formParaSalvar()) : null;
  const pronto = !!limpa && !ocupado;
  const dataISO = data ? normalizarParaISO(data) : hoje;
  const iniciais = valoresIniciais(historico, dataISO, medicao?.id);
  const idadeNaData = mesesEntre(historico?.nascimento, dataISO);
  const bebe = idadeNaData !== null && idadeNaData < 24;

  // Valor estranho (vírgula no lugar errado, máxima menor que a mínima...):
  // pergunta antes, mas deixa salvar assim.
  const salvar = () => {
    if (!pronto) return;
    const lista = avisosDaMedicao(limpa, historico, medicao?.id);
    if (lista.length) setAvisos(lista);
    else aoSalvar(limpa);
  };

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{medicao ? 'Editar medida' : 'Adicionar medida'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {medicao ? (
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
                  onPress={salvar}
                  disabled={!pronto}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 3 }}>
              <Text style={globalStyles.label}>Data</Text>
              <SeletorData value={data} onChangeText={setData} />
            </View>
            <View style={{ flex: 2 }}>
              <Text style={globalStyles.label}>Hora (opcional)</Text>
              <SeletorHora value={hora} onChange={setHora} />
            </View>
          </View>
          <Text style={globalStyles.helperText}>Pode ser uma data antiga, para copiar da caderneta.</Text>

          <Text style={[globalStyles.modalSectionTitle, { marginTop: 16 }]}>O que você mediu?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GRUPOS.map((g) => {
              const ativo = marcado(g.id);
              return (
                <TouchableOpacity
                  key={g.id}
                  style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 8 }, ativo && globalStyles.mercadoChipAtivo]}
                  onPress={() => setGrupos((x) => (ativo ? x.filter((i) => i !== g.id) : [...x, g.id]))}
                >
                  <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{g.rotulo}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <CamposMedidas campos={campos} valores={valores} setValores={setValores} iniciais={iniciais} bebe={bebe} />

          <Text style={[globalStyles.label, { marginTop: 16 }]}>Observação (opcional)</Text>
          <TextInput
            style={globalStyles.input}
            value={observacao}
            onChangeText={setObservacao}
            placeholder="Ex: em jejum, balança da farmácia"
            placeholderTextColor={colors.textSecondary}
          />
          {!limpa && <Text style={globalStyles.helperText}>Preencha pelo menos um valor.</Text>}
        </AreaFormulario>

        <AlertaModal
          visible={avisos.length > 0}
          onClose={() => setAvisos([])}
          titulo="Confere?"
          mensagem={avisos.join('\n\n')}
          icone="alert-circle-outline"
          corIcone={colors.pending}
          botoes={[
            { texto: 'Corrigir', onPress: () => setAvisos([]) },
            {
              texto: 'Salvar assim',
              onPress: () => {
                setAvisos([]);
                aoSalvar(limpa);
              },
            },
          ]}
        />

        <AlertaModal
          visible={confirmarExclusao}
          onClose={() => setConfirmarExclusao(false)}
          titulo="Excluir medida"
          mensagem="Deseja realmente excluir este registro?"
          icone="trash-can-outline"
          corIcone={colors.error}
          botoes={[
            { texto: 'Cancelar', onPress: () => setConfirmarExclusao(false) },
            {
              texto: 'Excluir',
              style: 'destructive',
              onPress: () => {
                setConfirmarExclusao(false);
                aoExcluir?.();
              },
            },
          ]}
        />
      </View>
    </JanelaModal>
  );
}
