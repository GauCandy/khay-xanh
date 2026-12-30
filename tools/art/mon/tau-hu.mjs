// Tàu hũ nước đường: chén sành nâu, tàu hũ non hớt lát mỏng, nước đường gừng hổ phách, trân châu trắng, nước cốt dừa.
import { rng, at, blobPts, closed, open, lin, linU, rad, radU, clip, el, line, circ, elli, dabs, crescent, tube, arcPts, along, lerp, num, svg, LIGHT, TAU } from '../kit.mjs';

const CX = 120, CY = 117, R0 = 105, RI = 90;
const DARK = [-LIGHT[0], -LIGHT[1]];
const arc = (r, a0, a1, cx = CX, cy = CY) => open(arcPts(cx, cy, r, a0, a1, Math.max(4, Math.ceil(Math.abs(a1 - a0) / 16))));
const move = (dx, dy) => `translate(${num(dx)} ${num(dy)})`;

// ---------------------------------------------------------------- chén sành men nâu
function bowlBack() {
  const R = rng('sanh');
  const fleck = (n, a, b) => Array.from({ length: n }, () => { const t = R() * 360; return arcPts(CX, CY, R0 * R.r(a, b), t, t, 2)[0]; });
  return circ(CX, CY, R0, lin(['#B9703C', '#80431F', '#47200D'])) +
    `<circle cx="${CX}" cy="${CY}" r="${num(R0 - 3.6)}" fill="none" stroke="${lin(['#EDB27A', '#9A5429', '#6B3416'])}" stroke-width="3.4"/>` +
    dabs(fleck(34, 0.93, 0.985), '#3B1A0A', 1.2, { opacity: 0.42 }) + dabs(fleck(16, 0.93, 0.98), '#F3C08C', 0.9, { opacity: 0.5 }) +
    circ(CX, CY, R0 * 0.915, lin(['#2B1106', '#6A3216', '#B26B3C'])) +
    line(arc(R0 * 0.965, 194, 246), '#FFE6C8', 2.4, { opacity: 0.85 }) + line(arc(R0 * 0.965, 253, 260), '#FFE6C8', 2.4, { opacity: 0.8 }) +
    line(arc(R0 * 0.965, 28, 58), '#F2B988', 1.4, { opacity: 0.5 });
}

// ---------------------------------------------------------------- nước đường gừng
const syrup = () => circ(CX, CY, RI, radU(['#FFC04A', '#F39A20', '#D06C0E', '#8C3C07'], CX + 26, CY + 34, RI * 1.42));

// ---------------------------------------------------------------- một lát tàu hũ hớt bằng vá mỏng
/** Mép trước (y dương) cong rộng hơi gợn, mép sau dẹt hơn. */
function petalPts(x, y, rot, w, h, seed) {
  const R = rng('lat' + seed), t = at(x, y, rot), n = 15, p1 = R() * TAU, p2 = R() * TAU, lean = R.pm(0.1);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), q = 2.2;
    const k = (1 / Math.pow(Math.abs(c) ** q + Math.abs(s) ** q, 1 / q)) * (1 + 0.04 * Math.sin(2 * a + p1) + 0.03 * Math.sin(5 * a + p2) + R.pm(0.022));
    return t(c * k * w + lean * s * h, s * k * h * (s > 0 ? 1 : 0.8) - 0.12 * h * c * c);
  });
}
/** th = bề dày thấy được, sink = độ ngập nước đường, pool = [x, y, rx, ry] vũng nước đường đọng trên mặt lát. */
function petal(x, y, rot, w, h, seed, { th = 4.6, sink = 0, pool } = {}) {
  const P = petalPts(x, y, rot, w, h, seed), d = closed(P), t = at(x, y, rot);
  // nước đường đọng quanh chân lát
  let s = el(d, '#E88F1E', { opacity: 0.5, stroke: '#E88F1E', 'stroke-width': 3.6, transform: move(1.6, th + 1.4) }) + el(d, '#8A3C05', { opacity: 0.3, transform: move(2.8, th + 2.6) });
  s += el(d, '#E3A551', { transform: move(1.4, th) }) + el(d, '#FAE3BA', { transform: move(0.9, th * 0.55) });
  // mặt lát trũng nhẹ: phía sau ngả kem, môi trước trắng sáng
  s += el(d, linU([[0, '#F7E3BF'], [0.4, '#FFF8EA'], [0.72, '#FFFFFF'], [1, '#FFFAEE']], ...t(0, -h * 0.9), ...t(0, h)));
  let on = '';
  if (sink) on += el(d, linU([[0, '#F0982A', sink], [0.55, '#F0982A', 0]], ...t(-w, h * 0.3), ...t(w * 0.6, -h * 0.2)));
  if (pool) {
    const Q = at(pool[0], pool[1], rot).all(blobPts(pool[2], pool[3], { seed: 'vung' + seed, n: 10, wob: 0.1 })), q = closed(Q);
    on += el(q, '#FFE2A8', { opacity: 0.75, transform: move(0.8, 1.4) }) + el(q, lin([[0, '#DB7F16', 0.8], [0.6, '#F5A833', 0.72], [1, '#FFC75E', 0.75]])) + el(crescent(Q, { w: 1.5, e: 1.4, cut: 0.5 }), '#FFFFFF', { opacity: 0.9 });
  }
  if (on) s += clip(d, on);
  const lip = [-0.62, -0.3, 0.05, 0.36].map((u) => t(u * w, h * (0.8 * Math.sqrt(1 - u * u) - 0.04)));
  return s + line(open(lip), '#F0CF98', 1.1, { opacity: 0.55, transform: move(-0.6, -1.6) }) + el(crescent(P, { w: 1.7, e: 1.2, cut: 0.35 }), '#FFFFFF', { opacity: 0.9 });
}

// ---------------------------------------------------------------- trân châu trắng trong, lõi đục
function pearl(x, y, r) {
  return elli(x + 1.6, y + 2.7, r, r * 0.95, '#6E2C03', 0, { opacity: 0.36 }) +
    circ(x, y, r, rad([[0, '#FFFFFF'], [0.3, '#FFFDF7'], [0.55, '#F1E6D2'], [0.8, '#EBCB95'], [1, '#D8963F']], [0.42, 0.4, 0.64])) +
    line(arc(r * 0.68, 12, 84, x, y), '#FFF8E4', r * 0.24, { opacity: 0.9 }) +
    elli(x - r * 0.36, y - r * 0.42, r * 0.32, r * 0.2, '#FFFFFF', -38);
}

// ---------------------------------------------------------------- gừng xắt sợi
function ginger(x, y, rot, len, seed, bend = 0) {
  const R = rng('gung' + seed), L = along(at(x, y, rot).all([[-len / 2, R.pm(0.6)], [0, bend], [len / 2, R.pm(0.6)]]), 6);
  const P = tube(L, (u) => 1.75 * (0.75 + 0.25 * Math.sin(Math.PI * (0.12 + u * 0.8)))), d = closed(P, 0.12);
  return el(d, '#6E2C03', { opacity: 0.34, transform: move(1.3, 2.3) }) + el(d, '#BF7F0C', { transform: move(0.4, 1) }) + el(d, lin(['#FFE97F', '#F9C834', '#E8A81B'])) +
    line(open([L[1], L[4]].map(([a, b]) => [a - 0.3, b - 0.5])), '#FFF9CF', 0.8, { opacity: 0.9 });
}

// ---------------------------------------------------------------- nước cốt dừa rót xoáy
function coconut() {
  // các vòng kem xoáy lồng nhau men theo thành chén
  const ring = (r0, r1, a0, a1, k, m) => (grow) => {
    const L = Array.from({ length: 11 }, (_, n) => { const u = n / 10, a = lerp(a0, a1, u) * Math.PI / 180, q = lerp(r0, r1, u) + 1.6 * Math.sin(u * 7 + m); return [CX + q * Math.cos(a), CY + q * Math.sin(a)]; });
    return closed(tube(L, (u) => (k + grow) * (0.1 + 0.9 * Math.sin(Math.PI * u) ** 0.85)));
  };
  const rings = [ring(72, 80, -30, 84, 5.4, 0), ring(56, 74, 4, 112, 5, 2), ring(49, 54, 20, 86, 3, 4)];
  const lay = (grow) => rings.map((r) => r(grow)).join('');
  return el(lay(2.6), '#FFD48A', { opacity: 0.5 }) + el(lay(1.2), '#FFEAC6', { opacity: 0.85 }) + el(lay(0), '#FFFEFA');
}

export default () => {
  const R = rng('tauhu');
  // lát hớt xếp gối như vảy, mép cong đều quay về phía dưới-phải; lát sau vẽ trước
  const petals = [
    [88, 58, -6, 34, 18, 1, { sink: 0.2 }],
    [134, 60, -24, 33, 18, 2, { sink: 0.15 }],
    [66, 88, 6, 25, 18, 3, { sink: 0.3 }],
    [157, 88, -48, 29, 18, 4, {}],
    [108, 78, -14, 41, 20, 5, { pool: [86, 84, 14, 3.6] }],
    [68, 116, 16, 29, 19, 6, { sink: 0.3 }],
    [142, 112, -36, 34, 19, 7, {}],
    [98, 106, -10, 40, 20, 8, { th: 5 }],
    [87, 139, 8, 33, 18, 9, { sink: 0.2, pool: [96, 131, 15, 4] }],
    [126, 134, -22, 33, 18, 10, { th: 5 }],
  ];
  const pearls = [[52, 153, 6.8], [41, 141, 6.2], [66, 164, 7.4], [57, 171, 6.2], [80, 173, 7.2], [72, 184, 6.2], [94, 180, 6.8], [64, 149, 6.6], [81, 159, 6.6], [96, 166, 6], [174, 62, 6.8], [184, 73, 6], [171, 75, 5.8], [112, 171, 6.4]];
  const slivers = [[112, 98, -48, 30, 1, 2.6], [124, 107, 24, 27, 2, -2.4], [104, 107, -20, 30, 3, 2.6], [118, 95, 62, 25, 4, 2.2], [115, 112, -34, 27, 5, -2], [108, 92, 8, 25, 6, -2.6], [121, 103, -74, 24, 7, 2], [143, 122, -40, 18, 8, 1.6], [79, 104, 38, 17, 9, 1.6]];
  const disc = arcPts(CX, CY, RI, 0, 345, 24);
  const bubbles = Array.from({ length: 12 }, () => { const a = R.r(70, 190), q = RI * R.r(0.9, 0.96); return arcPts(CX, CY, q, a, a, 2)[0]; });
  return svg([
    bowlBack(), syrup(),
    clip(closed(disc), coconut() + petals.map((p) => petal(...p)).join('') + pearls.map((p) => pearl(...p)).join('') + slivers.map((p) => ginger(...p)).join('')),
    circ(CX, CY, RI, radU([[0, '#6B2A02', 0], [0.8, '#6B2A02', 0], [0.91, '#6B2A02', 0.26], [1, '#4A1B02', 0.62]], CX + 13, CY + 16, RI * 1.2)),
    dabs(bubbles, '#FFE9B0', 1.5, { opacity: 0.8 }),
    line(arc(RI * 0.95, 8, 34), '#FFF1C9', 2, { opacity: 0.8 }) + line(arc(RI * 0.95, 40, 45), '#FFF1C9', 2, { opacity: 0.8 }),
  ], { shadow: { cx: CX, cy: CY, r: R0 - 1 } });
};
