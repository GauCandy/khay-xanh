// Cuốn, đậu, nấm, rau củ, topping.
import { rng, at, blobPts, closed, open, lin, linU, rad, clip, el, line, circ, elli, dabs, crescent, inset, tube, arcPts, body, lerp, num, LIGHT, along, resample, scatter, TAU, DEG } from './core.mjs';
import { shredPile } from './meat.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

/** Chả giò/nem rán vàng phồng rộp. */
export function springRoll(x, y, { rot = 0, s = 1, len = 56, w = 18, seed = 1 } = {}) {
  const R = rng('sr' + seed), t = at(x, y, rot, s), h = len / 2, b = w / 2;
  const L = [[-h, -b * 0.62], [-h * 0.86, -b * 0.98], [-h * 0.4, -b * 1.03], [0, -b], [h * 0.45, -b * 1.04], [h * 0.86, -b * 0.96], [h, -b * 0.6], [h + 1.6, 0], [h, b * 0.62], [h * 0.86, b * 0.98], [h * 0.4, b * 1.02], [0, b * 0.98], [-h * 0.45, b * 1.03], [-h * 0.86, b * 0.96], [-h, b * 0.62], [-h - 1.6, 0]].map(([p, q]) => [p + R.pm(0.5), q + R.pm(0.6)]);
  const P = t.all(L), d = closed(P);
  const wrap = (o) => [-0.6, 0.02, 0.5].map((k, i) => open(t.all([[h * k - 13 - o, b * 1.1], [h * k - 2 - o + i, b * 0.1], [h * k + 7 - o, -b * 1.1]]))).join('');
  const bl = scatter(inset(P, 1.6 * s), 26, R, 3.2 * s);
  const tex = line(wrap(0), '#8A4A0C', 1.1 * s, { opacity: 0.34 }) + line(wrap(1.4), '#FFE59A', 1 * s, { opacity: 0.4 }) +
    dabs(bl.slice(0, 14), '#A85A10', 2.6 * s, { opacity: 0.45 }) + dabs(bl.slice(0, 14).map(([p, q]) => [p - 0.6 * s, q - 0.7 * s]), '#FFE49A', 1.6 * s, { opacity: 0.9 }) + dabs(bl.slice(14), '#8E430A', 1.4 * s, { opacity: 0.5 });
  return body(P, { fill: acrossGrad(x, y, rot, b * s, [[0, '#FFD873'], [0.35, '#F0A535'], [0.75, '#C96F17'], [1, '#8E430A']]), sh: 0.38, shD: [1.7, 2.8] }) + clip(d, tex) +
    el(crescent(P, { dir: LO, w: 3.6 * s }), '#6B2C04', { opacity: 0.35 }) + el(crescent(P, { w: 2.2 * s, e: 1.8 * s, cut: 0.4 }), '#FFF7D6', { opacity: 0.85 });
}
/** Gradient ngang thân ống xoay góc rot: mép phía sáng -> mép phía tối. */
export function acrossGrad(x, y, rot, half, stops) {
  const nx = -Math.sin(rot * DEG), ny = Math.cos(rot * DEG), sg = nx * LIGHT[0] + ny * LIGHT[1] > 0 ? 1 : -1;
  return linU(stops, x + nx * half * sg, y + ny * half * sg, x - nx * half * sg, y - ny * half * sg);
}
/** Miếng đậu hũ. kind: 'fried' (vàng giòn) | 'plain' (trắng non) | 'sauce' (áo sốt). */
export function tofu(x, y, { rot = 0, s = 1, w = 27, h = 23, seed = 1, kind = 'fried' } = {}) {
  const R = rng('tf' + seed), P = at(x, y, rot, s).all(blobPts(w / 2, h / 2, { seed: 'tf' + seed, n: 20, wob: 0.03, sq: 6, rough: 0.35 })), d = closed(P, 0.14);
  const c = { fried: ['#FFDC86', '#F2B044', '#C67A1E'], plain: ['#FFFFFF', '#FDF9EC', '#E4DAC0'], sauce: ['#F9A052', '#DE6426', '#A2370F'] }[kind];
  let o = body(P, { k: 0.14, fill: lin(c), sh: 0.36, shD: [1.6, 2.6] });
  if (kind !== 'plain') {
    o += el(closed(inset(P, 3 * s), 0.14), lin(kind === 'fried' ? ['#FFEDB6', '#FAC765', '#E39C36'] : ['#FFC07C', '#EC7A34', '#C44A18']), { opacity: 0.9 });
    o += clip(d, dabs(scatter(P, 12, R, 3.4 * s).map(([a, b]) => [a, b, R.pm(2.2), R.pm(1.4)]), kind === 'fried' ? '#B0661A' : '#8E2A08', 1.6 * s, { opacity: 0.42 }) + dabs(scatter(P, 9, R, 4 * s), '#FFF4CC', 1.4 * s, { opacity: 0.8 }));
  } else o += dabs(scatter(inset(P, 3 * s), 6, R, 4 * s), '#D9CCAA', 1.2 * s, { opacity: 0.6 }) + el(crescent(P, { dir: LO, w: 4 * s }), '#CDBE98', { opacity: 0.45 });
  return o + el(crescent(P, { w: 2 * s, e: 1 * s, cut: 0.35 }), '#FFFFFF', { opacity: 0.85 });
}
/** Nấm. kind: 'shiitake' (mũ khứa hoa) | 'king' (lát đùi gà dọc) | 'button' (lát nấm mỡ) | 'woodear' (nấm mèo). Cỡ ~26. grilled: vân nướng. */
export function mushroom(x, y, { rot = 0, s = 1, seed = 1, kind = 'shiitake', grilled = false } = {}) {
  const R = rng('mu' + seed), t = at(x, y, rot, s);
  if (kind === 'shiitake') {
    const P = t.all(blobPts(14, 13, { seed: 'mu' + seed, n: 13, wob: 0.045 }));
    const arms = [0, 60, 120].map((a) => { const q = at(0, 0, a + R.pm(6)); return closed(t.all(tube([[-10.4, 0], [-5, 0.3], [0, 0], [5, -0.3], [10.4, 0]].map((p) => q(...p)), (u) => 2.1 * Math.sin(Math.PI * (0.08 + 0.84 * u)), { cap: false }))); }).join('');
    return body(P, { fill: rad([[0, '#B97A48'], [0.6, '#8A4E28'], [1, '#4F2710']], [0.36, 0.32, 0.74]), sh: 0.38, lo: '#2F1206', loW: 3.4 * s, hi: '#F0C79A', hiO: 0.6 }) + el(arms, '#3D1B0A', { opacity: 0.5, transform: 'translate(.6 .9)' }) + el(arms, lin(['#FFF3D9', '#F0D3A8']));
  }
  if (kind === 'king' || kind === 'button') {
    const L = kind === 'king' ? [[-22, -5], [-10, -5.4], [4, -6], [10, -10.5], [17, -12], [22, -7], [23.4, 0], [22, 7], [17, 12], [10, 10.5], [4, 6], [-10, 5.4], [-22, 5], [-24, 0]] : [[-3.4, 12], [-3.6, 4], [-11, 3], [-14, -2.4], [-11, -9.6], [-4, -13], [4, -13], [11, -9.6], [14, -2.4], [11, 3], [3.6, 4], [3.4, 12], [0, 13]];
    const P = t.all(L), d = closed(P);
    const gill = kind === 'king' ? [[9, -8.6], [12.6, -3.4], [13, 0], [12.6, 3.4], [9, 8.6]] : [[-10, 1], [-5, -1.6], [0, -2.2], [5, -1.6], [10, 1]];
    return body(P, { fill: lin(grilled ? ['#F6D39A', '#DBA25C', '#A8682A'] : ['#FFF9EA', '#F7E8CA', '#DDBF8E']), lo: '#8A5A26', loW: 3 * s, loO: 0.35, sh: 0.32 }) +
      clip(d, line(open(t.all(gill)), '#B98A52', 2.4 * s, { opacity: 0.6 }) + (kind === 'king' ? line([-2.4, 0.4, 2.8].map((q) => open(t.all([[-21, q], [-8, q + 0.4], [5, q * 1.3]]))).join(''), '#D2AE78', 0.9 * s, { opacity: 0.7 }) : '') +
        (grilled ? line([-13, -3, 7, 16].map((q) => open(t.all([[q - 3, 13], [q, 0], [q + 3, -13]]))).join(''), '#5A2A0A', 2.6 * s, { opacity: 0.62 }) : '')) +
      el(crescent(P, { w: 1.8 * s, e: 0.9 * s, cut: 0.35 }), '#FFFFFF', { opacity: 0.8 });
  }
  const P = t.all(blobPts(12, 8, { seed: 'we' + seed, n: 13, wob: 0.2, rough: 0.8 }));
  return body(P, { fill: lin(['#7A5140', '#4B2C22', '#2A1610']), hi: '#C9A28E', hiO: 0.6, sh: 0.34 }) + line(open(t.all([[-7, 1], [-1, -2], [6, 1.6]])), '#1C0C08', 1.1 * s, { opacity: 0.6 });
}
/** Chùm nấm kim châm: thân dài, mũ tí hon. */
export function enoki(x, y, { rot = 0, s = 1, seed = 1, n = 11, len = 44 } = {}) {
  const R = rng('en' + seed), t = at(x, y, rot, s); let stems = ''; const caps = [];
  for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) / n, e = [len / 2 + R.pm(4), u * 34 + R.pm(2)]; stems += open(t.all([[-len / 2, u * 11], [-len * 0.1, u * 15 + R.pm(1.5)], e])); caps.push(t(...e)); }
  return line(stems, '#7A3A10', 3, { opacity: 0.35, transform: 'translate(1 1.8)' }) + line(stems, '#D9BE8C', 2.7 * s) + line(stems, '#FFF9E8', 1.8 * s) + dabs(caps.map(([a, b]) => [a + 0.7, b + 1.1]), '#8A5A26', 5.6 * s, { opacity: 0.5 }) + dabs(caps, '#FBEFD0', 5.4 * s) + dabs(caps.map(([a, b]) => [a - 0.9 * s, b - 1 * s]), '#FFFFFF', 2 * s);
}

// ================================================================= RAU THƠM
const GREENS = [['#A6E05A', '#5DBB3A', '#2C8A36'], ['#8FD650', '#46A83B', '#1F7434'], ['#7CCB3A', '#379B3D', '#195F2E']];
/** Lá ngò xẻ thuỳ, gốc lá ở (x,y), lá hướng theo rot. Cỡ ~16 ở s=1. */
export function corianderLeaf(x, y, { rot = 0, s = 1, tone = 0, sh = 0.3 } = {}) {
  const t = at(x, y, rot, s);
  const L = [[0, 1], [3, -2.6], [7.4, -7.4], [9.2, -5], [10.8, -7.6], [13, -4.6], [11.6, -2.6], [14.6, -3], [17, 0], [14.6, 2.8], [11.6, 2.4], [13, 4.8], [10.6, 7.6], [9.2, 5], [7.2, 7.6], [3, 2.8]];
  const P = t.all(L), d = closed(P, 0.13);
  return (sh ? el(d, '#1E2A08', { opacity: sh, transform: 'translate(.9 1.6)' }) : '') + el(d, lin(GREENS[tone % 3])) + line(open(t.all([[0.6, 0], [7, 0], [14.4, 0]])) + open(t.all([[4, 0], [8, -4.6]])) + open(t.all([[4, 0], [8, 4.6]])), '#DDF7A0', 0.7 * s, { opacity: 0.7 });
}
/** Nhánh ngò rí nhiều lá, gốc ở (x,y), mọc theo rot, dài ~46 ở s=1. */
export function coriander(x, y, { rot = 0, s = 1, seed = 1, leaves = 6, sh = 0.3 } = {}) {
  const R = rng('co' + seed), t = at(x, y, rot, s), bend = R.pm(7);
  const stem = along([[0, 0], [12, bend * 0.6], [24, bend * 0.3], [34, -bend * 0.4]], 9);
  let st = open(t.all(stem)), lv = '';
  const items = [];
  for (let i = 0; i < leaves; i++) {
    const last = i === leaves - 1, u = last ? 1 : lerp(0.32, 0.86, i / Math.max(1, leaves - 2)), side = i % 2 ? 1 : -1, p = stem[Math.round(u * 8)];
    const a = last ? R.pm(12) : side * R.r(38, 66), L = last ? 2 : R.r(6, 10);
    const e = [p[0] + Math.cos(a * DEG) * L, p[1] + Math.sin(a * DEG) * L];
    st += open(t.all([p, [lerp(p[0], e[0], 0.5) + 1, lerp(p[1], e[1], 0.5)], e]));
    items.push([e, a, R.r(0.72, 1) * (last ? 1.12 : 1), i]);
  }
  for (const [e, a, k, i] of items) lv += corianderLeaf(...t(...e), { rot: rot + a, s: s * k, tone: i, sh });
  return line(st, '#1E2A08', 1.8 * s, { opacity: 0.25, transform: 'translate(.9 1.6)' }) + line(st, '#4E9F35', 1.7 * s) + line(st, '#B7E56E', 0.6 * s, { opacity: 0.8 }) + lv;
}
/** Lá thơm hình trứng (húng, bạc hà, quế, tía tô). kind: 'mint' | 'basil' | 'perilla' (tím). Gốc lá ở (x,y), dài len. */
export function leaf(x, y, { rot = 0, s = 1, len = 26, w = 15, seed = 1, kind = 'mint', sh = 0.32 } = {}) {
  const R = rng('lf' + seed), t = at(x, y, rot, s), up = [], dn = [], b = w / 2, N = kind === 'basil' ? 7 : 9;
  const prof = (u) => Math.sin(Math.PI * u ** 0.78) ** 0.85;
  for (let i = 0; i <= N; i++) { const u = i / N, z = kind === 'basil' ? 0 : i % 2 ? 0.9 : -0.5; up.push([u * len + z * 0.5, -b * prof(u) - (i && i < N ? z : 0) + R.pm(0.3)]); if (i && i < N) dn.unshift([u * len + z * 0.5, b * prof(u) + z + R.pm(0.3)]); }
  const P = t.all([...up, ...dn]), d = closed(P);
  const c = kind === 'perilla' ? { f: ['#B56A9A', '#7E3A72', '#4A1D49'], v: '#E9B5D8', dk: '#35103A' } : kind === 'basil' ? { f: ['#7CCB3A', '#2E9A3C', '#14602E'], v: '#C9F08E', dk: '#0F4A25' } : { f: ['#9ADD55', '#3FA83F', '#1C7434'], v: '#D6F59B', dk: '#125227' };
  const half = closed(t.all([[0, 0], [len * 0.5, 0.4], [len, 0], [len * 0.8, b * 1.4], [len * 0.4, b * 1.5], [0, b]]), 0.1);
  let v = '';
  for (const u of [0.22, 0.42, 0.62]) for (const k of [-1, 1]) v += open(t.all([[u * len, 0], [(u + 0.09) * len, k * b * 0.4], [(u + 0.2) * len, k * b * prof(u + 0.16) * 0.78]]));
  return body(P, { fill: lin(c.f), sh, shC: '#1E2A08', shD: [1.2, 2.1] }) + clip(d, el(half, c.dk, { opacity: 0.26 })) + line(open(t.all([[-2.5, 0.2], [len * 0.5, 0], [len * 0.94, 0]])), c.v, 1 * s, { opacity: 0.85 }) + line(v, c.v, 0.6 * s, { opacity: 0.55 }) + el(crescent(P, { w: 1.4 * s, e: 0.8 * s, cut: 0.4 }), '#F2FFD2', { opacity: 0.6 });
}
/** Chùm 3-5 lá thơm chụm gốc. */
export function leafSprig(x, y, { rot = 0, s = 1, seed = 1, kind = 'mint', n = 4 } = {}) {
  const R = rng('ls' + seed); let o = '';
  const A = n === 3 ? [-52, 48, 0] : n === 4 ? [-72, 66, -26, 22] : [-86, 80, -44, 42, 0];
  A.slice(0, n).forEach((a, i) => { o += leaf(x, y, { rot: rot + a + R.pm(6), s, len: 25 * R.r(0.86, 1.08), w: 15 * R.r(0.9, 1.1), seed: seed + 'l' + i, kind }); });
  return o;
}
/** Lá xà lách mép quăn. w x h là kích thước tổng, cuống ở phía trái (rot=0). */
export function lettuce(x, y, { rot = 0, s = 1, w = 70, h = 50, seed = 1, sh = 0.3 } = {}) {
  const R = rng('lt' + seed), t = at(x, y, rot, s), a = w / 2, b = h / 2, L = [], N = 30;
  for (let i = 0; i < N; i++) {
    const q = (i / N) * TAU, c = Math.cos(q), z = Math.sin(q), stem = c < -0.72 ? 0.25 : 1, k = 1 + stem * ((i % 2 ? 0.075 : -0.05) + R.pm(0.035));
    L.push([a * c * k * (c < 0 ? 1 : 0.98), b * z * k * (0.78 + 0.22 * ((c + 1) / 2) ** 0.5)]);
  }
  const P = t.all(L), I = inset(P, 4.4 * s), d = closed(P);
  let v = open(t.all([[-a * 0.96, 0], [-a * 0.3, -b * 0.05], [a * 0.35, b * 0.03], [a * 0.8, 0]])), v2 = '';
  for (const u of [-0.55, -0.22, 0.12, 0.45]) for (const k of [-1, 1]) v2 += open(t.all([[u * a, 0], [(u + 0.2) * a, k * b * 0.36], [(u + 0.34) * a, k * b * 0.74]]));
  return body(P, { fill: lin(['#A9E15F', '#69C043', '#2F9440']), sh, shC: '#1E2A08', shD: [1.6, 2.8] }) +
    el(closed(I), lin(['#DDF79B', '#A5DE62', '#62B646']), { opacity: 0.85 }) + clip(d, line(v2, '#EFFFC4', 1.5 * s, { opacity: 0.8 }) + line(v, '#F4FFD6', 3.6 * s, { opacity: 0.95 }) + line(v2, '#3D9440', 0.9 * s, { opacity: 0.4, transform: 'translate(1 1.4)' })) +
    el(crescent(P, { w: 1.6 * s, e: 0.7 * s }), '#F4FFD2', { opacity: 0.75 });
}
/** Hành lá xắt khoanh rắc trong vùng (đa giác pts hoặc tâm + rx, ry). size = bán kính vòng. */
export function scallionRings(x, y, { rx = 30, ry = 24, n = 14, seed = 1, size = 2.7, pts, gap = 5 } = {}) {
  const R = rng('sc' + seed), P = pts ?? at(x, y).all(arcPts(0, 0, 1, 0, 330, 12).map(([a, b]) => [a * rx, b * ry]));
  let s = '', dk = '', md = ''; const inn = [], hi = [];
  for (const [a, b] of scatter(P, n, R, gap)) {
    const q = size * R.r(0.75, 1.25), t = at(a, b, R.r(0, 180), 1), c = closed(t.all(blobPts(q, q * R.r(0.7, 0.95), { seed: a, n: 7, wob: 0.06 })));
    (R.chance(0.6) ? (dk += c) : (md += c)); inn.push([a + 0.1, b + 0.2]); hi.push([a - q * 0.6, b - q * 0.6]);
  }
  s += line(dk + md, '#22300A', size * 0.72, { opacity: 0.3, transform: 'translate(.7 1.2)' }) + line(dk, '#2C9A3A', size * 0.72, { fill: '#C6EB92' }) + line(md, '#6CC23E', size * 0.72, { fill: '#E3F7B9' });
  return s + dabs(inn, '#4E9A3A', size * 0.42, { opacity: 0.55 }) + dabs(hi, '#F0FFD0', 0.8, { opacity: 0.9 });
}
/** Khúc đầu hành trắng xanh chẻ dọc (phở). */
export function scallionStalk(x, y, { rot = 0, s = 1, len = 30, w = 4.4, seed = 1, curve = 5 } = {}) {
  const R = rng('sk' + seed), t = at(x, y, rot, s), q = R.pm(curve);
  const mid = along([[-len / 2, 0], [0, q], [len / 2, 0]], 6), P = t.all(tube(mid, w / 2)), a = t(-len / 2, 0), b = t(len / 2, 0);
  return body(P, { fill: linU([[0, '#FFFFFF'], [0.35, '#EAF7C8'], [0.7, '#8FD24E'], [1, '#3FA03A']], ...a, ...b), sh: 0.3, shC: '#22300A', shD: [0.9, 1.6], lo: '#2F7A2E', loW: 1.4 * s, loO: 0.3 }) + line(open(t.all(mid.map(([p, z]) => [p, z - w * 0.14]))), '#FFFFFF', 0.8 * s, { opacity: 0.7 });
}
/** Mỡ hành: vệt mỡ bóng với hành xắt và tóp mỡ, phủ lên thịt/cơm. */
export function scallionOil(x, y, { rx = 28, ry = 15, rot = 0, seed = 1, n = 20, crackling = 4, size = 2.5 } = {}) {
  const R = rng('so' + seed), t = at(x, y, rot), P = t.all(blobPts(rx, ry, { seed: 'so' + seed, n: 13, wob: 0.17, rough: 0.7 }));
  let s = el(closed(P), '#5A3A05', { opacity: 0.22, transform: 'translate(1 1.8)' }) + el(closed(P), lin(['#D8E05A', '#A9BE2C', '#7C9420']), { opacity: 0.55 }) + el(crescent(P, { w: 2.2, e: 1.2 }), '#FFFFD8', { opacity: 0.8 });
  for (const [a, b] of scatter(inset(P, 4), crackling, R, 9)) { const q = at(a, b, R.r(0, 180)).all(blobPts(3.6, 2.8, { seed: 'cr' + a, n: 7, wob: 0.16, sq: 3 })); s += body(q, { fill: lin(['#FFE9A8', '#F0BB55', '#C68020']), sh: 0.32, shD: [0.8, 1.3], hi: '#FFFBE0', hiW: 1, hiE: 0.5 }); }
  return s + scallionRings(x, y, { pts: inset(P, 1), n, seed: seed + 'o', size, gap: size * 1.65 });
}

// ================================================================= RAU CỦ
/** Lát dưa leo tròn. r = bán kính. */
export function cucumberSlice(x, y, { r = 14, rot = 0, seed = 1, k = 0.96, sh = 0.32 } = {}) {
  const t = at(x, y, rot, r / 14), R = rng('cu' + seed), P = t.all(blobPts(14, 14 * k, { seed: 'cu' + seed, n: 13, wob: 0.025 })), u = r / 14;
  const I = inset(P, 1.5 * u), C = t.all(blobPts(7.4, 7.2 * k, { seed: 'cc' + seed, n: 9, wob: 0.09 })), seeds = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + R.pm(0.14), p = t(Math.cos(a) * 4.8, Math.sin(a) * 4.8 * k), q = t(Math.cos(a) * 6.6, Math.sin(a) * 6.6 * k); seeds.push([...p, q[0] - p[0], q[1] - p[1]]); }
  return body(P, { fill: lin(['#5DB83C', '#2F8F38', '#176030']), sh, shC: '#1E2A08', shD: [1.3 * u, 2.2 * u] }) + el(closed(I), lin(['#F4FFD8', '#DDF5B0', '#B4E085'])) +
    el(closed(C), '#C9EE97', { opacity: 0.75 }) + dabs(seeds, '#8FBF5A', 1.9 * u, { opacity: 0.55 }) + dabs(seeds, '#FFFFE8', 1.2 * u) + el(crescent(I, { w: 1.8 * u, e: 1.1 * u, cut: 0.3 }), '#FFFFFF', { opacity: 0.85 });
}
/** Quạt n lát dưa leo xếp chồng dọc theo hướng rot. */
export function cucumberFan(x, y, { rot = 0, r = 14, n = 4, step = 10, seed = 1, bend = 8 } = {}) {
  let o = ''; for (let i = 0; i < n; i++) { const u = i - (n - 1) / 2, a = (rot + u * bend) * DEG; o += cucumberSlice(x + Math.cos(a) * u * step, y + Math.sin(a) * u * step, { r: r * (1 - 0.02 * i), rot: i * 23, seed: seed + 'f' + i }); } return o;
}
/** Thanh dưa leo cắt dọc (cho bánh mì, gỏi cuốn). */
export function cucumberStick(x, y, { rot = 0, s = 1, len = 60, w = 9, seed = 1 } = {}) {
  const t = at(x, y, rot, s), P = t.all(tube([[-len / 2, 0], [-len / 4, -1], [len / 4, -0.6], [len / 2, 0.4]], w / 2)), d = closed(P);
  return body(P, { fill: lin(['#F0FFD0', '#D3F1A2', '#A7D977']), sh: 0.3, shC: '#1E2A08' }) + clip(d, line(open(t.all([[-len / 2, w * 0.42], [0, w * 0.34], [len / 2, w * 0.5]])), '#2F8F38', w * 0.3 * s) + dabs(Array.from({ length: Math.floor(len / 6) }, (_, i) => [...t(-len / 2 + 4 + i * 6, -w * 0.12)]), '#FFFFF0', 1.8 * s, { opacity: 0.8 })) + el(crescent(P, { w: 1.4 * s, e: 0.7 * s, cut: 0.4 }), '#FFFFFF', { opacity: 0.85 });
}
/** Lát cà chua tròn nhiều ngăn. */
export function tomatoSlice(x, y, { r = 15, rot = 0, seed = 1 } = {}) {
  const u = r / 15, t = at(x, y, rot, u), R = rng('to' + seed), P = t.all(blobPts(15, 14.6, { seed: 'to' + seed, n: 14, wob: 0.035 }));
  let s = body(P, { fill: lin(['#F9552E', '#DE2E17', '#A5170C']), sh: 0.34, shC: '#4A1204', shD: [1.4 * u, 2.3 * u] }) + el(closed(inset(P, 1.2 * u)), lin(['#FF8A66', '#F8573A', '#E03A22']));
  const n = 5; let cells = ''; const sd = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 360 + R.pm(5), w = 360 / n - 15; const c = [...arcPts(0, 0, 11, a - w / 2, a + w / 2, 4), ...arcPts(0, 0, 4.2, a + w / 3, a - w / 3, 2)]; cells += closed(t.all(c), 0.14); for (let k = 0; k < 3; k++) { const b = (a + R.pm(w * 0.34)) * DEG, q = R.r(6, 9.6); const p = t(Math.cos(b) * q, Math.sin(b) * q), z = t(Math.cos(b) * (q + 1.2), Math.sin(b) * (q + 1.2)); sd.push([...p, z[0] - p[0], z[1] - p[1]]); } }
  s += el(cells, lin(['#F2492A', '#D92A12'])) + dabs(sd, '#FFE08A', 1.5 * u) + el(crescent(P, { w: 1.9 * u, e: 2 * u, cut: 0.3 }), '#FFE4D8', { opacity: 0.8 });
  return s;
}
/** Múi cà chua. */
export function tomatoWedge(x, y, { rot = 0, s = 1, seed = 1 } = {}) {
  void seed;
  const t = at(x, y, rot, s), P = t.all([[-17, 2], [-11, -6], [0, -9.4], [11, -6], [17, 2], [12, 8], [0, 10.6], [-12, 8]]), I = t.all([[-14, 1.6], [-8, -4], [0, -6], [8, -4], [14, 1.6], [7, 3.4], [0, 4], [-7, 3.4]]);
  return body(P, { fill: lin(['#FF6A40', '#E33319', '#9E160B']), sh: 0.36, shC: '#4A1204', shD: [1.5, 2.5] }) + el(closed(I), lin(['#FFA07C', '#F9664A'])) + dabs([[-6, 0], [-1, -1.6], [4, -0.6], [8, 0.8], [-2, 1.8]].map((p) => t(...p)), '#FFE79A', 1.7 * s) + line(open(t.all([[-11, 6], [0, 8.6], [11, 6]])), '#FFC2AE', 1.5 * s, { opacity: 0.75 });
}
/** Lát ớt đỏ xéo có lỗ và hạt. r ~ 4-7. color 'red' | 'green'. */
export function chilliSlice(x, y, { r = 5, rot = 0, seed = 1, color = 'red', sh = 0.32 } = {}) {
  const R = rng('ch' + seed), P = at(x, y, rot).all(blobPts(r, r * R.r(0.62, 0.8), { seed: 'ch' + seed, n: 9, wob: 0.05 })), c = color === 'red' ? [['#FF6B45', '#E8341A', '#A8150A'], '#FFD0A8', '#F7A070'] : [['#A6E05A', '#4FAE3A', '#1F7434'], '#F0FFD0', '#C6EB92'];
  return body(P, { fill: lin(c[0]), sh, shC: '#4A1204', shD: [0.9, 1.6], soft: false }) + el(closed(inset(P, r * 0.28)), c[2]) + el(closed(inset(P, r * 0.36)), c[1]) + dabs([[x - r * 0.18, y], [x + r * 0.2, y + r * 0.08]], '#FFF6D8', r * 0.22) + el(crescent(P, { w: r * 0.16, e: r * 0.05, cut: 0.4 }), '#FFFFFF', { opacity: 0.8 });
}
/** Trái ớt hiểm nguyên, đuôi nhọn về phía rot. */
export function chilli(x, y, { rot = 0, s = 1, len = 34, w = 7.4, seed = 1, color = 'red' } = {}) {
  const R = rng('cw' + seed), t = at(x, y, rot, s), q = R.r(2, 5) * (R.chance(0.5) ? 1 : -1), mid = along([[-len / 2, 0], [-len * 0.12, q * 0.5], [len * 0.22, q], [len / 2, q * 0.2]], 8);
  const P = t.all(tube(mid, (u) => (w / 2) * (u < 0.12 ? 0.86 : 1 - 0.86 * u ** 2.2))), c = color === 'red' ? ['#FF6B45', '#E12A14', '#96110A'] : ['#A6E05A', '#4FAE3A', '#1F7434'];
  const st = t.all([[-len / 2 - 8, -1.6], [-len / 2 - 3, 0.4], [-len / 2 + 0.6, 0]]);
  return line(open(st), '#4E9F35', 2 * s) + body(P, { fill: lin(c), sh: 0.34, shC: '#4A1204', lo: '#6B0A05', loW: 1.8 * s, loO: 0.35 }) + el(closed(t.all([[-len / 2 - 1.6, -w * 0.3], [-len / 2 + 2, -w * 0.42], [-len / 2 + 3.4, 0], [-len / 2 + 2, w * 0.42], [-len / 2 - 1.6, w * 0.3]])), '#4E9F35') + line(open(t.all(mid.slice(1, 6).map(([a, b]) => [a, b - w * 0.2]))), '#FFE3D6', 1.2 * s, { opacity: 0.8 });
}
/** Lát/nửa chanh tròn thấy múi. fruit: 'lime' | 'orange' | 'kumquat' (tắc). */
export function citrusRound(x, y, { r = 14, rot = 0, seed = 1, fruit = 'lime', sh = 0.34 } = {}) {
  const u = r / 14, t = at(x, y, rot, u), P = t.all(blobPts(14, 13.7, { seed: 'li' + seed, n: 14, wob: 0.018 }));
  const c = { lime: [['#7CCB3A', '#3F9F35', '#1F7434'], '#F4FBD8', ['#DDF58E', '#B7E05A', '#8CC83C'], '#FFFFE6'], orange: [['#FFB23A', '#F58A12', '#C85F06'], '#FFF3D6', ['#FFC24A', '#FF9F1C', '#F0830C'], '#FFF1C8'], kumquat: [['#FFC23A', '#F39A16', '#C06A08'], '#FFF6DC', ['#FFD25A', '#FFB02A', '#F0920E'], '#FFF6D2'] }[fruit];
  const n = fruit === 'kumquat' ? 7 : 9; let seg = '', gl = '';
  for (let i = 0; i < n; i++) { const a = (i / n) * 360, w = 360 / n - 7; seg += closed(t.all([[Math.cos(a * DEG) * 1.8, Math.sin(a * DEG) * 1.8], ...arcPts(0, 0, 11.2, a - w / 2, a + w / 2, 3)]), 0.1); gl += open(t.all([arcPts(0, 0, 9.6, a - w * 0.28, a, 2)[0], arcPts(0, 0, 9.8, a, a + 1, 2)[0]])); }
  return body(P, { fill: lin(c[0]), sh, shC: '#2A2A08', shD: [1.4 * u, 2.4 * u] }) + el(closed(inset(P, 1.3 * u)), c[1]) + el(seg, lin(c[2])) + line(gl, c[3], 1.1 * u, { opacity: 0.85 }) + el(crescent(P, { w: 1 * u, e: 0.3 * u }), '#FFFFFF', { opacity: 0.55 });
}
/** Múi chanh cau nhìn mặt cắt: vỏ xanh cong phía dưới. */
export function limeWedge(x, y, { rot = 0, s = 1, fruit = 'lime' } = {}) {
  const t = at(x, y, rot, s), c = fruit === 'lime' ? [['#8CD645', '#3F9F35', '#1A6A2C'], '#F6FCDC', ['#E6F99C', '#BCE45E', '#8CC83C']] : [['#FFB23A', '#F58A12', '#C85F06'], '#FFF3D6', ['#FFC95A', '#FFA21C', '#F0830C']];
  const P = t.all([[-19, -5], [-9, -7.4], [0, -7.8], [9, -7.4], [19, -5], [15.6, 4], [8, 10.4], [0, 12.6], [-8, 10.4], [-15.6, 4]]);
  const W = t.all([[-17.6, -4.6], [-8, -6.6], [0, -7], [8, -6.6], [17.6, -4.6], [13.8, 2.6], [7, 7.8], [0, 9.4], [-7, 7.8], [-13.8, 2.6]]);
  let seg = ''; for (const [a, b] of [[-15, -8.4], [-7.4, -0.6], [0.6, 7.4], [8.4, 15]]) { const f = (q) => 7.2 - (q * q) / 26; seg += closed(t.all([[a, -4.6 + (Math.abs(a) > 14 ? 0.4 : -0.8)], [b, -4.6 + (Math.abs(b) > 14 ? 0.4 : -0.8)], [b * 0.86, Math.max(-2, f(b * 0.86))], [a * 0.86, Math.max(-2, f(a * 0.86))]]), 0.1); }
  return body(P, { fill: lin(c[0]), sh: 0.36, shC: '#2A2A08', shD: [1.5, 2.5] }) + el(closed(W), c[1]) + el(seg, lin(c[2])) + dabs([[-11, -2], [-4, 0], [3, 1], [10, -2], [-5, 4], [5, 4.4]].map((p) => [...t(...p), 0.8, 1.2]), '#FFFFF0', 1 * s, { opacity: 0.9 });
}
/** Đồ chua: cà rốt và củ cải bào sợi. mix: 'both' | 'carrot' | 'daikon'. */
export function pickles(x, y, { rx = 24, ry = 16, rot = 0, seed = 1, n = 34, mix = 'both', len = 20, w = 2.5 } = {}) {
  const C = ['#FF9A2E', '#F97F16', '#FFB04A'], D = ['#FFFFFF', '#F6F8E6', '#EAF0D2'];
  return shredPile(x, y, { rx, ry, rot, seed, n, w, len, colors: mix === 'carrot' ? C : mix === 'daikon' ? D : ['#FF9A2E', '#FFFFFF', '#F97F16', '#F4F6E0', '#FFB04A'], dark: mix === 'daikon' ? '#A8A878' : '#A85A14', base: mix === 'daikon' ? '#EDF0D8' : '#FBC07A' });
}
/** Đậu phộng rang giã dập rắc trong vùng. */
export function peanuts(x, y, { rx = 26, ry = 18, n = 16, seed = 1, size = 2.8, pts, gap = 4.6 } = {}) {
  const R = rng('pn' + seed), P = pts ?? at(x, y).all(arcPts(0, 0, 1, 0, 330, 12).map(([a, b]) => [a * rx, b * ry])); let o = '', sh = '', hi = [];
  for (const [a, b] of scatter(P, n, R, gap)) {
    const q = size * R.r(0.55, 1.2), t = at(a, b, R.r(0, 360), q), whole = R.chance(0.3);
    const d = closed(t.all(whole ? [[-1.3, 0], [-0.8, -0.72], [0.2, -0.78], [1.1, -0.5], [1.4, 0.1], [0.9, 0.66], [-0.1, 0.74], [-0.9, 0.6]] : [[-0.9, -0.3], [-0.2, -0.9], [0.8, -0.5], [0.9, 0.4], [-0.1, 0.8]]), whole ? 1 / 6 : 0.08);
    sh += d; o += el(d, lin(R.chance(0.25) ? ['#E0A062', '#B4622C', '#7E3A14'] : ['#FFF0C8', '#EEC47A', '#C48A3E'])); if (whole) o += line(open(t.all([[-1, 0], [0.1, 0.06], [1.1, 0.06]])), '#B47A34', 0.5, { opacity: 0.8 }); hi.push([a - q * 0.35, b - q * 0.35]);
  }
  return el(sh, '#3A1A08', { opacity: 0.34, transform: 'translate(.8 1.4)' }) + o + dabs(hi, '#FFFFFF', 0.8, { opacity: 0.8 });
}
/** Hành phi giòn rắc trong vùng. */
export function friedShallots(x, y, { rx = 24, ry = 16, n = 16, seed = 1, size = 4.2, pts, gap = 4.4 } = {}) {
  const R = rng('fs' + seed), P = pts ?? at(x, y).all(arcPts(0, 0, 1, 0, 330, 12).map(([a, b]) => [a * rx, b * ry])); let a1 = '', a2 = '';
  for (const [a, b] of scatter(P, n, R, gap)) { const q = size * R.r(0.6, 1.1), st = R() * 360, d = open(at(a, b).all(arcPts(0, 0, q, st, st + R.r(110, 280), 6, q * R.r(0.5, 0.9)))); R.chance(0.5) ? (a1 += d) : (a2 += d); }
  return line(a1 + a2, '#3A1A08', 2, { opacity: 0.34, transform: 'translate(.7 1.3)' }) + line(a1, '#8E4712', 2.3) + line(a2, '#A85A18', 2.3) + line(a1, '#D9862E', 1.3) + line(a2, '#F4B24E', 1.3) + line(a1 + a2, '#FFE9A8', 0.45, { opacity: 0.8, transform: 'translate(-.3 -.4)' });
}
/** Giá đỗ. */
export function beanSprouts(x, y, { rx = 26, ry = 18, rot = 0, n = 16, seed = 1, len = 18 } = {}) {
  const R = rng('bs' + seed), t = at(x, y, rot); let st = ''; const hd = [];
  for (let i = 0; i < n; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 0.8, cx = Math.cos(a) * rx * q, cy = Math.sin(a) * ry * q, b = R.r(-0.9, 0.9), L = (len / 2) * R.r(0.75, 1.15), e = [cx + Math.cos(b) * L, cy + Math.sin(b) * L]; st += open(t.all([[cx - Math.cos(b) * L, cy - Math.sin(b) * L], [cx - Math.sin(b) * R.pm(5), cy + Math.cos(b) * R.pm(5)], e])); const z = t(...e), z2 = t(e[0] + Math.cos(b + 0.5) * 2.4, e[1] + Math.sin(b + 0.5) * 2.4); hd.push([...z, z2[0] - z[0], z2[1] - z[1]]); }
  return line(st, '#4A3A10', 3, { opacity: 0.3, transform: 'translate(.8 1.5)' }) + line(st, '#CFC59A', 3.1) + line(st, '#FFFFF4', 2.2) + dabs(hd, '#B98A1E', 4.2) + dabs(hd, '#F7DC6A', 3.2) + dabs(hd.map(([a, b]) => [a - 0.6, b - 0.7]), '#FFF9CF', 1.1);
}
/** Lát hành tây mỏng hình lưỡi liềm. color: 'white' | 'red'. */
export function onionArcs(x, y, { rx = 22, ry = 16, n = 6, seed = 1, r = 10, color = 'white' } = {}) {
  const R = rng('oa' + seed); let d = '';
  for (let i = 0; i < n; i++) { const a = R() * TAU, q = Math.sqrt(R()), cx = x + Math.cos(a) * rx * q, cy = y + Math.sin(a) * ry * q, s0 = R() * 360, rr = r * R.r(0.7, 1.1); d += open(at(cx, cy).all(arcPts(0, 0, rr, s0, s0 + R.r(90, 160), 5, rr * 0.8))); }
  const c = color === 'red' ? ['#8E2A66', '#F3C2E0', '#FFFFFF'] : ['#C2B27C', '#FFFFF2', '#FFFFFF'];
  return line(d, '#3A2A08', 2.6, { opacity: 0.28, transform: 'translate(.8 1.4)' }) + line(d, c[0], 2.9) + line(d, c[1], 2) + line(d, c[2], 0.7, { opacity: 0.9 });
}
/** Lát cà rốt tỉa / tròn. */
export function carrotSlice(x, y, { r = 8, rot = 0, seed = 1 } = {}) {
  const P = at(x, y, rot).all(Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * TAU, k = r * (i % 3 === 0 ? 0.82 : 1.02); return [Math.cos(a) * k, Math.sin(a) * k]; }));
  return body(P, { fill: lin(['#FFB85A', '#FF8F1F', '#E06A0A']), sh: 0.34, shD: [1, 1.7], hi: '#FFF1D0', hiW: 1.4, hiE: 0.8 }) + circ(x, y, r * 0.42, '#FFC46A', { opacity: 0.8 }) + dabs([0, 72, 144, 216, 288].map((a) => { const p = at(x, y, rot + a)(r * 0.5, 0), q = at(x, y, rot + a)(r * 0.72, 0); return [...p, q[0] - p[0], q[1] - p[1]]; }), '#D96A0A', 0.8, { opacity: 0.6 });
}
/** Bông/lá rau xanh luộc hoặc xào (rau muống, cải): cọng dài + lá. */
export function greens(x, y, { rx = 28, ry = 18, rot = 0, n = 7, seed = 1 } = {}) {
  const R = rng('gr' + seed), t = at(x, y, rot); let st = '', lv = '';
  for (let i = 0; i < n; i++) {
    const cy = lerp(-ry * 0.8, ry * 0.8, (i + 0.5) / n) + R.pm(3), a = [-rx * R.r(0.7, 1), cy + R.pm(4)], b = [R.pm(6), cy + R.pm(5)], c = [rx * R.r(0.3, 0.7), cy + R.pm(6)];
    st += open(t.all([a, b, c]));
    const e = t(...c), f = t(c[0] + 5, c[1] + R.pm(4)), ang = Math.atan2(f[1] - e[1], f[0] - e[0]) / DEG;
    lv += leaf(e[0], e[1], { rot: ang + R.pm(24), len: R.r(18, 26), w: R.r(8, 11), seed: seed + 'g' + i, kind: 'basil' });
  }
  return line(st, '#1E2A08', 4.4, { opacity: 0.3, transform: 'translate(1 1.8)' }) + line(st, '#3F8F33', 4.4) + line(st, '#9BD65C', 3) + line(st, '#E6FBB8', 0.9, { opacity: 0.8, transform: 'translate(-.4 -.6)' }) + lv;
}
