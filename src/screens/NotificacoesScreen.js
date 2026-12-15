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
import { avisosDaConta, regrasValidas, ehPadrao, textoDaRegra, AVISOS_PADRAO, MAX_AVISOS } from '../utils/lembretes';
import { useAuth } from '../auth/useAuth';
import { vibrarLeve } from '../utils/haptics';
import AvisoLembreteModal from '../components/AvisoLembreteModal';

// Uma lista de avisos ("Consulta com hora marcada" / "sem hora").
function ListaDeAvisos({ titulo, regras, aoEditar, aoExcluir, aoAdicionar }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={globalStyles.label}>{titulo}</Text>
      {regras.length === 0 && <Text style={globalStyles.helperText}>Nenhum aviso.</Text>}
      {regras.map((r, i) => (
        <TouchableOpacity key={`${r.tipo}-${i}`} style={globalStyles.listItem} onPress={() => aoEditar(i)}>
          <MaterialCommunityIcons name="bell-outline" size={18} color={colors.primary} style={{ marginRight: 10 }} />
          <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{textoDaRegra(r)}</Text>
          <TouchableOpacity onPress={() => aoExcluir(i)} hitSlop={10}>
            <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </TouchableOpacity>
      ))}
      {regras.length < MAX_AVISOS ? (
        <TouchableOpacity style={[globalStyles.botaoContorno, { marginTop: 8, paddingVertical: 8 }]} onPress={aoAdicionar}>
          <Text style={globalStyles.botaoContornoTexto}>+ Adicionar aviso</Text>
        </TouchableOpacity>
      ) : (
        <Text style={globalStyles.helperText}>No máximo {MAX_AVISOS} avisos.</Text>
      )}
    </View>
  );
}

// Menu → Notificações (1.22.0). A chave e a permissão são deste celular.
// 1.22.2 (pedido do usuário): os horários dos avisos são editáveis e valem
// para a conta (`users/{uid}.lembretesSaude`); o padrão continua o mesmo.
// Regras dos avisos: utils/lembretes.js.
export default function NotificacoesScreen() {
  const [ligados, setLigados] = useState(true);
  const [permissao, setPermissao] = useState(null);
  const { profile, atualizarPerfil } = useAuth();
  const avisos = avisosDaConta(profile?.lembretesSaude);
  // Janela de editar (indice null = novo). Os dados ficam enquanto ela fecha.
  const [editando, setEditando] = useState({ visivel: false, comHora: true, indice: null });
  const fecharEditor = () => setEditando((e) => ({ ...e, visivel: false }));
  const [erro, setErro] = useState('');

  const gravar = async (novos) => {
    setErro('');
    try {
      await atualizarPerfil({
        lembretesSaude: { comHora: regrasValidas(novos.comHora, true), semHora: regrasValidas(novos.semHora, false) },
      });
    } catch (e) {
      console.error('Erro ao salvar os avisos:', e);
      setErro('Não foi possível salvar. Confira a internet e tente de novo.');
    }
  };
  const chave = (comHora) => (comHora ? 'comHora' : 'semHora');
  const salvarRegra = (regra) => {
    const { comHora, indice } = editando;
    const lista = [...avisos[chave(comHora)]];
    if (indice === null) lista.push(regra);
    else lista[indice] = regra;
    fecharEditor();
    gravar({ ...avisos, [chave(comHora)]: lista });
  };
  const excluirRegra = (comHora, indice) => {
    vibrarLeve();
    gravar({ ...avisos, [chave(comHora)]: avisos[chave(comHora)].filter((_, i) => i !== indice) });
  };
  const abrirEditor = (comHora, indice = null) => {
    vibrarLeve();
    setEditando({ visivel: true, comHora, indice });
  };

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
          <Text style={[globalStyles.notificacoesTitulo, { flex: 1 }]}>Lembretes de consultas e exames</Text>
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
          <Text style={globalStyles.notificacoesTitulo}>Quando avisar</Text>
          <Text style={globalStyles.helperText}>Vale para todas as consultas e exames, neste e nos outros celulares da conta.</Text>
          <View style={{ height: 8 }} />
          <ListaDeAvisos
            titulo="Consulta com hora marcada"
            regras={avisos.comHora}
            aoEditar={(i) => abrirEditor(true, i)}
            aoExcluir={(i) => excluirRegra(true, i)}
            aoAdicionar={() => abrirEditor(true)}
          />
          <ListaDeAvisos
            titulo="Consulta sem hora"
            regras={avisos.semHora}
            aoEditar={(i) => abrirEditor(false, i)}
            aoExcluir={(i) => excluirRegra(false, i)}
            aoAdicionar={() => abrirEditor(false)}
          />
          {!!erro && <Text style={globalStyles.errorText}>{erro}</Text>}
          {!ehPadrao(avisos) && (
            <TouchableOpacity onPress={() => gravar(AVISOS_PADRAO)} style={{ marginTop: 4, alignSelf: 'center', padding: 8 }}>
              <Text style={globalStyles.botaoContornoTexto}>Voltar ao padrão</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <AvisoLembreteModal
        visivel={editando.visivel}
        comHora={editando.comHora}
        regra={editando.indice !== null ? avisos[chave(editando.comHora)][editando.indice] || null : null}
        aoSalvar={salvarRegra}
        aoFechar={fecharEditor}
      />

      <Text style={globalStyles.label}>Em breve</Text>
      {['Vacinas', 'Remédios com horário', 'Contas e parcelas vencendo'].map((item) => (
        <View key={item} style={[globalStyles.listItem, { justifyContent: 'flex-start' }]}>
          <MaterialCommunityIcons name="clock-outline" size={18} color={colors.textSecondary} style={{ marginRight: 10 }} />
          <Text style={globalStyles.listItemTitle}>{item}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
