import { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, FlatList } from 'react-native';
import JanelaModal from './JanelaModal';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { ultimoDiaDoMes, indiceNoCentro, lerData, formatarData } from '../utils/roletaData';

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const VISIBLE_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const PADDING_VERTICAL = (VISIBLE_HEIGHT - ITEM_HEIGHT) / 2;

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const ANO_ATUAL = new Date().getFullYear();
const ANOS = Array.from({ length: 60 }, (_, i) => ANO_ATUAL - 40 + i);

const vibrarSelecao = () => {
  try {
    Haptics.selectionAsync();
  } catch (e) {
    // aparelho sem vibração: segue sem
  }
};

// Uma roda da roleta. O item no centro é o valor — atualizado ENQUANTO rola
// (não só quando o deslize termina): antes, arrastar devagar e soltar parado
// não registrava, e o destaque atrasava. Abre já na posição certa
// (initialScrollIndex), sem a roda "correr" do primeiro item até a data.
// Só a rolagem do dedo (e o deslize logo depois dele) muda o valor — a
// rolagem do próprio app (abrir na data, levar até um item tocado) não.
export function Roda({ itens, indice, onMudar, estilo = null }) {
  const ref = useRef(null);
  const indiceNaTela = useRef(indice);
  const doUsuario = useRef(false);

  // Valor mudou por fora (toque num item, dia 31 → fevereiro): leva a roda até ele.
  // Nunca enquanto o dedo/deslize está ativo: num giro forte a tela chega a
  // receber um valor já ultrapassado, e voltar até ele brigava com o giro
  // (vai e volta sem fim — 2026-10-20).
  useEffect(() => {
    if (doUsuario.current) return;
    if (indice !== indiceNaTela.current) {
      indiceNaTela.current = indice;
      ref.current?.scrollToOffset({ offset: indice * ITEM_HEIGHT, animated: true });
    }
  }, [indice]);

  const registrar = (e) => {
    const novo = indiceNoCentro(e.nativeEvent.contentOffset.y, ITEM_HEIGHT, itens.length);
    if (novo !== indiceNaTela.current) {
      indiceNaTela.current = novo;
      vibrarSelecao();
      onMudar(novo);
    }
  };

  const aoRolar = (e) => {
    if (doUsuario.current) registrar(e);
  };
  const comecou = () => {
    doUsuario.current = true;
  };
  const terminou = (e) => {
    registrar(e); // soltou parado, sem deslize: vale onde parou
    doUsuario.current = false;
  };

  return (
    <FlatList
      ref={ref}
      data={itens}
      extraData={indice}
      keyExtractor={(item) => String(item)}
      initialScrollIndex={indice}
      getItemLayout={(_, i) => ({ length: ITEM_HEIGHT, offset: ITEM_HEIGHT * i, index: i })}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: PADDING_VERTICAL, paddingBottom: PADDING_VERTICAL }}
      style={[globalStyles.scrollPicker, estilo, { height: VISIBLE_HEIGHT }]}
      snapToInterval={ITEM_HEIGHT}
      decelerationRate="normal"
      onScroll={aoRolar}
      scrollEventThrottle={16}
      onScrollBeginDrag={comecou}
      onScrollEndDrag={terminou}
      onMomentumScrollBegin={comecou}
      onMomentumScrollEnd={terminou}
      renderItem={({ item, index }) => {
        const ativo = index === indice;
        return (
          <TouchableOpacity
            onPress={() => onMudar(index)}
            style={[globalStyles.scrollItem, ativo && globalStyles.scrollItemAtivo]}
          >
            <Text style={[globalStyles.scrollItemTexto, ativo && globalStyles.scrollItemTextoAtivo]}>
              {String(item)}
            </Text>
          </TouchableOpacity>
        );
      }}
    />
  );
}

export default function SeletorData({ value, onChangeText }) {
  const [mostrarModal, setMostrarModal] = useState(false);
  // Data em edição dentro do modal (só vira o valor do campo ao confirmar).
  const [temp, setTemp] = useState(() => lerData(value));

  const dias = useMemo(
    () => Array.from({ length: ultimoDiaDoMes(temp.mes, temp.ano) }, (_, i) => i + 1),
    [temp.mes, temp.ano]
  );
  const indiceAno = Math.max(ANOS.indexOf(temp.ano), 0);

  // Mudar mês/ano ajusta o dia na hora se ele não existir (31 → fevereiro = 28/29).
  // Sempre a partir do valor mais recente (`t`), nunca do que estava na tela.
  const mudarMesAno = (parcial) =>
    setTemp((t) => {
      const { mes, ano } = { ...t, ...parcial };
      return { mes, ano, dia: Math.min(t.dia, ultimoDiaDoMes(mes, ano)) };
    });

  const abrir = () => {
    setTemp(lerData(value));
    setMostrarModal(true);
  };

  const confirmar = () => {
    onChangeText?.(formatarData(temp));
    setMostrarModal(false);
  };

  const exibido = lerData(value);

  return (
    <View style={globalStyles.dataContainer}>
      <TouchableOpacity style={globalStyles.dataButton} onPress={abrir}>
        <MaterialCommunityIcons
          name="calendar"
          size={22}
          color={colors.primary}
          style={globalStyles.dataIcon}
        />
        <Text style={globalStyles.dataValue}>
          {value ? formatarData(exibido).replace(/-/g, '/') : 'Selecionar data'}
        </Text>
      </TouchableOpacity>

      {/* Voltar do Android (botão ou gesto) = Cancelar. */}
      <JanelaModal posicao="centro" visivel={mostrarModal} aoFechar={() => setMostrarModal(false)} estiloFundo={globalStyles.dataModalOverlay}>
        {/* stretch: a JanelaModal centraliza; a caixa ocupa a largura (com a margem do estilo) */}
        <View style={[globalStyles.dataModalBox, { alignSelf: 'stretch' }]}>
          <Text style={[globalStyles.managementModalTitle, { textAlign: 'center', marginBottom: 10 }]}>
            Selecione a data
          </Text>

          <View style={{ position: 'relative', overflow: 'hidden' }}>
            <LinearGradient
              colors={[colors.background, colors.background + 'CC', colors.background + '00']}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 60, zIndex: 3 }}
              pointerEvents="none"
            />

            <View style={globalStyles.scrollCenterLine} />

            <View style={globalStyles.datePickerRow}>
              <Roda
                itens={dias}
                indice={temp.dia - 1}
                onMudar={(i) => setTemp((t) => ({ ...t, dia: i + 1 }))}
              />
              <Roda itens={MESES} indice={temp.mes - 1} onMudar={(i) => mudarMesAno({ mes: i + 1 })} />
              <Roda itens={ANOS} indice={indiceAno} onMudar={(i) => mudarMesAno({ ano: ANOS[i] })} />
            </View>

            <LinearGradient
              colors={[colors.background + '00', colors.background + 'CC', colors.background]}
              style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, zIndex: 3 }}
              pointerEvents="none"
            />
          </View>

          <View style={globalStyles.modalButtons}>
            <TouchableOpacity onPress={() => setMostrarModal(false)}>
              <Text style={[globalStyles.cancelButtonText, { marginRight: 20 }]}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={confirmar}>
              <Text style={globalStyles.confirmButtonText}>Confirmar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </JanelaModal>
    </View>
  );
}
