// Tokbokki phô mai: chảo đen một tay cầm, bánh gạo áo sốt đỏ bóng, chả cá gấp, nửa trứng luộc, phô mai chảy kéo sợi.
import { rng, at, blobPts, closed, open, lin, linU, rad, radU, clip, el, line, circ, elli, dabs, crescent, tube, along, resample, arcPts, body, lerp, num, LIGHT, roundShadow, svg, eggHalf, scallionRings, bowlShade } from '../kit.mjs';

const CX = 109, CY = 125, RP = 92, RI = RP * 0.865;
const LO = [-LIGHT[0], -LIGHT[1]];
const DEG = Math.PI / 180;
const C = (x, y) => [CX + x, CY + y];

// ---------------------------------------------------------------- chảo
const HANDLE = [[80, -13], [94, -10.5], [112, -8.6], [134, -9.6], [147, -9.4], [153, -5], [154, 0], [153, 5], [147, 9.4], [134, 9.6], [112, 8.6], [94, 10.5], [80, 13]];
function pan() {
  const t = at(CX, CY, -43), P = t.all(HANDLE), dark = lin(['#64625C', '#35342F', '#151412']);
  let s = body(P, { fill: dark, hi: '#B9B6AA', hiW: 2.6, hiE: 1.6, hiO: 0.6, lo: '#000000', loW: 4, sh: 0 });
  s += line(open(t.all([[100, 0], [118, 0], [132, 0]])), '#0B0A09', 5, { opacity: 0.45 }) + line(open(t.all([[101, 1.6], [118, 1.8], [131, 1.6]])), '#8B887D', 1, { opacity: 0.55 });
  s += elli(...t(144, 0), 4.6, 3.3, '#0A0A09', -43) + line(open(arcPts(...t(144, 0), 4.2, 20, 110, 5)), '#A9A699', 1, { opacity: 0.6 });
  s += circ(CX, CY, RP, dark);
  s += `<circle cx="${CX}" cy="${CY}" r="${num(RP * 0.965)}" fill="none" stroke="${lin(['#C9C6B9', '#55534C', '#2A2926'])}" stroke-width="2.6"/>`;
  s += circ(CX, CY, RP * 0.925, lin(['#0C0B0A', '#2B2A27', '#5E5B53']));
  return s + line(open(arcPts(CX, CY, RP * 0.965, 196, 246, 6)), '#F6F3E8', 1.9, { opacity: 0.75 });
}

// ---------------------------------------------------------------- sốt
function sauce() {
  const P = at(CX, CY).all(blobPts(RI, RI, { seed: 'sot3', n: 12, wob: 0.016, rough: 0.8 })), d = closed(P);
  let s = el(d, radU([[0, '#F5481F'], [0.55, '#E02C10'], [1, '#A5140A']], CX - 12, CY - 14, RI * 1.12));
  s += el(crescent(P, { dir: LO, w: 2.4, e: 0.6 }), '#FF7A3E', { opacity: 0.7 });
  return s + bowlShade(CX, CY, RI, { color: '#3A0502', o: 0.75 });
}
/** Vệt bóng và giọt dầu nổi trên mặt sốt. */
function sauceGloss() {
  const L = [[[-72, 6], [-73, -4], [-71, -14]], [[62, 28], [59, 35]], [[-45, 51], [-42, 54]]];
  const drop = [[-38, 65, 2.2], [-44, 60, 1.3], [71, 20, 1.6], [40, 64, 2], [46, 60, 1.2], [-66, -20, 1.6], [13, -73, 1.5], [-20, 72, 1.6], [-32, 26, 1.8]];
  return line(L.map((p) => open(p.map((q) => C(...q)))).join(''), '#FFD9C2', 2, { opacity: 0.75 }) +
    drop.map(([x, y, r]) => circ(...C(x, y), r, '#FF9A4E', { opacity: 0.85 }) + circ(CX + x - r * 0.3, CY + y - r * 0.35, r * 0.32, '#FFF1DC')).join('');
}

// ---------------------------------------------------------------- bánh gạo
/**
 * Thỏi bánh gạo trụ tròn trắng ngà, đầu cắt phẳng thấy ruột trắng ở phía x = -len/2.
 * coat: độ phủ sốt 0..1, sunk: chìm trong sốt (tối và đỏ hơn).
 */
function cake(x, y, { rot = 0, len = 50, w = 20, seed = 1, bend = 1.5, coat = 0.3, sunk = false, face = true } = {}) {
  [x, y] = C(x, y);
  const R = rng('tteok' + seed), t = at(x, y, rot), a = len / 2, b = w / 2;
  const q = R.chance(0.5) ? bend : -bend;
  const L = tube([[-a, 0], [-a * 0.4, q], [a * 0.3, q], [a - b * 0.6, 0]], (u) => b * (u > 0.93 ? 0.88 : 1));
  L[L.length - 1] = [-a - w * 0.17, 0];
  const Q = resample(L, 12), P = t.all(Q);
  const nx = -Math.sin(rot * DEG), ny = Math.cos(rot * DEG), sg = nx * LIGHT[0] + ny * LIGHT[1] > 0 ? 1 : -1, k = -sg;
  const grad = linU(sunk ? [[0, '#FFFAEA'], [0.5, '#FFEBCB'], [0.78, '#FBB57C'], [1, '#D4461C']] : [[0, '#FFFFFF'], [0.48, '#FFF8EA'], [0.74, '#FFE0C0'], [0.92, '#F7A26E'], [1, '#DE5228']], x + nx * b * sg, y + ny * b * sg, x - nx * b * sg, y - ny * b * sg);
  let s = body(P, { fill: grad, sh: 0.5, shC: '#6A1400', shD: [1.8, 3] });
  // sốt bám phía khuất sáng: mép lượn, một lưỡi sốt vắt lên lưng bánh
  const low = Q.filter((p) => p[1] * k > b * 0.5).sort((p, z) => p[0] - z[0]), x0 = low[0][0], x1 = low[low.length - 1][0], N = 5, up = R.i(1, 3);
  const edge = Array.from({ length: N }, (_, i) => [lerp(x0, x1, (i + 0.6) / (N + 0.2)), k * b * (lerp(0.8, 0.08, coat) + R.pm(0.14) - (i === up ? 0.5 : 0))]);
  s += el(closed(t.all([...edge, ...low.reverse()]), 0.17), lin([[0, '#FF8A4A', 0.7], [0.5, '#F2532A', 0.9], [1, '#C9240B', 0.95]]));
  const g0 = -a * 0.7, g1 = a * R.r(0.35, 0.6), yy = -k * b * 0.5;
  s += line(open(t.all([[g0, yy + q * 0.3], [(g0 + g1) / 2, yy + q * 0.9], [g1, yy + q * 0.7]])), '#FFFFFF', w * 0.14, { opacity: sunk ? 0.7 : 1 }) + dabs([t(g1 + 5, yy + q * 0.5)], '#FFFFFF', w * 0.13);
  if (face) {
    const F = closed(t.all(blobPts(w * 0.21, b * 0.93, { seed: 'mat' + seed, n: 7, wob: 0.03 }).map(([p, z]) => [p - a - 0.6, z])));
    s += el(F, lin(sunk ? ['#FFFAEF', '#FFE3C6'] : ['#FFFFFF', '#FFF4E2']), { stroke: '#F2A277', 'stroke-width': 0.8 });
  }
  return s;
}

// ---------------------------------------------------------------- chả cá
/** Miếng chả cá mỏng gấp nếp lượn sóng: bốn múi gấp, mép cắt nhạt màu, lưng vàng nâu, góc đẫm sốt. */
function fishCake(x, y, { rot = 0, s = 1, seed = 1 } = {}) {
  [x, y] = C(x, y);
  const R = rng('eomuk' + seed), t = at(x, y, rot, s), n = 4, w = 12, up = [], dn = [];
  for (let i = 0; i < n; i++) {
    const c = (i - (n - 1) / 2) * w, h = 16.5 + R.pm(1.6), v = 13.2 + R.pm(1);
    up.push([c - 3, -h + 0.6], [c + 2, -h]); dn.unshift([c + 4, h + 0.4], [c - 1, h]);
    if (i < n - 1) { up.push([c + w / 2, -v]); dn.unshift([c + w / 2 + 2, v]); }
  }
  const e = (n * w) / 2, P = t.all([...up, [e, -9], [e + 1.5, 2], [e + 1, 11], ...dn, [-e + 1, 10], [-e - 1.5, 0], [-e, -10]]), d = closed(P);
  const fold = (dx, y0, y1) => [-1, 0, 1].map((i) => { const c = i * w + dx; return open(t.all([[c, y0], [c - 1, 0], [c + 1.8, y1]])); }).join('');
  let o = body(P, { fill: lin(['#FFDB98', '#F3B75E', '#D88C36']), sh: 0.5, shC: '#6A1400', shD: [2, 3.4] });
  o += el(crescent(P, { dir: [0.25, 0.97], w: 3.2 * s, e: 0.2 }), '#FFF0CB') + line(fold(2.6, -10, 11), '#C9772A', 4.4 * s, { opacity: 0.45 }) + line(fold(0.4, -12.4, 13), '#8E4710', 1.9 * s, { opacity: 0.75 });
  o += line([-1.5, -0.5, 0.5, 1.5].map((i) => open(t.all([[i * w - 1.6, -11 + R.pm(1.5)], [i * w - 2.6, -3], [i * w - 1.6, 4 + R.pm(2)]]))).join(''), '#FFF8DC', 2 * s, { opacity: 0.85 });
  // sốt đọng ở góc dưới
  return o + el(closed(t.all([[e - 13, 15.6], [e - 9, 7], [e - 4, 8.6], [e - 1, 1], [e + 1.4, 2.4], [e + 1, 11], [e - 2, 16.6], [e - 7, 17]])), lin(['#FF7A3C', '#DE3010']), { opacity: 0.9 }) + line(open(t.all([[e - 6, 11.4], [e - 2.6, 9.6], [e - 1, 6]])), '#FFE4D0', 1.3 * s, { opacity: 0.85 });
}

// ---------------------------------------------------------------- phô mai
const pull = (pts, w0, w1) => closed(tube(along(pts.map((p) => C(...p)), 5), (u) => lerp(w1, w0, Math.abs(2 * u - 1) ** 1.8), { cap: false }));
/** Mảng phô mai chảy phủ lên các thỏi bánh, kéo sợi sang mảng nhỏ bên dưới. */
function cheese() {
  const k = 0.17;
  const P = [[-41, -16], [-39, -28], [-27, -34], [-19, -44], [-5, -46], [4, -54], [13, -51], [15, -42], [27, -42], [38, -36], [39, -26], [33, -19], [41, -12], [42, -2], [33, 4], [25, 6], [22, 15], [12, 19], [2, 15], [-8, 19], [-18, 15], [-27, 17], [-37, 11], [-36, 1], [-45, -5]].map((p) => C(...p));
  const Q = [[-42, 41], [-34, 34], [-22, 33], [-12, 29], [-2, 28], [3, 34], [-3, 41], [-13, 44], [-20, 51], [-28, 50], [-35, 52]].map((p) => C(...p));
  const web = pull([[-30, 12], [-34, 24], [-34, 38]], 4.6, 1.3) + pull([[-17, 12], [-21, 23], [-22, 38]], 4.4, 1.5) + pull([[-6, 14], [-10, 23], [-11, 34]], 3.8, 1) + pull([[4, 12], [2, 22], [-2, 33]], 4.2, 1.3) +
    pull([[36, -30], [48, -35], [59, -33]], 3.6, 1) + pull([[37, -1], [46, 5], [49, 14]], 3.4, 1.1) + pull([[-38, -24], [-50, -22], [-60, -27]], 3.6, 1);
  const d = closed(P, k) + closed(Q, k) + web;
  let s = el(d, '#7A1C00', { opacity: 0.22, transform: 'translate(2.6 4.4)' }) + el(d, '#7A1C00', { opacity: 0.42, transform: 'translate(1.3 2.2)' });
  s += el(d, linU([[0, '#FFF8CF'], [0.45, '#FFE581'], [1, '#FDC040']], ...C(-34, -44), ...C(30, 36)));
  const hump = (pts, w) => closed(tube(along(pts.map((p) => C(...p)), 4), (u) => w * Math.sin(Math.PI * (0.08 + 0.84 * u)), { cap: false }));
  const val = hump([[-38, 4], [-16, -7], [10, -20], [34, -28]], 3.2) + hump([[-20, 14], [4, 2], [34, -12]], 3.2) + hump([[-36, -20], [-20, -28], [6, -42]], 3);
  const top = hump([[-32, -6], [-14, -17], [8, -28]], 2.7) + hump([[-20, 6], [0, -5], [20, -15]], 2.7) + hump([[-31, -27], [-20, -34]], 2) + hump([[14, 7], [30, -2]], 2) + hump([[-32, 41], [-20, 37]], 1.9);
  s += clip(closed(P, k), el(val, '#EE9F25', { opacity: 0.5 })) + el(crescent(P, { dir: LO, w: 3.8, cut: 0.05 }) + crescent(Q, { dir: LO, w: 3 }), '#E5901A', { opacity: 0.6 }) + el(top, '#FFFFF2', { opacity: 0.95 });
  // đốm khò xém nhẹ
  const R = rng('kho4'), brown = rad([[0, '#C9661A', 0.75], [0.6, '#E08A22', 0.5], [1, '#F0A92E', 0]], [0.5, 0.5, 0.5]);
  for (const [a, b, r] of [[-24, -14, 5], [6, -10, 4.2], [-4, -36, 4], [20, -30, 3.6], [-8, 7, 3.4], [28, -6, 3.4]]) s += elli(...C(a, b), r, r * 0.6, brown, R.r(-50, -5));
  return s + el(crescent(P, { w: 1.8, e: 1.1, cut: 0.3 }) + crescent(Q, { w: 1.4, e: 0.8, cut: 0.3 }), '#FFFFFF', { opacity: 0.9 });
}

// ---------------------------------------------------------------- mè
function sesame(list) {
  const R = rng('me7'), L = list.map(([x, y]) => { const a = R() * 6.28; return [...C(x, y), Math.cos(a) * 1.5, Math.sin(a) * 1.5]; });
  return dabs(L.map(([a, b, c, e]) => [a + 0.7, b + 1.1, c, e]), '#4A0602', 2.3, { opacity: 0.45 }) + dabs(L, '#FFF1CC', 2.2);
}

export default () => svg([
  [0, 4, 8, 12, 16].map((w) => el(closed(at(CX, CY, -43).all(HANDLE)), '#0C3B22', { opacity: 0.06, stroke: '#0C3B22', 'stroke-width': w, transform: 'translate(4 8)' })),
  roundShadow(CX, CY, RP, { dx: 4, dy: 7, grow: 8 }),
  pan(),
  sauce(),
  // lớp dưới chìm trong sốt
  cake(-56, 27, { rot: 58, len: 46, seed: 2, sunk: true, coat: 0.4 }),
  cake(49, -45, { rot: 40, len: 46, seed: 3, sunk: true, coat: 0.35 }),
  cake(8, 62, { rot: 2, len: 50, seed: 4, sunk: true, coat: 0.4 }),
  cake(-16, -63, { rot: -10, len: 46, seed: 5, sunk: true, coat: 0.35 }),
  cake(65, -4, { rot: 82, len: 40, seed: 15, sunk: true, coat: 0.4 }),
  sauceGloss(),
  // chả cá
  fishCake(-50, -33, { rot: -58, s: 0.98, seed: 1 }),
  fishCake(27, -55, { rot: 24, s: 0.84, seed: 2 }),
  // lớp trên
  cake(-8, -28, { rot: -32, len: 68, w: 21, seed: 7, coat: 0.25 }),
  cake(38, -20, { rot: -26, len: 48, w: 20, seed: 8, coat: 0.3, face: false }),
  cake(-26, 5, { rot: -30, len: 68, w: 21, seed: 9, coat: 0.25 }),
  cake(20, 6, { rot: -34, len: 62, w: 21, seed: 10, coat: 0.3 }),
  cake(-18, 41, { rot: -20, len: 58, w: 21, seed: 6, coat: 0.3 }),
  cake(17, 37, { rot: 240, len: 44, w: 20, seed: 11, coat: 0.3 }),
  cheese(),
  eggHalf(...C(47, 36), { r: 22.5, rot: -52, seed: 3, tone: 'jammy' }),
  scallionRings(0, 0, { pts: [[-30, -26], [0, -44], [30, -34], [30, -6], [6, 12], [-26, 8]].map((p) => C(...p)), n: 7, seed: 'h1', size: 3, gap: 13 }),
  scallionRings(0, 0, { pts: [[-62, 14], [-48, 26], [-10, 40], [20, 44], [14, 68], [-30, 60], [-58, 40]].map((p) => C(...p)), n: 5, seed: 'h2', size: 2.8, gap: 14 }),
  sesame([[-20, -20], [-8, -12], [12, -18], [22, -6], [-2, 4], [-28, 1], [2, -38], [-38, 8], [-26, 40], [-12, 34], [16, 36], [36, -26], [48, -20], [-50, -40], [-46, 26], [8, 58], [24, -54], [-58, -28], [16, 12]]),
]);
