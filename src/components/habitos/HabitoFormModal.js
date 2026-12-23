import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import AlertaModal from '../AlertaModal';
import SeletorHora from '../SeletorHora';
import EscolhaEmChips from '../EscolhaEmChips';
import SeletorData from '../SeletorData';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { normalizarParaISO } from '../../utils/formatarData';
import { fundoCheio, fundoSuave, bordaCor, textoCor } from '../../styles/coresDoHabito';
import {
  MODELOS, TIPOS, PERIODOS, ICONES, LETRAS_DIAS, DIAS_CURTOS,
  formularioDe, formularioDoHabito, faltaNoFormulario, arquivadoComMesmoNome, textoArquivado,
  isoDe, somarDiasISO, dataCurta, diaDaSemanaISO, HORAS_DE_JEJUM, precisaPerguntarRetroativo,
} from '../../utils/habitos';

// Criar/editar um hábito (1.24.0). Novo: primeiro os modelos prontos — escolher
// um abre este formulário já preenchido (não cria sozinho, pedido do usuário) —
// ou "Começar do zero". Se o nome é o de um hábito arquivado, pergunta
// "Retomar de onde parei" (aoRetomar) ou "Começar do zero" (cria outro).
// Editar: "Arquivar" e "Excluir" (confirmação desenhada dentro desta janela).
const PALETA = colors.habitPalette;

// Lista de nomes editável (níveis, variações): chips com ✕ e um campo para adicionar.
function ListaDeNomes({ nomes, aoMudar, placeholder, minimo = 0 }) {
  const [novo, setNovo] = useState('');
  const somar = () => {
    const t = novo.trim();
    if (t && !nomes.includes(t)) aoMudar([...nomes, t]);
    setNovo('');
  };
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        {nomes.map((n) => (
          <View key={n} style={[globalStyles.mercadoChip, { flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 4, paddingVertical: 4 }]}>
            <Text style={globalStyles.modalOptionText}>{n}</Text>
            {nomes.length > minimo && (
              <TouchableOpacity onPress={() => aoMudar(nomes.filter((x) => x !== n))} style={{ padding: 4 }} accessibilityLabel={`Tirar ${n}`}>
                <MaterialCommunityIcons name="close" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          style={[globalStyles.input, { flex: 1 }]}
          value={novo}
          onChangeText={setNovo}
          onSubmitEditing={somar}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          returnKeyType="done"
        />
        <TouchableOpacity
          style={[globalStyles.saveButton, { paddingHorizontal: 14, justifyContent: 'center' }, !novo.trim() && globalStyles.botaoDesabilitado]}
          disabled={!novo.trim()}
          onPress={somar}
        >
          <Text style={globalStyles.saveButtonText}>Adicionar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// − n + (vezes por semana)
function Contador({ valor, min, max, aoMudar, texto }) {
  return (
    <View style={[globalStyles.habitoContador, { flexDirection: 'row', alignItems: 'center', padding: 8, gap: 12 }]}>
      <TouchableOpacity
        style={[globalStyles.mercadoQuantidadeBotao, { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }]}
        onPress={() => aoMudar(Math.max(min, valor - 1))}
        accessibilityLabel="Menos"
      >
        <MaterialCommunityIcons name="minus" size={22} color={colors.textPrimary} />
      </TouchableOpacity>
      <Text style={[globalStyles.habitoContadorTexto, { flex: 1 }]}>{texto}</Text>
      <TouchableOpacity
        style={[globalStyles.mercadoQuantidadeBotao, { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }]}
        onPress={() => aoMudar(Math.min(max, valor + 1))}
        accessibilityLabel="Mais"
      >
        <MaterialCommunityIcons name="plus" size={22} color={colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
}

export default function HabitoFormModal({ visivel, habito = null, habitos = [], aoSalvar, aoRetomar, aoArquivar, aoExcluir, aoFechar, onDismiss }) {
  const [etapa, setEtapa] = useState('modelos'); // 'modelos' | 'form'
  const [form, setForm] = useState(() => formularioDe(null, PALETA));
  const [confirmar, setConfirmar] = useState(null); // 'excluir' | 'arquivar'
  const [mesmoNome, setMesmoNome] = useState(null); // hábito arquivado com o mesmo nome
  // Variações ficam escondidas até a pessoa ligar a chave (sem campo vazio à toa).
  const [comVariacoes, setComVariacoes] = useState(false);
  // "Tem um horário do dia?" (1.24.2): desligado = Qualquer hora.
  const [comPeriodo, setComPeriodo] = useState(false);

  useEffect(() => {
    if (!visivel) return;
    setEtapa(habito ? 'form' : 'modelos');
    setForm(habito ? formularioDoHabito(habito) : formularioDe(null, PALETA));
    setComVariacoes(!!habito?.variacoes?.length);
    setComPeriodo(!!habito && (habito.periodo || 'qualquer') !== 'qualquer');
    setConfirmar(null);
    setMesmoNome(null);
  }, [visivel]);

  const mudar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  // Jejum: já vem com "Até acontecer algo" e, no dia inteiro, a pergunta das 21:00.
  const escolherTipo = (tipo) =>
    setForm((f) => ({
      ...f,
      tipo,
      ...(tipo === 'jejum' && f.tipo !== 'jejum'
        ? { fim: f.fim || { tipo: 'proposito', texto: '' }, lembrete: f.lembrete || (f.jejum.modo === 'dia' ? { hora: '21:00' } : null) }
        : {}),
    }));
  const mudarJejum = (dados) => setForm((f) => ({ ...f, jejum: { ...f.jejum, ...dados } }));
  const mudarFrequencia = (dados) => setForm((f) => ({ ...f, frequencia: { ...f.frequencia, ...dados } }));
  const escolherModelo = (m) => {
    setForm(formularioDe(m, PALETA));
    setComVariacoes(!!m.variacoes?.length);
    setComPeriodo((m.periodo || 'qualquer') !== 'qualquer');
    setEtapa('form');
  };
  const falta = faltaNoFormulario(form);
  const salvar = () => {
    const arquivado = !habito && arquivadoComMesmoNome(habitos, form.nome);
    if (arquivado) setMesmoNome(arquivado);
    else aoSalvar(form);
  };
  const f = form.frequencia;

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{habito ? 'Editar hábito' : 'Novo hábito'}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {etapa === 'modelos' ? (
          <ScrollView>
            <Text style={[globalStyles.helperText, { marginBottom: 12 }]}>
              Escolha um modelo para começar já preenchido (dá para mudar tudo) ou comece do zero.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {MODELOS.map((m) => (
                <TouchableOpacity key={m.id} style={[globalStyles.habitoModelo, { width: '47%', padding: 12, gap: 6 }]} onPress={() => escolherModelo(m)}>
                  <MaterialCommunityIcons name={m.icone} size={24} color={PALETA[m.cor]} />
                  <Text style={globalStyles.listItemTitle}>{m.nome}</Text>
                  <Text style={globalStyles.listItemSubtitle}>{TIPOS.find((t) => t.id === m.tipo).nome}{m.meta ? ` · ${m.meta} ${m.tipo === 'tempo' ? 'min' : m.unidade}` : ''}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={[globalStyles.botaoContorno, { marginTop: 16, marginBottom: 24, paddingVertical: 12 }]} onPress={() => setEtapa('form')}>
              <MaterialCommunityIcons name="plus" size={18} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={globalStyles.botaoContornoTexto}>Começar do zero</Text>
            </TouchableOpacity>
          </ScrollView>
        ) : (
          <AreaFormulario
            rodape={
              <View style={globalStyles.buttonRow}>
                {habito ? (
                  <TouchableOpacity style={globalStyles.deleteButton} onPress={() => setConfirmar('excluir')}>
                    <Text style={globalStyles.deleteButtonText}>Excluir</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={globalStyles.cancelButton} onPress={() => setEtapa('modelos')}>
                    <Text style={globalStyles.cancelButtonText}>Modelos</Text>
                  </TouchableOpacity>
                )}
                <View style={globalStyles.rightButtons}>
                  <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                    <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[globalStyles.saveButton, !!falta && globalStyles.botaoDesabilitado]} disabled={!!falta} onPress={salvar}>
                    <Text style={globalStyles.saveButtonText}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            }
          >
            <Text style={globalStyles.label}>Nome</Text>
            <TextInput
              style={globalStyles.input}
              value={form.nome}
              onChangeText={(v) => mudar('nome', v)}
              placeholder={form.tipo === 'jejum' ? 'Ex.: Sem açúcar, Jejum de 16 h' : 'Ex.: Ler, Academia, Beber água'}
              placeholderTextColor={colors.textSecondary}
            />

            <Text style={globalStyles.label}>Ícone e cor</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
              {ICONES.map((nome) => {
                const marcado = form.icone === nome;
                return (
                  <TouchableOpacity
                    key={nome}
                    style={[globalStyles.habitoEscolhaIcone, { width: 44, height: 44 }, marcado && bordaCor(form.cor), marcado && fundoSuave(form.cor)]}
                    onPress={() => mudar('icone', nome)}
                    accessibilityLabel={`Ícone ${nome}`}
                  >
                    <MaterialCommunityIcons name={nome} size={22} color={marcado ? form.cor : colors.textSecondary} />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              {PALETA.map((cor, i) => (
                <TouchableOpacity
                  key={cor}
                  style={[globalStyles.habitoEscolhaCor, { width: 32, height: 32 }, fundoCheio(cor), form.cor === cor && globalStyles.habitoEscolhaCorMarcada]}
                  onPress={() => mudar('cor', cor)}
                  accessibilityLabel={`Cor ${i + 1}`}
                />
              ))}
            </View>

            <Text style={globalStyles.label}>Como você mede?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {TIPOS.map((t) => {
                const marcado = form.tipo === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[globalStyles.habitoTipo, { width: '48%', padding: 10 }, marcado && globalStyles.mercadoChipAtivo]}
                    onPress={() => escolherTipo(t.id)}
                  >
                    <Text style={marcado ? globalStyles.modalOptionTextSelected : globalStyles.listItemTitle}>{t.nome}</Text>
                    <Text style={globalStyles.listItemSubtitle}>{t.exemplo}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {(form.tipo === 'quantidade' || form.tipo === 'tempo') && (
              <>
                <Text style={globalStyles.label}>{form.tipo === 'tempo' ? 'Minutos por dia' : 'Meta por dia'}</Text>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <TextInput
                    style={[globalStyles.input, { width: 90 }]}
                    value={form.meta}
                    onChangeText={(v) => mudar('meta', v.replace(/\D/g, ''))}
                    keyboardType="number-pad"
                    placeholder={form.tipo === 'tempo' ? '20' : '8'}
                    placeholderTextColor={colors.textSecondary}
                  />
                  {form.tipo === 'tempo' ? (
                    <Text style={globalStyles.listItemSubtitle}>min</Text>
                  ) : (
                    <TextInput
                      style={[globalStyles.input, { flex: 1 }]}
                      value={form.unidade}
                      onChangeText={(v) => mudar('unidade', v)}
                      placeholder="copos, páginas, vezes…"
                      placeholderTextColor={colors.textSecondary}
                    />
                  )}
                </View>
              </>
            )}

            {form.tipo === 'intensidade' && (
              <>
                <Text style={globalStyles.label}>Níveis de intensidade</Text>
                <ListaDeNomes nomes={form.niveis} aoMudar={(v) => mudar('niveis', v)} placeholder="Outro nível" minimo={1} />
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                  <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>Anotar também o tempo (min)</Text>
                  <Switch
                    value={form.anotarTempo}
                    onValueChange={(v) => mudar('anotarTempo', v)}
                    trackColor={{ false: colors.surface, true: colors.primary }}
                    thumbColor={colors.textOnColor}
                  />
                </View>
              </>
            )}

            {form.tipo === 'jejum' && (
              <>
                <Text style={globalStyles.label}>Quanto tempo sem?</Text>
                <EscolhaEmChips
                  opcoes={[
                    { id: 'dia', rotulo: 'Dia inteiro' },
                    { id: 'horas', rotulo: 'Algumas horas' },
                  ]}
                  marcado={(id) => form.jejum.modo === id}
                  aoTocar={(id) => mudarJejum({ modo: id })}
                />
                {form.jejum.modo === 'dia' ? (
                  <Text style={globalStyles.helperText}>Todo dia, no horário do lembrete, o app pergunta se você conseguiu.</Text>
                ) : (
                  <>
                    <EscolhaEmChips
                      opcoes={[
                        { id: true, rotulo: 'Com tempo marcado' },
                        { id: false, rotulo: 'Sem tempo marcado' },
                      ]}
                      marcado={(id) => form.jejum.comTempo === id}
                      aoTocar={(id) => mudarJejum({ comTempo: id })}
                    />
                    {form.jejum.comTempo ? (
                      <>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                          {HORAS_DE_JEJUM.map((n) => {
                            const marcado = form.jejum.horas === String(n);
                            return (
                              <TouchableOpacity
                                key={n}
                                style={[globalStyles.mercadoChip, { paddingHorizontal: 14, paddingVertical: 8 }, marcado && globalStyles.mercadoChipAtivo]}
                                onPress={() => mudarJejum({ horas: String(n) })}
                              >
                                <Text style={marcado ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{n} h</Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <TextInput
                            style={[globalStyles.input, { width: 90 }]}
                            value={form.jejum.horas}
                            onChangeText={(v) => mudarJejum({ horas: v.replace(/\D/g, '').slice(0, 3) })}
                            keyboardType="number-pad"
                            placeholder="16"
                            placeholderTextColor={colors.textSecondary}
                          />
                          <Text style={globalStyles.listItemSubtitle}>horas</Text>
                        </View>
                        <Text style={globalStyles.helperText}>Toque em "Comecei" e o app conta; quando completar, o celular avisa e o dia conta sozinho.</Text>
                      </>
                    ) : (
                      <Text style={globalStyles.helperText}>Toque em "Comecei" e, quando parar, em "Terminei": o app guarda quanto durou.</Text>
                    )}
                  </>
                )}
              </>
            )}

            {form.tipo !== 'parar' && (
              <>
                {form.tipo !== 'jejum' && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
                  <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>
                    {form.tipo === 'intensidade' ? 'Tem tipos de treino?' : 'Tem variações?'}
                  </Text>
                  <Switch
                    value={comVariacoes}
                    onValueChange={(v) => {
                      setComVariacoes(v);
                      if (!v) mudar('variacoes', []);
                    }}
                    trackColor={{ false: colors.surface, true: colors.primary }}
                    thumbColor={colors.textOnColor}
                  />
                </View>
                )}
                {comVariacoes && form.tipo !== 'jejum' && (
                  <>
                    <Text style={[globalStyles.helperText, { marginTop: 4 }]}>Você escolhe uma ao marcar o dia.</Text>
                    <Text style={[globalStyles.habitoExemplo, { marginBottom: 8 }]}>
                      Exemplos: Treino A e Treino B (academia) · Livro e Revista (leitura) · Rua e Esteira (caminhada)
                    </Text>
                    <ListaDeNomes nomes={form.variacoes} aoMudar={(v) => mudar('variacoes', v)} placeholder="Escreva uma variação" />
                  </>
                )}

                <Text style={globalStyles.label}>Frequência</Text>
                <EscolhaEmChips
                  opcoes={[
                    { id: 'todoDia', rotulo: 'Todo dia' },
                    { id: 'diasDaSemana', rotulo: 'Dias da semana' },
                    { id: 'vezesPorSemana', rotulo: 'Vezes por semana' },
                  ]}
                  marcado={(id) => f.tipo === id}
                  aoTocar={(id) => mudarFrequencia({ tipo: id })}
                />
                {f.tipo === 'diasDaSemana' && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    {LETRAS_DIAS.map((l, d) => {
                      const marcado = f.dias.includes(d);
                      return (
                        <TouchableOpacity
                          key={d}
                          style={[globalStyles.habitoDiaSemana, { width: 40, height: 40 }, marcado && globalStyles.mercadoChipAtivo]}
                          onPress={() => mudarFrequencia({ dias: marcado ? f.dias.filter((x) => x !== d) : [...f.dias, d] })}
                          accessibilityLabel={DIAS_CURTOS[d]}
                        >
                          <Text style={marcado ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{l}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
                {f.tipo === 'vezesPorSemana' && (
                  <Contador
                    valor={f.vezes}
                    min={1}
                    max={6}
                    aoMudar={(v) => mudarFrequencia({ vezes: v })}
                    texto={`${f.vezes} ${f.vezes === 1 ? 'vez' : 'vezes'} por semana`}
                  />
                )}
              </>
            )}

            {/* 1.24.3: começo retroativo — no passado pergunta se os dias contam como cumpridos. */}
            <Text style={globalStyles.label}>Quando começou?</Text>
            <SeletorData
              value={`${form.inicio.slice(8, 10)}-${form.inicio.slice(5, 7)}-${form.inicio.slice(0, 4)}`}
              onChangeText={(v) => {
                const iso = normalizarParaISO(v);
                if (iso) setForm((f) => ({ ...f, inicio: iso }));
              }}
            />
            <Text style={globalStyles.helperText}>
              {habito ? 'Dá para mudar para antes, se você já fazia antes de cadastrar.' : 'Já faz há um tempo? Escolha a data em que começou.'}
            </Text>
            {precisaPerguntarRetroativo(form, form.inicioOriginal || isoDe(new Date())) && (
              <>
                <Text style={globalStyles.label}>E os dias desde {dataCurta(form.inicio)}?</Text>
                <EscolhaEmChips
                  opcoes={[
                    { id: true, rotulo: 'Cumpri todos os dias' },
                    { id: false, rotulo: 'Vou marcar um por um' },
                  ]}
                  marcado={(id) => form.preencher === id}
                  aoTocar={(id) => mudar('preencher', id)}
                />
                <Text style={globalStyles.helperText}>
                  {form.preencher === false
                    ? 'Use as setinhas da semana para voltar e marcar cada dia.'
                    : 'Os dias já marcados, as pausas e as folgas ficam como estão.'}
                </Text>
              </>
            )}

            {/* 1.24.1: hábito com fim (por um número de dias ou até algo acontecer) — esses ganham "Concluir". */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={globalStyles.listItemTitle}>Tem um fim?</Text>
                <Text style={globalStyles.helperText}>Um desafio de 21 dias, um jejum até receber uma resposta…</Text>
              </View>
              <Switch
                value={!!form.fim}
                onValueChange={(v) => mudar('fim', v ? { tipo: 'data', dias: '21' } : null)}
                trackColor={{ false: colors.surface, true: colors.primary }}
                thumbColor={colors.textOnColor}
              />
            </View>
            {!!form.fim && (
              <>
                <EscolhaEmChips
                  opcoes={[
                    { id: 'data', rotulo: 'Por alguns dias' },
                    { id: 'proposito', rotulo: 'Até acontecer algo' },
                  ]}
                  marcado={(id) => form.fim.tipo === id}
                  aoTocar={(id) => mudar('fim', id === 'data' ? { tipo: 'data', dias: '21' } : { tipo: 'proposito', texto: '' })}
                />
                {form.fim.tipo === 'data' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TextInput
                      style={[globalStyles.input, { width: 90 }]}
                      value={form.fim.dias}
                      onChangeText={(v) => mudar('fim', { tipo: 'data', dias: v.replace(/\D/g, '').slice(0, 3) })}
                      keyboardType="number-pad"
                      placeholder="21"
                      placeholderTextColor={colors.textSecondary}
                    />
                    <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>
                      {Number(form.fim.dias) > 0
                        ? (() => {
                            const ate = somarDiasISO(habito?.inicio || isoDe(new Date()), Number(form.fim.dias) - 1);
                            return `dias · até ${DIAS_CURTOS[diaDaSemanaISO(ate)].toLowerCase()}, ${dataCurta(ate)}`;
                          })()
                        : 'dias'}
                    </Text>
                  </View>
                ) : (
                  <TextInput
                    style={globalStyles.input}
                    value={form.fim.texto}
                    onChangeText={(v) => mudar('fim', { tipo: 'proposito', texto: v })}
                    placeholder="Até quando? Ex.: receber a resposta"
                    placeholderTextColor={colors.textSecondary}
                  />
                )}
                <Text style={globalStyles.helperText}>
                  {form.fim.tipo === 'data' ? 'Quando acabar, o app pergunta se você concluiu (ou se quer estender).' : 'Quando acontecer, toque no hábito e em "Concluir".'}
                </Text>
              </>
            )}

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={globalStyles.listItemTitle}>Tem um horário do dia?</Text>
                <Text style={globalStyles.helperText}>Manhã, tarde ou noite — a lista fica agrupada assim.</Text>
              </View>
              <Switch
                value={comPeriodo}
                onValueChange={(v) => {
                  setComPeriodo(v);
                  mudar('periodo', v ? 'manha' : 'qualquer');
                }}
                trackColor={{ false: colors.surface, true: colors.primary }}
                thumbColor={colors.textOnColor}
              />
            </View>
            {comPeriodo && (
              <EscolhaEmChips
                opcoes={PERIODOS.filter((p) => p.id !== 'qualquer').map((p) => ({ id: p.id, rotulo: p.nome }))}
                marcado={(id) => form.periodo === id}
                aoTocar={(id) => mudar('periodo', id)}
              />
            )}

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={globalStyles.listItemTitle}>Lembrete no celular</Text>
                <Text style={globalStyles.helperText}>
                  {form.tipo === 'jejum'
                    ? form.jejum.modo === 'dia'
                      ? 'Pergunta se você conseguiu, com "Consegui" e "Quebrei o jejum".'
                      : 'Avisa a hora de começar, com o botão "Comecei".'
                    : f.tipo === 'vezesPorSemana' && form.tipo !== 'parar'
                      ? 'Só nos dias que faltam para completar a semana.'
                      : 'Não avisa no dia que já estiver feito.'}
                </Text>
              </View>
              <Switch
                value={!!form.lembrete}
                onValueChange={(v) => mudar('lembrete', v ? { hora: form.periodo === 'noite' ? '21:00' : form.periodo === 'tarde' ? '14:00' : '08:00' } : null)}
                trackColor={{ false: colors.surface, true: colors.primary }}
                thumbColor={colors.textOnColor}
              />
            </View>
            {!!form.lembrete && (
              <SeletorHora value={form.lembrete.hora} onChange={(h) => h && mudar('lembrete', { hora: h })} semHoraPermitido={false} />
            )}

            {!!falta && !!form.nome.trim() && <Text style={[globalStyles.helperText, textoCor(colors.pending), { marginTop: 12 }]}>{falta}</Text>}

            {habito && !habito.arquivadoEm && aoArquivar && (
              <TouchableOpacity style={[globalStyles.botaoContorno, { marginTop: 20, paddingVertical: 10 }]} onPress={() => setConfirmar('arquivar')}>
                <MaterialCommunityIcons name="archive-outline" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={globalStyles.botaoContornoTexto}>Arquivar</Text>
              </TouchableOpacity>
            )}
          </AreaFormulario>
        )}

        <AlertaModal
          visible={!!confirmar}
          onClose={() => setConfirmar(null)}
          titulo={confirmar === 'excluir' ? 'Excluir hábito?' : 'Arquivar hábito?'}
          mensagem={
            confirmar === 'excluir'
              ? `${habito?.nome || 'O hábito'} sai do app com todo o histórico. Para guardar o histórico, use "Arquivar".`
              : `${habito?.nome || 'O hábito'} sai da lista e os lembretes param. O histórico fica guardado e dá para retomar depois.`
          }
          icone={confirmar === 'excluir' ? 'trash-can-outline' : 'archive-outline'}
          corIcone={confirmar === 'excluir' ? colors.error : colors.primary}
          botoes={[
            { texto: 'Cancelar', onPress: () => setConfirmar(null) },
            {
              texto: confirmar === 'excluir' ? 'Excluir' : 'Arquivar',
              style: confirmar === 'excluir' ? 'destructive' : undefined,
              onPress: () => {
                const acao = confirmar;
                setConfirmar(null);
                if (acao === 'excluir') aoExcluir(habito);
                else aoArquivar(habito);
              },
            },
          ]}
        />
        <AlertaModal
          visible={!!mesmoNome}
          onClose={() => setMesmoNome(null)}
          titulo={`Você já teve "${mesmoNome?.nome || ''}"`}
          mensagem={
            mesmoNome
              ? `Está arquivado (${textoArquivado(mesmoNome)}). Retomar de onde parou mantém o histórico, o recorde e os marcos — o tempo parado não conta como falta. Começar do zero cria um novo; o antigo continua nos arquivados.`
              : ''
          }
          icone="archive-arrow-up-outline"
          corIcone={colors.primary}
          botoes={[
            { texto: 'Cancelar', onPress: () => setMesmoNome(null) },
            {
              texto: 'Do zero',
              onPress: () => {
                setMesmoNome(null);
                aoSalvar(form);
              },
            },
            {
              texto: 'Retomar',
              onPress: () => {
                const h = mesmoNome;
                setMesmoNome(null);
                aoRetomar(h, form);
              },
            },
          ]}
        />
      </View>
    </JanelaModal>
  );
}
