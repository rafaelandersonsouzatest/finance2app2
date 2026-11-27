import { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import JanelaModal from "../JanelaModal";
import AreaFormulario from "../AreaFormulario";
import ListaEditavel from "./ListaEditavel";
import EscolherExames from "./EscolherExames";
import CamposMedidas, { valoresParaFormulario } from "./CamposMedidas";
import SeletorMesAno from "../SeletorMesAno";
import AlertaModal from "../AlertaModal";
import { globalStyles } from "../../styles/globalStyles";
import { colors } from "../../styles/colors";
import { formatarDataParaExibicao } from "../../utils/formatarData";
import {
  tipoSaude,
  textoMes,
  textoMedidas,
  textoSinais,
  textoGrau,
  camposDaConsulta,
  valoresParaSalvar,
} from "../../utils/saude";
import {
  valoresIniciais,
  avisosDaMedicao,
  mesesEntre,
} from "../../utils/crescimento";

// "Como foi" uma consulta ou exame (1.19.2, 2026-11-26) — abre depois de a
// pessoa confirmar que foi (ConfirmarComparecimentoModal): o que foi
// dito (no exame, o resultado), medidas, recomendações, remédios receitados,
// exames pedidos e retorno (só o mês — vira "a agendar"). Em cima, o que foi
// dito na última vez com a mesma especialidade. Regras: utils/saude.js.
// 1.19.3: campos a mais conforme a especialidade (camposDaConsulta — peso e
// altura, pressão, grau dos óculos...); nas outras, "+ Registrar peso e
// altura". "O que fazer" virou "Recomendações"; retorno numa roleta de mês e
// ano (passa de 1 ano). 1.19.4: os campos de medida são o CamposMedidas
// (o mesmo do "Adicionar medida").
// `aoSalvar(form)`: quem chama limpa (comoFoiParaSalvar), cria os "a agendar"
// e leva os remédios de uso contínuo para a Ficha.
// `aoEditarAgendamento()`: troca para o formulário do agendamento (data, hora...).
// `idadeMeses`: idade da pessoa (cabeça só até 3 anos).
// `historico`: { registros, sexo, nascimento } — onde as roletas de medida
// abrem e o "Confere?" antes de salvar (utils/crescimento.js).

export default function ComoFoiModal({
  visivel,
  item,
  anterior,
  hoje,
  idadeMeses = null,
  historico = null,
  ocupado = false,
  aoSalvar,
  aoEditarAgendamento,
  aoFechar,
  onDismiss,
}) {
  const [anotacoes, setAnotacoes] = useState("");
  const [valores, setValores] = useState(() => valoresParaFormulario(null));
  const [extraMedidas, setExtraMedidas] = useState(false);
  const [tarefas, setTarefas] = useState([]);
  const [remedios, setRemedios] = useState([]);
  const [exames, setExames] = useState([]);
  const [retorno, setRetorno] = useState(null);
  const [avisos, setAvisos] = useState([]);

  useEffect(() => {
    if (!visivel || !item) return;
    setAnotacoes(item.anotacoes || "");
    setValores(valoresParaFormulario(item));
    setExtraMedidas(!!(item.medidas?.peso || item.medidas?.altura));
    setTarefas(item.tarefas || []);
    setRemedios(item.remediosReceitados || []);
    setExames(item.examesPedidos || []);
    setRetorno(item.retorno || null);
    setAvisos([]);
  }, [visivel]);

  if (!item) return null;
  const consulta = item.tipo !== "exame";
  const retornoCriado = !!retorno?.itemId;
  const campos = camposDaConsulta(item, { idadeMeses, extraMedidas });

  const idadeNaData = mesesEntre(historico?.nascimento, item.data) ?? idadeMeses;
  const iniciais = valoresIniciais(historico, item.data, item.id);

  const gravar = () =>
    aoSalvar({
      comparecimento: "foi",
      anotacoes,
      medidas: consulta ? valores.medidas : null,
      sinais: consulta ? valores.sinais : null,
      grau: consulta && campos.grau ? valores.grau : null,
      tarefas,
      remediosReceitados: consulta ? remedios : [],
      examesPedidos: consulta ? exames : [],
      retorno: consulta ? retorno : null,
    });

  // Medida estranha (vírgula no lugar errado, máxima menor que a mínima...):
  // pergunta antes, mas deixa salvar assim.
  const salvar = () => {
    const lista = consulta
      ? avisosDaMedicao(
          {
            data: item.data,
            ...valoresParaSalvar({
              medidas: valores.medidas,
              sinais: valores.sinais,
            }),
          },
          historico,
          item.id
        )
      : [];
    if (lista.length) setAvisos(lista);
    else gravar();
  };

  const titulo = (t) => (
    <Text style={[globalStyles.modalSectionTitle, { marginTop: 20 }]}>{t}</Text>
  );

  const caixa = (marcada, aoTocar) => (
    <TouchableOpacity
      onPress={aoTocar}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <MaterialCommunityIcons
        name={marcada ? "checkbox-marked" : "checkbox-blank-outline"}
        size={24}
        color={marcada ? colors.primary : colors.textSecondary}
      />
    </TouchableOpacity>
  );

  return (
    <JanelaModal visivel={visivel} aoFechar={aoFechar} onDismiss={onDismiss}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[globalStyles.modalTitle, { flex: 0 }]} numberOfLines={1}>
              {item.titulo}
            </Text>
            <Text style={[globalStyles.listItemSubtitle, { marginTop: 4 }]}>
              {tipoSaude(item.tipo).rotulo}
              {item.motivo ? ` · ${item.motivo}` : ""} ·{" "}
              {formatarDataParaExibicao(item.data).replace(/-/g, "/")}
            </Text>
          </View>
          <TouchableOpacity onPress={aoFechar}>
            <MaterialCommunityIcons
              name="close"
              size={28}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <AreaFormulario
          rodape={
            <View style={globalStyles.buttonRow}>
              <TouchableOpacity
                onPress={aoEditarAgendamento}
                style={{ paddingVertical: 10 }}
              >
                <Text style={globalStyles.botaoContornoTexto}>Agendamento</Text>
              </TouchableOpacity>
              <View style={globalStyles.rightButtons}>
                <TouchableOpacity
                  style={globalStyles.cancelButton}
                  onPress={aoFechar}
                >
                  <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    globalStyles.saveButton,
                    ocupado && globalStyles.botaoDesabilitado,
                  ]}
                  onPress={salvar}
                  disabled={ocupado}
                >
                  <Text style={globalStyles.saveButtonText}>Salvar</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        >
          {!!anterior && (
            <View style={[globalStyles.card, { marginBottom: 12 }]}>
              <Text style={globalStyles.fichaRotulo}>
                Última vez ·{" "}
                {formatarDataParaExibicao(anterior.data).replace(/-/g, "/")}
              </Text>
              {!!anterior.anotacoes && (
                <Text style={globalStyles.listItemSubtitle} numberOfLines={4}>
                  {anterior.anotacoes}
                </Text>
              )}
              {!!anterior.medidas && (
                <Text style={globalStyles.listItemSubtitle}>
                  {textoMedidas(anterior.medidas)}
                </Text>
              )}
              {!!anterior.sinais && (
                <Text style={globalStyles.listItemSubtitle}>
                  {textoSinais(anterior.sinais)}
                </Text>
              )}
              {!!anterior.grau && (
                <Text style={globalStyles.listItemSubtitle}>
                  Grau: {textoGrau(anterior.grau)}
                </Text>
              )}
              {(anterior.tarefas || []).map((t) => (
                <Text key={t.id} style={globalStyles.listItemSubtitle}>
                  {t.feita ? "✓" : "•"} {t.texto}
                </Text>
              ))}
              {!anterior.anotacoes &&
                !anterior.medidas &&
                !anterior.sinais &&
                !anterior.grau &&
                !(anterior.tarefas || []).length && (
                  <Text style={globalStyles.listItemSubtitle}>
                    Nada anotado.
                  </Text>
                )}
            </View>
          )}

          <Text style={globalStyles.modalSectionTitle}>
            {consulta ? "O que foi dito" : "Resultado"}
          </Text>
          <TextInput
            style={[globalStyles.input, globalStyles.inputObservacoes]}
            value={anotacoes}
            onChangeText={setAnotacoes}
            multiline
            placeholder={
              consulta
                ? "Ex: otite leve, nada grave"
                : "Ex: hemoglobina 13,2 – normal"
            }
            placeholderTextColor={colors.textSecondary}
          />

          {consulta && (
            <CamposMedidas
              campos={campos}
              valores={valores}
              setValores={setValores}
              iniciais={iniciais}
              bebe={idadeNaData !== null && idadeNaData < 24}
            />
          )}

          {consulta && !campos.algumaMedida && (
            <TouchableOpacity
              onPress={() => setExtraMedidas(true)}
              style={{ paddingVertical: 10, marginTop: 8 }}
            >
              <Text style={globalStyles.botaoContornoTexto}>
                + Registrar peso e altura
              </Text>
            </TouchableOpacity>
          )}

          {titulo("Recomendações")}
          <ListaEditavel
            itens={tarefas}
            setItens={setTarefas}
            campos={[
              { chave: "texto", exemplo: "Ex: lavar o nariz 3x ao dia" },
            ]}
            rotuloAdicionar="Adicionar"
            antesDoItem={(t, mudar) =>
              caixa(!!t.feita, () => mudar("feita", !t.feita))
            }
          />

          {consulta && (
            <>
              {titulo("Remédios receitados")}
              <ListaEditavel
                itens={remedios}
                setItens={setRemedios}
                campos={[
                  { chave: "nome", exemplo: "Remédio. Ex: Amoxicilina" },
                  {
                    chave: "uso",
                    exemplo: "Como tomar. Ex: 5 ml de 8 em 8 horas",
                  },
                  {
                    chave: "duracao",
                    exemplo: "Por quanto tempo. Ex: 7 dias",
                  },
                ]}
                rotuloAdicionar="Adicionar remédio"
                depoisDoItem={(r, mudar) => (
                  <TouchableOpacity
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginTop: 8,
                    }}
                    onPress={() => mudar("continuo", !r.continuo)}
                  >
                    {caixa(!!r.continuo, () => mudar("continuo", !r.continuo))}
                    <Text
                      style={[globalStyles.listItemSubtitle, { marginLeft: 8 }]}
                    >
                      Uso contínuo (vai para a Ficha)
                    </Text>
                  </TouchableOpacity>
                )}
              />

              {titulo("Exames pedidos")}
              <Text style={globalStyles.helperText}>
                Entram na lista como "a agendar". Os de laboratório (sangue,
                urina, fezes) ficam juntos num item só — a coleta é numa ida.
              </Text>
              <EscolherExames
                key={`${item.id}-${visivel}`}
                exames={exames}
                aoMudar={setExames}
                bloqueado={(e) => !!e.itemId}
                rotulo="Adicionar exame"
              />

              {titulo("Retorno")}
              {retornoCriado ? (
                <Text style={globalStyles.listItemSubtitle}>
                  Retorno em {textoMes(retorno.mes, hoje).toLowerCase()} já
                  está na lista, a agendar.
                </Text>
              ) : (
                <>
                  <Text style={globalStyles.helperText}>
                    Pediu para voltar? Escolha o mês; o dia você marca depois.
                  </Text>
                  <SeletorMesAno
                    value={retorno?.mes || null}
                    hoje={hoje}
                    onChange={(mes) =>
                      setRetorno(mes ? { mes, itemId: null } : null)
                    }
                  />
                </>
              )}
            </>
          )}
        </AreaFormulario>

        <AlertaModal
          visible={avisos.length > 0}
          onClose={() => setAvisos([])}
          titulo="Confere?"
          mensagem={avisos.join("\n\n")}
          icone="alert-circle-outline"
          corIcone={colors.pending}
          botoes={[
            { texto: "Corrigir", onPress: () => setAvisos([]) },
            {
              texto: "Salvar assim",
              onPress: () => {
                setAvisos([]);
                gravar();
              },
            },
          ]}
        />
      </View>
    </JanelaModal>
  );
}
