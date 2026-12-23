import { useState, useEffect, useLayoutEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { textoCor } from '../styles/coresDoHabito';
import { useHabitos } from '../hooks/useHabitos';
import { pedirPermissaoSeNuncaPediu } from '../services/notificacoes';
import AlertaModal from '../components/AlertaModal';
import SeletorHora from '../components/SeletorHora';
import EscolhaEmChips from '../components/EscolhaEmChips';
import {
  isoDe, dataDe, somarDiasISO, tituloDoDia, jejumAtual, metaDoJejum, passouDaMeta, minutosDoJejum, duracaoDoJejum,
  textoRelogio, textoHoras, comecarJejum, terminarJejum, quebrarJejum, estenderJejum, ajustarInicioJejum,
  erroDoHorario, cumpriu, pausaEm, estaArquivado,
} from '../utils/habitos';

// Cronômetro do jejum (1.24.2): a tela grande — um círculo que se enche até a
// meta e o relógio correndo no meio. Antes da meta: Estender (+2/+4/+8 h só
// deste jejum) e Quebrei o jejum; depois da meta o relógio segue até
// "Terminei" (vale o tempo real). Sem tempo marcado: Terminei. "Terminei em
// outro horário" e "Ajustar início" corrigem quem esqueceu de tocar na hora.
// O ajuste fica na própria tela (o seletor de hora já abre a janela dele).
const TAMANHO = 260;
const TRACO = 16;
const RAIO = (TAMANHO - TRACO) / 2;
const VOLTA = 2 * Math.PI * RAIO;
const horaDe = (ms) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const msDe = (iso, hora) => {
  const d = dataDe(iso);
  const [hh, mm] = hora.split(':').map(Number);
  d.setHours(hh, mm, 0, 0);
  return d.getTime();
};

export default function JejumScreen({ route, navigation }) {
  const { habitoId } = route.params;
  const { habitos, loading, atualizarHabito } = useHabitos();
  const h = habitos.find((x) => x.id === habitoId) || null;
  const [agora, setAgora] = useState(Date.now());
  const [ajuste, setAjuste] = useState(null); // { qual: 'inicio' | 'fim', dia, hora }
  const [confirmarQuebra, setConfirmarQuebra] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useLayoutEffect(() => {
    navigation.setOptions({ title: h?.nome || 'Jejum' });
  }, [navigation, h?.nome]);

  if (loading || !h) {
    return (
      <View style={globalStyles.loadingContainer}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const hoje = isoDe(new Date(agora));
  const correndo = jejumAtual(h, agora);
  const reg = correndo?.reg;
  const meta = correndo ? metaDoJejum(h, reg) : h.jejum?.horas || null;
  const decorrido = reg ? agora - reg.inicio : 0;
  const bateu = correndo && passouDaMeta(h, reg, agora);
  const fracao = !correndo ? 0 : meta ? Math.min(1, decorrido / (meta * 3600000)) : (decorrido % 86400000) / 86400000;
  const doDia = h.registros?.[hoje];
  const podeComecar = !correndo && !doDia && !pausaEm(h, hoje) && !estaArquivado(h);

  const tentar = async (registros) => {
    try {
      await atualizarHabito(h.id, { registros });
    } catch (e) {
      console.error('Erro no jejum:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    }
  };

  const abrirAjuste = (qual) => {
    const base = qual === 'fim' ? agora : reg.inicio;
    setAjuste({ qual, dia: isoDe(new Date(base)), hora: horaDe(base) });
  };
  const salvarAjuste = () => {
    const ms = msDe(ajuste.dia, ajuste.hora);
    const problema = erroDoHorario(h, correndo.dia, ajuste.qual, ms, Date.now());
    if (problema) return setErro(problema);
    setAjuste(null);
    tentar(ajuste.qual === 'fim' ? terminarJejum(h, correndo.dia, ms) : ajustarInicioJejum(h, correndo.dia, ms));
  };
  // Dias que dá para escolher: do começo do jejum (ou anteontem) até hoje.
  const diasDoAjuste = (() => {
    if (!ajuste) return [];
    const primeiro = ajuste.qual === 'fim' ? correndo.dia : somarDiasISO(hoje, -2);
    const dias = [];
    for (let d = primeiro; d <= hoje && dias.length < 4; d = somarDiasISO(d, 1)) dias.push(d);
    return dias;
  })();

  const termina = correndo && meta ? reg.inicio + meta * 3600000 : null;
  const quandoTexto = (ms) => `${tituloDoDia(isoDe(new Date(ms)), hoje).toLowerCase()} às ${horaDe(ms)}`;

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, alignItems: 'center' }}>
        <View style={{ width: TAMANHO, height: TAMANHO, marginTop: 8, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={TAMANHO} height={TAMANHO} style={{ position: 'absolute' }}>
            <Circle cx={TAMANHO / 2} cy={TAMANHO / 2} r={RAIO} stroke={colors.surface} strokeWidth={TRACO} fill="none" />
            {correndo && (
              <Circle
                cx={TAMANHO / 2}
                cy={TAMANHO / 2}
                r={RAIO}
                stroke={bateu ? colors.success : h.cor}
                strokeWidth={TRACO}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${VOLTA} ${VOLTA}`}
                strokeDashoffset={VOLTA * (1 - fracao)}
                transform={`rotate(-90 ${TAMANHO / 2} ${TAMANHO / 2})`}
              />
            )}
          </Svg>
          {correndo ? (
            <>
              <Text style={globalStyles.jejumRotulo}>{bateu ? 'Meta batida!' : 'Em jejum'}</Text>
              <Text style={globalStyles.jejumRelogio}>{textoRelogio(decorrido)}</Text>
              <Text style={[globalStyles.jejumRotulo, bateu && textoCor(colors.success)]}>
                {!meta ? 'sem tempo marcado' : bateu ? `+${textoRelogio(decorrido - meta * 3600000)} além de ${meta} h` : `faltam ${textoRelogio(meta * 3600000 - decorrido)}`}
              </Text>
            </>
          ) : (
            <>
              <MaterialCommunityIcons name={cumpriu(h, doDia) ? 'check-circle' : 'timer-outline'} size={48} color={cumpriu(h, doDia) ? colors.success : colors.textSecondary} />
              <Text style={[globalStyles.jejumRotulo, globalStyles.textCenter, { marginTop: 8 }]}>
                {doDia?.quebrou
                  ? 'Quebrou o jejum hoje'
                  : cumpriu(h, doDia)
                    ? `Jejum de ${textoHoras(duracaoDoJejum(h, doDia, agora))} feito hoje`
                    : meta
                      ? `Jejum de ${meta} h`
                      : 'Jejum sem tempo marcado'}
              </Text>
            </>
          )}
        </View>

        {correndo && (
          <View style={[globalStyles.card, { alignSelf: 'stretch', padding: 14, marginTop: 20 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>Começou {quandoTexto(reg.inicio)}</Text>
              <TouchableOpacity onPress={() => abrirAjuste('inicio')} style={{ padding: 6 }}>
                <Text style={globalStyles.textoAcaoPequena}>Ajustar</Text>
              </TouchableOpacity>
            </View>
            {termina && (
              <Text style={[globalStyles.listItemSubtitle, { marginTop: 4 }]}>
                {bateu ? 'Completou' : 'Completa'} {quandoTexto(termina)}
              </Text>
            )}
          </View>
        )}

        {ajuste && (
          <View style={[globalStyles.card, { alignSelf: 'stretch', padding: 14 }]}>
            <Text style={globalStyles.listItemTitle}>{ajuste.qual === 'fim' ? 'Quando você terminou?' : 'Quando você começou?'}</Text>
            <EscolhaEmChips
              opcoes={diasDoAjuste.map((d) => ({ id: d, rotulo: tituloDoDia(d, hoje) }))}
              marcado={(id) => ajuste.dia === id}
              aoTocar={(id) => setAjuste((a) => ({ ...a, dia: id }))}
            />
            <SeletorHora value={ajuste.hora} onChange={(hora) => hora && setAjuste((a) => ({ ...a, hora }))} semHoraPermitido={false} minutoAMinuto />
            <View style={[globalStyles.buttonRow, { marginTop: 12 }]}>
              <View />
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={() => setAjuste(null)}>
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={globalStyles.saveButton} onPress={salvarAjuste}>
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {correndo && !ajuste && (
          <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 4 }}>
            {meta && !bateu && (
              <View style={[globalStyles.card, { padding: 14 }]}>
                <Text style={globalStyles.listItemTitle}>Estender este jejum</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  {[2, 4, 8].map((n) => (
                    <TouchableOpacity key={n} style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]} onPress={() => tentar(estenderJejum(h, correndo.dia, n))}>
                      <Text style={globalStyles.botaoContornoTexto}>+{n} h</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={globalStyles.helperText}>Ou siga sem estender: depois da meta o relógio continua até você tocar em "Terminei".</Text>
              </View>
            )}
            {(bateu || !meta) && (
              <TouchableOpacity style={[globalStyles.saveButton, { paddingVertical: 14 }]} onPress={() => tentar(terminarJejum(h, correndo.dia, Date.now()))}>
                <Text style={globalStyles.saveButtonText}>Terminei</Text>
              </TouchableOpacity>
            )}
            {(bateu || !meta) && (
              <TouchableOpacity onPress={() => abrirAjuste('fim')} style={{ alignSelf: 'center', padding: 8 }}>
                <Text style={globalStyles.textoAcaoPequena}>Terminei em outro horário</Text>
              </TouchableOpacity>
            )}
            {meta && !bateu && (
              <TouchableOpacity style={[globalStyles.habitoBotaoEscorreguei, { alignSelf: 'center', paddingHorizontal: 20 }]} onPress={() => setConfirmarQuebra(true)}>
                <Text style={globalStyles.habitoBotaoEscorregueiTexto}>Quebrei o jejum</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {podeComecar && (
          <TouchableOpacity
            style={[globalStyles.saveButton, { alignSelf: 'stretch', paddingVertical: 14, marginTop: 20 }]}
            onPress={() => {
              tentar(comecarJejum(h, Date.now()));
              if (h.jejum?.horas) pedirPermissaoSeNuncaPediu();
            }}
          >
            <Text style={globalStyles.saveButtonText}>Comecei</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={() => navigation.navigate('Habito', { habitoId: h.id, nome: h.nome })} style={{ padding: 12, marginTop: 8 }}>
          <Text style={globalStyles.textoAcaoPequena}>Ver o hábito</Text>
        </TouchableOpacity>
        {correndo && (
          <Text style={[globalStyles.helperText, globalStyles.textCenter]}>
            Pode fechar o app: o relógio continua{meta && !bateu ? ' e o celular avisa quando completar' : ''}. Até agora: {textoHoras(minutosDoJejum(reg, agora))}.
          </Text>
        )}
      </ScrollView>

      <AlertaModal
        visible={confirmarQuebra}
        onClose={() => setConfirmarQuebra(false)}
        titulo="Quebrou o jejum?"
        mensagem="O dia fica marcado e a chama recomeça do zero, mas a % do mês continua contando. Acontece — amanhã é outro dia."
        icone="fire-off"
        corIcone={colors.habitSlip}
        botoes={[
          { texto: 'Cancelar', onPress: () => setConfirmarQuebra(false) },
          {
            texto: 'Quebrei o jejum',
            style: 'destructive',
            onPress: () => {
              setConfirmarQuebra(false);
              if (correndo) tentar(quebrarJejum(h, correndo.dia, Date.now()));
            },
          },
        ]}
      />
      <AlertaModal visible={!!erro} onClose={() => setErro('')} titulo="Ops" mensagem={erro} icone="alert-circle-outline" corIcone={colors.error} textoBotao="Entendi" />
    </SafeAreaView>
  );
}
