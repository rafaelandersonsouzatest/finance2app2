import { dataNoMes, mesesAteOPrimeiroVencimento } from './datasMensais';
import { normalizarParaISO } from './formatarData';
import { vencimentoCartaoPorNome } from './datasPadrao';

// Correção única das compras no cartão gravadas com a 1ª parcela um mês
// adiantada (1.21.4, 2026-12-10 — opção B do usuário: corrigir sozinho, uma
// vez, e avisar). O cálculo antigo (useCartoes.addCartao até a 1.21.3) não
// somava o mês quando o vencimento cai no mês seguinte ao fechamento (fecha
// 26, vence 3); a regra nova é `mesesAteOPrimeiroVencimento`.
//
// Decisões do usuário:
//   - corrige só a compra cuja 1ª parcela está EXATAMENTE onde a regra antiga
//     a poria (quem ajustou à mão não é tocado);
//   - as parcelas andam para o mês certo com o número e o valor; o "pago" (e a
//     data de pagamento) FICA NO MÊS — a pessoa pagou a fatura daquele mês,
//     fosse qual fosse o número da parcela; o mês novo no fim fica em aberto;
//   - fica de fora e vai para "confira à mão": compra com parcela adiantada, e
//     compra com pagamento num mês que sai da compra (não apagar pagamento).
// Rodar de novo não muda nada: corrigida, a 1ª parcela não bate mais com a
// regra antiga. Quem lê, grava e marca `correcoesFeitas` no perfil:
// hooks/useCorrecaoVencimentoCartao.js. Aqui só conta (sem Firestore).
// Testes: utils/__tests__/corrigirVencimentosCartao.test.js.

export const CORRECAO_VENCIMENTO_CARTAO = 'vencimentoCartao';
// 1.21.5: histórico ("Datas corrigidas" na Linha do Tempo) e avisos na Central
// de Avisos. Quem já tinha passado pela correção (1.21.4) ganha uma passada
// única de reconstrução (`reconstruirCorrecao`).
export const CORRECAO_VENCIMENTO_REGISTRO = 'vencimentoCartaoRegistro';
// A correção saiu em 2026-12-10: compra criada antes disso foi gravada pela
// regra antiga. (Compra lançada no próprio dia 10 ainda na versão antiga fica
// de fora da reconstrução — limitação aceita pelo usuário.)
export const INICIO_DA_CORRECAO_MS = new Date(2026, 11, 10).getTime();

const chaveMes = (ano, mes) => `${ano}-${mes}`;

// Dias do cartão como o addCartao usava (cadastro → nome → padrão).
function diasDoCartao(parcela, cadastrados) {
  const cadastrado = parcela.cartaoId ? cadastrados.find((c) => c.id === parcela.cartaoId) : null;
  const diaVencimento =
    cadastrado?.diaVencimento || vencimentoCartaoPorNome[parcela.cartao] || vencimentoCartaoPorNome.Default;
  const diaFechamento = cadastrado?.diaFechamento || diaVencimento - 7;
  return { diaVencimento, diaFechamento };
}

// Meses entre a compra e a 1ª parcela pela regra ANTIGA (cópia fiel do
// cálculo de antes, inclusive o `new Date` que transborda o dia).
function mesesPelaRegraAntiga(dataBase, diaFechamento) {
  const fechamento = new Date(dataBase.getFullYear(), dataBase.getMonth(), diaFechamento);
  return dataBase > fechamento ? 1 : 0;
}

// `parcelas`: documentos de `cartoes` ({ id, ...dados }); `cadastrados`:
// documentos de `carteira`. Devolve { corrigir, conferir }:
//   corrigir: [{ idCompra, descricao, cartao, de: {mes, ano}, para: {mes, ano},
//               atualizacoes: [{ id, dados }] }]
//   conferir: [{ idCompra, descricao, cartao, motivo: 'adiantada' | 'pagamento' }]
export function planoDeCorrecao(parcelas, cadastrados = []) {
  const porCompra = new Map();
  parcelas.forEach((p) => {
    if (!p.idCompra) return;
    if (!porCompra.has(p.idCompra)) porCompra.set(p.idCompra, []);
    porCompra.get(p.idCompra).push(p);
  });

  const corrigir = [];
  const conferir = [];
  porCompra.forEach((lista, idCompra) => {
    const primeira = lista.find((p) => Number(p.parcelaAtual) === 1);
    if (!primeira?.dataCompra || !primeira.dataVencimento) return;
    const dataBase = new Date(`${primeira.dataCompra}T00:00:00`);
    if (isNaN(dataBase.getTime())) return;
    const { diaVencimento, diaFechamento } = diasDoCartao(primeira, cadastrados);
    const ano = dataBase.getFullYear();
    const mes = dataBase.getMonth() + 1;

    const antigos = mesesPelaRegraAntiga(dataBase, diaFechamento);
    const novos = mesesAteOPrimeiroVencimento(dataBase, diaFechamento, diaVencimento);
    if (novos <= antigos) return;
    // Só se a 1ª parcela está onde a regra antiga a poria.
    if (normalizarParaISO(dataNoMes(ano, mes + antigos, diaVencimento)) !== primeira.dataVencimento) return;

    const resumo = { idCompra, descricao: primeira.descricao || 'Compra', cartao: primeira.cartao || '' };
    if (lista.some((p) => p.adiantada)) {
      conferir.push({ ...resumo, motivo: 'adiantada' });
      return;
    }

    // O "pago" fica no mês: mês (ano-mes) → pagamento que havia nele.
    const pagamentoDoMes = new Map();
    lista.forEach((p) => {
      if (p.pago) pagamentoDoMes.set(chaveMes(p.ano, p.mes), p.dataPagamento || null);
    });
    const novas = lista.map((p) => {
      const data = dataNoMes(ano, mes + novos + Number(p.parcelaAtual) - 1, diaVencimento);
      return { p, data, chave: chaveMes(data.getFullYear(), data.getMonth() + 1) };
    });
    const mesesNovos = new Set(novas.map((n) => n.chave));
    const perdePagamento = [...pagamentoDoMes.keys()].some((chave) => !mesesNovos.has(chave));
    if (perdePagamento) {
      conferir.push({ ...resumo, motivo: 'pagamento' });
      return;
    }

    const atualizacoes = novas
      .map(({ p, data, chave }) => {
        const pago = pagamentoDoMes.has(chave);
        const dados = {
          dataVencimento: normalizarParaISO(data),
          mes: data.getMonth() + 1,
          ano: data.getFullYear(),
          pago,
          dataPagamento: pago ? pagamentoDoMes.get(chave) : null,
        };
        const mudou =
          dados.dataVencimento !== p.dataVencimento ||
          dados.mes !== p.mes ||
          dados.ano !== p.ano ||
          dados.pago !== (p.pago === true) ||
          (dados.dataPagamento || null) !== (p.dataPagamento || null);
        return mudou ? { id: p.id, dados } : null;
      })
      .filter(Boolean);
    if (atualizacoes.length === 0) return;

    const novaPrimeira = novas.find((n) => Number(n.p.parcelaAtual) === 1).data;
    corrigir.push({
      ...resumo,
      de: { mes: primeira.mes, ano: primeira.ano },
      para: { mes: novaPrimeira.getMonth() + 1, ano: novaPrimeira.getFullYear() },
      atualizacoes,
    });
  });
  return { corrigir, conferir };
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeDoMes = ({ mes, ano }, comAno) => `${MESES[mes - 1]}${comAno ? `/${ano}` : ''}`;
const nomeDaCompra = (c) => (c.cartao ? `${c.descricao} (${c.cartao})` : c.descricao);

// Texto do aviso único (null = nada a dizer).
export function textoDoAviso({ corrigir, conferir }) {
  if (corrigir.length === 0 && conferir.length === 0) return null;
  const partes = [];
  if (corrigir.length > 0) {
    partes.push(
      `A 1ª parcela destas compras estava um mês adiantada e foi para o mês certo (os meses que você já tinha pago continuam pagos):\n${corrigir
        .map((c) => {
          const comAno = c.de.ano !== c.para.ano;
          return `• ${nomeDaCompra(c)}: ${nomeDoMes(c.de, comAno)} → ${nomeDoMes(c.para, comAno)}`;
        })
        .join('\n')}`
    );
  }
  if (conferir.length > 0) {
    partes.push(
      `Confira à mão (não mexemos):\n${conferir
        .map((c) => `• ${nomeDaCompra(c)}: ${c.motivo === 'adiantada' ? 'tem parcela adiantada' : 'tem pagamento num mês que sairia da compra'}`)
        .join('\n')}`
    );
  }
  partes.push('Você pode rever isso em Avisos (o sino).');
  return partes.join('\n\n');
}

export function tituloDoAviso({ corrigir }) {
  if (corrigir.length === 0) return 'Confira as datas de compras no cartão';
  return corrigir.length === 1 ? 'Corrigimos as datas de 1 compra no cartão' : `Corrigimos as datas de ${corrigir.length} compras no cartão`;
}

// Agrupa as parcelas por compra.
function porCompra(parcelas) {
  const grupos = new Map();
  parcelas.forEach((p) => {
    if (!p.idCompra) return;
    if (!grupos.has(p.idCompra)) grupos.set(p.idCompra, []);
    grupos.get(p.idCompra).push(p);
  });
  return grupos;
}

// Reconstrução (1.21.5) para quem já passou pela correção da 1.21.4, que não
// guardou o que fez: corrigida = compra criada ANTES da correção (`criadoEm`
// em ms, < `ateMs`) cuja 1ª parcela hoje está na regra nova, e a regra antiga
// daria outro mês (então foi a correção que a moveu). As de "confira à mão"
// continuam como estavam: o próprio planoDeCorrecao as acha de novo.
// Devolve { corrigir: [{ idCompra, descricao, cartao, de, para }], conferir }.
export function reconstruirCorrecao(parcelas, cadastrados = [], ateMs = INICIO_DA_CORRECAO_MS) {
  const corrigir = [];
  porCompra(parcelas).forEach((lista, idCompra) => {
    const primeira = lista.find((p) => Number(p.parcelaAtual) === 1);
    if (!primeira?.dataCompra || !primeira.dataVencimento) return;
    if (!(typeof primeira.criadoEm === 'number' && primeira.criadoEm < ateMs)) return;
    if (lista.some((p) => p.adiantada)) return;
    const dataBase = new Date(`${primeira.dataCompra}T00:00:00`);
    if (isNaN(dataBase.getTime())) return;
    const { diaVencimento, diaFechamento } = diasDoCartao(primeira, cadastrados);
    const ano = dataBase.getFullYear();
    const mes = dataBase.getMonth() + 1;
    const antigos = mesesPelaRegraAntiga(dataBase, diaFechamento);
    const novos = mesesAteOPrimeiroVencimento(dataBase, diaFechamento, diaVencimento);
    if (novos <= antigos) return;
    const nova = dataNoMes(ano, mes + novos, diaVencimento);
    if (normalizarParaISO(nova) !== primeira.dataVencimento) return;
    const antiga = dataNoMes(ano, mes + antigos, diaVencimento);
    corrigir.push({
      idCompra,
      descricao: primeira.descricao || 'Compra',
      cartao: primeira.cartao || '',
      de: { mes: antiga.getMonth() + 1, ano: antiga.getFullYear() },
      para: { mes: nova.getMonth() + 1, ano: nova.getFullYear() },
    });
  });
  return { corrigir, conferir: planoDeCorrecao(parcelas, cadastrados).conferir };
}

// Evento da Linha do Tempo de uma compra corrigida (texto em linhaDoTempoRender.js).
export const eventoDaCorrecao = (c) => ({
  acao: 'datas_corrigidas',
  entidade: 'cartao',
  entidadeId: c.idCompra,
  idCompra: c.idCompra,
  alteracoes: { primeiraParcela: { antes: nomeDoMes(c.de, true), depois: nomeDoMes(c.para, true) } },
  origem: { agente: 'sistema', canal: 'correcao' },
});

// Avisos da Central de Avisos (users/{uid}/avisos): um por compra, com id
// fixo (tipo + compra) — gravar de novo não duplica. `/` não pode em id.
export const avisosDaCorrecao = ({ corrigir, conferir }) => [
  ...corrigir.map((c) => ({
    id: `cartaoCorrigido-${c.idCompra}`.replace(/\//g, '_'),
    dados: { tipo: 'cartaoCorrigido', idCompra: c.idCompra, descricao: c.descricao, cartao: c.cartao, de: c.de, para: c.para },
  })),
  ...conferir.map((c) => ({
    id: `cartaoConferir-${c.idCompra}`.replace(/\//g, '_'),
    dados: { tipo: 'cartaoConferir', idCompra: c.idCompra, descricao: c.descricao, cartao: c.cartao, motivo: c.motivo },
  })),
];

// Texto de um aviso na Central de Avisos.
export function textoDoAvisoSalvo(aviso) {
  if (aviso.tipo === 'cartaoCorrigido') {
    const comAno = aviso.de?.ano !== aviso.para?.ano;
    return `Datas corrigidas: as parcelas estavam um mês adiantadas. 1ª parcela: ${nomeDoMes(aviso.de, comAno)} → ${nomeDoMes(aviso.para, comAno)}.`;
  }
  return aviso.motivo === 'adiantada'
    ? 'Tem parcela adiantada: não mexemos. Confira se as datas batem com a fatura.'
    : 'Tem pagamento num mês que sairia da compra: não mexemos. Confira se as datas batem com a fatura.';
}
