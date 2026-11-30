import { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import JanelaModal from './JanelaModal';
import { Roda } from './SeletorData';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { lerNumero, rodasDaRoleta, indicesDoValor, indicesDasPartes, textoDosIndices } from '../utils/roletaNumero';

// Número numa roleta (1.19.4, pedido do usuário): peso digitado errava a
// vírgula (124 em vez de 12,4). Mesmo visual da roleta de data/hora.
//   `value`/`onChange`: texto com vírgula ("12,4"; '' = vazio)
//   `config`: { min, max, casas } (inteiro + decimais) ou
//             { min, max, passo, casas, comSinal } (uma roda: grau, eixo) —
//             contas em utils/roletaNumero.js
//   `inicial`: onde a roleta abre quando o campo está vazio (a última
//             medida, a mediana para a idade...)
//   `titulo`, `unidade` ("kg"): no topo e ao lado das rodas
//   1.20.10: `digitos` (uma roda por casa, mais estreitas) e `partes`
//   ("39+3"; `inicial` em texto, `formatar(texto)` mostra no campo)
// "Limpar" deixa o campo vazio (medida é opcional). A janela é desenhada
// DENTRO de quem usa (filho na árvore) — pode ficar dentro de outro modal.

export default function SeletorNumero({ value, onChange, config, inicial = null, titulo, unidade = '', vazio = '—', formatar = null }) {
  const [aberto, setAberto] = useState(false);
  const [indices, setIndices] = useState(() => rodasDaRoleta(config).map(() => 0));
  const rodas = rodasDaRoleta(config);
  // Uma roda por casa: mais estreitas, para caberem lado a lado.
  const estreita = config.digitos ? globalStyles.scrollPickerDigito : null;

  const abrir = () => {
    if (config.partes) {
      setIndices(indicesDasPartes(value, config, inicial));
    } else {
      const atual = lerNumero(value);
      setIndices(indicesDoValor(atual ?? inicial ?? config.min, config));
    }
    setAberto(true);
  };
  const escolher = (texto) => {
    onChange?.(texto);
    setAberto(false);
  };
  const mudar = (roda) => (i) => setIndices((x) => x.map((v, k) => (k === roda ? i : v)));

  return (
    <View>
      <TouchableOpacity style={[globalStyles.input, { paddingHorizontal: 10 }]} onPress={abrir}>
        <Text style={value ? globalStyles.dataValue : globalStyles.dataValueVazio} numberOfLines={1}>
          {value ? `${formatar ? formatar(value) : value}${unidade ? ` ${unidade}` : ''}` : vazio}
        </Text>
      </TouchableOpacity>

      <JanelaModal posicao="centro" visivel={aberto} aoFechar={() => setAberto(false)} estiloFundo={globalStyles.dataModalOverlay}>
        <View style={[globalStyles.dataModalBox, { alignSelf: 'stretch' }]}>
          <Text style={globalStyles.seletorHoraTitulo}>{titulo}</Text>

          <View style={{ position: 'relative', overflow: 'hidden' }}>
            <LinearGradient
              colors={[colors.background, colors.background + 'CC', colors.background + '00']}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 60, zIndex: 3 }}
              pointerEvents="none"
            />
            <View style={globalStyles.scrollCenterLine} />
            <View style={globalStyles.datePickerRow}>
              <Roda itens={rodas[0]} indice={indices[0]} onMudar={mudar(0)} estilo={estreita} />
              {rodas.length > 1 && <Text style={globalStyles.seletorHoraSeparador}>{config.separador || ','}</Text>}
              {rodas.slice(1).map((itens, k) => (
                <Roda key={k} itens={itens} indice={indices[k + 1]} onMudar={mudar(k + 1)} estilo={estreita} />
              ))}
              {!!unidade && <Text style={globalStyles.seletorNumeroUnidade}>{unidade}</Text>}
            </View>
            <LinearGradient
              colors={[colors.background + '00', colors.background + 'CC', colors.background]}
              style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, zIndex: 3 }}
              pointerEvents="none"
            />
          </View>

          <View style={[globalStyles.modalButtons, { justifyContent: 'space-between' }]}>
            <TouchableOpacity onPress={() => escolher('')}>
              <Text style={globalStyles.cancelButtonText}>Limpar</Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity onPress={() => setAberto(false)}>
                <Text style={[globalStyles.cancelButtonText, { marginRight: 20 }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => escolher(textoDosIndices(indices, config))}>
                <Text style={globalStyles.confirmButtonText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </JanelaModal>
    </View>
  );
}
