import {
  horariosSugeridos,
  horariosAPartirDe,
  textoHorarios,
  diasDoTexto,
  intervaloDoTexto,
  fimDoTratamento,
  situacaoDoRemedio,
  textoDuracao,
  dosesEntre,
  dosesDeHoje,
  dosesDoDia,
  totalDeDoses,
  numeroDaDose,
  primeiraForaDoHorario,
  horariosAntesDaMudanca,
  resumoDoTratamento,
  textoResumoDoTratamento,
  remediosDoSino,
  tomadasAteAgora,
  ultimaDose,
  inicioDaSemana,
  diaNoAlcance,
  podeVoltarSemana,
  podeAvancarSemana,
  diaFuturo,
  temDoseSemMarcar,
  resumoDoDia,
  tituloDoDia,
  textoDaSemana,
  comMarca,
  horarioMaisPerto,
  dadosDoComeco,
  remediosDaConsulta,
  remediosDaFichaAntiga,
  remedioParaSalvar,
  primeiroHorarioDe,
  dadosDaCorrecao,
  lembretesDeRemedios,
  chaveDaNotificacao,
  LIMITE_LEMBRETES_REMEDIOS,
} from '../remedios';

const ana = { id: 'a', nome: 'Ana', ativo: true };
const antibiotico = (extra = {}) => ({
  id: 'r1',
  membroId: 'a',
  nome: 'Amoxicilina',
  dose: '5 ml',
  intervalo: 8,
  horarios: ['06:00', '14:00', '22:00'],
  continuo: false,
  dias: 7,
  inicio: '2026-12-19T14:00',
  mostrarNome: true,
  parouEm: null,
  tomadas: {},
  ...extra,
});

describe('remédios: horários', () => {
  test('sugere pelo intervalo e segue a partir de outra hora', () => {
    expect(horariosSugeridos(12)).toEqual(['09:00', '21:00']);
    expect(horariosSugeridos(8)).toEqual(['06:00', '14:00', '22:00']);
    expect(horariosSugeridos(24)).toEqual(['09:00']);
    expect(horariosAPartirDe('14:10', 12)).toEqual(['02:10', '14:10']);
    expect(textoHorarios(['06:00', '14:00', '22:00'])).toBe('06:00, 14:00 e 22:00');
  });

  test('lê duração e intervalo do texto do "Como foi?"', () => {
    expect(diasDoTexto('7 dias')).toBe(7);
    expect(diasDoTexto('2 semanas')).toBe(14);
    expect(diasDoTexto('1 mês')).toBe(30);
    expect(diasDoTexto('enquanto tiver dor')).toBe(null);
    expect(intervaloDoTexto('5 ml de 8 em 8 horas')).toBe(8);
    expect(intervaloDoTexto('1 comprimido 12/12h')).toBe(12);
    expect(intervaloDoTexto('a cada 6 horas')).toBe(6);
    expect(intervaloDoTexto('1x ao dia')).toBe(24);
    expect(intervaloDoTexto('quando tiver febre')).toBe(null);
  });
});

describe('remédios: início, fim e doses', () => {
  test('fim = início + N dias; situação muda sozinha', () => {
    const r = antibiotico();
    expect(fimDoTratamento(r)).toEqual(new Date(2026, 11, 26, 6, 1)); // 1 min depois da 21ª dose
    expect(textoDuracao(r)).toBe('21 doses · até sáb, 26/12 às 06:00');
    expect(textoDuracao(antibiotico({ horarios: [] }))).toBe('Até 26/12');
    expect(situacaoDoRemedio(r, new Date(2026, 11, 20))).toBe('emUso');
    expect(situacaoDoRemedio(r, new Date(2026, 11, 26, 14, 0))).toBe('terminou');
    expect(situacaoDoRemedio(antibiotico({ inicio: null }), new Date())).toBe('naoComecou');
    expect(situacaoDoRemedio(antibiotico({ parouEm: '2026-12-20T10:00' }), new Date(2026, 11, 20))).toBe('parou');
    expect(fimDoTratamento(antibiotico({ continuo: true, dias: null }))).toBe(null);
  });

  test('7 dias de 8 em 8 h = 21 doses, da 1ª à última', () => {
    const doses = dosesEntre(antibiotico(), new Date(2026, 11, 1), new Date(2027, 0, 31));
    expect(doses).toHaveLength(21);
    expect(doses[0].chave).toBe('2026-12-19T14:00');
    expect(doses[20].chave).toBe('2026-12-26T06:00');
  });

  test('doses de hoje com a marcação; parar corta as seguintes', () => {
    const r = antibiotico({ tomadas: { '2026-12-19T14:00': { em: '2026-12-19T14:05' } } });
    const hoje = dosesDeHoje([r], new Date(2026, 11, 19, 15, 0));
    expect(hoje.map((d) => [d.hora, !!d.marca])).toEqual([
      ['14:00', true],
      ['22:00', false],
    ]);
    const parado = antibiotico({ parouEm: '2026-12-19T20:00' });
    expect(dosesDeHoje([parado], new Date(2026, 11, 19, 15, 0)).map((d) => d.hora)).toEqual(['14:00']);
  });

  test('marcar depois não muda o horário: só anota quando tomou', () => {
    const r = antibiotico();
    const tomadas = comMarca(r, '2026-12-19T22:00', { em: '2026-12-19T23:40' }, new Date(2026, 11, 19, 23, 40));
    expect(tomadas).toEqual({ '2026-12-19T22:00': { em: '2026-12-19T23:40' } });
    expect({ ...r, tomadas }.horarios).toEqual(['06:00', '14:00', '22:00']);
    expect(comMarca({ ...r, tomadas }, '2026-12-19T22:00', null, new Date(2026, 11, 20))).toEqual({});
    // marcações de mais de 90 dias somem
    expect(comMarca({ tomadas: { '2026-01-01T06:00': { pulou: true } } }, 'x', { pulou: true }, new Date(2026, 11, 20))).toEqual({ x: { pulou: true } });
  });
});

describe('remédios: semana da aba (domingo a sábado)', () => {
  test('doses de um dia: nada antes do Comecei, nada depois do fim ou do Parei', () => {
    const r = antibiotico();
    expect(dosesDoDia([r], new Date(2026, 11, 18))).toEqual([]);
    expect(dosesDoDia([r], new Date(2026, 11, 19)).map((d) => d.hora)).toEqual(['14:00', '22:00']);
    expect(dosesDoDia([r], new Date(2026, 11, 26)).map((d) => d.hora)).toEqual(['06:00']);
    expect(dosesDoDia([r], new Date(2026, 11, 27))).toEqual([]);
    const parado = antibiotico({ parouEm: '2026-12-20T10:00' });
    expect(dosesDoDia([parado], new Date(2026, 11, 20)).map((d) => d.hora)).toEqual(['06:00']);
    expect(dosesDoDia([parado], new Date(2026, 11, 21))).toEqual([]);
  });

  test('remédio que já terminou continua aparecendo nos dias em que estava em uso', () => {
    const r = antibiotico();
    expect(situacaoDoRemedio(r, new Date(2026, 11, 30))).toBe('terminou');
    expect(dosesDoDia([r], new Date(2026, 11, 22))).toHaveLength(3);
  });

  test('cor do dia: ok, faltou, a vir, sem dose', () => {
    const tomou = { '2026-12-20T06:00': { em: '2026-12-20T06:10' }, '2026-12-20T14:00': { pulou: true }, '2026-12-20T22:00': { em: '2026-12-20T22:00' } };
    const dia = new Date(2026, 11, 20);
    const depois = new Date(2026, 11, 21, 8, 0);
    expect(resumoDoDia(dosesDoDia([antibiotico({ tomadas: tomou })], dia), depois)).toBe('ok');
    expect(resumoDoDia(dosesDoDia([antibiotico()], dia), depois)).toBe('faltou');
    // dose que ainda não chegou não é atraso
    const cedo = new Date(2026, 11, 20, 10, 0);
    const soPrimeira = { '2026-12-20T06:00': { em: '2026-12-20T06:00' } };
    expect(resumoDoDia(dosesDoDia([antibiotico({ tomadas: soPrimeira })], dia), cedo)).toBe('aVir');
    expect(resumoDoDia(dosesDoDia([antibiotico()], new Date(2026, 11, 1)), depois)).toBe(null);
  });

  test('semana começa no domingo; abre até 90 dias para trás e para a frente', () => {
    expect(inicioDaSemana(new Date(2026, 11, 22, 15, 0))).toEqual(new Date(2026, 11, 20));
    expect(inicioDaSemana(new Date(2026, 11, 20, 8, 0))).toEqual(new Date(2026, 11, 20));
    expect(inicioDaSemana(new Date(2026, 11, 26))).toEqual(new Date(2026, 11, 20));
    const agora = new Date(2026, 11, 22, 15, 0);
    expect(diaNoAlcance(new Date(2026, 11, 22), agora)).toBe(true);
    expect(diaNoAlcance(new Date(2026, 11, 23), agora)).toBe(true); // futuro: só para ver
    expect(diaFuturo(new Date(2026, 11, 23), agora)).toBe(true);
    expect(diaFuturo(new Date(2026, 11, 22), agora)).toBe(false);
    expect(diaNoAlcance(new Date(2027, 2, 21), agora)).toBe(true); // 89 dias à frente
    expect(diaNoAlcance(new Date(2027, 2, 22), agora)).toBe(false); // 90 dias
    expect(podeAvancarSemana(new Date(2026, 11, 20), agora)).toBe(true);
    expect(podeAvancarSemana(new Date(2027, 2, 21), agora)).toBe(false);
    expect(diaNoAlcance(new Date(2026, 8, 24), agora)).toBe(true); // 89 dias atrás
    expect(diaNoAlcance(new Date(2026, 8, 23), agora)).toBe(false); // 90 dias: marcações já apagadas
    expect(podeVoltarSemana(new Date(2026, 11, 20), agora)).toBe(true);
    expect(podeVoltarSemana(new Date(2026, 8, 20), agora)).toBe(false);
  });

  test('bolinha da aba: dose sem marcar nos últimos 7 dias', () => {
    const r = antibiotico();
    expect(temDoseSemMarcar([r], new Date(2026, 11, 19, 13, 0))).toBe(false); // nada passou ainda
    expect(temDoseSemMarcar([r], new Date(2026, 11, 19, 14, 30))).toBe(true);
    const marcada = antibiotico({ tomadas: { '2026-12-19T14:00': { pulou: true } } });
    expect(temDoseSemMarcar([marcada], new Date(2026, 11, 19, 21, 0))).toBe(false);
    // esquecida há mais de 7 dias não conta mais
    expect(temDoseSemMarcar([antibiotico({ dias: 1 })], new Date(2027, 0, 10))).toBe(false);
  });

  test('textos: Hoje, Ontem, dia da semana; semana virando o mês', () => {
    const agora = new Date(2026, 11, 22, 15, 0);
    expect(tituloDoDia(new Date(2026, 11, 22), agora)).toBe('Hoje');
    expect(tituloDoDia(new Date(2026, 11, 21), agora)).toBe('Ontem');
    expect(tituloDoDia(new Date(2026, 11, 19), agora)).toBe('Sáb, 19/12');
    expect(textoDaSemana(new Date(2026, 11, 20))).toBe('20 a 26/12');
    expect(textoDaSemana(new Date(2026, 11, 27))).toBe('27/12 a 02/01');
  });
});

describe('remédios: "Comecei"', () => {
  const novo = antibiotico({ inicio: null, intervalo: 12, horarios: ['09:00', '21:00'] });

  test('hora que bate (até 30 min): marca a dose prevista e mantém os horários', () => {
    expect(horarioMaisPerto(novo.horarios, '09:20')).toBe('09:00');
    const d = dadosDoComeco(novo, new Date(2026, 11, 19, 9, 20), false);
    expect(d).toEqual({
      inicio: '2026-12-19T09:00',
      horarios: ['09:00', '21:00'],
      tomadas: { '2026-12-19T09:00': { em: '2026-12-19T09:20' } },
      primeiraForaDoHorario: false,
    });
  });

  test('hora que não bate: seguir a partir dela ou manter', () => {
    expect(horarioMaisPerto(novo.horarios, '14:10')).toBe(null);
    const seguir = dadosDoComeco(novo, new Date(2026, 11, 19, 14, 10), true);
    expect(seguir.horarios).toEqual(['02:10', '14:10']);
    expect(seguir.tomadas).toEqual({ '2026-12-19T14:10': { em: '2026-12-19T14:10' } });
    const manter = dadosDoComeco(novo, new Date(2026, 11, 19, 14, 10), false);
    expect(manter).toEqual({ inicio: '2026-12-19T14:10', horarios: ['09:00', '21:00'], tomadas: {}, primeiraForaDoHorario: true });
  });

  test('1ª dose fora do horário conta: 7 dias de 12 em 12 h = 14 doses no total, não 15', () => {
    const manter = { ...novo, ...dadosDoComeco(novo, new Date(2026, 11, 19, 14, 10), false) };
    const previstas = dosesEntre(manter, new Date(2026, 11, 1), new Date(2027, 0, 31));
    expect(previstas).toHaveLength(13); // + a 1ª, das 14:10
    expect(previstas[12].chave).toBe('2026-12-25T21:00');
    expect(textoDuracao(manter)).toBe('14 doses · até sex, 25/12 às 21:00');
    // dia seguinte ao fim: nenhuma dose (nem a da manhã)
    expect(dosesDoDia([manter], new Date(2026, 11, 26))).toEqual([]);
    // sem o campo (remédios de antes da 1.23.3): o app deduz (1.23.6)
    const antigo = { ...manter, primeiraForaDoHorario: undefined };
    expect(dosesEntre(antigo, new Date(2026, 11, 1), new Date(2027, 0, 31))).toHaveLength(13);
    // ... mas não no "Já estou tomando" antigo (meia-noite) nem com a 1ª marcada nessa hora
    expect(primeiraForaDoHorario({ ...antigo, inicio: '2026-12-19T00:00' })).toBe(false);
    expect(primeiraForaDoHorario({ ...antigo, inicio: '2026-12-19T08:40', tomadas: { '2026-12-19T09:00': { em: '2026-12-19T08:40' } } })).toBe(false);
  });

  test('5 dias de 12 em 12 h = 10 doses, contando a partir da 1ª', () => {
    const r = antibiotico({ intervalo: 12, horarios: ['09:00', '21:00'], dias: 5, inicio: null });
    expect(totalDeDoses(r)).toBe(10);
    expect(textoDuracao(r)).toBe('Por 5 dias · 10 doses');
    // 1ª às 21:00 de sáb 19 → 10ª às 09:00 de qui 24
    const noite = { ...r, ...dadosDoComeco(r, new Date(2026, 11, 19, 21, 0), false) };
    expect(dosesEntre(noite, new Date(2026, 11, 1), new Date(2027, 0, 31))).toHaveLength(10);
    expect(textoDuracao(noite)).toBe('10 doses · até qui, 24/12 às 09:00');
    // 1ª fora do horário (15:00) → ela + 9 → 10ª às 21:00 de qua 23
    const tarde = { ...r, ...dadosDoComeco(r, new Date(2026, 11, 19, 15, 0), false) };
    expect(dosesEntre(tarde, new Date(2026, 11, 1), new Date(2027, 0, 31))).toHaveLength(9);
    expect(ultimaDose(tarde)).toEqual(new Date(2026, 11, 23, 21, 0));
    // dose única fora do horário: acaba nela
    const unica = { ...r, dias: 1, horarios: ['09:00'], intervalo: 24, ...dadosDoComeco({ ...r, horarios: ['09:00'] }, new Date(2026, 11, 19, 15, 0), false) };
    expect(ultimaDose(unica)).toEqual(new Date(2026, 11, 19, 15, 0));
  });

  test('"Dose 3 de 10": conta a 1ª, mesmo fora do horário', () => {
    const r = antibiotico({ intervalo: 12, horarios: ['09:00', '21:00'], dias: 5, inicio: null });
    const noite = { ...r, ...dadosDoComeco(r, new Date(2026, 11, 19, 21, 0), false) };
    expect(numeroDaDose(noite, '2026-12-19T21:00')).toEqual({ n: 1, total: 10 });
    expect(numeroDaDose(noite, '2026-12-20T21:00')).toEqual({ n: 3, total: 10 });
    expect(numeroDaDose(noite, '2026-12-24T09:00')).toEqual({ n: 10, total: 10 });
    const tarde = { ...r, ...dadosDoComeco(r, new Date(2026, 11, 19, 15, 0), false) };
    expect(numeroDaDose(tarde, '2026-12-19T21:00')).toEqual({ n: 2, total: 10 });
    expect(numeroDaDose(antibiotico({ continuo: true, dias: null }), '2026-12-20T06:00')).toBe(null);
  });

  test('"Já estou tomando": doses que já passaram entram como tomadas no horário previsto', () => {
    const r = antibiotico({ intervalo: 12, horarios: ['09:00', '21:00'], dias: 5, inicio: null });
    const ja = { ...r, ...dadosDoComeco(r, new Date(2026, 11, 19, 9, 0), false) };
    const tomadas = tomadasAteAgora(ja, new Date(2026, 11, 20, 12, 0));
    expect(tomadas).toEqual({
      '2026-12-19T09:00': { em: '2026-12-19T09:00' },
      '2026-12-19T21:00': { em: '2026-12-19T21:00' },
      '2026-12-20T09:00': { em: '2026-12-20T09:00' },
    });
    // contínuo desde muito tempo: só o que fica guardado (dentro dos 90 dias)
    const cont = antibiotico({ continuo: true, dias: null, horarios: ['09:00'], inicio: '2020-01-01T00:00' });
    expect(Object.keys(tomadasAteAgora(cont, new Date(2026, 11, 20, 12, 0)))).toHaveLength(89);
  });

  test('1ª dose no horário: tratamento termina exatamente na última dose', () => {
    const bate = { ...novo, ...dadosDoComeco(novo, new Date(2026, 11, 19, 9, 20), false) };
    const previstas = dosesEntre(bate, new Date(2026, 11, 1), new Date(2027, 0, 31));
    expect(previstas).toHaveLength(14);
    expect(previstas[13].chave).toBe('2026-12-25T21:00');
    expect(dosesDoDia([bate], new Date(2026, 11, 26))).toEqual([]);
  });
});

describe('remédios: 1.23.6', () => {
  const r12 = (extra = {}) => antibiotico({ intervalo: 12, horarios: ['09:00', '21:00'], dias: 5, inicio: '2026-12-19T09:00', primeiraForaDoHorario: false, ...extra });

  test('mudar os horários no meio não mexe nas doses que já passaram', () => {
    const r = r12({ tomadas: { '2026-12-19T09:00': { em: '2026-12-19T09:00' } } });
    const horariosAntes = horariosAntesDaMudanca(r, ['08:00', '20:00'], new Date(2026, 11, 20, 10, 0));
    expect(horariosAntes).toEqual([{ ate: '2026-12-20T10:00', horarios: ['09:00', '21:00'] }]);
    const mudado = { ...r, horarios: ['08:00', '20:00'], horariosAntes };
    expect(dosesDoDia([mudado], new Date(2026, 11, 19)).map((d) => d.hora)).toEqual(['09:00', '21:00']);
    expect(dosesDoDia([mudado], new Date(2026, 11, 20)).map((d) => d.hora)).toEqual(['09:00', '20:00']);
    expect(dosesDoDia([mudado], new Date(2026, 11, 21)).map((d) => d.hora)).toEqual(['08:00', '20:00']);
    // continuam 10 doses: 3 nos horários antigos + 7 nos novos → última dom 23/12 20:00
    expect(dosesEntre(mudado, new Date(2026, 11, 1), new Date(2027, 0, 31))).toHaveLength(10);
    expect(ultimaDose(mudado)).toEqual(new Date(2026, 11, 23, 20, 0));
    // horários iguais ou remédio não começado: nada a guardar
    expect(horariosAntesDaMudanca(r, ['21:00', '09:00'], new Date())).toBe(null);
    expect(horariosAntesDaMudanca({ ...r, inicio: null }, ['08:00'], new Date())).toBe(null);
  });

  test('última dose: aviso diz que é a última (e o segundo aviso também)', () => {
    const r = r12({ inicio: '2026-12-23T09:00' });
    const avisos = lembretesDeRemedios([r], [ana], new Date(2026, 11, 27, 12, 0));
    const ultima = avisos.find((a) => a.id === 'remedios:r1:2026-12-27T21:00');
    expect(ultima.corpo).toBe('Última dose do tratamento · 5 ml · dose das 21:00');
    expect(avisos.find((a) => a.id === 'remedios:r1:2026-12-27T21:00:2').corpo).toBe('A última dose (das 21:00) ainda não foi marcada.');
    const discreto = lembretesDeRemedios([{ ...r, mostrarNome: false }], [ana], new Date(2026, 11, 27, 12, 0));
    expect(discreto.find((a) => a.id === 'remedios:r1:2026-12-27T21:00').corpo).toBe('Última dose do tratamento, das 21:00');
    // contínuo nunca tem última dose
    const cont = lembretesDeRemedios([r12({ continuo: true, dias: null })], [ana], new Date(2026, 11, 27, 12, 0));
    expect(cont.some((a) => /Última/.test(a.corpo))).toBe(false);
  });

  test('resumo do Histórico: tomadas, puladas e sem marcar', () => {
    const tomadas = {};
    ['2026-12-19T09:00', '2026-12-19T21:00', '2026-12-20T09:00', '2026-12-20T21:00', '2026-12-21T09:00', '2026-12-21T21:00', '2026-12-22T09:00', '2026-12-22T21:00'].forEach((k) => {
      tomadas[k] = { em: k };
    });
    tomadas['2026-12-23T09:00'] = { pulou: true };
    const r = r12({ tomadas });
    expect(resumoDoTratamento(r)).toEqual({ previstas: 10, tomou: 8, pulou: 1, semMarcar: 1 });
    expect(textoResumoDoTratamento(r, false)).toBe('Tomou 8 de 10 doses · 1 pulada · 1 sem marcar');
    // parou no meio: conta até o "Parei"
    expect(resumoDoTratamento({ ...r, parouEm: '2026-12-20T12:00' })).toEqual({ previstas: 3, tomou: 3, pulou: 0, semMarcar: 0 });
    expect(textoResumoDoTratamento({ ...r, parouEm: '2026-12-20T12:00' }, true)).toBe('Tomei 3 de 3 doses');
    expect(resumoDoTratamento(r12({ continuo: true, dias: null }))).toBe(null);
  });

  test('Central de Avisos: um card por pessoa com dose sem marcar (7 dias)', () => {
    const bia = { id: 'b', nome: 'Bia', ativo: true };
    const lista = [r12(), { ...r12(), id: 'r2', nome: 'Dipirona', membroId: 'b', tomadas: { '2026-12-19T09:00': { em: 'x' } } }];
    expect(remediosDoSino(lista, [ana, bia], new Date(2026, 11, 19, 22, 0))).toEqual([
      { id: 'remedios-a', membroId: 'a', nomeMembro: 'Ana', texto: '2 doses sem marcar · Amoxicilina' },
      { id: 'remedios-b', membroId: 'b', nomeMembro: 'Bia', texto: '1 dose sem marcar · Dipirona' },
    ]);
    expect(remediosDoSino(lista, [{ ...ana, ativo: false }], new Date(2026, 11, 19, 22, 0))).toEqual([]);
  });
});

describe('remédios: de onde vêm', () => {
  test('receitados no "Como foi?" viram remédios não começados, sem repetir', () => {
    const receitados = [
      { id: 'x1', nome: 'Amoxicilina', uso: '5 ml de 8 em 8 horas', duracao: '7 dias', continuo: false },
      { id: 'x2', nome: 'Losartana', uso: '1 comprimido', duracao: null, continuo: true },
    ];
    const novos = remediosDaConsulta(receitados, 'a', 'c1', []);
    expect(novos[0]).toMatchObject({ nome: 'Amoxicilina', intervalo: 8, horarios: ['06:00', '14:00', '22:00'], dias: 7, inicio: null, consultaId: 'c1', receitadoId: 'x1' });
    expect(novos[1]).toMatchObject({ continuo: true, dias: null, intervalo: null, horarios: [] });
    expect(remediosDaConsulta(receitados, 'a', 'c1', [{ consultaId: 'c1', receitadoId: 'x1' }]).map((r) => r.nome)).toEqual(['Losartana']);
  });

  test('ficha antiga: copia uma vez, já em uso, sem horário', () => {
    const ficha = { remedios: [{ id: 'f1', nome: 'Puran', uso: '1x ao dia' }] };
    const agora = new Date(2026, 11, 19, 10, 0);
    const copiados = remediosDaFichaAntiga(ficha, 'a', [], agora);
    expect(copiados[0]).toMatchObject({ nome: 'Puran', continuo: true, intervalo: 24, horarios: [], inicio: '2026-12-19T00:00', copiadoDaFicha: 'f1' });
    expect(remediosDaFichaAntiga(ficha, 'a', [{ copiadoDaFicha: 'f1' }], agora)).toEqual([]);
    expect(remediosDaFichaAntiga({ ...ficha, remediosCopiados: true }, 'a', [], agora)).toEqual([]);
  });

  test('formulário limpo', () => {
    expect(remedioParaSalvar({ nome: ' Dipirona ', dose: '', intervalo: 6, horarios: ['12:00', '06:00', 'xx'], continuo: false, dias: '3', mostrarNome: false })).toEqual({
      nome: 'Dipirona',
      dose: null,
      intervalo: 6,
      horarios: ['06:00', '12:00'],
      primeiroHorario: '06:00',
      continuo: false,
      dias: 3,
      mostrarNome: false,
    });
  });

  test('1.23.8: começando às 22:30 de 12 em 12 h — o começo é 22:30, não 10:30', () => {
    const dados = remedioParaSalvar({ nome: 'Amoxicilina', intervalo: 12, horarios: horariosAPartirDe('22:30', 12), primeiro: '22:30', dias: '7' });
    expect(dados.horarios).toEqual(['10:30', '22:30']);
    expect(dados.primeiroHorario).toBe('22:30');
    expect(primeiroHorarioDe(dados)).toBe('22:30');
    // antigos sem o campo, ou campo que não é mais um dos horários: o 1º da lista
    expect(primeiroHorarioDe({ horarios: ['10:30', '22:30'] })).toBe('10:30');
    expect(primeiroHorarioDe({ horarios: ['08:00', '20:00'], primeiroHorario: '22:30' })).toBe('08:00');
    // "Já estou tomando" desde ontem, 1ª às 22:30: 14 doses, a 1ª à noite
    const r = { ...dados, membroId: 'a', id: 'r', continuo: false, dias: 7, tomadas: {} };
    const ja = { ...r, ...dadosDoComeco(r, new Date(2026, 11, 21, 22, 30), false) };
    expect(ja.inicio).toBe('2026-12-21T22:30');
    const doses = dosesEntre(ja, new Date(2026, 11, 1), new Date(2027, 0, 31));
    expect(doses).toHaveLength(14);
    expect(doses[0].chave).toBe('2026-12-21T22:30');
    expect(doses[13].chave).toBe('2026-12-28T10:30');
    // Corrigir 1ª dose (o caso do Bruno): começou 10:30 por engano, era 22:30
    const errado = { ...r, inicio: '2026-12-21T10:30', primeiraForaDoHorario: false, tomadas: {
      '2026-12-21T10:30': { em: '2026-12-21T10:30' }, '2026-12-21T22:30': { em: '2026-12-21T22:30' }, '2026-12-22T10:30': { em: '2026-12-22T10:35' } } };
    const certo = dadosDaCorrecao(errado, new Date(2026, 11, 21, 22, 30), new Date(2026, 11, 22, 15, 0));
    expect(certo.inicio).toBe('2026-12-21T22:30');
    expect(certo.tomadas).toEqual({ '2026-12-21T22:30': { em: '2026-12-21T22:30' }, '2026-12-22T10:30': { em: '2026-12-22T10:35' } });
    expect(ultimaDose({ ...errado, ...certo })).toEqual(new Date(2026, 11, 28, 10, 30));
    // começo corrigido para ANTES: as doses entre os dois entram como tomadas
    const antes = dadosDaCorrecao({ ...errado, inicio: '2026-12-22T10:30', tomadas: {} }, new Date(2026, 11, 21, 10, 30), new Date(2026, 11, 22, 15, 0));
    expect(Object.keys(antes.tomadas).sort()).toEqual(['2026-12-21T10:30', '2026-12-21T22:30']);
    // "Comecei" seguindo a hora: o começo passa a ser ela
    expect(dadosDoComeco(r, new Date(2026, 11, 21, 23, 15), true).primeiroHorario).toBe('23:15');
  });
});

describe('remédios: avisos', () => {
  const agora = new Date(2026, 11, 19, 15, 0);

  test('por tempo: um aviso por dose até o fim + segundo aviso das próximas 24 h', () => {
    const lista = lembretesDeRemedios([antibiotico()], [ana], agora);
    const principais = lista.filter((l) => !l.id.endsWith(':2'));
    expect(principais[0]).toMatchObject({ id: 'remedios:r1:2026-12-19T22:00', titulo: 'Ana: Amoxicilina', corpo: '5 ml · dose das 22:00', categoria: 'remedioOutro' });
    // dono da conta: botão "Tomei" (categoria própria)
    expect(lembretesDeRemedios([antibiotico()], [{ ...ana, ehProprietario: true }], agora)[0].categoria).toBe('remedio');
    const segundos = lista.filter((l) => l.id.endsWith(':2'));
    expect(segundos.map((l) => l.id)).toEqual(['remedios:r1:2026-12-19T22:00:2', 'remedios:r1:2026-12-20T06:00:2', 'remedios:r1:2026-12-20T14:00:2']);
    expect(segundos[0].quando).toEqual(new Date(2026, 11, 19, 22, 15));
    expect(lista.length).toBeLessThanOrEqual(LIMITE_LEMBRETES_REMEDIOS);
  });

  test('dose marcada não avisa de novo; não começado e de membro arquivado não avisam', () => {
    const marcado = antibiotico({ tomadas: { '2026-12-19T22:00': { em: '2026-12-19T21:50' } } });
    expect(lembretesDeRemedios([marcado], [ana], agora).some((l) => l.id.includes('2026-12-19T22:00'))).toBe(false);
    expect(lembretesDeRemedios([antibiotico({ inicio: null })], [ana], agora)).toEqual([]);
    expect(lembretesDeRemedios([antibiotico()], [{ ...ana, ativo: false }], agora)).toEqual([]);
  });

  test('contínuo: aviso diário por horário; discreto não mostra o nome', () => {
    const r = antibiotico({ continuo: true, dias: null, horarios: ['09:00'], mostrarNome: false, nome: 'Sertralina' });
    const diario = lembretesDeRemedios([r], [ana], agora).find((l) => l.diario);
    expect(diario).toMatchObject({ id: 'remedios:r1:d0900', diario: { hora: 9, minuto: 0 }, titulo: 'Ana: hora do remédio', corpo: 'Dose das 09:00' });
    expect(JSON.stringify(lembretesDeRemedios([r], [ana], agora))).not.toMatch(/Sertralina/);
  });

  test('"Tomei" na notificação: a dose certa', () => {
    expect(chaveDaNotificacao({ chave: '2026-12-19T22:00', hora: '22:00' }, new Date())).toBe('2026-12-19T22:00');
    expect(chaveDaNotificacao({ hora: '09:00' }, new Date(2026, 11, 20, 9, 3))).toBe('2026-12-20T09:00');
  });
});
