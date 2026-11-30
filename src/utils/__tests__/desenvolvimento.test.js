import { FAIXAS_MARCOS, IDADE_FINAL_MARCOS } from '../../data/marcosDesenvolvimento';
import {
  idadeParaMarcos,
  mostraDesenvolvimento,
  fasesDosMarcos,
  resumoDesenvolvimento,
  registroDoMarco,
  rotuloDaFaixa,
  textoMeses,
} from '../desenvolvimento';

const HOJE = '2026-11-30';

describe('marcos da caderneta (dados)', () => {
  it('17 fases seguidas do nascimento aos 6 anos, 4 marcos cada, ids sem repetir', () => {
    expect(FAIXAS_MARCOS).toHaveLength(17);
    expect(FAIXAS_MARCOS[0].de).toBe(0);
    expect(FAIXAS_MARCOS[FAIXAS_MARCOS.length - 1].ate).toBe(IDADE_FINAL_MARCOS);
    FAIXAS_MARCOS.forEach((f, i) => {
      if (i > 0) expect(f.de).toBe(FAIXAS_MARCOS[i - 1].ate);
      expect(f.marcos).toHaveLength(4);
      f.marcos.forEach((m) => {
        expect(m.nome.length).toBeGreaterThan(3);
        expect(m.como.length).toBeGreaterThan(10);
      });
    });
    const ids = FAIXAS_MARCOS.flatMap((f) => f.marcos.map((m) => m.id));
    expect(new Set(ids).size).toBe(68);
  });

  it('nomes das fases', () => {
    expect(FAIXAS_MARCOS.map(rotuloDaFaixa).slice(0, 7)).toEqual([
      'Até 1 mês',
      '1 a 2 meses',
      '2 a 4 meses',
      '4 a 6 meses',
      '6 a 9 meses',
      '9 meses a 1 ano',
      '1 ano a 1 ano e 3 meses',
    ]);
    expect(rotuloDaFaixa({ de: 18, ate: 24 })).toBe('1 ano e meio a 2 anos');
    expect(rotuloDaFaixa({ de: 66, ate: 72 })).toBe('5 anos e meio a 6 anos');
    expect(textoMeses(1)).toBe('1 mês');
    expect(textoMeses(40)).toBe('3 anos e 4 meses');
  });
});

describe('idade para os marcos', () => {
  it('a termo: idade de verdade', () => {
    const i = idadeParaMarcos('2023-11-30', HOJE, { semanas: 39, dias: 3 });
    expect(i.corrigida).toBe(false);
    expect(Math.round(i.meses)).toBe(36);
    expect(idadeParaMarcos('2023-11-30', HOJE, null).corrigida).toBe(false);
    expect(idadeParaMarcos(null, HOJE, null)).toBeNull();
  });

  it('prematuro: tira o que faltou para 40 semanas, até 2 anos (3 se < 28 semanas)', () => {
    const i = idadeParaMarcos('2026-05-30', HOJE, { semanas: 32, dias: 0 }); // 6 meses, faltaram 8 semanas
    expect(i.corrigida).toBe(true);
    expect(i.semanasQueFaltaram).toBe(8);
    expect(i.meses).toBeGreaterThan(4);
    expect(i.meses).toBeLessThan(4.3);
    expect(idadeParaMarcos('2024-05-30', HOJE, { semanas: 32 }).corrigida).toBe(false); // 2 anos e meio
    expect(idadeParaMarcos('2024-05-30', HOJE, { semanas: 26 }).corrigida).toBe(true);
  });
});

describe('fases e avisos', () => {
  it('fase de agora, passadas e futuras', () => {
    const fases = fasesDosMarcos({}, 3);
    expect(fases.filter((f) => f.fase === 'passada')).toHaveLength(2);
    expect(fases.find((f) => f.fase === 'atual').rotulo).toBe('2 a 4 meses');
    expect(fases[fases.length - 1].fase).toBe('futura');
  });

  it('"Ainda não" só pede atenção depois que a fase passou; sem marcar, não', () => {
    const marcos = { observaRosto: { estado: 'naoFaz', data: null }, reageSom: null, sorri: { estado: 'faz', data: '2026-01-10' } };
    const atencao = fasesDosMarcos(marcos, 3)
      .flatMap((f) => f.marcos)
      .filter((m) => m.atencao)
      .map((m) => m.id);
    expect(atencao).toEqual(['observaRosto']);
    expect(fasesDosMarcos(marcos, 0.5).flatMap((f) => f.marcos).some((m) => m.atencao)).toBe(false);
    expect(fasesDosMarcos(marcos, 3)[1].feitos).toBe(1);
  });

  it('resumo: atenção primeiro; senão, quantos faltam na fase de agora', () => {
    const nasc = '2026-08-30'; // 3 meses
    expect(resumoDesenvolvimento({}, nasc, HOJE)).toBe('4 marcos para observar');
    expect(resumoDesenvolvimento({ marcos: { respondeContato: { estado: 'faz' } } }, nasc, HOJE)).toBe('3 marcos para observar');
    expect(resumoDesenvolvimento({ marcos: { postura: { estado: 'naoFaz' } } }, nasc, HOJE)).toBe('1 marco para falar com o pediatra');
    const todos = Object.fromEntries(FAIXAS_MARCOS[2].marcos.map((m) => [m.id, { estado: 'faz' }]));
    expect(resumoDesenvolvimento({ marcos: todos }, nasc, HOJE)).toBe('Marcos desta fase: todos ✓');
  });

  it('aparece até 6 anos; depois, só se já tem marcos (até 10)', () => {
    expect(mostraDesenvolvimento('2023-11-30', HOJE, null)).toBe(true);
    expect(mostraDesenvolvimento('2019-11-30', HOJE, null)).toBe(false);
    expect(mostraDesenvolvimento('2019-11-30', HOJE, { marcos: { postura: { estado: 'faz' } } })).toBe(true);
    expect(mostraDesenvolvimento('2019-11-30', HOJE, { marcos: { postura: null } })).toBe(false);
    expect(mostraDesenvolvimento('1990-01-01', HOJE, { marcos: { postura: { estado: 'faz' } } })).toBe(false);
    expect(resumoDesenvolvimento(null, '1990-01-01', HOJE)).toBeNull();
  });

  it('o que gravar: data só no "Já faz"; sem estado, desmarca', () => {
    expect(registroDoMarco('faz', '2024-02-01')).toEqual({ estado: 'faz', data: '2024-02-01' });
    expect(registroDoMarco('faz', null)).toEqual({ estado: 'faz', data: null });
    expect(registroDoMarco('naoFaz', '2024-02-01')).toEqual({ estado: 'naoFaz', data: null });
    expect(registroDoMarco(null)).toBeNull();
  });
});
