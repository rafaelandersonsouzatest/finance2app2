// Lista editável de avisos dos lembretes (1.22.2; componente próprio desde a
// 1.22.3): tocar edita, lixeira apaga, "+ Adicionar aviso" (até 5). A janela
// de editar (AvisoLembreteModal) é desenhada AQUI DENTRO — assim funciona
// também dentro do formulário da consulta no iPhone (janela dentro de janela).
// Usado no Menu → Notificações (padrão da conta) e no formulário da consulta
// (avisos só daquela consulta). `aoMudar(lista)` recebe a lista já limpa.
import { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AvisoLembreteModal from './AvisoLembreteModal';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { regrasValidas, textoDaRegra, MAX_AVISOS } from '../utils/lembretes';

export default function EditorDeAvisos({ titulo, regras, comHora, aoMudar }) {
  // indice null = novo. Os dados ficam enquanto a janela fecha.
  const [editando, setEditando] = useState({ visivel: false, indice: null });

  const abrir = (indice = null) => {
    vibrarLeve();
    setEditando({ visivel: true, indice });
  };
  const fechar = () => setEditando((e) => ({ ...e, visivel: false }));
  const salvar = (regra) => {
    const lista = [...regras];
    if (editando.indice === null) lista.push(regra);
    else lista[editando.indice] = regra;
    fechar();
    aoMudar(regrasValidas(lista, comHora));
  };
  const excluir = (indice) => {
    vibrarLeve();
    aoMudar(regras.filter((_, i) => i !== indice));
  };

  return (
    <View style={{ marginBottom: 16 }}>
      {!!titulo && <Text style={globalStyles.label}>{titulo}</Text>}
      {regras.length === 0 && <Text style={globalStyles.helperText}>Nenhum aviso.</Text>}
      {regras.map((r, i) => (
        <TouchableOpacity key={`${r.tipo}-${i}`} style={globalStyles.listItem} onPress={() => abrir(i)}>
          <MaterialCommunityIcons name="bell-outline" size={18} color={colors.primary} style={{ marginRight: 10 }} />
          <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>{textoDaRegra(r)}</Text>
          <TouchableOpacity onPress={() => excluir(i)} hitSlop={10}>
            <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </TouchableOpacity>
      ))}
      {regras.length < MAX_AVISOS ? (
        <TouchableOpacity style={[globalStyles.botaoContorno, { marginTop: 8, paddingVertical: 8 }]} onPress={() => abrir()}>
          <Text style={globalStyles.botaoContornoTexto}>+ Adicionar aviso</Text>
        </TouchableOpacity>
      ) : (
        <Text style={globalStyles.helperText}>No máximo {MAX_AVISOS} avisos.</Text>
      )}

      <AvisoLembreteModal
        visivel={editando.visivel}
        comHora={comHora}
        regra={editando.indice !== null ? regras[editando.indice] || null : null}
        aoSalvar={salvar}
        aoFechar={fechar}
      />
    </View>
  );
}
