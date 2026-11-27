import { useLayoutEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { vibrarLeve } from '../utils/haptics';
import { TEMAS_GUIA, temaDoGuia } from '../data/gestacaoGuia';

// Dúvidas e dicas da gestação (1.20.0): a lista de temas; com `tema` nos
// parâmetros, o texto do tema (o "Saiba mais" da dica da semana abre direto).
// Textos: data/gestacaoGuia.js.
export default function GestacaoGuiaScreen({ navigation, route }) {
  const tema = temaDoGuia(route.params?.tema);

  useLayoutEffect(() => {
    navigation.setOptions({ title: tema ? tema.titulo : 'Dúvidas e dicas' });
  }, [tema?.id]);

  if (tema) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['bottom']}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {tema.secoes.map((s) => (
            <View key={s.titulo} style={globalStyles.card}>
              <Text style={globalStyles.gestacaoBlocoTitulo}>{s.titulo}</Text>
              {s.itens.map((item) => (
                <View key={item} style={{ flexDirection: 'row', marginTop: 8 }}>
                  <Text style={[globalStyles.gestacaoBlocoTitulo, { marginRight: 8 }]}>•</Text>
                  <Text style={[globalStyles.gestacaoTexto, { flex: 1 }]}>{item}</Text>
                </View>
              ))}
            </View>
          ))}
          {tema.id === 'alerta' && (
            <TouchableOpacity style={[globalStyles.gestacaoBotaoEmergencia, { paddingVertical: 14 }]} onPress={() => navigation.navigate('GestacaoFerramentas', { secao: 'alerta' })}>
              <MaterialCommunityIcons name="phone" size={20} color={colors.textOnColor} style={{ marginRight: 8 }} />
              <Text style={globalStyles.saveButtonText}>Ligar para o SAMU ou um contato</Text>
            </TouchableOpacity>
          )}
          <Text style={[globalStyles.listItemSubtitle, { marginTop: 12 }]}>Fonte: {tema.fonte}</Text>
          <Text style={[globalStyles.listItemSubtitle, { marginTop: 6 }]}>
            Estas informações não substituem a consulta. Na dúvida, converse com quem acompanha seu pré-natal.
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={[globalStyles.listItemSubtitle, { marginBottom: 12 }]}>
          Informações da Caderneta da Gestante (Ministério da Saúde, 2026). Na dúvida, converse com quem acompanha seu
          pré-natal.
        </Text>
        {TEMAS_GUIA.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10 }]}
            onPress={() => {
              vibrarLeve();
              navigation.push('GestacaoGuia', { tema: t.id });
            }}
          >
            <MaterialCommunityIcons name={t.icone} size={24} color={t.id === 'alerta' ? colors.error : colors.primary} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={globalStyles.mercadoOpcaoTitulo}>{t.titulo}</Text>
              <Text style={globalStyles.listItemSubtitle}>{t.resumo}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
