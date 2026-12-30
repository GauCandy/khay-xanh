// Sữa chua nếp cẩm: chén thuỷ tinh, sữa chua trắng cuộn vào nếp cẩm tím bóng, đá xay, lá bạc hà.
import {
  svg, rng, at, along, resample, tube, closed, open, inset, inPoly, crescent, arcPts, scatter, poly, lerp, clamp, TAU, LIGHT, num,
  lin, linU, radU, clip, el, line, circ, elli, dabs, body, leaf, roundShadow,
} from '../kit.mjs';

const CX = 120, CY = 117, RI = 88;
const ring = (r, n = 18) => arcPts(CX, CY, r, 0, 360 - 360 / n, n);
const disc = (r) => `M${num(CX - r)} ${CY}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
const ringLine = (r, stroke, w, o = 1) => `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}" opacity="${o}"/>`;
const arcL = (r, a, b) => open(arcPts(CX, CY, r, a, b, 5));

// Mép sữa chua: từ vành trên-phải, một dải kem lượn dài thuôn nhọn trên mặt nếp, rồi về vành trái.
const YOGURT = resample([
  [200, 34], [182, 50], [169, 66], [168, 82], [177, 97], [184, 114], [184, 134], [175, 153], [160, 167], [141, 174],
  [157, 162], [167, 147], [169, 131], [164, 117], [153, 109], [142, 113], [134, 125], [122, 136], [104, 140], [84, 138], [64, 138], [46, 146], [24, 164],
  [6, 140], [8, 62], [58, 6], [150, 2],
], 52);

// ---------------------------------------------------------------- chén thuỷ tinh
function glass() {
  const N = 36;
  let s = circ(CX, CY, 104.5, lin(['#FBFFFD', '#D5F0E7', '#8FCBB8']), { opacity: 0.94 });
  // màu món ăn khúc xạ qua thành thuỷ tinh
  const side = [[212, 26], [176, 60], [150, 92], [150, 120], [120, 140], [72, 140], [48, 128], [36, 98], [20, 92], [6, 130], [10, 180], [60, 250], [250, 250], [250, 60]];
  s += circ(CX, CY, 97, '#FFFDF6', { opacity: 0.85 });
  s += clip(disc(97), el(closed(side, 0.12), linU([[0, '#9A5BAE'], [1, '#451557']], 150, 60, 170, 215), { opacity: 0.8 }));
  const dash = (r, w, c, o, on, off) => `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-dasharray="${on} ${((TAU * r) / N - on).toFixed(2)}" stroke-dashoffset="${off}"/>`;
  s += dash(92.4, 7.4, '#FFFFFF', 0.16, 8, 0) + dash(92, 6.6, '#1F5B52', 0.2, 1, -11);
  // vành dày trong suốt
  s += ringLine(100.6, lin(['#FFFFFF', '#E3F7F0', '#A5D8C8']), 7, 0.9);
  s += ringLine(97.2, lin(['#5FA793', '#A5D3C5', '#FFFFFF']), 1, 0.8) + ringLine(104, lin(['#BFE6DA', '#6FB7A1', '#38846F']), 1.3);
  s += ringLine(101.2, lin(['#8CCAB8', '#FFFFFF', '#5FA793']), 0.8, 0.55);
  return s;
}
const glassShine = () =>
  ringLine(RI + 0.3, lin(['#74AE9F', '#DDF3EC', '#FFFFFF']), 1.7, 0.95) +
  line(arcL(100.8, 194, 244), '#FFFFFF', 4.4) + line(arcL(100.8, 250, 258), '#FFFFFF', 4) +
  line(arcL(92.6, 204, 236), '#FFFFFF', 2.6, { opacity: 0.85 }) +
  line(arcL(100.8, 22, 60), '#FFFFFF', 2.6, { opacity: 0.85 }) + line(arcL(93, 34, 52), '#FFFFFF', 2, { opacity: 0.5 });

// ---------------------------------------------------------------- nếp cẩm
const TONES = [
  ['#2E0C3A', '#74327F'], ['#40124D', '#944A9F'], ['#54185F', '#B469BC'], ['#69206F', '#CF8CD3'], ['#822D80', '#E6B0E4'], ['#9A3C8F', '#F7D3F3'],
];
/** Một lớp hạt cùng tông: bóng, thân, sống sáng, đốm bóng. */
function grainLayer(list, tone, w = 5.5) {
  const [c, h] = TONES[tone], D = (o) => dabs(list, ...o);
  const sp = list.filter((q) => q[4] > 0.5).map(([x, y, dx, dy]) => [x + dx * 0.3 - 1, y + dy * 0.3 - 1.2, dx * 0.16, dy * 0.16]);
  return D(['#14041B', w + 0.8, { opacity: 0.7, transform: 'translate(.8 1.3)' }]) + D([c, w]) + D([h, 1.4, { opacity: 0.6, transform: 'translate(-.8 -1)' }]) +
    (tone > 1 ? dabs(sp, '#FFF6FF', 1.4, { opacity: 0.95 }) : '');
}
const grainAt = (x, y, R, flow, spread = 1.15) => {
  const a = flow + R.pm(spread), l = R.r(3.8, 6), dx = Math.cos(a) * l, dy = Math.sin(a) * l;
  return [x - dx / 2, y - dy / 2, dx, dy, R()];
};
const HUMP = [[196, 84, 22], [152, 190, 26], [100, 176, 26], [62, 164, 20], [152, 140, 17], [196, 150, 16], [128, 156, 16]];
function rice() {
  const R = rng('nepcam9'), hidden = inset(YOGURT, 4);
  let s = circ(CX, CY, RI + 1, radU([[0, '#54195F'], [0.6, '#37103F'], [1, '#210729']], 150, 130, 80));
  const spots = scatter(ring(RI), 900, R, 4.85).filter(([x, y]) => !inPoly(hidden, x, y));
  const L = TONES.map(() => []);
  for (const [x, y] of spots) {
    let best = 0.26;
    for (const [hx, hy, hr] of HUMP) { const u = (x - hx) / hr, v = (y - hy) / hr, q = u * u + v * v; if (q < 1.8) best = Math.max(best, 0.68 + (u * LIGHT[0] + v * LIGHT[1]) * 0.42 - q * 0.1); }
    const t = clamp(best - clamp((Math.hypot(x - CX, y - CY) - 74) / 14) * 0.1 + R.pm(0.18));
    L[Math.min(5, Math.floor(t * 6))].push(grainAt(x, y, R, Math.atan2(y - 120, x - 128) + Math.PI / 2));
  }
  L.forEach((list, k) => { if (list.length) s += grainLayer(list, k); });
  return s;
}

// ---------------------------------------------------------------- sữa chua
const ribbon = (pts, w0, w1, n = 17) => closed(tube(along(pts, n), (t) => lerp(w0, w1, t ** 0.8) * (0.92 + 0.14 * Math.sin(t * 15))));
const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
const LILAC = '#D7C0DA', V1 = '#C08BD0';
function yogurt() {
  const d = closed(YOGURT);
  let s = body(YOGURT, { fill: radU([[0, '#FFFFFF'], [0.55, '#FFFCF4'], [1, '#F8EFE6']], 84, 70, 118), sh: 0.5, shC: '#1A0524', shD: [2, 3.2] });
  const lo = [-LIGHT[0], -LIGHT[1]];
  s += el(crescent(YOGURT, { dir: lo, w: 6.6 }), LILAC, { opacity: 0.55 }) + el(crescent(YOGURT, { dir: lo, w: 2.4 }), '#B690BE', { opacity: 0.55 });
  const swirl = [[62, 158], [47, 140], [42, 112], [52, 83], [74, 62], [101, 58], [121, 73], [123, 95], [108, 111], [88, 113]];
  const fold = [[56, 122], [55, 98], [66, 79], [86, 72], [103, 80], [105, 94], [92, 101], [82, 94]];
  const upper = [[190, 44], [160, 44], [132, 35], [104, 33], [80, 41]];
  const arm = [[150, 84], [163, 99], [173, 116], [174, 134], [167, 150], [154, 164]];
  let q = '';
  // gờ kem trong lòng xoáy: bóng tím nhạt, sống trắng
  q += el(ribbon(shift(swirl, 6, 5.5), 9, 2.4, 12), LILAC, { opacity: 0.5 }) + el(ribbon(shift(swirl.slice(1), 5, 4), 6, 1.6, 11), '#FFFFFF', { opacity: 0.9 });
  q += el(ribbon(shift(fold, 3, 3.4), 1, 3.4, 9), LILAC, { opacity: 0.55 }) + el(ribbon(fold, 1, 3, 9), '#FFFFFF');
  // tím loang rồi tím đậm, đậm dần về phía nếp
  q += el(ribbon(swirl, 12.5, 1, 12), V1, { opacity: 0.38 }) + el(ribbon(upper, 7.5, 0.8, 8), V1, { opacity: 0.36 });
  q += el(ribbon(shift(swirl, -1, -0.8), 10, 0.3, 13), linU([[0, '#431253'], [0.45, '#7D3391'], [1, '#B673C6']], 34, 160, 116, 78));
  q += el(ribbon(upper, 4.6, 0.3, 8), linU([[0, '#4D1660'], [1, '#B774C6']], 180, 46, 82, 40));
  q += line(open(shift(swirl.slice(1, 8), -4, -3)), '#E3B4EC', 1.1, { opacity: 0.6 }) + line(open(shift(swirl.slice(2, 9), 6.4, 5.6)), '#A35EB5', 0.9, { opacity: 0.5 });
  q += el(ribbon(shift(arm, -3, 1.6), 1.4, 0.4, 8), '#A35EB5', { opacity: 0.7 }) + el(ribbon([[131, 127], [140, 110], [139, 94]], 3, 0.3, 5), '#A35EB5', { opacity: 0.6 });
  // hạt nếp bị cuốn theo dải tím
  const R = rng('cuon'), K = along(swirl, 40);
  const G = [];
  for (let i = 0; i < 19; i++) for (const k of i < 13 ? [-1, 1] : [0]) {
    const [x, y] = K[i], [u, v] = K[i + 2], a = Math.atan2(v - y, u - x), o = k * (5 - i * 0.2) + R.pm(1.4), z = R.pm(1.6);
    if (R() < 0.9) G.push(grainAt(x - Math.sin(a) * o + Math.cos(a) * z - 1, y + Math.cos(a) * o + Math.sin(a) * z - 0.6, R, a, 0.7));
  }
  q += [1, 3, 4].map((tone, m) => grainLayer(G.filter((_, i) => i % 3 === m), tone, 5.2)).join('');
  s += clip(d, q);
  const seam = scatter([[36, 137], [50, 133], [60, 138], [66, 142], [60, 149], [44, 153], [34, 150]], 24, R, 4.6).map(([x, y]) => grainAt(x, y, R, -0.9, 1));
  s += grainLayer(seam.filter((_, i) => i % 2), 2) + grainLayer(seam.filter((_, i) => !(i % 2)), 3);
  // kem dày: vệt sáng dọc dải kem và mép dưới
  return s + line(open(shift(arm.slice(1), 3.6, -1.8)), '#FFFFFF', 3) + line(open([[70, 131], [86, 130], [103, 129.5], [116, 124.5]]), '#FFFFFF', 2.8);
}

// ---------------------------------------------------------------- đá xay: đụn vụn trong mờ
function iceLayer(list, R) {
  let all = '', lit = '', dim = '';
  for (const [x, y, r] of list) {
    const n = R.i(5, 6), t = at(x, y, R() * 360), c = [x - r * 0.12, y - r * 0.14];
    const P = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + R.pm(0.24); return t(Math.cos(a) * r * R.r(0.9, 1.12), Math.sin(a) * r * R.r(0.72, 0.95)); });
    all += poly(P);
    P.forEach((p, i) => {
      const b = P[(i + 1) % n], m = Math.atan2((p[1] + b[1]) / 2 - y, (p[0] + b[0]) / 2 - x), k = Math.cos(m) * LIGHT[0] + Math.sin(m) * LIGHT[1];
      if (k > 0.35) lit += poly([p, b, c]); else if (k < -0.45) dim += poly([p, b, c]);
    });
  }
  return el(all, '#2A1140', { opacity: 0.45, transform: 'translate(1.1 1.7)' }) + el(all, '#E2F2F9', { opacity: 0.9, stroke: '#F8FDFF', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }) + el(dim, '#A9CFE6', { opacity: 0.6 }) + el(lit, '#FFFFFF', { opacity: 0.8 });
}
function ice() {
  const R = rng('daxay5'), out = [], mid = [[66, 154], [84, 145], [106, 148], [120, 160], [110, 175], [88, 177], [70, 168]];
  for (const [x, y] of scatter(inset(mid, -6), 26, R, 7)) out.push([x, y, R.r(2.4, 4.6)]);
  const top = scatter(inset(mid, 5), 9, R, 9.5).sort((a, b) => a[1] - b[1]).map(([x, y]) => [x, y, R.r(5.4, 7.4)]);
  return iceLayer(out, R) + iceLayer(top, R);
}

// ---------------------------------------------------------------- hạt nếp vương trên kem, lá bạc hà
function strays() {
  const P = [[90, 121, 24], [109, 121, -34], [116, 117, 38], [118, 124, -8], [131, 52, 14], [139, 59, -40]];
  const f = lin(['#8E3A93', '#4C1559', '#2B0B36']);
  return P.map(([x, y, r]) => elli(x + 0.6, y + 0.8, 5.6, 4.2, '#B679C8', r, { opacity: 0.32 }) + elli(x, y, 4.4, 2.5, f, r) + elli(x - 0.7, y - 0.8, 1.9, 0.6, '#F3D3F6', r, { opacity: 0.9 })).join('');
}
const mint = () =>
  leaf(151, 88, { rot: 2, len: 36, w: 23, seed: 'm1', sh: 0.42 }) + leaf(149, 87, { rot: -132, len: 33, w: 21, seed: 'm2' }) +
  leaf(150, 88, { rot: -64, len: 41, w: 26, seed: 'm3' }) + leaf(149, 90, { rot: -98, len: 18, w: 12, seed: 'm4', sh: 0.3 });

export default () => svg([
  roundShadow(CX, CY, 102, { dx: 5, dy: 10, grow: 9, o: 0.32 }),
  glass(),
  clip(disc(RI + 0.5), rice() + yogurt() + ice() + el(crescent(ring(RI + 0.5), { w: 9, cut: -0.1 }), '#4B2A55', { opacity: 0.15 }) + el(crescent(ring(RI + 0.5), { w: 4, cut: 0 }), '#4B2A55', { opacity: 0.2 })),
  strays(),
  glassShine(),
  mint(),
]);
