import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import JanelaModal from "../JanelaModal";
import AreaFormulario from "../AreaFormulario";
import ListaEditavel from "./ListaEditavel";
import { globalStyles } from "../../styles/globalStyles";
import { colors } from "../../styles/colors";
import { formatarDataParaExibicao } from "../../utils/formatarData";
import {
  tipoSaude,
  textoMes,
  proximosMeses,
  textoMedidas,
} from "../../utils/saude";

// "Como foi" uma consulta ou exame (1.19.2, 2026-11-26) — abre depois de a
// pessoa confirmar que foi (ConfirmarComparecimentoModal): o que foi
// dito (no exame, o resultado), medidas, o que fazer, remédios receitados,
// exames pedidos e retorno (só o mês — vira "a agendar"). Em cima, o que foi
// dito na última vez com o mesmo nome. Regras: utils/saude.js.
// `aoSalvar(form)`: quem chama limpa (comoFoiParaSalvar), cria os "a agendar"
// e leva os remédios de uso contínuo para a Ficha.
// `aoEditarAgendamento()`: troca para o formulário do agendamento (data, hora...).
// `mostrarPerimetro`: perímetro da cabeça só para criança pequena.

const texto = (n) =>
  n === null || n === undefined ? "" : String(n).replace(".", ",");

export default function ComoFoiModal({
  visivel,
  item,
  anterior,
  hoje,
  mostrarPerimetro = false,
  ocupado = false,
  aoSalvar,
  aoEditarAgendamento,
  aoFechar,
  onDismiss,
}) {
  const [anotacoes, setAnotacoes] = useState("");
  const [medidas, setMedidas] = useState({
    peso: "",
    altura: "",
    perimetroCefalico: "",
  });
  const [tarefas, setTarefas] = useState([]);
  const [remedios, setRemedios] = useState([]);
  const [exames, setExames] = useState([]);
  const [retorno, setRetorno] = useState(null);

  useEffect(() => {
    if (!visivel || !item) return;
    setAnotacoes(item.anotacoes || "");
    setMedidas({
      peso: texto(item.medidas?.peso),
      altura: texto(item.medidas?.altura),
      perimetroCefalico: texto(item.medidas?.perimetroCefalico),
    });
    setTarefas(item.tarefas || []);
    setRemedios(item.remediosReceitados || []);
    setExames(item.examesPedidos || []);
    setRetorno(item.retorno || null);
  }, [visivel]);

  if (!item) return null;
  const consulta = item.tipo !== "exame";
  const retornoCriado = !!retorno?.itemId;

  const salvar = () =>
    aoSalvar({
      comparecimento: "foi",
      anotacoes,
      medidas: consulta ? medidas : null,
      tarefas,
      remediosReceitados: consulta ? remedios : [],
      examesPedidos: consulta ? exames : [],
      retorno: consulta ? retorno : null,
    });

  const chip = (chave, rotulo, ativo, aoTocar, desabilitado) => (
    <TouchableOpacity
      key={chave}
      style={[
        globalStyles.mercadoChip,
        { paddingHorizontal: 12, paddingVertical: 8 },
        ativo && globalStyles.mercadoChipAtivo,
        desabilitado && globalStyles.botaoDesabilitado,
      ]}
      onPress={aoTocar}
      disabled={desabilitado}
    >
      <Text
        style={[
          globalStyles.modalOptionText,
          ativo && globalStyles.modalOptionTextSelected,
        ]}
      >
        {rotulo}
      </Text>
    </TouchableOpacity>
  );

  const titulo = (t) => (
    <Text style={[globalStyles.modalSectionTitle, { marginTop: 20 }]}>{t}</Text>
  );

  const medida = (chave, rotulo) => (
    <View style={{ flex: 1 }}>
      <Text style={globalStyles.label}>{rotulo}</Text>
      <TextInput
        style={globalStyles.input}
        value={medidas[chave]}
        onChangeText={(v) =>
          setMedidas((m) => ({ ...m, [chave]: v.replace(/[^0-9,.]/g, "") }))
        }
        keyboardType="decimal-pad"
        placeholder="—"
        placeholderTextColor={colors.textSecondary}
      />
    </View>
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
              {tipoSaude(item.tipo).rotulo} ·{" "}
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
              {(anterior.tarefas || []).map((t) => (
                <Text key={t.id} style={globalStyles.listItemSubtitle}>
                  {t.feita ? "✓" : "•"} {t.texto}
                </Text>
              ))}
              {!anterior.anotacoes &&
                !anterior.medidas &&
                !(anterior.tarefas || []).length && (
                  <Text style={globalStyles.listItemSubtitle}>
                    Nada anotado.
                  </Text>
                )}
            </View>
          )}

          <>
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
              <>
                {titulo("Medidas (opcional)")}
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {medida("peso", "Peso (kg)")}
                  {medida("altura", "Altura (cm)")}
                  {mostrarPerimetro &&
                    medida("perimetroCefalico", "Cabeça (cm)")}
                </View>
              </>
            )}

            {titulo("O que fazer")}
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
                      {caixa(!!r.continuo, () =>
                        mudar("continuo", !r.continuo),
                      )}
                      <Text
                        style={[
                          globalStyles.listItemSubtitle,
                          { marginLeft: 8 },
                        ]}
                      >
                        Uso contínuo (vai para a Ficha)
                      </Text>
                    </TouchableOpacity>
                  )}
                />

                {titulo("Exames pedidos")}
                <Text style={globalStyles.helperText}>
                  Cada um entra na lista como "a agendar".
                </Text>
                <ListaEditavel
                  itens={exames}
                  setItens={setExames}
                  campos={[{ chave: "nome", exemplo: "Ex: Audiometria" }]}
                  rotuloAdicionar="Adicionar exame"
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
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
                    >
                      {chip("nao", "Sem retorno", !retorno, () =>
                        setRetorno(null),
                      )}
                      {proximosMeses(hoje).map((mes) =>
                        chip(
                          mes,
                          textoMes(mes, hoje),
                          retorno?.mes === mes,
                          () => setRetorno({ mes, itemId: null }),
                        ),
                      )}
                    </ScrollView>
                  </>
                )}
              </>
            )}
          </>
        </AreaFormulario>
      </View>
    </JanelaModal>
  );
}
