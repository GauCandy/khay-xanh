// Nem chua rán: mẹt tre lót giấy, tám chiếc nem áo bột xù xếp chéo, một chiếc bẻ đôi lộ nhân hồng.
import {
  rng, at, blobPts, closed, open, poly, lin, rad, clip, el, line, dabs, crescent, inset, body, lerp, scatter, inPoly, pattern, num, LIGHT, DEG,
  met, sauceBowl, acrossGrad, svg,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

/** Đường viền một chiếc nem. cut: 0 = nguyên, 1 = đầu phải bị bẻ, -1 = đầu trái bị bẻ. */
function outline(h, b, R, bend, cut) {
  const up = [], dn = [], N = Math.round(h / 4.4);
  const bow = (x) => bend * (1 - (x / h) ** 2);
  for (let i = 0; i <= N; i++) {
    const x = lerp(-h + (cut === -1 ? 0 : b * 0.72), h - (cut === 1 ? 0 : b * 0.72), i / N);
    up.push([x + R.pm(0.5), bow(x) - b * (1 + 0.03 * Math.sin(i * 1.3)) + R.pm(0.6)]);
    dn.unshift([x + R.pm(0.5), bow(x) + b * (1 + 0.03 * Math.cos(i * 1.7)) + R.pm(0.6)]);
  }
  const capAt = (k) => [-58, -22, 14, 50].map((a) => [k * (h - b * 0.72 + b * 0.86 * Math.cos(a * DEG)) + R.pm(0.5), k * b * 0.97 * Math.sin(a * DEG) + R.pm(0.5)]);
  return [...up, ...(cut === 1 ? [] : capAt(1)), ...dn, ...(cut === -1 ? [] : capAt(-1))];
}

/** Vụn bột xù: mảnh dẹt nhiều cạnh, to nhỏ không đều. */
const flake = (x, y, q, R) => {
  const a0 = R() * 360, n = R.chance(0.75) ? 4 : 5;
  return poly(Array.from({ length: n }, (_, i) => { const a = (a0 + (i / n) * 360 + R.pm(20)) * DEG, k = q * R.r(0.65, 1.2); return [x + Math.cos(a) * k * 1.15, y + Math.sin(a) * k * 0.9]; }));
};

const vien = ({ x, y, rot, len = 80, w = 21, seed, bend = 0, cut = 0 }) => at(x, y, rot).all(outline(len / 2, w / 2, rng('vien' + seed), bend, cut));
/** Nem áo bột xù chiên vàng. lift: độ cao trong chồng, càng cao bóng càng xa. tren: viền các chiếc nằm đè lên (vụn bị che thì khỏi vẽ). */
function nem(n, tren) {
  const { x, y, rot, len = 80, w = 21, seed, cut = 0, lift = 1, tone = 0 } = n;
  const R = rng('nem' + seed), t = at(x, y, rot), h = len / 2, b = w / 2, che = tren.map((p) => inset(p, 1.8)), lo = (p) => !che.some((q) => inPoly(q, p[0], p[1]));
  const P = vien(n), Q = P.filter((_, i) => i % 2 === 0);
  const C = [
    [[0, '#FFD468'], [0.32, '#F8AE3E'], [0.7, '#DE7F1D'], [1, '#A44C0C']],
    [[0, '#FBBF50'], [0.32, '#E8942E'], [0.7, '#C46314'], [1, '#823707']],
    [[0, '#FFE08A'], [0.32, '#FFBE50'], [0.7, '#EA9029'], [1, '#B45A12']],
  ][tone];
  let s = body(P, { k: 0.1, fill: acrossGrad(x, y, rot, b, C), sh: 0.4 + lift * 0.03, shC: '#451703', shD: [1.5 + lift * 0.6, 2.3 + lift] });
  s += el(crescent(Q, { dir: LO, w: b * 0.62, cut: 0.05 }), '#7A2E05', { opacity: 0.28 });
  const nx = -Math.sin(rot * DEG), ny = Math.cos(rot * DEG), sg = nx * LIGHT[0] + ny * LIGHT[1] > 0 ? 1 : -1;
  const depth = ([a, c]) => (((a - x) * nx + (c - y) * ny) * sg) / b;
  // mỗi vụn: mặt trên sáng dần theo hướng đèn, khe tối nằm dưới-phải
  const G = ['', '', ''], z = (p) => (depth(p) > 0.15 ? 0 : depth(p) > -0.5 ? 1 : 2);
  for (const p of scatter(inset(P, 0.9), Math.round(len * (tone === 1 ? 0.5 : 0.62)), R, 2.9)) { const v = flake(p[0], p[1], R.chance(0.3) ? R.r(1.7, 2.3) : R.r(0.8, 1.5), R); if (lo(p)) G[z(p)] += v; }
  P.forEach((p, i) => { if (i % 2 === 1 && lo(p) && !(cut && cut * (t(1, 0)[0] - x) * (p[0] - x) + cut * (t(1, 0)[1] - y) * (p[1] - y) > h - 3)) G[z(p)] += flake(p[0], p[1], R.r(1, 1.7), R); });
  const col = [['#FFE08F', '#FABC54', '#D6832B'], ['#FFD07A', '#EDA340', '#BF6B20'], ['#FFEBAA', '#FFCB6A', '#E29236']][tone];
  G.forEach((d, i) => { s += el(d, '#8F3F07', { opacity: 0.5, transform: 'translate(.7 1)' }); s += el(d, col[i]); });
  s += dabs(scatter(inset(P, b * 0.4), 9, R, 6).map(([a, c]) => [a - nx * -sg * b * 0.2, c - ny * -sg * b * 0.2]), '#FFF6CF', 1.2, { opacity: 0.9 });
  return cut ? s + face(...t(cut * h, 0), rot, b, cut, seed) : s;
}

/** Mặt bẻ: vỏ bột mỏng, nhân nem hồng có sợi bì và tóp mỡ. */
function face(x, y, rot, b, dir, seed) {
  const R = rng('mat' + seed), t = at(x, y, rot);
  const O = t.all(blobPts(b * 0.84, b * 1.1, { seed: 'o' + seed, n: 16, wob: 0.05, rough: 0.8 }));
  const I = inset(O, 1.6), M = inset(O, 2.5), d = closed(M);
  const bi = scatter(inset(M, 1.6), 9, R, 3).map(([p, q]) => [p, q, R.pm(2.6), R.pm(1.6)]);
  return el(closed(O), '#4A1C04', { opacity: 0.3, transform: 'translate(1 2)' }) + el(closed(O), lin(['#F9B94E', '#D97D1E', '#A6500F'])) + el(closed(I), lin(['#FFF0C4', '#FBD48A'])) +
    el(d, rad(['#FFB3AE', '#F88388', '#E05C6A'], [0.38, 0.34, 0.74])) +
    clip(d, el(crescent(M, { dir: LO, w: b * 0.36 }), '#B9384C', { opacity: 0.38 }) +
      dabs(scatter(M, 8, R, 3.2), '#CF4757', 1.6, { opacity: 0.55 }) + dabs(bi, '#FFDDD6', 0.95, { opacity: 0.95 })) +
    el(crescent(M, { w: 1.2, e: 0.5, cut: 0.4 }), '#FFF1EC', { opacity: 0.85 });
}

/** Thanh rau củ xắt vuông: mặt trên, mặt bên, đầu cắt. kind: 'dua' (dưa leo còn vỏ) | 'dau' (củ đậu). */
function baton(x, y, { rot = 0, len = 60, w = 10, kind = 'dua', seed = 1 } = {}) {
  const R = rng('bt' + seed), t = at(x, y, rot), h = len / 2, a = w / 2, q = w * 0.36, j = () => R.pm(0.5);
  const top = [[-h, -a + j()], [0, -a + j()], [h, -a + j()], [h + 0.6, a - q], [0, a - q + j()], [-h, a - q]];
  const side = [[-h, a - q], [0, a - q + 0.2], [h + 0.6, a - q], [h - 0.4, a + 0.8], [0, a + 1 + j()], [-h + 0.8, a + 0.8]];
  const all = t.all([[-h, -a], [0, -a - 0.2], [h, -a], [h + 0.8, 0], [h - 0.4, a + 0.8], [0, a + 1], [-h + 0.8, a + 0.8]]);
  const c = kind === 'dua' ? { top: ['#F0FFCB', '#D2F19B', '#AEDD78'], side: ['#4FB03C', '#247F35'], hi: '#FFFFF0' } : { top: ['#FFFFFF', '#FFFEF3', '#F0EFD8'], side: ['#DAD9B8', '#B9BA93'], hi: '#FFFFFF' };
  let s = body(all, { k: 0.05, fill: c.side[0], sh: 0.34, shC: '#3A2A08', shD: [1.8, 2.9] });
  s += el(closed(t.all(side), 0.05), lin(c.side)) + el(closed(t.all(top), 0.05), lin(c.top));
  if (kind === 'dua') {
    const n = Math.floor(len / 5.6), sd = Array.from({ length: n }, (_, i) => { const p = t(-h + 4 + i * 5.6 + R.pm(0.7), -a * 0.42 + R.pm(0.5)), z = t(-h + 5.8 + i * 5.6, -a * 0.42); return [...p, z[0] - p[0], z[1] - p[1]]; });
    s += dabs(sd, '#8CBF58', 1.9, { opacity: 0.6 }) + dabs(sd, '#FFFFE4', 1.1);
    s += line(open(t.all([[-h + 1, a - q - 0.4], [0, a - q - 0.2], [h, a - q - 0.4]])), '#8FD257', 1);
  } else {
    s += line([-0.45, 0.05].map((k, i) => open(t.all([[-h + 5 + i * 9, a * k], [i * 4, a * k + 0.5], [h - 8 + i * 3, a * k]]))).join(''), '#D5D4B2', 0.7, { opacity: 0.75 });
  }
  return s + line(open(t.all([[-h + 1.4, -a + 0.9], [0, -a + 0.9], [h - 1.4, -a + 0.9]])), c.hi, 1.1, { opacity: 0.95 });
}

/** Giấy thấm dầu kẻ ô xanh cắt tròn góc, vừa lòng mẹt. */
function liner(x, y, rx, ry, rot) {
  const R = rng('giay'), t = at(x, y, rot);
  const P = t.all(blobPts(rx, ry, { seed: 'giay', n: 28, wob: 0.03, sq: 3.1, rough: 0.9 })), d = closed(P, 0.1), c = '#63BD52';
  const tile = pattern(17, 17, `<path fill="${c}" opacity=".27" d="M0 0h8.5v17h-8.5z"/><path fill="${c}" opacity=".27" d="M0 0h17v8.5h-17z"/>`, `rotate(${rot + 45} ${num(x)} ${num(y)})`);
  const fold = (a, b, m) => line(open(t.all([a, m, b])), '#0C3B22', 1.5, { opacity: 0.1 }) + line(open(t.all([a, m, b].map(([p, q]) => [p + 1.5, q + 1.1]))), '#FFFFFF', 1.3, { opacity: 0.9 });
  const oil = [[-50, 34, 15, 11], [44, 40, 19, 13], [58, 4, 12, 15]].map(([p, q, a, b], i) => closed(at(...t(p, q), R.pm(30)).all(blobPts(a, b, { seed: 'dau' + i, wob: 0.16 })))).join('');
  return el(d, '#4A2A0C', { opacity: 0.3, transform: 'translate(1.8 2.8)' }) + el(d, lin(['#FFFFFF', '#FCFCF3', '#E9EEDC'])) + el(d, tile) +
    clip(d, fold([-rx, -8], [-34, -ry], [-48, -34]) + fold([22, ry], [rx, 16], [54, 48]) + fold([-rx, 34], [-26, ry], [-48, 50]) + el(oil, '#EDB44A', { opacity: 0.22 })) +
    el(crescent(P, { w: 1.5, e: 0.2 }), '#FFFFFF', { opacity: 0.9 });
}
/** Vụn bột rơi quanh nem. */
function crumbs() {
  const R = rng('vun'); let d = '';
  for (const [x, y] of [[50, 146], [55, 160], [47, 131], [113, 199], [122, 202], [104, 197], [172, 180], [181, 171], [186, 150], [140, 198], [66, 183]]) d += flake(x + R.pm(2), y + R.pm(2), R.r(1.1, 2.1), R);
  return el(d, '#4A1C04', { opacity: 0.35, transform: 'translate(.9 1.4)' }) + el(d, '#F0A53A');
}

// từ dưới lên: ba chiếc lót chéo, ba chiếc gác ngang, một chiếc nằm trên, một chiếc bẻ đôi
const CHONG = [
  { x: 166, y: 124, rot: 46, seed: 1, bend: 1.2, tone: 1 },
  { x: 133, y: 160, rot: 48, seed: 2, bend: -1, tone: 1 },
  { x: 76, y: 159, rot: 47, seed: 3, bend: 1, tone: 1 },
  { x: 87, y: 114, rot: -43, seed: 4, bend: -1.4, lift: 2 },
  { x: 115, y: 136, rot: -36, seed: 5, bend: 1, lift: 2, len: 84 },
  { x: 143, y: 168, rot: -35, seed: 6, bend: 1.2, lift: 2 },
  { x: 119, y: 102, rot: 18, seed: 7, bend: -1.5, lift: 3, tone: 2 },
  { x: 93, y: 147, rot: 21, len: 46, w: 24, seed: 8, cut: 1, lift: 3.4, tone: 2 },
  { x: 156, y: 149, rot: -20, len: 46, w: 24, seed: 9, cut: -1, lift: 3.4, tone: 2 },
];

export default () => svg([
  met(120, 118, 105),
  liner(120, 119, 79, 76, -10),
  crumbs(),
  // dưa leo và củ đậu tựa phía sau
  baton(60, 81, { rot: -53, len: 58, w: 11, kind: 'dua', seed: 2 }),
  baton(73, 82, { rot: -49, len: 66, w: 11.5, kind: 'dau', seed: 1 }),
  baton(89, 81, { rot: -46, len: 64, w: 11, kind: 'dua', seed: 4 }),
  baton(110, 56, { rot: -10, len: 54, w: 11.5, kind: 'dau', seed: 3 }),
  sauceBowl(168, 69, 27, { kind: 'tuongot', dish: 'yellow', seed: 3 }),
  CHONG.map((n, i) => nem(n, CHONG.slice(i + 1).map(vien))),
]);
