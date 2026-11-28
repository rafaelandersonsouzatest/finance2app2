import {
  sexoDaCurva,
  ondeSalvarSexoDaCurva,
  lmsNaIdade,
  valorNoZ,
  zDoValor,
  mesesEntre,
  faixaDaIdade,
  faixasDoIndicador,
  linhasZ,
  temCurva,
  situacaoDoPonto,
  registrosDoMembro,
  serieDoIndicador,
  indicadoresComDados,
  valorDoRegistro,
  textoDoValor,
  textoIdadeNaData,
  comMedicao,
  semMedicao,
  valoresIniciais,
  avisosDaMedicao,
  situacaoDaPressao,
  usaReferenciaDePressao,
  diaComHora,
} from '../crescimento';
import { medicaoParaSalvar, medidasDoMembro, podeTerGestacao, sexoValido } from '../saude';

// Valores conferidos com as tabelas publicadas pela OMS (arredondadas a 1 casa).
const linha = (ind, sexo, meses, z) => Math.round(valorNoZ(lmsNaIdade(ind, sexo, meses), z) * 10) / 10;

describe('curvas da OMS', () => {
  it('batem com as tabelas oficiais (0 a 5 anos, OMS 2006)', () => {
    expect([linha('peso', 'masculino', 0, -2), linha('peso', 'masculino', 0, 0), linha('peso', 'masculino', 0, 2)]).toEqual([2.5, 3.3, 4.4]);
    expect([linha('peso', 'feminino', 12, -2), linha('peso', 'feminino', 12, 0), linha('peso', 'feminino', 12, 2)]).toEqual([7, 8.9, 11.5]);
    expect(linha('altura', 'feminino', 12, 0)).toBe(74);
    expect(linha('cabeca', 'masculino', 0, 0)).toBe(34.5);
    expect(linha('cabeca', 'feminino', 24, 0)).toBe(47.2);
    expect(linha('peso', 'masculino', 1, 0)).toBe(4.5); // mês 1 = dia 30,4 (entre dois dias da tabela)
  });

  it('batem com as tabelas oficiais (5 a 19 anos, OMS 2007) e emendam aos 5 anos', () => {
    expect(linha('altura', 'masculino', 60, 0)).toBe(110);
    expect(linha('altura', 'masculino', 61, 0)).toBe(110.3);
    expect(linha('imc', 'masculino', 120, 0)).toBe(16.4);
    expect(linha('imc', 'feminino', 228, 0)).toBe(21.4);
  });

  it('fora da curva não tem valor (peso depois de 10 anos, cabeça depois de 5)', () => {
    expect(lmsNaIdade('peso', 'masculino', 121)).toBeNull();
    expect(lmsNaIdade('cabeca', 'feminino', 61)).toBeNull();
    expect(lmsNaIdade('peso', 'naoInformar', 10)).toBeNull();
  });

  it('escore-z é o inverso da linha; peso acima de +3 usa o ajuste da OMS', () => {
    const lms = lmsNaIdade('peso', 'feminino', 18);
    expect(zDoValor(lms, valorNoZ(lms, 1.5), 'peso')).toBeCloseTo(1.5, 2);
    expect(zDoValor(lms, valorNoZ(lms, -2.3), 'peso')).toBeCloseTo(-2.3, 2);
    const sd3 = valorNoZ(lms, 3);
    const sd2 = valorNoZ(lms, 2);
    expect(zDoValor(lms, sd3 + (sd3 - sd2), 'peso')).toBeCloseTo(4, 2);
  });

  it('faixas de idade como na Caderneta; linha +1 só no IMC', () => {
    expect(faixaDaIdade('peso', 7).id).toBe('0-2');
    expect(faixaDaIdade('altura', 30).id).toBe('2-5');
    expect(faixaDaIdade('imc', 150).id).toBe('10-19');
    expect(faixasDoIndicador('cabeca').map((f) => f.id)).toEqual(['0-2', '2-5']);
    expect(faixasDoIndicador('peso').map((f) => f.id)).toEqual(['0-2', '2-5', '5-10']);
    expect(linhasZ('imc')).toContain(1);
    expect(linhasZ('peso')).not.toContain(1);
  });

  it('curva só com sexo informado e idade dentro dela', () => {
    expect(temCurva('peso', 'feminino', 30)).toBe(true);
    expect(temCurva('peso', 'naoInformar', 30)).toBe(false);
    expect(temCurva('peso', 'feminino', 130)).toBe(false);
    expect(temCurva('pressao', 'feminino', 30)).toBe(false);
  });

  it('faixa esperada: altura alta não é problema; IMC acima de +1 já fica fora', () => {
    expect(situacaoDoPonto('peso', 1.9)).toBe('dentro');
    expect(situacaoDoPonto('peso', -2.1)).toBe('fora');
    expect(situacaoDoPonto('altura', 2.8)).toBe('dentro');
    expect(situacaoDoPonto('imc', 1.4)).toBe('fora');
  });
});

describe('registros de medidas', () => {
  const itens = [
    { id: 'c1', membroId: 'm1', titulo: 'Pediatra', data: '2026-05-10', medidas: { peso: 9, altura: 75 } },
    { id: 'c2', membroId: 'm1', titulo: 'Retorno', data: '2026-06-01', aAgendar: true, medidas: { peso: 99 } },
    { id: 'c3', membroId: 'm2', titulo: 'Outro', data: '2026-05-10', medidas: { peso: 70 } },
    { id: 'c4', membroId: 'm1', titulo: 'Dentista', data: '2026-07-01' },
  ];
  const ficha = {
    medicoes: [
      { id: 'a1', data: '2026-08-01', hora: '08:00', sinais: { pressaoSistolica: 120, pressaoDiastolica: 80 } },
      { id: 'a2', data: '2026-02-01', medidas: { peso: 8, altura: null }, grau: { od: { esferico: -2.5 }, oe: { esferico: -2 } } },
    ],
  };

  it('junta consultas (com medida, da pessoa, já feitas) e avulsos, do mais recente', () => {
    const r = registrosDoMembro(itens, ficha, 'm1');
    expect(r.map((x) => `${x.origem}:${x.id}`)).toEqual(['avulsa:a1', 'consulta:c1', 'avulsa:a2']);
  });

  it('séries por indicador (IMC só com peso e altura juntos) e abas com dados', () => {
    const r = registrosDoMembro(itens, ficha, 'm1');
    expect(serieDoIndicador(r, 'peso').map((p) => p.valor)).toEqual([8, 9]);
    expect(serieDoIndicador(r, 'imc').map((p) => p.valor)).toEqual([16]);
    expect(serieDoIndicador(r, 'pressao')[0]).toMatchObject({ valor: 120, valor2: 80 });
    expect(indicadoresComDados(r)).toEqual(['peso', 'altura', 'imc', 'pressao', 'grau']);
  });

  it('textos: pressão como se fala, grau com sinal, idade na data', () => {
    expect(textoDoValor('pressao', { valor: 120, valor2: 80 })).toBe('12 por 8');
    expect(textoDoValor('grau', { valor: -2.5, valor2: 0.5 })).toBe('OD -2,50 · OE +0,50');
    expect(textoDoValor('peso', { valor: 12.4 })).toBe('12,4 kg');
    expect(textoDoValor('imc', valorDoRegistro({ medidas: { peso: 20, altura: 110 } }, 'imc'))).toBe('16,5');
    expect(textoIdadeNaData('2025-02-10', '2026-05-12')).toBe('1 ano e 3 meses');
    expect(textoIdadeNaData('2026-05-01', '2026-05-16')).toBe('15 dias');
    expect(textoIdadeNaData('2020-01-01', '2026-01-01')).toBe('6 anos');
    expect(mesesEntre('2026-01-01', '2026-01-01')).toBe(0);
  });

  it('registro avulso: limpa, sem valor não salva; incluir troca pelo id', () => {
    const m = medicaoParaSalvar({ data: '10-02-2025', hora: '9:5', medidas: { peso: '8,2' }, sinais: { glicemia: '' }, grau: null });
    expect(m).toMatchObject({ data: '2025-02-10', hora: null, medidas: { peso: 8.2 }, sinais: null, grau: null, observacao: null });
    expect(m.id).toEqual(expect.any(String));
    expect(medicaoParaSalvar({ data: '10-02-2025', medidas: {}, sinais: {} })).toBeNull();
    const lista = comMedicao([{ id: 'x', data: '2025-01-01' }], m);
    expect(lista.map((i) => i.id)).toEqual([m.id, 'x']);
    expect(comMedicao(lista, { ...m, data: '2024-01-01' }).map((i) => i.id)).toEqual(['x', m.id]);
    expect(semMedicao(lista, 'x')).toHaveLength(1);
    expect(JSON.stringify(m)).not.toContain('undefined');
  });

  it('última medida da Ficha considera os avulsos', () => {
    expect(medidasDoMembro(itens, 'm1', ficha).map((m) => m.data)).toEqual(['2026-05-10', '2026-02-01']);
    expect(medidasDoMembro(itens, 'm1')).toHaveLength(1);
  });
});

describe('roleta das medidas e "Confere?"', () => {
  const crianca = { sexo: 'masculino', nascimento: '2025-01-10', registros: [] };
  const adulto = {
    sexo: 'feminino',
    nascimento: '1990-01-01',
    registros: [
      { id: 'a', data: '2026-10-01', medidas: { peso: 64.2, altura: 165 } },
      { id: 'b', data: '2020-01-01', medidas: { peso: 50, cintura: 70 } },
    ],
  };

  it('abre na medida mais perto da data; sem ela, na mediana da OMS ou num valor de adulto', () => {
    expect(valoresIniciais(adulto, '2026-11-27')).toMatchObject({ peso: 64.2, altura: 165, cintura: 70 });
    expect(valoresIniciais(adulto, '2026-11-27', 'a').peso).toBe(50);
    const bebe = valoresIniciais(crianca, '2025-07-10'); // 6 meses
    expect(bebe.peso).toBeCloseTo(7.9, 1);
    expect(bebe.altura).toBeCloseTo(67.6, 0);
    expect(valoresIniciais(null, '2026-11-27')).toEqual({ peso: 70, altura: 170, perimetroCefalico: 56, cintura: 85 });
    // peso depois dos 10 anos (sem curva): IMC mediano × altura mediana²
    expect(valoresIniciais({ sexo: 'feminino', nascimento: '2012-01-01' }, '2026-01-01').peso).toBeGreaterThan(40);
  });

  it('pergunta "Confere?" com valor muito longe do esperado (vírgula errada)', () => {
    const nova = (medidas, sinais = null) => ({ data: '2026-01-10', medidas, sinais });
    expect(avisosDaMedicao(nova({ peso: 124 }), crianca)).toHaveLength(1);
    expect(avisosDaMedicao(nova({ peso: 12.4 }), crianca)).toEqual([]);
    expect(avisosDaMedicao({ data: '2026-11-27', medidas: { peso: 642 } }, adulto)[0]).toContain('64,2 kg');
    expect(avisosDaMedicao({ data: '2026-11-27', medidas: { peso: 66 } }, adulto)).toEqual([]);
    expect(avisosDaMedicao({ data: '2026-11-27', medidas: { altura: 156 } }, adulto)).toHaveLength(1);
    // editando o próprio registro: não compara com ele mesmo
    expect(avisosDaMedicao({ data: '2026-10-01', medidas: { peso: 64.2 } }, adulto, 'a')).toEqual([]);
  });

  it('criança: altura que diminuiu; sinais fora do possível', () => {
    const comAltura = { ...crianca, registros: [{ id: 'x', data: '2025-12-01', medidas: { altura: 80 } }] };
    expect(avisosDaMedicao({ data: '2026-01-10', medidas: { altura: 76 } }, comAltura)[0]).toContain('diminuiu');
    expect(avisosDaMedicao({ data: '2026-11-27', sinais: { pressaoSistolica: 80, pressaoDiastolica: 120 } }, adulto)[0]).toContain(
      'menor que a mínima'
    );
    expect(avisosDaMedicao({ data: '2026-11-27', sinais: { pressaoSistolica: 120, pressaoDiastolica: 80 } }, adulto)).toEqual([]);
    expect(avisosDaMedicao({ data: '2026-11-27', sinais: { glicemia: 950 } }, adulto)).toHaveLength(1);
    expect(avisosDaMedicao({ data: '2026-11-27', sinais: { saturacao: 98 } }, adulto)).toEqual([]);
  });
});

describe('pressão: referência de adulto (Diretrizes Brasileiras 2020)', () => {
  it('normal até 12 por 8; vale a pior das duas', () => {
    expect(situacaoDaPressao(120, 80)).toBe('dentro');
    expect(situacaoDaPressao(90, 60)).toBe('dentro'); // baixa: sem alerta
    expect(situacaoDaPressao(130, 80)).toBe('umPoucoAcima');
    expect(situacaoDaPressao(118, 85)).toBe('umPoucoAcima');
    expect(situacaoDaPressao(140, 70)).toBe('acima');
    expect(situacaoDaPressao(125, 95)).toBe('acima');
    expect(situacaoDaPressao(null, 82)).toBe('umPoucoAcima');
    expect(situacaoDaPressao(null, null)).toBeNull();
  });

  it('só a partir de 18 anos (sem nascimento conta como adulto)', () => {
    expect(usaReferenciaDePressao(215)).toBe(false);
    expect(usaReferenciaDePressao(216)).toBe(true);
    expect(usaReferenciaDePressao(null)).toBe(true);
  });

  it('manhã e noite do mesmo dia ficam em lugares diferentes no gráfico', () => {
    const manha = diaComHora('2026-11-27', '08:00');
    const noite = diaComHora('2026-11-27', '20:00');
    expect(noite - manha).toBeCloseTo(0.5, 5);
    expect(diaComHora('2026-11-27', null) - diaComHora('2026-11-27', '00:00')).toBeCloseTo(0.5, 5);
    expect(diaComHora('2026-11-28', '00:00') - diaComHora('2026-11-27', '00:00')).toBeCloseTo(1, 5);
  });
});

describe('sexo', () => {
  it('gestação não aparece para o sexo masculino; valida o valor', () => {
    expect(podeTerGestacao('1990-01-01', '2026-11-27', 'masculino')).toBe(false);
    expect(podeTerGestacao('1990-01-01', '2026-11-27', 'naoInformar')).toBe(true);
    expect(podeTerGestacao('1990-01-01', '2026-11-27')).toBe(true);
    expect(sexoValido('feminino')).toBe('feminino');
    expect(sexoValido('x')).toBeNull();
  });
});

describe('qual curva usar (1.20.3)', () => {
  it('cadastro primeiro; "prefiro não informar" usa a escolha dos gráficos; sem nada, pergunta', () => {
    expect(sexoDaCurva({ sexo: 'feminino' }, { sexoCurva: 'masculino' })).toEqual({ sexo: 'feminino', soNosGraficos: false });
    expect(sexoDaCurva({ sexo: 'naoInformar' }, { sexoCurva: 'masculino' })).toEqual({ sexo: 'masculino', soNosGraficos: true });
    expect(sexoDaCurva({ sexo: 'naoInformar' }, null)).toEqual({ sexo: null, soNosGraficos: false });
    expect(sexoDaCurva({ sexo: null }, { sexoCurva: 'feminino' })).toEqual({ sexo: null, soNosGraficos: false });
  });

  it('a escolha vai para o cadastro, menos de quem preferiu não informar', () => {
    expect(ondeSalvarSexoDaCurva({ sexo: null })).toBe('membro');
    expect(ondeSalvarSexoDaCurva({})).toBe('membro');
    expect(ondeSalvarSexoDaCurva({ sexo: 'naoInformar' })).toBe('ficha');
  });
});
