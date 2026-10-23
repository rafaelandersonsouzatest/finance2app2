import { View, Text, TouchableOpacity } from 'react-native';
import { globalStyles } from '../styles/globalStyles';

// Seletor "Valor Total / Valor da Parcela" do formulário de criação
// (ModalCriacao), usado em novo empréstimo e em nova compra no cartão — antes
// eram duas cópias iguais dentro do formulário (2026-10-23).
//   - modo: 'total' | 'parcela' | null (ainda não escolhido)
//   - aoMudar(modo)
const OPCOES = [
  { modo: 'total', label: 'Valor Total' },
  { modo: 'parcela', label: 'Valor da Parcela' },
];

export default function SeletorModoCalculo({ modo, aoMudar }) {
  return (
    <View style={{ alignItems: 'center', marginTop: 10 }}>
      <View style={globalStyles.seletorModo}>
        {OPCOES.map((opcao) => {
          const isSelecionado = modo === opcao.modo;
          return (
            <TouchableOpacity
              key={opcao.modo}
              activeOpacity={0.8}
              // Sem import('react-native') dinâmico aqui: no iPhone ele falhava no
              // toque e o botão não respondia (e copiava o react-native inteiro,
              // gerando os avisos de componentes descontinuados no modo dev). A
              // animação (LayoutAnimation) já não funciona na nova arquitetura.
              onPress={() => aoMudar(opcao.modo)}
              style={[globalStyles.seletorModoOpcao, isSelecionado && globalStyles.seletorModoOpcaoSelecionada]}
            >
              <Text style={[globalStyles.seletorModoTexto, isSelecionado && globalStyles.seletorModoTextoSelecionado]}>
                {opcao.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
