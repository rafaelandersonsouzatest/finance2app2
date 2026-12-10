import { planoDeCorrecao, textoDoAviso, tituloDoAviso } from '../corrigirVencimentosCartao';
import { vencimentosDasParcelas, mesesAteOPrimeiroVencimento } from '../datasMensais';
import { normalizarParaISO } from '../formatarData';

// Monta uma compra como o app gravava ANTES do conserto (regra antiga).
function compraAntiga({ id = 'c1', dataCompra, parcelas, cartao = 'Nubank', cartaoId = 'k1', diaFechamento, diaVencimento, pagos = [], adiantadas = [] }) {
  const dataBase = new Date(`${dataCompra}T00:00:00`);
  const fech = diaFechamento || diaVencimento - 7;
  const offset = dataBase > new Date(dataBase.getFullYear(), dataBase.getMonth(), fech) ? 1 : 0;
  return vencimentosDasParcelas(dataBase, parcelas, { dia: diaVencimento, mesesDepois: offset }).map((d, i) => ({
    id: `${id}-p${i + 1}`,
    idCompra: id,
    descricao: 'Celular',
    cartao,
    cartaoId,
    dataCompra,
    parcelaAtual: i + 1,
    totalParcelas: parcelas,
    dataVencimento: normalizarParaISO(d),
    mes: d.getMonth() + 1,
    ano: d.getFullYear(),
    pago: pagos.includes(i + 1),
    dataPagamento: pagos.includes(i + 1) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-03` : null,
    adiantada: adiantadas.includes(i + 1),
  }));
}

// Aplica o plano e devolve as parcelas como ficariam.
function aplicar(parcelas, plano) {
  const porId = new Map(plano.corrigir.flatMap((c) => c.atualizacoes).map((a) => [a.id, a.dados]));
  return parcelas.map((p) => ({ ...p, ...(porId.get(p.id) || {}) }));
}
const resumo = (parcelas) => parcelas.map((p) => `${p.parcelaAtual}:${p.dataVencimento}:${p.pago ? 'pago' : 'aberto'}`);

const NUBANK = [{ id: 'k1', diaFechamento: 26, diaVencimento: 3 }];

describe('correção única das parcelas de cartão (1.21.4)', () => {
  it('caso do usuário: fecha 26, vence 3, compra 20/10 em 3x; out aberto, nov e dez pagos', () => {
    const parcelas = compraAntiga({ dataCompra: '2026-10-20', parcelas: 3, diaFechamento: 26, diaVencimento: 3, pagos: [2, 3] });
    expect(resumo(parcelas)).toEqual(['1:2026-10-03:aberto', '2:2026-11-03:pago', '3:2026-12-03:pago']);
    const plano = planoDeCorrecao(parcelas, NUBANK);
    expect(plano.conferir).toEqual([]);
    expect(plano.corrigir).toHaveLength(1);
    expect(plano.corrigir[0]).toMatchObject({ de: { mes: 10, ano: 2026 }, para: { mes: 11, ano: 2026 } });
    const depois = aplicar(parcelas, plano);
    expect(resumo(depois)).toEqual(['1:2026-11-03:pago', '2:2026-12-03:pago', '3:2027-01-03:aberto']);
    expect(depois.map((p) => [p.mes, p.ano])).toEqual([[11, 2026], [12, 2026], [1, 2027]]);
    // a data de pagamento fica com o mês
    expect(depois[0].dataPagamento).toBe('2026-11-03');
    expect(depois[2].dataPagamento).toBeNull();
  });

  it('compra já certa (gravada pela regra nova) não entra', () => {
    const dataBase = new Date('2026-10-20T00:00:00');
    const certas = vencimentosDasParcelas(dataBase, 3, { dia: 3, mesesDepois: mesesAteOPrimeiroVencimento(dataBase, 26, 3) }).map((d, i) => ({
      id: `p${i + 1}`, idCompra: 'c1', cartaoId: 'k1', dataCompra: '2026-10-20', parcelaAtual: i + 1,
      dataVencimento: normalizarParaISO(d), mes: d.getMonth() + 1, ano: d.getFullYear(), pago: false,
    }));
    expect(planoDeCorrecao(certas, NUBANK)).toEqual({ corrigir: [], conferir: [] });
  });

  it('compra ajustada à mão (1ª parcela fora da regra antiga) não entra', () => {
    const parcelas = compraAntiga({ dataCompra: '2026-10-20', parcelas: 2, diaFechamento: 26, diaVencimento: 3 });
    parcelas[0] = { ...parcelas[0], dataVencimento: '2026-10-05' };
    expect(planoDeCorrecao(parcelas, NUBANK).corrigir).toEqual([]);
  });

  it('cartão que vence depois do fechamento no mesmo mês (fecha 8, vence 15), compra antes do fechamento: não entra', () => {
    const parcelas = compraAntiga({ dataCompra: '2026-10-05', parcelas: 2, diaFechamento: 8, diaVencimento: 15 });
    expect(planoDeCorrecao(parcelas, [{ id: 'k1', diaFechamento: 8, diaVencimento: 15 }]).corrigir).toEqual([]);
  });

  it('compra no dia do fechamento é corrigida (vai para a fatura seguinte)', () => {
    const cartao = [{ id: 'k1', diaFechamento: 8, diaVencimento: 15 }];
    const parcelas = compraAntiga({ dataCompra: '2026-10-08', parcelas: 1, diaFechamento: 8, diaVencimento: 15 });
    expect(parcelas[0].dataVencimento).toBe('2026-10-15');
    const depois = aplicar(parcelas, planoDeCorrecao(parcelas, cartao));
    expect(depois[0].dataVencimento).toBe('2026-11-15');
  });

  it('com parcela adiantada: não corrige e pede para conferir', () => {
    const parcelas = compraAntiga({ dataCompra: '2026-10-20', parcelas: 3, diaFechamento: 26, diaVencimento: 3, pagos: [3], adiantadas: [3] });
    const plano = planoDeCorrecao(parcelas, NUBANK);
    expect(plano.corrigir).toEqual([]);
    expect(plano.conferir).toEqual([expect.objectContaining({ idCompra: 'c1', motivo: 'adiantada' })]);
  });

  it('com pagamento num mês que sai da compra: não corrige e pede para conferir', () => {
    const parcelas = compraAntiga({ dataCompra: '2026-10-20', parcelas: 3, diaFechamento: 26, diaVencimento: 3, pagos: [1] });
    const plano = planoDeCorrecao(parcelas, NUBANK);
    expect(plano.corrigir).toEqual([]);
    expect(plano.conferir).toEqual([expect.objectContaining({ motivo: 'pagamento' })]);
  });

  it('cartão sem cadastro (Nubank vence 3, fechamento estimado): só a compra do fim do mês', () => {
    const doFim = compraAntiga({ id: 'fim', dataCompra: '2026-10-28', parcelas: 1, cartaoId: null, diaVencimento: 3 });
    const doMeio = compraAntiga({ id: 'meio', dataCompra: '2026-10-20', parcelas: 1, cartaoId: null, diaVencimento: 3 });
    expect(doFim[0].dataVencimento).toBe('2026-11-03');
    expect(doMeio[0].dataVencimento).toBe('2026-11-03');
    const plano = planoDeCorrecao([...doFim, ...doMeio], []);
    expect(plano.corrigir.map((c) => c.idCompra)).toEqual(['fim']);
    expect(aplicar(doFim, plano)[0].dataVencimento).toBe('2026-12-03');
  });

  it('virada de ano e vencimento no dia 31', () => {
    const dez = compraAntiga({ dataCompra: '2026-12-27', parcelas: 2, diaFechamento: 26, diaVencimento: 3 });
    expect(resumo(aplicar(dez, planoDeCorrecao(dez, NUBANK)))).toEqual(['1:2027-02-03:aberto', '2:2027-03-03:aberto']);
    const cartao31 = [{ id: 'k1', diaFechamento: 31, diaVencimento: 31 }];
    const parcelas = compraAntiga({ dataCompra: '2027-01-10', parcelas: 2, diaFechamento: 31, diaVencimento: 31 });
    expect(resumo(aplicar(parcelas, planoDeCorrecao(parcelas, cartao31)))).toEqual(['1:2027-02-28:aberto', '2:2027-03-31:aberto']);
  });

  it('rodar de novo sobre o resultado: nada a corrigir', () => {
    const parcelas = compraAntiga({ dataCompra: '2026-10-20', parcelas: 3, diaFechamento: 26, diaVencimento: 3, pagos: [2, 3] });
    const depois = aplicar(parcelas, planoDeCorrecao(parcelas, NUBANK));
    expect(planoDeCorrecao(depois, NUBANK)).toEqual({ corrigir: [], conferir: [] });
  });

  it('aviso: lista o que mudou e o que conferir; nada → sem aviso', () => {
    expect(textoDoAviso({ corrigir: [], conferir: [] })).toBeNull();
    const plano = {
      corrigir: [{ descricao: 'Celular', cartao: 'Nubank', de: { mes: 10, ano: 2026 }, para: { mes: 11, ano: 2026 } }],
      conferir: [{ descricao: 'Notebook', cartao: 'Inter', motivo: 'adiantada' }],
    };
    expect(tituloDoAviso(plano)).toBe('Corrigimos as datas de 1 compra no cartão');
    const texto = textoDoAviso(plano);
    expect(texto).toContain('• Celular (Nubank): outubro → novembro');
    expect(texto).toContain('• Notebook (Inter): tem parcela adiantada');
  });
});
