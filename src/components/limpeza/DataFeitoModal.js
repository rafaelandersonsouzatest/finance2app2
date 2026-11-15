import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { normalizarParaISO, formatarDataParaExibicao } from '../../utils/formatarData';

// "Quando foi feito?" (Limpeza): aberta ao SEGURAR o círculo de uma tarefa ou o
// ✓ do cômodo inteiro — o toque normal continua gravando hoje. Atalhos Hoje /
// Ontem / Anteontem e, para outro dia, a roleta de data de Finanças (SeletorData,
// desenhada dentro desta janela). Data no futuro não vale. Com `ultimaVez` e
// `aoDesmarcar` (tarefa já feita alguma vez), mostra "Desmarcar a última vez".

const diasAtras = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return normalizarParaISO(d);
};

const ATALHOS = [
  { rotulo: 'Hoje', dias: 0 },
  { rotulo: 'Ontem', dias: 1 },
  { rotulo: 'Anteontem', dias: 2 },
];

const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');

export default function DataFeitoModal({ visivel, nome, ultimaVez, aoEscolher, aoDesmarcar, aoFechar, onDismiss }) {
  const insets = useSafeAreaInsets();
  // Outro dia, no formato da roleta (dd-mm-aaaa).
  const [outroDia, setOutroDia] = useState('');

  useEffect(() => {
    if (visivel) setOutroDia('');
  }, [visivel]);

  const hoje = diasAtras(0);
  const outroISO = outroDia ? normalizarParaISO(outroDia) : null;
  const noFuturo = !!outroISO && outroISO > hoje;

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={[globalStyles.modalContainer, { paddingBottom: 20 + insets.bottom }]}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Quando foi feito?</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        {!!nome && <Text style={[globalStyles.textSecondary, { marginBottom: 12 }]}>{nome}</Text>}

        {!!(ultimaVez && aoDesmarcar) && (
          <TouchableOpacity
            style={[globalStyles.mercadoOpcao, globalStyles.rowBetween, { padding: 14, marginBottom: 16 }]}
            onPress={aoDesmarcar}
            accessibilityLabel={`Desmarcar a última vez, ${dataCurta(ultimaVez)}`}
          >
            <Text style={globalStyles.dataFeitoDesmarcar}>Desmarcar a última vez</Text>
            <Text style={globalStyles.textSecondary}>{dataCurta(ultimaVez)}</Text>
          </TouchableOpacity>
        )}

        {ATALHOS.map((atalho) => {
          const data = diasAtras(atalho.dias);
          return (
            <TouchableOpacity
              key={atalho.rotulo}
              style={[globalStyles.mercadoOpcao, globalStyles.rowBetween, { padding: 14, marginBottom: 8 }]}
              onPress={() => aoEscolher(data)}
            >
              <Text style={globalStyles.mercadoOpcaoTitulo}>{atalho.rotulo}</Text>
              <Text style={globalStyles.textSecondary}>{dataCurta(data)}</Text>
            </TouchableOpacity>
          );
        })}

        <Text style={[globalStyles.label, { marginTop: 8 }]}>Outro dia</Text>
        <SeletorData value={outroDia} onChangeText={setOutroDia} />
        {noFuturo && (
          <Text style={[globalStyles.helperText, globalStyles.textExpense, { marginTop: 6 }]}>
            Essa data ainda não chegou.
          </Text>
        )}
        <TouchableOpacity
          style={[globalStyles.botaoPrimarioLargo, (!outroISO || noFuturo) && globalStyles.botaoDesabilitado]}
          onPress={() => aoEscolher(outroISO)}
          disabled={!outroISO || noFuturo}
        >
          <Text style={globalStyles.saveButtonText}>Registrar</Text>
        </TouchableOpacity>
      </View>
    </JanelaModal>
  );
}
