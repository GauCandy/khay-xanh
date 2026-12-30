// Trà chanh giã tay: ly cao đầy đá, trà nhài vàng nhạt, chanh giã áp vào thành ly, nhánh bạc hà.
import {
  svg, rng, at, el, line, poly, elli, g, dabs, clip, closed, open, inset, crescent, body, blobPts, arcPts, tube, along, scatter,
  lin, linU, rad, radU, Pen, r1, num, lerp, DEG,
} from '../kit.mjs';

const CX = 120, TOP = 51, BOT = 214, K = 0.5523;
const H = (y) => lerp(67, 49, (y - TOP) / (BOT - TOP)); // nửa bề rộng thân ly tại y

/** Thân trụ thuôn: thành thẳng, góc bo, đáy là nửa elip. i = lùi vào từ thành ngoài. */
function cup(y0, y1, i, ry, rnd = 7) {
  const a = H(y0) - i, b = H(y1 - rnd) - i, q = b - 2.4, p = new Pen();
  p.M(CX - a, y0).L(CX - b, y1 - rnd);
  p.C(CX - b + 0.6, y1 - rnd * 0.3, CX - q * 0.94, y1 + ry * 0.45, CX - q * 0.72, y1 + ry * 0.7);
  p.C(CX - q * 0.45, y1 + ry * 1.03, CX + q * 0.45, y1 + ry * 1.03, CX + q * 0.72, y1 + ry * 0.7);
  p.C(CX + q * 0.94, y1 + ry * 0.45, CX + b - 0.6, y1 - rnd * 0.3, CX + b, y1 - rnd);
  return p.L(CX + a, y0).Z().d;
}
/** Nửa elip trước (k=1) hoặc sau (k=-1). */
const halfEll = (y, rx, ry, k = 1) => new Pen().M(CX - rx, y).C(CX - rx, y + k * ry * K * 1.2, CX - rx * K, y + k * ry, CX, y + k * ry).C(CX + rx * K, y + k * ry, CX + rx, y + k * ry * K * 1.2, CX + rx, y).d;

/** Đa giác bo góc. */
function rounded(pts, r) {
  const n = pts.length, p = new Pen();
  const cut = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(0.45, r / l); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
  pts.forEach((v, i) => {
    const A = cut(v, pts[(i - 1 + n) % n]), B = cut(v, pts[(i + 1) % n]);
    if (i) p.L(...A); else p.M(...A);
    const x = r1(B[0] - p.x), y = r1(B[1] - p.y);
    p.d += `q${num(v[0] - p.x)} ${num(v[1] - p.y)} ${num(x)} ${num(y)}`; p.x = r1(p.x + x); p.y = r1(p.y + y);
  });
  return p.Z().d;
}

/** Viên đá ba mặt trong suốt. e = cạnh. */
function ice(x, y, e, rot, { o = 1, seed = 1, dry = false } = {}) {
  const R = rng('ice' + seed), t = at(x, y, rot, e), j = () => R.pm(0.05);
  const O = [0.02 + j(), -0.1 + j()], L = [-0.8 + j(), -0.46 + j()], T = [0.03 + j(), -0.82 + j()], Q = [0.8 + j(), -0.42 + j()];
  const L2 = [-0.7 + j(), 0.44 + j()], B = [0.03 + j(), 0.86 + j()], Q2 = [0.72 + j(), 0.46 + j()];
  const f = (pts, k = 1) => { const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]); return rounded(t.all(pts.map((p) => [lerp(c[0], p[0], k), lerp(c[1], p[1], k)])), e * 0.17); };
  const sil = rounded(t.all([L, T, Q, Q2, B, L2]), e * 0.22);
  return g(
    el(sil, dry ? '#4F8A5C' : '#8A7E0A', { opacity: 0.26, transform: 'translate(1.3 2.2)' }) +
    el(sil, dry ? '#CBE7D8' : '#E3EDB6', { opacity: dry ? 0.85 : 0.72 }) +
    el(f([L, T, Q, O], 0.93), lin(['#FFFFFF', '#F6FFF0']), { opacity: 0.86 }) +
    el(f([L, O, B, L2], 0.92), lin([[0, '#FFFFFF', 0.72], [1, '#FFFFFF', 0.22]]), {}) +
    el(f([O, Q, Q2, B], 0.92), lin([[0, '#9CCDB0', 0.7], [1, '#E4F6E2', 0.5]]), {}) +
    line(open(t.all([[L[0] * 0.8, L[1] * 0.75], [O[0], O[1] + 0.02], [O[0] + 0.01, 0.6]]), 0.02), '#FFFFFF', 1.3, { opacity: 0.95 }) +
    dabs([[[-0.5, 0.02], [-0.46, 0.3]], [[0.32, 0.42], [0.5, 0.29]]].map(([a, b]) => { const p = t(...a), q = t(...b); return [...p, q[0] - p[0], q[1] - p[1]]; }), '#FFFFFF', 1.5, { opacity: 0.88 }),
    { opacity: o < 1 ? o : undefined });
}

/**
 * Lát chanh cắt ngang có bề dày. sq = độ dẹt phối cảnh, tilt = hướng trục dẹt,
 * th = vector bề dày (vỏ lộ ra), a0..a1 = phần còn lại của lát (nửa lát, miếng giã).
 */
function lime(x, y, { r = 24, rot = 0, sq = 1, tilt = 0, th = [2.4, 3], seed = 1, a0 = 0, a1 = 360, n = 9, sh = 0.3, wob = 0.03, lite = false } = {}) {
  const R = rng('lm' + seed), A = at(0, 0, rot), B = at(x, y, tilt, 1, sq), t = (px, py) => B(...A(px, py));
  t.all = (p) => p.map((q) => t(...q));
  const full = a1 - a0 >= 360, span = a1 - a0;
  const ring = (rr, pad = 0) => {
    if (full) return blobPts(rr, rr * 0.985, { seed: 'r' + seed, n: 10, wob });
    const m = Math.max(5, Math.round(span / 22)), arc = arcPts(0, 0, rr, a0 + pad, a1 - pad, m).map(([p, q]) => { const k = 1 + R.pm(wob * 0.6); return [p * k, q * k]; });
    const back = arcPts(0, 0, rr * 0.45, a1 - pad, a0 + pad, 4).map(([p, q]) => [p * 0.35 + R.pm(1), q * 0.35 + R.pm(1)]);
    return [...arc, ...back];
  };
  const k = full ? 1 / 6 : 0.11;
  const P = t.all(ring(r)), W = t.all(ring(r - 1.9, 1.4)), d = closed(P, k);
  let s = el(d, '#4A5206', { opacity: sh, transform: `translate(${full ? th[0] + 1.6 : 1.8} ${full ? th[1] + 2.6 : 3})` });
  for (const u of [1, 0.5]) s += el(d, u === 1 ? '#1E7530' : '#2F9436', { transform: `translate(${th[0] * u} ${th[1] * u})` });
  s += el(d, lin(['#8FDB4A', '#46AB36', '#22803A'])) + el(closed(W, k), lin(['#FBFDE2', '#EDF6BE']));
  let seg = '', deep = ''; const ves = [], glint = [];
  const cells = full ? n : Math.max(2, Math.round((n * span) / 360)), step = span / cells, on = (a, q) => [Math.cos(a * DEG) * r * q, Math.sin(a * DEG) * r * q];
  const seg2 = (p, q) => { const u = t(...p), v = t(...q); return [...u, v[0] - u[0], v[1] - u[1]]; };
  for (let i = 0; i < cells; i++) {
    const m = a0 + (i + 0.5) * step, w = step - 5.5 + R.pm(1.6), q = R.r(0.8, 0.845);
    const ds = poly(t.all([on(m, R.r(0.15, 0.2)), on(m - w * 0.45, q * 0.93), on(m - w * 0.24, q * 0.965), on(m, q * 0.975), on(m + w * 0.24, q * 0.965), on(m + w * 0.45, q * 0.93)]));
    if (i % 3 === 1) deep += ds; else seg += ds;
    for (const z of [-0.29, 0.02, 0.29]) ves.push(seg2(on(m + w * z * 0.9, R.r(0.3, 0.44)), on(m + w * z, R.r(0.6, 0.73))));
    if (R.chance(0.72)) glint.push(seg2(on(m - w * 0.27, 0.75), on(m + w * 0.05, 0.76)));
  }
  // viền cùng màu, nối tròn: góc múi mềm mà path vẫn ngắn
  for (const [p, c] of [[seg, rad(['#F0FBA0', '#CBEA5E', '#9BD03E'])], [deep, rad(['#E4F68C', '#B8E04E', '#86C337'])]]) s += el(p, c, { stroke: c, 'stroke-width': r * 0.075 });
  if (lite) return s;
  s += dabs(ves, '#F8FFC4', r * 0.042, { opacity: 0.68 }) + dabs(glint, '#FFFFFF', r * 0.062, { opacity: 0.9 });
  if (full) s += el(crescent(P, { w: 1.5, e: 0.4, cut: 0.25 }), '#EAFFB8', { opacity: 0.8 });
  return s;
}

/** Múi chanh giã dập: vỏ xanh có lỗ tinh dầu ở trên, mặt cắt với các múi mọng quay ra trước. */
function chunk(x, y, { s = 1, rot = 0, seed = 1 } = {}) {
  const R = rng('ck' + seed), t = at(x, y, rot, s);
  const P = t.all([[-20, 1], [-17, -8], [-8.5, -14.6], [3, -15.6], [13.5, -11], [19.6, -1.4], [12, -4.4], [2, -5.8], [-9, -4.4]]);
  const F = [[-20, 1], [-9, -5.4], [2, -7], [12, -5.4], [19.6, -1.4], [14.5, 5.4], [7.4, 9.4], [0.6, 10.8], [-7, 10], [-14.6, 6.4]];
  let seg = ''; const ves = [];
  const top = [[-16.6, 0.4], [-9.6, -2.8], [-2.4, -4.4], [5, -4.4], [11.6, -3], [16.8, -0.6]], low = [[-10.6, 5.8], [-6, 7.6], [-1.6, 8.6], [2.6, 8.5], [6.8, 7.2], [11.4, 4.8]];
  for (let i = 0; i < 5; i++) {
    const m = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], a = m(top[i], top[i + 1], 0.09), b = m(top[i], top[i + 1], 0.91), c = m(low[i], low[i + 1], 0.86), d = m(low[i], low[i + 1], 0.14);
    seg += closed(t.all([a, b, c, d]), 0.1);
    for (const u of [0.3, 0.68]) { const p = t(...m(m(a, b, u), m(d, c, u), 0.2)), q = t(...m(m(a, b, u), m(d, c, u), R.r(0.6, 0.8))); ves.push([...p, q[0] - p[0], q[1] - p[1]]); }
  }
  const pores = scatter(inset(P, 2.6 * s), 17, R, 3.3 * s);
  return body(t.all(F), { fill: lin(['#FBFEE2', '#E9F5B6']), sh: 0.3, shC: '#4A5206', shD: [1.8, 3] }) + el(seg, lin(['#EEFA9C', '#C4E656', '#93CC3A'])) + dabs(ves, '#FBFFD2', 1.1 * s, { opacity: 0.75 }) +
    body(P, { fill: lin(['#8EDB48', '#43A937', '#1C7634']), sh: 0.16, shC: '#4A5206', shD: [0.2, 1.2], lo: '#0E5A2C', loW: 3 * s, loO: 0.3, hi: '#E6FFB0', hiW: 2.6 * s, hiE: 1.8 * s, hiO: 0.75 }) +
    dabs(pores, '#1A6E30', 1.1 * s, { opacity: 0.42 }) + dabs(pores.map(([a, b]) => [a - 0.5, b - 0.6]), '#C9F58A', 0.6 * s, { opacity: 0.7 });
}

/** Lá bạc hà non: phiến tròn, răng cưa nhẹ, nửa sáng nửa tối. */
function mintLeaf(x, y, rot, len, w, k = 0) {
  const t = at(x, y, rot), prof = (u) => Math.sin(Math.PI * u ** 0.72) ** 0.72, up = [], dn = [], N = 8;
  for (let i = 1; i < N; i++) { const u = i / N, z = i % 2 ? 1.05 : 0.93; up.push([u * len, -w / 2 * prof(u) * z]); dn.unshift([u * len, w / 2 * prof(u) * z]); }
  const mid = [[0, 0], [len * 0.5, -w * 0.05], [len, 0]], A = t.all([[0, 0], ...up, [len, 0], ...dn]), lit = Math.sin((rot - 90) * DEG) * -0.785 + Math.cos((rot - 90) * DEG) * -0.62 > 0;
  const dark = closed(t.all([[0, 0], [len * 0.5, -w * 0.05], [len, 0], ...(lit ? dn : [...up].reverse())]), 0.14);
  const veins = []; for (const u of [0.2, 0.4, 0.6]) for (const q of [-1, 1]) { const a = t(u * len, -w * 0.04), b = t((u + 0.17) * len, q * w * 0.37 * prof(u + 0.17)); veins.push([...a, b[0] - a[0], b[1] - a[1]]); }
  return el(closed(A), '#0F4A22', { opacity: 0.28, transform: 'translate(.7 1.3)' }) + el(closed(A), lin(k ? ['#C9F27A', '#86D04A', '#4FB040'] : ['#A9E65C', '#5CBF42', '#2B8F3A'])) + el(dark, '#137033', { opacity: 0.32 }) +
    line(open(t.all(mid)), '#E6FBB0', 1.1, { opacity: 0.9 }) + dabs(veins, '#DDF7A2', 0.7, { opacity: 0.6 }) + (len > 20 && lit ? el(crescent(A, { w: 1.5, e: 0.7, cut: 0.3 }), '#F4FFD2', { opacity: 0.65 }) : '');
}

/** Ống hút. */
function straw(x0, y0, x1, y1, w) {
  const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, h = w / 2;
  const q = (x, y, k) => [x + nx * h * k, y + ny * h * k], bar = (a, b) => new Pen().M(...q(x0, y0, a)).L(...q(x1, y1, a)).L(...q(x1, y1, b)).L(...q(x0, y0, b)).Z().d;
  const rot = Math.atan2(ny, nx) / DEG, m0 = q(x0, y0, -1), m1 = q(x0, y0, 1);
  return el(bar(-1, 1), linU(['#E89A08', '#FFC928', '#FFDB57', '#FFC21C', '#DE8C05'], ...m1, ...m0)) + el(bar(0.62, 0.22), '#FFF7CF', { opacity: 0.9 }) +
    elli(x0, y0, h, h * 0.42, '#FFE58A', rot) + elli(x0, y0 + 0.2, h * 0.7, h * 0.26, '#A86604', rot);
}

export default () => {
  const R = rng('tra-chanh');
  const SURF = 72, srx = H(SURF) - 4.2, sry = 9.4;
  const glass = cup(TOP, BOT, 0, 7.6), tea = cup(SURF, 202, 4.2, 6.4, 8);
  const inner = new Pen().M(CX - 90, -10).L(CX + 90, -10).L(CX + H(TOP) - 2.6, TOP).L(CX + H(196) - 4.2, 196).C(CX + 40, 209, CX + 20, 209, CX, 209).C(CX - 20, 209, CX - 40, 209, CX - H(196) + 4.2, 196).L(CX - H(TOP) + 2.6, TOP).Z().d;

  // ------------------------------------------------ lớp sau
  const back = el(glass, linU([[0, '#CFE8D8', 0.62], [0.3, '#EAF6EE', 0.34], [0.72, '#EAF6EE', 0.3], [1, '#BFDFCB', 0.6]], 53, 0, 187, 0)) +
    elli(CX, TOP, H(TOP), 10.6, '#EAF6EE', 0, { opacity: 0.5 }) + line(halfEll(TOP, H(TOP) - 0.8, 10, -1), '#FFFFFF', 1.7, { opacity: 0.85 }) + line(halfEll(TOP + 0.9, H(TOP) - 2.6, 9, -1), '#8FBFA2', 0.8, { opacity: 0.55 });

  // ------------------------------------------------ trong ly
  const teaFill = el(tea, linU([[0, '#FBF3A6'], [0.35, '#F9EA7C'], [0.75, '#F5DB54'], [1, '#EDC83A']], 0, SURF, 0, 209));
  const glow = el(tea, radU([[0, '#FFFDD0', 0.85], [1, '#FFFDD0', 0]], 104, 118, 62));
  const deepLimes = g(
    lime(154, 118, { r: 22, rot: 20, sq: 0.8, tilt: 70, seed: 'd1', sh: 0.12, lite: true }), { opacity: 0.55 });

  const iceIn = [
    ice(84, 92, 19, -14, { seed: 1 }), ice(126, 90, 20, 12, { seed: 2 }), ice(163, 96, 17, -22, { seed: 3 }),
    ice(134, 128, 20, -9, { seed: 4 }), ice(77, 160, 18, 16, { seed: 5 }), ice(116, 164, 19, -20, { seed: 6 }),
    ice(161, 136, 16, 20, { seed: 7 }), ice(152, 192, 15, -12, { seed: 9 }),
  ].join('');

  const front = lime(86, 203, { r: 20, seed: 'f4', a0: 196, a1: 344, rot: -20, wob: 0.05, th: [-1.4, -2.6] }) +
    lime(96, 122, { r: 27, rot: 12, sq: 0.95, tilt: 20, seed: 'f1', th: [2.8, 3.2] }) +
    chunk(149, 107, { s: 1, rot: 20, seed: 'c1' }) +
    lime(98, 180, { r: 25, rot: 6, sq: 0.94, seed: 'f3', a0: 186, a1: 354, wob: 0.05, th: [-1.6, -3] }) +
    lime(146, 159, { r: 25.5, rot: -18, sq: 0.9, tilt: -35, seed: 'f2', th: [-2.6, 3.4] }) +
    chunk(118, 195, { s: 0.92, rot: -10, seed: 'c2' });

  // tép chanh và bọt khí li ti
  const pulp = Array.from({ length: 13 }, () => { const y = R.r(84, 200), a = R.r(0, 180) * DEG, q = R.r(0.8, 3); return [CX + R.pm(H(y) - 12), y, Math.cos(a) * q, Math.sin(a) * q]; });
  const fizz = Array.from({ length: 24 }, () => { const y = R.r(80, 200); return [CX + R.pm(H(y) - 9), y]; });

  // ------------------------------------------------ mặt trà và phần nhô lên
  const surface = elli(CX, SURF, srx, sry, linU(['#FFFBC8', '#FBF0A0', '#F4DE66'], 0, SURF - sry, 0, SURF + sry)) + line(halfEll(SURF, srx - 0.6, sry - 0.4, 1), '#FFFFE4', 1.5, { opacity: 0.95 });
  const above = ice(150, 59, 19, 16, { seed: 21, dry: true }) + ice(114, 58, 20, -10, { seed: 22, dry: true }) +
    lime(80, 52, { r: 25, rot: 8, sq: 0.94, tilt: -20, seed: 't1', th: [3, 2.6] }) + ice(132, 69, 15, 24, { seed: 23, dry: true });
  const mint = mintLeaf(123, 55, -168, 31, 19) + mintLeaf(123, 55, -16, 30, 18) + mintLeaf(122, 55, -126, 34, 21) + mintLeaf(123, 55, -58, 33, 20) + mintLeaf(122, 56, -94, 30, 18, 1) + mintLeaf(121, 57, -146, 15, 11, 1) + mintLeaf(124, 57, -38, 14, 11, 1);

  // ------------------------------------------------ lớp trước
  const vol = el(tea, linU([[0, '#8C8A08', 0.42], [0.1, '#A8A010', 0.12], [0.24, '#FFFFFF', 0], [0.76, '#FFFFFF', 0], [0.92, '#A8930C', 0.16], [1, '#7E7A06', 0.46]], CX - 62, 0, CX + 62, 0));
  const foam = []; for (let i = 0; i < 26; i++) { const a = R.r(8, 172) * DEG; foam.push([CX + Math.cos(a) * (srx - 2.4), SURF + Math.sin(a) * (sry - 0.6) + R.pm(1), R.r(0.8, 2.1)]); }
  const big = foam.filter((p) => p[2] > 1.4).map((p) => p.slice(0, 2)), tiny = foam.filter((p) => p[2] <= 1.4).map((p) => p.slice(0, 2));
  const foamS = dabs(big, '#FFFFFF', 3.8, { opacity: 0.62 }) + dabs(tiny, '#FFFFFF', 2.2, { opacity: 0.7 }) + dabs(big.map(([x, y]) => [x - 0.5, y - 0.5]), '#FFFFFF', 1.2);
  const base = el(new Pen().M(CX - H(200) + 0.6, 200).C(CX - 46, 209, CX - 30, 210.4, CX, 210.4).C(CX + 30, 210.4, CX + 46, 209, CX + H(200) - 0.6, 200).L(CX + H(207), 207).C(CX + 47, 215, CX + 35, 221.4, CX, 221.6).C(CX - 35, 221.4, CX - 47, 215, CX - H(207), 207).Z().d,
    linU([[0, '#D9EFC0', 0.95], [0.4, '#F7FCE0', 0.95], [0.62, '#CFE9B4', 0.95], [1, '#9FCDA0', 0.95]], 0, 204, 0, 222)) +
    line(open([[84, 213], [102, 216.4], [122, 217.2], [140, 216.2]]), '#FFFFFF', 2.6, { opacity: 0.9 }) + line(open([[96, 211.6], [120, 213], [150, 211]]), '#F4DC5A', 1.8, { opacity: 0.7 }) + line(open([[76, 212], [92, 218.4], [120, 220.8], [148, 218.4], [164, 212]]), '#6FAE86', 1, { opacity: 0.6 });
  const hiL = el(closed(tube(along([[63.5, 66], [67.4, 104], [71.6, 146], [75, 182]], 9), (u) => 0.5 + 2.1 * Math.sin(Math.PI * (0.08 + u * 0.84)) ** 0.8)), '#FFFFFF', { opacity: 0.72 }) + line(open([[76.2, 189], [77, 196]]), '#FFFFFF', 3, { opacity: 0.6 });
  const hiR = line(open([[176.6, 74], [172.4, 116], [167.6, 164]]), '#FFFFFF', 1.8, { opacity: 0.42 });
  const edge = line(`M${CX - H(TOP) + 0.6} ${TOP}L${CX - H(206) + 0.6} 206M${CX + H(TOP) - 0.6} ${TOP}L${CX + H(206) - 0.6} 206`, '#7DB692', 1.1, { opacity: 0.55 });
  const rim = line(halfEll(TOP, H(TOP) - 0.6, 10.4, 1), '#8CC0A0', 3.4, { opacity: 0.4, transform: 'translate(0 .9)' }) + line(halfEll(TOP, H(TOP) - 0.6, 10.4, 1), '#FFFFFF', 2.6, { opacity: 0.92 });
  const big2 = [[86, 82], [167, 86], [124, 146], [172, 128], [160, 188]], small2 = [[110, 104], [72.5, 140], [133, 198], [121, 178], [136, 82], [153, 141], [106, 158]];
  const drops = [[big2, 4.5], [small2, 3.2]].map(([L, w]) => { const D = (dx, dy, l) => L.map(([x, y]) => [x + dx, y + dy, 0, l]); return dabs(D(0.6, 0.4, 1.2), '#6E7A10', w, { opacity: 0.32 }) + dabs(D(0, -0.5, 1.1), '#F4FBE8', w, { opacity: 0.6 }) + dabs(D(-w * 0.15, -w * 0.24, 0), '#FFFFFF', w * 0.4); }).join('') +
    dabs([[167, 74, 0, 7], [124, 135, 0, 6]], '#FFFFFF', 1.3, { opacity: 0.38 });

  const shadow = elli(127, 219, 72, 12, rad([[0, '#0C3B22', 0.42], [0.6, '#0C3B22', 0.26], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5])) + elli(123, 219, 56, 7, rad([[0, '#0C3B22', 0.4], [0.7, '#0C3B22', 0.26], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]));

  const art = svg([
    '<g stroke-linecap="round" stroke-linejoin="round">',
    back, teaFill, glow, clip(tea, deepLimes), g(clip(tea, straw(166, 17, 128, 200, 10)), { opacity: 0.6 }),
    clip(tea, iceIn + dabs(pulp, '#B7D94A', 2, { opacity: 0.7 }) + dabs(pulp.map(([a, b, c, d]) => [a - 0.4, b - 0.4, c * 0.5, d * 0.5]), '#F6FFC0', 0.8) + dabs(fizz, '#FFFFFF', 1.5, { opacity: 0.65 }) + front + vol),
    surface, straw(166, 17, 154, 74, 10), clip(inner, above), foamS, mint,
    base, edge, hiL, hiR, drops, rim, '</g>',
  ], { shadow });
  // thuộc tính lặp lại đã nằm ở nhóm ngoài
  return art.replace(/(<path[^>]*?) stroke-linecap="round" stroke-linejoin="round"/g, '$1').replaceAll('#FFFFFF', '#fff');
};
