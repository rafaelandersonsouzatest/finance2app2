import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import JanelaModal from './JanelaModal';
import { Roda } from './SeletorData';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { textoMes, mesesDepois } from '../utils/saude';

// Mês e ano ("aaaa-mm" ou null) numa roleta igual à da data (1.19.3,
// 2026-11-26 — retorno da consulta: antes eram 12 botões de mês, sem como
// passar de 1 ano). Atalhos em cima ("6 meses", "1 ano"...) giram as rodas.
// Só meses a partir do seguinte. `rotuloVazio` limpa ("Sem retorno").
// 1.20.13: `aPartirDe` 0 = deixa o mês atual (consulta/exame "sem dia
// marcado"); `titulo` da janela.
const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const ATALHOS = [
  { n: 1, rotulo: '1 mês' },
  { n: 3, rotulo: '3 meses' },
  { n: 6, rotulo: '6 meses' },
  { n: 12, rotulo: '1 ano' },
  { n: 24, rotulo: '2 anos' },
];

const ler = (valor) => {
  const [a, m] = (valor || '').split('-').map(Number);
  return { ano: a, mes: m };
};

export default function SeletorMesAno({ value, onChange, hoje, rotuloVazio = 'Sem retorno', aPartirDe = 1, titulo = 'Retorno em' }) {
  const [aberto, setAberto] = useState(false);
  const [temp, setTemp] = useState(() => ler(mesesDepois(hoje, aPartirDe)));
  const anoHoje = Number(hoje.slice(0, 4));
  const anos = Array.from({ length: 11 }, (_, i) => anoHoje + i);
  const primeiro = mesesDepois(hoje, aPartirDe);
  const atalhos = aPartirDe === 0 ? [{ n: 0, rotulo: 'Este mês' }, ...ATALHOS] : ATALHOS;
  const tempTexto = `${temp.ano}-${String(temp.mes).padStart(2, '0')}`;
  const valido = tempTexto >= primeiro;

  const abrir = () => {
    setTemp(ler(value || mesesDepois(hoje, aPartirDe)));
    setAberto(true);
  };
  const escolher = (valor) => {
    onChange?.(valor);
    setAberto(false);
  };

  return (
    <View style={globalStyles.dataContainer}>
      <TouchableOpacity style={globalStyles.dataButton} onPress={abrir}>
        <MaterialCommunityIcons name="calendar-month-outline" size={22} color={colors.primary} style={globalStyles.dataIcon} />
        <Text style={value ? globalStyles.dataValue : globalStyles.dataValueVazio}>
          {value ? textoMes(value, hoje) : rotuloVazio}
        </Text>
      </TouchableOpacity>

      <JanelaModal posicao="centro" visivel={aberto} aoFechar={() => setAberto(false)} estiloFundo={globalStyles.dataModalOverlay}>
        <View style={[globalStyles.dataModalBox, { alignSelf: 'stretch' }]}>
          <Text style={globalStyles.seletorHoraTitulo}>{titulo}</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
            {atalhos.map((a) => {
              const mes = mesesDepois(hoje, a.n);
              const ativo = mes === tempTexto;
              return (
                <TouchableOpacity
                  key={a.n}
                  style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 8 }, ativo && globalStyles.mercadoChipAtivo]}
                  onPress={() => setTemp(ler(mes))}
                >
                  <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{a.rotulo}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={{ position: 'relative', overflow: 'hidden' }}>
            <LinearGradient
              colors={[colors.background, colors.background + 'CC', colors.background + '00']}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 60, zIndex: 3 }}
              pointerEvents="none"
            />
            <View style={globalStyles.scrollCenterLine} />
            <View style={globalStyles.datePickerRow}>
              <Roda itens={MESES} indice={temp.mes - 1} onMudar={(i) => setTemp((t) => ({ ...t, mes: i + 1 }))} />
              <Roda
                itens={anos}
                indice={Math.max(0, anos.indexOf(temp.ano))}
                onMudar={(i) => setTemp((t) => ({ ...t, ano: anos[i] }))}
              />
            </View>
            <LinearGradient
              colors={[colors.background + '00', colors.background + 'CC', colors.background]}
              style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, zIndex: 3 }}
              pointerEvents="none"
            />
          </View>

          {!valido && <Text style={globalStyles.helperText}>Escolha um mês a partir de {textoMes(primeiro, hoje).toLowerCase()}.</Text>}

          <View style={[globalStyles.modalButtons, { justifyContent: 'space-between' }]}>
            <TouchableOpacity onPress={() => escolher(null)}>
              <Text style={globalStyles.cancelButtonText}>{rotuloVazio}</Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity onPress={() => setAberto(false)}>
                <Text style={[globalStyles.cancelButtonText, { marginRight: 20 }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => valido && escolher(tempTexto)} disabled={!valido}>
                <Text style={[globalStyles.confirmButtonText, !valido && globalStyles.botaoDesabilitado]}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </JanelaModal>
    </View>
  );
}
