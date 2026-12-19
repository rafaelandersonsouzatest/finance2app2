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
} from '../utils/lembretes';
import { useAuth } from '../auth/useAuth';
import EditorDeAvisos from '../components/EditorDeAvisos';
import SeletorHora from '../components/SeletorHora';

// Chips de escolha (1.22.5, vacinas): `marcado(id)` diz se está escolhido.
function Chips({ opcoes, marcado, aoTocar }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
      {opcoes.map((o) => (
        <TouchableOpacity
          key={o.id}
          style={[globalStyles.mercadoChip, marcado(o.id) && globalStyles.mercadoChipAtivo, { paddingHorizontal: 14, paddingVertical: 8 }]}
          onPress={() => aoTocar(o.id)}
        >
          <Text style={marcado(o.id) ? globalStyles.modalOptionTextSelected : globalStyles.modalOptionText}>{o.rotulo}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// Menu → Notificações (1.22.0). A chave e a permissão são deste celular.
// 1.22.2 (pedido do usuário): os horários dos avisos são editáveis e valem
// para a conta (`users/{uid}.lembretesSaude`); o padrão continua o mesmo.
// 1.22.4: contas a pagar (`users/{uid}.lembretesContas`, padrão no dia às 9h).
// 1.22.5: vacinas (`users/{uid}.lembretesVacinas`: horário, antecedência e
// de quanto em quanto tempo lembrar as atrasadas).
// Regras dos avisos: utils/lembretes.js.
export default function NotificacoesScreen() {
  const [ligados, setLigados] = useState(true);
  const [permissao, setPermissao] = useState(null);
  const { profile, atualizarPerfil } = useAuth();
  const avisos = avisosDaConta(profile?.lembretesSaude);
  const avisosContas = avisosDeContasDaConta(profile?.lembretesContas);
  const vacinas = configVacinasDaConta(profile?.lembretesVacinas);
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
          {!contasEhPadrao(avisosContas) && (
            <TouchableOpacity
              onPress={() => gravarContas(AVISOS_CONTAS_PADRAO)}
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
          <Chips
            opcoes={OPCOES_ANTES_VACINA.map((d) => ({ id: d, rotulo: textoAntecedencia(d) }))}
            marcado={(d) => vacinas.antes.includes(d)}
            aoTocar={alternarAntes}
          />
          <Text style={globalStyles.label}>Atrasadas: lembrar</Text>
          <Chips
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
      {!!erro && <Text style={globalStyles.errorText}>{erro}</Text>}

      <Text style={globalStyles.label}>Em breve</Text>
      {['Remédios com horário', 'Contas atrasadas'].map((item) => (
        <View key={item} style={[globalStyles.listItem, { justifyContent: 'flex-start' }]}>
          <MaterialCommunityIcons name="clock-outline" size={18} color={colors.textSecondary} style={{ marginRight: 10 }} />
          <Text style={globalStyles.listItemTitle}>{item}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
