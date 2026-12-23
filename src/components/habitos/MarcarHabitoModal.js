import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import EscolhaEmChips from '../EscolhaEmChips';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { fundoSuave, fundoCheio, bordaCor, textoCor } from '../../styles/coresDoHabito';
import { tituloDoDia, textoMeta, minutosDoJejum, textoHoras, emAndamento } from '../../utils/habitos';

// Marcar um dia de um hábito (1.24.0) — hoje ou um dia que passou. Muda com o tipo:
//   sim/não: Feito / Não fiz;  quantidade e tempo: − valor + (e "Meta");
//   intensidade: tipo de treino, nível e, se o hábito pede, os minutos;
//   parar: Não escorreguei / Escorreguei;  jejum: Consegui / Quebrei o jejum (horas: quantas horas,
//   e o que o cronômetro marcou).  Em todos, uma anotação opcional.
// `aoSalvar(registro)`: o registro do dia, ou null para limpar o dia.
function Passo({ valor, passo, aoMudar, texto }) {
  return (
    <View style={[globalStyles.habitoContador, { flexDirection: 'row', alignItems: 'center', padding: 8, gap: 12 }]}>
      <TouchableOpacity
        style={[globalStyles.mercadoQuantidadeBotao, { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }]}
        onPress={() => aoMudar(Math.max(0, valor - passo))}
        accessibilityLabel={`Menos ${passo}`}
      >
        <MaterialCommunityIcons name="minus" size={22} color={colors.textPrimary} />
      </TouchableOpacity>
      <Text style={[globalStyles.habitoContadorValor, { flex: 1 }]}>{texto}</Text>
      <TouchableOpacity
        style={[globalStyles.mercadoQuantidadeBotao, { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }]}
        onPress={() => aoMudar(valor + passo)}
        accessibilityLabel={`Mais ${passo}`}
      >
        <MaterialCommunityIcons name="plus" size={22} color={colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
}

export default function MarcarHabitoModal({ visivel, habito, dia, hoje, aoSalvar, aoFechar, onDismiss }) {
  const h = habito;
  const [reg, setReg] = useState({});

  useEffect(() => {
    if (!visivel || !h) return;
    const atual = h.registros?.[dia] || {};
    // Intensidade sem marcação: já vem com o nível do meio, para um toque só.
    if (h.tipo === 'intensidade' && !atual.nivel && !atual.naoFez && h.niveis?.length) {
      setReg({ ...atual, nivel: h.niveis[Math.floor((h.niveis.length - 1) / 2)] });
    } else setReg(atual);
  }, [visivel, h?.id, dia]);

  if (!h) return <JanelaModal visivel={false} />;
  const mudar = (dados) => setReg((r) => ({ ...r, naoFez: undefined, ...dados }));
  const unidade = h.tipo === 'tempo' ? 'min' : h.unidade || '';
  const temAlgo = Object.keys(h.registros?.[dia] || {}).length > 0;

  // Sim/não e "Feito" de quem não tem variação: o botão grande.
  const feito = !!reg.feito;
  const naoFez = !!reg.naoFez;

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <View style={[globalStyles.habitoIcone, fundoSuave(h.cor)]}>
              <MaterialCommunityIcons name={h.icone} size={22} color={h.cor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.modalTitle} numberOfLines={1}>{h.nome}</Text>
              <Text style={globalStyles.listItemSubtitle}>{tituloDoDia(dia, hoje)}{h.meta || h.tipo === 'jejum' ? ` · ${h.tipo === 'jejum' ? '' : 'meta '}${textoMeta(h)}` : ''}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {temAlgo ? (
                <TouchableOpacity style={globalStyles.cancelButton} onPress={() => aoSalvar(null)}>
                  <Text style={globalStyles.cancelButtonText}>Limpar dia</Text>
                </TouchableOpacity>
              ) : (
                <View />
              )}
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={globalStyles.saveButton} onPress={() => aoSalvar(reg)}>
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          {h.tipo === 'simNao' && (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <TouchableOpacity
                style={[globalStyles.habitoOpcaoGrande, { flex: 1, padding: 14 }, feito && fundoCheio(h.cor), feito && bordaCor(h.cor)]}
                onPress={() => mudar({ feito: !feito || undefined })}
              >
                <MaterialCommunityIcons name="check-bold" size={22} color={feito ? colors.background : colors.textPrimary} />
                <Text style={feito ? globalStyles.habitoOpcaoGrandeTextoEscuro : globalStyles.habitoOpcaoGrandeTexto}>Feito</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[globalStyles.habitoOpcaoGrande, { flex: 1, padding: 14 }, naoFez && globalStyles.mercadoChipAtivo]}
                onPress={() => setReg((r) => ({ nota: r.nota, naoFez: !naoFez || undefined }))}
              >
                <MaterialCommunityIcons name="close" size={22} color={colors.textPrimary} />
                <Text style={globalStyles.habitoOpcaoGrandeTexto}>Não fiz</Text>
              </TouchableOpacity>
            </View>
          )}

          {(h.tipo === 'quantidade' || h.tipo === 'tempo') && (
            <>
              <Text style={globalStyles.label}>{h.tipo === 'tempo' ? 'Quanto tempo?' : 'Quanto?'}</Text>
              <Passo valor={reg.v || 0} passo={h.tipo === 'tempo' ? 5 : 1} aoMudar={(v) => mudar({ v: v || undefined })} texto={`${reg.v || 0} de ${h.meta} ${unidade}`} />
              <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                <TouchableOpacity onPress={() => mudar({ v: h.meta })} style={{ paddingVertical: 8 }}>
                  <Text style={[globalStyles.textoAcaoPequena, textoCor(h.cor)]}>Bati a meta</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setReg((r) => ({ nota: r.nota, naoFez: !naoFez || undefined }))} style={{ paddingVertical: 8 }}>
                  <Text style={globalStyles.textoAcaoPequena}>{naoFez ? 'Desfazer "não fiz"' : 'Não fiz'}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {h.tipo === 'intensidade' && (
            <>
              {!!h.variacoes?.length && (
                <>
                  <Text style={globalStyles.label}>Qual?</Text>
                  <EscolhaEmChips
                    opcoes={h.variacoes.map((v) => ({ id: v, rotulo: v }))}
                    marcado={(id) => reg.variacao === id}
                    aoTocar={(id) => mudar({ variacao: reg.variacao === id ? undefined : id })}
                  />
                </>
              )}
              <Text style={globalStyles.label}>Intensidade</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(h.niveis || []).map((n) => {
                  const marcado = reg.nivel === n && !naoFez;
                  return (
                    <TouchableOpacity
                      key={n}
                      style={[globalStyles.habitoOpcaoGrande, { flex: 1, paddingVertical: 14 }, marcado && fundoCheio(h.cor), marcado && bordaCor(h.cor)]}
                      onPress={() => mudar({ nivel: n })}
                    >
                      <Text style={marcado ? globalStyles.habitoOpcaoGrandeTextoEscuro : globalStyles.habitoOpcaoGrandeTexto}>{n}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {h.anotarTempo && !naoFez && (
                <>
                  <Text style={globalStyles.label}>Tempo</Text>
                  <Passo valor={reg.min || 0} passo={5} aoMudar={(v) => mudar({ min: v || undefined })} texto={`${reg.min || 0} min`} />
                </>
              )}
              <TouchableOpacity onPress={() => setReg((r) => ({ nota: r.nota, naoFez: !naoFez || undefined }))} style={{ paddingVertical: 10 }}>
                <Text style={globalStyles.textoAcaoPequena}>{naoFez ? 'Desfazer "não fui"' : 'Não fui neste dia'}</Text>
              </TouchableOpacity>
            </>
          )}

          {h.tipo === 'parar' && (
            <>
              <Text style={globalStyles.label}>Neste dia</Text>
              <EscolhaEmChips
                opcoes={[
                  { id: false, rotulo: 'Não escorreguei' },
                  { id: true, rotulo: 'Escorreguei' },
                ]}
                marcado={(id) => !!reg.escorregou === id}
                aoTocar={(id) => setReg((r) => ({ nota: r.nota, escorregou: id || undefined }))}
              />
              {!!reg.escorregou && <Text style={globalStyles.helperText}>A chama recomeça do zero, mas a % do mês continua contando. Acontece — amanhã é outro dia.</Text>}
            </>
          )}

          {h.tipo === 'jejum' && (
            <>
              {h.jejum?.modo === 'horas' && !!reg.inicio && (
                <Text style={[globalStyles.helperText, { marginTop: 8 }]}>
                  {emAndamento(reg) ? 'Em jejum há ' : 'Cronômetro: '}
                  {textoHoras(minutosDoJejum(reg, Date.now()))}
                </Text>
              )}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                <TouchableOpacity
                  style={[globalStyles.habitoOpcaoGrande, { flex: 1, padding: 14 }, !!reg.feito && !reg.quebrou && fundoCheio(h.cor), !!reg.feito && !reg.quebrou && bordaCor(h.cor)]}
                  onPress={() =>
                    setReg((r) => ({
                      ...(h.jejum?.modo === 'horas' && r.inicio ? { inicio: r.inicio, fim: r.fim } : {}),
                      nota: r.nota,
                      feito: true,
                      horas: h.jejum?.modo === 'horas' && !r.inicio ? r.horas || h.jejum.horas || 12 : undefined,
                    }))
                  }
                >
                  <MaterialCommunityIcons name="check-bold" size={22} color={reg.feito && !reg.quebrou ? colors.background : colors.textPrimary} />
                  <Text style={reg.feito && !reg.quebrou ? globalStyles.habitoOpcaoGrandeTextoEscuro : globalStyles.habitoOpcaoGrandeTexto}>Consegui</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[globalStyles.habitoOpcaoGrande, { flex: 1, padding: 14 }, !!reg.quebrou && globalStyles.mercadoChipAtivo]}
                  onPress={() => setReg((r) => ({ ...(r.inicio ? { inicio: r.inicio, fim: r.fim || Date.now() } : {}), nota: r.nota, quebrou: true }))}
                >
                  <MaterialCommunityIcons name="close" size={22} color={colors.habitSlip} />
                  <Text style={globalStyles.habitoOpcaoGrandeTexto}>Quebrei o jejum</Text>
                </TouchableOpacity>
              </View>
              {h.jejum?.modo === 'horas' && !!reg.feito && !reg.inicio && (
                <>
                  <Text style={globalStyles.label}>Quantas horas?</Text>
                  <Passo valor={reg.horas || 0} passo={1} aoMudar={(v) => mudar({ horas: v || 1 })} texto={`${reg.horas || 0} h`} />
                </>
              )}
              {!!reg.quebrou && <Text style={globalStyles.helperText}>A chama recomeça do zero, mas a % do mês continua contando. Acontece — amanhã é outro dia.</Text>}
            </>
          )}

          {(h.tipo !== 'intensidade' && !!h.variacoes?.length) && (
            <>
              <Text style={globalStyles.label}>Qual?</Text>
              <EscolhaEmChips
                opcoes={h.variacoes.map((v) => ({ id: v, rotulo: v }))}
                marcado={(id) => reg.variacao === id}
                aoTocar={(id) => mudar({ variacao: reg.variacao === id ? undefined : id })}
              />
            </>
          )}

          <Text style={globalStyles.label}>Anotação (opcional)</Text>
          <TextInput
            style={globalStyles.input}
            value={reg.nota || ''}
            onChangeText={(t) => setReg((r) => ({ ...r, nota: t }))}
            placeholder={h.tipo === 'intensidade' ? 'Ex.: aumentei a carga no supino' : 'Como foi?'}
            placeholderTextColor={colors.textSecondary}
          />
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
