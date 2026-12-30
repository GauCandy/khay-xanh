// Trà đào cam sả: ly cao nhìn ngang, đào miếng chất trên đá, cam vàng lát áp thành ly, hai cây sả đập dập.
import { rng, at, svg, el, line, circ, elli, g, dabs, clip, closed, open, along, tube, inset, crescent, blobPts, arcPts, scatter, lin, linU, rad, radU, lerp, num, DEG, LIGHT } from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const CX = 116, TOP = 66, BOT = 219, RX = 55, RY = 8.4;
const SURF = 87;
const hw = (y) => lerp(RX, 41, (y - TOP) / (BOT - TOP)); // nửa bề rộng ly theo chiều cao
const inn = (y) => hw(y) - 3.4;

// ---------------------------------------------------------------- khung ly
const front = (y, w, ry, n = 9) => arcPts(CX, y, w, 180, 0, n, ry); // cung mép trước, trái -> phải
const wallD = (() => { // thành trái -> đáy -> thành phải
  const a = hw(BOT - 7), b = a - 6.5;
  return `M${num(CX - RX)} ${TOP}L${num(CX - a)} ${BOT - 7}Q${num(CX - a + 0.7)} ${BOT} ${num(CX - b)} ${BOT + 1}Q${CX} ${BOT + 5.6} ${num(CX + b)} ${BOT + 1}Q${num(CX + a - 0.7)} ${BOT} ${num(CX + a)} ${BOT - 7}L${num(CX + RX)} ${TOP}`;
})();
const glassD = wallD + `A${RX} ${RY} 0 0 0 ${num(CX - RX)} ${TOP}z`;
const LB = 203; // đáy phần nước
const teaD = (() => {
  const a = inn(SURF), b = inn(LB - 5);
  return `M${num(CX - a)} ${SURF}L${num(CX - b)} ${LB - 5}Q${num(CX - b + 0.8)} ${LB + 0.6} ${num(CX - b + 8)} ${LB + 2}Q${CX} ${LB + 6.4} ${num(CX + b - 8)} ${LB + 2}Q${num(CX + b - 0.8)} ${LB + 0.6} ${num(CX + b)} ${LB - 5}L${num(CX + a)} ${SURF}`;
})();
const teaFull = teaD + `A${num(inn(SURF))} 7.4 0 0 0 ${num(CX - inn(SURF))} ${SURF}z`; // kể cả nửa sau mặt nước
const teaFront = teaD + `A${num(inn(SURF))} 7.4 0 0 1 ${num(CX - inn(SURF))} ${SURF}z`; // chỉ phần dưới mép trước mặt nước
const TEA = [[0, '#FFC04C'], [0.24, '#F99A28'], [0.6, '#E46D12'], [1, '#A93A08']];
const tea = linU(TEA, CX - 8, SURF - 6, CX + 6, LB + 4);
const veil = (o) => el(teaFront, tea, { opacity: o });

// ---------------------------------------------------------------- miếng đào
/** Miếng đào múi cau: lưng cong phía -y ửng hồng, thịt vàng mịn, loang đỏ quanh chỗ hạt. */
function peach(x, y, { rot = 0, s = 1, seed = 1, sh = 0.34, sunk = false } = {}) {
  const R = rng('dao' + seed), t = at(x, y, rot, s);
  const back = [[-25.6, 5.6], [-24.6, -3], [-18.6, -11.6], [-9.8, -17], [0, -18.8], [10, -17], [18.8, -11.2], [24.6, -2.6], [25.4, 5.8]].map(([a, b]) => [a + R.pm(0.5), b + R.pm(0.5)]);
  const pit = [[21.8, 9], [14.6, 5], [8.4, 2.6], [0.4, 1.4], [-8, 2.8], [-14.4, 5.2], [-22, 8.8]].map(([a, b]) => [a + R.pm(0.5), b + R.pm(0.7)]);
  const P = t.all([...back, ...pit]), d = closed(P);
  const cut = [...back.map(([a, b], i) => { const u = Math.sin((i / 8) * Math.PI); return [a * (1 - 0.05 * u) + 0.5, b + 0.9 + 3.6 * u]; }), ...pit];
  const C = t.all(cut), o0 = t(0, 33);
  let o = sh ? el(d, '#5A1D04', { opacity: sh * 0.5, transform: 'translate(2.4 4)' }) + el(d, '#5A1D04', { opacity: sh, transform: 'translate(1.2 2)' }) : '';
  o += el(d, linU(['#FFB04A', '#FB7A4C', '#E8453F', '#C02B3C'], ...t(-25, -8), ...t(24, 2)));
  o += el(closed(C), radU([[0.6, '#CB2230'], [0.64, '#F0583A'], [0.71, '#FFA348'], [0.79, '#FFCC52'], [0.97, '#FFEDA0']], ...o0, 48 * s));
  // tua đỏ loang từ hạt, dài ngắn không đều
  const tick = [];
  for (let i = 0; i < 7; i++) {
    const u = lerp(-0.7, 0.7, i / 6) + R.pm(0.11), a = Math.atan2(-31 + u * u * 6, u * 17), q0 = 33, q1 = q0 + R.r(1.4, 5.6) * (1 - 0.4 * u * u);
    const p = t(Math.cos(a) * q0, 33 + Math.sin(a) * q0), q = t(Math.cos(a) * q1, 33 + Math.sin(a) * q1); tick.push([...p, q[0] - p[0], q[1] - p[1]]);
  }
  o += dabs(tick, '#E8452E', 2 * s, { opacity: 0.34 });
  const gl = [-0.62, -0.3, 0.02].map((u) => t(u * 20, -9.4 + u * u * 9)); // vệt bóng ướt trên thịt đào
  o += line(open(gl), '#FFFFFF', 2.2 * s, { opacity: 0.6 });
  if (!sunk) o += el(crescent(P, { dir: LO, w: 2.8 * s, cut: 0.3 }), '#8E1428', { opacity: 0.26 });
  o += sunk ? line(open(t.all(cut.slice(1, 6))), '#FFFBE0', 1.2 * s, { opacity: 0.7 }) : el(crescent(C, { w: 1.8 * s, e: 0.5 * s, cut: 0.3 }), '#FFFEEE', { opacity: 0.85 }) + line(open(t.all(back.slice(1, 5).map(([a, b]) => [a * 0.97 + 0.4, b + 1.5]))), '#FFE9D6', 1.2 * s, { opacity: 0.75 });
  return o;
}

// ---------------------------------------------------------------- cam vàng lát
function orangeWheel(x, y, r, { rot = 8, seed = 1 } = {}) {
  const R = rng('cam' + seed), u = r / 28, t = at(x, y, rot, u, u * 0.985), P = t.all(blobPts(28, 28, { seed: 'cam' + seed, n: 14, wob: 0.012 }));
  let o = el(closed(P), '#7A2604', { opacity: 0.18, transform: 'translate(2.8 4.2)' }) + el(closed(P), '#7A2604', { opacity: 0.38, transform: 'translate(1.3 2.1)' });
  o += el(closed(P), lin(['#FFC23E', '#FB8E12', '#DC5C04'])) + el(closed(inset(P, 2.5 * u)), rad(['#FFFDF0', '#FFF3CC', '#FFE3A0'], [0.42, 0.4, 0.62]));
  const n = 10; let seg = '', pulp = '', pulp2 = '', shine = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 + R.pm(2), w = 360 / n - R.r(3.4, 5), c = (q, b) => [Math.cos(b * DEG) * q, Math.sin(b * DEG) * q];
    seg += closed(t.all([c(3.2, a), c(12, a - w * 0.4), c(21.4, a - w * 0.47), c(23.8, a - w * 0.33), c(24.4, a), c(23.8, a + w * 0.33), c(21.4, a + w * 0.47), c(12, a + w * 0.4)]), 0.13);
    for (let k = 0; k < 3; k++) { const b = a + lerp(-0.28, 0.28, k / 2) * w + R.pm(2), q0 = R.r(8, 15), q1 = q0 + R.r(4, 7); const z = open(t.all([c(q0, b), c(Math.min(q1, 22.6), b + R.pm(1.4))])); k % 2 ? (pulp += z) : (pulp2 += z); }
    shine += open(t.all([c(21.6, a - w * 0.3), c(22.4, a - w * 0.05)]));
  }
  o += el(seg, radU([[0, '#FFD866'], [0.5, '#FFB22C'], [1, '#FA8A0C']], x - 3 * u, y - 4 * u, 27 * u));
  o += line(pulp, '#F27608', 1.3 * u, { opacity: 0.5 }) + line(pulp2, '#FFEFA8', 1.2 * u, { opacity: 0.75 }) + line(shine, '#FFFFFF', 1.5 * u, { opacity: 0.85 });
  o += circ(x, y, 2.5 * u, '#FFF8DC');
  return o + el(crescent(P, { w: 1.5 * u, e: 0.5 * u, cut: 0.2 }), '#FFF3C4', { opacity: 0.85 }) + el(crescent(P, { dir: LO, w: 1.9 * u, cut: 0.2 }), '#A83A02', { opacity: 0.4 });
}

// ---------------------------------------------------------------- đá viên
/** Viên đá 3 mặt bo góc. o = độ đục chung. */
function ice(x, y, { s = 1, rot = 0, o = 1, tint = '#FFFFFF' } = {}) {
  const t = at(0, 0), k = 0.07, S0 = s; s = 1;
  const A = [-15, -7], B = [1, -15], C = [16, -8.4], D = [15, 8], E = [-0.6, 16], F = [-14.6, 7.6], M = [0.2, -0.6];
  const mid = (p, c, v) => [lerp(p[0], c[0], v), lerp(p[1], c[1], v)];
  const face = (q) => { const c = [q.reduce((a, p) => a + p[0], 0) / 4, q.reduce((a, p) => a + p[1], 0) / 4]; const z = []; q.forEach((p, i) => { const pr = q[(i + 3) % 4], nx = q[(i + 1) % 4], h = mid(p, c, 0.1); z.push(mid(h, mid(pr, c, 0.1), 0.16), mid(h, mid(nx, c, 0.1), 0.16)); }); return closed(t.all(z), k); };
  const hull = [A, B, C, D, E, F].flatMap((p, i, q) => [mid(p, q[(i + 5) % 6], 0.15), mid(p, q[(i + 1) % 6], 0.15)]);
  return g(
    el(closed(t.all(hull), k), tint, { opacity: 0.36 }) +
    el(face([A, B, C, M]), lin([[0, '#FFFFFF', 0.95], [1, '#FFFFFF', 0.55]])) +
    el(face([A, M, E, F]), lin([[0, '#FFFFFF', 0.62], [1, '#FFFFFF', 0.18]])) +
    el(face([M, C, D, E]), lin([[0, '#FFE9C4', 0.4], [1, '#FFFFFF', 0.12]])) +
    line(open(t.all([mid(A, M, 0.12), mid(M, A, 0.08)])) + open(t.all([mid(C, M, 0.12), mid(M, C, 0.1)])) + open(t.all([mid(M, E, 0.08), mid(E, M, 0.14)])), '#FFFFFF', 1.2 * s, { opacity: 0.8 }) +
    line(open(t.all([[-10, -6.4], [-3, -10.4]])), '#FFFFFF', 2 * s, { opacity: 0.9 }), { opacity: o, transform: `translate(${num(x)} ${num(y)}) rotate(${rot}) scale(${S0})` });
}

// ---------------------------------------------------------------- cây sả
/** Thân sả từ gốc a tới ngọn b: gốc trắng ngà phớt tím, ngọn xanh, bẹ lá ôm chéo và tách mép. */
function lemongrass(a, b, { w = 5.6, seed = 1, bend = 2, blades = [] } = {}) {
  const R = rng('sa' + seed), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) / DEG, t = at(a[0], a[1], ang);
  const c = (u) => Math.sin(u * Math.PI) * bend, W = (u) => w * lerp(1.12, 0.86, u) * (u < 0.04 ? 0.86 : 1);
  const us = Array.from({ length: 6 }, (_, i) => i / 5);
  const P = t.all([...us.map((u) => [u * L, c(u) - W(u)]), ...[...us].reverse().map((u) => [u * L, c(u) + W(u)])]), d = closed(P, 0.15);
  const G = [[0, '#FFFBEA'], [0.45, '#FBF6CE'], [0.68, '#EEF2B2'], [0.86, '#CFE383'], [1, '#A6D05A']];
  let o = '';
  // lá/bẹ tách khỏi thân ở ngọn
  for (const [u, side, len, out, ww, tone] of blades) {
    const mid = along([[u * L, c(u) + side * W(u) * 0.4], [u * L + len * 0.5, c(u) + side * (W(u) * 0.9 + out * 0.28)], [u * L + len, c(1) + side * (W(1) + out)]], 9);
    const q = t.all(tube(mid, (v) => ww * (1 - v) ** 0.62 + 0.25, { cap: false }));
    o += el(closed(q), tone ? linU(['#8FCB4A', '#3F9F38'], ...t(u * L, 0), ...t(u * L + len, 0)) : linU(['#C4E470', '#6FBA3E'], ...t(u * L, 0), ...t(u * L + len, 0))) + line(open(t.all(mid.slice(0, 8))), '#F1FBC0', 0.8, { opacity: 0.8 });
  }
  o += el(d, linU(G, ...a, ...b));
  // khối tròn: tối bên phải, sáng bên trái
  const nrm = (v) => us.map((u) => [u * L, c(u) + v * W(u)]);
  const shade = [...nrm(0.36), ...nrm(1.02).reverse()];
  let s = el(closed(t.all(shade), 0.15), '#7D8F2C', { opacity: 0.34 }) + line(open(t.all(nrm(-0.5))), '#FFFFFF', w * 0.34, { opacity: 0.75 });
  // bẹ lá ôm chéo
  let sheath = '', sl = '';
  for (const [u0, u1, k] of [[0.05, 0.42, 1], [0.24, 0.6, -1], [0.6, 0.94, 1]]) {
    const q = [[u0 * L, c(u0) + k * W(u0)], [lerp(u0, u1, 0.45) * L, c(lerp(u0, u1, 0.45)) + k * W(u0) * 0.35], [u1 * L, c(u1) - k * W(u1) * 0.75]];
    sheath += open(t.all(q)); sl += open(t.all(q.map(([m, n]) => [m - 0.4, n - 1])));
  }
  s += line(sheath, '#7C9A34', 1.3, { opacity: 0.7 }) + line(sl, '#FFFFE4', 0.8, { opacity: 0.75 });
  // vân tím nhạt gần gốc + sớ dọc
  let vein = ''; for (let i = 0; i < 4; i++) { const u = R.r(0.05, 0.8), v = R.pm(0.7); vein += open(t.all([[u * L, c(u) + v * W(u)], [(u + 0.14) * L, c(u + 0.14) + v * W(u + 0.14)]])); }
  s += line(vein, '#8DB23C', 0.6, { opacity: 0.55 });
  o += clip(d, s);
  // mặt cắt ngọn
  const e = t(L, c(1)), rr = W(1);
  for (const [k, col] of [[1.03, '#86B846'], [0.86, '#FBF9DC'], [0.6, '#C9A3B4'], [0.5, '#FFFBE8'], [0.24, '#B9CF78']]) o += elli(e[0], e[1], rr * 0.5 * k, rr * k, col, ang);
  return o;
}

export default () => {
  const R = rng('tra-dao');
  const shadow = elli(CX + 5, 221, 66, 9, rad([[0, '#0C3B22', 0.42], [0.55, '#0C3B22', 0.26], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5])) +
    elli(CX + 12, 221.5, 34, 4, rad([[0, '#F08A1E', 0.45], [1, '#F08A1E', 0]], [0.5, 0.5, 0.5]));

  // lớp sau
  const back = el(glassD, linU([[0, '#D8EEDF', 0.62], [0.16, '#F2FAF4', 0.3], [0.8, '#EAF6EE', 0.28], [1, '#BFE0CC', 0.6]], CX - RX, 0, CX + RX, 0)) +
    elli(CX, TOP, RX - 0.8, RY - 0.6, '#EAF6EE', 0, { opacity: 0.45, stroke: '#A9CDB6', 'stroke-width': 1.3 });

  const stalkA = { a: [98, 198], b: [167, 25] }, stalkB = { a: [127, 200], b: [141, 18] };
  const sA = lemongrass(stalkA.a, stalkA.b, { seed: 'a', w: 6.7, bend: 3, blades: [[0.74, 1, 50, 15, 3.6, 1]] });
  const sB = lemongrass(stalkB.a, stalkB.b, { seed: 'b', w: 7, bend: -2, blades: [[0.74, -1, 46, 15, 3.6, 0]] });
  const above = `M0 0H240V${SURF + 5}H0z`;

  const liquid = el(teaFull, tea) +
    clip(teaFull, elli(CX - 12, 134, 44, 50, rad([[0, '#FFE27A', 0.75], [1, '#FFD25A', 0]], [0.5, 0.5, 0.5])) + elli(CX + 34, 186, 22, 34, rad([[0, '#8E2C04', 0.45], [1, '#8E2C04', 0]], [0.5, 0.5, 0.5])));

  const surface = elli(CX, SURF, inn(SURF), 7.4, linU(['#FFE39A', '#FFC65C', '#F7A238'], CX - 46, 0, CX + 46, 0)) + elli(CX, SURF, inn(SURF) - 1, 6.6, 'none', 0, { stroke: '#FFF3C8', 'stroke-width': 0.9, opacity: 0.8 });

  // vật chìm sâu
  const deep = clip(teaFront,
    g(sA, { transform: 'translate(-3.5 0)' }) + g(sB, { transform: 'translate(-2.5 0)' }) +
    ice(140, 134, { s: 0.98, rot: 14, o: 0.7 }) + ice(88, 112, { s: 0.92, rot: -16, o: 0.75 }) + ice(135, 190, { s: 0.86, rot: -20, o: 0.6 }));

  // chất nổi trên mặt
  const pile = ice(84, 82, { s: 0.9, rot: -12, o: 0.95 }) + clip(above, sB + sA) + ice(151, 80, { s: 0.88, rot: 16, o: 0.95 }) +
    peach(88, 66, { rot: -42, s: 0.94, seed: 3 }) + peach(103, 66, { rot: -14, s: 1, seed: 4 }) + ice(134, 87, { s: 0.92, rot: -10, o: 0.97 }) + peach(116, 76, { rot: 14, s: 1.02, seed: 5 }) + ice(92, 90, { s: 0.8, rot: 8, o: 0.97 });

  const sunk = clip(teaFront,
    peach(142, 124, { rot: 66, s: 0.86, seed: 7, sunk: true }) + peach(99, 190, { rot: 188, s: 0.8, seed: 9, sunk: true }) + peach(136, 172, { rot: 112, s: 0.88, seed: 8, sunk: true }));

  // bọt khí li ti
  const bub = scatter(arcPts(CX, 146, 38, 0, 330, 12, 50), 12, R, 11).map(([a, b]) => { const q = R.r(0.7, 1.7); return circ(a, b, q, '#FFF3C4', { opacity: 0.45 }) + circ(a - q * 0.3, b - q * 0.3, q * 0.4, '#FFFFFF', { opacity: 0.9 }); }).join('');

  // lớp trước
  const base = clip(glassD,
    el(closed([...front(LB + 2.4, inn(LB), 3.6), ...arcPts(CX, BOT, hw(BOT) + 2, 0, 180, 9, 7)], 0.12), linU([[0, '#FFD98C', 0.55], [0.45, '#F2FAF0', 0.72], [1, '#BFE3CC', 0.8]], 0, LB, 0, BOT + 4)) +
    line(open(arcPts(CX, LB + 5.4, inn(LB) - 4, 160, 24, 9, 4.6)), '#FFB548', 2.6, { opacity: 0.75 }) +
    line(open(arcPts(CX, LB + 8.6, inn(LB) - 5, 158, 60, 7, 5)), '#FFFFFF', 1.8, { opacity: 0.9 }));
  const tall = (x0, y0, y1, w, o) => { const f = (y, k) => CX + Math.sign(x0) * (hw(y) - Math.abs(x0)) + k; const m = (y0 + y1) / 2; return el(closed([[f(y0, 0), y0], [f(y0 + 10, w / 2), y0 + 10], [f(m, w / 2), m], [f(y1 - 14, w * 0.36), y1 - 14], [f(y1, 0), y1], [f(y1 - 14, -w * 0.3), y1 - 14], [f(m, -w / 2), m], [f(y0 + 10, -w / 2), y0 + 10]], 0.14), '#FFFFFF', { opacity: o }); };
  const edges = el(wallD, 'none', { stroke: linU([[0, '#A9D6BA', 0.8], [0.3, '#CFE9D9', 0.7], [1, '#7FBE98', 0.8]], CX - RX, 0, CX + RX, 0), 'stroke-width': 1.3 }) + line(`M${num(CX - RX + 1.6)} ${TOP + 5}L${num(CX - hw(BOT - 12) + 1.6)} ${BOT - 12}`, '#FFFFFF', 1.3, { opacity: 0.75 });
  const shine = tall(-8.6, 97, 188, 5, 0.7) + tall(6.4, 100, 176, 2.6, 0.36);
  const rim = line(`M${num(CX - RX + 0.8)} ${TOP}A${RX - 0.8} ${RY} 0 0 0 ${num(CX + RX - 0.8)} ${TOP}`, '#7DB894', 3, { opacity: 0.35, transform: 'translate(0 .7)' }) +
    line(`M${num(CX - RX + 0.8)} ${TOP}A${RX - 0.8} ${RY} 0 0 0 ${num(CX + RX - 0.8)} ${TOP}`, '#FFFFFF', 2, { opacity: 0.9 });
  const drops = [[78.6, 128, 1.9], [82, 171, 1.6], [87, 181, 2.3], [150, 150, 2.1], [153.4, 108, 1.7], [147, 184, 1.8], [118, 116, 1.6], [111, 193, 1.5], [157, 128, 1.4]].map(([a, b, q]) => elli(a + 0.4, b + 0.7, q, q * 1.2, '#7A2604', 0, { opacity: 0.3 }) + elli(a, b, q, q * 1.2, rad([[0, '#FFF6DC', 0.25], [0.7, '#FFFFFF', 0.45], [1, '#FFFFFF', 0.85]], [0.4, 0.35, 0.7])) + circ(a - q * 0.35, b - q * 0.5, q * 0.32, '#FFFFFF')).join('');

  return svg([back, liquid, surface, deep, veil(0.3), pile, sunk, veil(0.2), bub, orangeWheel(104, 146, 26.5), line(open(front(SURF, inn(SURF) - 0.6, 7.4)), '#FFF1BE', 1.2, { opacity: 0.75 }), base, edges, shine, drops, rim], { shadow });
};
