// Abertura animada (1.20.21, pedido do usuário). É a versão "F · Debate em
// ondas" da prévia, guardada em docs/previas/abertura-organize-u.html.
// As 4 formas do ícone começam em pedaços espalhados pela tela. Cada cor é um
// módulo do app, uma área da vida:
// - cores diferentes se repelem e trombam;
// - os pedaços da mesma cor se fundem quando se encontram, uma cor de cada vez
//   (azul, verde, roxo, laranja);
// - formados os 4 módulos, eles ainda se empurram no meio da tela e por fim
//   encaixam no desenho do ícone (a laranja inclina por último).
//
// Este arquivo só faz conta (sem React). Ele simula tudo de uma vez e devolve
// os quadros prontos de cada peça. O componente (AberturaAnimada.js) só passa
// de um quadro para o outro.

// Mesmo tamanho do ícone na abertura nativa (app.config.js: imageWidth 220 da
// imagem de 1024): cada forma tem 240 de 1024.
const ESCALA = 220 / 1024;
export const LADO_ICONE = 240 * ESCALA;

// Formas do ícone (coordenadas da imagem de 1024), na ordem das ondas.
export const MODULOS_ICONE = [
  { id: 'azul', circulo: false, x: 360, y: 360, angulo: 0 },
  { id: 'verde', circulo: true, x: 664, y: 360, angulo: 0 },
  { id: 'roxo', circulo: false, x: 360, y: 664, angulo: 0 },
  { id: 'laranja', circulo: false, x: 683, y: 643, angulo: (13.5 * Math.PI) / 180 },
];

const PECAS_POR_COR = 10;
const PASSOS = 480;
const DT = 1 / 120;
const VAGAR = 330;
const REPELE = 1300;
const ATRAI = 760;
const INVESTIDA = 0.022;
const forma = (m) => [0.78 + m * 0.015, 0.88 + m * 0.015];

const clamp = (x) => Math.max(0, Math.min(1, x));
const suave = (a, b, t) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const mix = (a, b, w) => a + (b - a) * w;
const voltaDepois = (p) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};
const cubica = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
// Quadrado é igual girado de 90°: o ângulo mais perto do alvo
const pertoDe = (rot, alvo) => {
  const q = Math.PI / 2;
  let d = (rot - alvo) % q;
  if (d > q / 2) d -= q;
  if (d < -q / 2) d += q;
  return alvo + d;
};
// Sorteio que se repete com a mesma semente (mulberry32)
const sorteio = (semente) => {
  let a = semente;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

function simular(largura, altura, semente) {
  const rnd = sorteio(semente);
  const W = largura;
  const H = altura;
  const centros = MODULOS_ICONE.map((m) => [W / 2 + (m.x - 512) * ESCALA, H / 2 + (m.y - 512) * ESCALA]);
  const cs = [];
  MODULOS_ICONE.forEach((m, mi) => {
    const pesos = Array.from({ length: PECAS_POR_COR }, () => 0.55 + rnd() * 0.9);
    const soma = pesos.reduce((a, b) => a + b, 0);
    pesos.forEach((p) => {
      const area = (LADO_ICONE * LADO_ICONE * p) / soma;
      cs.push({
        m: mi,
        area,
        tam: Math.sqrt(area),
        vivo: true,
        absorve: 0,
        para: -1,
        x: 24 + rnd() * (W - 48),
        y: 80 + rnd() * (H - 160),
        vx: (rnd() - 0.5) * 300,
        vy: (rnd() - 0.5) * 300,
        rot: rnd() * Math.PI * 2,
        w: (rnd() - 0.5) * 6,
        rumo: rnd() * Math.PI * 2,
        nasce: rnd() * 0.1,
        fx: 0,
        fy: 0,
      });
    });
  });
  const N = cs.length;
  const quadros = new Float32Array((PASSOS + 1) * N * 4);
  const guardar = (k) =>
    cs.forEach((c, i) => {
      const o = (k * N + i) * 4;
      quadros[o] = c.x;
      quadros[o + 1] = c.y;
      quadros[o + 2] = c.rot;
      quadros[o + 3] = c.vivo && k / PASSOS >= c.nasce ? c.tam : 0;
    });
  // Ondas: cada cor começa a procurar as iguais numa hora e tem um prazo
  const atracaoDe = (mi, t) => suave(0.06 + mi * 0.1, 0.18 + mi * 0.1, t);
  const prazoDe = (mi) => 0.32 + mi * 0.1;
  const fundir = (a, b) => {
    const [s, d] = a.area >= b.area ? [a, b] : [b, a];
    const ms = s.area;
    const md = d.area;
    s.vx = (s.vx * ms + d.vx * md) / (ms + md);
    s.vy = (s.vy * ms + d.vy * md) / (ms + md);
    s.area += d.area;
    d.area = 0;
    d.absorve = 10;
    d.para = cs.indexOf(s);
  };
  guardar(0);
  for (let k = 1; k <= PASSOS; k++) {
    const t = k / PASSOS;
    const caos = 1 - suave(0.5, 0.74, t);
    const aperto = suave(0.04, 0.28, t) * 2.6 * (1 - suave(0.72, 0.84, t));
    const casa = suave(0.7, 0.86, t) * 12;
    const faixaRepele = 70 * (1 - suave(0.66, 0.8, t));
    const ativos = cs.filter((c) => c.vivo && t >= c.nasce);
    for (const c of ativos) {
      c.fx = 0;
      c.fy = 0;
      if (c.absorve) continue;
      c.rumo += (rnd() - 0.5) * 0.7;
      c.fx += Math.cos(c.rumo) * VAGAR * caos;
      c.fy += Math.sin(c.rumo) * VAGAR * caos;
      c.fx += (W / 2 - c.x) * aperto;
      c.fy += (H / 2 - c.y) * aperto;
      const [cx, cy] = centros[c.m];
      c.fx += (cx - c.x) * casa;
      c.fy += (cy - c.y) * casa;
      // Investida: parte para cima de alguém de outra cor
      if (t > 0.15 && t < 0.72 && rnd() < INVESTIDA * caos) {
        const outros = ativos.filter((o) => o.m !== c.m && !o.absorve);
        if (outros.length) {
          const alvo = outros[Math.floor(rnd() * outros.length)];
          const dx = alvo.x - c.x;
          const dy = alvo.y - c.y;
          const d = Math.hypot(dx, dy) || 1;
          c.vx += (dx / d) * 380;
          c.vy += (dy / d) * 380;
        }
      }
    }
    for (let i = 0; i < ativos.length; i++) {
      const a = ativos[i];
      if (a.absorve) continue;
      for (let j = i + 1; j < ativos.length; j++) {
        if (a.absorve) break; // acabou de ser engolido por outro da mesma cor
        const b = ativos[j];
        if (b.absorve) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const nx = dx / d;
        const ny = dy / d;
        const ra = a.tam / 2;
        const rb = b.tam / 2;
        if (a.m === b.m) {
          const forca = atracaoDe(a.m, t);
          if (forca > 0 && (forca > 0.5 || d < 90 + 500 * forca)) {
            const F = ATRAI * (0.35 + 2.5 * forca);
            a.fx += nx * F;
            a.fy += ny * F;
            b.fx -= nx * F;
            b.fy -= ny * F;
          }
          if (forca > 0 && d < (ra + rb) * 0.7) fundir(a, b);
          continue;
        }
        // Cores diferentes: se repelem de longe e trombam de perto
        const folga = d - (ra + rb);
        if (faixaRepele > 0.5 && folga < faixaRepele) {
          const F = REPELE * (1 - Math.max(0, folga) / faixaRepele);
          a.fx -= nx * F;
          a.fy -= ny * F;
          b.fx += nx * F;
          b.fy += ny * F;
        }
        if (folga < 0) {
          const o = -folga;
          const ma = a.area;
          const mb = b.area;
          a.x -= nx * o * (mb / (ma + mb));
          a.y -= ny * o * (mb / (ma + mb));
          b.x += nx * o * (ma / (ma + mb));
          b.y += ny * o * (ma / (ma + mb));
          const vr = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vr < 0) {
            const imp = (1.8 * vr) / (1 / ma + 1 / mb);
            a.vx += (nx * imp) / ma;
            a.vy += (ny * imp) / ma;
            b.vx -= (nx * imp) / mb;
            b.vy -= (ny * imp) / mb;
            a.w += (rnd() - 0.5) * 6 * caos;
            b.w += (rnd() - 0.5) * 6 * caos;
          }
        }
      }
    }
    // Prazo da onda: quem não achou as iguais é puxado para a maior da cor
    MODULOS_ICONE.forEach((m, mi) => {
      if (t < prazoDe(mi)) return;
      const da = cs.filter((c) => c.m === mi && c.vivo && !c.absorve);
      if (da.length < 2) return;
      const maior = da.reduce((a, b) => (a.area >= b.area ? a : b));
      da.forEach((c) => {
        if (c !== maior) fundir(maior, c);
      });
    });
    const amortece = mix(0.984, 0.9, suave(0.76, 0.9, t));
    for (const c of ativos) {
      if (c.absorve) {
        const s = cs[c.para];
        c.x += (s.x - c.x) * 0.3;
        c.y += (s.y - c.y) * 0.3;
        c.tam *= 0.74;
        c.absorve -= 1;
        if (c.absorve === 0) c.vivo = false;
        continue;
      }
      c.vx = (c.vx + c.fx * DT) * amortece;
      c.vy = (c.vy + c.fy * DT) * amortece;
      const vel = Math.hypot(c.vx, c.vy);
      if (vel > 520) {
        c.vx *= 520 / vel;
        c.vy *= 520 / vel;
      }
      c.x += c.vx * DT;
      c.y += c.vy * DT;
      c.rot += c.w * DT;
      c.w *= mix(0.995, 0.9, suave(0.72, 0.85, t));
      c.tam += (Math.sqrt(c.area) - c.tam) * 0.18;
      const r = c.tam / 2;
      if (c.x < r) { c.x = r; c.vx = Math.abs(c.vx); }
      if (c.x > W - r) { c.x = W - r; c.vx = -Math.abs(c.vx); }
      if (c.y < 60 + r) { c.y = 60 + r; c.vy = Math.abs(c.vy); }
      if (c.y > H - 60 - r) { c.y = H - 60 - r; c.vy = -Math.abs(c.vy); }
    }
    guardar(k);
  }
  const sobrevive = MODULOS_ICONE.map((m, mi) => cs.findIndex((c) => c.m === mi && c.vivo));
  return { cs, quadros, sobrevive, centros };
}

// Quadros prontos para desenhar. Cada peça tem uma lista
// [x, y, giro (rad), escala, ...], 4 números por quadro; escala = tamanho /
// LADO_ICONE (0 = não aparece). Cada anel do "clique" do encaixe tem
// [escala, opacidade, ...]. Devolve null se a conta der errado: aí o app
// abre sem animação.
export function quadrosDaAbertura({ largura, altura, semente, quadros = 150 }) {
  const s = simular(largura, altura, semente);
  const N = s.cs.length;
  const q = s.quadros;
  const pecas = s.cs.map((c) => ({ modulo: c.m, circulo: MODULOS_ICONE[c.m].circulo, quadros: [] }));
  const aneis = MODULOS_ICONE.map((m, mi) => ({ modulo: mi, x: s.centros[mi][0], y: s.centros[mi][1], quadros: [] }));
  for (let k = 0; k < quadros; k++) {
    const t = k / (quadros - 1);
    const kf = t * PASSOS;
    const k0 = Math.floor(kf);
    const k1 = Math.min(PASSOS, k0 + 1);
    const a = kf - k0;
    s.cs.forEach((c, i) => {
      const o0 = (k0 * N + i) * 4;
      const o1 = (k1 * N + i) * 4;
      let x = mix(q[o0], q[o1], a);
      let y = mix(q[o0 + 1], q[o1 + 1], a);
      let rot = mix(q[o0 + 2], q[o1 + 2], a);
      let tam = q[o0 + 3] && q[o1 + 3] ? mix(q[o0 + 3], q[o1 + 3], a) : q[o1 + 3];
      if (tam > 0) tam *= Math.max(0, voltaDepois(clamp((t - c.nasce) / 0.05)));
      if (s.sobrevive[c.m] === i) {
        const m = MODULOS_ICONE[c.m];
        const [fs, fe] = forma(c.m);
        const p = clamp((t - fs) / (fe - fs));
        const ang = m.angulo * voltaDepois(clamp((t - (fe - 0.01)) / 0.07));
        const pulo = t > fe ? 1 + 0.08 * Math.sin(Math.PI * clamp((t - fe) / 0.05)) : 1;
        x = mix(x, s.centros[c.m][0], voltaDepois(p));
        y = mix(y, s.centros[c.m][1], voltaDepois(p));
        rot = mix(pertoDe(rot, ang), ang, cubica(p));
        tam = mix(tam, LADO_ICONE, cubica(p)) * pulo;
      }
      pecas[i].quadros.push(x, y, rot, tam < 0.5 ? 0 : tam / LADO_ICONE);
    });
    aneis.forEach((r) => {
      const pa = clamp((t - forma(r.modulo)[1]) / 0.05);
      const visivel = pa > 0 && pa < 1;
      r.quadros.push(visivel ? 1 + 0.64 * pa : 0, visivel ? 0.45 * (1 - pa) : 0);
    });
  }
  // Giro sem saltos entre quadros (quadrado girado de 90° é o mesmo desenho)
  pecas.forEach((p) => {
    if (p.circulo) return;
    for (let k = 1; k < quadros; k++) {
      const ant = p.quadros[(k - 1) * 4 + 2];
      let r = p.quadros[k * 4 + 2];
      while (r - ant > Math.PI / 4) r -= Math.PI / 2;
      while (r - ant < -Math.PI / 4) r += Math.PI / 2;
      p.quadros[k * 4 + 2] = r;
    }
  });
  const ok = pecas.every((p) => p.quadros.every(Number.isFinite)) && s.sobrevive.every((i) => i >= 0);
  return ok ? { pecas, aneis } : null;
}
