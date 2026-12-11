import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { useAuth } from '../auth/useAuth';
import { getNomeExibicao } from '../utils/perfil';
import AlertaModal from '../components/AlertaModal';
import AvatarRenderer from '../components/AvatarRenderer';
import AvatarEditor from '../components/AvatarEditor';
import ExcluirContaModal from '../components/ExcluirContaModal';
import EstadoModal from '../components/saude/EstadoModal';
import { useTrocaDeModal } from '../hooks/useTrocaDeModal';
import { useMembros } from '../hooks/useMembros';
import { useFichasSaude } from '../hooks/useFichasSaude';
import { membrosAtivos } from '../utils/membros';
import { mudancasAoMudarFamilia, membrosEmOutroEstado } from '../utils/vacinas';
import { nomeDoEstado } from '../data/estados';

export default function ContaScreen() {
  const { user, profile, logout, atualizarPerfil } = useAuth();
  const navigation = useNavigation();
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const [editandoNome, setEditandoNome] = useState(false);
  const [novoNome, setNovoNome] = useState(profile?.apelido || '');
  const [erroNome, setErroNome] = useState(null);
  const [salvandoNome, setSalvandoNome] = useState(false);
  const [editorAvatarVisivel, setEditorAvatarVisivel] = useState(false);
  const [excluirContaVisivel, setExcluirContaVisivel] = useState(false);
  // Estado da família (1.21.3): escolhe as datas das campanhas de vacinação.
  // Quem mora em outro estado muda na Ficha de Saúde dele; aqui, ao mudar o da
  // família, a janela pergunta se essa pessoa continua lá ou vai junto.
  const [estadoVisivel, setEstadoVisivel] = useState(false);
  const [erroEstado, setErroEstado] = useState(null);
  const { abrirDepoisDeFechar, aoTerminarDeFechar } = useTrocaDeModal();
  const { membros: todosMembros } = useMembros();
  const membros = membrosAtivos(todosMembros);
  const { fichas, definirEstado } = useFichasSaude();
  // Quem mora em outro estado (1.21.6): aparece embaixo, como na tela da Saúde.
  const emOutroEstado = membrosEmOutroEstado(membros, fichas, profile?.uf).map(
    (m) => `${m.nome}: ${nomeDoEstado(fichas.find((f) => f.id === m.id)?.uf) || 'não informado'}`
  );
  const salvarEstado = async ({ uf, vaoJunto }) => {
    setEstadoVisivel(false);
    try {
      await atualizarPerfil({ uf });
      await Promise.all(mudancasAoMudarFamilia(membros, fichas, uf, vaoJunto).map((m) => definirEstado(m.membroId, m.uf)));
    } catch (e) {
      abrirDepoisDeFechar(() => setErroEstado('Não foi possível salvar o estado. Confira a internet e tente de novo.'));
    }
  };

  const confirmarESair = async () => {
    setConfirmarSaida(false);
    await logout();
  };

  const abrirEdicaoNome = () => {
    setNovoNome(profile?.apelido || '');
    setErroNome(null);
    setEditandoNome(true);
  };

  const salvarNome = async () => {
    const nomeLimpo = novoNome.trim();
    if (!nomeLimpo) {
      setErroNome('Digite um nome.');
      return;
    }
    try {
      setSalvandoNome(true);
      await atualizarPerfil({ apelido: nomeLimpo });
      setEditandoNome(false);
    } catch (err) {
      setErroNome('Não foi possível salvar. Tente novamente.');
    } finally {
      setSalvandoNome(false);
    }
  };

  return (
    <View style={[globalStyles.container, { padding: 20 }]}>
      <View
        style={[
          globalStyles.card,
          { alignItems: 'center', paddingVertical: 24, marginBottom: 20 },
        ]}
      >
        <TouchableOpacity onPress={() => setEditorAvatarVisivel(true)}>
          <AvatarRenderer
            avatar={profile?.avatarUrl}
            nome={getNomeExibicao(profile)}
            variante="profile"
          />
        </TouchableOpacity>

        {editandoNome ? (
          <View style={{ width: '100%', marginTop: 12 }}>
            <TextInput
              style={globalStyles.input}
              value={novoNome}
              onChangeText={setNovoNome}
              placeholder="Como você quer ser chamado(a)?"
              placeholderTextColor={colors.textSecondary}
              autoFocus
            />
            {!!erroNome && (
              <Text style={{ color: colors.error, fontSize: 12, marginTop: 4 }}>
                {erroNome}
              </Text>
            )}
            <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12 }}>
              <TouchableOpacity
                onPress={() => setEditandoNome(false)}
                disabled={salvandoNome}
                style={{ marginRight: 24 }}
              >
                <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={salvarNome} disabled={salvandoNome}>
                {salvandoNome ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Text style={{ color: colors.primary, fontWeight: '600' }}>Salvar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            onPress={abrirEdicaoNome}
            style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}
          >
            <Text style={[globalStyles.headerTitle, { textAlign: 'center' }]}>
              {getNomeExibicao(profile)}
            </Text>
            <MaterialCommunityIcons
              name="pencil-outline"
              size={16}
              color={colors.textSecondary}
              style={{ marginLeft: 6 }}
            />
          </TouchableOpacity>
        )}

        {!!profile?.email && (
          <Text style={globalStyles.helperText}>
            {profile.email}
          </Text>
        )}
      </View>

      <TouchableOpacity
        style={[globalStyles.listItem, { marginTop: 8 }]}
        onPress={() => navigation.navigate('AlterarSenha')}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons
            name="lock-outline"
            size={22}
            color={colors.textPrimary}
            style={{ marginRight: 12 }}
          />
          <Text style={globalStyles.listItemTitle}>Alterar senha</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      <TouchableOpacity style={[globalStyles.listItem, { marginTop: 8 }]} onPress={() => setEstadoVisivel(true)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <MaterialCommunityIcons name="map-marker-outline" size={22} color={colors.textPrimary} style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.listItemTitle}>Estado da família</Text>
            <Text style={globalStyles.listItemSubtitle}>
              {[nomeDoEstado(profile?.uf) || 'Não informado', ...emOutroEstado].join(' · ')}
            </Text>
          </View>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      {/* 🔹 Futuro (ver PROJECT_STATUS.md): vincular Google, gerenciamento de
          plano. */}

      <TouchableOpacity
        style={[globalStyles.listItem, { marginTop: 8 }]}
        onPress={() => setConfirmarSaida(true)}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons
            name="logout"
            size={22}
            color={colors.error}
            style={{ marginRight: 12 }}
          />
          <Text style={[globalStyles.listItemTitle, { color: colors.error }]}>
            Sair
          </Text>
        </View>
      </TouchableOpacity>

      {/* Exclusão de conta — discreta, separada do resto (exigência do Google
          Play / LGPD; fluxo em ExcluirContaModal). */}
      <TouchableOpacity
        style={{ marginTop: 32, alignItems: 'center', paddingVertical: 12 }}
        onPress={() => setExcluirContaVisivel(true)}
      >
        <Text style={{ color: colors.error, fontSize: 13 }}>Excluir minha conta</Text>
      </TouchableOpacity>

      <ExcluirContaModal
        visivel={excluirContaVisivel}
        onFechar={() => setExcluirContaVisivel(false)}
      />

      <AlertaModal
        visible={confirmarSaida}
        onClose={() => setConfirmarSaida(false)}
        titulo="Sair da conta"
        mensagem="Deseja realmente sair?"
        icone="logout"
        corIcone={colors.error}
        botoes={[
          { texto: 'Cancelar', onPress: () => setConfirmarSaida(false) },
          { texto: 'Sair', style: 'destructive', onPress: confirmarESair },
        ]}
      />

      <EstadoModal
        visivel={estadoVisivel}
        titulo="Estado da família"
        valor={profile?.uf}
        confirmar="mudanca"
        membros={membros}
        fichas={fichas}
        aoSalvar={salvarEstado}
        aoFechar={() => setEstadoVisivel(false)}
        onDismiss={aoTerminarDeFechar}
      />
      <AlertaModal visible={!!erroEstado} onClose={() => setErroEstado(null)} titulo="Ops" mensagem={erroEstado || ''} />

      <AvatarEditor
        visivel={editorAvatarVisivel}
        onFechar={() => setEditorAvatarVisivel(false)}
        avatarAtual={profile?.avatarUrl}
        seedPadrao={user?.uid}
        nome={getNomeExibicao(profile)}
        aoSalvar={(novoAvatar) => atualizarPerfil({ avatarUrl: novoAvatar })}
      />
    </View>
  );
}
