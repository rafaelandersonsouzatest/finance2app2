// Novo/editar um aviso dos lembretes (1.22.2, Menu → Notificações): "N dias
// antes, num horário" ou (consulta com hora) "tanto tempo antes". Sem campo
// de digitação — escolhas em botões e a roleta da hora. Regras e textos em
// utils/lembretes.js.
import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from './JanelaModal';
import SeletorHora from './SeletorHora';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { OPCOES_DIAS, OPCOES_MINUTOS, textoDosDias, textoDosMinutos } from '../utils/lembretes';

function Escolha({ opcoes, valor, aoMudar }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {opcoes.map((o) => (
        <TouchableOpacity
          key={o.id}
          style={[globalStyles.mercadoChip, valor === o.id && globalStyles.mercadoChipAtivo, { paddingHorizontal: 14, paddingVertical: 8 }]}
          onPress={() => aoMudar(o.id)}
        >
          <Text style={valor === o.id ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{o.rotulo}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const TIPOS = [
  { id: 'dia', rotulo: 'Num dia e horário' },
  { id: 'antes', rotulo: 'Antes da consulta' },
];

export default function AvisoLembreteModal({ visivel, comHora, regra, aoSalvar, aoFechar }) {
  const [tipo, setTipo] = useState('dia');
  const [dias, setDias] = useState(1);
  const [hora, setHora] = useState('19:00');
  const [minutos, setMinutos] = useState(60);

  useEffect(() => {
    if (!visivel) return;
    setTipo(regra?.tipo === 'antes' && comHora ? 'antes' : 'dia');
    setDias(regra?.tipo === 'dia' ? regra.dias : 1);
    setHora(regra?.tipo === 'dia' ? regra.hora : '19:00');
    setMinutos(regra?.tipo === 'antes' ? regra.minutos : 60);
  }, [visivel]);

  const salvar = () => aoSalvar(tipo === 'antes' ? { tipo, minutos } : { tipo, dias, hora });

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} fecharAoTocarFora={false}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{regra ? 'Editar aviso' : 'Novo aviso'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {comHora && <Escolha opcoes={TIPOS} valor={tipo} aoMudar={setTipo} />}

        {tipo === 'dia' ? (
          <>
            <Text style={globalStyles.label}>Quando</Text>
            <Escolha opcoes={OPCOES_DIAS.map((d) => ({ id: d, rotulo: textoDosDias(d) }))} valor={dias} aoMudar={setDias} />
            <Text style={globalStyles.label}>Horário</Text>
            <SeletorHora value={hora} onChange={(h) => h && setHora(h)} semHoraPermitido={false} />
          </>
        ) : (
          <>
            <Text style={globalStyles.label}>Quanto tempo antes</Text>
            <Escolha
              opcoes={OPCOES_MINUTOS.map((m) => ({ id: m, rotulo: textoDosMinutos(m) }))}
              valor={minutos}
              aoMudar={setMinutos}
            />
          </>
        )}

        <View style={[globalStyles.buttonRow, { marginTop: 20 }]}>
          <View />
          <View style={globalStyles.rightButtons}>
            <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
              <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={globalStyles.saveButton} onPress={salvar}>
              <Text style={globalStyles.saveButtonText}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </JanelaModal>
  );
}
