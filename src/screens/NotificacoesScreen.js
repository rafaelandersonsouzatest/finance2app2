import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Switch, TouchableOpacity, Linking, AppState, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import {
  lembretesLigados,
  definirLembretesLigados,
  situacaoDaPermissao,
  pedirPermissao,
} from '../services/notificacoes';
import {
  avisosDaConta,
  regrasValidas,
  ehPadrao,
  AVISOS_PADRAO,
  avisosDeContasDaConta,
  contasEhPadrao,
  AVISOS_CONTAS_PADRAO,
  configVacinasDaConta,
  vacinasEhPadrao,
  CONFIG_VACINAS_PADRAO,
  OPCOES_ANTES_VACINA,
  OPCOES_ATRASADAS,
  textoAntecedencia,
  textoAtrasadas,
  OPCOES_CONTAS_ATRASADAS,
  CONTAS_ATRASADAS_PADRAO,
  contasAtrasadasDaConta,
  textoContasAtrasadas,
} from '../utils/lembretes';
import { configHabitosDaConta, RESUMO_HABITOS_PADRAO } from '../utils/habitos';
import { useAuth } from '../auth/useAuth';
import EditorDeAvisos from '../components/EditorDeAvisos';
import SeletorHora from '../components/SeletorHora';
import EscolhaEmChips from '../components/EscolhaEmChips';

// Menu → Notificações (1.22.0). A chave e a permissão são deste celular.
// 1.22.2 (pedido do usuário): os horários dos avisos são editáveis e valem
// para a conta (`users/{uid}.lembretesSaude`); o padrão continua o mesmo.
// 1.22.4: contas a pagar (`users/{uid}.lembretesContas`, padrão no dia às 9h).
// 1.22.5: vacinas (`users/{uid}.lembretesVacinas`: horário, antecedência e
// de quanto em quanto tempo lembrar as atrasadas).
// 1.23.2: contas atrasadas (`users/{uid}.lembretesContasAtrasadas`: de quanto
// em quanto tempo; padrão toda semana), no card de contas.
// 1.24.0: hábitos — o resumo do fim do dia (`users/{uid}.lembretesHabitos`:
// { ligado, hora }, padrão ligado às 21:00). O horário de cada hábito fica no hábito.
// Regras dos avisos: utils/lembretes.js.
export default function NotificacoesScreen() {
  const [ligados, setLigados] = useState(true);
  const [permissao, setPermissao] = useState(null);
  const { profile, atualizarPerfil } = useAuth();
  const avisos = avisosDaConta(profile?.lembretesSaude);
  const avisosContas = avisosDeContasDaConta(profile?.lembretesContas);
  const vacinas = configVacinasDaConta(profile?.lembretesVacinas);
  const contasAtrasadas = contasAtrasadasDaConta(profile?.lembretesContasAtrasadas);
  const habitos = configHabitosDaConta(profile?.lembretesHabitos);
  const [erro, setErro] = useState('');

  const salvarNoPerfil = async (dados) => {
    setErro('');
    try {
      await atualizarPerfil(dados);
    } catch (e) {
      console.error('Erro ao salvar os avisos:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    }
  };
  const gravar = (novos) =>
    salvarNoPerfil({
      lembretesSaude: { comHora: regrasValidas(novos.comHora, true), semHora: regrasValidas(novos.semHora, false) },
    });
  const gravarContas = (lista) => salvarNoPerfil({ lembretesContas: regrasValidas(lista, false) });
  const gravarVacinas = (mudanca) => salvarNoPerfil({ lembretesVacinas: configVacinasDaConta({ ...vacinas, ...mudanca }) });
  const alternarAntes = (d) =>
    gravarVacinas({ antes: vacinas.antes.includes(d) ? vacinas.antes.filter((x) => x !== d) : [...vacinas.antes, d] });
  const atualizar = useCallback(async () => {
    setLigados(await lembretesLigados());
    setPermissao(await situacaoDaPermissao());
  }, []);

  // Volta dos ajustes do celular: confere de novo a permissão.
  useFocusEffect(
    useCallback(() => {
      atualizar();
    }, [atualizar])
  );
  useEffect(() => {
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') atualizar();
    });
    return () => app.remove();
  }, [atualizar]);

  const mudarChave = async (valor) => {
    setLigados(valor);
    await definirLembretesLigados(valor);
    if (valor && permissao === 'nuncaPediu') {
      await pedirPermissao();
      atualizar();
    }
  };

  const permitir = async () => {
    await pedirPermissao();
    atualizar();
  };

  if (permissao === 'indisponivel') {
    return (
      <View style={[globalStyles.container, { padding: 16 }]}>
        <Text style={globalStyles.helperText}>Os lembretes chegam só no aplicativo do celular.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={globalStyles.container} contentContainerStyle={{ padding: 16 }}>
      <View style={globalStyles.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons name="bell-ring-outline" size={22} color={colors.primary} style={{ marginRight: 10 }} />
          <Text style={[globalStyles.notificacoesTitulo, { flex: 1 }]}>Lembretes no celular</Text>
          <Switch
            value={ligados}
            onValueChange={mudarChave}
            trackColor={{ false: colors.surface, true: colors.primary }}
            thumbColor={colors.textOnColor}
          />
        </View>

        {ligados && permissao === 'negada' && (
          <>
            <Text style={globalStyles.notificacoesAviso}>
              As notificações deste app estão bloqueadas no celular. Libere nos ajustes para os lembretes chegarem.
            </Text>
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 12, paddingVertical: 10 }]}
              onPress={() => Linking.openSettings()}
            >
              <Text style={globalStyles.botaoContornoTexto}>Abrir ajustes</Text>
            </TouchableOpacity>
          </>
        )}
        {ligados && permissao === 'nuncaPediu' && (
          <TouchableOpacity style={[globalStyles.botaoContorno, { marginTop: 12, paddingVertical: 10 }]} onPress={permitir}>
            <Text style={globalStyles.botaoContornoTexto}>Permitir notificações</Text>
          </TouchableOpacity>
        )}
      </View>

      {ligados && (
        <View style={globalStyles.card}>
          <Text style={globalStyles.notificacoesTitulo}>Consultas e exames</Text>
          <Text style={globalStyles.helperText}>Vale para todas as consultas e exames, neste e nos outros celulares da conta. Numa consulta, dá para mudar só os dela.</Text>
          <View style={{ height: 8 }} />
          <EditorDeAvisos
            titulo="Consulta com hora marcada"
            regras={avisos.comHora}
            comHora
            aoMudar={(lista) => gravar({ ...avisos, comHora: lista })}
          />
          <EditorDeAvisos
            titulo="Consulta sem hora"
            regras={avisos.semHora}
            comHora={false}
            aoMudar={(lista) => gravar({ ...avisos, semHora: lista })}
          />
          {!ehPadrao(avisos) && (
            <TouchableOpacity onPress={() => gravar(AVISOS_PADRAO)} style={{ marginTop: 4, alignSelf: 'center', padding: 8 }}>
              <Text style={globalStyles.botaoContornoTexto}>Voltar ao padrão</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {ligados && (
        <View style={globalStyles.card}>
          <Text style={globalStyles.notificacoesTitulo}>Contas a pagar</Text>
          <Text style={globalStyles.helperText}>
            Gastos, faturas do cartão e parcelas de empréstimo ainda não pagos. Um aviso por dia, com o nome das contas
            (sem o valor).
          </Text>
          <View style={{ height: 8 }} />
          <EditorDeAvisos regras={avisosContas} comHora={false} aoMudar={gravarContas} />
          <Text style={globalStyles.label}>Atrasadas: lembrar</Text>
          <Text style={globalStyles.helperText}>
            No dia seguinte ao vencimento e depois de tempos em tempos, até pagar. Vencidas há mais de 60 dias ficam
            só no sino.
          </Text>
          <EscolhaEmChips
            opcoes={OPCOES_CONTAS_ATRASADAS.map((n) => ({ id: n, rotulo: textoContasAtrasadas(n) }))}
            marcado={(n) => contasAtrasadas === n}
            aoTocar={(n) => salvarNoPerfil({ lembretesContasAtrasadas: n })}
          />
          {!(contasEhPadrao(avisosContas) && contasAtrasadas === CONTAS_ATRASADAS_PADRAO) && (
            <TouchableOpacity
              onPress={() =>
                salvarNoPerfil({
                  lembretesContas: regrasValidas(AVISOS_CONTAS_PADRAO, false),
                  lembretesContasAtrasadas: CONTAS_ATRASADAS_PADRAO,
                })
              }
              style={{ marginTop: 4, alignSelf: 'center', padding: 8 }}
            >
              <Text style={globalStyles.botaoContornoTexto}>Voltar ao padrão</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      {ligados && (
        <View style={globalStyles.card}>
          <Text style={globalStyles.notificacoesTitulo}>Vacinas</Text>
          <Text style={globalStyles.helperText}>
            Da família toda: doses chegando, atrasadas e início de campanha. As recomendadas só na rede particular
            aparecem uma vez no sino, sem aviso no celular.
          </Text>
          <Text style={globalStyles.label}>Horário</Text>
          <SeletorHora value={vacinas.hora} onChange={(h) => h && gravarVacinas({ hora: h })} semHoraPermitido={false} />
          <Text style={globalStyles.label}>Dose chegando: avisar</Text>
          <EscolhaEmChips
            opcoes={OPCOES_ANTES_VACINA.map((d) => ({ id: d, rotulo: textoAntecedencia(d) }))}
            marcado={(d) => vacinas.antes.includes(d)}
            aoTocar={alternarAntes}
          />
          <Text style={globalStyles.label}>Atrasadas: lembrar</Text>
          <EscolhaEmChips
            opcoes={OPCOES_ATRASADAS.map((n) => ({ id: n, rotulo: textoAtrasadas(n) }))}
            marcado={(n) => vacinas.atrasadasCada === n}
            aoTocar={(n) => gravarVacinas({ atrasadasCada: n })}
          />
          {!vacinasEhPadrao(vacinas) && (
            <TouchableOpacity
              onPress={() => salvarNoPerfil({ lembretesVacinas: CONFIG_VACINAS_PADRAO })}
              style={{ marginTop: 4, alignSelf: 'center', padding: 8 }}
            >
              <Text style={globalStyles.botaoContornoTexto}>Voltar ao padrão</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      {ligados && (
        <View style={globalStyles.card}>
          <Text style={globalStyles.notificacoesTitulo}>Hábitos</Text>
          <Text style={globalStyles.helperText}>
            O horário de cada hábito se escolhe nele (Hábitos → editar). Aqui, o resumo do fim do dia: um aviso só, quando
            ainda falta algum hábito ("Faltam 2 hábitos hoje: Ler e Meditar").
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>Resumo do fim do dia</Text>
            <Switch
              value={habitos.ligado}
              onValueChange={(v) => salvarNoPerfil({ lembretesHabitos: { ...habitos, ligado: v } })}
              trackColor={{ false: colors.surface, true: colors.primary }}
              thumbColor={colors.textOnColor}
            />
          </View>
          {habitos.ligado && (
            <>
              <Text style={globalStyles.label}>Horário</Text>
              <SeletorHora
                value={habitos.hora}
                onChange={(h) => h && salvarNoPerfil({ lembretesHabitos: { ...habitos, hora: h } })}
                semHoraPermitido={false}
              />
            </>
          )}
          {(habitos.ligado !== RESUMO_HABITOS_PADRAO.ligado || habitos.hora !== RESUMO_HABITOS_PADRAO.hora) && (
            <TouchableOpacity
              onPress={() => salvarNoPerfil({ lembretesHabitos: RESUMO_HABITOS_PADRAO })}
              style={{ marginTop: 4, alignSelf: 'center', padding: 8 }}
            >
              <Text style={globalStyles.botaoContornoTexto}>Voltar ao padrão</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      {!!erro && <Text style={globalStyles.errorText}>{erro}</Text>}
    </ScrollView>
  );
}
