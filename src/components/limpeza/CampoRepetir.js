import { View, Text, TouchableOpacity, TextInput } from 'react-native';
import { globalStyles } from '../../styles/globalStyles';
import { DIAS_DA_SEMANA } from '../../utils/limpeza';

// Campo "Repetir" da Limpeza (janela da tarefa e "Adicionar" do calendário):
// Não repete / A cada X dias / Dias da semana. O estado fica em quem usa
// (`valor` = { repetir, aCada, diasSemana }); `montarFrequencia` vira o que é gravado.

const OPCOES = [
  { id: 'nao', rotulo: 'Não repete' },
  { id: 'dias', rotulo: 'A cada X dias' },
  { id: 'semana', rotulo: 'Dias da semana' },
];

// Valor do campo a partir da frequência gravada (ou vazio).
export const valorRepetir = (frequencia) => ({
  repetir: frequencia?.tipo || 'nao',
  aCada: String(frequencia?.tipo === 'dias' ? frequencia.aCada : 7),
  diasSemana: frequencia?.tipo === 'semana' ? frequencia.dias : [],
});

// O que gravar na tarefa: null (não repete) ou { tipo, aCada | dias }.
export const montarFrequencia = ({ repetir, aCada, diasSemana }) => {
  const numero = parseInt(aCada, 10);
  if (repetir === 'dias' && numero > 0) return { tipo: 'dias', aCada: numero };
  if (repetir === 'semana' && diasSemana.length) return { tipo: 'semana', dias: diasSemana };
  return null;
};

export default function CampoRepetir({ valor, aoMudar }) {
  const { repetir, aCada, diasSemana } = valor;
  const mudar = (parte) => aoMudar({ ...valor, ...parte });
  const alternarDia = (dia) =>
    mudar({ diasSemana: diasSemana.includes(dia) ? diasSemana.filter((d) => d !== dia) : [...diasSemana, dia].sort() });

  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {OPCOES.map((opcao) => (
          <TouchableOpacity
            key={opcao.id}
            style={[
              globalStyles.mercadoChip,
              { paddingVertical: 6, paddingHorizontal: 14 },
              repetir === opcao.id && globalStyles.mercadoChipAtivo,
            ]}
            onPress={() => mudar({ repetir: opcao.id })}
          >
            <Text style={[globalStyles.modalOptionText, repetir === opcao.id && globalStyles.modalOptionTextSelected]}>
              {opcao.rotulo}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {repetir === 'dias' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <Text style={globalStyles.textSecondary}>A cada</Text>
          <TextInput
            style={[globalStyles.input, globalStyles.textCenter, { width: 70 }]}
            value={aCada}
            onChangeText={(t) => mudar({ aCada: t.replace(/\D/g, '').slice(0, 3) })}
            keyboardType="number-pad"
          />
          <Text style={globalStyles.textSecondary}>dias</Text>
        </View>
      )}
      {repetir === 'semana' && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
          {DIAS_DA_SEMANA.map((nome, dia) => {
            const marcado = diasSemana.includes(dia);
            return (
              <TouchableOpacity
                key={nome}
                style={[
                  globalStyles.mercadoChip,
                  { width: 42, height: 42, justifyContent: 'center', alignItems: 'center' },
                  marcado && globalStyles.mercadoChipAtivo,
                ]}
                onPress={() => alternarDia(dia)}
                accessibilityLabel={nome}
              >
                <Text style={[globalStyles.modalOptionText, marcado && globalStyles.modalOptionTextSelected]}>
                  {nome.charAt(0)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}
