import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from './JanelaModal';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { textoQuantidade } from '../utils/membros';

// Excluir um membro escolhendo o que acontece com os registros dele
// (2026-11-25, regra do usuário): manter tudo, apagar tudo ou escolher por
// tipo (ex.: entradas ficam, compras no cartão saem). O que fica continua com
// o nome guardado. A Saúde sai sempre. Sugere arquivar, que não apaga nada.
// Desenhada DENTRO da EditarMembroModal (troca de janela segura no iPhone).
//
// `aoContar()` → { financas: [{colecao, singular, plural, quantidade}], consultas }
// `aoExcluir(colecoesParaApagar)`; `aoArquivar()` (ausente = sem sugestão).
const MODOS = [
  { id: 'manter', titulo: 'Manter tudo', descricao: 'Os registros ficam em Finanças, com o nome guardado.' },
  { id: 'apagar', titulo: 'Apagar tudo', descricao: 'Tudo o que está no nome dele sai de Finanças.' },
  { id: 'escolher', titulo: 'Escolher', descricao: 'Decida o que fica e o que sai.' },
];

export default function ExcluirMembroModal({ visivel, nome, aoContar, aoExcluir, aoArquivar, aoFechar }) {
  const [contagem, setContagem] = useState(null);
  const [erro, setErro] = useState(null);
  const [modo, setModo] = useState('manter');
  const [marcados, setMarcados] = useState([]);
  const [excluindo, setExcluindo] = useState(false);

  // Conta ao abrir.
  useEffect(() => {
    if (!visivel) return;
    setContagem(null);
    setErro(null);
    setModo('manter');
    setMarcados([]);
    aoContar()
      .then(setContagem)
      .catch((e) => {
        console.error('Erro ao contar os dados do membro:', e);
        setErro('Não foi possível ver o que está no nome dele. Confira a internet e tente de novo.');
      });
  }, [visivel]);

  const comRegistros = (contagem?.financas || []).filter((t) => t.quantidade > 0);
  const paraApagar =
    modo === 'apagar' ? comRegistros.map((t) => t.colecao) : modo === 'escolher' ? marcados : [];

  const alternar = (colecao) =>
    setMarcados((lista) => (lista.includes(colecao) ? lista.filter((c) => c !== colecao) : [...lista, colecao]));

  const confirmar = async () => {
    if (excluindo) return;
    setExcluindo(true);
    try {
      await aoExcluir(paraApagar);
    } catch (e) {
      setErro(e?.message || 'Não foi possível excluir. Tente novamente.');
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <JanelaModal visivel={visivel} aoFechar={excluindo ? undefined : aoFechar} fecharAoTocarFora={false}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle} numberOfLines={1}>
            Excluir {nome}
          </Text>
          <TouchableOpacity onPress={aoFechar} disabled={excluindo}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={{ maxHeight: 460 }}>
          {!!aoArquivar && (
            <TouchableOpacity
              style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 16 }]}
              onPress={aoArquivar}
              disabled={excluindo}
            >
              <MaterialCommunityIcons name="archive-outline" size={26} color={colors.primary} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={globalStyles.mercadoOpcaoTitulo}>Arquivar em vez de excluir</Text>
                <Text style={globalStyles.listItemSubtitle}>
                  Sai das listas, mas nada é apagado. Dá para reativar quando quiser.
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {!contagem && !erro && <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />}

          {!!contagem && (
            <>
              {comRegistros.length === 0 ? (
                <Text style={globalStyles.textSecondary}>Não há nada em Finanças no nome dele.</Text>
              ) : (
                <>
                  <Text style={globalStyles.modalSectionTitle}>
                    Em Finanças: {comRegistros.map((t) => textoQuantidade(t, t.quantidade)).join(', ')}.
                  </Text>
                  {MODOS.map((opcao) => {
                    const ativo = modo === opcao.id;
                    return (
                      <TouchableOpacity
                        key={opcao.id}
                        style={[globalStyles.listItem, { flexDirection: 'row', alignItems: 'center' }]}
                        onPress={() => setModo(opcao.id)}
                      >
                        <MaterialCommunityIcons
                          name={ativo ? 'radiobox-marked' : 'radiobox-blank'}
                          size={22}
                          color={ativo ? colors.primary : colors.textSecondary}
                          style={{ marginRight: 12 }}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={globalStyles.listItemTitle}>{opcao.titulo}</Text>
                          <Text style={globalStyles.listItemSubtitle}>{opcao.descricao}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  {modo === 'escolher' && (
                    <View style={{ marginLeft: 16, marginBottom: 8 }}>
                      {comRegistros.map((tipo) => {
                        const apagar = marcados.includes(tipo.colecao);
                        return (
                          <TouchableOpacity
                            key={tipo.colecao}
                            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}
                            onPress={() => alternar(tipo.colecao)}
                          >
                            <MaterialCommunityIcons
                              name={apagar ? 'checkbox-marked' : 'checkbox-blank-outline'}
                              size={22}
                              color={apagar ? colors.error : colors.textSecondary}
                              style={{ marginRight: 10 }}
                            />
                            <Text style={[globalStyles.listItemTitle, { flex: 1 }]}>
                              {textoQuantidade(tipo, tipo.quantidade)}
                            </Text>
                            <Text style={apagar ? globalStyles.excluirMembroApagar : globalStyles.excluirMembroFica}>
                              {apagar ? 'Apagar' : 'Fica'}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </>
              )}
              <Text style={[globalStyles.helperText, { marginTop: 12 }]}>
                {contagem.consultas > 0
                  ? `No módulo Saúde, ${contagem.consultas === 1 ? 'a consulta ou exame' : `as ${contagem.consultas} consultas e exames`} a ficha e as vacinas dele serão apagados.`
                  : 'Os dados de saúde dele (ficha e vacinas), se houver, serão apagados.'}
              </Text>
            </>
          )}

          {!!erro && <Text style={globalStyles.errorText}>{erro}</Text>}
        </ScrollView>

        <View style={[globalStyles.buttonRow, { marginTop: 16 }]}>
          <View />
          <View style={globalStyles.rightButtons}>
            <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar} disabled={excluindo}>
              <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[globalStyles.deleteButton, (!contagem || excluindo) && globalStyles.botaoDesabilitado]}
              onPress={confirmar}
              disabled={!contagem || excluindo}
            >
              {excluindo ? (
                <ActivityIndicator color={colors.textOnColor} />
              ) : (
                <Text style={globalStyles.deleteButtonText}>Excluir</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </JanelaModal>
  );
}
