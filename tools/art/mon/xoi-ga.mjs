// Xôi gà xé: xôi nghệ trên lá chuối, gà xé sợi còn da vàng giòn, hành phi, rau răm, chén mắm gừng.
import {
  svg, rng, at, blobPts, closed, open, poly, lin, clip, el, line, dabs, crescent, inset, inPoly, tube, along, arcPts, scatter, lerp, LIGHT,
  plate, sauceBowl, riceMound,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

const MEAT = [
  ['#FFFEF8', '#FEF0D4', '#EBC08A'],
  ['#FFF7E2', '#F9DEB0', '#DBA365'],
  ['#FCE4BC', '#EABB80', '#BC7B43'],
  ['#FFD868', '#F09A2A', '#BC5A10'], // sợi da vàng giòn
];

/** Lọn gà xé tay: các tao thịt dẹt đầu xé vát, dài ngắn và lệch hướng nhau. tones = màu từng tao. */
function shred(x, y, { rot = 0, len = 42, w = 5, tones = [0, 1, 0], seed = 1, fine = true } = {}) {
  const R = rng('shred' + seed), t = at(x, y, rot), bow = R.pm(6), k = tones.length;
  let sh = '', dk = '', hi = '', o = '';
  tones.forEach((tone, i) => {
    const L = len * R.r(0.74, 1.06), q = at(R.pm(len * 0.1), (i - (k - 1) / 2) * w * 0.8, R.pm(9)), c = bow + R.pm(2.5), h = (w / 2) * R.r(0.86, 1.2), v = R.pm(2.6), z = R.pm(2.6);
    const y0 = (a) => c * (2.2 * (a / L) ** 2 * 1.6 - 0.45);
    const p = (a, b) => q(a, y0(a) + b);
    o += el(closed(t.all([p(-L / 2 + v, -h * 0.5), p(-L * 0.24, -h), p(L * 0.2, -h * 0.9), p(L / 2 + z, -h * 0.55), p(L / 2 - z, h * 0.5), p(L * 0.24, h), p(-L * 0.2, h * 0.92), p(-L / 2 - v, h * 0.55)])), lin(MEAT[tone]));
    sh += open(t.all([p(-L * 0.45, 0), p(0, 0), p(L * 0.45, 0)]));
    if (fine || i === 0) dk += open(t.all([p(-L * 0.42, h * 0.3), p(0, h * 0.42), p(L * 0.42, h * 0.25)]));
    hi += open(t.all([p(-L * 0.32, -h * 0.36), p(L * 0.2, -h * 0.42)]));
  });
  return line(sh, '#5A2606', w * 1.05, { opacity: 0.4, transform: 'translate(1.3 2.4)' }) + `<g stroke="#B87436" stroke-width=".5" stroke-opacity=".75">${o}</g>` + line(dk, '#B4702F', 0.8, { opacity: 0.55 }) + line(hi, '#FFFFFF', 1.1, { opacity: 0.85 });
}

/** Miếng gà còn da: da vàng ruộm phồng rộp bóng mỡ, mép dưới lộ thớ thịt trắng. */
function skinPiece(x, y, { rot = 0, w = 44, h = 22, seed = 1, meat = 6, dark = 0 } = {}) {
  const R = rng('skin' + seed), t = at(x, y, rot), N = 13;
  const P = t.all(blobPts(w / 2, h / 2, { seed: 'sk' + seed, n: N, wob: 0.1, sq: 2.6, rough: 0.9 })), d = closed(P);
  const M = P.map(([a, b]) => [a + meat * 0.45 + R.pm(0.8), b + meat + R.pm(0.8)]), md = closed(M);
  const th = M.filter((p) => p[1] > y).flatMap(([a, b]) => [[a - 2.6, b - 5.2, 1.4, 3.6], [a + 0.6, b - 4.4, 1, 3]]);
  let s = el(md, '#4A1E06', { opacity: 0.38, transform: 'translate(1.7 3.2)' }) + el(md, lin(['#FFFAEC', '#FCEBCB', '#E3B47C'])) + dabs(th, '#C4874A', 0.8, { opacity: 0.6 }) + el(d, '#8A3E0C', { opacity: 0.4, transform: 'translate(.6 1.4)' });
  s += el(d, lin(dark ? ['#FFC850', '#EC8D22', '#B04F0E'] : ['#FFD968', '#F5A12B', '#C66511']));
  const bl = scatter(inset(P, 3), Math.round((w * h) / 38), R, 4), pick = (k) => bl.filter((_, i) => i % 3 === k), big = pick(0);
  const fold = [-0.2, 0.16].map((q) => open(t.all([[-w * 0.36, h * (q + 0.1)], [-w * 0.08, h * (q - 0.1)], [w * 0.14, h * (q + 0.1)], [w * 0.37, h * (q - 0.02)]]))).join('');
  s += el(crescent(P, { dir: LO, w: h * 0.32, cut: 0 }), '#8A2F05', { opacity: 0.4 }) + line(fold, '#94400A', 1.5, { opacity: 0.42 }) + line(fold, '#FFEBA8', 1, { opacity: 0.6, transform: 'translate(-.5 -1.2)' }) +
    dabs(big, '#8A3408', 3.9, { opacity: 0.42, transform: 'translate(.7 .9)' }) + dabs(big, '#FCBC4B', 3.5) + dabs(big, '#FFF6CF', 1.3, { transform: 'translate(-.7 -.8)' }) + dabs(pick(1), '#FFDE86', 1.9, { opacity: 0.85 }) + dabs(pick(2), '#8A3408', 1.5, { opacity: 0.5 });
  return s + el(crescent(P, { w: 2, e: 1.7, cut: 0.42 }), '#FFFBE4', { opacity: 0.92 });
}

/** Lá rau răm: thon dài, vệt chữ V sẫm giữa lá. Gốc ở (x,y). */
function laksa(x, y, { rot = 0, len = 34, w = 9.5, bend = 3 } = {}) {
  const t = at(x, y, rot), b = w / 2, mid = along([[0, 0], [len * 0.35, bend], [len * 0.7, bend * 0.8], [len, 0]], 7);
  const P = t.all(tube(mid, (u) => b * Math.max(0.06, Math.sin(Math.PI * u ** 0.72) ** 0.9), { cap: false })), d = closed(P);
  const half = closed(t.all([mid[0], mid[3], mid[6], [len * 0.7, b * 3], [len * 0.2, b * 3]]), 0.1), m = mid[3], v = b * 1.2;
  let vein = '';
  for (const i of [1, 2, 4]) for (const k of [-1, 1]) vein += open(t.all([mid[i], [mid[i][0] + len * 0.11, mid[i][1] + k * b * 0.78]]));
  return el(d, '#2A2A08', { opacity: 0.42, transform: 'translate(1.5 2.8)' }) + el(d, lin(['#8FD84A', '#38A03B', '#14682F'])) +
    clip(d, el(half, '#0B4521', { opacity: 0.32 }) + el(poly(t.all([[m[0] - 7, m[1] - v], [m[0] + 1, m[1]], [m[0] - 7, m[1] + v], [m[0] - 1, m[1] + v], [m[0] + 7, m[1]], [m[0] - 1, m[1] - v]])), '#3E1B30', { opacity: 0.5 }) + line(vein, '#CFF08E', 0.6, { opacity: 0.45 })) +
    line(open(t.all(mid.slice(0, 6))), '#D3F296', 0.9, { opacity: 0.85 }) + el(crescent(P, { w: 1.1, e: 0.6, cut: 0.5 }), '#F0FFC8', { opacity: 0.6 });
}

/** Miếng lá chuối vuông lót xôi, gân mảnh song song, mép xé hơi gợn. */
function leafSquare(x, y, { rot = 0, w = 150, h = 140, seed = 1 } = {}) {
  const R = rng('la' + seed), t = at(x, y, rot), a = w / 2, b = h / 2, up = [], dn = [];
  for (let i = 0; i <= 6; i++) { const u = i / 6, k = 0.9 + 0.1 * Math.sin(Math.PI * u); up.push([lerp(-a, a, u) + R.pm(1.4), -b * k + R.pm(1.8)]); dn.push([lerp(a, -a, u) + R.pm(1.4), b * k + R.pm(1.8)]); }
  const P = t.all([...up, [a + 2, -b * 0.3], [a + 1, b * 0.4], ...dn, [-a - 1, b * 0.35], [-a - 2, -b * 0.3]]), d = closed(P, 0.12), v = ['', ''];
  let n = 0;
  for (let q = -a - 12; q < a + 6; q += 5) { const j = q + R.pm(0.9); v[n++ % 2] += open(t.all([[j, -1], [j + 10, -b - 2]])) + open(t.all([[j, 1], [j + 10, b + 2]])); }
  return el(d, '#0C3B22', { opacity: 0.3, transform: 'translate(2.2 3.8)' }) + el(d, lin(['#82CC4E', '#4DA83E', '#2A7D37'])) +
    clip(d, el(poly(t.all([[-a - 4, 0], [a + 4, 0], [a + 4, b + 6], [-a - 4, b + 6]])), '#17642C', { opacity: 0.3 }) + line(v[0], '#1E6E2E', 1.1, { opacity: 0.42 }) + line(v[1], '#A6E06C', 0.9, { opacity: 0.5 }) +
      line(open(t.all([[-a - 4, 0.8], [a + 4, 0.8]])), '#256F2E', 5.4, { opacity: 0.45 }) + line(open(t.all([[-a - 4, 0], [a + 4, 0]])), '#B9E57E', 3.2)) +
    el(crescent(P, { w: 2, e: 0.3 }), '#DDF8AE', { opacity: 0.65 });
}

/** Hành phi: vòng cung xoăn vàng nâu. */
function crispy(pts, seed, size = 4.6) {
  const R = rng('hp' + seed), D = ['', ''];
  pts.forEach(([a, b], i) => { const q = size * R.r(0.7, 1.1), z = R() * 360; D[i % 2] += open(at(a, b).all(arcPts(0, 0, q, z, z + R.r(130, 270), 5, q * R.r(0.55, 0.9)))); });
  return D.map((d, i) => line(d, '#3A1A08', 2.4, { opacity: 0.36, transform: 'translate(.8 1.5)' }) + line(d, i ? '#A3550F' : '#87410E', 2.5) + line(d, i ? '#F7BC58' : '#DE8C30', 1.35)).join('');
}

/** Gừng băm và sợi gừng nổi trong chén mắm. */
function ginger(x, y, r) {
  const R = rng('gung'), a = scatter(at(x, y).all(blobPts(r, r, { n: 12, wob: 0 })), 14, R, 4).map(([p, q]) => { const k = R() * 6.28, l = R.r(1.6, 5); return [p, q, Math.cos(k) * l, Math.sin(k) * l]; });
  return dabs(a, '#6E3206', 2.2, { opacity: 0.45, transform: 'translate(.6 1)' }) + dabs(a, '#F8D566', 2.1) + dabs(a, '#FFF6C4', 0.9, { transform: 'translate(-.3 -.4)' });
}

/** Bỏ các hạt xôi nằm khuất hẳn dưới ụ gà cho nhẹ file. */
const cull = (s, pts) => s.replace(/M(-?[\d.]+) ?(-?[\d.]+)l[^M"]+/g, (m, a, b) => (inPoly(pts, +a, +b) ? '' : m));

/** Gom thuộc tính nét tròn lên một nhóm chung cho nhẹ file. */
const CAP = ' stroke-linecap="round" stroke-linejoin="round"';
const rounded = (list) => `<g${CAP}>${list.join('').replaceAll(CAP, '')}</g>`;

export default () => {
  const hx = 110, hy = 98; // tâm ụ gà
  // lọn gà: [góc, lệch x, lệch y, dài, rộng, màu từng tao]
  const under = [
    [28, -36, -16, 38, 5.4, [1, 0]], [-12, 4, -25, 42, 5.4, [0, 1]], [-32, 37, -15, 40, 5.4, [0, 3, 1]],
    [-78, 47, 10, 34, 5.4, [1, 0, 0]], [74, -47, 8, 34, 5.4, [0, 0, 1]], [-34, 33, 25, 38, 5.4, [2, 1, 0]],
    [36, -31, 25, 38, 5.4, [0, 1, 2]], [10, 3, 33, 46, 5.4, [0, 1, 2]],
  ];
  const over = [[14, -30, 18, 46, 5.8, [0, 1, 0]], [-30, 25, 22, 46, 5.8, [0, 0, 1]], [-14, -9, 29, 42, 5.4, [3, 0]], [62, 40, 7, 34, 5.4, [0, 0]]];
  const lay = (list, tag) => list.map(([rot, dx, dy, len, w, tones], i) => shred(hx + dx, hy + dy, { rot, len, w, tones, seed: tag + i, fine: tag === 'o' })).join('');
  const heap = at(hx + 1, hy + 5).all(blobPts(53, 36, { seed: 'heap', n: 12, wob: 0.06 })), hd = closed(heap);

  return svg(rounded([
    plate(120, 118, 104),
    leafSquare(114, 113, { rot: -13, w: 152, h: 142, seed: 4 }),
    cull(riceMound(112, 118, { rx: 66, ry: 58, rot: -8, kind: 'stickyYellow', seed: 7, loose: 6, density: 0.84 }), inset(heap, 3)),
    el(hd, '#7A3C04', { opacity: 0.2, transform: 'translate(3 6)' }), el(hd, '#8A4A08', { opacity: 0.4 }), el(closed(inset(heap, 8)), '#D9A464'),
    lay(under, 'u'),
    skinPiece(134, 86, { rot: 26, w: 48, h: 25, seed: 8 }),
    skinPiece(86, 84, { rot: -26, w: 52, h: 27, seed: 3 }),
    lay(over, 'o'),
    skinPiece(107, 105, { rot: -7, w: 50, h: 25, seed: 5, dark: 1 }),
    shred(82, 105, { rot: 40, len: 34, w: 5.2, tones: [0, 0], seed: 't1' }), shred(136, 109, { rot: -30, len: 38, w: 5.4, tones: [0, 1], seed: 't2' }),
    crispy([[78, 92], [99, 91], [91, 121], [112, 119], [125, 127], [141, 118], [150, 104], [70, 116], [104, 142], [86, 133], [139, 138], [131, 103], [117, 105], [157, 120]], 2),
    laksa(117, 90, { rot: -68, len: 42, w: 12.5, bend: 3 }), laksa(117, 91, { rot: 6, len: 40, w: 12, bend: 3 }), laksa(116, 91, { rot: -28, len: 46, w: 13, bend: -3 }),
    sauceBowl(181, 176, 29, { kind: 'nuocmam', seed: 3 }), ginger(181, 177, 16),
  ]), { shadow: { cx: 120, cy: 118, r: 104 } });
};
