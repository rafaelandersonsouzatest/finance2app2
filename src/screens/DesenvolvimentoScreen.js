import { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../utils/haptics';
import { normalizarParaISO, formatarDataParaExibicao } from '../utils/formatarData';
import { useMembros } from '../hooks/useMembros';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { idadeParaMarcos, fasesDosMarcos, textoMeses } from '../utils/desenvolvimento';
import MarcoModal from '../components/saude/MarcoModal';

// Desenvolvimento de uma criança (1.20.15, pedido do usuário): os marcos da
// Caderneta da Criança, fase por fase. Abre pela Ficha. A fase de agora vem
// aberta; as outras, fechadas (toque para abrir). Tocar num marco: "Já faz"
// (desde quando) ou "Ainda não". Regras: utils/desenvolvimento.js.

const dataCurta = (iso) => formatarDataParaExibicao(iso).replace(/-/g, '/');
const ICONE = {
  faz: { nome: 'check-circle', cor: colors.success },
  naoFaz: { nome: 'clock-outline', cor: colors.pending },
  atencao: { nome: 'alert-circle-outline', cor: colors.pending },
  vazio: { nome: 'circle-outline', cor: colors.textSecondary },
};

export default function DesenvolvimentoScreen({ route, navigation }) {
  const { membroId } = route.params || {};
  const { membros, loading } = useMembros();
  const { fichaDe, salvarFicha } = useFichasSaude();
  const membro = membros.find((m) => m.id === membroId);
  const ficha = fichaDe(membroId);
  const hoje = normalizarParaISO(new Date());
  const [abertas, setAbertas] = useState(null);
  const [marco, setMarco] = useState(null);
  const [marcoVisivel, setMarcoVisivel] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (membro) navigation.setOptions({ title: `Desenvolvimento · ${membro.nome}` });
  }, [membro?.nome]);

  const idade = idadeParaMarcos(membro?.dataNascimento, hoje, ficha?.nascimento);
  const fases = useMemo(() => fasesDosMarcos(ficha?.marcos, idade?.meses ?? null), [ficha?.marcos, idade?.meses]);
  const atual = fases.find((f) => f.fase === 'atual');
  // Abertas: a da idade de agora (ou a última, para quem já passou dos 6 anos).
  const abertasAgora = abertas || new Set([atual?.id || fases[fases.length - 1].id]);
  const alternar = (id) => {
    vibrarLeve();
    const novo = new Set(abertasAgora);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    setAbertas(novo);
  };
  const atencao = fases.flatMap((f) => f.marcos).filter((mk) => mk.atencao);

  if (!membro) {
    return (
      <View style={globalStyles.loadingContainer}>
        {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={globalStyles.noDataText}>Membro não encontrado</Text>}
      </View>
    );
  }

  const salvar = async (registro) => {
    setSalvando(true);
    setErro(null);
    try {
      await salvarFicha(membroId, { marcos: { [marco.id]: registro } });
      vibrarSucesso();
      setMarcoVisivel(false);
    } catch (e) {
      console.error('Erro ao salvar o marco:', e);
      setMarcoVisivel(false);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  const textoDoRegistro = (mk) => {
    const r = mk.registro;
    if (r?.estado === 'faz') return r.data ? `Já faz · desde ${dataCurta(r.data)}` : 'Já faz';
    if (mk.atencao) return 'Ainda não · vale falar com o pediatra';
    if (r?.estado === 'naoFaz') return 'Ainda não';
    return null;
  };

  const linhaDoMarco = (mk, i) => {
    const icone = mk.registro?.estado === 'faz' ? ICONE.faz : mk.atencao ? ICONE.atencao : mk.registro?.estado === 'naoFaz' ? ICONE.naoFaz : ICONE.vazio;
    const sub = textoDoRegistro(mk);
    return (
      <TouchableOpacity
        key={mk.id}
        style={[{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }, i > 0 && globalStyles.buscaResultadoDivisoria]}
        onPress={() => {
          vibrarLeve();
          setMarco(mk);
          setMarcoVisivel(true);
        }}
      >
        <MaterialCommunityIcons name={icone.nome} size={22} color={icone.cor} style={{ marginRight: 10 }} />
        <View style={{ flex: 1 }}>
          <Text style={globalStyles.listItemTitle}>{mk.nome}</Text>
          {!!sub && <Text style={mk.atencao ? globalStyles.fichaAviso : globalStyles.listItemSubtitle}>{sub}</Text>}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary} />
      </TouchableOpacity>
    );
  };

  const textoDaFase = (f) => {
    if (f.fase === 'atual') return `Fase de agora · ${f.feitos} de ${f.marcos.length}`;
    if (f.fase === 'futura') return 'O que vem por aí';
    return f.feitos === f.marcos.length ? 'Todos ✓' : `${f.feitos} de ${f.marcos.length}`;
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <View style={globalStyles.card}>
          {idade && (
            <Text style={globalStyles.fichaValor}>
              {idade.corrigida
                ? `Idade corrigida: ${textoMeses(Math.floor(idade.meses))} (nasceu com ${idade.semanasQueFaltaram} semanas a menos que 40)`
                : `Idade: ${textoMeses(Math.floor(idade.meses))}`}
            </Text>
          )}
          <Text style={[globalStyles.helperText, { marginTop: 6 }]}>
            Marcos da Caderneta da Criança (Ministério da Saúde). Ao fim de cada fase, a criança costuma fazer todos os daquela fase — cada uma no seu ritmo
            dentro dela. Isto ajuda a acompanhar; não é diagnóstico. Na dúvida, converse com o pediatra.
          </Text>
        </View>

        {!!erro && <Text style={[globalStyles.fichaAviso, { marginBottom: 12 }]}>{erro}</Text>}

        {atencao.length > 0 && (
          <View style={globalStyles.card}>
            <Text style={globalStyles.fichaAviso}>Vale conversar com o pediatra</Text>
            <Text style={[globalStyles.listItemSubtitle, { marginTop: 4 }]}>
              A fase já passou e {atencao.length === 1 ? 'este marco ainda não aparece' : 'estes marcos ainda não aparecem'}: {atencao.map((mk) => mk.nome).join('; ')}. Leve
              na próxima consulta.
            </Text>
          </View>
        )}

        {fases.map((f) => {
          const aberta = abertasAgora.has(f.id);
          return (
            <View key={f.id} style={globalStyles.card}>
              <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => alternar(f.id)}>
                <View style={{ flex: 1 }}>
                  <Text style={globalStyles.mercadoOpcaoTitulo}>{f.rotulo}</Text>
                  <Text style={globalStyles.listItemSubtitle}>{textoDaFase(f)}</Text>
                </View>
                <MaterialCommunityIcons name={aberta ? 'chevron-up' : 'chevron-down'} size={24} color={colors.textSecondary} />
              </TouchableOpacity>
              {aberta && <View style={{ marginTop: 8 }}>{f.marcos.map(linhaDoMarco)}</View>}
            </View>
          );
        })}
      </ScrollView>

      <MarcoModal
        visivel={marcoVisivel}
        marco={marco}
        hoje={hoje}
        dataNascimento={membro.dataNascimento || null}
        ocupado={salvando}
        aoSalvar={salvar}
        aoFechar={() => setMarcoVisivel(false)}
      />
    </SafeAreaView>
  );
}
