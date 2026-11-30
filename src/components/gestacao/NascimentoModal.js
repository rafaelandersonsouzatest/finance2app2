import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import SeletorHora from '../SeletorHora';
import SeletorNumero from '../SeletorNumero';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { lerNumero } from '../../utils/roletaNumero';

// "O bebê nasceu!" (1.20.0): o bebê vira membro da família, com a data de
// nascimento, o sexo e as medidas do nascimento já nas curvas da OMS; a
// gestação vai para o histórico. Quem grava é a GestacaoScreen
// (`aoSalvar(form)` → utils/gestacao.js dadosDoNascimento).
const SEXOS = [
  { id: 'feminino', rotulo: 'Menina' },
  { id: 'masculino', rotulo: 'Menino' },
];
const PARTOS = [
  { id: 'normal', rotulo: 'Normal' },
  { id: 'cesarea', rotulo: 'Cesárea' },
];
const ROLETA = {
  peso: { min: 0, max: 7, casas: 3, digitos: true }, // 3,420 kg (1.20.10)
  comprimento: { min: 20, max: 65, casas: 1 },
  cabeca: { min: 20, max: 45, casas: 1 },
};

function Escolha({ opcoes, valor, aoMudar }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {opcoes.map((o) => (
        <TouchableOpacity
          key={o.id}
          style={[globalStyles.mercadoChip, valor === o.id && globalStyles.mercadoChipAtivo, { paddingHorizontal: 16, paddingVertical: 8 }]}
          onPress={() => aoMudar(valor === o.id ? null : o.id)}
        >
          <Text style={valor === o.id ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{o.rotulo}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function NascimentoModal({ visivel, hoje, ocupado = false, aoSalvar, aoFechar, onDismiss }) {
  const [nome, setNome] = useState('');
  const [data, setData] = useState('');
  const [hora, setHora] = useState('');
  const [sexo, setSexo] = useState(null);
  const [peso, setPeso] = useState('');
  const [comprimento, setComprimento] = useState('');
  const [cabeca, setCabeca] = useState('');
  const [tipoParto, setTipoParto] = useState(null);

  useEffect(() => {
    if (!visivel) return;
    setNome('');
    setData(formatarDataParaExibicao(hoje));
    setHora('');
    setSexo(null);
    setPeso('');
    setComprimento('');
    setCabeca('');
    setTipoParto(null);
  }, [visivel]);

  const dataIso = data ? normalizarParaISO(data) : null;
  const pronto = !!nome.trim() && !!dataIso && dataIso <= hoje && !ocupado;

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>O bebê nasceu!</Text>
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
                  style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]}
                  disabled={!pronto}
                  onPress={() =>
                    aoSalvar({
                      nome,
                      data: dataIso,
                      hora: hora || null,
                      sexo,
                      peso: lerNumero(peso),
                      comprimento: lerNumero(comprimento),
                      cabeca: lerNumero(cabeca),
                      tipoParto,
                    })
                  }
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.helperText}>
            Parabéns! O bebê entra como membro da família, com as medidas do nascimento já nas curvas de crescimento e o
            calendário de vacinas do bebê.
          </Text>

          <Text style={globalStyles.label}>Nome</Text>
          <TextInput
            style={globalStyles.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex: Laura"
            placeholderTextColor={colors.textSecondary}
          />

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.label}>Data</Text>
              <SeletorData value={data} onChangeText={setData} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.label}>Hora</Text>
              <SeletorHora value={hora} onChange={setHora} minutoAMinuto />
            </View>
          </View>

          <Text style={globalStyles.label}>Sexo</Text>
          <Escolha opcoes={SEXOS} valor={sexo} aoMudar={setSexo} />

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.label}>Peso</Text>
              <SeletorNumero value={peso} onChange={setPeso} config={ROLETA.peso} inicial={3.2} titulo="Peso" unidade="kg" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.label}>Comprimento</Text>
              <SeletorNumero value={comprimento} onChange={setComprimento} config={ROLETA.comprimento} inicial={49} titulo="Comprimento" unidade="cm" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.label}>Cabeça</Text>
              <SeletorNumero value={cabeca} onChange={setCabeca} config={ROLETA.cabeca} inicial={34} titulo="Perímetro da cabeça" unidade="cm" />
            </View>
          </View>

          <Text style={globalStyles.label}>Tipo de parto</Text>
          <Escolha opcoes={PARTOS} valor={tipoParto} aoMudar={setTipoParto} />
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
