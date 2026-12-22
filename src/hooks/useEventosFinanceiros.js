// 🔹 HOOK: EVENTOS FINANCEIROS
// Fonte única de "o que vai acontecer" — usada pela Agenda Financeira
// (calendário + linha do tempo) e pela Central de Avisos.
// Ver SPRINT3_DISCOVERY.md (seção 3) para o raciocínio de arquitetura por
// trás deste hook antes de alterá-lo.
import { useMemo } from 'react';
import { useGastos } from './useGastos';
import { useEntradas } from './useEntradas';
import { useCartoes } from './useCartoes';
import { useEmprestimos } from './useEmprestimos';
import { useModelos } from './useModelos';
import { useExclusaoParcelada } from './useExclusaoParcelada';
import { normalizarEventos } from '../utils/eventosFinanceiros';
import { normalizarParaISO } from '../utils/formatarData';

// Eventos de um único mês/ano (real + projeção de fixos ainda não gerados).
// Base para a visão de Calendário da Agenda Financeira.
//
// Também expõe `toggleStatus`/`editar`/`excluir` — não são regras de negócio
// novas, apenas despacham para a mesma função de CRUD que TelaPadrao.js e as
// telas de Entradas/Saídas já usam para cada tipo (updateGasto, updateCartao
// etc.), já obtidas aqui mesmo pelos hooks de dados. Isso permite que a
// Agenda Financeira/Central de Avisos reaproveitem ModalDetalhes/ModalEdicao
// e o botão de status sem duplicar lógica (ver SPRINT3_DISCOVERY.md).
// Eventos "projetados" (sem `itemOriginal`) não têm ação — ainda não existem
// no Firestore para serem tocados.
export const useEventosFinanceiros = (mes, ano) => {
  const gastosHook = useGastos(mes, ano);
  const entradasHook = useEntradas(mes, ano);
  const cartoesHook = useCartoes(mes, ano);
  const emprestimosHook = useEmprestimos(mes, ano);
  const {
    confirmarExclusao,
    alertaExclusao,
    fecharAlertaExclusao,
    editorExclusao,
    fecharEditorExclusao,
    confirmarEditorExclusao,
  } = useExclusaoParcelada();
  const { modelos: modelosGasto, loading: loadingModelosGasto } = useModelos('gasto');
  const { modelos: modelosEntrada, loading: loadingModelosEntrada } = useModelos('entrada');

  const loading =
    gastosHook.loading ||
    entradasHook.carregando ||
    cartoesHook.loading ||
    emprestimosHook.loading ||
    loadingModelosGasto ||
    loadingModelosEntrada;

  const error =
    gastosHook.error || entradasHook.erro || cartoesHook.error || emprestimosHook.error || null;

  const { eventos, eventosPorDia } = useMemo(
    () =>
      normalizarEventos({
        gastos: gastosHook.gastos,
        entradas: entradasHook.entradas,
        cartoes: cartoesHook.cartoes,
        emprestimos: emprestimosHook.emprestimos,
        modelosGasto,
        modelosEntrada,
        mes,
        ano,
      }),
    [
      gastosHook.gastos,
      entradasHook.entradas,
      cartoesHook.cartoes,
      emprestimosHook.emprestimos,
      modelosGasto,
      modelosEntrada,
      mes,
      ano,
    ]
  );

  const toggleStatus = (evento) => {
    if (!evento.itemOriginal) return undefined;
    const dados = { ...evento.itemOriginal, pago: !evento.pago };
    switch (evento.tipo) {
      case 'gasto':
        return gastosHook.updateGasto(evento.itemOriginal.id, dados);
      case 'entrada':
        return entradasHook.atualizarEntrada(evento.itemOriginal.id, dados);
      case 'cartao':
        return cartoesHook.updateCartao(evento.itemOriginal.id, dados);
      case 'emprestimo':
        return emprestimosHook.updateEmprestimo(evento.itemOriginal.id, dados);
      default:
        return undefined;
    }
  };

  const editar = (evento, dadosEditados) => {
    if (!evento.itemOriginal) return undefined;
    switch (evento.tipo) {
      case 'gasto':
        return gastosHook.updateGasto(evento.itemOriginal.id, dadosEditados);
      case 'entrada':
        return entradasHook.atualizarEntrada(evento.itemOriginal.id, dadosEditados);
      case 'cartao':
        return cartoesHook.updateCartao(evento.itemOriginal.id, dadosEditados);
      case 'emprestimo':
        return emprestimosHook.updateEmprestimo(evento.itemOriginal.id, dadosEditados);
      default:
        return undefined;
    }
  };

  // 🔹 Abre o mesmo mecanismo único de confirmação de exclusão usado pelas
  // telas de Gastos/Empréstimos/Cartões (ver useExclusaoParcelada.js,
  // ARQUITETURA.md seção 17) — antes, a exclusão a partir do
  // Calendário/Linha do Tempo/Central de Avisos não pedia nenhuma
  // confirmação, para nenhum tipo de lançamento.
  const confirmarExcluir = (evento) => {
    if (!evento.itemOriginal) return;
    const item = evento.itemOriginal;

    switch (evento.tipo) {
      case 'gasto':
        confirmarExclusao({ item, tipoLabel: 'Gasto', excluirParcela: gastosHook.deleteGasto });
        break;
      case 'entrada':
        confirmarExclusao({ item, tipoLabel: 'Entrada', excluirParcela: entradasHook.excluirEntrada });
        break;
      case 'cartao':
        confirmarExclusao({
          item,
          tipoLabel: 'Compra',
          suportaGrupo: true,
          buscarParcelasDoGrupo: cartoesHook.buscarParcelasDaCompra,
          excluirParcela: cartoesHook.excluirParcela,
          excluirGrupoInteiro: cartoesHook.excluirGrupoInteiro,
          excluirComValoresPersonalizados: cartoesHook.excluirParcelaComValoresPersonalizados,
        });
        break;
      case 'emprestimo':
        confirmarExclusao({
          item,
          tipoLabel: 'Empréstimo',
          suportaGrupo: true,
          buscarParcelasDoGrupo: emprestimosHook.buscarParcelasDaCompra,
          excluirParcela: emprestimosHook.excluirParcela,
          excluirGrupoInteiro: emprestimosHook.excluirGrupoInteiro,
          excluirComValoresPersonalizados: emprestimosHook.excluirParcelaComValoresPersonalizados,
        });
        break;
      default:
        break;
    }
  };

  return {
    eventos,
    eventosPorDia,
    loading,
    error,
    toggleStatus,
    editar,
    confirmarExcluir,
    alertaExclusao,
    fecharAlertaExclusao,
    editorExclusao,
    fecharEditorExclusao,
    confirmarEditorExclusao,
  };
};

// Eventos "a partir de hoje", cruzando a virada de mês quando necessário —
// base da Central de Avisos e da visão padrão da Linha do Tempo Financeira.
// Limitação conhecida (aceita conscientemente, ver SPRINT3_DISCOVERY.md):
// "vencidos" só enxerga atraso dentro do mês atual e do mês seguinte, não
// lançamentos não pagos de meses mais antigos. Desde a 1.23.2 a Central soma
// os 2 meses anteriores (useVencidosAnteriores, via LembretesContext).
export const useProximosEventos = (dias = 7) => {
  const hoje = new Date();
  const mesAtual = hoje.getMonth() + 1;
  const anoAtual = hoje.getFullYear();

  const proximoMesData = new Date(anoAtual, mesAtual, 1);
  const mesSeguinte = proximoMesData.getMonth() + 1;
  const anoSeguinte = proximoMesData.getFullYear();

  const atual = useEventosFinanceiros(mesAtual, anoAtual);
  const seguinte = useEventosFinanceiros(mesSeguinte, anoSeguinte);

  const { vencidos, venceHoje, proximosDias } = useMemo(() => {
    const todos = [...atual.eventos, ...seguinte.eventos];
    const naoPagos = todos.filter((e) => !e.pago);

    const hojeISO = normalizarParaISO(hoje);
    const limite = new Date(hoje);
    limite.setDate(limite.getDate() + dias);
    const limiteISO = normalizarParaISO(limite);

    return {
      vencidos: naoPagos.filter((e) => e.data < hojeISO),
      venceHoje: naoPagos.filter((e) => e.data === hojeISO),
      proximosDias: naoPagos.filter((e) => e.data > hojeISO && e.data <= limiteISO),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atual.eventos, seguinte.eventos, dias]);

  return {
    vencidos,
    venceHoje,
    proximosDias,
    // Todos os eventos do mês atual (pagos ou não) — resumo do card de
    // Finanças na tela inicial; mesma busca, nenhuma a mais.
    eventosDoMes: atual.eventos,
    loading: atual.loading || seguinte.loading,
    error: atual.error || seguinte.error || null,
    // As ações não dependem de qual instância (mês atual/seguinte) as expôs —
    // updateGasto/updateCartao/etc. operam por id de documento, não pelo
    // mes/ano com que o hook foi instanciado. Tanto faz usar as de `atual`.
    toggleStatus: atual.toggleStatus,
    editar: atual.editar,
    confirmarExcluir: atual.confirmarExcluir,
    alertaExclusao: atual.alertaExclusao,
    fecharAlertaExclusao: atual.fecharAlertaExclusao,
    editorExclusao: atual.editorExclusao,
    fecharEditorExclusao: atual.fecharEditorExclusao,
    confirmarEditorExclusao: atual.confirmarEditorExclusao,
  };
};

// Contas atrasadas dos 2 meses anteriores (1.23.2, decisão do usuário
// 2026-12-21: "A + sino"): gastos, faturas do cartão e parcelas de empréstimo
// não pagos, vencidos há até `dias` dias. Completa o "vencidos" de
// useProximosEventos (que só vê o mês atual) — nos avisos do celular e na
// seção "Vencidos" da Central. Sem projetar lançamentos fixos (sem modelos):
// mês passado sem o fixo gerado não vira conta atrasada que nunca existiu.
// 1.23.7: + entradas não recebidas (só na Central; os avisos do celular
// continuam só com contas — lembretesDeContasAtrasadas filtra TIPOS_CONTA).
// Só o LembretesContext chama (um dono, uma busca); a Central recebe pronto.
// As ações (pagar, editar) da Central operam por id — servem para estes também.
export const useVencidosAnteriores = (dias = 60) => {
  const hoje = new Date();
  const m1 = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
  const m2 = new Date(hoje.getFullYear(), hoje.getMonth() - 2, 1);
  const mes1 = m1.getMonth() + 1;
  const ano1 = m1.getFullYear();
  const mes2 = m2.getMonth() + 1;
  const ano2 = m2.getFullYear();
  const gastos1 = useGastos(mes1, ano1);
  // Só leitura: sem recalcular (e gravar) gastos em porcentagem de meses passados.
  const entradas1 = useEntradas(mes1, ano1, { somenteLeitura: true });
  const entradas2 = useEntradas(mes2, ano2, { somenteLeitura: true });
  const cartoes1 = useCartoes(mes1, ano1);
  const emprestimos1 = useEmprestimos(mes1, ano1);
  const gastos2 = useGastos(mes2, ano2);
  const cartoes2 = useCartoes(mes2, ano2);
  const emprestimos2 = useEmprestimos(mes2, ano2);

  const hojeISO = normalizarParaISO(hoje);
  const vencidosAnteriores = useMemo(() => {
    const corte = new Date(hoje);
    corte.setDate(corte.getDate() - dias);
    const corteISO = normalizarParaISO(corte);
    const doMes = (g, en, c, e, mes, ano) =>
      normalizarEventos({ gastos: g.gastos, entradas: en.entradas, cartoes: c.cartoes, emprestimos: e.emprestimos, mes, ano }).eventos;
    return [
      ...doMes(gastos2, entradas2, cartoes2, emprestimos2, mes2, ano2),
      ...doMes(gastos1, entradas1, cartoes1, emprestimos1, mes1, ano1),
    ].filter((e) => !e.pago && e.itemOriginal && e.data >= corteISO && e.data < hojeISO);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    gastos1.gastos,
    entradas1.entradas,
    entradas2.entradas,
    cartoes1.cartoes,
    emprestimos1.emprestimos,
    gastos2.gastos,
    cartoes2.cartoes,
    emprestimos2.emprestimos,
    hojeISO,
    dias,
  ]);

  return {
    vencidosAnteriores,
    loading:
      gastos1.loading || entradas1.carregando || entradas2.carregando || cartoes1.loading || emprestimos1.loading || gastos2.loading || cartoes2.loading || emprestimos2.loading,
  };
};
