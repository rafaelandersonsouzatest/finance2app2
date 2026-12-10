import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { nomeDoEstado } from '../../data/estados';
import AvatarRenderer from '../AvatarRenderer';
import EscolherEstado from './EscolherEstado';

// "Todos da família moram em X?" (1.21.3, decisão do usuário: alguém pode
// morar em outro estado). Depois de escolher o estado da família, com mais de
// um membro. No "Não": marcar quem mora em outro estado e escolher o de cada um.
// Quem é dono guarda as respostas: `todos` (true | false | null = não
// respondeu) e `outros` ({ membroId: uf | null | undefined = ainda não escolheu }).
// Gravar: utils/vacinas.js estadosParaSalvar. Usado no primeiro acesso da
// Saúde e na pergunta única da tela da Saúde (EstadoModal).
export const outrosCompletos = (todos, outros) =>
  todos === true || (todos === false && Object.values(outros).every((uf) => uf !== undefined));

export default function OutrosEstados({ membros, ufFamilia, todos, outros, aoMudarTodos, aoMudarOutros }) {
  const marcar = (id) => {
    const novo = { ...outros };
    if (Object.prototype.hasOwnProperty.call(novo, id)) delete novo[id];
    else novo[id] = undefined;
    aoMudarOutros(novo);
  };

  return (
    <View style={{ marginTop: 16 }}>
      <Text style={globalStyles.listItemTitle}>Todos da família moram em {nomeDoEstado(ufFamilia)}?</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
        {[
          { valor: true, rotulo: 'Sim, todos' },
          { valor: false, rotulo: 'Não' },
        ].map((opcao) => (
          <TouchableOpacity
            key={opcao.rotulo}
            style={[globalStyles.mercadoChip, { flex: 1, alignItems: 'center', paddingVertical: 10 }, todos === opcao.valor && globalStyles.mercadoChipAtivo]}
            onPress={() => aoMudarTodos(opcao.valor)}
          >
            <Text style={[globalStyles.modalOptionText, todos === opcao.valor && globalStyles.modalOptionTextSelected]}>{opcao.rotulo}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {todos === false && (
        <>
          <Text style={[globalStyles.modalSectionTitle, { marginTop: 12 }]}>Quem mora em outro estado?</Text>
          {membros.map((m) => {
            const marcado = Object.prototype.hasOwnProperty.call(outros, m.id);
            return (
              <View key={m.id}>
                <TouchableOpacity style={[globalStyles.listItem, { flexDirection: 'row', alignItems: 'center' }]} onPress={() => marcar(m.id)}>
                  <MaterialCommunityIcons
                    name={marcado ? 'checkbox-marked' : 'checkbox-blank-outline'}
                    size={24}
                    color={marcado ? colors.primary : colors.textSecondary}
                    style={{ marginRight: 10 }}
                  />
                  <AvatarRenderer avatar={m.avatar} nome={m.nome} variante="mini" />
                  <Text style={[globalStyles.listItemTitle, { marginLeft: 8, flex: 1 }]}>{m.nome}</Text>
                </TouchableOpacity>
                {marcado && (
                  <View style={{ marginBottom: 12 }}>
                    <EscolherEstado valor={outros[m.id]} aoEscolher={(uf) => aoMudarOutros({ ...outros, [m.id]: uf })} />
                  </View>
                )}
              </View>
            );
          })}
          <Text style={globalStyles.helperText}>Dá para mudar depois na Ficha de cada um.</Text>
        </>
      )}
    </View>
  );
}
