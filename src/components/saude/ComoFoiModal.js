import { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, Platform } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import JanelaModal from "../JanelaModal";
import AreaFormulario from "../AreaFormulario";
import ListaEditavel from "./ListaEditavel";
import SeletorMesAno from "../SeletorMesAno";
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
} from "../../utils/saude";

// "Como foi" uma consulta ou exame (1.19.2, 2026-11-26) — abre depois de a
// pessoa confirmar que foi (ConfirmarComparecimentoModal): o que foi
// dito (no exame, o resultado), medidas, recomendações, remédios receitados,
// exames pedidos e retorno (só o mês — vira "a agendar"). Em cima, o que foi
// dito na última vez com a mesma especialidade. Regras: utils/saude.js.
// 1.19.3: campos a mais conforme a especialidade (camposDaConsulta — peso e
// altura, pressão, grau dos óculos...); nas outras, "+ Registrar peso e
// altura". "O que fazer" virou "Recomendações"; retorno numa roleta de mês e
// ano (passa de 1 ano).
// `aoSalvar(form)`: quem chama limpa (comoFoiParaSalvar), cria os "a agendar"
// e leva os remédios de uso contínuo para a Ficha.
// `aoEditarAgendamento()`: troca para o formulário do agendamento (data, hora...).
// `idadeMeses`: idade da pessoa (cabeça só até 3 anos).

const texto = (n) =>
  n === null || n === undefined ? "" : String(n).replace(".", ",");
const grauTexto = (n) =>
  n === null || n === undefined
    ? ""
    : (n > 0 ? "+" : "") + n.toFixed(2).replace(".", ",");
const olhoVazio = { esferico: "", cilindrico: "", eixo: "" };
// Grau tem sinal de menos: no iPhone o teclado decimal não tem "-".
const TECLADO_GRAU = Platform.select({
  ios: "numbers-and-punctuation",
  default: "numeric",
});
const SO_NUMERO = /[^0-9,.]/g;
const NUMERO_COM_SINAL = /[^0-9,.+\-−]/g;

export default function ComoFoiModal({
  visivel,
  item,
  anterior,
  hoje,
  idadeMeses = null,
  ocupado = false,
  aoSalvar,
  aoEditarAgendamento,
  aoFechar,
  onDismiss,
}) {
  const [anotacoes, setAnotacoes] = useState("");
  const [medidas, setMedidas] = useState({});
  const [sinais, setSinais] = useState({});
  const [grau, setGrau] = useState({ od: olhoVazio, oe: olhoVazio, adicao: "" });
  const [extraMedidas, setExtraMedidas] = useState(false);
  const [tarefas, setTarefas] = useState([]);
  const [remedios, setRemedios] = useState([]);
  const [exames, setExames] = useState([]);
  const [retorno, setRetorno] = useState(null);

  useEffect(() => {
    if (!visivel || !item) return;
    const m = item.medidas || {};
    const s = item.sinais || {};
    const olho = (o) => ({
      esferico: grauTexto(o?.esferico),
      cilindrico: grauTexto(o?.cilindrico),
      eixo: texto(o?.eixo),
    });
    setAnotacoes(item.anotacoes || "");
    setMedidas({
      peso: texto(m.peso),
      altura: texto(m.altura),
      perimetroCefalico: texto(m.perimetroCefalico),
      cintura: texto(m.cintura),
      gordura: texto(m.gordura),
    });
    setSinais({
      pressaoSistolica: texto(s.pressaoSistolica),
      pressaoDiastolica: texto(s.pressaoDiastolica),
      frequencia: texto(s.frequencia),
      saturacao: texto(s.saturacao),
      glicemia: texto(s.glicemia),
      alturaUterina: texto(s.alturaUterina),
      bcf: texto(s.bcf),
    });
    setGrau({
      od: olho(item.grau?.od),
      oe: olho(item.grau?.oe),
      adicao: grauTexto(item.grau?.adicao),
    });
    setExtraMedidas(!!(m.peso || m.altura));
    setTarefas(item.tarefas || []);
    setRemedios(item.remediosReceitados || []);
    setExames(item.examesPedidos || []);
    setRetorno(item.retorno || null);
  }, [visivel]);

  if (!item) return null;
  const consulta = item.tipo !== "exame";
  const retornoCriado = !!retorno?.itemId;
  const campos = camposDaConsulta(item, { idadeMeses, extraMedidas });
  const temMedidas =
    campos.algumaMedida ||
    campos.cintura ||
    campos.gordura ||
    campos.pressao ||
    campos.frequencia ||
    campos.saturacao ||
    campos.glicemia ||
    campos.alturaUterina ||
    campos.bcf;

  const salvar = () =>
    aoSalvar({
      comparecimento: "foi",
      anotacoes,
      medidas: consulta ? medidas : null,
      sinais: consulta ? sinais : null,
      grau: consulta && campos.grau ? grau : null,
      tarefas,
      remediosReceitados: consulta ? remedios : [],
      examesPedidos: consulta ? exames : [],
      retorno: consulta ? retorno : null,
    });

  const titulo = (t) => (
    <Text style={[globalStyles.modalSectionTitle, { marginTop: 20 }]}>{t}</Text>
  );

  // Campo numérico. `valor`/`mudar`: de qual estado. O grau aceita sinal
  // (teclado e filtro próprios); o resto, só número.
  const numero = (chave, rotulo, valor, mudar, opcoes = {}) => {
    const { exemplo = "—", teclado = "decimal-pad", filtro = SO_NUMERO } =
      opcoes;
    return (
      <View style={{ flex: 1 }} key={chave}>
        <Text style={globalStyles.label} numberOfLines={1}>
          {rotulo}
        </Text>
        <TextInput
          style={globalStyles.input}
          value={valor || ""}
          onChangeText={(v) => mudar(v.replace(filtro, ""))}
          keyboardType={teclado}
          placeholder={exemplo}
          placeholderTextColor={colors.textSecondary}
        />
      </View>
    );
  };
  const medida = (chave, rotulo, exemplo) =>
    numero(
      chave,
      rotulo,
      medidas[chave],
      (v) => setMedidas((m) => ({ ...m, [chave]: v })),
      { exemplo },
    );
  const sinal = (chave, rotulo, exemplo) =>
    numero(
      chave,
      rotulo,
      sinais[chave],
      (v) => setSinais((m) => ({ ...m, [chave]: v })),
      { exemplo },
    );
  const comSinal = { teclado: TECLADO_GRAU, filtro: NUMERO_COM_SINAL };
  const grauCampo = (olho, chave, rotulo, exemplo) =>
    numero(
      `${olho}-${chave}`,
      rotulo,
      grau[olho][chave],
      (v) => setGrau((g) => ({ ...g, [olho]: { ...g[olho], [chave]: v } })),
      chave === "eixo" ? { exemplo } : { exemplo, ...comSinal },
    );
  const linha = (...filhos) => (
    <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
      {filhos.filter(Boolean)}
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

          {consulta && temMedidas && (
            <>
              {titulo("Medidas (opcional)")}
              {campos.algumaMedida &&
                linha(
                  campos.peso && medida("peso", "Peso (kg)", "Ex: 12,4"),
                  campos.altura && medida("altura", "Altura (cm)", "Ex: 85"),
                  campos.perimetroCefalico &&
                    medida("perimetroCefalico", "Cabeça (cm)", "Ex: 46"),
                )}
              {(campos.cintura || campos.gordura) &&
                linha(
                  campos.cintura && medida("cintura", "Cintura (cm)", "Ex: 82"),
                  campos.gordura && medida("gordura", "Gordura (%)", "Ex: 22"),
                )}
              {campos.pressao &&
                linha(
                  sinal("pressaoSistolica", "Pressão (máxima)", "Ex: 12"),
                  sinal("pressaoDiastolica", "Pressão (mínima)", "Ex: 8"),
                )}
              {(campos.frequencia || campos.saturacao || campos.glicemia) &&
                linha(
                  campos.frequencia &&
                    sinal("frequencia", "Batimentos (bpm)", "Ex: 72"),
                  campos.saturacao &&
                    sinal("saturacao", "Saturação (%)", "Ex: 98"),
                  campos.glicemia &&
                    sinal("glicemia", "Glicemia (mg/dL)", "Ex: 95"),
                )}
              {(campos.alturaUterina || campos.bcf) &&
                linha(
                  campos.alturaUterina &&
                    sinal("alturaUterina", "Altura uterina (cm)", "Ex: 28"),
                  campos.bcf && sinal("bcf", "Batimentos do bebê", "Ex: 140"),
                )}
            </>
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

          {consulta && campos.grau && (
            <>
              {titulo("Grau dos óculos (opcional)")}
              <Text style={globalStyles.helperText}>
                Copie da receita. Ex: -2,50 (miopia), +1,00 (hipermetropia).
              </Text>
              {[
                ["od", "Olho direito"],
                ["oe", "Olho esquerdo"],
              ].map(([olho, nome]) => (
                <View key={olho}>
                  <Text style={[globalStyles.label, { marginTop: 8 }]}>
                    {nome}
                  </Text>
                  {linha(
                    grauCampo(olho, "esferico", "Esférico", "-2,50"),
                    grauCampo(olho, "cilindrico", "Cilíndrico", "-0,75"),
                    grauCampo(olho, "eixo", "Eixo (°)", "180"),
                  )}
                </View>
              ))}
              {linha(
                numero(
                  "adicao",
                  "Adição (perto)",
                  grau.adicao,
                  (v) => setGrau((g) => ({ ...g, adicao: v })),
                  { exemplo: "+1,50", ...comSinal },
                ),
                <View key="vazio1" style={{ flex: 1 }} />,
                <View key="vazio2" style={{ flex: 1 }} />,
              )}
            </>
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
      </View>
    </JanelaModal>
  );
}
