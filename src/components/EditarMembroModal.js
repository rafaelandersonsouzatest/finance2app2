// src/components/EditarMembroModal.js
// Hub de edição de um Membro — nome, avatar e exclusão no mesmo fluxo (ver
// SPRINT5_DISCOVERY.md, refinamento de UX pós-Sprint 5: "tocar em qualquer
// membro da lista abre a edição", em vez de o avatar ser o único ponto
// clicável). Quem decide *para onde* cada alteração é gravada (perfil do
// proprietário vs. documento de Membro) é sempre quem chama este
// componente — ele só sabe "renomear"/"salvar avatar"/"excluir", nunca
// Firestore diretamente.
import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from "react-native";
import JanelaModal from './JanelaModal';
import { MaterialIcons } from "@expo/vector-icons";
import { globalStyles } from "../styles/globalStyles";
import { colors } from "../styles/colors";
import { isMembroProprietario } from "../utils/membros";
import AvatarRenderer from "./AvatarRenderer";
import AvatarEditor from "./AvatarEditor";
import AlertaModal from "./AlertaModal";
import AreaFormulario from "./AreaFormulario";
import SeletorData from "./SeletorData";
import ExcluirMembroModal from "./ExcluirMembroModal";
import EscolherSexo from "./saude/EscolherSexo";
import { formatarDataParaExibicao, normalizarParaISO } from "../utils/formatarData";
import { nascimentoNoFuturo, AVISO_NASCIMENTO_FUTURO } from "../utils/saude";

export default function EditarMembroModal({
  visivel,
  onFechar,
  membro,
  seedPadraoAvatar,
  aoRenomear,
  aoSalvarAvatar,
  // Data de nascimento (ISO ou null) — opcional; define a ordem dos membros
  // e, na Saúde, as vacinas pela idade (2026-11-25).
  aoSalvarNascimento,
  // Sexo (1.19.4, opcional): 'feminino' | 'masculino' | 'naoInformar' | null.
  aoSalvarSexo,
  // Arquivar/reativar (2026-11-25): sai das listas sem apagar nada.
  aoArquivar,
  aoReativar,
  // Excluir com escolha (ExcluirMembroModal): `aoContarDados()` e
  // `aoExcluir(colecoesParaApagar)`.
  aoContarDados,
  aoExcluir,
}) {
  const [novoNome, setNovoNome] = useState("");
  const [salvandoNome, setSalvandoNome] = useState(false);
  const [erroNome, setErroNome] = useState(null);
  const [erroData, setErroData] = useState(null);
  const [editorAvatarVisivel, setEditorAvatarVisivel] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [erroExclusao, setErroExclusao] = useState(null);
  const [arquivando, setArquivando] = useState(false);

  // 🔹 Só recarrega ao abrir — mesmo princípio já usado em ModalEdicao.js e
  // AvatarEditor.js ("atualiza só ao abrir, não a cada re-render").
  useEffect(() => {
    if (!visivel) return;
    setNovoNome(membro?.nome || "");
    setErroNome(null);
    setErroData(null);
    setErroExclusao(null);
    setConfirmarExclusao(false);
  }, [visivel]);

  if (!membro) return null;

  const proprietario = isMembroProprietario(membro);
  const arquivado = membro.ativo === false;

  // Data depois de hoje não é gravada (1.21.1): a roleta volta para a data salva.
  const salvarNascimento = (dataDaRoleta) => {
    const iso = dataDaRoleta ? normalizarParaISO(dataDaRoleta) : null;
    if (nascimentoNoFuturo(iso, normalizarParaISO(new Date()))) {
      setErroData(AVISO_NASCIMENTO_FUTURO);
      return;
    }
    setErroData(null);
    aoSalvarNascimento?.(iso).catch((err) =>
      setErroData(err?.message || "Não foi possível salvar a data. Tente novamente.")
    );
  };

  const salvarSexo = (sexo) =>
    aoSalvarSexo?.(sexo).catch((err) =>
      setErroNome(err?.message || "Não foi possível salvar. Tente novamente.")
    );

  const arquivarOuReativar = async () => {
    if (arquivando) return;
    try {
      setArquivando(true);
      await (arquivado ? aoReativar() : aoArquivar());
      setConfirmarExclusao(false);
      onFechar();
    } catch (err) {
      setErroExclusao(err?.message || "Não foi possível salvar. Tente novamente.");
    } finally {
      setArquivando(false);
    }
  };

  const salvarNome = async () => {
    const nomeLimpo = novoNome.trim();
    if (!nomeLimpo) {
      setErroNome("Digite um nome.");
      return;
    }
    if (nomeLimpo === membro.nome) return;
    try {
      setSalvandoNome(true);
      await aoRenomear(nomeLimpo);
    } catch (err) {
      setErroNome(err?.message || "Não foi possível salvar. Tente novamente.");
    } finally {
      setSalvandoNome(false);
    }
  };

  return (
    <JanelaModal visivel={visivel} aoFechar={onFechar}>
      <View style={globalStyles.modalContainer}>
        <View style={globalStyles.modalHeader}>
          <Text style={globalStyles.modalTitle}>Editar membro</Text>
          <TouchableOpacity onPress={onFechar}>
            <MaterialIcons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <AreaFormulario>
          <TouchableOpacity
            style={{ alignItems: "center", marginBottom: 20 }}
            onPress={() => setEditorAvatarVisivel(true)}
          >
            <AvatarRenderer avatar={membro.avatar} nome={membro.nome} tamanho={96} />
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 6 }}>
              Tocar para editar o avatar
            </Text>
          </TouchableOpacity>

          <Text style={[globalStyles.label, { marginBottom: 6 }]}>Nome</Text>
          <TextInput
            style={globalStyles.input}
            value={novoNome}
            onChangeText={(t) => {
              setNovoNome(t);
              if (erroNome) setErroNome(null);
            }}
            placeholderTextColor={colors.textSecondary}
          />
          {!!erroNome && (
            <Text style={{ color: colors.error, fontSize: 12, marginTop: 4 }}>{erroNome}</Text>
          )}
          <TouchableOpacity
            style={[globalStyles.modalBotaoAdd, { marginTop: 12 }]}
            onPress={salvarNome}
            disabled={salvandoNome}
          >
            {salvandoNome ? (
              <ActivityIndicator color={colors.textOnColor} />
            ) : (
              <>
                <MaterialIcons name="check" size={20} color={colors.textOnColor} />
                <Text style={globalStyles.modalBotaoAddTexto}>Salvar nome</Text>
              </>
            )}
          </TouchableOpacity>

          {!!aoSalvarNascimento && (
            <>
              <Text style={[globalStyles.label, { marginTop: 20 }]}>Data de nascimento (opcional)</Text>
              <SeletorData
                value={membro.dataNascimento ? formatarDataParaExibicao(membro.dataNascimento) : ""}
                onChangeText={salvarNascimento}
              />
              {!!erroData && <Text style={globalStyles.errorText}>{erroData}</Text>}
              <Text style={globalStyles.helperText}>
                Coloca a família em ordem (do mais velho ao mais novo) e, no módulo Saúde, mostra as vacinas para a idade.
              </Text>
              {!!membro.dataNascimento && (
                <TouchableOpacity onPress={() => salvarNascimento(null)} style={{ marginTop: 8 }}>
                  <Text style={globalStyles.cancelButtonText}>Tirar a data</Text>
                </TouchableOpacity>
              )}
            </>
          )}

          {!!aoSalvarSexo && (
            <>
              <Text style={[globalStyles.label, { marginTop: 20 }]}>Sexo (opcional)</Text>
              <EscolherSexo valor={membro.sexo} aoEscolher={salvarSexo} />
              <Text style={globalStyles.helperText}>
                No módulo Saúde, escolhe a curva de crescimento certa (é diferente para meninos e meninas).
              </Text>
            </>
          )}

          {/* 🔹 O proprietário da conta não pode ser excluído aqui — excluir
              a conta em si é um fluxo à parte (ver ContaScreen.js). */}
          {!proprietario && !!aoArquivar && (
            <TouchableOpacity
              style={[globalStyles.botaoContorno, { marginTop: 24, paddingVertical: 12 }]}
              onPress={arquivarOuReativar}
              disabled={arquivando}
            >
              {arquivando ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <MaterialIcons name={arquivado ? "unarchive" : "archive"} size={20} color={colors.primary} style={{ marginRight: 8 }} />
                  <Text style={globalStyles.botaoContornoTexto}>{arquivado ? "Reativar membro" : "Arquivar membro"}</Text>
                </>
              )}
            </TouchableOpacity>
          )}
          {!proprietario && !!aoArquivar && (
            <Text style={globalStyles.helperText}>
              {arquivado
                ? "Arquivado: não aparece nas listas, mas tudo dele continua guardado."
                : "Arquivar tira das listas sem apagar nada. Dá para reativar depois."}
            </Text>
          )}

          {!proprietario && (
            <TouchableOpacity
              style={[globalStyles.modalBotaoAdd, { marginTop: 24, backgroundColor: colors.error }]}
              onPress={() => setConfirmarExclusao(true)}
            >
              <MaterialIcons name="delete-outline" size={20} color={colors.textOnColor} />
              <Text style={globalStyles.modalBotaoAddTexto}>Excluir membro</Text>
            </TouchableOpacity>
          )}
        </AreaFormulario>

        <ExcluirMembroModal
          visivel={confirmarExclusao}
          nome={membro.nome}
          aoContar={aoContarDados}
          aoArquivar={!arquivado && aoArquivar ? arquivarOuReativar : undefined}
          aoFechar={() => setConfirmarExclusao(false)}
          aoExcluir={async (apagar) => {
            await aoExcluir(apagar);
            setConfirmarExclusao(false);
            onFechar();
          }}
        />

        <AlertaModal
          visible={!!erroExclusao}
          onClose={() => setErroExclusao(null)}
          titulo="Não foi possível excluir"
          mensagem={erroExclusao || ""}
          icone="alert-circle-outline"
          corIcone={colors.error}
        />

        <AvatarEditor
          visivel={editorAvatarVisivel}
          onFechar={() => setEditorAvatarVisivel(false)}
          avatarAtual={membro.avatar}
          seedPadrao={seedPadraoAvatar}
          nome={membro.nome}
          aoSalvar={aoSalvarAvatar}
        />
      </View>
    </JanelaModal>
  );
}

// Ações da EditarMembroModal ligadas ao Firestore — as duas telas que a abrem
// (MembrosScreen e GerenciarMembrosModal) usam esta mesma ligação.
// `api`: o retorno do useMembros. O proprietário edita nome/avatar pelo
// perfil (sincroniza o membro-espelho — ver useAuth.js); o resto grava
// direto no membro.
export function acoesDoMembro(membro, api, atualizarPerfil) {
  if (!membro) return {};
  const dono = isMembroProprietario(membro);
  return {
    aoRenomear: (nome) => (dono ? atualizarPerfil({ apelido: nome }) : api.atualizarMembro(membro.id, { nome })),
    aoSalvarAvatar: (avatar) =>
      dono ? atualizarPerfil({ avatarUrl: avatar }) : api.atualizarMembro(membro.id, { avatar }),
    aoSalvarNascimento: (dataNascimento) => api.atualizarMembro(membro.id, { dataNascimento }),
    aoSalvarSexo: (sexo) => api.atualizarMembro(membro.id, { sexo }),
    aoArquivar: () => api.arquivarMembro(membro.id),
    aoReativar: () => api.reativarMembro(membro.id),
    aoContarDados: () => api.contarDadosDoMembro(membro.id),
    aoExcluir: (apagar) => api.excluirMembro(membro.id, { apagar }),
  };
}
