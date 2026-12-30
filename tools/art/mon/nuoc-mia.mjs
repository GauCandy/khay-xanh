// Nước mía tắc: ly nhựa nước mía còn bọt, đá, tắc bổ đôi, hai khúc mía róc vỏ dựng bên cạnh.
import { svg, rng, at, el, line, elli, g, clip, dabs, lin, linU, rad, open, closed, poly, blobPts, crescent, arcPts, lerp, num, leaf, DEG, LIGHT } from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const CX = 80, TOP = 55, BOT = 219, RT = 54, RB = 39; // ly: tâm, miệng, đáy, nửa bề rộng
const hw = (y) => lerp(RT, RB, (y - TOP) / (BOT - TOP));

/** Đa giác bo góc. */
function roundPoly(pts, r) {
  const n = pts.length; let d = '';
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l * 0.45) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
    const s = to(a), e = to(b);
    d += `${i ? 'L' : 'M'}${num(s[0])} ${num(s[1])}Q${num(p[0])} ${num(p[1])} ${num(e[0])} ${num(e[1])}`;
  }
  return d + 'z';
}

// ------------------------------------------------------------------ mía
/** Khúc mía dựng đứng từ chân (x0,y0) lên ngọn (x1,y1): dưới còn vỏ xanh, trên đã róc trắng vàng. */
function cane(x0, y0, x1, y1, w, { nodes, peel, seed }) {
  const R = rng('mia' + seed), L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
  const T = (u, v) => [x0 + ux * u + nx * v, y0 + uy * u + ny * v];
  const W = (u) => w * (1 + nodes.reduce((s, q) => s + 0.1 * Math.exp(-(((u - q) / 5) ** 2)), 0));
  const arc = (u, dip = 0.3, k = 1, n = 9) => Array.from({ length: n }, (_, i) => { const a = lerp(180, 0, i / (n - 1)) * DEG; return T(u - Math.sin(a) * w * dip, Math.cos(a) * W(u) * k); });
  /** Vòng ngang ôm thân, võng xuống. */
  const P2 = (q) => q.map(num).join(' ');
  const ring = (u, dip = 0.3) => `M${P2(T(u, -W(u)))}Q${P2(T(u - 2 * dip * w, 0))} ${P2(T(u, W(u)))}`;
  const us = [0, ...nodes.flatMap((q) => [q - 11, q - 4, q, q + 4, q + 11]), L];
  const side = (k, a, b) => us.filter((u) => u >= a && u <= b).map((u) => T(u, k * W(u)));
  const across = (stops) => linU(stops, ...T(L / 2, -w), ...T(L / 2, w));
  const full = closed([...side(-1, 0, L), ...arc(L, -0.3, 1, 5).slice(1, -1), ...side(1, 0, L).reverse(), ...arc(0, 0.3, 1, 5).reverse().slice(1, -1)], 0.13);
  // ruột mía đã róc
  let s = '', tex = el(poly([T(-9, -2 * w), T(L + 9, -2 * w), T(L + 9, 2 * w), T(-9, 2 * w)]), across([[0, '#F3E08C'], [0.2, '#FFFAD8'], [0.5, '#FBEDA8'], [0.78, '#EBCB6E'], [1, '#C4943A']]));
  // mặt dao róc: vài vệt phẳng chạy dọc
  for (const [a, b, c, o] of [[-0.62, -0.2, '#FFFDEB', 0.6], [0.3, 0.62, '#C9963C', 0.22]]) {
    for (let i = 0; i < nodes.length + 1; i++) {
      const lo = (nodes[i - 1] ?? 0) + 4, hi = (nodes[i] ?? L) - 5;
      tex += el(poly([T(lo + R.r(2, 7), a * w), T((lo + hi) / 2, (a - 0.06) * w), T(hi - R.r(1, 8), a * w + 1), T(hi - R.r(2, 6), b * w), T((lo + hi) / 2, b * w), T(lo + R.r(2, 6), b * w - 1)]), c, { opacity: o });
    }
  }
  let fib = '';
  for (let i = 0; i < 13; i++) { const u = R.r(peel, L - 14), v = R.pm(0.86) * w; fib += poly([T(u, v), T(u + R.r(5, 16), v)], false); }
  tex += line(fib, '#B98A34', 0.6, { opacity: 0.4 });
  // vỏ xanh còn lại phía chân, mép róc nham nhở
  const cut = [[-1.1, 3], [-0.72, 17], [-0.45, 5], [-0.12, 1], [0.12, 13], [0.36, 21], [0.6, 4], [0.86, 0], [1.1, 9]].map(([v, h]) => T(peel + h * 0.8 - 4, v * w));
  const rind = poly([...cut, T(-8, w * 1.3), T(-8, -w * 1.3)]);
  tex += el(rind, '#8A5A1A', { opacity: 0.45, transform: `translate(${num(ux * 1.6 + 0.6)} ${num(uy * 1.6)})` });
  tex += el(rind, across([[0, '#A9C940'], [0.22, '#D3E56B'], [0.5, '#86B032'], [0.8, '#4F7F22'], [1, '#2F5A1A']]));
  tex += line(open(cut, 0.02), '#F4F7B8', 1, { opacity: 0.85 });
  for (const q of [0, ...nodes.filter((n) => n < peel)]) tex += clip(rind, el(`${ring(q + 3)}L${P2(T(q + 26, w * 1.2))} ${P2(T(q + 26, -w * 1.2))}z`, linU([[0, '#8E2F4E', 0.75], [1, '#8E2F4E', 0]], ...T(q + 2, 0), ...T(q + 24, 0))));
  let rl = ''; for (let i = 0; i < 9; i++) { const v = R.pm(0.8) * w, u = R.r(4, peel - 22); rl += poly([T(u, v), T(u + R.r(8, 22), v)], false); }
  tex += line(rl, '#3E6B1C', 0.7, { opacity: 0.4 });
  // mắt mía
  for (const q of nodes) {
    const inRind = q < peel - 2;
    tex += line(ring(q + 3.4), inRind ? '#F2F3C4' : '#FFFBE0', 2.4, { opacity: 0.8 });
    tex += line(ring(q), inRind ? '#5E2F2C' : '#B27C34', 2.2, { opacity: 0.85 });
    tex += line(ring(q - 2.6), inRind ? '#8E4A44' : '#E0B25C', 2.2, { opacity: 0.7 });
    tex += dabs(arc(q + 0.6, 0.3, 0.86, 7), inRind ? '#D9C27A' : '#F6DC98', 1.3, { opacity: 0.9 });
    tex += line(ring(q - 5.4), '#5A3A10', 1.4, { opacity: 0.12 });
  }
  // sáng dọc bên trái, tối bên phải
  tex += line(open([T(3, -0.6 * w), T(L * 0.5, -0.6 * w), T(L - 5, -0.6 * w)]), '#FFFFFF', 1.8, { opacity: 0.5 });
  tex += el(closed([T(-6, 0.66 * w), T(L / 2, 0.7 * w), T(L, 0.72 * w), T(L, 1.3 * w), T(L / 2, 1.3 * w), T(-6, 1.3 * w)], 0.1), '#6B4310', { opacity: 0.2 });
  s += clip(full, tex);
  // mặt cắt ngọn
  const rot = (Math.atan2(ny, nx) * 180) / Math.PI, c = T(L, 0), t = at(c[0], c[1], rot);
  s += elli(c[0], c[1], w - 0.3, w * 0.42, '#C28E3A', rot) + elli(c[0] - 0.2, c[1] - 0.5, w - 1.3, w * 0.42 - 0.9, rad(['#FFFDE6', '#FBEBA6', '#EBCB6C']), rot);
  const dots = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.6) / 17) * 0.8; dots.push(t(Math.cos(a) * q * w, Math.sin(a) * q * w * 0.36 - 0.4)); }
  return s + dabs(dots, '#BC8A34', 1, { opacity: 0.7 });
}

// ------------------------------------------------------------------ tắc
/** Tắc bổ đôi: vỏ xanh, ruột cam. Trục dài mặt cắt nghiêng rot, k = độ dẹt mặt cắt. */
function halfTac(x, y, r, { rot = 0, k = 0.8, seed = 1, sh = true } = {}) {
  const R = rng('tac' + seed), t = at(x, y, rot);
  const P2 = (q) => q.map(num).join(' ');
  const dome = `M${P2(t(-r, 0))}A${num(r)} ${num(r)} 0 0 0 ${P2(t(r, 0))}A${num(r)} ${num(r * k)} ${num(rot)} 0 0 ${P2(t(-r, 0))}z`;
  const face = (q, c) => elli(x, y, r * q, r * q * k, c, rot);
  let s = sh ? el(dome, '#1D3A12', { opacity: 0.22, transform: 'translate(1.6 2.4)' }) : '';
  s += el(dome, rad(['#B4DC4E', '#6DB035', '#2F7A26'], [0.3, 0.45, 0.8]));
  s += dabs(Array.from({ length: 7 }, () => { const a = R.r(20, 160) * DEG, q = R.r(0.9, 0.97); return t(Math.cos(a) * r * q, Math.sin(a) * r * q); }), '#D9F08A', 0.9, { opacity: 0.7 });
  s += face(1, lin(['#A9D246', '#5E9E30'])) + face(0.91, '#FFF6CC') + face(0.83, '#FFDA7C');
  let seg = '', gl = [], mem = '';
  const n = 8, off = R.r(0, 30);
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * 360, w = 360 / n - 7, c = Math.cos(a * DEG), z = Math.sin(a * DEG);
    const q0 = r * R.r(0.73, 0.77), e = (ang, q) => P2(t(Math.cos(ang * DEG) * q, Math.sin(ang * DEG) * q * k));
    seg += `M${e(a, r * 0.16)}L${e(a - w / 2, q0)}Q${e(a, q0 * 1.1)} ${e(a + w / 2, q0)}z`;
    const p1 = t(c * r * 0.64 - r * 0.04, z * r * 0.64 * k - r * 0.05), p2 = t(c * r * 0.42, z * r * 0.42 * k);
    gl.push([p1[0], p1[1], (p2[0] - p1[0]) * 0.5, (p2[1] - p1[1]) * 0.5]);
    mem += poly(t.all([[c * r * 0.3 + R.pm(1.4), z * r * 0.3 * k + R.pm(1.4)], [c * r * 0.7 + R.pm(1.6), z * r * 0.7 * k + R.pm(1.4)]]), false);
  }
  const juice = rad(['#FFC02E', '#FF9A12', '#EE7506'], [0.35, 0.3, 0.85]);
  s += el(seg, juice, { stroke: juice, 'stroke-width': r * 0.07 }) + line(mem, '#D85F00', 0.8, { opacity: 0.4 }) + dabs(gl, '#FFF0A8', r * 0.09, { opacity: 0.9 });
  // hạt
  for (const [a, q] of [[62, 0.46], [205, 0.44]]) {
    const p = t(Math.cos(a * DEG) * r * q, Math.sin(a * DEG) * r * q * k), u = at(p[0], p[1], a + rot);
    const sd = closed(u.all([[-r * 0.14, 0], [r * 0.03, -r * 0.085], [r * 0.15, 0], [r * 0.03, r * 0.085]]), 0.2);
    s += el(sd, '#B8620A', { opacity: 0.55, transform: 'translate(.6 .8)' }) + el(sd, '#FFF6D0');
  }
  return s + line(open(t.all(arcPts(0, 0, r * 0.965, 195 - rot, 262 - rot, 4, r * 0.965 * k))), '#F6FFD8', r * 0.05, { opacity: 0.85 });
}
/** Trái tắc nguyên có cuống. */
function wholeTac(x, y, r, seed = 1) {
  const R = rng('tn' + seed), P = blobPts(r, r * 0.96, { seed: 'tn' + seed, wob: 0.02, n: 14 }).map(([a, b]) => [a + x, b + y]), d = closed(P);
  const pores = Array.from({ length: 14 }, () => { const a = R.r(0, 6.28), q = Math.sqrt(R()) * r * 0.88; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
  return el(d, '#1D3A12', { opacity: 0.22, transform: 'translate(1.5 2.2)' }) + el(d, rad(['#D3EA6A', '#8CC63E', '#4C9A2E', '#25691F'], [0.34, 0.28, 0.82])) + dabs(pores, '#2F7A26', 0.9, { opacity: 0.35 }) +
    el(d, rad([[0, '#FFC23A', 0.6], [1, '#FFC23A', 0]], [0.7, 0.66, 0.34])) + el(crescent(P, { dir: LO, w: r * 0.2 }), '#17481A', { opacity: 0.35 }) +
    elli(x - r * 0.36, y - r * 0.42, r * 0.24, r * 0.13, '#FFFFFF', -38, { opacity: 0.8 });
}

// ------------------------------------------------------------------ đá
function ice(x, y, s, rot, { o = 1, tall = 1 } = {}) {
  const t = at(x, y, rot, s), a = 0.88, h = 0.52 * tall;
  const p0 = [0.06, -h - 0.42], p1 = [a, -h], p2 = [a * 0.94, h], p3 = [0.02, h + 0.44], p4 = [-a * 0.94, h - 0.02], p5 = [-a, -h - 0.02], c = [-0.02, -h + 0.42];
  const f = (l, r) => roundPoly(t.all(l), r * s);
  return g(el(f([p0, p1, p2, p3, p4, p5], 0.2), '#FFFFFF', { opacity: 0.38 }) +
    el(f([p5, p0, p1, c], 0.16), '#FFFFFF', { opacity: 0.62 }) + el(f([p5, c, p3, p4], 0.14), '#FFFFFF', { opacity: 0.26 }) + el(f([c, p1, p2, p3], 0.14), '#8FA82A', { opacity: 0.2 }) +
    line(poly(t.all([[lerp(p5[0], c[0], 0.16), lerp(p5[1], c[1], 0.16)], c, [lerp(p1[0], c[0], 0.16), lerp(p1[1], c[1], 0.16)]]), false) + poly(t.all([c, [0.01, h + 0.26]]), false), '#FFFFFF', 1.1, { opacity: 0.8 }) +
    line(open(t.all([[-0.68, -0.2], [-0.66, 0.24]])), '#FFFFFF', 1.8, { opacity: 0.8 }), { opacity: o === 1 ? undefined : o });
}

export default () => {
  const R = rng('nuoc-mia');
  // ---------------------------------------------------------------- hình ly
  const ry = (r) => r * 0.16;
  const cup = (i, y0, y1, dip = 5) => { const a = hw(y0) - i, b = hw(y1) - i, c = 7; return `M${num(CX - a)} ${num(y0)}L${num(CX - b - 0.4)} ${num(y1 - c)}Q${num(CX - b)} ${num(y1)} ${num(CX - b + c)} ${num(y1 + 1.4)}Q${CX} ${num(y1 + dip)} ${num(CX + b - c)} ${num(y1 + 1.4)}Q${num(CX + b)} ${num(y1)} ${num(CX + b + 0.4)} ${num(y1 - c)}L${num(CX + a)} ${num(y0)}z`; };
  const outer = cup(0, TOP, BOT - 1, 4.4), inner = cup(3.2, TOP + 1, BOT - 9, 4);
  const s = [];

  // ---------------------------------------------------------------- bóng đất
  s.push(elli(126, 221, 100, 9, rad([[0, '#0C3B22', 0.34], [0.6, '#0C3B22', 0.2], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5])));
  s.push(elli(84, 220.5, 50, 6, rad([[0, '#0C3B22', 0.45], [0.7, '#0C3B22', 0.25], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5])));

  // ---------------------------------------------------------------- hai khúc mía
  s.push(cane(145, 213, 169, 20, 11.6, { nodes: [44, 112, 172], peel: 74, seed: 1 }));
  s.push(cane(171, 214, 207, 58, 11.2, { nodes: [62, 124], peel: 42, seed: 2 }));

  // ---------------------------------------------------------------- lớp sau của ly
  s.push(el(outer, linU([[0, '#D8EEDD', 0.55], [0.5, '#F4FBF4', 0.35], [1, '#C5E2CC', 0.6]], CX - RT, 0, CX + RT, 0)));
  s.push(elli(CX, TOP, RT, ry(RT), '#EAF6EE', 0, { opacity: 0.6 }), elli(CX, TOP, RT - 1, ry(RT) - 0.8, 'none', 0, { stroke: '#B9D9C0', 'stroke-width': 1.4 }));

  // ---------------------------------------------------------------- nước mía
  s.push(el(inner, linU([[0, '#F8F08A'], [0.3, '#EDE55A'], [0.68, '#D6DA42'], [1, '#B4C234']], 0, 70, 0, 214)));
  // ống hút
  const sx = (y) => lerp(98, 57, (200 - y) / 186), sr = (Math.atan2(186, 41) * 180) / Math.PI;
  const straw = (y0, y1, w) => [[sx(y0) - w, y0], [sx(y1) - w, y1], [sx(y1) + w, y1], [sx(y0) + w, y0]];
  const inside = [];
  inside.push(el(poly(straw(80, 200, 5)), '#2F9A3C', { opacity: 0.3 }), el(poly(straw(80, 200, 5).map(([a, b], i) => [a + (i > 1 ? -7 : 1), b])), '#F7FFC0', { opacity: 0.35 }));
  // khối sáng trong lòng nước
  inside.push(el(closed([[CX - 40, 90], [CX - 22, 84], [CX - 20, 150], [CX - 24, 206], [CX - 36, 206], [CX - 38, 150]], 0.14), '#FFFBB8', { opacity: 0.34 }));
  inside.push(el(closed([[CX + 34, 80], [CX + 54, 76], [CX + 44, 212], [CX + 24, 214], [CX + 31, 150]], 0.14), '#8C9C1C', { opacity: 0.22 }));
  // đá và tắc trong ly
  inside.push(ice(47, 106, 16, -14, { o: 0.9 }), ice(106, 134, 17, 17, { o: 0.85 }), ice(58, 141, 14, 10, { o: 0.6 }), ice(104, 101, 15.5, -9, { o: 0.95 }), ice(97, 172, 12, -16, { o: 0.4 }));
  inside.push(halfTac(66, 171, 19, { rot: -14, k: 0.94, seed: 3, sh: false }), elli(66, 171, 21, 20, '#DCDB4A', 0, { opacity: 0.16 }));
  // tăm bọt li ti
  const fiz = Array.from({ length: 24 }, () => { const y = R.r(94, 206), h = hw(y) - 8; return [CX + R.pm(h), y]; });
  inside.push(dabs(fiz.slice(0, 16), '#FFFDD8', 1.5, { opacity: 0.75 }), dabs(fiz.slice(16), '#FFFDD8', 2.6, { opacity: 0.5 }));
  s.push(clip(inner, inside.join('')));

  // ---------------------------------------------------------------- bọt
  const fl = CX - hw(82) + 3.4, fr = CX + hw(82) - 3.4;
  const top = [[CX - RT + 5, TOP - 1], [CX - 45, 47.4], [CX - 35, 42.6], [CX - 24, 43.4], [CX - 11, 39], [CX + 6, 38], [CX + 20, 40.5], [CX + 33, 42], [CX + 44, 47.4], [CX + RT - 5, TOP - 1]];
  const low = [[fr, 80], [CX + 36, 88], [CX + 24, 85], [CX + 12, 91], [CX - 2, 87], [CX - 14, 92], [CX - 27, 87], [CX - 38, 91], [fl, 82]];
  const F = [...top, ...low], fd = closed(F, 0.15);
  s.push(clip(inner, el(closed([...low.map(([a, b]) => [a, b + 4]), [fl, 70], [fr, 70]], 0.14), '#8A9420', { opacity: 0.22 })));
  s.push(el(fd, linU([[0, '#FFFFF2'], [0.45, '#FCF7CE'], [0.8, '#F5EEA8'], [1, '#EADF7E']], CX - 20, 38, CX + 6, 94)));
  const foam = (list) => {
    const by = new Map(); for (const [x, y, r] of list) { const q = Math.max(1, Math.round(r * 1.7) / 1.7); by.set(q, [...(by.get(q) ?? []), [x, y]]); }
    let o = '';
    for (const [r, l] of [...by].sort((a, b) => a[0] - b[0])) {
      const mv = (k, j) => ({ transform: `translate(${num(r * k)} ${num(r * j)})` });
      o += dabs(l, '#D3C868', r * 2, { opacity: 0.55 }) + dabs(l, '#FFFDE8', r * 1.76, mv(-0.09, -0.12));
      if (r > 1.6) o += dabs(l, '#F3ECB4', r * 0.9, { opacity: 0.7, ...mv(0.16, 0.2) }) + dabs(l, '#FFFFFF', r * 0.7, mv(-0.3, -0.36));
    }
    return o;
  };
  const bub = [];
  for (let i = 0; i < 5000 && bub.length < 128; i++) {
    const n = bub.length, r = n < 7 ? R.r(3.4, 4.3) : n < 46 ? R.r(2, 3) : R.r(0.9, 1.7), x = CX + R.pm(49), y = R.r(38, 89);
    const e = Math.abs(x - CX) / 50, ytop = 38.5 + 13 * e ** 2.4 + r * 0.4;
    if (y > ytop && y < 90 - r && Math.abs(x - CX) < hw(y) - 3.4 - r && bub.every(([a, b, q]) => Math.hypot(a - x, b - y) > (q + r) * 0.95)) bub.push([x, y, r]);
  }
  // viền bọt lổn nhổn trên đỉnh
  s.push(foam([...top.slice(1, -1).flatMap(([x, y], i, a) => (a[i + 1] ? [[x, y + 1, 2.6], [(x * 2 + a[i + 1][0]) / 3, (y * 2 + a[i + 1][1]) / 3 + 0.8, 1.8], [(x + a[i + 1][0] * 2) / 3, (y + a[i + 1][1] * 2) / 3 + 1, 2.2]] : [[x, y + 1, 2.2]])), ...bub]));
  s.push(clip(fd, el(closed([[CX + 26, 38], [CX + 52, 48], [CX + 50, 92], [CX + 30, 94], [CX + 36, 66]], 0.14), '#B9AE3C', { opacity: 0.16 })));

  // ---------------------------------------------------------------- đá nhô, tắc trên mặt bọt, ống hút
  s.push(ice(CX + 32, 41, 13.5, 14));
  const stw = straw(14, 57, 5.2), sg = linU([[0, '#7EDB6A'], [0.35, '#3DB650'], [1, '#157A38']], sx(35) - 5, 0, sx(35) + 5, 0);
  s.push(el(poly([stw[0], stw[1], stw[2], stw[3]]), sg));
  let bands = ''; for (let y = 20; y < 60; y += 10) bands += poly([[sx(y) - 5.2, y], [sx(y + 3) + 5.2, y - 4], [sx(y) + 5.2, y], [sx(y + 4) - 5.2, y + 4]]);
  s.push(clip(poly(stw), el(bands, '#F3FFE0', { opacity: 0.85 }) + el(poly(straw(14, 57, 5.2).map(([a, b], i) => [a + (i > 1 ? 0 : 7.6), b])), '#0C5A2A', { opacity: 0.25 })), line(open([[sx(17) - 2.6, 17], [sx(52) - 2.6, 52]]), '#FFFFFF', 1.7, { opacity: 0.7 }));
  s.push(elli(sx(14), 14, 5.2, 1.9, '#0F5C2B'), elli(sx(14), 14, 5.2, 1.9, 'none', 0, { stroke: '#A6EE8E', 'stroke-width': 1 }));
  s.push(halfTac(CX + 8, 41, 17, { rot: 8, k: 0.9, seed: 2 }));
  // bọt trào lên che chân ống hút, chân tắc
  const lap = []; for (let x = 54; x < 122; x += R.r(2.2, 3.4)) lap.push([x, 57.4 + R.pm(2) - ((x - CX) / 40) ** 2 * 1.4, R.r(1.6, 3.1)]);
  for (const x of [63, 69.5, 78, 87, 97]) lap.push([x, 54.4 + R.pm(1), R.r(2.6, 3.4)]);
  s.push(foam(lap));

  // ---------------------------------------------------------------- lớp trước của ly
  s.push(clip(outer, el(`M${CX - RT} ${TOP}L${CX - RB - 1} ${BOT + 4}h5L${CX - RT + 4.4} ${TOP}z`, '#FFFFFF', { opacity: 0.45 }) + el(`M${CX + RT} ${TOP}L${CX + RB + 1} ${BOT + 4}h-5L${CX + RT - 4.4} ${TOP}z`, '#5F8F6A', { opacity: 0.28 })));
  // đáy dày
  const yb = BOT - 8;
  s.push(clip(outer, el(`M${CX - 50} ${yb}Q${CX} ${yb + 6} ${CX + 50} ${yb}V230H${CX - 50}z`, linU([[0, '#F2FBEF', 0.75], [0.4, '#CFE6A8', 0.75], [1, '#86AE6E', 0.8]], CX - 36, 210, CX + 36, 222)) + line(`M${CX - 33} ${yb + 3.6}Q${CX - 4} ${yb + 7.4} ${CX + 20} ${yb + 5}`, '#FFFFFF', 1.8, { opacity: 0.85 }) + line(`M${CX - 32} ${yb - 0.6}Q${CX} ${yb + 5.4} ${CX + 32} ${yb - 0.6}`, '#7E9A26', 1, { opacity: 0.5 })));
  // gờ nhựa
  for (const y of [190, 196]) { const h = hw(y) - 0.6; s.push(line(`M${num(CX - h)} ${y}Q${CX} ${y + 9} ${num(CX + h)} ${y}`, '#FFFFFF', 1.2, { opacity: 0.38 }), line(`M${num(CX - h)} ${y + 1.6}Q${CX} ${y + 10.6} ${num(CX + h)} ${y + 1.6}`, '#6E7F1A', 0.9, { opacity: 0.22 })); }
  // vệt sáng dài
  s.push(el(`M${CX - 43} 74Q${CX - 40} 70 ${CX - 38} 75L${CX - 32.6} 176Q${CX - 34} 184 ${CX - 36} 176z`, '#FFFFFF', { opacity: 0.7 }), line(`M${CX - 33.6} 188l.6 8`, '#FFFFFF', 2.6, { opacity: 0.6 }), line(`M${CX + 43} 78L${CX + 35.4} 180`, '#FFFFFF', 2, { opacity: 0.42 }));
  // miệng ly
  const rimF = (r, dy) => `M${num(CX - r)} ${TOP + dy}A${num(r)} ${num(ry(r))} 0 0 0 ${num(CX + r)} ${TOP + dy}`;
  s.push(line(rimF(RT, 1.8), '#6FA07A', 2.2, { opacity: 0.35 }), line(rimF(RT, 0), '#FFFFFF', 2.8, { opacity: 0.92 }), line(rimF(RT - 1.6, 3.4), '#FFFFFF', 0.9, { opacity: 0.45 }));

  // giọt đọng
  for (const [x, y, a] of [[104, 113, 2.4], [92, 153, 2.1], [112, 156, 2.7], [48, 131, 2], [52, 196, 2.2], [103, 190, 2.3], [84, 119, 1.7], [74, 200, 1.7], [109, 84, 1.8]]) {
    s.push(elli(x + 0.5, y + 0.9, a * 0.9, a * 1.15, '#6E7F1A', 0, { opacity: 0.34 }), elli(x, y, a * 0.9, a * 1.15, rad([[0, '#FFFFFF', 0.95], [0.5, '#F7FBC8', 0.6], [1, '#FFFFFF', 0.9]])));
  }

  // ---------------------------------------------------------------- tắc dưới đất
  const gs = (x, y, r) => elli(x + 2, y, r * 1.15, r * 0.28, rad([[0, '#0C3B22', 0.5], [0.5, '#0C3B22', 0.34], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]));
  s.push(gs(203, 218, 17), wholeTac(203, 204, 14.5, 1), leaf(204, 191, { rot: -24, len: 21, w: 11, seed: 4, kind: 'basil', sh: 0.2 }), line('M203.4 192.6l.8-3.4', '#5C7A22', 2.2));
  s.push(gs(136, 220, 19), halfTac(135, 203, 18, { rot: -9, k: 0.88, seed: 5 }));
  s.push(gs(173, 222, 19), halfTac(172, 205, 17.5, { rot: 12, k: 0.8, seed: 6 }));
  const out = s.flat(9).join('').replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replaceAll('#FFFFFF', '#fff');
  return svg([g(out, { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]);
};
