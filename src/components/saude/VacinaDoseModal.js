import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { formatarDataParaExibicao, normalizarParaISO } from '../../utils/formatarData';
import { textoOutrosNomes } from '../../utils/vacinas';

// Vacinas (1.19.0): marcar uma dose como tomada — ou, nas que se repetem
// (gripe, dT), registrar mais uma aplicação. Pergunta quando (ou "não lembro
// a data"), onde (SUS ou particular) e qual vacina, quando há mais de uma
// (pneumocócica 10/13/15/20, Penta ou Hexa...) — regra do usuário: a mesma
// dose vale para os dois calendários.
// `item`: da vacinasDoMembro (utils/vacinas.js). `aplicacoes`: as anteriores
// (só nas que se repetem). `aoSalvar({ data, variante, onde })`.
const ONDE = [
  { id: 'sus', rotulo: 'SUS' },
  { id: 'particular', rotulo: 'Particular' },
];

export default function VacinaDoseModal({
  visivel,
  item,
  aplicacoes = [],
  aoSalvar,
  aoDesmarcar,
  aoNaoTomou,
  aoRemoverAplicacao,
  esquema = null,
  aoTrocarInicio,
  aoDesfazerAntes,
  aoFechar,
  onDismiss,
  proprio = true, // 1.23.7: "Tomei" para o dono da conta, "Tomou" para outra pessoa
}) {
  const recorrente = item?.tipo === 'recorrente';
  const atual = !recorrente && item?.estado === 'tomada' ? item.registro : null;
  const [data, setData] = useState('');
  const [semData, setSemData] = useState(false);
  const [onde, setOnde] = useState(null);
  const [variante, setVariante] = useState(null);
  // 1.20.20 (gripe da criança): a dose é do início ou de campanha?
  const [inicio, setInicio] = useState(null);

  useEffect(() => {
    if (!visivel) return;
    setData(atual?.data ? formatarDataParaExibicao(atual.data) : formatarDataParaExibicao(normalizarParaISO(new Date())));
    setSemData(!!atual && !atual.data);
    setOnde(atual?.onde || (item?.rede === 'particular' ? 'particular' : 'sus'));
    setVariante(atual?.variante || null);
    setInicio(null);
  }, [visivel]);

  if (!item) return null;
  const variantes = item.vacina?.variantes || [];

  // Pergunta "início ou campanha?" só enquanto o início não está completo.
  const perguntarInicio = recorrente && !!esquema?.mostrar && !esquema.completo;
  const primeiraDoInicio = perguntarInicio && esquema.inicio.length === 0;
  const OPCOES_INICIO = primeiraDoInicio
    ? [
        { id: 'sim', rotulo: 'Sim, é a primeira', explica: 'O app pede a 2ª dose, 30 dias depois' },
        { id: 'nao', rotulo: 'Não, já tomou antes', explica: 'Vai para Campanhas; o início fica como feito antes' },
        { id: 'naoSei', rotulo: 'Não sei', explica: 'Vai para Campanhas; dá para trocar depois' },
      ]
    : [
        { id: 'sim', rotulo: 'Sim, é a 2ª do início', explica: 'Uns 30 dias depois da 1ª' },
        { id: 'naoSei', rotulo: 'Não, é de campanha', explica: 'Vai para Campanhas' },
      ];
  const pronto = !perguntarInicio || !!inicio;
  const salvar = () =>
    pronto &&
    aoSalvar({
      data: semData ? null : normalizarParaISO(data),
      variante: variante || null,
      onde: onde || null,
      ...(perguntarInicio ? { inicio: inicio === 'sim', inicioAntes: inicio === 'nao' } : {}),
    });

  const chips = (opcoes, valor, mudar) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {opcoes.map((o) => {
        const ativo = valor === o.id;
        return (
          <TouchableOpacity
            key={o.id}
            style={[globalStyles.mercadoChip, { paddingHorizontal: 14, paddingVertical: 8 }, ativo && globalStyles.mercadoChipAtivo]}
            onPress={() => mudar(ativo ? null : o.id)}
          >
            <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{o.rotulo}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={[globalStyles.modalTitle, { flex: 1 }]} numberOfLines={2}>
            {item.vacina?.nome} · {item.def?.rotulo}
          </Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              {atual && aoDesmarcar ? (
                <TouchableOpacity style={globalStyles.deleteButton} onPress={aoDesmarcar}>
                  <Text style={globalStyles.deleteButtonText}>Desmarcar</Text>
                </TouchableOpacity>
              ) : (
                <View />
              )}
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]} onPress={salvar} disabled={!pronto}>
                  <Text style={globalStyles.saveButtonText}>{recorrente ? 'Registrar' : proprio ? 'Tomei' : 'Tomou'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.helperText}>Previne: {item.vacina?.previne}.</Text>
          {!!textoOutrosNomes(item.vacina) && <Text style={globalStyles.helperText}>{textoOutrosNomes(item.vacina)}</Text>}
          {!!(item.nota || item.def?.nota) && <Text style={globalStyles.helperText}>{item.nota || item.def.nota}</Text>}

          {recorrente && (aplicacoes.length > 0 || !!esquema?.antes) && (
            <>
              <Text style={[globalStyles.label, { marginTop: 16 }]}>
                {aplicacoes.length === 1 ? 'Dose registrada' : `Todas as doses registradas (${aplicacoes.length})`}
              </Text>
              {aplicacoes.length > 1 && <Text style={globalStyles.helperText}>De todos os anos, da mais recente para a mais antiga.</Text>}
              {aplicacoes.map((a) => (
                <View key={a.id} style={[globalStyles.rowBetween, { paddingVertical: 6 }]}>
                  <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>
                    {[a.data ? formatarDataParaExibicao(a.data).replace(/-/g, '/') : 'Data não lembrada', a.onde === 'particular' ? 'Particular' : a.onde === 'sus' ? 'SUS' : null, a.variante]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {/* 1.20.20: tocar troca entre início e campanha */}
                  {!!esquema?.mostrar && !esquema.antes && (
                    <TouchableOpacity
                      style={[globalStyles.mercadoChip, { paddingHorizontal: 10, paddingVertical: 4, marginRight: 14 }]}
                      onPress={() => aoTrocarInicio?.(a.id, !esquema.inicio.some((x) => x.id === a.id))}
                    >
                      <Text style={esquema.inicio.some((x) => x.id === a.id) ? globalStyles.vacinaInicioTag : globalStyles.vacinaCampanhaTexto}>
                        {esquema.inicio.some((x) => x.id === a.id) ? 'Início' : 'Campanha'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => aoRemoverAplicacao?.(a.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
              {!!esquema?.antes && (
                <View style={[globalStyles.rowBetween, { paddingVertical: 6 }]}>
                  <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>Início feito antes (sem data)</Text>
                  <TouchableOpacity onPress={aoDesfazerAntes} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.error} />
                  </TouchableOpacity>
                </View>
              )}
              {!!esquema?.mostrar && !esquema.antes && (
                <Text style={[globalStyles.helperText, { marginTop: 4 }]}>Toque em "Início" ou "Campanha" para trocar.</Text>
              )}
              {item.segundaDose && (
                <Text style={[globalStyles.helperText, { marginTop: 4 }]}>
                  O início tem só 1 dose, por isso o app pede a 2ª. Se essa dose foi de campanha (já tinha tomado antes), toque em
                  "Início" para trocar.
                </Text>
              )}
              <Text style={[globalStyles.label, { marginTop: 12 }]}>Nova aplicação</Text>
            </>
          )}

          {perguntarInicio && (
            <>
              <Text style={[globalStyles.label, { marginTop: 16 }]}>
                {primeiraDoInicio ? 'É a primeira dose de gripe da vida?' : 'É a 2ª dose do início?'}
              </Text>
              {primeiraDoInicio && (
                <Text style={globalStyles.helperText}>Na primeira vez, a criança até 8 anos toma 2 doses, com 30 dias entre elas. Depois, 1 por ano.</Text>
              )}
              <View style={{ gap: 8, marginTop: 8 }}>
                {OPCOES_INICIO.map((o) => (
                  <TouchableOpacity
                    key={o.id}
                    style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 10 }, inicio === o.id && globalStyles.mercadoChipAtivo]}
                    onPress={() => setInicio(o.id)}
                  >
                    <Text style={[globalStyles.listItemTitle, inicio === o.id && globalStyles.modalOptionTextSelected]}>{o.rotulo}</Text>
                    <Text style={globalStyles.listItemSubtitle}>{o.explica}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <Text style={[globalStyles.label, { marginTop: 16 }]}>Quando?</Text>
          {!semData && <SeletorData value={data} onChangeText={setData} />}
          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}
            onPress={() => setSemData((s) => !s)}
          >
            <MaterialCommunityIcons
              name={semData ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={22}
              color={semData ? colors.primary : colors.textSecondary}
              style={{ marginRight: 8 }}
            />
            <Text style={globalStyles.listItemTitle}>Não lembro a data</Text>
          </TouchableOpacity>

          <Text style={[globalStyles.label, { marginTop: 12 }]}>Onde?</Text>
          {chips(ONDE, onde, setOnde)}

          {variantes.length > 0 && (
            <>
              <Text style={[globalStyles.label, { marginTop: 16 }]}>Qual vacina? (opcional)</Text>
              {chips(
                [...variantes.map((v) => ({ id: v, rotulo: v })), { id: 'Não sei', rotulo: 'Não sei' }],
                variante,
                setVariante
              )}
              {/* 1.20.6: a mais comum no lugar marcado em "Onde?" (nenhuma opção some) */}
              {!!item.vacina?.dicas?.[onde] && (
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 8 }}>
                  <MaterialCommunityIcons name="lightbulb-on-outline" size={18} color={colors.textSecondary} style={{ marginRight: 6, marginTop: 1 }} />
                  <Text style={[globalStyles.helperText, { flex: 1 }]}>{item.vacina.dicas[onde]}</Text>
                </View>
              )}
            </>
          )}

          {item.estado === 'semRegistro' && aoNaoTomou && (
            <TouchableOpacity style={[globalStyles.botaoContorno, { marginTop: 24, paddingVertical: 10 }]} onPress={aoNaoTomou}>
              <Text style={globalStyles.botaoContornoTexto}>{proprio ? 'Não tomei' : 'Não tomou'}</Text>
            </TouchableOpacity>
          )}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
