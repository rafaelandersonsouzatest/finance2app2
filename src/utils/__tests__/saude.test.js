import {
  diasAte,
  separarProximosEHistorico,
  deMembrosExistentes,
  textoQuando,
  resumoDoMembro,
  horaValida,
  dadosParaSalvar,
  devePerguntarGasto,
  descricaoDoGasto,
  mudancasParaFinancas,
} from '../saude';

const HOJE = '2026-11-25';
const item = (id, data, extra = {}) => ({ id, membroId: 'm1', titulo: id, data, hora: null, ...extra });

describe('saude', () => {
  it('conta os dias entre datas, inclusive virando mês e ano', () => {
    expect(diasAte('2026-11-25', HOJE)).toBe(0);
    expect(diasAte('2026-12-01', HOJE)).toBe(6);
    expect(diasAte('2027-01-01', '2026-12-31')).toBe(1);
    expect(diasAte('2026-11-24', HOJE)).toBe(-1);
  });

  it('hoje (o dia inteiro) é próximo; ontem vai sozinho para o histórico', () => {
    const { proximos, historico } = separarProximosEHistorico(
      [item('ontem', '2026-11-24'), item('hoje', HOJE), item('antiga', '2025-03-10'), item('futura', '2026-12-03')],
      HOJE
    );
    expect(proximos.map((i) => i.id)).toEqual(['hoje', 'futura']);
    // Histórico: o mais recente em cima.
    expect(historico.map((i) => i.id)).toEqual(['ontem', 'antiga']);
  });

  it('ordena por data, depois hora (sem hora por último no dia), depois nome', () => {
    const { proximos } = separarProximosEHistorico(
      [
        item('Sem hora', '2026-12-01'),
        item('Tarde', '2026-12-01', { hora: '15:00' }),
        item('Manhã', '2026-12-01', { hora: '08:30' }),
        item('B', '2026-12-02'),
        item('A', '2026-12-02'),
      ],
      HOJE
    );
    expect(proximos.map((i) => i.id)).toEqual(['Manhã', 'Tarde', 'Sem hora', 'A', 'B']);
  });

  it('item de um membro que não existe mais não aparece', () => {
    const itens = [item('a', HOJE), item('b', HOJE, { membroId: 'excluido' })];
    expect(deMembrosExistentes(itens, [{ id: 'm1' }]).map((i) => i.id)).toEqual(['a']);
  });

  it('texto de quando: hoje, amanhã, ontem, data e data de outro ano', () => {
    expect(textoQuando(item('x', HOJE, { hora: '14:30' }), HOJE)).toBe('Hoje às 14:30');
    expect(textoQuando(item('x', '2026-11-26'), HOJE)).toBe('Amanhã');
    expect(textoQuando(item('x', '2026-11-24'), HOJE)).toBe('Ontem');
    expect(textoQuando(item('x', '2026-12-03'), HOJE)).toBe('03/12');
    expect(textoQuando(item('x', '2027-01-15', { hora: '09:00' }), HOJE)).toBe('15/01/2027 às 09:00');
  });

  it('resumo do card do membro: o próximo, ou "Nada agendado"', () => {
    const itens = [item('Dentista', '2026-12-03'), item('Pediatra', '2026-11-26'), item('Velha', '2026-01-01')];
    expect(resumoDoMembro(itens, 'm1', HOJE)).toBe('Próximo: Pediatra · amanhã');
    expect(resumoDoMembro([item('Dentista', '2026-12-03')], 'm1', HOJE)).toBe('Próximo: Dentista · 03/12');
    expect(resumoDoMembro([item('Velha', '2026-01-01')], 'm1', HOJE)).toBe('Nada agendado');
    expect(resumoDoMembro(itens, 'outro', HOJE)).toBe('Nada agendado');
  });

  it('hora: só aceita hora possível', () => {
    expect(horaValida('14:30')).toBe(true);
    expect(horaValida('00:00')).toBe(true);
    expect(horaValida('24:00')).toBe(false);
    expect(horaValida('12:60')).toBe(false);
    expect(horaValida('14:3')).toBe(false);
  });

  it('dados para salvar: data da roleta em ISO, vazios viram null (nunca undefined)', () => {
    const dados = dadosParaSalvar(
      { tipo: 'exame', titulo: ' Hemograma ', data: '03-12-2026', hora: '7:3', profissional: '  ', valor: 0 },
      'm1'
    );
    expect(dados).toEqual({
      membroId: 'm1',
      tipo: 'exame',
      titulo: 'Hemograma',
      data: '2026-12-03',
      hora: null,
      profissional: null,
      local: null,
      observacoes: null,
      valor: null,
    });
    expect(Object.values(dados)).not.toContain(undefined);
    expect(dadosParaSalvar({ titulo: 'X', data: '2026-12-03', hora: '09:15', valor: 250.5 }, 'm1')).toMatchObject({
      tipo: 'consulta',
      hora: '09:15',
      valor: 250.5,
    });
  });

  it('pergunta se vira gasto só com valor e enquanto não respondeu', () => {
    expect(devePerguntarGasto({ valor: 150 })).toBe(true);
    expect(devePerguntarGasto({ valor: null })).toBe(false);
    expect(devePerguntarGasto({ valor: 150, financas: 'nao' })).toBe(false);
    expect(devePerguntarGasto({ valor: 150, financas: 'gasto' })).toBe(false);
    expect(descricaoDoGasto({ tipo: 'consulta', titulo: 'Pediatra' }, 'Léo')).toBe('Consulta Pediatra - Léo');
    expect(descricaoDoGasto({ tipo: 'exame', titulo: 'Hemograma' }, '')).toBe('Exame Hemograma');
  });
});

describe('mudancasParaFinancas', () => {
  const base = { tipo: 'consulta', titulo: 'Pediatra', data: '2026-12-03', valor: 300 };
  const gasto = { ...base, financasRef: { tipo: 'gasto', id: 'g1' } };
  const cartao1x = { ...base, financasRef: { tipo: 'cartao', idCompra: 'c', parcelaId: 'p1', parcelas: 1 } };
  const cartao3x = { ...base, financasRef: { tipo: 'cartao', idCompra: 'c', parcelaId: 'p1', parcelas: 3 } };

  it('sem vínculo ou sem mudança: nada a fazer', () => {
    expect(mudancasParaFinancas(base, { ...base, valor: 400 }, 'Léo')).toBeNull();
    expect(mudancasParaFinancas(gasto, { ...base, observacoes: 'jejum' }, 'Léo')).toBeNull();
  });

  it('gasto: leva nome, valor e data (com o mês)', () => {
    const r = mudancasParaFinancas(gasto, { ...base, titulo: 'Dentista', valor: 350, data: '2027-01-10' }, 'Léo');
    expect(r.campos).toEqual({ descricao: 'Consulta Dentista - Léo', valor: 350, dataVencimento: '2027-01-10', mes: 1, ano: 2027 });
    expect(r.pendente).toEqual([]);
  });

  it('valor apagado não zera o lançamento', () => {
    expect(mudancasParaFinancas(gasto, { ...base, valor: null }, 'Léo')).toBeNull();
  });

  it('cartão: 1x leva o valor; parcelado e data ficam para ajustar em Finanças', () => {
    expect(mudancasParaFinancas(cartao1x, { ...base, valor: 320 }, 'Léo').campos).toEqual({ valor: 320 });
    const r = mudancasParaFinancas(cartao3x, { ...base, titulo: 'Dentista', valor: 320, data: '2026-12-05' }, 'Léo');
    expect(r.campos).toEqual({ descricao: 'Consulta Dentista - Léo' });
    expect(r.pendente).toEqual(['valor', 'data']);
  });
});
