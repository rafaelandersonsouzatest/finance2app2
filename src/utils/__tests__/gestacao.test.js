import {
  dppDaDum,
  dumDaDpp,
  idadeGestacional,
  textoIdade,
  trimestreDaSemana,
  diasParaODpp,
  dppDoUltrassom,
  sugestaoDoUltrassom,
  pesoMedianoHadlock,
  percentilDoPeso,
  pesoNoPercentil,
  fraseDoPercentil,
  imcDe,
  categoriaDoImc,
  faixaDeGanho,
  situacaoDoGanho,
  temFaixaDeGanho,
  pontosDeGanho,
  situacaoDaPressaoNaGestacao,
  consultasFeitas,
  examesDoTrimestre,
  examesQueFaltam,
  periodoDoTrimestre,
  gestacaoParaMigrar,
  gestacaoAtivaDoMembro,
  dadosDoNascimento,
  resumoDasContracoes,
  intervalosDasContracoes,
  contatoValido,
  telefoneParaLigar,
  resumoDaGestacao,
  itensParaAgendar,
} from '../gestacao';
import { SEMANAS, SEMANA_MINIMA, SEMANA_MAXIMA, semanaDaTabela } from '../../data/gestacaoSemanas';
import { TEMAS_GUIA, temaDoGuia } from '../../data/gestacaoGuia';
import { EXAMES_POR_TRIMESTRE, OMS_PFE } from '../../data/gestacaoReferencias';
import { exameDoId } from '../saude';

const DPP = '2027-03-16'; // DUM 09/06/2026
const G = { id: 'g1', membroId: 'm1', dpp: DPP, ativa: true };

describe('semana e dias da gestação', () => {
  it('DUM + 280 dias e o caminho de volta', () => {
    expect(dppDaDum('2026-06-09')).toBe(DPP);
    expect(dumDaDpp(DPP)).toBe('2026-06-09');
    expect(dppDaDum('2027-12-31')).toBe('2028-10-06'); // atravessa ano e fevereiro bissexto
  });

  it('idade gestacional, texto, trimestre e dias que faltam', () => {
    expect(idadeGestacional(DPP, '2026-11-27')).toEqual({ semanas: 24, dias: 3, total: 171 });
    expect(textoIdade({ semanas: 24, dias: 3 })).toBe('24 semanas e 3 dias');
    expect(textoIdade({ semanas: 1, dias: 1 })).toBe('1 semana e 1 dia');
    expect(textoIdade({ semanas: 12, dias: 0 })).toBe('12 semanas');
    expect(diasParaODpp(DPP, '2026-11-27')).toBe(109);
    expect(diasParaODpp(DPP, '2027-03-20')).toBe(-4);
    expect([13, 14, 27, 28, 41].map(trimestreDaSemana)).toEqual([1, 2, 2, 3, 3]);
  });

  it('antes de 4 e depois de 42 semanas: a tela mostra o limite da tabela', () => {
    const cedo = resumoDaGestacao(G, '2026-06-20'); // 1s4d
    expect(cedo.ig.semanas).toBe(1);
    expect(cedo.semana.semana).toBe(SEMANA_MINIMA);
    const tarde = resumoDaGestacao(G, '2027-04-10'); // 43s4d
    expect(tarde.semana.semana).toBe(SEMANA_MAXIMA);
    expect(tarde.passouDoFim).toBe(true);
    expect(tarde.progresso).toBe(1);
  });
});

describe('data provável pelo ultrassom', () => {
  it('IG do laudo no dia do exame → data provável', () => {
    expect(dppDoUltrassom('2026-08-01', 56)).toBe('2027-03-13');
  });

  it('sugere trocar só quando passa do limite da fase', () => {
    expect(sugestaoDoUltrassom(DPP, '2026-08-01', 56)).toBeNull(); // 3 dias, limite 5
    expect(sugestaoDoUltrassom(DPP, '2026-08-01', 47)).toEqual({ dpp: '2027-03-22', diferenca: 6, limite: 5 });
    expect(sugestaoDoUltrassom(DPP, '2026-12-01', 163)).toBeNull(); // 12 dias, limite 14 (22–27 sem)
    expect(sugestaoDoUltrassom(DPP, '2026-12-01', 160)).toMatchObject({ diferenca: 15, limite: 14 });
    expect(sugestaoDoUltrassom(DPP, '2026-12-01', 0)).toBeNull();
  });
});

describe('peso estimado do bebê (Hadlock 1991)', () => {
  it('a mediana bate com a tabela publicada (percentil 50)', () => {
    const tabela = { 20: 331, 24: 670, 28: 1210, 32: 1953, 36: 2813, 40: 3619 };
    Object.entries(tabela).forEach(([s, g]) => expect(Math.abs(pesoMedianoHadlock(Number(s)) - g)).toBeLessThan(g * 0.01));
    expect(pesoMedianoHadlock(8)).toBeNull();
  });

  it('percentil e frase: abaixo de 10, entre 10 e 90, acima de 90', () => {
    const ig = 24 * 7 + 3;
    expect(percentilDoPeso(700, ig)).toBe(42);
    expect(percentilDoPeso(pesoMedianoHadlock(28), 28 * 7)).toBe(50);
    const baixo = percentilDoPeso(pesoNoPercentil(30, 10) * 0.95, 30 * 7);
    const alto = percentilDoPeso(pesoNoPercentil(30, 90) * 1.05, 30 * 7);
    expect(baixo).toBeLessThan(10);
    expect(alto).toBeGreaterThan(90);
    expect(fraseDoPercentil(baixo)).toContain('abaixo');
    expect(fraseDoPercentil(alto)).toContain('acima');
    expect(fraseDoPercentil(42)).toContain('faixa mais comum');
    expect(percentilDoPeso(0, ig)).toBeNull();
  });
});

describe('peso estimado do bebê (OMS 2017)', () => {
  it('tabela transcrita: semanas 14 a 40, crescente nas linhas e nas colunas', () => {
    const semanas = Object.keys(OMS_PFE).map(Number);
    expect(semanas).toEqual(Array.from({ length: 27 }, (_, i) => i + 14));
    semanas.forEach((s) => {
      OMS_PFE[s].forEach((v, i) => {
        if (i) expect(v).toBeGreaterThan(OMS_PFE[s][i - 1]);
        if (s > 14) expect(v).toBeGreaterThan(OMS_PFE[s - 1][i]);
      });
    });
  });

  it('percentil na semana exata bate com a coluna da tabela', () => {
    expect(percentilDoPeso(665, 24 * 7, 'oms')).toBe(50);
    expect(percentilDoPeso(576, 24 * 7, 'oms')).toBe(10);
    expect(percentilDoPeso(4135, 40 * 7, 'oms')).toBe(90);
    expect(percentilDoPeso(700, 24 * 7 + 3, 'oms')).toBe(43); // mediana em 24s3d ≈ 713 g: entre colunas e semanas
    expect(percentilDoPeso(400, 24 * 7, 'oms')).toBe(1); // abaixo da tabela: limite
    expect(percentilDoPeso(500, 13 * 7, 'oms')).toBeNull(); // fora das semanas da OMS
  });

  it('linhas do gráfico: percentis 10, 50 e 90 (interpolados entre semanas)', () => {
    expect(pesoNoPercentil(24, 50, 'oms')).toBe(665);
    expect(pesoNoPercentil(24.5, 10, 'oms')).toBeCloseTo((576 + 673) / 2, 5);
    expect(pesoNoPercentil(41, 50, 'oms')).toBeNull();
  });
});

describe('ganho de peso da gestante', () => {
  it('IMC e categoria (as 4)', () => {
    expect(imcDe(62, 164)).toBe(23.1);
    expect(['baixo', 'adequado', 'sobrepeso', 'obesidade']).toEqual([18.4, 23, 25, 30].map((i) => categoriaDoImc(i).id));
    expect(imcDe(0, 164)).toBeNull();
  });

  it('faixa nos pontos oficiais e no meio do caminho', () => {
    const adequado = categoriaDoImc(23);
    expect(faixaDeGanho(adequado, 13)).toEqual([-1.8, 0.7]);
    expect(faixaDeGanho(adequado, 27)).toEqual([3.1, 6.3]);
    expect(faixaDeGanho(adequado, 40)).toEqual([8, 12]);
    expect(faixaDeGanho(adequado, 20)).toEqual([0.65, 3.5]);
    expect(faixaDeGanho(categoriaDoImc(32), 40)).toEqual([5, 7.2]);
  });

  it('dentro, abaixo ou acima', () => {
    const adequado = categoriaDoImc(23);
    expect(situacaoDoGanho(adequado, 24, 5)).toBe('dentro');
    expect(situacaoDoGanho(adequado, 27, 2)).toBe('abaixo');
    expect(situacaoDoGanho(adequado, 40, 13)).toBe('acima');
    expect(situacaoDoGanho(null, 40, 13)).toBeNull();
  });

  it('sem faixa para adolescente e gêmeos', () => {
    expect(temFaixaDeGanho(30)).toBe(true);
    expect(temFaixaDeGanho(null)).toBe(true);
    expect(temFaixaDeGanho(16)).toBe(false);
    expect(temFaixaDeGanho(30, true)).toBe(false);
  });

  it('pontos do gráfico: só pesos da gestação, ganho em relação ao peso de antes', () => {
    const registros = [
      { id: 'a', data: '2026-05-01', medidas: { peso: 61 } }, // antes da gestação
      { id: 'b', data: '2026-09-01', medidas: { peso: 62.5 } },
      { id: 'c', data: '2026-11-24', medidas: { peso: 67 } },
      { id: 'd', data: '2026-11-25', sinais: { pressaoSistolica: 110 } },
    ];
    const pontos = pontosDeGanho(registros, G, 62);
    expect(pontos.map((p) => [p.id, p.ganho])).toEqual([['b', 0.5], ['c', 5]]);
    expect(pontos[0].semana).toBeCloseTo(12, 5);
    expect(pontosDeGanho(registros, G, null)).toEqual([]);
  });
});

describe('pressão na gestação', () => {
  it('14 por 9 avisa; 16 por 11 procura atendimento já', () => {
    expect(situacaoDaPressaoNaGestacao(139, 89)).toBe('normal');
    expect(situacaoDaPressaoNaGestacao(140, 80)).toBe('alta');
    expect(situacaoDaPressaoNaGestacao(120, 90)).toBe('alta');
    expect(situacaoDaPressaoNaGestacao(160, 100)).toBe('urgente');
    expect(situacaoDaPressaoNaGestacao(150, 110)).toBe('urgente');
    expect(situacaoDaPressaoNaGestacao(null, null)).toBeNull();
  });
});

describe('consultas e exames do pré-natal', () => {
  const consulta = (id, data, extra = {}) => ({ id, membroId: 'm1', tipo: 'consulta', preNatal: true, gestacaoId: 'g1', data, ...extra });

  it('consultas feitas: as que foi e as passadas sem resposta', () => {
    const itens = [
      consulta('a', '2026-08-01', { comparecimento: 'foi' }),
      consulta('b', '2026-09-01'),
      consulta('c', '2026-10-01', { comparecimento: 'naoFoi' }),
      consulta('d', '2026-12-08'),
      consulta('e', '2026-10-15', { gestacaoId: 'outra' }),
      { ...consulta('f', '2026-10-20'), preNatal: false },
    ];
    expect(consultasFeitas(itens, G, '2026-11-27')).toBe(2);
  });

  it('período de cada trimestre', () => {
    expect(periodoDoTrimestre(G, 1)).toEqual({ de: '2026-06-09', ate: '2026-09-14' });
    expect(periodoDoTrimestre(G, 2).de).toBe('2026-09-15');
  });

  it('exames do trimestre: feito, agendado, a agendar, falta; "médico pode pedir" não é pendência', () => {
    const exame = (exames, data, extra = {}) => ({ membroId: 'm1', tipo: 'exame', exames: exames.map((e) => ({ exame: e })), data, ...extra });
    const itens = [
      exame(['hemograma', 'glicemiaJejum'], '2026-07-10', { comparecimento: 'foi' }),
      exame(['sifilis'], '2026-07-20', { comparecimento: 'naoFoi' }),
      exame(['hiv'], null, { aAgendar: true, gestacaoId: 'g1' }),
      exame(['urina1'], '2026-05-01', { comparecimento: 'foi' }), // antes da gestação
      { ...exame(['toxoplasmose'], '2026-07-01'), membroId: 'outra' },
    ];
    const lista = examesDoTrimestre(itens, G, 1, '2026-11-27', 'O+');
    const estado = (e) => lista.find((x) => x.exame === e)?.estado;
    expect(estado('hemograma')).toBe('feito');
    expect(estado('glicemiaJejum')).toBe('feito');
    expect(estado('sifilis')).toBe('falta');
    expect(estado('hiv')).toBe('aAgendar');
    expect(estado('urina1')).toBe('falta');
    expect(estado('toxoplasmose')).toBe('falta');
    expect(estado('coombs')).toBeUndefined(); // Rh positivo
    expect(lista.find((x) => x.exame === 'tsh')).toMatchObject({ grupo: 'podePedir', estado: 'falta' });
    expect(examesQueFaltam(lista).some((x) => x.exame === 'tsh')).toBe(false);
    expect(examesQueFaltam(lista).some((x) => x.exame === 'sifilis')).toBe(true);
    // Rh negativo ou sem tipo sanguíneo: entra o Coombs
    expect(examesDoTrimestre(itens, G, 1, '2026-11-27', 'A-').some((x) => x.exame === 'coombs')).toBe(true);
    expect(examesDoTrimestre(itens, G, 1, '2026-11-27', null).some((x) => x.exame === 'coombs')).toBe(true);
    // agendado (futuro) no período do 3º trimestre
    const agendado = examesDoTrimestre([exame(['hemograma'], '2027-01-20')], G, 3, '2026-11-27', 'O+');
    expect(agendado.find((x) => x.exame === 'hemograma').estado).toBe('agendado');
  });

  it('agendar os que faltam: laboratório num item só, os outros um cada', () => {
    const criar = itensParaAgendar(G, [
      { exame: 'sifilis', nome: 'Sífilis (VDRL)' },
      { exame: 'urina1', nome: 'Urina tipo 1 (EAS)' },
      { exame: 'usObstetrico', nome: 'Ultrassom obstétrico' },
    ]);
    expect(criar).toHaveLength(2);
    expect(criar[0]).toMatchObject({ membroId: 'm1', tipo: 'exame', aAgendar: true, preNatal: true, gestacaoId: 'g1', titulo: 'Exames de laboratório' });
    expect(criar[0].exames.map((e) => e.exame)).toEqual(['sifilis', 'urina1']);
    expect(criar[1]).toMatchObject({ titulo: 'Ultrassom obstétrico' });
    expect(JSON.stringify(criar)).not.toContain('undefined');
  });

  it('todo exame dos pacotes existe na lista de exames', () => {
    Object.values(EXAMES_POR_TRIMESTRE).forEach(({ rotina, podePedir }) =>
      [...rotina, ...podePedir].forEach((d) => expect(exameDoId(typeof d === 'string' ? d : d.exame)).not.toBeNull())
    );
  });
});

describe('gestação da Ficha (1.19.0) → coleção', () => {
  const ficha = { gestacao: { id: 'abc', dpp: DPP, ativa: true, inicio: '2026-07-01', encerradaEm: null } };

  it('copia mantendo o id; não duplica', () => {
    const m = gestacaoParaMigrar(ficha, [], 'm1');
    expect(m.id).toBe('abc');
    expect(m.dados).toMatchObject({ membroId: 'm1', dpp: DPP, dppPor: 'informada', ativa: true, inicio: '2026-07-01', ultrassons: [] });
    expect(JSON.stringify(m.dados)).not.toContain('undefined');
    expect(gestacaoParaMigrar(ficha, [{ id: 'abc' }], 'm1')).toBeNull();
    expect(gestacaoParaMigrar({}, [], 'm1')).toBeNull();
    const encerrada = gestacaoParaMigrar({ gestacao: { ...ficha.gestacao, ativa: false, encerradaEm: '2026-10-01' } }, [], 'm1');
    expect(encerrada.dados).toMatchObject({ ativa: false, desfecho: 'encerrada', encerradaEm: '2026-10-01' });
  });

  it('gestação ativa: a da coleção manda; a da ficha só enquanto não foi copiada', () => {
    expect(gestacaoAtivaDoMembro([], ficha, 'm1')).toMatchObject({ id: 'abc', membroId: 'm1' });
    expect(gestacaoAtivaDoMembro([{ id: 'abc', membroId: 'm1', ativa: false }], ficha, 'm1')).toBeNull();
    expect(gestacaoAtivaDoMembro([{ id: 'x', membroId: 'm1', ativa: true, dpp: DPP }, { id: 'abc', membroId: 'm1', ativa: true }], ficha, 'm1').id).toBe('x');
    expect(gestacaoAtivaDoMembro([], null, 'm1')).toBeNull();
  });
});

describe('nascimento', () => {
  it('monta o membro e a primeira medida', () => {
    const r = dadosDoNascimento({ nome: ' Laura ', data: '2027-03-12', hora: '06:40', sexo: 'feminino', peso: '3.25', comprimento: '49', cabeca: '34', tipoParto: 'normal' });
    expect(r.membro).toEqual({ nome: 'Laura', dataNascimento: '2027-03-12', sexo: 'feminino' });
    expect(r.medicao).toEqual({ id: 'nasc-2027-03-12', data: '2027-03-12', hora: '06:40', medidas: { peso: 3.25, altura: 49, perimetroCefalico: 34 } });
    expect(r.parto).toBe('normal');
    const semMedidas = dadosDoNascimento({ nome: 'Leo', data: '2027-03-12', sexo: 'naoSei' });
    expect(semMedidas.medicao).toBeNull();
    expect(semMedidas.membro.sexo).toBeNull();
  });
});

describe('contrações e contatos', () => {
  it('resumo da última hora: duração e intervalo médios', () => {
    const c = (id, inicio, seg) => ({ id, inicio: `2027-03-10T${inicio}:00.000Z`, fim: new Date(Date.parse(`2027-03-10T${inicio}:00.000Z`) + seg * 1000).toISOString() });
    const lista = [c('1', '13:00', 40), c('2', '14:19', 55), c('3', '14:26', 51), c('4', '14:32', 58)];
    const agora = Date.parse('2027-03-10T14:40:00.000Z');
    expect(resumoDasContracoes(lista, agora)).toEqual({ quantidade: 3, duracaoMedia: 55, intervaloMedio: 6.5 });
    expect(resumoDasContracoes([], agora)).toBeNull();
    const comIntervalo = intervalosDasContracoes(lista);
    expect(comIntervalo.map((x) => x.intervalo)).toEqual([6, 7, 79, null]);
    expect(comIntervalo[0].duracao).toBe(58);
  });

  it('contato de emergência', () => {
    expect(telefoneParaLigar('(31) 99999-1234')).toBe('31999991234');
    expect(contatoValido({ nome: 'Rafael', telefone: '(31) 99999-1234' })).toBe(true);
    expect(contatoValido({ nome: ' ', telefone: '999' })).toBe(false);
  });
});

describe('tabela e textos das semanas', () => {
  it('todas as semanas de 4 a 42, sem nada vazio', () => {
    expect(SEMANAS.map((s) => s.semana)).toEqual(Array.from({ length: 39 }, (_, i) => i + 4));
    SEMANAS.forEach((s) => {
      ['comparacao', 'bebe', 'corpo', 'dica'].forEach((campo) => expect(s[campo]).toMatch(/\S{3}/));
      if (s.tema) expect(temaDoGuia(s.tema)).not.toBeNull();
    });
    expect(semanaDaTabela(24).comparacao).toBe('uma couve-flor pequena');
    expect(semanaDaTabela(2).semana).toBe(4);
  });

  it('temas de Dúvidas e dicas completos', () => {
    expect(TEMAS_GUIA).toHaveLength(10);
    TEMAS_GUIA.forEach((t) => {
      expect(t.secoes.length).toBeGreaterThan(0);
      t.secoes.forEach((s) => expect(s.itens.length).toBeGreaterThan(0));
      expect(t.fonte).toContain('Caderneta');
    });
  });
});
