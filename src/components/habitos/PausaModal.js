import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import EscolhaEmChips from '../EscolhaEmChips';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import {
  MOTIVOS_PAUSA, PAUSA_MAX_DIAS, PAUSA_DIAS_POR_ANO, somarDiasISO, dataCurta, erroDaPausa, diasDePausaRestantes, ativos,
} from '../../utils/habitos';

// Pausar um hábito — ou todos (`habito` null), para férias, doença, viagem…
// (1.24.0). Regras (combinadas com o usuário, rígidas de propósito): nunca para
// trás, até 14 dias por pausa, 30 por ano em cada hábito, com motivo. Os dias
// pausados ficam à vista e a Chama fica congelada (não cresce nem apaga).
// `aoPausar(de, ate, motivo, quais)`: `quais` = hábitos que podem pausar.
export default function PausaModal({ visivel, habito = null, habitos = [], hoje, aoPausar, aoFechar, onDismiss }) {
  const [motivo, setMotivo] = useState(null);
  const [comeco, setComeco] = useState('hoje'); // 'hoje' | 'amanha' | 'outro'
  const [outroDia, setOutroDia] = useState('');
  const [dias, setDias] = useState(7);

  useEffect(() => {
    if (!visivel) return;
    setMotivo(null);
    setComeco('hoje');
    setOutroDia(formatarDataParaExibicao(somarDiasISO(hoje, 2)));
    setDias(7);
  }, [visivel]);

  const de = comeco === 'hoje' ? hoje : comeco === 'amanha' ? somarDiasISO(hoje, 1) : normalizarParaISO(outroDia) || hoje;
  const ate = somarDiasISO(de, dias - 1);
  const ano = Number(de.slice(0, 4));
  const alvos = habito ? [habito] : ativos(habitos);
  const resultados = alvos.map((h) => ({ h, erro: erroDaPausa(h, de, ate, hoje) }));
  const podem = resultados.filter((r) => !r.erro).map((r) => r.h);
  const pronto = !!motivo && podem.length > 0;

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{habito ? `Pausar ${habito.nome}` : 'Pausar todos'}</Text>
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
                  onPress={() => aoPausar(de, ate, motivo, podem)}
                >
                  <Text style={globalStyles.saveButtonText}>Pausar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.helperText}>
            Os dias pausados não contam como falta e a chama fica congelada. Até {PAUSA_MAX_DIAS} dias por pausa e{' '}
            {PAUSA_DIAS_POR_ANO} por ano em cada hábito; não dá para pausar dias que já passaram.
          </Text>

          <Text style={globalStyles.label}>Motivo</Text>
          <EscolhaEmChips opcoes={MOTIVOS_PAUSA.map((m) => ({ id: m, rotulo: m }))} marcado={(id) => motivo === id} aoTocar={setMotivo} />

          <Text style={globalStyles.label}>A partir de</Text>
          <EscolhaEmChips
            opcoes={[
              { id: 'hoje', rotulo: 'Hoje' },
              { id: 'amanha', rotulo: 'Amanhã' },
              { id: 'outro', rotulo: 'Outro dia' },
            ]}
            marcado={(id) => comeco === id}
            aoTocar={setComeco}
          />
          {comeco === 'outro' && <SeletorData value={outroDia} onChangeText={setOutroDia} />}

          <Text style={globalStyles.label}>Por quantos dias</Text>
          <View style={[globalStyles.habitoContador, { flexDirection: 'row', alignItems: 'center', padding: 8, gap: 12 }]}>
            <TouchableOpacity
              style={[globalStyles.mercadoQuantidadeBotao, { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }]}
              onPress={() => setDias((d) => Math.max(1, d - 1))}
              accessibilityLabel="Menos um dia"
            >
              <MaterialCommunityIcons name="minus" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={[globalStyles.habitoContadorTexto, { flex: 1 }]}>
              {dias} {dias === 1 ? 'dia' : 'dias'} · até {dataCurta(ate)}
            </Text>
            <TouchableOpacity
              style={[globalStyles.mercadoQuantidadeBotao, { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }]}
              onPress={() => setDias((d) => Math.min(PAUSA_MAX_DIAS, d + 1))}
              accessibilityLabel="Mais um dia"
            >
              <MaterialCommunityIcons name="plus" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {habito ? (
            <>
              <Text style={[globalStyles.helperText, { marginTop: 10 }]}>
                Sobram {diasDePausaRestantes(habito, ano)} de {PAUSA_DIAS_POR_ANO} dias de pausa em {ano}.
              </Text>
              {!!resultados[0]?.erro && <Text style={globalStyles.notificacoesAviso}>{resultados[0].erro}</Text>}
            </>
          ) : (
            <View style={{ marginTop: 12, gap: 6 }}>
              {resultados.map(({ h, erro }) => (
                <View key={h.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                  <MaterialCommunityIcons
                    name={erro ? 'close-circle-outline' : 'pause-circle-outline'}
                    size={18}
                    color={erro ? colors.pending : colors.textSecondary}
                  />
                  <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>
                    {h.nome}
                    {erro ? ` — não pausa: ${erro}` : ''}
                  </Text>
                </View>
              ))}
              {!resultados.length && <Text style={globalStyles.helperText}>Nenhum hábito ativo.</Text>}
            </View>
          )}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
