import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AlertaModal from '../AlertaModal';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { fundoSuave } from '../../styles/coresDoHabito';
import { textoArquivado, chamaDoHabito, textoChama, resumoDoConcluido, textoDoFim, dataCurta } from '../../utils/habitos';

// Hábitos arquivados (1.24.0): o histórico fica guardado. Para voltar, a
// pessoa escolhe "Retomar de onde parei" (mesmo hábito, histórico e recorde;
// o tempo parado não conta como falta) ou "Começar do zero" (um novo; este
// continua aqui). Excluir apaga de vez (confirmação dentro desta janela).
// 1.24.1: com `concluidos`, a mesma janela lista os concluídos (hábitos com fim):
// o resumo ("21 dias · cumpriu 20") e só "Fazer de novo" (um novo, do zero).
export default function ArquivadosModal({ visivel, arquivados, hoje, concluidos = false, aoRetomar, aoDoZero, aoExcluir, aoFechar, onDismiss }) {
  const insets = useSafeAreaInsets();
  const [excluir, setExcluir] = useState(null);
  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={[globalStyles.modalContainer, { paddingBottom: 20 + insets.bottom }]}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{concluidos ? 'Concluídos' : 'Arquivados'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView>
          {!arquivados.length && <Text style={globalStyles.helperText}>{concluidos ? 'Nenhum hábito concluído.' : 'Nenhum hábito arquivado.'}</Text>}
          {arquivados.map((h) => {
            const { melhor, unidade } = chamaDoHabito(h, hoje);
            return (
              <View key={h.id} style={[globalStyles.habitoArquivado, { padding: 12, marginBottom: 10 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={[globalStyles.habitoIcone, fundoSuave(h.cor)]}>
                    <MaterialCommunityIcons name={h.icone} size={22} color={h.cor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={globalStyles.habitoNome}>{h.nome}</Text>
                    {concluidos ? (
                      <>
                        <Text style={globalStyles.listItemSubtitle}>
                          Concluído em {dataCurta(h.concluidoEm)} · {resumoDoConcluido(h, hoje).texto}
                        </Text>
                        {h.fim?.tipo === 'proposito' && <Text style={globalStyles.habitoFimTexto}>{textoDoFim(h, hoje)}</Text>}
                      </>
                    ) : (
                      <Text style={globalStyles.listItemSubtitle}>
                        {textoArquivado(h)}
                        {melhor > 0 ? ` · recorde: ${textoChama(melhor, unidade)}` : ''}
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => setExcluir(h)} style={{ padding: 6 }} accessibilityLabel={`Excluir ${h.nome}`}>
                    <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  {!concluidos && (
                    <TouchableOpacity style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]} onPress={() => aoRetomar(h)}>
                      <Text style={globalStyles.botaoContornoTexto}>Retomar de onde parei</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]} onPress={() => aoDoZero(h)}>
                    <Text style={globalStyles.botaoContornoTexto}>{concluidos ? 'Fazer de novo' : 'Começar do zero'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
        <AlertaModal
          visible={!!excluir}
          onClose={() => setExcluir(null)}
          titulo="Excluir hábito?"
          mensagem={`${excluir?.nome || 'O hábito'} sai do app com todo o histórico.`}
          icone="trash-can-outline"
          corIcone={colors.error}
          botoes={[
            { texto: 'Cancelar', onPress: () => setExcluir(null) },
            {
              texto: 'Excluir',
              style: 'destructive',
              onPress: () => {
                const h = excluir;
                setExcluir(null);
                aoExcluir(h);
              },
            },
          ]}
        />
      </View>
    </JanelaModal>
  );
}
