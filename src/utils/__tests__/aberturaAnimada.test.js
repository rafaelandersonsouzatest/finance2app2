import { quadrosDaAbertura, MODULOS_ICONE, LADO_ICONE } from '../aberturaAnimada';

// Abertura animada (1.20.21). A prévia mostrou que um erro de conta faz os
// módulos sumirem no fim, por isso os testes rodam muitas misturas.
const TELAS = [
  [360, 640],
  [411, 914],
  [393, 852],
  [800, 1280],
];
const ultimo = (p) => p.quadros.slice(-4);
const centro = (m, [W, H]) => [W / 2 + (m.x - 512) * (220 / 1024), H / 2 + (m.y - 512) * (220 / 1024)];
const mesmoGiro = (a, b) => {
  const q = Math.PI / 2;
  const d = (((a - b) % q) + q) % q;
  return Math.min(d, q - d) < 0.01;
};

describe('abertura animada (1.20.21)', () => {
  it('a mesma semente dá a mesma animação', () => {
    const a = quadrosDaAbertura({ largura: 411, altura: 914, semente: 42, quadros: 30 });
    const b = quadrosDaAbertura({ largura: 411, altura: 914, semente: 42, quadros: 30 });
    expect(a).toEqual(b);
  });

  it('em qualquer mistura, termina no desenho do ícone: 1 peça por cor, no lugar, no tamanho e no giro', () => {
    for (const tela of TELAS) {
      for (let semente = 1; semente <= 25; semente++) {
        const r = quadrosDaAbertura({ largura: tela[0], altura: tela[1], semente: semente * 7919, quadros: 60 });
        expect(r).not.toBeNull();
        const visiveis = r.pecas.filter((p) => ultimo(p)[3] > 0);
        expect(visiveis.map((p) => p.modulo).sort()).toEqual([0, 1, 2, 3]);
        visiveis.forEach((p) => {
          const m = MODULOS_ICONE[p.modulo];
          const [x, y, giro, escala] = ultimo(p);
          const [cx, cy] = centro(m, tela);
          expect(Math.abs(x - cx)).toBeLessThan(0.5);
          expect(Math.abs(y - cy)).toBeLessThan(0.5);
          expect(Math.abs(escala - 1)).toBeLessThan(0.01);
          if (!m.circulo) expect(mesmoGiro(giro, m.angulo)).toBe(true);
        });
        // o anel do encaixe já sumiu no último quadro
        r.aneis.forEach((a) => expect(a.quadros.slice(-1)[0]).toBe(0));
      }
    }
  });

  it('começa com 40 pedaços misturados (10 de cada cor) e todos aparecem', () => {
    const r = quadrosDaAbertura({ largura: 411, altura: 914, semente: 3, quadros: 60 });
    expect(r.pecas).toHaveLength(40);
    r.pecas.forEach((p) => {
      const escalas = p.quadros.filter((_, i) => i % 4 === 3);
      expect(escalas[0]).toBe(0); // nasce depois do primeiro quadro (pulinho)
      expect(Math.max(...escalas)).toBeGreaterThan(0);
    });
    expect(LADO_ICONE).toBeCloseTo(51.5625);
  });

  it('o giro não pula entre quadros (sem rodopio de um quadro para o outro)', () => {
    const r = quadrosDaAbertura({ largura: 411, altura: 914, semente: 11, quadros: 150 });
    r.pecas
      .filter((p) => !p.circulo)
      .forEach((p) => {
        for (let k = 1; k < 150; k++) {
          expect(Math.abs(p.quadros[k * 4 + 2] - p.quadros[(k - 1) * 4 + 2])).toBeLessThanOrEqual(Math.PI / 4 + 1e-6);
        }
      });
  });
});
