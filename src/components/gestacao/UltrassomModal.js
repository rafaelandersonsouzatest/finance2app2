import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import SeletorNumero from '../SeletorNumero';
import AlertaModal from '../AlertaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { lerNumero } from '../../utils/roletaNumero';
import { idadeGestacional } from '../../utils/gestacao';

// Registrar ou editar um ultrassom (1.20.0): data, idade da gestação no laudo,
// peso estimado do bebê (g), batimentos e observações. A idade já vem
// calculada pela data prevista do parto — é só conferir com o laudo.
//   `aoSalvar({ id?, data, igDias, peso, bcf, tipo, observacoes })`
const TIPOS = ['Obstétrico', 'Translucência nucal', 'Morfológico', 'Outro'];
const ROLETA = {
  semanas: { min: 4, max: 42, passo: 1, casas: 0 },
  dias: { min: 0, max: 6, passo: 1, casas: 0 },
  peso: { min: 0, max: 5000, passo: 10, casas: 0 },
  bcf: { min: 80, max: 220, passo: 1, casas: 0 },
};

export default function UltrassomModal({ visivel, ultrassom = null, dpp, hoje, ocupado = false, aoSalvar, aoExcluir, aoFechar, onDismiss }) {
  const [data, setData] = useState('');
  const [semanas, setSemanas] = useState('');
  const [dias, setDias] = useState('');
  const [peso, setPeso] = useState('');
  const [bcf, setBcf] = useState('');
  const [tipo, setTipo] = useState('Obstétrico');
  const [observacoes, setObservacoes] = useState('');
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  useEffect(() => {
    if (!visivel) return;
    const d = ultrassom?.data || hoje;
    setData(formatarDataParaExibicao(d));
    const ig = ultrassom ? { semanas: Math.floor(ultrassom.igDias / 7), dias: ultrassom.igDias % 7 } : idadeGestacional(dpp, d);
    setSemanas(String(Math.max(4, ig.semanas)));
    setDias(String(ig.dias));
    setPeso(ultrassom?.peso ? String(ultrassom.peso) : '');
    setBcf(ultrassom?.bcf ? String(ultrassom.bcf) : '');
    setTipo(ultrassom?.tipo || 'Obstétrico');
    setObservacoes(ultrassom?.observacoes || '');
    setConfirmarExclusao(false);
  }, [visivel]);

  const dataIso = data ? normalizarParaISO(data) : null;
  const s = lerNumero(semanas);
  const pronto = !!dataIso && dataIso <= hoje && s !== null && !ocupado;

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{ultrassom ? 'Editar ultrassom' : 'Registrar ultrassom'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {ultrassom ? (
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
                  onPress={() =>
                    aoSalvar({
                      id: ultrassom?.id,
                      data: dataIso,
                      igDias: s * 7 + (lerNumero(dias) || 0),
                      peso: lerNumero(peso) || null,
                      bcf: lerNumero(bcf) || null,
                      tipo,
                      observacoes: observacoes.trim() || null,
                    })
                  }
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.label}>Tipo</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TIPOS.map((t) => (
              <TouchableOpacity
                key={t}
                style={[globalStyles.mercadoChip, tipo === t && globalStyles.mercadoChipAtivo, { paddingHorizontal: 12, paddingVertical: 7 }]}
                onPress={() => setTipo(t)}
              >
                <Text style={tipo === t ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={globalStyles.label}>Data do exame</Text>
          <SeletorData value={data} onChangeText={setData} />

          <Text style={globalStyles.label}>Idade da gestação no laudo</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <SeletorNumero value={semanas} onChange={setSemanas} config={ROLETA.semanas} inicial={20} titulo="Semanas" unidade="sem" />
            </View>
            <View style={{ flex: 1 }}>
              <SeletorNumero value={dias} onChange={setDias} config={ROLETA.dias} inicial={0} titulo="Dias" unidade="dias" />
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.label}>Peso estimado</Text>
              <SeletorNumero value={peso} onChange={setPeso} config={ROLETA.peso} inicial={500} titulo="Peso estimado do bebê" unidade="g" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.label}>Batimentos</Text>
              <SeletorNumero value={bcf} onChange={setBcf} config={ROLETA.bcf} inicial={145} titulo="Batimentos por minuto" unidade="bpm" />
            </View>
          </View>
          <Text style={globalStyles.helperText}>Os dois são opcionais. O peso aparece no gráfico com o percentil.</Text>

          <Text style={globalStyles.label}>Observações</Text>
          <TextInput
            style={[globalStyles.input, { minHeight: 70 }]}
            value={observacoes}
            onChangeText={setObservacoes}
            multiline
            placeholder="Ex: placenta anterior, bebê de cabeça para baixo"
            placeholderTextColor={colors.textSecondary}
          />
        </AreaFormulario>

        <AlertaModal
          visible={confirmarExclusao}
          onClose={() => setConfirmarExclusao(false)}
          titulo="Excluir ultrassom?"
          mensagem="O registro sai do gráfico e da lista."
          icone="trash-can-outline"
          corIcone={colors.error}
          botoes={[
            { texto: 'Cancelar', onPress: () => setConfirmarExclusao(false) },
            { texto: 'Excluir', style: 'destructive', onPress: () => aoExcluir(ultrassom.id) },
          ]}
        />
      </View>
    </JanelaModal>
  );
}
