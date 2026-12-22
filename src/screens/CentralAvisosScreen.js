// src/screens/CentralAvisosScreen.js
// Central de Avisos in-app (ver SPRINT3_DISCOVERY.md, seção 5): três blocos
// fixos, sem nenhuma configuração de usuário nesta primeira versão. Mesma
// fonte de dados da Agenda Financeira (useProximosEventos).
import React from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { globalStyles } from '../styles/globalStyles';
import { colors } from '../styles/colors';
import { useProximosEventos } from '../hooks/useEventosFinanceiros';
import ItemEventoFinanceiro from '../components/agenda/ItemEventoFinanceiro';
import ItemConviteDivisao from '../components/ItemConviteDivisao';
import ItemPropostaAlteracao from '../components/ItemPropostaAlteracao';
import ItemValorSemDestino from '../components/ItemValorSemDestino';
import ItemAvisoCartao from '../components/ItemAvisoCartao';
import { useAvisos } from '../hooks/useAvisos';
import ItemAvisoSaude from '../components/ItemAvisoSaude';
import ItemAvisoVacina from '../components/ItemAvisoVacina';
import ItemAvisoRemedio from '../components/ItemAvisoRemedio';
import { useLembretes } from '../contexts/LembretesContext';
import { normalizarParaISO } from '../utils/formatarData';
import AlertaModal from '../components/AlertaModal';
import ModalEditorParcelas from '../components/ModalEditorParcelas';
import { useDivisaoDespesaContext } from '../contexts/DivisaoDespesaContext';

const JANELA_DIAS = 7;

// `renderItem` (opcional) — permite reaproveitar o mesmo bloco "título + lista
// + texto vazio" para um tipo de item diferente de evento financeiro (ver
// seção "Convites de divisão de despesa" abaixo, Etapa 4.4). Sem essa prop,
// o comportamento é idêntico ao de antes (ItemEventoFinanceiro).
function Secao({ titulo, eventos, textoVazio, onToggleStatus, onEditar, onExcluir, renderItem }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <Text style={globalStyles.tituloSecaoAvisos}>{titulo}</Text>
      {eventos.length === 0 ? (
        <Text style={globalStyles.helperText}>{textoVazio}</Text>
      ) : renderItem ? (
        eventos.map(renderItem)
      ) : (
        eventos.map((evento) => (
          <ItemEventoFinanceiro
            key={evento.id}
            evento={evento}
            onToggleStatus={onToggleStatus}
            onEditar={onEditar}
            onExcluir={onExcluir}
          />
        ))
      )}
    </View>
  );
}

export default function CentralAvisosScreen() {
  const {
    vencidos,
    venceHoje,
    proximosDias,
    loading,
    toggleStatus,
    editar,
    confirmarExcluir,
    alertaExclusao,
    fecharAlertaExclusao,
    editorExclusao,
    fecharEditorExclusao,
    confirmarEditorExclusao,
  } = useProximosEventos(JANELA_DIAS);

  const {
    convitesPendentes,
    respondendoEventoId,
    aceitarConvite,
    recusarConvite,
    propostasPendentes,
    respondendoPropostaId,
    responderProposta,
    despesasComValorSemDestino,
    resolvendoValorSemDestino,
    resolverValorSemDestino,
    conexoesAceitas,
    membrosSelecionaveis,
  } = useDivisaoDespesaContext();
  // Avisos guardados (1.21.5): correção das datas das compras no cartão.
  const { avisos, excluirAviso } = useAvisos();
  const avisosCartao = avisos.filter((a) => a.tipo === 'cartaoCorrigido' || a.tipo === 'cartaoConferir');
  // Saúde (1.22.1): consultas e exames de hoje e de amanhã — do LembretesContext.
  const navigation = useNavigation();
  const { saudeHoje, saudeAmanha, vacinasPessoas, vacinasParticulares, remediosPessoas, dispensarParticular, vencidosAnteriores } =
    useLembretes();
  const abrirRemedios = (item) => navigation.navigate('MembroSaude', { membroId: item.membroId, aba: 'remedios' });
  const saude = [...saudeHoje, ...saudeAmanha];
  // Vacinas (1.22.5): pendências por pessoa e recomendadas da rede particular.
  const vacinas = [...vacinasParticulares.map((v) => ({ ...v, particular: true })), ...vacinasPessoas];
  const abrirVacinas = (item) => navigation.navigate('MembroSaude', { membroId: item.membroId, aba: 'vacinas' });
  const hoje = normalizarParaISO(new Date());
  const abrirConsulta = (item) => navigation.navigate('MembroSaude', { membroId: item.membroId, abrirItemId: item.id });

  if (loading) {
    return (
      <View style={globalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const acoes = { onToggleStatus: toggleStatus, onEditar: editar, onExcluir: confirmarExcluir };

  return (
    <ScrollView style={globalStyles.container} contentContainerStyle={{ padding: 16 }}>
      {/* Convites de divisão de despesa — mesma fonte usada pelo badge do
          sino (DivisaoDespesaContext), nunca uma segunda busca (ver
          COLABORACAO_ARQUITETURA_V1.md). Só aparece quando há pendência: se
          a Colaboração ainda não estiver disponível, convitesPendentes já
          chega vazio (ver DivisaoDespesaContext.js). */}
      {convitesPendentes.length > 0 && (
        <Secao
          titulo="Convites de divisão de despesa"
          eventos={convitesPendentes}
          textoVazio=""
          renderItem={(convite) => (
            <ItemConviteDivisao
              key={convite.id}
              convite={convite}
              respondendo={respondendoEventoId === convite.eventoId}
              onAceitar={aceitarConvite}
              onRecusar={recusarConvite}
              conexoesAceitas={conexoesAceitas}
            />
          )}
        />
      )}

      {/* Propostas de alteração pós-aceite (Etapa 3.9, seção 11.1/11.3) —
          mesma fonte do badge do sino, nunca uma segunda busca. */}
      {propostasPendentes.length > 0 && (
        <Secao
          titulo="Propostas de alteração"
          eventos={propostasPendentes}
          textoVazio=""
          renderItem={(proposta) => (
            <ItemPropostaAlteracao
              key={proposta.id}
              proposta={proposta}
              respondendo={respondendoPropostaId === proposta.id}
              onAceitar={(id) => responderProposta(id, true)}
              onRecusar={(id) => responderProposta(id, false)}
              conexoesAceitas={conexoesAceitas}
            />
          )}
        />
      )}

      {/* Valor "sem destino" de um cancelamento anterior, ainda não decidido
          (seção 11.3) — pedido do usuário: um lembrete aqui além do banner
          dentro de ModalGerenciarDivisao, com todas as opções de destino
          (não só devolver pro criador). */}
      {despesasComValorSemDestino.length > 0 && (
        <Secao
          titulo="Valores sem destino"
          eventos={despesasComValorSemDestino}
          textoVazio=""
          renderItem={(despesa) => (
            <ItemValorSemDestino
              key={despesa.id}
              despesa={despesa}
              resolvendo={resolvendoValorSemDestino}
              onResolver={resolverValorSemDestino}
              conexoesAceitas={conexoesAceitas}
              membrosSelecionaveis={membrosSelecionaveis}
            />
          )}
        />
      )}

      {avisosCartao.length > 0 && (
        <Secao
          titulo="Compras no cartão"
          eventos={avisosCartao}
          textoVazio=""
          renderItem={(aviso) => (
            <ItemAvisoCartao
              key={aviso.id}
              aviso={aviso}
              aoDispensar={(id) => excluirAviso(id).catch((e) => console.warn('Aviso não apagado:', e?.message))}
            />
          )}
        />
      )}

      {saude.length > 0 && (
        <Secao
          titulo="Saúde"
          eventos={saude}
          textoVazio=""
          renderItem={(item) => <ItemAvisoSaude key={item.id} item={item} hoje={hoje} aoAbrir={abrirConsulta} />}
        />
      )}

      {vacinas.length > 0 && (
        <Secao
          titulo="Vacinas"
          eventos={vacinas}
          textoVazio=""
          renderItem={(item) => (
            <ItemAvisoVacina
              key={item.id}
              item={item}
              particular={!!item.particular}
              aoAbrir={abrirVacinas}
              aoDispensar={dispensarParticular}
            />
          )}
        />
      )}

      {/* 1.23.6: doses de remédio dos últimos 7 dias sem marcar, por pessoa. */}
      {remediosPessoas.length > 0 && (
        <Secao
          titulo="Remédios"
          eventos={remediosPessoas}
          textoVazio=""
          renderItem={(item) => <ItemAvisoRemedio key={item.id} item={item} aoAbrir={abrirRemedios} />}
        />
      )}

      {/* 1.23.2: + as contas dos 2 meses anteriores (até 60 dias), do LembretesContext. */}
      <Secao titulo="Vencidos" eventos={[...vencidosAnteriores, ...vencidos]} textoVazio="Nenhuma pendência vencida." {...acoes} />
      <Secao titulo="Vencem hoje" eventos={venceHoje} textoVazio="Nada vencendo hoje." {...acoes} />
      <Secao
        titulo={`Próximos ${JANELA_DIAS} dias`}
        eventos={proximosDias}
        textoVazio="Nada previsto para os próximos dias."
        {...acoes}
      />

      <AlertaModal visible={alertaExclusao.visivel} onClose={fecharAlertaExclusao} {...alertaExclusao} />
      <ModalEditorParcelas
        visivel={editorExclusao.visivel}
        aoFechar={fecharEditorExclusao}
        aoConfirmar={confirmarEditorExclusao}
        descricao={editorExclusao.descricao}
        totalParcelas={editorExclusao.valoresIniciais.length}
        valoresIniciais={editorExclusao.valoresIniciais}
        bloqueadas={editorExclusao.bloqueadas}
      />
    </ScrollView>
  );
}
