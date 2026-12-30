// Thịt, chả, trứng, hải sản. Chữ ký chung: (x, y, { rot, s, seed, ... }) -> chuỗi svg.
import { rng, at, blobPts, closed, open, lin, linU, rad, clip, el, line, circ, elli, dabs, crescent, inset, tube, arcPts, body, lerp, num, LIGHT, along, resample, scatter, inPoly, TAU } from './core.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

/** Sườn cốt lết nướng than có xương, vân vỉ nướng, mật ong bóng. Khoảng 108 x 82 ở s=1. */
export function porkChop(x, y, { rot = 0, s = 1, seed = 1, bone = true } = {}) {
  const R = rng('chop' + seed), t = at(x, y, rot, s);
  const O = t.all([[-31, -27], [-14, -34], [6, -36], [27, -33], [44, -23], [53, -6], [51, 11], [40, 24], [24, 30], [9, 27], [-2, 30], [-14, 37], [-29, 38], [-39, 30], [-42, 14], [-38, -2], [-37, -16]].map(([a, b]) => [a + R.pm(1.2), b + R.pm(1.2)]));
  const d = closed(O);
  let o = '';
  if (bone) {
    const B = t.all([[-27, -36], [-38, -45], [-49, -47], [-56, -41], [-55, -33], [-48, -27], [-46, -12], [-50, 6], [-54, 22], [-50, 36], [-41, 43], [-33, 37], [-34, 22], [-31, 4], [-29, -14]]);
    o += body(B, { fill: lin(['#FFF0CC', '#EBC78C', '#B47A3C']), lo: '#6E3C14', loW: 5 * s, hi: '#FFFBEA', hiW: 3 * s, sh: 0.34 });
    o += clip(closed(B), elli(...t(-52, -42), 6.5 * s, 4.2 * s, '#8A4B1C', rot, { opacity: 0.7 }) + elli(...t(-44, 38), 8 * s, 5 * s, '#7A3E15', rot, { opacity: 0.6 }) + dabs(scatter(B, 16, R, 3), '#8A4B1C', 1.4 * s, { opacity: 0.4 }));
  }
  o += body(O, { fill: linU([[0, '#E79A45'], [0.4, '#C56A25'], [0.75, '#94430F'], [1, '#6B2B08']], ...t(-20, -44), ...t(20, 44)), sh: 0.4, shD: [2, 3.4] });
  let tex = '';
  tex += line(open(t.all([[-12, -33], [8, -34.5], [27, -31], [42, -21.5], [50.5, -5], [48.5, 10], [38, 22.5]])), '#F4B558', 5.4 * s, { opacity: 0.85 });
  tex += line(open(t.all([[-12, -31], [8, -32], [26, -28.5], [40, -19.5], [47.4, -5], [45.4, 9], [36, 20]])), '#8A3D0E', 1.3 * s, { opacity: 0.5 });
  const fib = [];
  for (let i = 0; i < 46; i++) { const p = [R.r(-36, 44), R.r(-26, 32)], a = -0.35 + p[0] * 0.012 + R.pm(0.25), L = R.r(4, 11), q = t(...p), w = t(p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L); fib.push([...q, w[0] - q[0], w[1] - q[1]]); }
  tex += dabs(fib.slice(0, 24), '#7A340C', 1.1 * s, { opacity: 0.42 }) + dabs(fib.slice(24), '#F5AE5C', 1 * s, { opacity: 0.55 });
  tex += line(open(t.all([[-37, -9], [-22, -3], [-8, 8], [0, 20], [2, 31]])), '#6B2B08', 2.8 * s, { opacity: 0.55 }) + line(open(t.all([[-36, -11.5], [-21, -5.5], [-6, 5.5], [2.4, 18], [4.6, 29]])), '#FFC57A', 1.5 * s, { opacity: 0.75 });
  let bars = '', glow = '';
  for (let i = 0; i < 6; i++) {
    const q = -46 + i * 17.5 + R.pm(1.4), mid = [q + 14, -2 + R.pm(2)];
    const b = tube(along([[q - 4, 36], [mid[0] - 4, mid[1] + 8], [q + 25, -40]], 7), (u) => (2.5 + R.pm(0.7)) * (0.7 + 0.5 * Math.sin(Math.PI * u)), { cap: false });
    bars += closed(t.all(b)); glow += closed(t.all(b.map(([a, c]) => [a - 1.7, c - 0.6])));
  }
  tex += el(glow, '#F0A24A', { opacity: 0.55 }) + el(bars, '#3D1504', { opacity: 0.78 });
  tex += dabs(scatter(O, 22, R, 4), '#3D1504', 1.9 * s, { opacity: 0.55 });
  tex += dabs(scatter(inset(O, 5 * s), 26, R, 4.5).map(([a, b]) => [a, b, R.pm(1.6), R.pm(1.2)]), '#FFD27A', 1.35 * s, { opacity: 0.9 });
  o += clip(d, tex) + el(crescent(O, { dir: LO, w: 6 * s }), '#3D1504', { opacity: 0.45 }) + el(crescent(O, { w: 3.2 * s, e: 2.6 * s, cut: 0.35 }), '#FFE9B8', { opacity: 0.75 });
  const G = [[[-24, -22], [-12, -27], [2, -28]], [[14, -25], [24, -22]], [[-30, 4], [-25, 10], [-20, 13]], [[14, -8], [24, -7], [32, -1]], [[-26, 26], [-18, 28]]];
  return o + el(G.map((L) => closed(t.all(tube(along(L, 5), (u) => 1.7 * Math.sin(Math.PI * (0.12 + 0.76 * u)))))).join(''), '#FFF6DF', { opacity: 0.82 });
}
/** Miếng thịt nướng nhỏ xém cạnh. */
export function grilledSlice(x, y, { rot = 0, s = 1, seed = 1, w = 34, h = 19 } = {}) {
  const R = rng('gs' + seed), t = at(x, y, rot, s), P = t.all(blobPts(w / 2, h / 2, { seed: 'gs' + seed, n: 11, wob: 0.13, sq: 2.6 })), d = closed(P);
  const bars = [-0.32, 0.02, 0.34].map((k) => open(t.all([[w * k - 3, h * 0.55], [w * k, 0], [w * k + 4, -h * 0.55]]))).join('');
  return body(P, { fill: lin(['#EBA04C', '#BE6222', '#7A330C']), lo: '#3D1504', loW: 3.4 * s, sh: 0.36 }) +
    clip(d, line(bars, '#4A1B06', 2.6 * s, { opacity: 0.72 }) + line(open(t.all([[-w * 0.45, -h * 0.05], [-w * 0.1, h * 0.12], [w * 0.4, -h * 0.02]])), '#FFCB85', 1.7 * s, { opacity: 0.55 }) + dabs(scatter(P, 8, R, 3), '#FFDB8F', 1.2 * s, { opacity: 0.9 }) + dabs(scatter(P, 6, R, 3), '#2F0F02', 1.6 * s, { opacity: 0.5 })) +
    el(crescent(P, { w: 2 * s, e: 1.3 * s, cut: 0.3 }), '#FFEBC0', { opacity: 0.8 });
}
/** Lát bò. kind: 'rare' (tái hồng) | 'cooked' (nâu) | 'shank' (bắp bò có gân). */
export function beefSlice(x, y, { rot = 0, s = 1, seed = 1, w = 44, h = 27, kind = 'rare', sh = 0.32 } = {}) {
  const R = rng('beef' + seed), t = at(x, y, rot, s);
  const P = t.all(blobPts(w / 2, h / 2, { seed: 'be' + seed, n: 13, wob: 0.13, rough: 0.55, sq: 2.3 })), d = closed(P);
  const c = { rare: { f: ['#F79C90', '#E4605A', '#B93A3C'], rim: '#B98067', fat: '#FFE4DA', lo: '#8E2228', hi: '#FFD9D0' }, cooked: { f: ['#B9805C', '#8E573A', '#5F3420'], rim: '#6E4028', fat: '#D9AE8C', lo: '#3D1E10', hi: '#F2D2B4' }, shank: { f: ['#B57A5E', '#8E503B', '#643022'], rim: '#6E3A28', fat: '#F0CBA6', lo: '#3D1A10', hi: '#F7DCC0' } }[kind];
  let tex = line(d, c.rim, 4.2 * s, { opacity: 0.7 });
  const veins = [];
  for (let i = 0; i < 5; i++) { const yy = lerp(-h * 0.36, h * 0.36, (i + 0.5) / 5) + R.pm(1.4), a = -w * R.r(0.2, 0.46), b = w * R.r(0.15, 0.44); veins.push(open(t.all([[a, yy + R.pm(2)], [lerp(a, b, 0.35), yy + R.pm(2.4)], [lerp(a, b, 0.7), yy + R.pm(2.4)], [b, yy + R.pm(2)]]))); }
  tex += line(veins.join(''), c.fat, 1.25 * s, { opacity: 0.85 }) + line(veins.slice(1, 4).join(''), c.lo, 1 * s, { opacity: 0.22, transform: 'translate(.8 1.7)' });
  if (kind === 'shank') tex += line(closed(t.all(blobPts(w * 0.27, h * 0.24, { seed: 'sk' + seed, n: 8, wob: 0.2 }))), '#F6D9A8', 2.2 * s, { opacity: 0.9 }) + line(open(t.all([[-w * 0.4, h * 0.1], [-w * 0.2, h * 0.02], [-w * 0.05, h * 0.3]])), '#F6D9A8', 1.8 * s, { opacity: 0.8 });
  const fold = closed(t.all([[-w * 0.05, -h * 0.5], [w * 0.1, -h * 0.2], [w * 0.05, h * 0.15], [w * 0.16, h * 0.52], [w * 0.28, h * 0.5], [w * 0.17, h * 0.1], [w * 0.22, -h * 0.22], [w * 0.1, -h * 0.55]]));
  tex += el(fold, c.lo, { opacity: 0.2 });
  return body(P, { fill: lin(c.f), sh, shC: '#4A1A08', shD: [1.2, 2] }) + clip(d, tex) + el(crescent(P, { dir: LO, w: 3 * s }), c.lo, { opacity: 0.35 }) + el(crescent(P, { w: 2.1 * s, e: 0.7 * s, cut: 0.25 }), c.hi, { opacity: 0.85 });
}
/** Lát ba chỉ. kind: 'boiled' (luộc) | 'braised' (kho nâu bóng) | 'char' (thịt nguội/xá xíu hồng viền đỏ). */
export function porkBelly(x, y, { rot = 0, s = 1, seed = 1, w = 46, h = 20, kind = 'boiled' } = {}) {
  const t = at(x, y, rot, s), R = rng('pb' + seed);
  const P = t.all(resample(blobPts(w / 2, h / 2, { seed: 'pb' + seed, n: 12, wob: 0.05, sq: 3.6, rough: 0.4 }), 16)), d = closed(P);
  const c = { boiled: { f: ['#FBE3D2', '#F0C3AC', '#D69B82'], fat: '#FFF6E8', skin: '#E9B78B', lo: '#A8644B', meat: '#D98C76' }, braised: { f: ['#C97B35', '#94480F', '#5E2706'], fat: '#F1B65E', skin: '#7A3208', lo: '#2F1002', meat: '#6E2C08' }, char: { f: ['#FFC2AE', '#F29483', '#D46A5C'], fat: '#FFEDE0', skin: '#C5321F', lo: '#97311F', meat: '#E0705F' } }[kind];
  const band = (y0, wd, col, o = 0.9) => line(open(t.all([[-w * 0.6, y0 + R.pm(0.8)], [-w * 0.25, y0 + R.pm(1.4)], [w * 0.08, y0 + R.pm(1.4)], [w * 0.32, y0 + R.pm(1.4)], [w * 0.6, y0 + R.pm(0.8)]])), col, wd * s, { opacity: o });
  return body(P, { fill: lin(c.f), sh: 0.34 }) +
    clip(d, band(-h * 0.22, h * 0.2, c.fat) + band(h * 0.17, h * 0.17, c.fat) + band(-h * 0.02, h * 0.07, c.meat, 0.55) + band(h * 0.36, h * 0.06, c.meat, 0.5) + band(-h * 0.5, h * 0.2, c.skin)) +
    el(crescent(P, { dir: LO, w: 3 * s }), c.lo, { opacity: 0.4 }) + el(crescent(P, { w: 1.9 * s, e: 0.9 * s, cut: 0.3 }), '#FFFFFF', { opacity: 0.7 });
}
/** Viên. kind: 'grilled' (chả viên nướng) | 'beef' (bò viên) | 'fish' (cá viên chiên) | 'sauce' (xíu mại sốt cà) | 'crab' (chả cua). r = bán kính. */
export function meatball(x, y, { r = 12, seed = 1, kind = 'grilled', sh = 0.36 } = {}) {
  const R = rng('mb' + seed), P = at(x, y).all(blobPts(r, r * 0.95, { seed: 'mb' + seed, n: 12, wob: kind === 'fish' || kind === 'beef' ? 0.025 : 0.06 })), d = closed(P);
  const c = { grilled: ['#D98B45', '#A2521B', '#5F2607'], beef: ['#C59A7C', '#98694B', '#62402A'], fish: ['#FFD98A', '#EBA63C', '#B4681A'], sauce: ['#E98B52', '#BE4F22', '#7E260C'], crab: ['#FFB067', '#EC7A34', '#B5441A'] }[kind];
  let tex = '';
  if (kind === 'grilled' || kind === 'sauce') tex += dabs(scatter(P, 12, R, r * 0.3).map(([a, b]) => [a, b, R.pm(2), R.pm(2)]), '#4A1B06', r * 0.15, { opacity: 0.45 }) + dabs(scatter(P, 10, R, r * 0.3), '#F7BE74', r * 0.12, { opacity: 0.75 });
  if (kind === 'fish') tex += dabs(scatter(P, 9, R, r * 0.35).map(([a, b]) => [a, b, R.pm(2.4), R.pm(1.6)]), '#B25F14', r * 0.14, { opacity: 0.5 });
  if (kind === 'beef') tex += dabs(scatter(P, 12, R, r * 0.3), '#4E2D1A', r * 0.09, { opacity: 0.5 });
  if (kind === 'crab') tex += dabs(scatter(P, 10, R, r * 0.3), '#FFE0A8', r * 0.13, { opacity: 0.8 }) + dabs(scatter(P, 5, R, r * 0.4), '#C9300F', r * 0.12, { opacity: 0.7 });
  return body(P, { fill: rad([[0, c[0]], [0.55, c[1]], [1, c[2]]], [0.35, 0.3, 0.72]), sh, shD: [r * 0.12, r * 0.2] }) + clip(d, tex) +
    elli(x - r * 0.36, y - r * 0.44, r * 0.3, r * 0.15, '#FFF6E2', -38, { opacity: 0.85 }) + circ(x - r * 0.03, y - r * 0.64, r * 0.07, '#FFF6E2', { opacity: 0.8 });
}
/** Lát xúc xích xéo. kind: 'xucxich' | 'lapxuong'. r = bán kính dài, k = độ dẹt. */
export function sausageSlice(x, y, { r = 10, rot = 0, seed = 1, kind = 'xucxich', k = 0.82 } = {}) {
  const R = rng('ss' + seed), P = at(x, y, rot).all(blobPts(r, r * k, { seed: 'ss' + seed, n: 11, wob: 0.025 })), I = inset(P, r * 0.14);
  const c = kind === 'lapxuong' ? { skin: ['#C2402A', '#7E1A10'], f: ['#F0654A', '#C8321F', '#8E1B12'], fl: '#FFD9C6' } : { skin: ['#E0703F', '#9C3517'], f: ['#FFA98A', '#F27B5C', '#CF5038'], fl: '#FFD3BF' };
  let s = body(P, { fill: lin(c.skin), sh: 0.34, shD: [1.1, 1.8] }) + el(closed(I), lin(c.f));
  s += dabs(scatter(inset(P, r * 0.28), kind === 'lapxuong' ? 9 : 6, R, r * 0.28), c.fl, r * (kind === 'lapxuong' ? 0.2 : 0.11), { opacity: 0.85 });
  if (kind === 'xucxich') s += dabs(scatter(I, 5, R, r * 0.4).map(([a, b]) => [a, b, R.pm(r * 0.3), R.pm(r * 0.2)]), '#A83A1C', r * 0.13, { opacity: 0.45 });
  return s + el(crescent(I, { w: r * 0.16, e: r * 0.1, cut: 0.35 }), '#FFF0E4', { opacity: 0.85 });
}
/** Cây xúc xích khứa chéo áp chảo, dài len. */
export function sausageLink(x, y, { rot = 0, s = 1, len = 70, w = 17, seed = 1 } = {}) {
  const t = at(x, y, rot, s), h = len / 2 - w / 2, R = rng('sl' + seed);
  const P = t.all(resample(tube([[-h, 1.5], [-h / 2, -1], [0, -2], [h / 2, -1], [h, 1.5]], w / 2), 18)), d = closed(P);
  const cuts = Array.from({ length: 5 }, (_, i) => { const q = lerp(-h * 0.85, h * 0.85, i / 4); return closed(t.all(tube(along([[q - 4, w * 0.34], [q, -1], [q + 4, -w * 0.4]], 5), (u) => 1.9 * Math.sin(Math.PI * (0.1 + 0.8 * u)), { cap: false }))); }).join('');
  return body(P, { fill: linU([[0, '#F58A5C'], [0.45, '#D8502C'], [1, '#8E2410']], x + LIGHT[0] * w * 0.5 * s, y + LIGHT[1] * w * 0.5 * s, x - LIGHT[0] * w * 0.5 * s, y - LIGHT[1] * w * 0.5 * s), lo: '#6B1507', loW: 4.4 * s, sh: 0.38 }) +
    clip(d, el(cuts, '#FFB692') + line(cuts, '#7A1F0B', 0.9 * s, { opacity: 0.7 }) + dabs(scatter(P, 12, R, 4), '#6B1507', 1.5 * s, { opacity: 0.4 })) +
    el(crescent(P, { w: 2.2 * s, e: 2 * s, cut: 0.4 }), '#FFE9DB', { opacity: 0.85 });
}
/** Khoanh chả lụa tròn, hoặc half: nửa khoanh. */
export function chaLua(x, y, { r = 17, rot = 0, seed = 1, half = false, sh = 0.32 } = {}) {
  const R = rng('cl' + seed), k = half ? 0.13 : undefined;
  const L = half ? [...arcPts(0, 0, r, 180, 360, 9, r * 0.98), [r * 0.72, r * 0.05], [r * 0.2, r * 0.07], [-r * 0.3, r * 0.06], [-r * 0.75, r * 0.05]] : blobPts(r, r * 0.97, { seed: 'cl' + seed, n: 13, wob: 0.02 });
  const P = at(x, y, rot).all(L), d = closed(P, k);
  return body(P, { k, fill: '#D9B489', sh, shD: [1.2, 2] }) + el(closed(inset(P, r * 0.055), k), lin(['#FFF3E4', '#FBE0CA', '#EDC3A6'])) +
    clip(d, dabs(scatter(inset(P, r * 0.16), 15, R, r * 0.22), '#C99474', r * 0.075, { opacity: 0.6 }) + dabs(scatter(inset(P, r * 0.16), 9, R, r * 0.25), '#FFFFFF', r * 0.085, { opacity: 0.9 })) +
    el(crescent(P, { w: r * 0.13, e: r * 0.1, cut: 0.3 }), '#FFFFFF', { opacity: 0.85 });
}
/** Miếng chả trứng hấp: mặt trứng vàng cam, thân lốm đốm miến và nấm mèo. */
export function chaTrung(x, y, { rot = 0, s = 1, seed = 1, w = 48, h = 25 } = {}) {
  const R = rng('ct' + seed), t = at(x, y, rot, s), a = w / 2, b = h / 2;
  const P = t.all([[-a, -b + 1], [-a * 0.4, -b - 1], [a * 0.3, -b - 0.6], [a, -b + 1.4], [a + 1, 0], [a - 1, b - 1], [a * 0.3, b + 0.8], [-a * 0.4, b], [-a + 1, b - 1.4], [-a - 1, 0]]), d = closed(P, 0.12);
  const yolk = closed(t.all([[-a - 3, -b - 4], [a + 3, -b - 4], [a + 3, -b + h * 0.34], [a * 0.5, -b + h * 0.3], [0, -b + h * 0.37], [-a * 0.5, -b + h * 0.31], [-a - 3, -b + h * 0.36]]), 0.12);
  const spots = scatter(t.all([[-a, -b + h * 0.42], [a, -b + h * 0.42], [a, b], [-a, b]]), 34, R, 2.6 * s);
  return body(P, { k: 0.12, fill: lin(['#E9B988', '#C98C5A', '#95572C']), sh: 0.38, shD: [1.6, 2.6] }) +
    clip(d, dabs(spots.slice(0, 13).map(([p, q]) => [p, q, R.pm(3 * s), R.pm(1.6 * s)]), '#4B2A17', 1.6 * s, { opacity: 0.8 }) + dabs(spots.slice(13, 26).map(([p, q]) => [p, q, R.pm(3.4 * s), R.pm(2.4 * s)]), '#FBE7C8', 1.2 * s, { opacity: 0.9 }) + dabs(spots.slice(26), '#E8703A', 1.7 * s, { opacity: 0.8 }) +
      el(yolk, linU([[0, '#FFD23A'], [0.5, '#FFB01C'], [1, '#EE7F12']], ...t(-a, -b), ...t(a, 0))) + dabs(scatter(t.all([[-a, -b], [a, -b], [a, -b + h * 0.26], [-a, -b + h * 0.26]]), 8, R, 4), '#FFE88A', 1.5 * s, { opacity: 0.8 })) +
    el(crescent(P, { dir: LO, w: 2.6 * s }), '#5A2E12', { opacity: 0.35 }) + line(open(t.all([[-a + 4, -b + 2.6], [-a * 0.2, -b + 1.6], [a * 0.35, -b + 2]])), '#FFF9D8', 1.7 * s, { opacity: 0.9 });
}
/** Bì heo trộn thính: búi sợi mảnh trắng ngà. */
export function shreddedSkin(x, y, { rx = 26, ry = 18, rot = 0, seed = 1, n = 42 } = {}) {
  return shredPile(x, y, { rx, ry, rot, seed, n, w: 2, colors: ['#FFF6E2', '#F6E2BC', '#E9CB9A', '#FFFBF0'], dark: '#A87A41', len: 20, dust: '#C98E45' });
}
/** Búi sợi bào chung (đồ chua, khô bò, xoài bào, gà xé...). colors chia đều theo sợi; dust = màu bột rắc. */
export function shredPile(x, y, { rx = 26, ry = 18, rot = 0, seed = 1, n = 36, w = 2.4, len = 20, colors = ['#FF9A2E'], dark = '#8A4A10', dust, base } = {}) {
  const R = rng('sp' + seed), t = at(x, y, rot);
  const P = t.all(blobPts(rx * 0.82, ry * 0.82, { seed: 'sp' + seed, n: 12, wob: 0.1 }));
  let s = body(P, { fill: base ?? colors[Math.min(1, colors.length - 1)], lo: dark, loW: 6, loO: 0.4, sh: 0.3 });
  const rows = Array.from({ length: Math.ceil(n / 6) }, () => colors.map(() => ''));
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, q = Math.sqrt(R()) * 0.72, cx = Math.cos(a) * rx * q, cy = Math.sin(a) * ry * q, b = R() * Math.PI, L = (len / 2) * R.r(0.7, 1.15), bend = R.pm(len * 0.24);
    const c = Math.cos(b), z = Math.sin(b);
    rows[Math.floor(i / 6)][i % colors.length] += open(t.all([[cx - c * L, cy - z * L], [cx - z * bend, cy + c * bend], [cx + c * L, cy + z * L]]));
  }
  for (const row of rows) {
    const all = row.join('');
    s += line(all, dark, w + 0.5, { opacity: 0.5, transform: 'translate(.7 1.1)' });
    row.forEach((d, i) => { if (d) s += line(d, colors[i], w); });
    s += line(all, '#FFFFFF', w * 0.26, { opacity: 0.55, transform: `translate(${num(-w * 0.18)} ${num(-w * 0.2)})` });
  }
  return dust ? s + dabs(scatter(P, 20, R, 2.6), dust, 1, { opacity: 0.75 }) : s;
}

/** Trứng ốp la viền giòn. r = bán kính lòng trắng, yolk = tỉ lệ lòng đỏ, dx/dy lệch lòng đỏ theo r. */
export function friedEgg(x, y, { r = 32, rot = 0, seed = 1, yolk = 0.4, dx = -0.04, dy = -0.05 } = {}) {
  const R = rng('fe' + seed), u = r / 32, P = at(x, y, rot, u).all(blobPts(32, 29, { seed: 'fe' + seed, n: 16, wob: 0.13, rough: 0.7 })), d = closed(P);
  let s = body(P, { fill: lin(['#E9B45A', '#C67A24', '#8F4A10']), sh: 0.36, shD: [1.6 * u, 2.6 * u] });
  const I = inset(P, 1.5 * u), in1 = inset(P, 5 * u), in2 = inset(P, 7 * u);
  s += el(closed(I), rad([[0, '#FFFFFF'], [0.72, '#FFFEF7'], [1, '#F4E8CC']], [0.45, 0.42, 0.6]));
  s += clip(d, dabs(scatter(P, 60, R, 2.2 * u).filter(([a, b]) => !inPoly(in1, a, b)), '#B96A1B', 1.7 * u, { opacity: 0.6 }) + dabs(scatter(P, 26, R, 4 * u).filter(([a, b]) => !inPoly(in2, a, b)), '#FFF3D2', 2.1 * u, { opacity: 0.9 }));
  s += el(crescent(I, { dir: LO, w: 4 * u, e: 2.4 * u }), '#E2CFA2', { opacity: 0.55 });
  s += dabs(scatter(in2, 6, R, 9 * u), '#EADFC4', 2.4 * u, { opacity: 0.7 });
  const yx = x + r * dx, yy = y + r * dy, yr = r * yolk, Y = at(yx, yy).all(blobPts(yr, yr * 0.97, { seed: 'y' + seed, n: 12, wob: 0.025 }));
  s += el(closed(Y), '#C98A1A', { opacity: 0.32, transform: `translate(${num(1.3 * u)} ${num(2.1 * u)})` });
  s += el(closed(Y), rad([[0, '#FFE04E'], [0.45, '#FFB81C'], [1, '#EE7E0A']], [0.36, 0.32, 0.74]));
  s += el(crescent(Y, { dir: LO, w: yr * 0.2, e: yr * 0.06 }), '#FFD05A', { opacity: 0.55 });
  return s + elli(yx - yr * 0.36, yy - yr * 0.42, yr * 0.27, yr * 0.15, '#FFFFFF', -38, { opacity: 0.95 }) + circ(yx - yr * 0.02, yy - yr * 0.62, yr * 0.065, '#FFFFFF', { opacity: 0.9 });
}
/** Nửa quả trứng luộc cắt dọc. tone: 'boiled' | 'jammy' (lòng đào) | 'braised' (trứng kho). r = nửa chiều dài. */
export function eggHalf(x, y, { r = 17, rot = 0, seed = 1, tone = 'boiled' } = {}) {
  const t = at(x, y, rot, r / 17), u = r / 17;
  const P = t.all([[-17, 0], [-14.5, -8.4], [-7, -12.6], [2, -12.8], [10.5, -10], [16, -4.6], [17.2, 0.6], [15.6, 5.8], [10, 10.6], [2, 13], [-7, 12.6], [-14.5, 8.2]]);
  const w = tone === 'braised' ? { rim: '#A2602A', f: ['#FFF6E6', '#F6E2C2', '#DDB98A'] } : { rim: '#E6DECB', f: ['#FFFFFF', '#FDFAF0', '#E9E0CA'] };
  let s = body(P, { fill: w.rim, sh: 0.34, shD: [1.4 * u, 2.3 * u] }) + el(closed(inset(P, (tone === 'braised' ? 1.6 : 0.8) * u)), lin(w.f));
  const Y = t.all(blobPts(8.2, 8, { seed: 'eh' + seed, n: 11, wob: 0.03 }).map(([a, b]) => [a - 1.6, b]));
  s += el(closed(inset(Y, -0.8 * u)), '#D9B25E', { opacity: 0.5 });
  s += tone === 'jammy' ? el(closed(Y), rad([[0, '#FF9A12'], [0.6, '#FFA91E'], [1, '#FFC94A']], [0.5, 0.52, 0.55])) : el(closed(Y), rad([[0, '#FFE07A'], [0.7, '#FFC93A'], [1, '#F0A51E']], [0.4, 0.36, 0.7]));
  if (tone !== 'jammy') s += dabs(scatter(inset(Y, 2 * u), 7, rng('eh' + seed), 2.4 * u), '#E89A1C', 1.1 * u, { opacity: 0.55 });
  const [hx, hy] = t(-1.6, 0);
  return s + elli(hx - 2.6 * u, hy - 3.2 * u, 2.5 * u, 1.3 * u, '#FFFFFF', -38, { opacity: tone === 'jammy' ? 0.95 : 0.7 }) + el(crescent(P, { w: 1.6 * u, e: 1.5 * u, cut: 0.4 }), '#FFFFFF', { opacity: 0.95 });
}
/** Trứng nguyên quả bóc vỏ. tone: 'white' | 'braised'. */
export function eggWhole(x, y, { r = 17, rot = 0, tone = 'white' } = {}) {
  const P = at(x, y, rot, r / 17).all([[-17, 0], [-14.2, -8.6], [-6.5, -12.8], [2.4, -13], [11, -10], [16.4, -4], [17, 1.4], [14.6, 7], [8.6, 11.6], [0, 13.2], [-8.4, 12], [-14.8, 7.6]]), u = r / 17;
  const c = tone === 'braised' ? [['#E9A862', '#B9692A', '#75370F'], '#4A1E06'] : [['#FFFFFF', '#FBF6E8', '#DCD0B2'], '#B09C6C'];
  return body(P, { fill: rad([[0, c[0][0]], [0.55, c[0][1]], [1, c[0][2]]], [0.36, 0.3, 0.76]), lo: c[1], loW: 4 * u, loO: 0.3, sh: 0.36, shD: [1.6 * u, 2.6 * u] }) + elli(x - 5.5 * u, y - 6 * u, 4.4 * u, 2 * u, '#FFFFFF', -34, { opacity: tone === 'braised' ? 0.8 : 1 }) + circ(x + 0.6 * u, y - 8.6 * u, 0.9 * u, '#FFFFFF', { opacity: 0.9 });
}
/** Trứng cút: half=true cắt đôi thấy lòng đỏ. */
export const quailEgg = (x, y, { r = 8.5, rot = 0, half = false, seed = 1 } = {}) => (half ? eggHalf(x, y, { r, rot, seed }) : eggWhole(x, y, { r, rot }));

/** Tôm bóc vỏ còn đuôi, cong chữ C. tone: 'boiled' | 'braised'. Dài ~44 ở s=1. flip lật gương. */
export function shrimp(x, y, { rot = 0, s = 1, seed = 1, flip = false, tone = 'boiled', sh = 0.34, tail = true } = {}) {
  void seed;
  const t0 = at(x, y, rot, s), t = (a, b) => t0(flip ? -a : a, b), all = (P) => P.map((p) => t(...p));
  const c = tone === 'braised' ? { f: ['#F98B45', '#D9501C', '#962A08'], band: '#8E2406', belly: '#FFC58A', hi: '#FFEBCB', tail: ['#C8391A', '#7E1A06'] } : { f: ['#FFB08A', '#FA7F4E', '#DD4F27'], band: '#E8451C', belly: '#FFE3D0', hi: '#FFFFFF', tail: ['#F2542A', '#B02A0E'] };
  const mid = along([[-14, 12], [-17.5, 2], [-13, -9], [-2, -14.5], [9, -11.5], [15, -3], [14.5, 6]], 13);
  const wid = (u) => lerp(8.4, 3.4, u ** 1.15) * (u < 0.08 ? 0.86 : 1);
  const P = all(tube(mid, wid)), d = closed(P);
  let o = '';
  if (tail) for (const f of [[[14.6, 7], [10, 11], [6.6, 16.5], [8.4, 19.4], [13, 17], [16, 11]], [[15.4, 7], [17.4, 11], [17.6, 17], [20.4, 19.6], [22.8, 15.6], [20.6, 9.6], [17, 6]]]) o += body(all(f), { fill: lin(c.tail), hi: '#FFB48E', hiW: 1.4 * s, hiE: 0.6 * s, hiO: 0.7, sh: sh * 0.8, shD: [1, 1.7], soft: false });
  o += body(P, { fill: lin(c.f), sh, shD: [1.3, 2.2] });
  const nrm = (i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(12, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l, dx / l, dy / l]; };
  const belly = all(tube(mid.map((p, i) => { const [nx, ny] = nrm(i), w = wid(i / 12) * 0.62; return [p[0] + nx * w, p[1] + ny * w]; }), (u) => lerp(3, 1, u), { cap: false }));
  let seg = '';
  for (const i of [2, 4, 6, 8, 10]) { const p = mid[i], [nx, ny, fx, fy] = nrm(i), w = wid(i / 12); seg += open(all([[p[0] + nx * w, p[1] + ny * w], [p[0] + fx * 1.9, p[1] + fy * 1.9], [p[0] - nx * w, p[1] - ny * w]])); }
  o += clip(d, el(closed(belly), c.belly, { opacity: 0.85 }) + line(seg, c.band, 2.3 * s, { opacity: 0.62 }) + line(seg, c.hi, 1 * s, { opacity: 0.75, transform: `translate(${num(-1.3 * s)} ${num(-0.7 * s)})` }));
  return o + el(crescent(P, { dir: LO, w: 2.4 * s }), '#8E2406', { opacity: 0.3 }) + el(crescent(P, { w: 2 * s, e: 1.2 * s, cut: 0.35 }), '#FFFFFF', { opacity: 0.75 });
}
/** Khoanh mực. */
export function squidRing(x, y, { r = 10, rot = 0, seed = 1 } = {}) {
  const a = at(x, y, rot).all(blobPts(r, r * 0.82, { seed: 'sq' + seed, n: 11, wob: 0.06 })), b = inset(a, r * 0.36), d = closed(a) + closed(b);
  return el(d, '#5A1A08', { opacity: 0.32, 'fill-rule': 'evenodd', transform: 'translate(1.1 1.8)' }) + el(d, lin(['#FFFFFF', '#FBEFE6', '#E3C6B4']), { 'fill-rule': 'evenodd' }) + el(crescent(a, { w: r * 0.13, e: r * 0.06 }), '#FFFFFF', { opacity: 0.95 }) + line(closed(inset(a, r * 0.33)), '#C79A84', 0.8, { opacity: 0.6 });
}
