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
  comMarca,
  horarioMaisPerto,
  dadosDoComeco,
  remediosDaConsulta,
  remediosDaFichaAntiga,
  remedioParaSalvar,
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
    expect(fimDoTratamento(r)).toEqual(new Date(2026, 11, 26, 14, 0));
    expect(textoDuracao(r)).toBe('Até 26/12');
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

describe('remédios: "Comecei"', () => {
  const novo = antibiotico({ inicio: null, intervalo: 12, horarios: ['09:00', '21:00'] });

  test('hora que bate (até 30 min): marca a dose prevista e mantém os horários', () => {
    expect(horarioMaisPerto(novo.horarios, '09:20')).toBe('09:00');
    const d = dadosDoComeco(novo, new Date(2026, 11, 19, 9, 20), false);
    expect(d).toEqual({
      inicio: '2026-12-19T09:00',
      horarios: ['09:00', '21:00'],
      tomadas: { '2026-12-19T09:00': { em: '2026-12-19T09:20' } },
    });
  });

  test('hora que não bate: seguir a partir dela ou manter', () => {
    expect(horarioMaisPerto(novo.horarios, '14:10')).toBe(null);
    const seguir = dadosDoComeco(novo, new Date(2026, 11, 19, 14, 10), true);
    expect(seguir.horarios).toEqual(['02:10', '14:10']);
    expect(seguir.tomadas).toEqual({ '2026-12-19T14:10': { em: '2026-12-19T14:10' } });
    const manter = dadosDoComeco(novo, new Date(2026, 11, 19, 14, 10), false);
    expect(manter).toEqual({ inicio: '2026-12-19T14:10', horarios: ['09:00', '21:00'], tomadas: {} });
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
      continuo: false,
      dias: 3,
      mostrarNome: false,
    });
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
