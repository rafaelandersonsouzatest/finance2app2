// Contas da tela inicial (InicioScreen) a partir dos eventos financeiros
// (utils/eventosFinanceiros.js: { tipo, valor, data, pago }). Testado em
// src/utils/__tests__/resumoInicio.test.js.

const ehEntrada = (evento) => evento.tipo === 'entrada';
const soma = (lista) => lista.reduce((total, e) => total + (Number(e.valor) || 0), 0);

// Card de Finanças: quanto ainda falta pagar e receber no mês.
export function resumoDoMes(eventosDoMes = []) {
  const pendentes = eventosDoMes.filter((e) => !e.pago);
  return {
    aPagar: soma(pendentes.filter((e) => !ehEntrada(e))),
    aReceber: soma(pendentes.filter(ehEntrada)),
  };
}

// Destaque: contas (saídas) não pagas que vencem nos próximos dias.
export function resumoDaSemana(proximosDias = []) {
  const contas = proximosDias.filter((e) => !ehEntrada(e) && !e.pago);
  return { quantidade: contas.length, total: soma(contas) };
}

// "Para hoje": vencidos primeiro (mais antigo em cima), depois os de hoje;
// no máximo `limite` itens — o resto fica na Central de Avisos.
export function itensParaHoje(vencidos = [], venceHoje = [], limite = 5) {
  const porData = (a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0);
  const todos = [...[...vencidos].sort(porData), ...venceHoje];
  return { itens: todos.slice(0, limite), restantes: Math.max(todos.length - limite, 0) };
}
