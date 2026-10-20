import { Component, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Updates from 'expo-updates';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { navigate } from '../navigation/navigationRef';
import { acaoDoAviso } from '../utils/protecaoDeErro';
import { registrarErro } from '../utils/registrarErro';

// Rede de proteção contra erros de desenho de tela (2026-10-20). Sem ela, um
// erro numa tela derrubava o app inteiro (tela branca no iPhone, app fechando
// no Android — foi o caso do botão "+"). Com ela, só a parte que falhou mostra
// um aviso calmo, no visual do app, e o resto continua funcionando.
//
// Duas camadas:
//   - por tela: os navegadores embrulham cada tela (`screenLayout` em
//     MainStack.js/BottomTabs.js, via `TelaProtegida`) — topo e abas seguem;
//   - raiz (App.js, nivel="app"): último recurso, tela cheia, recarrega o app.
//
// Pega só erro ao DESENHAR (não erro dentro de um onPress/async, que já tem
// alerta próprio, nem falha nativa). O erro é registrado de forma anônima em
// `registrosErro` (utils/registrarErro.js).

const INTERVALO_FALHA_SEGUIDA = 10000; // falhou de novo em até 10 s = seguida

export default class ProtecaoDeErro extends Component {
  state = { erro: null, falhasSeguidas: 0, ultimaFalha: 0 };

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidCatch(erro) {
    const agora = Date.now();
    this.setState((s) => ({
      falhasSeguidas: agora - s.ultimaFalha < INTERVALO_FALHA_SEGUIDA ? s.falhasSeguidas + 1 : 1,
      ultimaFalha: agora,
    }));
    registrarErro(erro, this.props.tela);
  }

  // Chamado ao voltar para a tela (TelaProtegida): o aviso some sozinho e a
  // tela tenta de novo, do zero.
  rearmar = () => {
    if (this.state.erro) this.setState({ erro: null, falhasSeguidas: 0, ultimaFalha: 0 });
  };

  tentarDeNovo = () => this.setState({ erro: null });

  voltarAoInicio = () => {
    navigate('Tabs', { screen: 'Resumo' });
    this.rearmar();
  };

  recarregar = async () => {
    try {
      await Updates.reloadAsync();
    } catch (e) {
      // modo de desenvolvimento/Expo Go sem suporte: ao menos tenta redesenhar
      this.setState({ erro: null, falhasSeguidas: 0, ultimaFalha: 0 });
    }
  };

  render() {
    if (!this.state.erro) return this.props.children;

    const nivel = this.props.nivel || 'tela';
    const acao = acaoDoAviso(this.state.falhasSeguidas, nivel);
    const botao = {
      tentar: { texto: 'Tentar de novo', aoTocar: this.tentarDeNovo },
      inicio: { texto: 'Voltar ao início', aoTocar: this.voltarAoInicio },
      recarregar: { texto: 'Recarregar o app', aoTocar: this.recarregar },
    }[acao];

    return (
      <View style={globalStyles.errorFallbackContainer}>
        <MaterialCommunityIcons name="weather-cloudy-alert" size={56} color={colors.textSecondary} />
        <Text style={globalStyles.errorFallbackTitle}>Algo não saiu como esperado</Text>
        <Text style={globalStyles.errorFallbackText}>
          {nivel === 'app'
            ? 'Não conseguimos abrir o app agora. Seus dados estão seguros.'
            : 'Não conseguimos mostrar esta tela agora. Seus dados estão seguros.'}
        </Text>
        <TouchableOpacity style={globalStyles.errorFallbackButton} onPress={botao.aoTocar} activeOpacity={0.8}>
          <Text style={globalStyles.saveButtonText}>{botao.texto}</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

// Embrulho de cada tela nos navegadores (`screenLayout`): protege a tela e
// rearma a proteção quando o usuário volta para ela.
export function TelaProtegida({ children, navigation, route }) {
  const protecao = useRef(null);
  useEffect(() => navigation.addListener('focus', () => protecao.current?.rearmar()), [navigation]);
  return (
    <ProtecaoDeErro ref={protecao} tela={route?.name}>
      {children}
    </ProtecaoDeErro>
  );
}
