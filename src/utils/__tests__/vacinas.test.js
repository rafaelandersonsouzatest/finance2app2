import {
  idadeEmMeses,
  dataComMeses,
  textoIdadeDose,
  semanasDeGestacao,
  vacinasDoMembro,
  agruparVacinas,
  comDose,
  semDose,
  comNaoTomou,
  comVariasDoses,
  comAplicacao,
  semAplicacao,
  comOutra,
  semOutra,
  chaveGestacao,
  vacinasNoMes,
  registroVazio,
  filtroInicial,
  buscarVacinas,
  outrosNomesNaBusca,
  textoOutrosNomes,
  resumoAplicacoes,
  vacinasPorVacina,
  temRecomendadaParticular,
  comInicioDaAplicacao,
  comInicioAntes,
  comCampanha,
  semCampanha,
  regiaoDaUf,
  campanhasDaRegiao,
  avisoDaCampanha,
  fimDaCampanha,
  campanhasNoMes,
  cartoesDasOutras,
  ufDoMembro,
  membrosEmOutroEstado,
  estadosParaSalvar,
  ufParaFicha,
  estadoPendente,
  quemPerguntarAoMudar,
  mudancasAoMudarFamilia,
} from '../vacinas';
import { CALENDARIOS, VACINAS } from '../../data/calendarioVacinal';

const HOJE = '2026-11-25';
const estadoDe = (itens, chave) => itens.find((i) => i.chave === chave)?.estado;

describe('idade e datas', () => {
  it('meses completos, inclusive no dia exato e um dia antes', () => {
    expect(idadeEmMeses('2026-09-25', HOJE)).toBe(2);
    expect(idadeEmMeses('2026-09-26', HOJE)).toBe(1);
    expect(idadeEmMeses('2026-11-25', HOJE)).toBe(0);
    expect(idadeEmMeses(null, HOJE)).toBeNull();
  });

  it('data em que completa a idade (dia 31 → último dia do mês)', () => {
    expect(dataComMeses('2026-01-31', 1)).toBe('2026-02-28');
    expect(dataComMeses('2025-11-25', 15)).toBe('2027-02-25');
  });

  it('textos de idade', () => {
    expect(textoIdadeDose(0)).toBe('Ao nascer');
    expect(textoIdadeDose(2)).toBe('2 meses');
    expect(textoIdadeDose(12)).toBe('1 ano');
    expect(textoIdadeDose(15)).toBe('1 ano e 3 meses');
    expect(textoIdadeDose(48)).toBe('4 anos');
  });

  it('semana de gestação pela data prevista do parto', () => {
    expect(semanasDeGestacao('2027-03-03', HOJE)).toBe(26); // faltam 98 dias
    expect(semanasDeGestacao('2026-11-25', HOJE)).toBe(40);
  });
});

describe('estado de cada dose', () => {
  it('bebê de 2 meses: as do 2º mês são para agora; as do 4º, próximas; BCG atrasada', () => {
    const itens = vacinasDoMembro({ nascimento: '2026-09-25', hoje: HOJE, registro: null });
    expect(estadoDe(itens, 'penta-1')).toBe('agora');
    expect(estadoDe(itens, 'penta-2')).toBe('proxima');
    expect(estadoDe(itens, 'bcg')).toBe('atrasada');
    expect(estadoDe(itens, 'hepb-nascer')).toBe('foraDaIdade'); // passou de 30 dias
    expect(estadoDe(itens, 'scr-1')).toBe('futura');
  });

  it('rotavírus perde o prazo: fora da idade, não atrasada', () => {
    const itens = vacinasDoMembro({ nascimento: '2025-08-01', hoje: HOJE, registro: null }); // 15 meses
    expect(estadoDe(itens, 'rota-1')).toBe('foraDaIdade');
    expect(estadoDe(itens, 'vip-reforco-1')).toBe('agora');
  });

  it('3ª dose do rotavírus só aparece com a pentavalente (1.20.5)', () => {
    const nasc = '2026-06-25'; // 5 meses
    const semPenta = vacinasDoMembro({ nascimento: nasc, hoje: HOJE, registro: comDose(null, 'rota-1', { variante: 'Monovalente' }) });
    expect(estadoDe(semPenta, 'rota-3')).toBeUndefined();
    const nada = vacinasDoMembro({ nascimento: nasc, hoje: HOJE, registro: null });
    expect(estadoDe(nada, 'rota-3')).toBeUndefined();
    const penta = comDose(null, 'rota-2', { data: '2026-10-25', variante: 'Pentavalente' });
    expect(estadoDe(vacinasDoMembro({ nascimento: nasc, hoje: HOJE, registro: penta }), 'rota-3')).toBe('proxima');
    expect(estadoDe(vacinasDoMembro({ nascimento: '2026-04-01', hoje: HOJE, registro: penta }), 'rota-3')).toBe('atrasada'); // 7 meses
    expect(estadoDe(vacinasDoMembro({ nascimento: '2026-01-01', hoje: HOJE, registro: penta }), 'rota-3')).toBe('foraDaIdade'); // 10 meses
    const tomada = comDose(penta, 'rota-3', { data: '2026-11-20' });
    expect(estadoDe(vacinasDoMembro({ nascimento: nasc, hoje: HOJE, registro: tomada }), 'rota-3')).toBe('tomada');
  });

  it('Meningo C pode ser registrada como ACWY (1.20.5)', () => {
    expect(VACINAS.menc.variantes).toContain('ACWY');
    const registro = comDose(null, 'menc-1', { data: '2026-01-10', variante: 'ACWY', onde: 'sus' });
    const menc = vacinasDoMembro({ nascimento: '2025-10-01', hoje: HOJE, registro }).find((i) => i.chave === 'menc-1');
    expect(menc.estado).toBe('tomada');
    expect(menc.registro.variante).toBe('ACWY');
  });

  it('tomada vale para o SUS e para o particular (uma dose só)', () => {
    const registro = comDose(null, 'penta-1', { data: '2026-11-20', variante: 'Hexa', onde: 'particular' });
    const penta = vacinasDoMembro({ nascimento: '2026-09-25', hoje: HOJE, registro }).find((i) => i.chave === 'penta-1');
    expect(penta.estado).toBe('tomada');
    expect(penta.registro).toEqual({ data: '2026-11-20', variante: 'Hexa', onde: 'particular' });
  });

  it('particular: recomendada na idade, nunca atrasada; some fora da faixa', () => {
    const bebe = vacinasDoMembro({ nascimento: '2025-11-01', hoje: HOJE, registro: null }); // 12 meses
    expect(estadoDe(bebe, 'sbim-menb-1')).toBe('recomendada');
    const adulto = vacinasDoMembro({ nascimento: '1990-01-01', hoje: HOJE, registro: null });
    expect(estadoDe(adulto, 'sbim-menb-1')).toBeUndefined();
    expect(estadoDe(adulto, 'sbim-zoster-1')).toBeUndefined(); // só a partir de 50
  });

  it('adulto sem nada marcado: esquemas antigos "Sem registro", nada da infância atrasado', () => {
    const itens = vacinasDoMembro({ nascimento: '1990-01-01', hoje: HOJE, registro: null });
    expect(estadoDe(itens, 'hepb-esquema')).toBe('semRegistro');
    expect(estadoDe(itens, 'dt-reforco')).toBe('semRegistro');
    expect(itens.filter((i) => i.estado === 'atrasada')).toEqual([]);
    expect(estadoDe(itens, 'bcg')).toBe('foraDaIdade');
    // "não tomei" vira "para tomar"
    const r = comNaoTomou(null, 'hepb-esquema');
    expect(estadoDe(vacinasDoMembro({ nascimento: '1990-01-01', hoje: HOJE, registro: r }), 'hepb-esquema')).toBe(
      'paraTomar'
    );
  });

  it('dT a cada 10 anos: vencida ou em dia pela última aplicação', () => {
    const vencida = comAplicacao(null, 'dt-reforco', { data: '2015-06-01' });
    expect(estadoDe(vacinasDoMembro({ nascimento: '1990-01-01', hoje: HOJE, registro: vencida }), 'dt-reforco')).toBe(
      'paraTomar'
    );
    const emDia = comAplicacao(null, 'dt-reforco', { data: '2020-06-01' });
    const item = vacinasDoMembro({ nascimento: '1990-01-01', hoje: HOJE, registro: emDia }).find(
      (i) => i.chave === 'dt-reforco'
    );
    expect(item.estado).toBe('tomada');
    expect(item.quando).toBe('Próxima em 06/2030');
  });

  it('gripe: idoso fora da campanha = próxima campanha; tomada este ano = tomada; adulto = só particular', () => {
    expect(estadoDe(vacinasDoMembro({ nascimento: '1950-01-01', hoje: HOJE, registro: null }), 'influenza')).toBe(
      'proxima'
    );
    const naCampanha = vacinasDoMembro({ nascimento: '1950-01-01', hoje: '2026-04-10', registro: null });
    expect(naCampanha.find((i) => i.chave === 'influenza').quando).toBe('Campanha até 30/05');
    const tomou = comAplicacao(null, 'influenza', { data: '2026-04-12' });
    expect(estadoDe(vacinasDoMembro({ nascimento: '1950-01-01', hoje: HOJE, registro: tomou }), 'influenza')).toBe(
      'tomada'
    );
    expect(estadoDe(vacinasDoMembro({ nascimento: '1990-01-01', hoje: HOJE, registro: null }), 'influenza')).toBe(
      'recomendada'
    );
  });

  it('sem data de nascimento: só registrar (sem atrasadas), particular escondida', () => {
    const itens = vacinasDoMembro({ nascimento: null, hoje: HOJE, registro: comDose(null, 'bcg', {}) });
    expect(estadoDe(itens, 'bcg')).toBe('tomada');
    expect(estadoDe(itens, 'penta-1')).toBe('naoMarcada');
    expect(itens.some((i) => i.estado === 'atrasada' || i.rede === 'particular')).toBe(false);
  });

  it('gestação: dTpa a partir da 20ª semana, VSR a partir da 28ª; encerrada some', () => {
    const gestacao = { id: 'g1', dpp: '2027-03-03', ativa: true }; // 26 semanas
    const itens = vacinasDoMembro({ nascimento: '1995-01-01', hoje: HOJE, registro: null, gestacao });
    expect(estadoDe(itens, chaveGestacao('dtpa', 'g1'))).toBe('agora');
    expect(estadoDe(itens, chaveGestacao('vsr', 'g1'))).toBe('proxima');
    const encerrada = vacinasDoMembro({
      nascimento: '1995-01-01',
      hoje: HOJE,
      registro: null,
      gestacao: { ...gestacao, ativa: false },
    });
    expect(encerrada.some((i) => i.tipo === 'gestacao')).toBe(false);
  });

  it('grupos na ordem, sem grupos vazios', () => {
    const grupos = agruparVacinas(vacinasDoMembro({ nascimento: '2026-09-25', hoje: HOJE, registro: null }));
    expect(grupos[0].id).toBe('atrasada');
    expect(grupos.every((g) => g.itens.length > 0)).toBe(true);
  });
});

describe('gripe: 2 doses na primeira vez da criança (1.20.7)', () => {
  const gripe = (nascimento, registro, hoje = HOJE) =>
    vacinasDoMembro({ nascimento, hoje, registro }).find((i) => i.chave === 'influenza');
  const crianca = '2024-05-10'; // 2 anos e meio

  it('uma dose há 10 dias: 2ª é próxima, com a data', () => {
    const g = gripe(crianca, comAplicacao(null, 'influenza', { data: '2026-11-15' }));
    expect(g.estado).toBe('proxima');
    expect(g.quando).toBe('2ª dose a partir de 15/12');
  });

  it('uma dose há mais de 30 dias: 2ª é para agora', () => {
    const g = gripe(crianca, comAplicacao(null, 'influenza', { data: '2026-09-21' }));
    expect(g.estado).toBe('agora');
    expect(g.quando).toBe('2ª dose a partir de 21/10');
  });

  it('duas doses: volta à regra de 1 por ano', () => {
    let r = comAplicacao(null, 'influenza', { data: '2026-09-21' });
    r = comAplicacao(r, 'influenza', { data: '2026-10-21' });
    expect(gripe(crianca, r).estado).toBe('tomada');
  });

  it('adulto com uma dose não é cobrado; dose sem data ou antiga também não', () => {
    expect(gripe('1990-01-01', comAplicacao(null, 'influenza', { data: '2026-11-15' })).estado).toBe('tomada');
    expect(gripe(crianca, comAplicacao(null, 'influenza', { data: null })).quando).not.toMatch(/2ª dose/);
    expect(gripe(crianca, comAplicacao(null, 'influenza', { data: '2025-04-10' })).quando).not.toMatch(/2ª dose/);
  });

  it('nota das 2 doses só para criança até 8 anos', () => {
    expect(gripe(crianca, null).nota).toMatch(/2 doses/);
    expect(gripe('1990-01-01', null).nota).toBeUndefined();
  });
});

describe('alterações no registro', () => {
  it('marcar, desmarcar e "não tomei" se substituem', () => {
    let r = comNaoTomou(null, 'hepb-esquema');
    r = comDose(r, 'hepb-esquema', { onde: 'sus' });
    expect(r.naoTomou).toEqual({});
    expect(r.doses['hepb-esquema']).toEqual({ data: null, variante: null, onde: 'sus' });
    r = semDose(r, 'hepb-esquema');
    expect(r.doses).toEqual({});
  });

  it('marcar várias com a mesma data e lugar', () => {
    const r = comVariasDoses(null, ['bcg', 'penta-1'], { data: '2020-01-01', onde: 'sus' });
    expect(Object.keys(r.doses)).toEqual(['bcg', 'penta-1']);
    expect(r.doses.bcg.data).toBe('2020-01-01');
  });

  it('aplicações e outras vacinas: incluir e tirar', () => {
    let r = comAplicacao(registroVazio(), 'influenza', { data: '2026-04-01' });
    expect(r.aplicacoes).toHaveLength(1);
    r = semAplicacao(r, r.aplicacoes[0].id);
    expect(r.aplicacoes).toHaveLength(0);
    r = comOutra(r, { nome: ' Raiva ', data: null });
    expect(r.outras[0].nome).toBe('Raiva');
    r = comOutra(r, { ...r.outras[0], nome: 'Raiva (viagem)' });
    expect(r.outras).toHaveLength(1);
    r = semOutra(r, r.outras[0].id);
    expect(r.outras).toEqual([]);
  });
});

describe('calendário da saúde', () => {
  it('tomadas no dia da aplicação e previstas na data em que completa a idade', () => {
    const membro = { id: 'm1', dataNascimento: '2026-09-25' };
    const registro = comDose(null, 'bcg', { data: '2026-09-26' });
    const novembro = vacinasNoMes([{ membro, registro }], 2026, 11, HOJE);
    expect(novembro['2026-11-25'].map((i) => i.chave)).toEqual(expect.arrayContaining(['penta-1', 'vip-1']));
    expect(novembro['2026-11-25'].every((i) => !i.tomada)).toBe(true);
    const setembro = vacinasNoMes([{ membro, registro }], 2026, 9, HOJE);
    expect(setembro['2026-09-26']).toEqual([expect.objectContaining({ chave: 'bcg', tomada: true })]);
  });
});

describe('campanha por região (1.20.25)', () => {
  const { campanhas } = CALENDARIOS.BR;
  const ids = (uf) => campanhasDaRegiao(campanhas, uf).map((c) => c.id);

  it('estado do Norte recebe as do Norte; outro estado, sem estado ou "prefiro não dizer", as demais', () => {
    expect(regiaoDaUf('AM')).toBe('norte');
    expect(regiaoDaUf('MG')).toBe('demais');
    expect(ids('PA')).toEqual(['influenza-2025-norte', 'influenza-2026-norte']);
    expect(ids('SP')).toEqual(['influenza-2026']);
    expect(ids(undefined)).toEqual(['influenza-2026']);
    expect(ids(null)).toEqual(['influenza-2026']);
  });

  it('aviso: sem estado diz que no Norte é diferente; aproximada sem dia', () => {
    const demais = campanhas.find((c) => c.id === 'influenza-2026');
    expect(avisoDaCampanha(demais, undefined)).toContain('No Norte, as datas são outras.');
    expect(avisoDaCampanha(demais, 'MG')).toBe('Campanha da gripe 2026 até 30/05/2026. Sul, Sudeste, Centro-Oeste e Nordeste.');
    const norte = campanhas.find((c) => c.id === 'influenza-2026-norte');
    expect(avisoDaCampanha(norte, 'AM')).not.toContain(' até ');
    expect(fimDaCampanha(norte)).toBe('julho');
    expect(fimDaCampanha(demais)).toBe('30/05');
  });

  it('gripe do idoso no Norte: campanha aproximada vale; dose de novembro conta em janeiro', () => {
    const gripe = (hoje, uf, registro = null) =>
      vacinasDoMembro({ nascimento: '1950-01-01', hoje, registro, uf }).find((i) => i.chave === 'influenza');
    expect(gripe('2026-12-10', 'AM')).toMatchObject({ estado: 'agora', quando: 'Campanha até julho' });
    expect(gripe('2026-12-10', 'MG').estado).toBe('proxima');
    const reg = comAplicacao(null, 'influenza', { data: '2026-11-20' });
    expect(gripe('2027-01-15', 'AM', reg)).toMatchObject({ estado: 'tomada', quando: 'Tomada nesta campanha' });
    expect(gripe('2027-01-15', 'MG', reg).estado).toBe('proxima');
  });

  it('calendário: dias dentro da campanha, cortados no mês; aproximada só como aviso', () => {
    const marco = campanhasNoMes(2026, 3, 'SP');
    expect(Object.keys(marco.dias)).toEqual(['2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31']);
    expect(Object.keys(campanhasNoMes(2026, 4, 'SP').dias)).toHaveLength(30);
    expect(Object.keys(campanhasNoMes(2026, 5, 'SP').dias).pop()).toBe('2026-05-30');
    expect(Object.keys(campanhasNoMes(2026, 6, 'SP').dias)).toEqual([]);
    expect(Object.keys(campanhasNoMes(2026, 4, 'AM').dias)).toEqual([]);
    const fev = campanhasNoMes(2026, 2, 'AM');
    expect(Object.keys(fev.dias).pop()).toBe('2026-02-26');
    const dez = campanhasNoMes(2026, 12, 'AM');
    expect(dez.dias).toEqual({});
    expect(dez.aproximadas.map((c) => c.id)).toEqual(['influenza-2026-norte']);
  });
});

describe('estado de cada membro (1.21.3)', () => {
  it('o da ficha ganha do da família; sem nenhum, o resto do país', () => {
    expect(ufDoMembro('MG', null)).toBe('MG');
    expect(ufDoMembro('MG', { id: 'm1' })).toBe('MG');
    expect(ufDoMembro('MG', { id: 'm1', uf: 'SP' })).toBe('SP');
    expect(ufDoMembro(undefined, { id: 'm1', uf: 'AM' })).toBe('AM');
    expect(ufDoMembro(undefined, null)).toBeUndefined();
    expect(campanhasDaRegiao(CALENDARIOS.BR.campanhas, ufDoMembro(undefined, null)).map((c) => c.id)).toEqual(['influenza-2026']);
  });

  it('"prefiro não dizer" na ficha não é trocado pelo da família', () => {
    expect(ufDoMembro('AM', { id: 'm1', uf: null })).toBeNull();
  });

  it('quem mora em outro estado: ficha com estado diferente do da família', () => {
    const membros = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    const fichas = [{ id: 'a' }, { id: 'b', uf: 'SP' }, { id: 'c', uf: 'MG' }, { id: 'd', uf: null }];
    expect(membrosEmOutroEstado(membros, fichas, 'MG').map((m) => m.id)).toEqual(['b', 'd']);
  });

  it('"Todos moram em X?": grava só o que muda', () => {
    const membros = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const fichas = [{ id: 'a' }, { id: 'b', uf: 'SP' }];
    expect(estadosParaSalvar(membros, fichas, 'MG', true)).toEqual([{ membroId: 'b', uf: undefined }]);
    expect(estadosParaSalvar(membros, fichas, 'MG', false, { b: 'SP', c: 'PA' })).toEqual([{ membroId: 'c', uf: 'PA' }]);
    expect(estadosParaSalvar(membros, fichas, 'MG', false, { a: null })).toEqual([
      { membroId: 'a', uf: null },
      { membroId: 'b', uf: undefined },
    ]);
  });

  it('marcado com o mesmo estado da família não ganha estado próprio (acompanha a família)', () => {
    expect(ufParaFicha('MG', 'MG')).toBeUndefined();
    expect(ufParaFicha('SP', 'MG')).toBe('SP');
    expect(ufParaFicha(null, undefined)).toBeNull();
    expect(estadosParaSalvar([{ id: 'a' }], [{ id: 'a' }], 'MG', false, { a: 'MG' })).toEqual([]);
    expect(estadosParaSalvar([{ id: 'a' }], [{ id: 'a', uf: 'SP' }], 'MG', false, { a: 'MG' })).toEqual([
      { membroId: 'a', uf: undefined },
    ]);
  });

  it('família muda de estado: pergunta só a quem tem estado próprio diferente do novo', () => {
    const membros = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    const fichas = [{ id: 'a' }, { id: 'b', uf: 'SP' }, { id: 'c', uf: 'RJ' }, { id: 'd', uf: null }];
    expect(quemPerguntarAoMudar(membros, fichas, 'RJ').map((m) => m.id)).toEqual(['b', 'd']);
    // c já mora no RJ: volta a acompanhar a família; b continua em SP; d vai junto
    expect(mudancasAoMudarFamilia(membros, fichas, 'RJ', ['d'])).toEqual([
      { membroId: 'c', uf: undefined },
      { membroId: 'd', uf: undefined },
    ]);
    expect(mudancasAoMudarFamilia(membros, fichas, 'PR')).toEqual([]);
  });

  it('lembrete: só quando ninguém respondeu ("prefiro não dizer" é resposta)', () => {
    expect(estadoPendente(undefined, null)).toBe(true);
    expect(estadoPendente(undefined, { id: 'a' })).toBe(true);
    expect(estadoPendente(null, null)).toBe(false);
    expect(estadoPendente('MG', null)).toBe(false);
    expect(estadoPendente(undefined, { id: 'a', uf: 'SP' })).toBe(false);
    expect(estadoPendente(undefined, { id: 'a', uf: null })).toBe(false);
  });

  it('calendário com família em MG e no PA: as campanhas das duas regiões; só em MG, uma', () => {
    const mar2026 = campanhasNoMes(2026, 3, ['MG', 'MG']);
    expect(mar2026.dias['2026-03-28'].map((c) => c.id)).toEqual(['influenza-2026']);
    const fev2026 = campanhasNoMes(2026, 2, ['MG', 'PA']);
    expect(fev2026.dias['2026-02-10'].map((c) => c.id)).toEqual(['influenza-2025-norte']);
    const abr2026 = campanhasNoMes(2026, 4, ['MG', 'PA']);
    expect(abr2026.dias['2026-04-10'].map((c) => c.id)).toEqual(['influenza-2026']);
    const dez2026 = campanhasNoMes(2026, 12, ['MG', 'PA']);
    expect(dez2026.aproximadas.map((c) => c.id)).toEqual(['influenza-2026-norte']);
    expect(campanhasNoMes(2026, 12, ['MG']).aproximadas).toEqual([]);
    // sem repetir a mesma campanha quando duas pessoas estão na mesma região
    expect(campanhasNoMes(2026, 4, ['SP', 'MG', undefined]).dias['2026-04-10']).toHaveLength(1);
  });
});

describe('calendário da saúde: doses de campanha (1.20.25)', () => {
  it('"+ Campanha" com data aparece no dia; sem data, não', () => {
    const membro = { id: 'm1', dataNascimento: '2020-01-01' };
    let registro = comCampanha(null, { vacina: 'vip', data: '2026-10-11' });
    registro = comCampanha(registro, { vacina: 'scr', data: null });
    const outubro = vacinasNoMes([{ membro, registro }], 2026, 10, HOJE);
    expect(outubro['2026-10-11']).toEqual([
      expect.objectContaining({ titulo: 'Poliomielite (VIP/VOP) · campanha', tomada: true }),
    ]);
    expect(Object.values(outubro).flat().filter((v) => v.tomada)).toHaveLength(1);
  });

  it('gripe da criança: dose do início e de campanha', () => {
    const membro = { id: 'm1', dataNascimento: '2022-01-10' };
    let registro = comAplicacao(null, 'influenza', { data: '2023-04-10', inicio: true });
    registro = comAplicacao(registro, 'influenza', { data: '2023-05-10', inicio: true });
    registro = comAplicacao(registro, 'influenza', { data: '2026-04-15', inicio: false });
    const titulo = (ano, mes, dia) => vacinasNoMes([{ membro, registro }], ano, mes, HOJE)[dia][0].titulo;
    expect(titulo(2023, 4, '2023-04-10')).toBe('Gripe (Influenza) · início');
    expect(titulo(2026, 4, '2026-04-15')).toBe('Gripe (Influenza) · campanha');
  });
});

describe('outras vacinas em cartões (1.20.25)', () => {
  it('junta o mesmo nome escrito de jeitos diferentes; título do primeiro registro', () => {
    let r = comOutra(null, { nome: 'Raiva', data: '2026-03-10', onde: 'sus' });
    r = comOutra(r, { nome: 'Febre tifoide', data: '2025-01-05' });
    r = comOutra(r, { nome: ' raiva ', data: '2026-03-03' });
    r = comOutra(r, { nome: 'RÁIVA', data: null });
    const cartoes = cartoesDasOutras(r);
    expect(cartoes.map((c) => c.nome)).toEqual(['Raiva', 'Febre tifoide']);
    expect(cartoes[0].resumo.texto).toBe('3 doses');
  });

  it('doses da mais antiga para a mais nova, sem data no fim, e "+ Registrar" com o nome', () => {
    let r = comOutra(null, { nome: 'Raiva', data: '2026-03-10', onde: 'particular' });
    r = comOutra(r, { nome: 'raiva', data: null });
    r = comOutra(r, { nome: 'Raiva', data: '2026-03-03' });
    const [cartao] = cartoesDasOutras(r);
    expect(cartao.celulas.map((c) => c.texto)).toEqual(['✓ 03/03/26', '✓ 10/03/26', '✓ Tomada', '+ Registrar']);
    expect(cartao.celulas.map((c) => c.rotulo).slice(0, 3)).toEqual(['1ª dose', '2ª dose', '3ª dose']);
    expect(cartao.celulas[1].detalhe).toBe('Particular');
    expect(cartao.celulas[3].registrarOutra).toBe('Raiva');
  });

  it('sem outras vacinas, nenhum cartão', () => {
    expect(cartoesDasOutras(null)).toEqual([]);
  });
});

describe('arquivo do calendário', () => {
  it('ids únicos e toda dose aponta para uma vacina existente', () => {
    const { doses, recorrentes, gestacao } = CALENDARIOS.BR;
    const ids = doses.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    [...doses, ...recorrentes, ...gestacao].forEach((d) => expect(VACINAS[d.vacina]).toBeDefined());
  });

  it('toda vacina com "Qual vacina?" tem dica do SUS e do particular (1.20.6)', () => {
    Object.entries(VACINAS)
      .filter(([, v]) => v.variantes)
      .forEach(([id, v]) => {
        expect([id, typeof v.dicas?.sus, typeof v.dicas?.particular]).toEqual([id, 'string', 'string']);
        expect(v.dicas.sus.length).toBeGreaterThan(5);
        expect(v.dicas.particular.length).toBeGreaterThan(5);
      });
  });
});

describe('filtros e busca da tela (1.20.4)', () => {
  const grupos = agruparVacinas(vacinasDoMembro({ nascimento: '2025-08-01', hoje: HOJE, registro: null })); // 15 meses

  it('abre no grupo mais urgente; mantém o escolhido enquanto ele existir', () => {
    expect(filtroInicial(grupos)).toBe(grupos.find((g) => !g.recolhido).id);
    expect(filtroInicial(grupos)).toBe('atrasada');
    expect(filtroInicial(grupos, 'futura')).toBe('futura');
    expect(filtroInicial(grupos, 'naoExiste')).toBe('atrasada');
    expect(filtroInicial([{ id: 'tomada', recolhido: true, itens: [] }])).toBe('tomada');
    expect(filtroInicial([])).toBeNull();
  });

  it('busca em todos os grupos, sem acento, pelo nome ou pelo que previne', () => {
    const hep = buscarVacinas(grupos, 'HEPATITE');
    expect(hep.length).toBeGreaterThan(0);
    expect(hep.every((i) => /hepatite/i.test(i.vacina.nome + i.vacina.previne))).toBe(true);
    expect(new Set(hep.map((i) => i.estado)).size).toBeGreaterThan(0);
    expect(buscarVacinas(grupos, 'paralisia').some((i) => i.vacina.nome.includes('VIP'))).toBe(true);
    expect(buscarVacinas(grupos, 'rotavirus').length).toBeGreaterThan(0); // sem acento
    expect(buscarVacinas(grupos, '')).toEqual([]);
  });
});

describe('nomes antigos e siglas da caderneta (1.20.16)', () => {
  const grupos = agruparVacinas(vacinasDoMembro({ nascimento: '2023-11-25', hoje: HOJE, registro: null })); // 3 anos
  const achou = (busca) => [...new Set(buscarVacinas(grupos, busca).map((i) => i.vacina.nome))];

  it('a busca acha pelo nome da caderneta', () => {
    expect(achou('vop')).toEqual(['Poliomielite (VIP/VOP)']);
    expect(achou('gotinha')).toEqual(['Poliomielite (VIP/VOP)']);
    expect(achou('VORH')).toEqual(['Rotavírus']);
    expect(achou('scr')).toContain('Tríplice viral');
    expect(achou('dtp+hib')).toEqual(['Penta']);
    expect(achou('tetravalente')).toEqual(expect.arrayContaining(['Penta', 'Gripe (Influenza)']));
    expect(achou('synflorix')).toEqual(['Pneumocócica']);
  });

  it('explica: nome antigo ou outro nome; nada se o nome de hoje já bate', () => {
    expect(outrosNomesNaBusca('gotinha')).toEqual([{ termo: 'Gotinha', vacina: 'Poliomielite (VIP/VOP)', antigo: true }]);
    expect(outrosNomesNaBusca('tetravalente')).toEqual([{ termo: 'Tetravalente (DTP+Hib)', vacina: 'Penta', antigo: true }]);
    expect(outrosNomesNaBusca('SCR')).toEqual([{ termo: 'SCR', vacina: 'Tríplice viral', antigo: false }]);
    expect(outrosNomesNaBusca('vop')).toEqual([]);
    expect(outrosNomesNaBusca('bcg')).toEqual([]);
    expect(outrosNomesNaBusca('x')).toEqual([]);
    expect(outrosNomesNaBusca('nada disso')).toEqual([]);
  });

  it('todo nome alternativo é texto e não repete o nome da própria vacina', () => {
    Object.entries(VACINAS).forEach(([id, v]) => {
      [...(v.antigos || []), ...(v.outrosNomes || [])].forEach((t) => {
        expect([id, typeof t, t.length > 1]).toEqual([id, 'string', true]);
        expect([id, t]).not.toEqual([id, v.nome]);
      });
    });
    expect(textoOutrosNomes(VACINAS.vip)).toBe('Na caderneta pode estar como: Gotinha, Sabin, VOPb, Pólio, Salk.');
    expect(outrosNomesNaBusca('tv')).toEqual([{ termo: 'TV', vacina: 'Tríplice viral', antigo: false }]);
    expect(outrosNomesNaBusca('xbb')).toEqual([{ termo: 'XBB', vacina: 'COVID-19', antigo: false }]);
    expect(textoOutrosNomes(VACINAS.bcg)).toBe('Na caderneta pode estar como: BCG-ID.');
    expect(textoOutrosNomes(VACINAS.vsr)).toBeNull();
  });
});

describe('resumo das doses que se repetem (1.20.17)', () => {
  it('quantas e a última, de todos os anos', () => {
    expect(resumoAplicacoes([])).toBe('Nenhuma dose registrada');
    expect(resumoAplicacoes([{ data: '2023-11-08' }])).toBe('1 dose registrada · 08/11/2023');
    expect(resumoAplicacoes([{ data: null }])).toBe('1 dose registrada (sem data)');
    expect(resumoAplicacoes([{ data: '2026-04-15' }, { data: '2025-05-02' }, { data: null }])).toBe('3 doses registradas · última em 15/04/2026');
    expect(resumoAplicacoes([{ data: null }, { data: null }])).toBe('2 doses registradas');
  });

  it('a gripe da criança com 1 dose avisa que é o pedido da 2ª', () => {
    const registro = { doses: {}, naoTomou: {}, aplicacoes: [{ id: 'a', recorrente: 'influenza', data: '2026-11-01' }], outras: [] };
    const g = vacinasDoMembro({ nascimento: '2023-03-07', hoje: HOJE, registro }).find((i) => i.chave === 'influenza');
    expect(g.segundaDose).toBe(true);
    const dois = { ...registro, aplicacoes: [...registro.aplicacoes, { id: 'b', recorrente: 'influenza', data: '2023-11-08' }] };
    expect(vacinasDoMembro({ nascimento: '2023-03-07', hoje: HOJE, registro: dois }).find((i) => i.chave === 'influenza').segundaDose).toBeUndefined();
  });
});

describe('visão Por vacina, como na caderneta (1.20.18)', () => {
  const NASC = '2023-03-07'; // 3 anos e 8 meses em HOJE
  const doses = (ids, extra = {}) => Object.fromEntries(ids.map((id) => [id, { data: '2024-01-10', variante: null, onde: null, ...extra }]));
  const cartoes = (registro) => vacinasPorVacina(vacinasDoMembro({ nascimento: NASC, hoje: HOJE, registro }), registro);
  const cartao = (cs, id) => cs.find((c) => c.id === id);

  it('um cartão por vacina, na ordem do calendário; a gripe no fim', () => {
    const ids = cartoes(null).map((c) => c.id);
    expect(ids.slice(0, 2)).toEqual(['bcg', 'hepb']);
    expect(ids.indexOf('vip')).toBeLessThan(ids.indexOf('scr'));
    expect(ids.indexOf('menb')).toBeLessThan(ids.indexOf('scr')); // particular no lugar dela (3 meses)
    expect(ids[ids.length - 1]).toBe('influenza');
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('pólio: um quadradinho por dose, na ordem, com a contagem', () => {
    const vazio = cartao(cartoes(null), 'vip');
    expect(vazio.celulas.map((c) => c.rotulo)).toEqual(['1ª dose', '2ª dose', '3ª dose', '1º reforço', '2º reforço', '']); // + Campanha
    expect(vazio.resumo).toEqual({ texto: '0 de 5 · Atrasada', tom: 'atrasada' });
    const reg = { doses: doses(['vip-1', 'vip-2', 'vip-3', 'vip-reforco-1', 'vip-reforco-2']) };
    const cheio = cartao(cartoes(reg), 'vip');
    expect(cheio.resumo).toEqual({ texto: '5 de 5 ✓', tom: 'ok' });
    expect(cheio.celulas[0].texto).toBe('✓ 10/01/24');
  });

  it('rede particular junto (opção A): roxo no cartão, fora da contagem', () => {
    const cs = cartoes({ doses: doses(['hepa-1']) });
    const hepa = cartao(cs, 'hepa');
    expect(hepa.celulas.map((c) => [c.rotulo, c.estado, c.particular])).toEqual([ // sem "+ Campanha" (hepatite A não tem)
      ['Dose única', 'tomada', false],
      ['2ª dose', 'recomendada', true],
    ]);
    expect(hepa.resumo).toEqual({ texto: '1 de 1 ✓ · +1 particular', tom: 'ok' });
    expect(cartao(cs, 'menb').resumo).toEqual({ texto: 'Só na rede particular', tom: 'particular' });
    expect(temRecomendadaParticular(vacinasDoMembro({ nascimento: NASC, hoje: HOJE, registro: null }))).toBe(true);
  });

  it('gripe da criança: Início 1ª/2ª fixos, depois a faixa das campanhas e "+ Registrar"', () => {
    const reg = { aplicacoes: [{ id: 'b', recorrente: 'influenza', data: '2026-11-01' }] };
    const g = cartao(cartoes(reg), 'influenza');
    expect(g.celulas.map((c) => [c.rotulo, c.texto])).toEqual([
      ['Início · 1ª', '✓ 01/11/26'],
      ['Início · 2ª', 'Próxima'],
      ['Campanhas · 1 por ano', undefined],
      ['', '+ Registrar'],
    ]);
    expect(g.resumo.texto).toBe('Início 1 de 2 · Próxima');
  });
});

describe('gripe: início e campanhas; doses extras de campanha (1.20.20)', () => {
  const NASC = '2023-03-07'; // 3 anos e 8 meses em HOJE
  const ap = (id, data, extra = {}) => ({ id, recorrente: 'influenza', data, variante: null, onde: null, ...extra });
  const gripe = (registro, nascimento = NASC) =>
    vacinasDoMembro({ nascimento, hoje: HOJE, registro }).find((i) => i.chave === 'influenza');
  const cartaoGripe = (registro) =>
    vacinasPorVacina(vacinasDoMembro({ nascimento: NASC, hoje: HOJE, registro }), registro).find((c) => c.id === 'influenza');

  it('registro antigo (sem marca): a 1ª dose com data é o início; a seguinte também, se veio até 12 meses depois', () => {
    const e = gripe({ aplicacoes: [ap('c', '2025-04-10'), ap('a', '2023-11-08'), ap('b', '2023-12-08')] }).esquema;
    expect(e.inicio.map((a) => a.id)).toEqual(['a', 'b']);
    expect(e.campanhas.map((a) => a.id)).toEqual(['c']);
    expect(e.completo).toBe(true);
  });

  it('"é do início" (sim) pede a 2ª; "já tomou antes" não pede e vira campanha', () => {
    let r = comAplicacao(registroVazio(), 'influenza', { data: '2026-11-01', inicio: true });
    expect(gripe(r).segundaDose).toBe(true);
    r = comAplicacao(registroVazio(), 'influenza', { data: '2026-11-01', inicio: false });
    r = comInicioAntes(r, 'influenza', true);
    const g = gripe(r);
    expect(g.segundaDose).toBeUndefined();
    expect(g.esquema).toMatchObject({ antes: true, completo: true });
    expect(cartaoGripe(r).celulas.map((c) => [c.rotulo, c.texto])).toEqual([
      ['Início · 1ª', '✓ Antes'],
      ['Início · 2ª', '✓ Antes'],
      ['Campanhas · 1 por ano', undefined],
      ['Campanha 2026', '✓ 01/11/26'],
      ['', '+ Registrar'],
    ]);
    expect(cartaoGripe(r).resumo).toEqual({ texto: 'Início ✓ · 1 campanha', tom: 'ok' });
    expect(comInicioAntes(r, 'influenza', false).inicioAntes).toEqual({});
  });

  it('trocar a dose de 2026 para campanha e registrar a de 2023 como início (o caso da caderneta)', () => {
    let r = { ...registroVazio(), aplicacoes: [ap('x', '2026-11-01')] };
    expect(gripe(r).segundaDose).toBe(true); // como estava: parecia a 1ª da vida
    r = comInicioDaAplicacao(r, 'x', false);
    expect(gripe(r).segundaDose).toBeUndefined();
    r = comAplicacao(r, 'influenza', { data: '2023-11-08', inicio: true });
    const e = gripe(r).esquema;
    expect(e.inicio.map((a) => a.data)).toEqual(['2023-11-08']);
    expect(e.campanhas.map((a) => a.id)).toEqual(['x']);
    expect(gripe(r).segundaDose).toBeUndefined(); // a 1ª foi há mais de um ano
  });

  it('adulto: sem início, todas as doses na lista', () => {
    const e = gripe({ aplicacoes: [ap('a', '2025-04-01')] }, '1990-01-01').esquema;
    expect(e.mostrar).toBe(false);
  });

  it('dose extra de campanha: fica no cartão, fora da contagem e do que o app cobra', () => {
    let r = comCampanha(registroVazio(), { vacina: 'vip', data: '2025-10-10', nome: ' Multivacinação ' });
    const itens = vacinasDoMembro({ nascimento: NASC, hoje: HOJE, registro: r });
    expect(itens).toEqual(vacinasDoMembro({ nascimento: NASC, hoje: HOJE, registro: null }));
    const vip = vacinasPorVacina(itens, r).find((c) => c.id === 'vip');
    expect(vip.celulas.slice(5).map((c) => [c.rotulo, c.texto, c.detalhe])).toEqual([
      ['Campanhas e doses extras', undefined, undefined],
      ['Campanha 2025', '✓ 10/10/25', 'Multivacinação'],
      ['', '+ Campanha', null],
    ]);
    expect(vip.resumo.texto).toBe('0 de 5 · Atrasada');
    const id = r.campanhas[0].id;
    r = comCampanha(r, { id, vacina: 'vip', data: '2025-10-11', nome: '' });
    expect(r.campanhas).toEqual([{ id, vacina: 'vip', data: '2025-10-11', nome: null }]);
    expect(semCampanha(r, id).campanhas).toEqual([]);
  });

  it('"+ Campanha" só em pólio, tríplice viral e COVID; dose já anotada aparece em qualquer uma', () => {
    const NASC2 = '2023-03-07';
    const com = (r) => vacinasPorVacina(vacinasDoMembro({ nascimento: NASC2, hoje: HOJE, registro: r }), r);
    const comBotao = com(null).filter((c) => c.celulas.some((x) => x.registrarCampanha)).map((c) => c.id);
    expect(comBotao.sort()).toEqual(['covid', 'scr', 'vip']);
    const r = comCampanha(registroVazio(), { vacina: 'hepa', data: '2025-01-01' });
    const hepa = com(r).find((c) => c.id === 'hepa');
    expect(hepa.celulas.filter((x) => x.campanha).map((x) => x.rotulo)).toEqual(['Campanha 2025']);
    expect(hepa.celulas.some((x) => x.registrarCampanha)).toBe(false);
  });
});
