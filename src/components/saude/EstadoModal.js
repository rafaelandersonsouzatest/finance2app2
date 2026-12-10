import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import JanelaModal from '../JanelaModal';
import AreaFormulario from '../AreaFormulario';
import EscolherEstado from './EscolherEstado';
import OutrosEstados, { outrosCompletos } from './OutrosEstados';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { nomeDoEstado } from '../../data/estados';
import { quemPerguntarAoMudar } from '../../utils/vacinas';

// Estado onde moram (1.21.3) — as campanhas de vacinação têm datas diferentes
// por região (utils/vacinas.js campanhasDaRegiao). Dois jeitos:
//   - da família (`familia` ausente): `valor` = uf do perfil. `confirmar`:
//       'todos' (pergunta única da tela da Saúde, com `membros`): "Todos moram
//         em X?" (OutrosEstados);
//       'mudanca' ("Mudar" da tela da Saúde e do Menu → Conta, com `membros` e
//         `fichas`): quem tem estado próprio — continua lá ou vai junto?
//         (decisão do usuário; "continua" vem marcado);
//   - de um membro (`familia` = nome do estado da família, ou ''): `valor` =
//     uf da ficha (undefined = o mesmo da família) — Ficha e aba Vacinas.
// `aoSalvar({ uf, todos, outros, vaoJunto })`. `textoFechar`: "Cancelar" ou "Agora não".
const TEXTO =
  'As campanhas de vacinação (como a da gripe) têm datas diferentes conforme a região. Com o estado, o app mostra as certas.';

export default function EstadoModal({
  visivel,
  titulo,
  valor,
  familia,
  confirmar,
  membros,
  fichas,
  textoFechar = 'Cancelar',
  aoSalvar,
  aoFechar,
  onDismiss,
}) {
  const doMembro = familia !== undefined;
  const [uf, setUf] = useState(undefined);
  const [escolheu, setEscolheu] = useState(false);
  const [todos, setTodos] = useState(null);
  const [outros, setOutros] = useState({});
  const [vaoJunto, setVaoJunto] = useState([]);

  useEffect(() => {
    if (!visivel) return;
    setUf(valor);
    setEscolheu(valor !== undefined || doMembro);
    setTodos(null);
    setOutros({});
    setVaoJunto([]);
  }, [visivel]);

  const escolher = (novo) => {
    setUf(novo);
    setEscolheu(true);
  };
  // "Todos moram em X?" só com estado escolhido (não no "prefiro não dizer").
  const perguntarTodos = !doMembro && confirmar === 'todos' && (membros?.length || 0) > 1 && !!uf;
  // Família mudou para outro estado: quem mora em outro continua lá ou vai junto?
  const perguntarJuntos =
    !doMembro && confirmar === 'mudanca' && !!uf && uf !== valor ? quemPerguntarAoMudar(membros || [], fichas || [], uf) : [];
  const fichaDe = (id) => (fichas || []).find((f) => f.id === id);
  const pronto = escolheu && (!perguntarTodos || outrosCompletos(todos, outros));

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss} fecharAoTocarFora={false}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>{titulo}</Text>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons name="close" size={28} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              <View />
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity style={globalStyles.cancelButton} onPress={aoFechar}>
                  <Text style={globalStyles.cancelButtonText}>{textoFechar}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[globalStyles.saveButton, !pronto && globalStyles.botaoDesabilitado]}
                  onPress={() =>
                    aoSalvar({ uf, todos: perguntarTodos ? todos : null, outros, vaoJunto: vaoJunto.filter((id) => perguntarJuntos.some((m) => m.id === id)) })
                  }
                  disabled={!pronto}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          <Text style={globalStyles.listItemSubtitle}>{TEXTO}</Text>
          <EscolherEstado valor={uf} aoEscolher={escolher} familia={familia} />
          {perguntarTodos && (
            <OutrosEstados
              membros={membros}
              ufFamilia={uf}
              todos={todos}
              outros={outros}
              aoMudarTodos={setTodos}
              aoMudarOutros={setOutros}
            />
          )}
          {perguntarJuntos.map((m) => {
            const ufDele = fichaDe(m.id)?.uf;
            const vai = vaoJunto.includes(m.id);
            const opcao = (ativo, rotulo, aoTocar) => (
              <TouchableOpacity
                key={rotulo}
                style={[globalStyles.mercadoChip, { flex: 1, alignItems: 'center', paddingVertical: 10 }, ativo && globalStyles.mercadoChipAtivo]}
                onPress={aoTocar}
              >
                <Text style={[globalStyles.modalOptionText, ativo && globalStyles.modalOptionTextSelected]}>{rotulo}</Text>
              </TouchableOpacity>
            );
            return (
              <View key={m.id} style={{ marginTop: 16 }}>
                <Text style={globalStyles.listItemTitle}>
                  {ufDele ? `${m.nome} mora em ${nomeDoEstado(ufDele)}. Continua lá?` : `${m.nome} está sem estado ("prefiro não dizer"). Continua assim?`}
                </Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                  {opcao(!vai, ufDele ? `Sim, continua em ${ufDele}` : 'Sim, continua', () => setVaoJunto((l) => l.filter((id) => id !== m.id)))}
                  {opcao(vai, `Não, vai junto (${uf})`, () => setVaoJunto((l) => (l.includes(m.id) ? l : [...l, m.id])))}
                </View>
              </View>
            );
          })}
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
