// Nước cam vắt: ly thẳng nhìn ngang, cam sành vỏ xanh ruột cam.
import { svg, rng, at, closed, open, blobPts, arcPts, crescent, tube, along, inset, lin, linU, rad, radU, clip, el, line, circ, elli, g, dabs, lerp, DEG, Pen } from '../kit.mjs';

const CX = 104, TOP = 53, BOT = 222;
/** Nửa bề rộng ngoài của ly tại độ cao y. */
const hw = (y) => lerp(50, 40.5, (y - TOP) / (BOT - TOP));
/** Mặt trụ giữa hai độ cao, đáy cong theo elip. */
const wall = (y0, y1, pad, b0, b1, r = 0) => {
  const a = hw(y0) - pad, b = hw(y1) - pad, p = new Pen().M(CX - a, y0);
  p.L(CX - b - (r ? (a - b) * 0.03 : 0), y1 - r);
  if (r) p.C(CX - b + 0.2, y1 - r * 0.3, CX - b + r * 0.5, y1 + b1 * 0.35, CX - b * 0.72, y1 + b1 * 0.72);
  else p.C(CX - b, y1 + b1 * 0.5, CX - b * 0.86, y1 + b1 * 0.66, CX - b * 0.72, y1 + b1 * 0.72);
  p.C(CX - b * 0.36, y1 + b1 * 1.08, CX + b * 0.36, y1 + b1 * 1.08, CX + b * 0.72, y1 + b1 * 0.72);
  if (r) p.C(CX + b - r * 0.5, y1 + b1 * 0.35, CX + b - 0.2, y1 - r * 0.3, CX + b, y1 - r);
  else p.C(CX + b * 0.86, y1 + b1 * 0.66, CX + b, y1 + b1 * 0.5, CX + b, y1);
  p.L(CX + a, y0);
  p.C(CX + a * 0.8, y0 + b0 * 1.3, CX - a * 0.8, y0 + b0 * 1.3, CX - a, y0);
  return p.Z().d;
};

// ---------------------------------------------------------------- mặt cắt cam: cùi, múi, tép
function flesh(t, { n = 10, seed = 1, u = 1, turn = 0, tep = 9 } = {}) {
  const R = rng('fl' + seed), S = t.s;
  let seg = '', tA = '', tB = '', tC = '';
  const wet = [];
  let a = turn;
  const ws = Array.from({ length: n }, () => R.j(1, 0.13)), sum = ws.reduce((p, c) => p + c, 0);
  for (const w0 of ws) {
    const w = (w0 / sum) * 360, m = a + w / 2; a += w;
    const P = (r, k) => { const q = (m + (k * w) / 2) * DEG; return t(Math.cos(q) * r, Math.sin(q) * r); };
    const pts = [P(0.09, 0), P(0.32, 0.78), P(0.6, 0.89), P(0.79, 0.86), P(0.86, 0.6), P(0.875, 0), P(0.86, -0.6), P(0.79, -0.86), P(0.6, -0.89), P(0.32, -0.78)];
    seg += closed(pts);
    for (let i = 0; i < tep; i++) {
      const r0 = 0.16 + 0.52 * Math.sqrt((i + R()) / tep), len = R.r(0.13, 0.24), k = R.pm(0.66) * Math.min(1, r0 + 0.35), r2 = Math.min(0.8, r0 + len), k2 = k * 1.02;
      const A = P(r0, k), B = P(r2, k2), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, h = S * R.r(0.018, 0.034), nx = (-dy / l) * h, ny = (dx / l) * h;
      const q = (f, s) => [A[0] + dx * f + nx * s, A[1] + dy * f + ny * s];
      const d = new Pen().M(...A).C(...q(0.5, 0.7), ...q(0.98, 1.9), ...B).C(...q(0.98, -1.9), ...q(0.5, -0.7), ...A).Z().d;
      const z = R(); if (z < 0.4) tA += d; else if (z < 0.72) tB += d; else tC += d;
      if (R.chance(0.2)) wet.push([...q(0.7, -0.2), dx * 0.1, dy * 0.1]);
    }
  }
  const c = t(0, 0);
  return el(seg, '#FFFBEC', { transform: 'translate(.7 .9)' }) + el(seg, '#D65A00', { opacity: 0.75, transform: 'translate(-.4 -.55)' }) + el(seg, radU([[0, '#FFA62A'], [0.45, '#FF8E12'], [0.8, '#FB7C06'], [1, '#FF9A1E']], c[0], c[1], S * 0.9))
    + el(tA, '#FFB43C', { opacity: 0.85 }) + el(tB, '#F26E02', { opacity: 0.55 }) + el(tC, '#FFD06A', { opacity: 0.8 }) + dabs(wet, '#FFFBE8', 0.9 * u, { opacity: 0.95 });
}

const SKIN = ['#B9CF45', '#7FB136', '#3F8A2C'];

// ---------------------------------------------------------------- lát cam cài miệng ly
function rimSlice() {
  const x = 56, y = 43, r = 28.5, t = at(x, y, -8, r);
  const P = t.all(blobPts(1, 1, { seed: 'rs', n: 16, wob: 0.012 }));
  const back = P.map(([a, b]) => [a + 2.6, b + 1.6]);
  return el(closed(back), lin(['#7DA82F', '#4B8A2A', '#2C6B22']))
    + el(closed(P), lin(SKIN))
    + el(closed(inset(P, 1.9)), '#FFF3CF')
    + el(closed(inset(P, 3.6)), '#FFE4A6')
    + flesh(t, { n: 10, seed: 'rim4', turn: 12, tep: 5, u: 0.9 })
    + circ(x, y, 2.1, '#FFF3CF')
    + clip(closed(back), el(closed([[x - 0.6, y + 4], [x + 0.4, y + 3.6], [x + 1.4, y + 15], [x + 2.4, y + 33], [x - 1.6, y + 33], [x - 1, y + 15]]), '#A84A06', { opacity: 0.7 }) + line(open([[x - 0.2, y + 10], [x + 0.4, y + 32]]), '#EAF6EE', 1.5, { opacity: 0.95 }))
    + line(open(arcPts(x, y, r - 0.9, 188, 292, 8)), '#F2F9B8', 1.1, { opacity: 0.8 });
}

// ---------------------------------------------------------------- nửa trái cam sành
function halfOrange() {
  const R = rng('half'), x = 169, y = 189.5, t = at(x, y, -7, 30.5, 33.5);
  const F = t.all(blobPts(1, 1, { seed: 'hf', n: 18, wob: 0.012 }));
  const dome = at(177.5, 190.5, 0).all([[-18, -31.5], [-4, -33.6], [10, -31], [22, -23], [29.6, -10], [31, 4], [26.6, 17.6], [16, 28], [2, 32.8], [-12, 32.4], [-24, 22], [-28, 0], [-25, -20]]);
  const dD = closed(dome), pores = [], bumps = [];
  for (let i = 0; i < 54; i++) { const a = R.r(-80, 80) * DEG, q = R.r(0.86, 1.02), p = [177 + Math.cos(a) * 30 * q, 190 + Math.sin(a) * 32 * q]; (R.chance(0.55) ? pores : bumps).push(p); }
  let s = elli(180, 222.4, 33, 5, rad([[0, '#0C3B22', 0.55], [0.6, '#0C3B22', 0.35], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]));
  s += el(dD, linU([[0, '#D8D24A'], [0.45, '#8DB838'], [1, '#2F7A28']], 160, 158, 208, 218));
  s += clip(dD, elli(199, 176, 13, 20, rad([[0, '#FFB52E', 0.95], [0.4, '#F4BE3A', 0.6], [1, '#F4C23E', 0]], [0.5, 0.5, 0.5]), -20)
    + dabs(pores, '#2F6E22', 0.9, { opacity: 0.32 }) + dabs(bumps, '#EEF5A0', 0.9, { opacity: 0.5 })
    + elli(183, 224, 30, 9, '#1C5A24', 0, { opacity: 0.4 }));
  s += el(closed(F), lin(['#C9D64C', '#9CBF3A', '#5E9C30']));
  s += el(closed(inset(F, 1.7)), '#FFF6D8') + el(closed(inset(F, 4)), '#FFE3A4');
  s += flesh(t, { n: 10, seed: 'h7', turn: -14, tep: 10, u: 1.1 });
  const c = t(0, 0);
  s += el(closed(at(c[0], c[1]).all(blobPts(2.7, 3, { seed: 'core', n: 8, wob: 0.12 }))), '#FFF3CF');
  s += el(crescent(F, { w: 1.5, e: 0.4 }), '#F7FBC4', { opacity: 0.9 });
  return s;
}

// ---------------------------------------------------------------- ống hút gập cổ
function straw() {
  const A = [105.4, 76.2], C = [160, 13.5];
  const L = along([A, [109, 68], [118, 47.5], [125.4, 31.6], [131, 22.4], [141, 18.6], C], 22);
  const d = closed(tube(L, 5, { cap: false }), 0.08);
  let s = el(d, linU([[0, '#7FD36A'], [0.35, '#35B34A'], [1, '#12803A']], 112, 40, 124, 46));
  // cổ nhún
  const ribs = []; const N = along(L, 60);
  for (let i = 32; i < 45; i += 1.7) { const p = N[Math.round(i)], q = N[Math.round(i) + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l; ribs.push([p[0] - nx * 5, p[1] - ny * 5, nx * 10, ny * 10]); }
  s += dabs(ribs, '#0B6A30', 0.9, { opacity: 0.6 }) + dabs(ribs.map(([a, b, c, e]) => [a + 0.9, b - 0.5, c * 0.7, e * 0.7]), '#C6F2A6', 0.8, { opacity: 0.8 });
  s += line(open(L.slice(1, 11).map(([a, b]) => [a - 2.3, b - 1])), '#E2FBC8', 1.7, { opacity: 0.85 }) + line(open(L.slice(17, 21).map(([a, b]) => [a - 0.7, b - 2.4])), '#E2FBC8', 1.6, { opacity: 0.85 });
  s += elli(C[0], C[1], 2.4, 5, '#0A5A2A', -20) + elli(C[0] + 0.3, C[1], 1.4, 3.8, '#063D1C', -20) + elli(C[0], C[1], 2.4, 5, 'none', -20, { stroke: '#A9E88C', 'stroke-width': 0.9 });
  return s;
}

/** Vành bọt ôm chân ống hút. */
function collar() {
  return el(closed([[96.4, 76.6], [100, 75.6], [104, 77.2], [109, 77], [113, 75], [116, 76.4], [114.4, 79.4], [106, 81.2], [98.6, 80]]), '#FFE8AC')
    + [[99.6, 77.6, 1.5], [104.4, 78.9, 1.8], [109.6, 78.6, 1.4], [113.4, 77.2, 1.2]].map(([a, b, r]) => elli(a, b, r * 1.2, r * 0.85, '#FFF8E0', 0, { stroke: '#F0AE4A', 'stroke-width': 0.4 })).join('');
}

function drop(x, y, r, rot = 0) {
  const P = at(x, y, rot).all([[0, -r * 1.25], [r * 0.75, -r * 0.45], [r, r * 0.35], [r * 0.55, r], [0, r * 1.15], [-r * 0.55, r], [-r, r * 0.35], [-r * 0.75, -r * 0.45]]);
  const d = closed(P);
  return el(d, '#A84300', { opacity: 0.35, transform: 'translate(.6 .9)' }) + el(d, lin([[0, '#E57A08', 0.75], [0.55, '#FFC658', 0.8], [1, '#FFF2C4', 0.95]]))
    + circ(x - r * 0.3, y - r * 0.35, r * 0.3, '#FFFFFF');
}

export default () => {
  const R = rng('nuoc-cam-3');
  const SY = 74, sr = hw(SY) - 3.4, sry = 7.6;
  const liquid = wall(SY, 206, 3.4, 0, 5.6, 6);
  const shell = wall(TOP, 216, 0, 7.8, 6.6, 8);

  // bóng đất: xanh, có vệt nắng cam xuyên ly
  const ground = elli(122, 222, 100, 11.5, rad([[0, '#0C3B22', 0.42], [0.62, '#0C3B22', 0.3], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]))
    + elli(CX + 4, 224.5, 44, 5, rad([[0, '#0C3B22', 0.4], [0.7, '#0C3B22', 0.25], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]));

  // lớp sau của ly
  const backGlass = el(shell, '#EAF6EE', { opacity: 0.4 })
    + elli(CX, TOP, 50, 8, '#DDF0E3', 0, { opacity: 0.55 })
    + elli(CX, TOP, 49, 7.3, 'none', 0, { stroke: '#9CC9AE', 'stroke-width': 1.2, opacity: 0.8 });

  // nước cam
  let juice = el(liquid, linU([[0, '#FFC02C'], [0.3, '#FFA716'], [0.7, '#FB8B08'], [1, '#EE6F02']], 0, SY, 0, 211));
  let inner = el(liquid, linU([[0, '#D85E00', 0.5], [0.12, '#F08A0A', 0.12], [0.32, '#FFE27A', 0.42], [0.55, '#FFB52A', 0], [0.82, '#E86A00', 0.26], [1, '#C94E00', 0.62]], CX - 46, 0, CX + 46, 0));
  // tép cam lơ lửng: dày phía trên, thưa dần xuống đáy
  let pA = '', pB = '', pD = ''; const glint = [];
  for (let i = 0; i < 64; i++) {
    const v = R() ** 1.9, y = lerp(92, 200, v), x = CX + R.pm(hw(y) - 9), l = R.r(1.7, 4.2) * (1 - 0.2 * v), h = l * R.r(0.36, 0.52), t = at(x, y, R.r(0, 360));
    const q = t.all([[-l, 0], [-l * 0.1, -h * 0.7], [l * 0.95, -h * 1.9], [l, 0], [l * 0.95, h * 1.9], [-l * 0.1, h * 0.7]]);
    const d = new Pen().M(...q[0]).C(...q[1], ...q[2], ...q[3]).C(...q[4], ...q[5], ...q[0]).Z().d;
    const z = R(); if (z < 0.42) { pA += d; if (l > 2.6) glint.push([x - 0.4, y - 0.4]); } else if (z < 0.72) pB += d; else pD += d;
  }
  inner += el(pD, '#DE6200', { opacity: 0.3 }) + el(pA, '#C85200', { opacity: 0.26, transform: 'translate(.5 .9)' }) + el(pB, '#FFC24A', { opacity: 0.7 }) + el(pA, '#FFD878', { opacity: 0.88 }) + dabs(glint, '#FFFBE4', 0.9, { opacity: 0.9 });
  // bọt mịn dưới mặt nước
  const edge = []; for (let i = 0; i <= 14; i++) { const q = i / 14, a = Math.PI * (1 - q); edge.push([CX + Math.cos(a) * (sr + 1), SY + Math.sin(a) * sry + 7.2 + R.pm(1.9)]); }
  const foam = new Pen().M(CX - sr - 1, SY - 1).L(...edge[0]).S(edge).L(CX + sr + 1, SY - 1).Z().d;
  inner += el(foam, '#D96400', { opacity: 0.35, transform: 'translate(0 2.2)' }) + el(foam, linU([[0, '#FFF2C6'], [1, '#FFD37A']], 0, SY, 0, SY + 17));
  const bub = [];
  for (let i = 0; i < 40; i++) { const q = (i + R()) / 40, a = Math.PI * (1 - q), k = R(); bub.push([CX + Math.cos(a) * (sr - 1), SY + Math.sin(a) * sry + R.r(1.5, 11), k < 0.45 ? 0.8 : k < 0.75 ? 1.4 : k < 0.92 ? 2 : 2.7]); }
  for (const r of [0.8, 1.4, 2, 2.7]) { const B = bub.filter((p) => p[2] === r), xy = B.map(([x, y]) => [x, y]); inner += dabs(xy, '#E59A34', 2 * r + 0.9, { opacity: 0.85 }) + dabs(xy, '#FFEDBC', 2 * r) + dabs(B.map(([x, y]) => [x - r * 0.3, y - r * 0.35]), '#FFFFFF', r * 0.8); }
  juice += clip(liquid, inner);
  // mặt nước
  const surf = elli(CX, SY, sr, sry, lin([[0, '#FFF3CC'], [0.5, '#FFE29A'], [1, '#FFD06C']])) + elli(CX + 3, SY + 0.6, sr * 0.66, sry * 0.6, '#FFC24A', 0, { opacity: 0.75 })
    + g(Array.from({ length: 16 }, () => { const a = R.r(0, 360) * DEG, q = R.r(0.62, 0.92), r = R.r(0.9, 2.2); return elli(CX + Math.cos(a) * sr * q, SY + Math.sin(a) * sry * q, r * 1.25, r * 0.8, '#FFF8E0', 0, { stroke: '#F0AE4A', 'stroke-width': 0.4 }); }).join(''));

  // lớp trước: đáy dày, thành ly, miệng ly
  const base = wall(208, 216, 1.2, 5.6, 5.6, 7);
  const front = el(base, linU([[0, '#FFB648', 0.75], [0.45, '#F7F3D8', 0.8], [1, '#CFE8D6', 0.85]], 0, 210, 0, 223))
    + line(open([[CX - 36, 215.6], [CX - 18, 218.6], [CX + 4, 219.4], [CX + 22, 218.2]]), '#FFFFFF', 1.8, { opacity: 0.9 })
    + line(open([[CX - 30, 212.4], [CX, 214.6], [CX + 34, 212]]), '#F58A12', 1.4, { opacity: 0.5 })
    + line(poly2(CX - 48.6, 56, CX - 40.2, 210), '#FFFFFF', 1.3, { opacity: 0.6 })
    + line(poly2(CX + 48.8, 56, CX + 40.2, 210), '#FFFFFF', 1.2, { opacity: 0.55 })
    + el(shell, 'none', { stroke: '#8FBFA2', 'stroke-width': 0.9, opacity: 0.6 });
  const hl = tube([[64.4, 94], [65.6, 118], [67, 146], [68.4, 172], [69.6, 194]], (t, i) => [0.7, 2.6, 2.7, 2.3, 0.6][i], { cap: false });
  const shine = el(closed(hl), '#FFFFFF', { opacity: 0.72 }) + line(poly2(70.4, 200, 70.6, 203), '#FFFFFF', 3.4, { opacity: 0.6 })
    + line(poly2(CX + 40.6, 92, CX + 36.6, 152), '#FFFFFF', 2, { opacity: 0.38 });
  const rimFront = line(open(arcPts(CX, TOP, 49.4, 4, 176, 12, 7.6)), '#8FBFA2', 1.2, { opacity: 0.55, transform: 'translate(0 1.3)' }) + line(open(arcPts(CX, TOP, 49.4, -4, 184, 13, 7.6)), '#FFFFFF', 2, { opacity: 0.92 });

  // giọt lạnh đọng thành ly
  const drops = [[82, 122, 2.5], [90, 158, 3.2], [79, 182, 2.1], [104, 137, 2], [118, 116, 2.9], [128, 146, 2.2], [112, 176, 2.6], [98, 194, 1.8], [136, 108, 1.7]];
  const trail = line(open([[118, 100], [117.6, 106], [118, 113]]), '#FFF0C0', 1.6, { opacity: 0.45 });
  const dew = trail + drops.map(([x, y, r]) => drop(x, y, r)).join('');

  return svg([ground, backGlass, juice, surf, elli(107, 77.4, 9, 2.7, '#C85A00', 0, { opacity: 0.45 }), straw(), collar(), rimSlice(), front, shine, dew, rimFront, halfOrange()]);
};

function poly2(a, b, c, d) { return open([[a, b], [(a + c) / 2, (b + d) / 2], [c, d]]); }
