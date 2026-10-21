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
