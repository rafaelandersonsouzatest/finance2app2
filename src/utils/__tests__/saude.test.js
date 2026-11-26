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
  atendimentoInicial,
  membrosSemFicha,
  planoPendente,
  fichaPendente,
  idade,
  textoIdade,
  planoParaSalvar,
  consentiuSaude,
  assinaturaPendenciasSaude,
  avisoSaudeNovo,
  agendaSaudeDoMes,
  podeTerGestacao,
  preNatalDaGestacao,
  fichaCompletaParaSalvar,
  telefoneParaDiscar,
  textoMes,
  proximosMeses,
  comoFoiParaSalvar,
  itensACriar,
  comIdsCriados,
  remediosParaFicha,
  ultimaVez,
  medidasDoMembro,
  textoMedidas,
  tarefasPendentes,
  podeRegistrarComoFoi,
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
      aAgendar: false,
      hora: null,
      profissional: null,
      local: null,
      observacoes: null,
      atendimento: 'particular',
      preNatal: false,
      gestacaoId: null,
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

describe('atendimento, ficha e primeiro acesso', () => {
  it('plano e SUS não guardam valor; particular guarda', () => {
    const base = { titulo: 'X', data: '2026-12-03', valor: 300 };
    expect(dadosParaSalvar({ ...base, atendimento: 'plano' }, 'm1').valor).toBeNull();
    expect(dadosParaSalvar({ ...base, atendimento: 'sus' }, 'm1').valor).toBeNull();
    expect(dadosParaSalvar({ ...base, atendimento: 'particular' }, 'm1').valor).toBe(300);
  });

  it('atendimento já marcado: o salvo; antiga com valor = particular; nova = plano se tem, senão SUS', () => {
    expect(atendimentoInicial({ atendimento: 'sus', valor: 100 }, { temPlano: true })).toBe('sus');
    expect(atendimentoInicial({ valor: 100 }, { temPlano: true })).toBe('particular');
    expect(atendimentoInicial(null, { temPlano: true })).toBe('plano');
    expect(atendimentoInicial(null, { temPlano: false })).toBe('sus');
    expect(atendimentoInicial(null, undefined)).toBe('sus');
  });

  it('primeiro acesso: só membros ativos ainda sem ficha', () => {
    const membros = [{ id: 'a' }, { id: 'b', ativo: false }, { id: 'c' }];
    expect(membrosSemFicha(membros, [{ id: 'a', respondidoEm: '2026-11-25' }, { id: 'c', gestacao: {} }]).map((m) => m.id)).toEqual(['c']); // só a gestação não conta
  });

  it('plano pendente: tem plano e falta a operadora', () => {
    expect(planoPendente({ temPlano: true, plano: null })).toBe(true);
    expect(planoPendente({ temPlano: true, plano: { operadora: 'Unimed' } })).toBe(false);
    expect(planoPendente({ temPlano: false })).toBe(false);
  });

  it('ficha pendente: sem ficha (não respondeu) ou plano sem dados', () => {
    expect(fichaPendente(null)).toBe(true);
    expect(fichaPendente({ temPlano: false, respondidoEm: 'x' })).toBe(false);
    expect(fichaPendente({ gestacao: { ativa: true } })).toBe(true); // registrou gestação, não respondeu o plano
    expect(fichaPendente({ temPlano: true, plano: null, respondidoEm: 'x' })).toBe(true);
    expect(fichaPendente({ temPlano: true, plano: { operadora: 'Unimed' }, respondidoEm: 'x' })).toBe(false);
  });

  it('idade em anos completos', () => {
    expect(idade('2000-11-26', HOJE)).toBe(25);
    expect(idade('2000-11-25', HOJE)).toBe(26);
    expect(idade(null, HOJE)).toBeNull();
    expect(textoIdade('2026-05-01', HOJE)).toBe('Menos de 1 ano');
    expect(textoIdade('2025-11-25', HOJE)).toBe('1 ano');
  });

  it('plano para salvar: vazios viram null; tudo vazio = sem plano preenchido', () => {
    expect(planoParaSalvar({ operadora: ' Unimed ', nome: '', carteirinha: '123' })).toEqual({
      operadora: 'Unimed',
      nome: null,
      carteirinha: '123',
    });
    expect(planoParaSalvar({ operadora: ' ' })).toBeNull();
  });

  it('consentimento: só vale a versão atual', () => {
    expect(consentiuSaude(null)).toBe(false);
    expect(consentiuSaude({ consentimentoSaude: { versao: 1 } })).toBe(true);
  });
});

describe('bolinha da tela inicial', () => {
  const membros = [{ id: 'b' }, { id: 'a' }, { id: 'x', ativo: false }];
  it('assinatura: sem consentimento; senão, quem falta (sem ficha ou plano sem dados)', () => {
    expect(assinaturaPendenciasSaude(membros, [], false)).toBe('consentimento');
    expect(assinaturaPendenciasSaude(membros, [{ id: 'a', temPlano: true, respondidoEm: 'x' }], true)).toBe('a:plano,b:ficha');
    expect(assinaturaPendenciasSaude(membros, [{ id: 'a', respondidoEm: 'x' }, { id: 'b', respondidoEm: 'x' }], true)).toBe('');
  });

  it('some depois de visto; volta só com pendência nova', () => {
    expect(avisoSaudeNovo('b:ficha', {})).toBe(true);
    expect(avisoSaudeNovo('b:ficha', { saudeAvisoVisto: 'b:ficha' })).toBe(false);
    expect(avisoSaudeNovo('b:ficha,c:ficha', { saudeAvisoVisto: 'b:ficha' })).toBe(true);
    expect(avisoSaudeNovo('', { saudeAvisoVisto: 'b:ficha' })).toBe(false);
  });
});

describe('calendário da saúde', () => {
  const membros = [{ id: 'm1' }, { id: 'm2' }, { id: 'arq', ativo: false }];
  const itens = [
    { id: 'a', membroId: 'm1', titulo: 'Pediatra', data: '2026-11-30', hora: '14:00' },
    { id: 'b', membroId: 'm2', titulo: 'Dentista', data: '2026-11-30', hora: '09:00' },
    { id: 'c', membroId: 'm1', titulo: 'Hemograma', data: '2026-11-10', hora: null },
    { id: 'd', membroId: 'arq', titulo: 'Arquivado', data: '2026-11-12', hora: null },
    { id: 'e', membroId: 'sumiu', titulo: 'Excluído', data: '2026-11-13', hora: null },
    { id: 'f', membroId: 'm1', titulo: 'Outro mês', data: '2026-12-01', hora: null },
  ];

  it('agrupa por dia, só do mês e de membros ativos; ordena pela hora', () => {
    const dias = agendaSaudeDoMes(itens, membros, 2026, 11, HOJE);
    expect(Object.keys(dias).sort()).toEqual(['2026-11-10', '2026-11-30']);
    expect(dias['2026-11-30'].itens.map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('agendado = hoje em diante; antes de hoje = já passou', () => {
    const dias = agendaSaudeDoMes([...itens, { id: 'h', membroId: 'm2', titulo: 'Hoje', data: HOJE }], membros, 2026, 11, HOJE);
    expect(dias['2026-11-30'].agendado).toBe(true);
    expect(dias[HOJE].agendado).toBe(true);
    expect(dias['2026-11-10'].agendado).toBe(false);
  });

  it('filtro por pessoa', () => {
    const dias = agendaSaudeDoMes(itens, membros, 2026, 11, HOJE, 'm2');
    expect(Object.keys(dias)).toEqual(['2026-11-30']);
    expect(dias['2026-11-30'].itens.map((i) => i.id)).toEqual(['b']);
  });
});

describe('gestação e pré-natal', () => {
  it('pré-natal guarda a gestação; sem marcar, não guarda', () => {
    const base = { titulo: 'Obstetra', data: '2026-12-03', atendimento: 'plano', gestacaoId: 'g1' };
    expect(dadosParaSalvar({ ...base, preNatal: true }, 'm1')).toMatchObject({ preNatal: true, gestacaoId: 'g1' });
    expect(dadosParaSalvar(base, 'm1')).toMatchObject({ preNatal: false, gestacaoId: null });
  });

  it('seção de gestação: 10 anos ou mais, ou sem data', () => {
    expect(podeTerGestacao('2020-01-01', HOJE)).toBe(false);
    expect(podeTerGestacao('1995-01-01', HOJE)).toBe(true);
    expect(podeTerGestacao(null, HOJE)).toBe(true);
  });

  it('consultas e exames do pré-natal de uma gestação', () => {
    const itens = [
      { id: 'a', preNatal: true, gestacaoId: 'g1' },
      { id: 'b', preNatal: false },
      { id: 'c', preNatal: true, gestacaoId: 'g0' },
    ];
    expect(preNatalDaGestacao(itens, 'g1').map((i) => i.id)).toEqual(['a']);
  });
});

describe('ficha completa', () => {
  it('limpa listas (sem vazios, com id), tipo sanguíneo válido e objetos vazios viram null', () => {
    const r = fichaCompletaParaSalvar({
      tipoSanguineo: 'O+',
      alergias: [{ nome: ' Dipirona ', tipo: 'remedio', reacao: '' }, { nome: '  ' }],
      semAlergias: true,
      condicoes: [{ nome: 'Asma' }],
      remedios: [{ id: 'r1', nome: 'Vitamina D', uso: '2 gotas por dia' }],
      contato: { nome: ' Ana ', telefone: '', parentesco: '' },
      medico: { nome: '', especialidade: '', telefone: '' },
      outrasInfos: '  ',
    });
    expect(r.tipoSanguineo).toBe('O+');
    expect(r.alergias).toEqual([{ id: expect.any(String), nome: 'Dipirona', tipo: 'remedio', reacao: null }]);
    expect(r.semAlergias).toBe(false); // tem alergia na lista
    expect(r.condicoes).toEqual([{ id: expect.any(String), nome: 'Asma' }]);
    expect(r.remedios).toEqual([{ id: 'r1', nome: 'Vitamina D', uso: '2 gotas por dia', consultaId: null }]);
    expect(r.contato).toEqual({ nome: 'Ana', telefone: null, parentesco: null });
    expect(r.medico).toBeNull();
    expect(r.outrasInfos).toBeNull();
    expect(JSON.stringify(r)).not.toContain('undefined');
  });

  it('tipo sanguíneo inválido vira null; "não sei" vale; sem alergias sem lista vale', () => {
    expect(fichaCompletaParaSalvar({ tipoSanguineo: 'X' }).tipoSanguineo).toBeNull();
    expect(fichaCompletaParaSalvar({ tipoSanguineo: 'naoSei' }).tipoSanguineo).toBe('naoSei');
    expect(fichaCompletaParaSalvar({ semAlergias: true }).semAlergias).toBe(true);
  });

  it('telefone para discar', () => {
    expect(telefoneParaDiscar('(31) 99999-1234')).toBe('31999991234');
    expect(telefoneParaDiscar('+55 31 9999')).toBe('+55319999');
  });
});

describe('a agendar (retorno sem dia, exame pedido)', () => {
  it('fica nos próximos mesmo com o mês passado; sem mês, no fim; não vai para o calendário', () => {
    const itens = [
      item('consulta', '2026-12-01'),
      item('retorno', '2026-04-01', { aAgendar: true }),
      item('exame', null, { aAgendar: true }),
      item('passada', '2026-11-01'),
    ];
    const { proximos, historico } = separarProximosEHistorico(itens, HOJE);
    expect(proximos.map((i) => i.id)).toEqual(['consulta', 'retorno', 'exame']);
    expect(historico.map((i) => i.id)).toEqual(['passada']);
    const dias = agendaSaudeDoMes(itens, [{ id: 'm1' }], 2026, 4, HOJE);
    expect(dias).toEqual({});
  });

  it('texto: mês + a agendar; sem mês, só "A agendar"', () => {
    expect(textoQuando({ aAgendar: true, data: '2027-04-01' }, HOJE)).toBe('Abril de 2027 · a agendar');
    expect(textoQuando({ aAgendar: true, data: '2026-12-01' }, HOJE)).toBe('Dezembro · a agendar');
    expect(textoQuando({ aAgendar: true, data: null }, HOJE)).toBe('A agendar');
  });

  it('salvar a agendar guarda o mês; com dia, volta ao normal', () => {
    const base = { titulo: 'Otorrino', data: '10-04-2027', atendimento: 'plano' };
    expect(dadosParaSalvar({ ...base, aAgendar: true, dataAgendar: '2027-04-01' }, 'm1')).toMatchObject({
      aAgendar: true,
      data: '2027-04-01',
    });
    expect(dadosParaSalvar(base, 'm1')).toMatchObject({ aAgendar: false, data: '2027-04-10' });
  });

  it('próximos 12 meses a partir do seguinte, virando o ano', () => {
    const meses = proximosMeses(HOJE);
    expect(meses[0]).toBe('2026-12');
    expect(meses[1]).toBe('2027-01');
    expect(meses).toHaveLength(12);
  });
});

describe('como foi a consulta', () => {
  it('limpa o formulário: números com vírgula, listas sem vazios', () => {
    const r = comoFoiParaSalvar({
      comparecimento: 'foi',
      anotacoes: ' Otite leve ',
      tarefas: [{ texto: 'Lavar o nariz' }, { texto: ' ' }],
      medidas: { peso: '12,4', altura: '85', perimetroCefalico: '' },
      remediosReceitados: [{ nome: 'Vitamina D', uso: '2 gotas', continuo: true }, { nome: '' }],
      examesPedidos: [{ nome: 'Audiometria' }],
      retorno: { mes: '2027-04' },
    });
    expect(r.comparecimento).toBe('foi');
    expect(r.anotacoes).toBe('Otite leve');
    expect(r.tarefas).toEqual([{ id: expect.any(String), texto: 'Lavar o nariz', feita: false }]);
    expect(r.medidas).toEqual({ peso: 12.4, altura: 85, perimetroCefalico: null });
    expect(r.remediosReceitados).toHaveLength(1);
    expect(r.examesPedidos).toEqual([{ id: expect.any(String), nome: 'Audiometria', itemId: null }]);
    expect(r.retorno).toEqual({ mes: '2027-04', itemId: null });
    expect(JSON.stringify(r)).not.toContain('undefined');
    expect(comoFoiParaSalvar({ medidas: { peso: 'abc' } }).medidas).toBeNull();
  });

  it('cria retorno e exames a agendar só uma vez (ids guardados)', () => {
    const consulta = { id: 'c1', membroId: 'm1', tipo: 'consulta', titulo: 'Otorrino', atendimento: 'plano', profissional: 'Dr. X' };
    const comoFoi = comoFoiParaSalvar({ examesPedidos: [{ id: 'e1', nome: 'Audiometria' }], retorno: { mes: '2027-04' } });
    const criar = itensACriar(consulta, comoFoi);
    expect(criar.map((c) => c.chave)).toEqual(['retorno', 'e1']);
    expect(criar[0].dados).toMatchObject({ titulo: 'Otorrino', data: '2027-04-01', aAgendar: true, origemId: 'c1', profissional: 'Dr. X' });
    expect(criar[1].dados).toMatchObject({ tipo: 'exame', titulo: 'Audiometria', data: null, aAgendar: true });
    expect(JSON.stringify(criar)).not.toContain('undefined');
    const salvo = comIdsCriados(comoFoi, { retorno: 'r9', e1: 'x9' });
    expect(itensACriar(consulta, salvo)).toEqual([]);
  });

  it('remédio de uso contínuo vai para a Ficha uma vez (nome sem acento/maiúscula)', () => {
    const receitados = [
      { nome: 'Vitamina D', uso: '2 gotas', continuo: true },
      { nome: 'Amoxicilina', continuo: false },
    ];
    const { lista, adicionados } = remediosParaFicha([{ id: 'a', nome: 'vitamina d' }], receitados, 'c1');
    expect(adicionados).toEqual([]);
    expect(lista).toHaveLength(1);
    const novo = remediosParaFicha([], receitados, 'c1');
    expect(novo.adicionados).toEqual([{ id: expect.any(String), nome: 'Vitamina D', uso: '2 gotas', consultaId: 'c1' }]);
  });

  it('última vez: mesma pessoa, mesmo nome, antes desta', () => {
    const itens = [
      item('velha', '2026-04-01', { tipo: 'consulta', titulo: 'Otorrino' }),
      item('mais-recente', '2026-08-01', { tipo: 'consulta', titulo: 'otorrino ' }),
      item('outra', '2026-09-01', { tipo: 'consulta', titulo: 'Pediatra' }),
      item('atual', '2026-11-25', { tipo: 'consulta', titulo: 'Otorrino' }),
    ];
    expect(ultimaVez(itens, itens[3]).id).toBe('mais-recente');
    expect(ultimaVez(itens, itens[0])).toBeNull();
  });

  it('medidas: histórico das consultas e texto', () => {
    const itens = [
      item('a', '2026-05-01', { medidas: { peso: 10, altura: 80 } }),
      item('b', '2026-11-01', { medidas: { peso: 12.4, altura: 85, perimetroCefalico: 46 } }),
      item('c', '2026-11-10'),
    ];
    const hist = medidasDoMembro(itens, 'm1');
    expect(hist.map((m) => m.consultaId)).toEqual(['b', 'a']);
    expect(textoMedidas(hist[0])).toBe('12,4 kg · 85 cm · PC 46 cm');
  });

  it('tarefas pendentes e quando dá para registrar', () => {
    expect(tarefasPendentes({ tarefas: [{ feita: true }, { feita: false }] })).toBe(1);
    expect(podeRegistrarComoFoi({ data: HOJE }, HOJE)).toBe(true);
    expect(podeRegistrarComoFoi({ data: '2026-12-01' }, HOJE)).toBe(false);
    expect(podeRegistrarComoFoi({ data: '2026-04-01', aAgendar: true }, HOJE)).toBe(false);
  });
});
