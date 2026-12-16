import {
  diasAte,
  separarProximosEHistorico,
  jaPassou,
  proximosDaJanela,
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
  nascimentoNoFuturo,
  motivoForaDaGestacao,
  foraDaGestacao,
  preNatalDaGestacao,
  fichaCompletaParaSalvar,
  contatosDaFicha,
  telefoneParaDiscar,
  textoMes,
  mesesDepois,
  reconhecerEspecialidade,
  especialidadeDoItem,
  especialidadeParaFormulario,
  camposDaConsulta,
  buscarEspecialidades,
  nomeCompleto,
  textoSinais,
  textoGrau,
  comoFoiParaSalvar,
  itensACriar,
  comIdsCriados,
  reconhecerExame,
  ehLaboratorio,
  limparExames,
  tituloDosExames,
  examesDoItem,
  textoDosExames,
  buscarExames,
  remediosParaFicha,
  ultimaVez,
  medidasDoMembro,
  textoMedidas,
  tarefasPendentes,
  podeRegistrarComoFoi,
  buscaRapidaEspecialidades,
  buscaRapidaExames,
  ESPECIALIDADES_COMUNS,
  EXAMES_COMUNS,
  especialidadePorId,
  exameDoId,
  medicaoDoNascimento,
  nascimentoParaFormulario,
  nascimentoParaSalvar,
  textoNascimento,
  textoSemanas,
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
      exames: null,
      especialidade: null,
      motivo: null,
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
      lembretes: null,
    });
    expect(Object.values(dados)).not.toContain(undefined);
    expect(dadosParaSalvar({ titulo: 'X', data: '2026-12-03', hora: '09:15', valor: 250.5 }, 'm1')).toMatchObject({
      tipo: 'consulta',
      hora: '09:15',
      valor: 250.5,
    });
  });

  it('pergunta se vira gasto só com valor, enquanto não respondeu e quando a consulta aconteceu', () => {
    const hoje = '2026-11-27';
    expect(devePerguntarGasto({ valor: 150, data: '2026-11-27' }, hoje)).toBe(true);
    expect(devePerguntarGasto({ valor: 150, data: '2026-10-01' }, hoje)).toBe(true);
    expect(devePerguntarGasto({ valor: null, data: '2026-11-27' }, hoje)).toBe(false);
    expect(devePerguntarGasto({ valor: 150, data: '2026-11-27', financas: 'nao' }, hoje)).toBe(false);
    expect(devePerguntarGasto({ valor: 150, data: '2026-11-27', financas: 'gasto' }, hoje)).toBe(false);
    // agendada no futuro: só depois do "Fui"
    expect(devePerguntarGasto({ valor: 150, data: '2026-12-10' }, hoje)).toBe(false);
    expect(devePerguntarGasto({ valor: 150, data: '2026-12-10', comparecimento: 'foi' }, hoje)).toBe(true);
    expect(devePerguntarGasto({ valor: 150, data: '2026-11-01', comparecimento: 'cancelada' }, hoje)).toBe(false);
    expect(devePerguntarGasto({ valor: 150, data: '2026-11-01', comparecimento: 'naoFoi' }, hoje)).toBe(false);
    expect(devePerguntarGasto({ valor: 150, data: '2026-11-01', aAgendar: true }, hoje)).toBe(false);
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

  // 1.21.1: uma pessoa pôs a data prevista do parto como a de nascimento dela
  // e sumiu da lista "Quem está grávida?" sem saber por quê.
  it('data de nascimento depois de hoje', () => {
    expect(nascimentoNoFuturo('2027-01-23', '2026-12-08')).toBe(true);
    expect(nascimentoNoFuturo('2026-12-08', '2026-12-08')).toBe(false);
    expect(nascimentoNoFuturo('1995-05-10', '2026-12-08')).toBe(false);
    expect(nascimentoNoFuturo(null, '2026-12-08')).toBe(false);
  });

  it('motivo de não aparecer em "Quem está grávida?"', () => {
    const h = '2026-12-08';
    expect(motivoForaDaGestacao({ dataNascimento: '2027-01-23' }, h)).toBe('A data de nascimento (23/01/2027) é depois de hoje.');
    expect(motivoForaDaGestacao({ dataNascimento: '2023-03-01' }, h)).toBe('Pela data de nascimento (01/03/2023), tem 3 anos.');
    expect(motivoForaDaGestacao({ dataNascimento: '2026-12-01' }, h)).toBe('Pela data de nascimento (01/12/2026), tem menos de 1 ano.');
    expect(motivoForaDaGestacao({ dataNascimento: '1990-01-01', sexo: 'masculino' }, h)).toBe('Está com sexo masculino no cadastro.');
    expect(motivoForaDaGestacao({ dataNascimento: '1995-05-10', ativo: false }, h)).toBe('Está arquivado em Membros.');
    expect(motivoForaDaGestacao({ dataNascimento: '1995-05-10' }, h)).toBeNull();
    expect(motivoForaDaGestacao({ dataNascimento: null }, h)).toBeNull();
  });

  it('o motivo segue a mesma regra de podeTerGestacao (ativos)', () => {
    const h = '2026-12-08';
    const casos = [
      { dataNascimento: '2027-01-23' },
      { dataNascimento: '2016-12-08' },
      { dataNascimento: '2016-12-09' },
      { dataNascimento: '1990-01-01', sexo: 'masculino' },
      { dataNascimento: '1990-01-01', sexo: 'naoInformar' },
      { dataNascimento: null, sexo: 'feminino' },
    ];
    casos.forEach((m) => expect(motivoForaDaGestacao(m, h) === null).toBe(podeTerGestacao(m.dataNascimento, h, m.sexo)));
  });

  it('lista quem fica fora; arquivado só se, fora isso, apareceria', () => {
    const membros = [
      { id: 'mae', dataNascimento: '1995-05-10' },
      { id: 'prima', dataNascimento: '2027-01-23' },
      { id: 'pai', dataNascimento: '1990-01-01', sexo: 'masculino' },
      { id: 'tia', dataNascimento: '1980-01-01', ativo: false },
      { id: 'ex', dataNascimento: '1980-01-01', sexo: 'masculino', ativo: false },
    ];
    expect(foraDaGestacao(membros, '2026-12-08').map((x) => x.membro.id)).toEqual(['prima', 'pai', 'tia']);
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
      contatos: [{ id: 'c1', nome: ' Ana ', telefone: '', relacao: 'Mãe' }, { nome: '' }],
      medico: { nome: '', especialidade: '', telefone: '' },
      outrasInfos: '  ',
    });
    expect(r.tipoSanguineo).toBe('O+');
    expect(r.alergias).toEqual([{ id: expect.any(String), nome: 'Dipirona', tipo: 'remedio', reacao: null }]);
    expect(r.semAlergias).toBe(false); // tem alergia na lista
    expect(r.condicoes).toEqual([{ id: expect.any(String), nome: 'Asma' }]);
    expect(r.remedios).toEqual([{ id: 'r1', nome: 'Vitamina D', uso: '2 gotas por dia', consultaId: null }]);
    expect(r.contatos).toEqual([{ id: 'c1', nome: 'Ana', telefone: null, relacao: 'Mãe' }]);
    expect(r.contato).toBeNull(); // formato antigo apagado
    expect(r.medico).toBeNull();
    expect(r.outrasInfos).toBeNull();
    expect(JSON.stringify(r)).not.toContain('undefined');
  });

  it('tipo sanguíneo inválido vira null; "não sei" vale; sem alergias sem lista vale', () => {
    expect(fichaCompletaParaSalvar({ tipoSanguineo: 'X' }).tipoSanguineo).toBeNull();
    expect(fichaCompletaParaSalvar({ tipoSanguineo: 'naoSei' }).tipoSanguineo).toBe('naoSei');
    expect(fichaCompletaParaSalvar({ semAlergias: true }).semAlergias).toBe(true);
  });

  it('contatos da ficha: lista nova, ou o contato antigo vira o primeiro', () => {
    expect(contatosDaFicha({ contatos: [{ id: 'a', nome: 'Ana' }], contato: { nome: 'Velho' } })).toEqual([{ id: 'a', nome: 'Ana' }]);
    expect(contatosDaFicha({ contato: { nome: 'Maria', telefone: '31 99999-0000', parentesco: 'mãe' } })).toEqual([
      { id: 'contato', nome: 'Maria', telefone: '31 99999-0000', relacao: 'mãe' },
    ]);
    expect(contatosDaFicha({ contato: { nome: '', telefone: '' } })).toEqual([]);
    expect(contatosDaFicha(null)).toEqual([]);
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

  it('retorno: mês daqui a N meses, inclusive mais de 1 ano', () => {
    expect(mesesDepois(HOJE, 1)).toBe('2026-12');
    expect(mesesDepois(HOJE, 2)).toBe('2027-01');
    expect(mesesDepois(HOJE, 12)).toBe('2027-11');
    expect(mesesDepois(HOJE, 24)).toBe('2028-11');
    expect(mesesDepois('2026-01-31', 11)).toBe('2026-12');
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
    expect(r.medidas).toEqual({ peso: 12.4, altura: 85, perimetroCefalico: null, cintura: null, gordura: null });
    expect(r.remediosReceitados).toHaveLength(1);
    expect(r.examesPedidos).toEqual([{ id: expect.any(String), nome: 'Audiometria', exame: null, itemId: null }]);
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

  it('exames de laboratório pedidos juntos viram UM item a agendar; os outros, um cada', () => {
    const consulta = { id: 'c1', membroId: 'm1', tipo: 'consulta', titulo: 'Clínico geral', atendimento: 'plano' };
    const comoFoi = comoFoiParaSalvar({
      examesPedidos: [
        { id: 'a', exame: 'hemograma', nome: 'Hemograma' },
        { id: 'b', exame: 'tsh', nome: 'TSH' },
        { id: 'c', exame: 'raioX', nome: 'Raio-X' },
        { id: 'd', exame: null, nome: 'urina tipo 1' }, // digitado, mas é de laboratório
      ],
    });
    const criar = itensACriar(consulta, comoFoi);
    expect(criar.map((c) => c.chave)).toEqual(['laboratorio', 'c']);
    expect(criar[0].dados).toMatchObject({ tipo: 'exame', titulo: 'Exames de laboratório', aAgendar: true });
    expect(criar[0].dados.exames.map((e) => e.nome)).toEqual(['Hemograma', 'TSH', 'urina tipo 1']);
    expect(criar[1].dados).toMatchObject({ titulo: 'Raio-X', exames: [{ exame: 'raioX', nome: 'Raio-X' }] });
    const salvo = comIdsCriados(comoFoi, { laboratorio: 'L1', c: 'R1' });
    expect(salvo.examesPedidos.map((e) => e.itemId)).toEqual(['L1', 'L1', 'R1', 'L1']);
    expect(itensACriar(consulta, salvo)).toEqual([]);
    expect(JSON.stringify(criar)).not.toContain('undefined');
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

  it('última vez: pela especialidade (reconhece as antigas pelo nome)', () => {
    const itens = [
      item('antiga', '2026-03-01', { tipo: 'consulta', titulo: 'Otorrino dor de ouvido' }),
      item('nova', '2026-11-25', { tipo: 'consulta', titulo: 'Otorrinolaringologista', especialidade: 'otorrino' }),
      item('outra', '2026-06-01', { tipo: 'consulta', titulo: 'Pediatra', especialidade: 'pediatra' }),
    ];
    expect(ultimaVez(itens, itens[1]).id).toBe('antiga');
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

describe('especialidades (1.19.3)', () => {
  it('reconhece o texto antigo: sem acento, maiúscula, palavra inteira, sinônimo mais comprido', () => {
    expect(reconhecerEspecialidade('Pediatra')).toBe('pediatra');
    expect(reconhecerEspecialidade('pediatria - rotina')).toBe('pediatra');
    expect(reconhecerEspecialidade('OTORRINO')).toBe('otorrino');
    expect(reconhecerEspecialidade('Ginecologista')).toBe('ginecologista');
    expect(reconhecerEspecialidade('Cirurgia plástica')).toBe('cirurgiaoPlastico');
    expect(reconhecerEspecialidade('Oftalmo')).toBe('oftalmologista');
    expect(reconhecerEspecialidade('Consulta de rotina')).toBeNull(); // "to" só como palavra inteira
    expect(reconhecerEspecialidade('Neuropediatra')).toBe('neuropediatra');
    expect(reconhecerEspecialidade('')).toBeNull();
  });

  it('especialidade do item: salva, reconhecida, outra; exame não tem', () => {
    expect(especialidadeDoItem({ tipo: 'consulta', especialidade: 'dentista', titulo: 'Dentista' })).toBe('dentista');
    expect(especialidadeDoItem({ tipo: 'consulta', titulo: 'Dentista' })).toBe('dentista');
    expect(especialidadeDoItem({ tipo: 'consulta', titulo: 'Doutor Fulano' })).toBe('outra');
    expect(especialidadeDoItem({ tipo: 'exame', titulo: 'Hemograma' })).toBeNull();
  });

  it('formulário de uma consulta antiga guarda o texto que era mais que o nome', () => {
    expect(especialidadeParaFormulario({ tipo: 'consulta', titulo: 'Pediatra' })).toEqual({ especialidade: 'pediatra', outra: '', motivo: '' });
    expect(especialidadeParaFormulario({ tipo: 'consulta', titulo: 'Otorrino dor de ouvido' })).toEqual({
      especialidade: 'otorrino',
      outra: '',
      motivo: 'Otorrino dor de ouvido',
    });
    expect(especialidadeParaFormulario({ tipo: 'consulta', titulo: 'Dr. Fulano' })).toEqual({ especialidade: 'outra', outra: 'Dr. Fulano', motivo: '' });
  });

  it('salvar: título vem da especialidade; "Outra" usa o texto; motivo opcional', () => {
    const base = { tipo: 'consulta', data: '03-12-2026', atendimento: 'plano' };
    expect(dadosParaSalvar({ ...base, especialidade: 'pediatra', motivo: ' rotina ' }, 'm1')).toMatchObject({
      titulo: 'Pediatra',
      especialidade: 'pediatra',
      motivo: 'rotina',
    });
    expect(dadosParaSalvar({ ...base, especialidade: 'outra', outra: ' Doula ' }, 'm1')).toMatchObject({
      titulo: 'Doula',
      especialidade: 'outra',
      motivo: null,
    });
    expect(nomeCompleto({ tipo: 'consulta', especialidade: null })).toBe(false);
    expect(nomeCompleto({ tipo: 'consulta', especialidade: 'outra', outra: ' ' })).toBe(false);
    expect(nomeCompleto({ tipo: 'consulta', especialidade: 'dentista' })).toBe(true);
    expect(nomeCompleto({ tipo: 'exame', titulo: 'Hemograma' })).toBe(true);
  });

  it('campos a mais por especialidade, pré-natal e idade', () => {
    const pediatra = camposDaConsulta({ tipo: 'consulta', especialidade: 'pediatra' }, { idadeMeses: 10 });
    expect(pediatra).toMatchObject({ peso: true, altura: true, perimetroCefalico: true, pressao: false, grau: false });
    expect(camposDaConsulta({ tipo: 'consulta', especialidade: 'pediatra' }, { idadeMeses: 60 }).perimetroCefalico).toBe(false);
    expect(camposDaConsulta({ tipo: 'consulta', especialidade: 'cardiologista' })).toMatchObject({ pressao: true, frequencia: true });
    expect(camposDaConsulta({ tipo: 'consulta', especialidade: 'oftalmologista' })).toMatchObject({ grau: true, peso: false });
    const dentista = camposDaConsulta({ tipo: 'consulta', especialidade: 'dentista' });
    expect(dentista.algumaMedida).toBe(false);
    expect(camposDaConsulta({ tipo: 'consulta', especialidade: 'dentista' }, { extraMedidas: true }).peso).toBe(true);
    expect(camposDaConsulta({ tipo: 'consulta', especialidade: 'dentista', preNatal: true })).toMatchObject({
      peso: true,
      pressao: true,
      alturaUterina: true,
      bcf: true,
    });
    // Antiga, só texto: reconhecida pelo nome
    expect(camposDaConsulta({ tipo: 'consulta', titulo: 'Oftalmo' }).grau).toBe(true);
  });

  it('busca na lista: sem acento, por sinônimo, em grupos', () => {
    const r = buscarEspecialidades('otorrino');
    expect(r.flatMap((g) => g.itens.map((e) => e.id))).toEqual(['otorrino']);
    expect(buscarEspecialidades('nutri').flatMap((g) => g.itens.map((e) => e.id))).toContain('nutricionista');
    expect(buscarEspecialidades('').length).toBe(4);
  });

  it('pressão, sinais e grau: limpa, aceita vírgula e sinal, "12 por 8" vira 120/80', () => {
    const r = comoFoiParaSalvar({
      sinais: { pressaoSistolica: '12', pressaoDiastolica: '80', frequencia: '72', saturacao: '' },
      grau: { od: { esferico: '-2,50', cilindrico: '-0,75', eixo: '190' }, oe: { esferico: '0' }, adicao: '+1,5' },
      medidas: { cintura: '82' },
    });
    expect(r.sinais).toEqual({
      pressaoSistolica: 120,
      pressaoDiastolica: 80,
      frequencia: 72,
      saturacao: null,
      glicemia: null,
      alturaUterina: null,
      bcf: null,
    });
    expect(r.grau).toEqual({
      od: { esferico: -2.5, cilindrico: -0.75, eixo: 180 },
      oe: { esferico: 0, cilindrico: null, eixo: null },
      adicao: 1.5,
    });
    expect(r.medidas).toMatchObject({ cintura: 82, peso: null });
    expect(textoSinais(r.sinais)).toBe('Pressão 12 por 8 · 72 bpm');
    expect(textoGrau(r.grau)).toBe('OD -2,50 -0,75 x 180° · OE 0,00 · adição +1,50');
    const vazio = comoFoiParaSalvar({ sinais: {}, grau: { od: {}, oe: {} } });
    expect(vazio.sinais).toBeNull();
    expect(vazio.grau).toBeNull();
    expect(JSON.stringify(r)).not.toContain('undefined');
  });

  it('salvar sem grau e sem sinais (null, como o Como foi manda) não quebra', () => {
    const r = comoFoiParaSalvar({ anotacoes: 'ok', medidas: null, sinais: null, grau: null });
    expect(r).toMatchObject({ anotacoes: 'ok', medidas: null, sinais: null, grau: null });
    expect(comoFoiParaSalvar({ grau: { od: null, oe: undefined } }).grau).toBeNull();
  });

  it('retorno criado leva a especialidade e "Retorno" como motivo', () => {
    const consulta = { id: 'c1', membroId: 'm1', tipo: 'consulta', titulo: 'Pediatra', especialidade: 'pediatra', atendimento: 'plano' };
    const criar = itensACriar(consulta, comoFoiParaSalvar({ retorno: { mes: '2028-11' } }));
    expect(criar[0].dados).toMatchObject({ especialidade: 'pediatra', motivo: 'Retorno', data: '2028-11-01' });
  });
});

describe('lista de exames (1.19.7)', () => {
  it('reconhece nome ou sinônimo exato, sem acento ("HMG", "rx")', () => {
    expect(reconhecerExame('HMG')).toBe('hemograma');
    expect(reconhecerExame('  Raio X ')).toBe('raioX');
    expect(reconhecerExame('US abdome')).toBe('usAbdome');
    expect(reconhecerExame('Ácido úrico')).toBe('acidoUrico');
    expect(reconhecerExame('hemograma e glicemia')).toBeNull();
    expect(reconhecerExame('')).toBeNull();
  });

  it('laboratório: sangue, urina e fezes (também os digitados reconhecidos)', () => {
    expect(ehLaboratorio({ exame: 'ferritina' })).toBe(true);
    expect(ehLaboratorio({ exame: null, nome: 'EAS' })).toBe(true);
    expect(ehLaboratorio({ exame: 'mamografia' })).toBe(false);
    expect(ehLaboratorio({ exame: null, nome: 'Exame esquisito' })).toBe(false);
  });

  it('título: um exame, vários do laboratório, misturados; sem repetidos', () => {
    expect(tituloDosExames([{ exame: 'tsh' }])).toBe('TSH');
    expect(tituloDosExames([{ exame: 'tsh' }, { exame: 'hemograma' }])).toBe('Exames de laboratório');
    expect(tituloDosExames([{ exame: 'raioX' }, { exame: 'hemograma' }, { exame: null, nome: 'Outro X' }])).toBe('Raio-X e mais 2');
    expect(limparExames([{ exame: 'tsh' }, { exame: null, nome: 'tsh' }, { exame: null, nome: '  ' }])).toEqual([{ exame: 'tsh', nome: 'TSH' }]);
    expect(tituloDosExames([])).toBe('');
  });

  it('exames de um item: novos pela lista; antigos pelo título', () => {
    expect(examesDoItem({ tipo: 'exame', exames: [{ exame: 'tsh', nome: 'TSH' }, { exame: 'ferro', nome: 'Ferro' }] })).toHaveLength(2);
    expect(examesDoItem({ tipo: 'exame', titulo: 'hmg' })).toEqual([{ exame: 'hemograma', nome: 'Hemograma' }]);
    expect(examesDoItem({ tipo: 'exame', titulo: 'Hemograma e glicemia' })).toEqual([{ exame: null, nome: 'Hemograma e glicemia' }]);
    expect(examesDoItem({ tipo: 'consulta', titulo: 'Pediatra' })).toEqual([]);
    expect(textoDosExames({ tipo: 'exame', exames: [{ exame: 'tsh' }, { exame: 'ferro' }] })).toBe('TSH, Ferro');
    expect(textoDosExames({ tipo: 'exame', titulo: 'TSH' })).toBeNull();
  });

  it('salvar exame escolhido na lista monta o título; busca por sinônimo', () => {
    const dados = dadosParaSalvar({ tipo: 'exame', exames: [{ id: 'x', exame: 'hemograma' }, { id: 'y', exame: 'tsh' }], data: '03-12-2026' }, 'm1');
    expect(dados).toMatchObject({ titulo: 'Exames de laboratório', exames: [{ exame: 'hemograma', nome: 'Hemograma' }, { exame: 'tsh', nome: 'TSH' }] });
    expect(nomeCompleto({ tipo: 'exame', exames: [{ exame: 'tsh' }] })).toBe(true);
    expect(nomeCompleto({ tipo: 'exame', exames: [] })).toBe(false);
    const grupos = buscarExames('eco');
    expect(grupos.flatMap((g) => g.itens.map((x) => x.id))).toContain('ecocardiograma');
    expect(buscarExames('').reduce((n, g) => n + g.itens.length, 0)).toBeGreaterThan(70);
  });
});

describe('próximos da tela da Saúde: 45 dias (1.20.14)', () => {
  it('até 45 dias entra; depois não; a agendar sem mês entra; com mês, se começa na janela', () => {
    const hoje = '2026-11-30';
    const lista = [
      { id: 'hoje', data: '2026-11-30' },
      { id: 'd45', data: '2027-01-14' },
      { id: 'd46', data: '2027-01-15' },
      { id: 'semMes', aAgendar: true, data: null },
      { id: 'dez', aAgendar: true, data: '2026-12-01' },
      { id: 'fev', aAgendar: true, data: '2027-02-01' },
      { id: 'mesPassado', aAgendar: true, data: '2026-10-01' },
    ];
    expect(proximosDaJanela(lista, hoje).map((i) => i.id)).toEqual(['hoje', 'd45', 'semMes', 'dez', 'mesPassado']);
  });
});

describe('consulta/exame sem dia marcado (1.20.13)', () => {
  const base = { tipo: 'exame', exames: [{ id: 'x', exame: 'raioXTorax' }], data: '03-12-2026', hora: '09:00' };

  it('com mês: vira "a agendar" no 1º dia do mês, sem hora', () => {
    expect(dadosParaSalvar({ ...base, aAgendar: true, dataAgendar: '2027-02-01' }, 'm1')).toMatchObject({
      aAgendar: true,
      data: '2027-02-01',
      hora: null,
      titulo: 'Raio-X de tórax',
    });
  });

  it('sem mês: "a agendar" sem data, no fim dos próximos', () => {
    const d = dadosParaSalvar({ ...base, aAgendar: true, dataAgendar: null }, 'm1');
    expect(d).toMatchObject({ aAgendar: true, data: null });
    const { proximos } = separarProximosEHistorico([{ id: 'a', ...d }, { id: 'b', data: '2026-12-10', titulo: 'X' }], '2026-11-30');
    expect(proximos.map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('com o dia escolhido volta a ser normal', () => {
    expect(dadosParaSalvar({ ...base, aAgendar: false }, 'm1')).toMatchObject({ aAgendar: false, data: '2026-12-03', hora: '09:00' });
  });
});

describe('exames por região: Raio-X, Tomografia, Ressonância (1.20.12)', () => {
  const ids = (b) => buscaRapidaExames(b).map((x) => x.id);

  it('cada um mostra todas as regiões, o genérico primeiro', () => {
    const rx = ids('raio x');
    expect(rx[0]).toBe('raioX');
    expect(rx).toEqual(expect.arrayContaining(['raioXTorax', 'raioXJoelho', 'raioXSeiosFace', 'raioXPanoramico']));
    expect(rx.filter((id) => id.startsWith('raioX')).length).toBeGreaterThan(20);
    expect(ids('tomografia')[0]).toBe('tomografia');
    expect(ids('tomografia')).toEqual(expect.arrayContaining(['tomografiaCranio', 'tomografiaTorax']));
    expect(ids('ressonancia')[0]).toBe('ressonancia');
    expect(ids('ressonancia')).toEqual(expect.arrayContaining(['ressonanciaJoelho', 'ressonanciaColunaLombar']));
  });

  it('acha pela região com qualquer jeito de escrever', () => {
    expect(ids('rx torax')[0]).toBe('raioXTorax');
    expect(ids('raio-x do joelho')).toContain('raioXJoelho');
    expect(ids('joelho raio x')).toContain('raioXJoelho');
    expect(ids('radiografia de mão')).toContain('raioXMao');
    expect(ids('tc cranio')[0]).toBe('tomografiaCranio');
    expect(ids('rm lombar')).toContain('ressonanciaColunaLombar');
    expect(ids('joelho')).toEqual(expect.arrayContaining(['raioXJoelho', 'tomografiaJoelho', 'ressonanciaJoelho']));
  });

  it('reconhece o nome digitado à mão; ids e nomes sem repetir', () => {
    expect(reconhecerExame('RX Tórax')).toBe('raioXTorax');
    expect(reconhecerExame('Raio-X de joelho')).toBe('raioXJoelho');
    expect(reconhecerExame('tc de cranio')).toBe('tomografiaCranio');
    expect(reconhecerExame('Raio X')).toBe('raioX');
    const lista = buscarExames('').flatMap((g) => g.itens);
    expect(new Set(lista.map((x) => x.id)).size).toBe(lista.length);
    expect(new Set(lista.map((x) => x.rotulo)).size).toBe(lista.length);
  });

  it('registro antigo com o Raio-X genérico continua igual', () => {
    expect(examesDoItem({ tipo: 'exame', exames: [{ exame: 'raioX', nome: 'Raio-X' }] })).toEqual([{ exame: 'raioX', nome: 'Raio-X' }]);
    expect(examesDoItem({ tipo: 'exame', titulo: 'rx' })).toEqual([{ exame: 'raioX', nome: 'Raio-X' }]);
  });
});

describe('busca rápida de especialidades e exames (1.20.4)', () => {
  it('sem texto não mostra nada; quem começa com o texto vem primeiro; no máximo 8', () => {
    expect(buscaRapidaEspecialidades('')).toEqual([]);
    const ped = buscaRapidaEspecialidades('ped').map((e) => e.id);
    expect(ped[0]).toBe('pediatra');
    expect(ped).toEqual(expect.arrayContaining(['neuropediatra', 'odontopediatra', 'ortopedista']));
    expect(buscaRapidaEspecialidades('a').length).toBeLessThanOrEqual(8);
    expect(buscaRapidaEspecialidades('cardio').map((e) => e.id)).toContain('cardiologista'); // sinônimo
  });

  it('exames por nome ou apelido, sem acento', () => {
    expect(buscaRapidaExames('hemog').map((x) => x.id)[0]).toBe('hemograma');
    expect(buscaRapidaExames('ultrassom').length).toBeGreaterThan(1);
  });

  it('os comuns existem nas listas', () => {
    ESPECIALIDADES_COMUNS.forEach((id) => expect(especialidadePorId(id)).toBeTruthy());
    EXAMES_COMUNS.forEach((id) => expect(exameDoId(id)).toBeTruthy());
  });
});

describe('nascimento na ficha (1.20.8)', () => {
  const NASC = '2024-05-10';
  const daGestacao = { id: `nasc-${NASC}`, data: NASC, hora: '14:30', medidas: { peso: 3.25, altura: 49, perimetroCefalico: 34 } };

  it('lê as medidas do "O bebê nasceu!" e mostra com vírgula', () => {
    const f = nascimentoParaFormulario({ medicoes: [daGestacao] }, NASC);
    expect(f).toMatchObject({ peso: '3,25', comprimento: '49', cabeca: '34', hora: '14:30', parto: null, semanas: '' });
  });

  it('usa a medição avulsa do mesmo dia quando não há a do nascimento', () => {
    const avulsa = { id: 'x1', data: NASC, medidas: { peso: 3.1 } };
    expect(medicaoDoNascimento({ medicoes: [avulsa] }, NASC)).toBe(avulsa);
    expect(medicaoDoNascimento({ medicoes: [avulsa] }, null)).toBeNull();
  });

  it('salvar cria a medição nasc-<data> (sem duplicar) e guarda os dados do parto', () => {
    const outra = { id: 'm2', data: '2024-08-10', medidas: { peso: 6 } };
    const form = { peso: '3,420', comprimento: '50', cabeca: '', hora: '08:17', parto: 'cesarea', semanas: '39+3', apgar1: '8', apgar5: '9', maternidade: ' Santa Fé ' };
    const r = nascimentoParaSalvar(form, NASC, { medicoes: [outra] });
    expect(r.nascimento).toEqual({ hora: '08:17', parto: 'cesarea', semanas: 39, dias: 3, apgar1: 8, apgar5: 9, maternidade: 'Santa Fé' });
    expect(r.medicoes).toEqual([outra, { id: `nasc-${NASC}`, data: NASC, hora: '08:17', medidas: { peso: 3.42, altura: 50 } }]);
    expect(nascimentoParaFormulario({ nascimento: r.nascimento, medicoes: r.medicoes }, NASC).semanas).toBe('39+3');
    const deNovo = nascimentoParaSalvar(form, NASC, { medicoes: r.medicoes });
    expect(deNovo.medicoes.filter((m) => m.data === NASC)).toHaveLength(1);
  });

  it('troca só peso/comprimento/cabeça; tirar todas remove a medição do nascimento', () => {
    const comCintura = { ...daGestacao, medidas: { ...daGestacao.medidas, cintura: 40 } };
    const vazio = { peso: '', comprimento: '', cabeca: '' };
    expect(nascimentoParaSalvar(vazio, NASC, { medicoes: [comCintura] }).medicoes[0].medidas).toEqual({ cintura: 40 });
    expect(nascimentoParaSalvar(vazio, NASC, { medicoes: [daGestacao] }).medicoes).toEqual([]);
  });

  it('valores fora do comum viram vazio; sem nada, nascimento é null', () => {
    const r = nascimentoParaSalvar({ semanas: '60', apgar1: '11', apgar5: 'x' }, NASC, {});
    expect(r.nascimento).toBeNull();
    expect(nascimentoParaSalvar({ apgar1: '0' }, NASC, {}).nascimento.apgar1).toBe(0);
  });

  it('texto do resumo', () => {
    expect(textoNascimento({ parto: 'normal', semanas: 39, dias: 3, apgar1: 8, apgar5: 9, hora: '14:37', maternidade: 'Santa Fé' })).toBe(
      'Parto normal · 39 semanas e 3 dias · Apgar 8/9 · às 14:37 · Santa Fé'
    );
    expect(textoSemanas('39+0')).toBe('39 semanas');
    expect(textoSemanas('40+1')).toBe('40 semanas e 1 dia');
    expect(nascimentoParaSalvar({ semanas: '39' }, NASC, {}).nascimento.dias).toBe(0);
    expect(textoNascimento(null)).toBe('');
  });
});

describe('Agendados, Precisa agendar e Histórico (1.20.19)', () => {
  it('sem dia marcado não é agendado: vai para "Precisa agendar"', () => {
    const r = separarProximosEHistorico(
      [item('marcada', '2026-12-03'), item('fevereiro', '2027-02-01', { aAgendar: true }), item('semMes', null, { aAgendar: true }), item('foi', '2026-10-01')],
      HOJE
    );
    expect(r.agendados.map((i) => i.id)).toEqual(['marcada']);
    expect(r.aAgendar.map((i) => i.id)).toEqual(['fevereiro', 'semMes']);
    expect(r.proximos.map((i) => i.id)).toEqual(['marcada', 'fevereiro', 'semMes']);
    expect(r.historico.map((i) => i.id)).toEqual(['foi']);
  });

  it('já passou: só com dia marcado antes de hoje', () => {
    expect(jaPassou(item('a', '2026-10-01'), HOJE)).toBe(true);
    expect(jaPassou(item('a', HOJE), HOJE)).toBe(false);
    expect(jaPassou(item('a', '2026-10-01', { aAgendar: true }), HOJE)).toBe(false);
    expect(jaPassou(item('a', null), HOJE)).toBe(false);
  });
});


describe('dadosParaSalvar — lembretes da consulta (1.22.3)', () => {
  const lista = [{ tipo: 'antes', minutos: 30 }];
  test('lista própria vai junto; sem lista, null (padrão da conta)', () => {
    expect(dadosParaSalvar({ titulo: 'X', data: '20-12-2026', hora: '10:00', lembretes: lista }, 'm1').lembretes).toEqual(lista);
    expect(dadosParaSalvar({ titulo: 'X', data: '20-12-2026' }, 'm1').lembretes).toBeNull();
  });
  test('"a agendar" não guarda lembretes', () => {
    expect(dadosParaSalvar({ titulo: 'X', aAgendar: true, lembretes: lista }, 'm1').lembretes).toBeNull();
  });
});
