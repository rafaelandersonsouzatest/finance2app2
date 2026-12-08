import { useState, useMemo, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { globalStyles } from '../../styles/globalStyles';
import { colors } from '../../styles/colors';
import { vibrarLeve, vibrarSucesso } from '../../utils/haptics';
import { formatarDataParaExibicao } from '../../utils/formatarData';
import { calendarioDoPais } from '../../data/calendarioVacinal';
import {
  vacinasDoMembro,
  agruparVacinas,
  campanhasDaRegiao,
  avisoDaCampanha,
  cartoesDasOutras,
  comDose,
  semDose,
  comNaoTomou,
  comVariasDoses,
  comAplicacao,
  semAplicacao,
  comOutra,
  semOutra,
  aplicacoesDe,
  idadeEmMeses,
  filtroInicial,
  buscarVacinas,
  outrosNomesNaBusca,
  resumoAplicacoes,
  vacinasPorVacina,
  temRecomendadaParticular,
  comInicioDaAplicacao,
  comInicioAntes,
  comCampanha,
  semCampanha,
} from '../../utils/vacinas';
import CampoBusca from '../CampoBusca';
import VacinaDoseModal from './VacinaDoseModal';
import MarcarVariasVacinasModal from './MarcarVariasVacinasModal';
import OutraVacinaModal from './OutraVacinaModal';
import CampanhaVacinaModal from './CampanhaVacinaModal';
import EscolherEstado from './EscolherEstado';
import { useAuth } from '../../auth/useAuth';
import { nomeDoEstado } from '../../data/estados';

// Aba Vacinas de um membro (1.19.0, 2026-11-25). Com data de nascimento:
// atrasadas, para agora, sem registro, próximas... (regras em utils/vacinas.js).
// Sem data: "só registrar" — o calendário inteiro, para marcar o que tomou.
// Quem é dono dos dados (a tela do membro) passa `registro` e
// `aoSalvar(novoRegistro)`; aqui só se monta o registro novo.
// `aoErro(mensagem)`: aviso de falha ao salvar.
// 1.20.4 (pedido do usuário): busca no topo (em todos os grupos) e uma fileira
// de filtros, um grupo por vez, no lugar dos grupos que abriam e fechavam.
// 1.20.18 (pedido do usuário): duas visões — "Por vacina" (padrão, como a
// caderneta: um cartão por vacina, um quadradinho por dose) e "Por situação"
// (os filtros de antes). O app lembra a última escolhida (neste celular).
// 1.20.25 (pedido do usuário): campanha da região pelo estado do perfil (`uf`,
// card para responder se ainda não respondeu; "Mudar estado" depois) e as
// vacinas fora do calendário em cartões na visão Por vacina.

const ESTADO = {
  atrasada: { texto: 'Atrasada', estilo: globalStyles.vacinaEstadoAtrasada, cor: colors.error, icone: 'alert-circle-outline' },
  agora: { texto: 'Para agora', estilo: globalStyles.vacinaEstadoAgora, cor: colors.pending, icone: 'needle' },
  paraTomar: { texto: 'Para tomar', estilo: globalStyles.vacinaEstadoAgora, cor: colors.pending, icone: 'needle' },
  semRegistro: { texto: 'Sem registro', estilo: globalStyles.vacinaEstadoNeutro, cor: colors.textSecondary, icone: 'help-circle-outline' },
  proxima: { texto: 'Próxima', estilo: globalStyles.vacinaEstadoProxima, cor: colors.primary, icone: 'calendar-clock' },
  futura: { texto: '', estilo: globalStyles.vacinaEstadoNeutro, cor: colors.textSecondary, icone: 'calendar-blank-outline' },
  recomendada: { texto: 'Recomendada (particular)', estilo: globalStyles.vacinaEstadoParticular, cor: colors.decorativePurple, icone: 'star-outline' },
  tomada: { texto: 'Tomada', estilo: globalStyles.vacinaEstadoTomada, cor: colors.success, icone: 'check-circle' },
  foraDaIdade: { texto: 'Passou da idade', estilo: globalStyles.vacinaEstadoNeutro, cor: colors.textSecondary, icone: 'clock-outline' },
  naoMarcada: { texto: 'Não marcada', estilo: globalStyles.vacinaEstadoNeutro, cor: colors.textSecondary, icone: 'checkbox-blank-circle-outline' },
};

// Filtro marcado com a cor do grupo (o resto usa o azul).
const FILTRO_ATIVO = {
  atrasada: [globalStyles.vacinaFiltroAtrasada, globalStyles.vacinaEstadoAtrasada],
  agora: [globalStyles.vacinaFiltroAgora, globalStyles.vacinaEstadoAgora],
  tomada: [globalStyles.vacinaFiltroTomada, globalStyles.vacinaEstadoTomada],
  recomendada: [globalStyles.vacinaFiltroParticular, globalStyles.vacinaEstadoParticular],
};
const FILTRO_ATIVO_PADRAO = [globalStyles.mercadoChipAtivo, globalStyles.modalOptionTextSelected];

// Cor do quadradinho e do resumo do cartão (visão Por vacina).
const CELULA = {
  tomada: [globalStyles.vacinaCelulaTomada, globalStyles.vacinaEstadoTomada],
  atrasada: [globalStyles.vacinaCelulaAtrasada, globalStyles.vacinaEstadoAtrasada],
  agora: [globalStyles.vacinaCelulaAgora, globalStyles.vacinaEstadoAgora],
  paraTomar: [globalStyles.vacinaCelulaAgora, globalStyles.vacinaEstadoAgora],
  recomendada: [globalStyles.vacinaCelulaParticular, globalStyles.vacinaEstadoParticular],
  proxima: [null, globalStyles.vacinaEstadoProxima],
};
const CELULA_PADRAO = [null, globalStyles.vacinaEstadoNeutro];
const TOM_RESUMO = {
  atrasada: globalStyles.vacinaEstadoAtrasada,
  agora: globalStyles.vacinaEstadoAgora,
  ok: globalStyles.vacinaEstadoTomada,
  particular: globalStyles.vacinaEstadoParticular,
  neutro: globalStyles.vacinaEstadoNeutro,
};
const CHAVE_VISAO = 'saude.vacinas.visao';

const ondeTexto = (onde) => (onde === 'sus' ? 'SUS' : onde === 'particular' ? 'Particular' : null);
const dataTexto = (iso) => (iso ? formatarDataParaExibicao(iso).replace(/-/g, '/') : 'Data não lembrada');

export default function AbaVacinas({ membro, registro, gestacao, hoje, aoSalvar, aoErro }) {
  const calendario = calendarioDoPais();
  const { profile, atualizarPerfil } = useAuth();
  const uf = profile?.uf; // undefined = ainda não respondeu; null = prefere não dizer
  const [escolhendoUf, setEscolhendoUf] = useState(false);
  const itens = useMemo(
    () => vacinasDoMembro({ nascimento: membro.dataNascimento, hoje, registro, gestacao, uf }),
    [membro.dataNascimento, hoje, registro, gestacao, uf]
  );
  const grupos = useMemo(() => agruparVacinas(itens), [itens]);
  const [filtro, setFiltro] = useState(null);
  const [visao, setVisao] = useState('vacina');
  useEffect(() => {
    AsyncStorage.getItem(CHAVE_VISAO)
      .then((v) => v === 'situacao' && setVisao('situacao'))
      .catch(() => {});
  }, []);
  const trocarVisao = (v) => {
    vibrarLeve();
    setVisao(v);
    AsyncStorage.setItem(CHAVE_VISAO, v).catch(() => {});
  };
  const cartoes = useMemo(() => vacinasPorVacina(itens, registro), [itens, registro]);
  const temParticular = temRecomendadaParticular(itens);
  const [busca, setBusca] = useState('');
  const [dose, setDose] = useState(null);
  const [doseVisivel, setDoseVisivel] = useState(false);
  const [variasVisivel, setVariasVisivel] = useState(false);
  const [outra, setOutra] = useState(null);
  const [outraVisivel, setOutraVisivel] = useState(false);
  // Dose de campanha (1.20.20): { vacinaId, nomeVacina, campanha|null }
  const [doseCampanha, setDoseCampanha] = useState(null);
  const [campanhaVisivel, setCampanhaVisivel] = useState(false);

  const campanha = campanhasDaRegiao(calendario.campanhas, uf).find((c) => c.inicio <= hoje && hoje <= c.fim);
  const meses = idadeEmMeses(membro.dataNascimento, hoje);
  const podeGestacao = meses === null || meses >= 120;
  const outras = registro?.outras || [];
  const cartoesOutras = useMemo(() => cartoesDasOutras(registro), [registro]);

  const escolherUf = (novo) => {
    vibrarLeve();
    setEscolhendoUf(false);
    atualizarPerfil({ uf: novo }).catch(() => aoErro('Não foi possível salvar o estado. Confira a internet e tente de novo.'));
  };
  // Para "marcar várias": doses únicas ainda não tomadas (não as do futuro).
  const paraMarcar = itens.filter(
    (i) => i.tipo === 'dose' && !['tomada', 'futura', 'proxima'].includes(i.estado)
  );

  const filtroAtual = filtroInicial(grupos, filtro);
  const grupoAtual = grupos.find((g) => g.id === filtroAtual);
  const encontradas = useMemo(() => buscarVacinas(grupos, busca), [grupos, busca]);
  const outrosNomes = useMemo(() => outrosNomesNaBusca(busca), [busca]);

  const gravar = (novo) => {
    vibrarSucesso();
    aoSalvar(novo).catch(() => aoErro('Não foi possível salvar a vacina. Confira a internet e tente de novo.'));
  };

  const abrirDose = (item) => {
    vibrarLeve();
    setDose(item);
    setDoseVisivel(true);
  };

  // Início/campanha da dose aberta, sempre do registro de agora (a janela
  // continua aberta enquanto a pessoa troca uma dose de início para campanha).
  const esquemaAberto = itens.find((i) => i.chave === dose?.chave)?.esquema || null;

  const salvarDose = ({ inicioAntes, ...dados }) => {
    setDoseVisivel(false);
    if (dose.tipo !== 'recorrente') return gravar(comDose(registro, dose.chave, dados));
    const novo = comAplicacao(registro, dose.chave, dados);
    gravar(inicioAntes ? comInicioAntes(novo, dose.chave, true) : novo);
  };

  const abrirCelula = (cel, nomeVacina) => {
    // 1.20.25: cartão de vacina fora do calendário — a dose, ou uma nova com o mesmo nome
    if (cel.outra || cel.registrarOutra) {
      vibrarLeve();
      setOutra(cel.outra || { nome: cel.registrarOutra });
      setOutraVisivel(true);
      return;
    }
    if (cel.registrarCampanha || cel.campanhaRegistro) {
      vibrarLeve();
      setDoseCampanha({ vacinaId: cel.registrarCampanha || cel.campanhaRegistro.vacina, nomeVacina, campanha: cel.campanhaRegistro || null });
      setCampanhaVisivel(true);
      return;
    }
    abrirDose(cel.item);
  };

  const linha = (item) => {
    const e = ESTADO[item.estado];
    const detalhes =
      item.estado === 'tomada' && item.registro
        ? [dataTexto(item.registro.data), ondeTexto(item.registro.onde), item.registro.variante].filter(Boolean).join(' · ')
        : [e.texto, item.quando].filter(Boolean).join(' · ');
    return (
      <TouchableOpacity key={item.chave} style={globalStyles.listItem} onPress={() => abrirDose(item)} activeOpacity={0.8}>
        <View style={globalStyles.listItemContent}>
          <MaterialCommunityIcons name={e.icone} size={24} color={e.cor} style={globalStyles.listItemIcon} />
          <View style={globalStyles.listItemInfo}>
            <Text style={globalStyles.listItemTitle} numberOfLines={1}>
              {item.vacina.nome} · {item.def.rotulo}
            </Text>
            <Text style={e.estilo} numberOfLines={2}>
              {detalhes}
            </Text>
            {item.tipo === 'recorrente' && (
              <Text style={globalStyles.listItemSubtitle} numberOfLines={1}>
                {resumoAplicacoes(aplicacoesDe(registro, item.chave))}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Estado onde moram (1.20.25): no topo enquanto não respondeu; depois, no
  // fim da aba pelo "Mudar estado".
  const cartaoEstado = (
    <View style={[globalStyles.card, { marginBottom: 12 }]}>
      <Text style={globalStyles.listItemTitle}>Em que estado vocês moram?</Text>
      <Text style={globalStyles.listItemSubtitle}>
        As campanhas de vacinação (como a da gripe) têm datas diferentes conforme a região. Com o estado, o app mostra as
        da sua.
      </Text>
      <EscolherEstado valor={uf} aoEscolher={escolherUf} />
      {escolhendoUf && (
        <TouchableOpacity onPress={() => setEscolhendoUf(false)} style={{ marginTop: 10, alignSelf: 'flex-end' }}>
          <Text style={globalStyles.cancelButtonText}>Cancelar</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // Um cartão da visão Por vacina (do calendário ou fora dele — 1.20.25).
  const cartao = (id, titulo, resumo, celulas) => (
    <View key={id} style={globalStyles.vacinaCartao}>
      <View style={globalStyles.vacinaCartaoCabecalho}>
        <Text style={[globalStyles.vacinaCartaoTitulo, { flex: 1 }]}>{titulo}</Text>
        <Text style={TOM_RESUMO[resumo.tom]}>{resumo.texto}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {celulas.map((cel) => {
          if (cel.separador) {
            return (
              <Text key={cel.chave} style={[globalStyles.vacinaFaixa, { width: '100%' }]}>
                {cel.rotulo}
              </Text>
            );
          }
          const botao = cel.registrar || cel.registrarCampanha || cel.registrarOutra;
          const [estiloCelula, estiloTexto] = botao
            ? [null, cel.registrarCampanha ? globalStyles.vacinaCampanhaTexto : globalStyles.botaoContornoTexto]
            : cel.campanha && cel.estado === 'tomada'
              ? [globalStyles.vacinaCelulaCampanha, globalStyles.vacinaCampanhaTexto]
              : CELULA[cel.estado] || CELULA_PADRAO;
          return (
            <TouchableOpacity
              key={cel.chave}
              style={[globalStyles.vacinaCelula, { width: '33.33%' }, estiloCelula, botao && { justifyContent: 'center', alignItems: 'center' }]}
              onPress={() => abrirCelula(cel, titulo)}
            >
              {!!cel.rotulo && <Text style={globalStyles.vacinaCelulaRotulo}>{cel.rotulo}</Text>}
              <Text style={estiloTexto}>{cel.texto}</Text>
              {!!cel.detalhe && (
                <Text style={globalStyles.vacinaCelulaDetalhe} numberOfLines={2}>
                  {cel.detalhe}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  // O que é o roxo (pedido do usuário): aparece nas duas visões.
  const legendaParticular = (
    <View style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 12 }]}>
      <MaterialCommunityIcons name="star-outline" size={20} color={colors.decorativePurple} style={{ marginRight: 10 }} />
      <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>
        <Text style={globalStyles.vacinaEstadoParticular}>Em roxo: recomendadas na rede particular.</Text> A SBIm recomenda; o SUS não dá para
        esta idade. Não contam como atrasadas.
      </Text>
    </View>
  );

  return (
    <View>
      {meses === null && (
        <View style={[globalStyles.card, { marginBottom: 12 }]}>
          <Text style={globalStyles.listItemTitle}>Só registrar</Text>
          <Text style={globalStyles.listItemSubtitle}>
            Sem a data de nascimento, o app não calcula o que está atrasado. Marque o que já foi tomado; para o
            acompanhamento completo, coloque a data na Ficha.
          </Text>
        </View>
      )}

      {uf === undefined ? (
        cartaoEstado
      ) : (
        !!campanha && (
          <View style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 12 }]}>
            <MaterialCommunityIcons name="bullhorn-outline" size={22} color={colors.primary} style={{ marginRight: 10 }} />
            <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>{avisoDaCampanha(campanha, uf)}</Text>
          </View>
        )
      )}

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
        <TouchableOpacity
          style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]}
          onPress={() => {
            vibrarLeve();
            setVariasVisivel(true);
          }}
          disabled={paraMarcar.length === 0}
        >
          <MaterialCommunityIcons name="checkbox-multiple-marked-outline" size={18} color={colors.primary} style={{ marginRight: 6 }} />
          <Text style={globalStyles.botaoContornoTexto}>Marcar várias</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[globalStyles.botaoContorno, { flex: 1, paddingVertical: 10 }]}
          onPress={() => {
            vibrarLeve();
            setOutra(null);
            setOutraVisivel(true);
          }}
        >
          <MaterialCommunityIcons name="plus" size={18} color={colors.primary} style={{ marginRight: 6 }} />
          <Text style={globalStyles.botaoContornoTexto}>Outra vacina</Text>
        </TouchableOpacity>
      </View>

      <View style={[globalStyles.vacinaVisoes, { marginBottom: 12 }]}>
        {[
          ['vacina', 'Por vacina'],
          ['situacao', 'Por situação'],
        ].map(([id, rotulo]) => (
          <TouchableOpacity
            key={id}
            style={[globalStyles.vacinaVisao, visao === id && globalStyles.vacinaVisaoAtiva]}
            onPress={() => trocarVisao(id)}
          >
            <Text style={[globalStyles.vacinaVisaoTexto, visao === id && globalStyles.modalOptionTextSelected]}>{rotulo}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Buscar vacina. Ex: BCG, gripe" ativo={!!busca.trim()} />

      {busca.trim() ? (
        <View style={{ marginTop: 12, marginBottom: 12 }}>
          {outrosNomes.map((o) => (
            <View key={o.vacina} style={[globalStyles.mercadoOpcao, { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 8 }]}>
              <MaterialCommunityIcons name="information-outline" size={22} color={colors.primary} style={{ marginRight: 10 }} />
              <Text style={[globalStyles.listItemSubtitle, { flex: 1 }]}>
                {o.antigo ? `"${o.termo}" é um nome antigo: hoje se chama ${o.vacina}.` : `"${o.termo}" é outro nome da ${o.vacina}.`}
                {encontradas.length > 0 ? ' Registre nela:' : ''}
              </Text>
            </View>
          ))}
          {encontradas.length === 0 ? (
            <Text style={globalStyles.listItemSubtitle}>
              {outrosNomes.length > 0
                ? 'Ela não está no calendário desta idade. Para registrar mesmo assim, use "Outra vacina".'
                : `Nenhuma vacina com "${busca.trim()}". Se não está no calendário, use "Outra vacina".`}
            </Text>
          ) : (
            encontradas.map(linha)
          )}
        </View>
      ) : visao === 'vacina' ? (
        <View style={{ marginTop: 12, marginBottom: 12 }}>
          {grupos.some((g) => g.id === 'atrasada' || g.id === 'agora') && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {grupos
                .filter((g) => g.id === 'atrasada' || g.id === 'agora')
                .map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 8 }, FILTRO_ATIVO[g.id][0]]}
                    onPress={() => {
                      setFiltro(g.id);
                      trocarVisao('situacao');
                    }}
                  >
                    <Text style={FILTRO_ATIVO[g.id][1]}>
                      {g.curto} {g.itens.length}
                    </Text>
                  </TouchableOpacity>
                ))}
            </View>
          )}
          {temParticular && legendaParticular}
          {cartoes.map((c) => cartao(c.id, c.vacina.nome, c.resumo, c.celulas))}
          {cartoesOutras.length > 0 && (
            <>
              <Text style={[globalStyles.mercadoSecaoTitulo, { marginTop: 4, marginBottom: 8 }]}>Outras vacinas</Text>
              {cartoesOutras.map((c) => cartao(c.id, c.nome, c.resumo, c.celulas))}
            </>
          )}
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 12 }}
          >
            {grupos.map((g) => {
              const ativo = g.id === filtroAtual;
              const [estiloChip, estiloTexto] = FILTRO_ATIVO[g.id] || FILTRO_ATIVO_PADRAO;
              return (
                <TouchableOpacity
                  key={g.id}
                  style={[globalStyles.mercadoChip, { paddingHorizontal: 12, paddingVertical: 8 }, ativo && estiloChip]}
                  onPress={() => {
                    vibrarLeve();
                    setFiltro(g.id);
                  }}
                >
                  <Text style={[globalStyles.modalOptionText, ativo && estiloTexto]}>
                    {g.curto} {g.itens.length}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          {filtroAtual === 'recomendada' && legendaParticular}
          <View style={{ marginBottom: 12 }}>{grupoAtual?.itens.map(linha)}</View>
        </>
      )}

      {/* Na visão Por vacina, as outras já estão em cartões (1.20.25) */}
      {outras.length > 0 && (busca.trim() || visao !== 'vacina') && (
        <View style={{ marginBottom: 12 }}>
          <Text style={[globalStyles.mercadoSecaoTitulo, { marginBottom: 8 }]}>Outras vacinas</Text>
          {outras.map((o) => (
            <TouchableOpacity
              key={o.id}
              style={globalStyles.listItem}
              onPress={() => {
                vibrarLeve();
                setOutra(o);
                setOutraVisivel(true);
              }}
            >
              <View style={globalStyles.listItemContent}>
                <MaterialCommunityIcons name="check-circle" size={24} color={colors.success} style={globalStyles.listItemIcon} />
                <View style={globalStyles.listItemInfo}>
                  <Text style={globalStyles.listItemTitle}>{o.nome}</Text>
                  <Text style={globalStyles.vacinaEstadoTomada}>
                    {[dataTexto(o.data), ondeTexto(o.onde)].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {podeGestacao && !gestacao?.ativa && (
        <Text style={[globalStyles.helperText, { marginBottom: 8 }]}>
          Está grávida? Comece a acompanhar no módulo Gestação (ou na Ficha) para ver as vacinas da gestação.
        </Text>
      )}
      <Text style={globalStyles.helperText}>
        Segue o calendário do SUS e da SBIm (2026) e serve para organizar: não substitui a orientação do médico ou do
        posto. Algumas pessoas (com doença crônica, trabalhadores da saúde, entre outras) têm esquemas especiais —
        confira no posto.
      </Text>
      {uf !== undefined &&
        (escolhendoUf ? (
          <View style={{ marginTop: 12 }}>{cartaoEstado}</View>
        ) : (
          <TouchableOpacity
            onPress={() => {
              vibrarLeve();
              setEscolhendoUf(true);
            }}
            style={{ marginTop: 8 }}
          >
            <Text style={globalStyles.helperText}>
              Campanhas de vacinação: {nomeDoEstado(uf) || 'datas do Sul, Sudeste, Centro-Oeste e Nordeste'} ·{' '}
              <Text style={globalStyles.textAccent}>Mudar estado</Text>
            </Text>
          </TouchableOpacity>
        ))}

      <VacinaDoseModal
        visivel={doseVisivel}
        item={dose}
        aplicacoes={dose?.tipo === 'recorrente' ? aplicacoesDe(registro, dose.chave) : []}
        aoSalvar={salvarDose}
        aoDesmarcar={() => {
          setDoseVisivel(false);
          gravar(semDose(registro, dose.chave));
        }}
        aoNaoTomou={() => {
          setDoseVisivel(false);
          gravar(comNaoTomou(registro, dose.chave));
        }}
        aoRemoverAplicacao={(id) => gravar(semAplicacao(registro, id))}
        esquema={esquemaAberto}
        aoTrocarInicio={(id, inicio) => gravar(comInicioDaAplicacao(registro, id, inicio))}
        aoDesfazerAntes={() => gravar(comInicioAntes(registro, dose.chave, false))}
        aoFechar={() => setDoseVisivel(false)}
      />

      <CampanhaVacinaModal
        visivel={campanhaVisivel}
        nomeVacina={doseCampanha?.nomeVacina}
        campanha={doseCampanha?.campanha}
        aoSalvar={(dados) => {
          setCampanhaVisivel(false);
          gravar(comCampanha(registro, { ...dados, vacina: doseCampanha.vacinaId }));
        }}
        aoExcluir={() => {
          setCampanhaVisivel(false);
          gravar(semCampanha(registro, doseCampanha.campanha.id));
        }}
        aoFechar={() => setCampanhaVisivel(false)}
      />

      <MarcarVariasVacinasModal
        visivel={variasVisivel}
        doses={paraMarcar}
        aoSalvar={(chaves, dados) => {
          setVariasVisivel(false);
          gravar(comVariasDoses(registro, chaves, dados));
        }}
        aoFechar={() => setVariasVisivel(false)}
      />

      <OutraVacinaModal
        visivel={outraVisivel}
        outra={outra}
        aoSalvar={(dados) => {
          setOutraVisivel(false);
          gravar(comOutra(registro, dados));
        }}
        aoExcluir={() => {
          setOutraVisivel(false);
          gravar(semOutra(registro, outra.id));
        }}
        aoFechar={() => setOutraVisivel(false)}
      />
    </View>
  );
}
