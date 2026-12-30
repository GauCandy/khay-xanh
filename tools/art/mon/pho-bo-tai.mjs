// Phở bò tái: quạt thịt bò tái hồng trên bánh phở, nước dùng trong, hành ngò, chanh ớt gác vành tô.
import {
  svg, rng, at, closed, open, linU, clip, el, line, circ, dabs, scatter, arcPts, body, lerp, g, LIGHT,
  bowl, bowlShade, BOWL_INNER, broth, noodleStrand, coriander, corianderLeaf, chilliSlice, limeWedge,
} from '../kit.mjs';

const CX = 120, CY = 118, RO = 104, RI = RO * BOWL_INNER;

const TONES = [
  ['#FFC9C2', '#F28A8A', '#D34E5C'],
  ['#FFB9B1', '#E87078', '#C23C4E'],
  ['#FFD3CC', '#F59C9A', '#DB5E68'],
];
/** Lát bò tái mỏng: gốc ở (x,y), xoè ra theo rot; mép lượn chín xám nhẹ, lòng hồng, thớ thịt mảnh và một dải mỡ. */
function rareBeef(x, y, { rot, len = 80, b = 22, seed = 1, tone = 0, bend = 3 }) {
  const R = rng('tai' + seed), t = at(x, y, rot);
  const mid = (u) => bend * Math.sin(Math.PI * u);
  const prof = [[0.05, 0.4], [0.32, 0.76], [0.57, 0.9], [0.7, 1.03], [0.83, 0.93], [0.94, 0.68]];
  const edge = (k0) => prof.map(([u, k], i) => [u * len + R.pm(1), mid(u) + k0 * b * (k + (i > 1 ? (i % 2 ? -0.04 : 0.05) : 0) + R.pm(0.05))]);
  const P = t.all([...edge(-1), [len * 1.01, mid(1) - b * 0.26], [len * R.r(0.95, 0.98), mid(1) + b * 0.06], [len, mid(1) + b * 0.36], ...edge(1).reverse()]), d = closed(P);
  const a = t(len * 0.6, -b), z = t(len * 0.6, b), c = TONES[tone % 3];
  const lit = (a[0] - z[0]) * LIGHT[0] + (a[1] - z[1]) * LIGHT[1] > 0, [p, q] = lit ? [a, z] : [z, a], sg = lit ? -1 : 1;

  let grain = '';
  for (let i = 0; i < 5; i++) {
    const u = lerp(0.38, 0.93, (i + 0.5) / 5) + R.pm(0.03), cv = R.r(3, 6), c0 = R.pm(0.42), h = R.r(0.28, 0.5), k0 = c0 - h, k1 = c0 + h;
    grain += open(t.all([0, 0.5, 1].map((k) => [u * len + cv * Math.sin(Math.PI * k), mid(u) + b * lerp(k0, k1, k)])));
  }
  const s0 = R.r(-0.25, 0.3);
  const fat = open(t.all([[len * 0.3, b * s0], [len * 0.5, b * (s0 + 0.2)], [len * 0.68, b * (s0 - 0.12)], [len * 0.84, b * (s0 + 0.14)], [len * 1.02, b * (s0 - 0.05)]]));
  const band = (k0, k1) => closed(t.all([[len * 0.14, b * k0 * 0.5], [len * 0.6, b * k0], [len * 0.97, b * (k0 + k1) / 2], [len * 0.6, b * k1]]));
  return body(P, { fill: linU([[0, c[0]], [0.5, c[1]], [1, c[2]]], ...p, ...q), sh: 0.34, shC: '#5A1810', shD: [1.4, 2.3] }) +
    clip(d,
      el(band(sg * 0.66, sg * 0.3), '#FFFFFF', { opacity: 0.3 }) + el(band(-sg * 0.62, -sg * 0.22), '#A82A3C', { opacity: 0.16 }) +
      line(grain, '#FFE6E0', 1, { opacity: 0.5 }) + line(fat, '#FFF6F0', 2, { opacity: 0.9 }) +
      line(d, '#A98471', 5, { opacity: 0.5 }) + line(d, '#DDB8A2', 2.2, { opacity: 0.9 }) +
      line(d, '#7A2A28', 3.4, { opacity: 0.28, transform: 'translate(-.8 -1.1)' }) + line(d, '#FFFAF5', 1.7, { opacity: 0.92, transform: 'translate(.7 1)' }));
}

/** Lát hành tây trần: các lớp cung mảnh lồng nhau, trong mờ. */
function onion(list) {
  let d = '';
  for (const [x, y, r, span, rot, n = 3] of list) for (let i = 0; i < n; i++) d += open(at(x, y, rot).all(arcPts(0, 0, r - i * 3.5, -90 - span + i * 5, -90 + span - i * 9, 5, (r - i * 3.5) * 0.84)));
  return line(d, '#4A2A08', 2.6, { opacity: 0.28, transform: 'translate(.9 1.6)' }) + line(d, '#BCC080', 2.9) + line(d, '#F8FBE6', 2) + line(d, '#FFFFFF', 0.7, { transform: 'translate(-.3 -.4)' });
}

const f1 = (v) => Math.round(v * 10) / 10;
/** Hành lá xắt khoanh, path cung tròn cho nhẹ file. */
function rings(cx, cy, rx, ry, n, size, gap, seed) {
  const R = rng('hanh' + seed); let dk = '', md = ''; const hi = [], hole = [];
  for (const [x, y] of scatter(arcPts(cx, cy, rx, 0, 330, 12, ry), n, R, gap)) {
    const q = f1(size * R.r(0.75, 1.25)), v = f1(q * R.r(0.72, 0.95)), a = R.i(0, 170), p = at(x, y, a)(-q, 0), e = at(0, 0, a)(2 * q, 0);
    const d = `M${f1(p[0])} ${f1(p[1])}a${q} ${v} ${a} 1 0 ${f1(e[0])} ${f1(e[1])}a${q} ${v} ${a} 1 0 ${f1(-e[0])} ${f1(-e[1])}z`;
    R.chance(0.6) ? (dk += d) : (md += d); hole.push([x, y]); hi.push([x - q * 0.6, y - q * 0.6]);
  }
  const w = f1(size * 0.72);
  const sh = { opacity: 0.32, transform: 'translate(.8 1.3)' };
  return line(dk, '#22300A', w, sh) + line(md, '#22300A', w, sh) + line(dk, '#279338', w, { fill: '#C6EB92' }) + line(md, '#6CC23E', w, { fill: '#E3F7B9' }) +
    dabs(hole, '#4E9A3A', f1(size * 0.42), { opacity: 0.55 }) + dabs(hi, '#F0FFD0', 0.8, { opacity: 0.9 });
}

/** Váng mỡ: gộp vào hai path. */
function fat(n, seed) {
  const R = rng('vang' + seed); let d = ''; const hi = [];
  for (const [x, y] of scatter(arcPts(CX, CY, RI * 0.93, 0, 330, 12), n, R, 6)) {
    const q = f1(R.chance(0.3) ? R.r(2.8, 4.4) : R.r(1.1, 2.2));
    d += `M${f1(x - q)} ${f1(y)}a${q} ${q} 0 1 0 ${f1(2 * q)} 0a${q} ${q} 0 1 0 ${f1(-2 * q)} 0z`; hi.push([x - q * 0.35, y - q * 0.4]);
  }
  return el(d, '#FFE9A8', { 'fill-opacity': 0.5, stroke: '#FFF6D8', 'stroke-width': 0.6 }) + dabs(hi, '#FFFFFF', 0.9, { opacity: 0.85 });
}

export default () => {
  const inner = closed(arcPts(CX, CY, RI, 0, 345, 24));
  const N = (guide, seed, k = 3, w = 6) => noodleStrand(guide, { kind: 'pho', seed: 'pbt' + seed, k, w, sh: 0.3 });

  // bánh phở chìm dưới nước
  const sunk = g(
    N([[72, 98], [70, 68], [98, 52], [130, 55], [151, 76], [148, 102]], 'c', 3) +
    N([[128, 74], [156, 58], [182, 76], [190, 104], [174, 126]], 'h', 3), { opacity: 0.9 });

  // bánh phở nổi: các lọn chui ra từ dưới quạt thịt
  const top =
    N([[84, 110], [54, 110], [46, 138], [66, 166], [100, 181], [130, 178]], 'd', 4) +
    N([[160, 118], [190, 122], [188, 146], [160, 170], [118, 184], [82, 178], [60, 150], [84, 128]], 'e', 4) +
    N([[70, 128], [64, 146], [86, 164], [126, 167], [160, 154], [166, 134]], 'f', 3);

  const F = [119, 151];
  const fan = [
    { rot: -12, len: 70, b: 18, tone: 1, bend: -3 },
    { rot: -36, len: 78, b: 20.5, tone: 0, bend: 3 },
    { rot: -62, len: 84, b: 22, tone: 2, bend: -3 },
    { rot: -89, len: 87, b: 22.5, tone: 1, bend: 3 },
    { rot: -116, len: 85, b: 22, tone: 0, bend: -3 },
    { rot: -142, len: 79, b: 21, tone: 1, bend: 3 },
    { rot: -167, len: 70, b: 18.5, tone: 2, bend: -3 },
  ].map((o, i) => rareBeef(...F, { ...o, seed: i + 3 })).join('');

  return svg([
    bowl(CX, CY, RO, { kind: 'white' }),
    broth(CX, CY, RI, { kind: 'pho', seed: 5, drops: 0 }),
    clip(inner, sunk + circ(CX, CY, RI, '#F2B544', { opacity: 0.38 }) + fat(22, 3) + top),
    rings(CX, 49, 50, 11, 6, 2.6, 10, 12),
    fan,
    onion([[97, 151, 17, 62, -52], [150, 150, 16, 58, 44, 2], [121, 166, 17, 54, 186, 2]]),
    rings(121, 156, 31, 16, 19, 3.1, 5.8, 4),
    coriander(101, 164, { rot: -36, s: 1.08, seed: 4, leaves: 5 }),
    corianderLeaf(138, 166, { rot: 24, s: 1, tone: 1 }),
    bowlShade(CX, CY, RI, { o: 0.34 }),
    limeWedge(187, 182, { rot: -44, s: 1.18 }),
    chilliSlice(155, 184, { r: 6.4, rot: 20, seed: 1 }),
    chilliSlice(170, 168, { r: 5.8, rot: -30, seed: 2 }),
  ], { shadow: { cx: CX, cy: CY, r: RO } });
};
