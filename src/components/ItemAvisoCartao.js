// src/components/ItemAvisoCartao.js
// Aviso guardado de uma compra no cartão (1.21.5, pedido do usuário: rever
// depois o que a correção única das datas fez — utils/corrigirVencimentosCartao.js).
// Corrigida: "Entendi" · "Ver a compra"; para conferir: "Deixar como está" ·
// "Ver a compra". "Ver a compra" abre o histórico da compra (parcelas + Linha
// do Tempo) por cima — a janela é desenhada dentro deste item.
import { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../styles/colors';
import { globalStyles } from '../styles/globalStyles';
import { vibrarLeve } from '../utils/haptics';
import { textoDoAvisoSalvo } from '../utils/corrigirVencimentosCartao';
import ModalHistoricoParcelas from './ModalHistoricoParcelas';

export default function ItemAvisoCartao({ aviso, aoDispensar }) {
  const [historicoVisivel, setHistoricoVisivel] = useState(false);
  const corrigida = aviso.tipo === 'cartaoCorrigido';
  // Objeto estável: o histórico busca de novo sempre que o `item` muda.
  const compra = useMemo(
    () => ({ idCompra: aviso.idCompra, collectionName: 'cartoes', descricao: aviso.descricao, cartao: aviso.cartao }),
    [aviso.idCompra, aviso.descricao, aviso.cartao]
  );

  return (
    <>
      <View style={globalStyles.itemCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <MaterialCommunityIcons
            name={corrigida ? 'calendar-check-outline' : 'alert-circle-outline'}
            size={22}
            color={corrigida ? colors.primary : colors.pending}
            style={{ marginRight: 10 }}
          />
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.itemCardTitle}>
              {aviso.descricao}
              {aviso.cartao ? ` (${aviso.cartao})` : ''}
            </Text>
            <Text style={globalStyles.itemCardSubtitle}>{textoDoAvisoSalvo(aviso)}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TouchableOpacity
            style={globalStyles.smallButtonGhost}
            onPress={() => {
              vibrarLeve();
              aoDispensar(aviso.id);
            }}
          >
            <Text style={globalStyles.cancelButtonText}>{corrigida ? 'Entendi' : 'Deixar como está'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={globalStyles.smallButton}
            onPress={() => {
              vibrarLeve();
              setHistoricoVisivel(true);
            }}
          >
            <Text style={globalStyles.smallButtonText}>Ver a compra</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ModalHistoricoParcelas
        visible={historicoVisivel}
        onClose={() => setHistoricoVisivel(false)}
        item={compra}
      />
    </>
  );
}
