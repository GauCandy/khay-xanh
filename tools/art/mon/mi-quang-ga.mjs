// Mì Quảng gà: tô vàng, sợi mì bản to vàng nghệ, gà om, trứng cút, đậu phộng, bánh tráng mè nướng dựng một bên.
import {
  svg, rng, at, along, tube, arcPts, blobPts, scatter, inset, crescent, closed, open, clip, body, lin, linU, rad, radU,
  el, line, g, circ, elli, dabs, LIGHT, DEG, inPoly,
  bowl, bowlShade, broth, quailEgg, leaf, coriander, lettuce,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const CX = 111, CY = 127, RB = 95, RI = RB * 0.86;

// ---------------------------------------------------------------- sợi mì Quảng: dẹt, bản to, mép rõ
const TONE = [
  { edge: '#A15C06', shade: '#DD9114', face: '#FFC932', sheen: '#FFE680', deep: '#F2AC1C', lit: '#FFF1B0' },
  { edge: '#A15C06', shade: '#E59C18', face: '#FFD54A', sheen: '#FFF0A8', deep: '#F8B925', lit: '#FFF7CC' },
  { edge: '#935105', shade: '#CF8210', face: '#F7B521', sheen: '#FFD75E', deep: '#E39A14', lit: '#FFE796' },
];
/** Lọn k sợi dẹt chạy theo guide; mỗi sợi lệch nhẹ để chỗ chồng chỗ hở. */
function ribbon(guide, { k = 2, w = 8.6, seed = 1, tone = 0, n = 6 } = {}) {
  const R = rng('mq' + seed), c = TONE[tone % 3], G = along(guide, n);
  const N = G.map((_, j) => { const a = G[Math.max(0, j - 1)], b = G[Math.min(n - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const m = R.r(0.38, 0.62), face = linU([[0, c.deep], [m - 0.24, c.face], [m, c.sheen], [m + 0.22, c.face], [1, c.deep]], ...G[0], ...G[n - 1]);
  const st = (d, stroke, w1, o = {}) => el(d, undefined, { stroke, 'stroke-width': w1, ...o });
  let s = '';
  for (let i = 0; i < k; i++) {
    const o = (i - (k - 1) / 2) * (w - 0.2);
    const d = open(G.map((p, j) => { const q = o + R.pm(1.3); return [p[0] + N[j][0] * q, p[1] + N[j][1] * q]; }));
    s += st(d, '#5E2C04', w + 1.4, { opacity: 0.26, transform: 'translate(1.4 2.3)' }) + st(d, c.edge, w + 0.9) + st(d, c.shade, w - 0.2) +
      st(d, c.lit, w - 1.7, { transform: 'translate(-.5 -.6)' }) + st(d, face, w - 2.9);
  }
  return s;
}

function noodles() {
  const Q = RI * 0.88, A = (x, y, r, a, b, ry = r) => arcPts(x, y, r, a, b, 7, ry);
  const P = at(CX, CY).all(blobPts(Q, Q * 0.98, { seed: 'mqb', n: 14, wob: 0.05 }));
  let s = '';
  // [guide, số sợi, tông, số điểm]; đầu sợi luôn giấu dưới rau, bánh, gà hoặc lọn phía trên
  const locks = [
    [A(112, 125, 26, 150, 356), 2, 2], // lòng giữa
    [A(CX + 2, CY + 4, 46, 196, 306), 2, 1], // vòng trên, trong
    [A(CX, CY, 62, 192, 292), 2, 0], // vòng trên, ngoài
    [[[138, 180], [150, 172], [166, 164], [180, 146], [182, 116]], 2, 2],
    [A(CX, CY - 1, 64, 188, -14), 2, 1, 8], // vòng dưới lớn ôm lòng tô
    [[[54, 128], [62, 150], [84, 164], [112, 166], [138, 172], [150, 160]], 3, 0],
    [[[47, 132], [51, 154], [64, 172], [80, 180], [95, 180]], 2, 2],
    [[[80, 140], [98, 138], [112, 150], [112, 168], [97, 181]], 2, 1], // thòng lọng giữa trứng và gà
    [[[126, 156], [124, 178], [140, 191], [162, 180], [172, 162], [166, 144]], 2, 0], // lọn gập bên phải
  ];
  locks.forEach(([gd, k, tone, n], i) => { s += ribbon(gd, { k, seed: 'k' + i, tone, n }); });
  return body(P, { fill: radU([[0, '#E79F1C'], [0.7, '#CC7F10'], [1, '#A8620A']], CX - 10, CY - 8, Q), sh: 0.4, shC: '#5E2C04', shD: [1.6, 2.8] }) + `<g fill="none" stroke-linecap="butt">${s}</g>`;
}

// ---------------------------------------------------------------- bánh tráng mè nướng
function cracker() {
  const R = rng('btr11'), X = 159, Y = 73;
  // mép tròn cong vênh
  const outer = arcPts(0, 0, 61.5, -190, 40, 21).map(([a, b], i) => { const k = 1 + 0.018 * Math.sin(i * 1.45) + R.pm(0.009); return [X + a * k, Y + b * k]; });
  // mép bẻ gãy, gấp khúc không đều
  const brk = [[199, 117], [186, 109], [177, 122], [156, 115], [150, 121], [131, 108], [128, 98], [113, 101], [109, 90]];
  const O = [...outer, ...brk], fx = (v) => v.map((q) => q.toFixed(1)).join(' ');
  const dOuter = open(outer), dB = brk.map((p) => 'L' + fx(p)).join('');
  const d = dOuter + dB + 'Z', dBrk = 'M' + fx(outer[outer.length - 1]) + dB + 'L' + fx(outer[0]);
  // bề dày: mặt dưới sẫm, ruột sáng
  let s = el(d, '#8E5217', { transform: 'translate(1.3 3.2)' }) + el(d, '#FFEFC6', { transform: 'translate(.6 1.8)' });
  s += el(d, linU([[0, '#FFF1CC'], [0.4, '#F8DA9C'], [0.75, '#ECBB6A'], [1, '#D39343']], 114, 24, 204, 122));
  // bong bóng phồng, to nhỏ chen nhau
  const spots = [], inner = inset(O, 2.5);
  for (const [n, r0, r9] of [[8, 7.6, 10.4], [18, 4.6, 6.8], [46, 2.2, 3.8]]) {
    let got = 0;
    for (let i = 0; i < 1500 && got < n; i++) {
      const x = R.r(94, 222), y = R.r(10, 126), r = R.r(r0, r9);
      if (!inPoly(inner, x, y) || spots.some((p) => Math.hypot(p[0] - x, p[1] - y) < (p[2] + r) * 0.95)) continue;
      spots.push([x, y, r]); got++;
    }
  }
  const dome = rad([[0, '#FFFBEA'], [0.45, '#FCE7B6'], [0.82, '#EFC47C'], [1, '#D99C4C']], [0.36, 0.32, 0.72]);
  const toast = rad([[0, '#A25A1B', 0.62], [0.5, '#B56F28', 0.42], [1, '#C98A3E', 0]], [0.5, 0.5, 0.5]);
  let t = '', ts = '', tm = '', lo = [], mi = [], hi = [];
  for (const [x, y, r] of spots) {
    if (r < 4) { lo.push([x + 0.6, y + 0.9]); mi.push([x, y]); hi.push([x - 0.8, y - 0.9]); continue; }
    const a = R.r(0, 180), q = r * R.r(0.78, 0.95);
    ts += circ(x + r * 0.12, y + r * 0.2, (r + q) * 0.52); t += elli(x, y, r, q, undefined, a);
    if (R.chance(0.5)) tm += elli(x + r * R.r(0.05, 0.4), y + r * R.r(0.1, 0.42), r * R.r(0.62, 0.9), q * R.r(0.42, 0.66), undefined, R.r(100, 170));
    hi.push([x - r * 0.42, y - r * 0.42, r * 0.22, -r * 0.14]);
  }
  t = dabs(lo, '#9A5A1C', 5, { opacity: 0.36 }) + dabs(mi, '#FAE0A6', 4.7) + g(ts, { fill: '#9A5A1C', opacity: 0.38 }) + g(t, { fill: dome }) + g(tm, { fill: toast });
  // sém than ở vài vùng
  const burn = rad([[0, '#8A4212', 0.55], [0.5, '#A55A1C', 0.32], [1, '#B8691F', 0]], [0.5, 0.5, 0.5]);
  for (const [a, b, r1, r2, rot] of [[196, 44, 22, 13, 48], [122, 56, 17, 10, -50], [164, 98, 20, 10, 8], [206, 92, 9, 19, 8], [150, 20, 17, 7, -4]]) t += elli(a, b, r1, r2, burn, rot);
  t += dabs(hi, '#FFFFF6', 1.5, { opacity: 0.85 });
  // mè đen, mè trắng
  const bl = [], wh = [];
  scatter(inset(O, 3), 58, R, 6).forEach(([x, y], i) => { const a = R() * 6.28, L = 1.6; (i % 5 < 3 ? bl : wh).push([x, y, Math.cos(a) * L, Math.sin(a) * L]); });
  t += dabs([...bl, ...wh], '#6A330A', 2.1, { opacity: 0.4, transform: 'translate(.6 .9)' }) + dabs(bl, '#2E1B12', 1.9) + dabs(wh, '#FFFBEC', 2);
  // vết nứt chạy từ chỗ gãy
  t += line('M156 115l3-9 -3-7 4-8', '#8E5217', 1.3, { opacity: 0.7 }) + line('M157 115.4l3-9 -3-7 4-8', '#FFF6DC', 0.7, { opacity: 0.8 });
  s += clip(d, t);
  s += line(dOuter, '#B06A22', 2, { opacity: 0.7 }) + line(dOuter, '#FFF3CF', 1.1, { opacity: 0.9, transform: 'translate(.8 1.2)' });
  s += line(dBrk, '#C98A3E', 2.6, { 'stroke-linejoin': 'miter', opacity: 0.6, transform: 'translate(-.3 -.8)' }) + line(dBrk, '#FFF9E4', 1.8, { 'stroke-linejoin': 'miter' });
  // bóng đổ của bánh lên tô và lên mì
  const drop = (dx, dy, o) => el(d, '#4A2203', { opacity: o, transform: `translate(${dx} ${dy})` });
  const under = clip(closed(arcPts(CX, CY, RB - 0.5, 0, 345, 18)), drop(1, 5, 0.24) + drop(2, 9, 0.18) + drop(3, 14, 0.13));
  return { under, over: s };
}

// ---------------------------------------------------------------- gà om nghệ
const SKIN = ['#FFC058', '#E58A26', '#B95A10', '#7E3407'];
function drumstick(x, y, rot, s = 1) {
  const R = rng('dui'), t = at(x, y, rot, s);
  let o = '';
  const B = t.all([[18, -3.6], [30, -2.9], [38, -3], [41.5, -6.6], [46, -6.8], [48.4, -3.2], [47, 0], [48.6, 3.4], [45.6, 6.8], [41, 6.2], [38, 3], [30, 3.2], [18, 3.8]]);
  o += body(B, { fill: lin(['#FFF9E8', '#F3DDB4', '#C99A5C']), lo: '#8A5520', loW: 2.4 * s, hi: '#FFFFFF', hiW: 1.4 * s, hiE: 0.7, sh: 0.38 });
  const P = t.all([[-31, 1], [-29, -11], [-20, -18.4], [-7, -19.4], [6, -15], [16, -8.6], [24, -5.8], [28.6, -5], [30, 0], [28.4, 5.2], [23, 6.6], [14, 10], [3, 15.4], [-10, 18.6], [-22, 15.8], [-29, 9.4]]), d = closed(P);
  o += body(P, { fill: radU([[0, SKIN[0]], [0.38, SKIN[1]], [0.75, SKIN[2]], [1, SKIN[3]]], ...t(-12, -6 / 1), 42 * s), sh: 0.42, shD: [2, 3.6], lo: '#5A2003', loW: 7 * s, loO: 0.5 });
  let q = '';
  // da nhăn ở cổ đùi, lỗ chân lông, mỡ nghệ
  q += line([18, 21.5, 25].map((u) => open(t.all([[u, -8], [u + 1.6, 0], [u, 8]]))).join(''), '#7E3407', 1 * s, { opacity: 0.5 }) + line([19.3, 22.8, 26.2].map((u) => open(t.all([[u, -7], [u + 1.6, 0], [u, 6]]))).join(''), '#FFD07A', 0.8 * s, { opacity: 0.7 });
  q += line(open(t.all([[-24, 9], [-10, 11], [4, 8], [16, 3]])), '#8A3C08', 1.6 * s, { opacity: 0.35 }) + line(open(t.all([[-24, 7.4], [-10, 9.2], [4, 6.2], [15, 1.6]])), '#FFC66A', 1.1 * s, { opacity: 0.55 });
  q += dabs(scatter(P, 26, R, 4.4), '#8A3C08', 1.2 * s, { opacity: 0.38 }) + dabs(scatter(inset(P, 4), 16, R, 5), '#FFDD8C', 1.3 * s, { opacity: 0.85 });
  o += clip(d, q);
  // bóng mỡ
  o += el(closed(t.all(tube(along([[-24, -7], [-17, -13], [-6, -14.4], [4, -11]], 7), (u) => 2.5 * Math.sin(Math.PI * (0.1 + 0.8 * u))))), '#FFF8E0', { opacity: 0.92 });
  o += el(closed(t.all(tube(along([[9, -8.4], [14, -6]], 4), (u) => 1.3 * Math.sin(Math.PI * (0.15 + 0.7 * u))))), '#FFF8E0', { opacity: 0.85 });
  return o + el(crescent(P, { dir: LO, w: 2.2 * s, e: 1.6 * s, cut: 0.4 }), '#FFB24A', { opacity: 0.6 });
}
/** Miếng gà chặt: da vàng phía trên, mặt cắt thịt trắng ngà có thớ, khoanh xương. */
function chunk(x, y, rot, s, seed, bone = true) {
  const R = rng('ck' + seed), t = at(x, y, rot, s), j = () => R.pm(0.9);
  const P = t.all([[-18, -4], [-14, -11], [-4, -14], [8, -13], [16, -8], [19, 1], [16, 9], [6, 13], [-6, 13.4], [-15, 9]].map(([a, b]) => [a + j(), b + j()])), d = closed(P);
  let o = body(P, { fill: linU([[0, SKIN[0]], [0.45, SKIN[1]], [1, SKIN[3]]], x - 10 * s, y - 14 * s, x + 12 * s, y + 14 * s), sh: 0.4, shD: [1.6, 2.8] });
  const F = t.all([[-15.6, 1], [-8, -1.6], [2, -1], [11, -2.6], [17.4, 1], [15, 8], [6, 11.6], [-6, 12], [-14, 7.6]]), f = closed(F);
  let q = el(f, linU([[0, '#FFF1CF'], [0.6, '#F2CE92'], [1, '#CF954E']], x - 6 * s, y - 6 * s, x + 8 * s, y + 13 * s));
  const fib = [];
  for (let i = 0; i < 11; i++) { const u = R.r(-13, 14), v = R.r(1, 10), a = 0.25 + R.pm(0.35), L = R.r(3, 6), p = t(u, v), e = t(u + Math.cos(a) * L, v + Math.sin(a) * L * 0.6); fib.push([...p, e[0] - p[0], e[1] - p[1]]); }
  q += clip(f, dabs(fib, '#B87734', 0.9 * s, { opacity: 0.5 }) + dabs(fib.map(([a, b, c, e]) => [a - 0.6, b - 1, c, e]), '#FFFBEA', 0.8 * s, { opacity: 0.7 }));
  q += line(open(F.slice(0, 5)), '#8A3C08', 1.1 * s, { opacity: 0.5 });
  if (bone) { const b = t(4, 5); q += elli(...b, 4.6 * s, 3.7 * s, '#A9672C', rot) + elli(b[0] - 0.2, b[1] - 0.3, 3.9 * s, 3 * s, '#FFF8E6', rot) + elli(...b, 2 * s, 1.5 * s, '#A4482A', rot); }
  o += clip(d, q);
  o += el(closed(t.all(tube(along([[-12, -7.6], [-5, -10.6], [5, -10]], 5), (u) => 1.7 * Math.sin(Math.PI * (0.12 + 0.76 * u))))), '#FFF8E0', { opacity: 0.9 });
  return o;
}

/** Đậu phộng rang: hạt nửa và vụn giã dập. */
function nuts(list, seed) {
  const R = rng('nut' + seed), pale = [], red = [], bits = [], gr = [];
  list.forEach(([x, y], i) => {
    const a = R() * 6.28, dx = Math.cos(a) * 2.6, dy = Math.sin(a) * 2.6;
    if (i % 5 < 3) { (i % 7 === 1 ? red : pale).push([x - dx / 2, y - dy / 2, dx, dy]); if (i % 7 !== 1) gr.push([x - dx * 0.75, y - dy * 0.75, dx * 1.5, dy * 1.5]); } else bits.push([x, y, dx * 0.28, dy * 0.28]);
  });
  const all = [...pale, ...red], up = (q) => q.map(([x, y, dx, dy]) => [x - 0.9, y - 1, dx * 0.7, dy * 0.7]);
  return dabs(all, '#3A1A08', 6, { opacity: 0.36, transform: 'translate(1 1.7)' }) + dabs(bits, '#3A1A08', 3.9, { opacity: 0.36, transform: 'translate(.8 1.4)' }) +
    dabs(pale, '#A8682A', 5.9) + dabs(bits, '#B0702E', 3.8) + dabs(red, '#8A4318', 5.9) + dabs(pale, '#F8DB9C', 4.8) + dabs(bits, '#FBE3AE', 2.7) + dabs(red, '#D08A4C', 4.7) +
    dabs(gr, '#B87C38', 0.7, { opacity: 0.8 }) + dabs(up(pale), '#FFF8E0', 1.3, { opacity: 0.9 }) + dabs(up(red), '#FFDDB0', 1.3, { opacity: 0.9 });
}
/** Hành lá xắt khoanh. */
function rings(list, seed) {
  const R = rng('hl' + seed), P = list.map(([x, y]) => { const a = R() * 6.28; return [x, y, Math.cos(a) * 1.1, Math.sin(a) * 1.1]; });
  return dabs(P, '#22300A', 6.2, { opacity: 0.32, transform: 'translate(.8 1.5)' }) + dabs(P, '#2C9A3A', 6) + dabs(P.map(([x, y, a, b]) => [x - 0.4, y - 0.5, a, b]), '#6CC23E', 4.6) + dabs(P, '#D9F3A6', 3.2) + dabs(P, '#3F8F33', 1.3);
}

export default () => {
  const c = cracker();
  const herbs = lettuce(43, 118, { rot: -108, w: 60, h: 38, seed: 4 }) +
    leaf(70, 106, { rot: -108, len: 34, w: 19, seed: 7, kind: 'perilla' }) + leaf(72, 109, { rot: -156, len: 32, w: 18, seed: 2 });
  // trứng cút cắt đôi: một nửa quả dùng lại ba lần
  const egg = `<g id="egg">${quailEgg(0, 0, { r: 12.6, rot: -20, half: true, seed: 1 })}</g>`;
  const eggAt = (x, y, r, first) => (first ? `<g transform="translate(${x} ${y})">${egg}</g>` : `<use href="#egg" transform="translate(${x} ${y})rotate(${r})"/>`);
  const out = svg([
    bowl(CX, CY, RB, { kind: 'yellow' }),
    broth(CX, CY, RI, { kind: 'miTom', seed: 3, drops: 0 }),
    dabs([[74, 199], [83, 203], [94, 204.5], [103, 207], [116, 205.5], [127, 206], [139, 202], [88, 199.5], [110, 203], [150, 197.5], [66, 192]], '#FFD07A', 2.6, { opacity: 0.75 }) + dabs([[78, 200], [99, 204], [121, 207.5], [133, 203.5], [145, 200]], '#FFE3A6', 1.5, { opacity: 0.9 }),
    noodles(),
    bowlShade(CX, CY, RI, { o: 0.5 }),
    herbs,
    coriander(99, 108, { rot: -110, s: 0.86, seed: 3, leaves: 4 }),
    c.under,
    c.over,
    chunk(103, 118, -14, 1.02, 2),
    chunk(166, 137, 24, 0.95, 5, false),
    drumstick(131, 147, 26, 1.04),
    eggAt(73, 160, 0, true),
    eggAt(96, 179, 36),
    eggAt(76, 132, 52),
    nuts([[118, 133], [142, 141], [109, 152], [128, 145], [131, 168], [152, 172], [121, 170], [160, 157], [92, 146], [138, 183], [171, 148], [146, 156], [110, 166], [165, 170], [97, 157], [150, 184], [112, 141]], 2),
    rings([[122, 125], [133, 154], [115, 159], [157, 130], [142, 175], [90, 118], [176, 158], [84, 146], [116, 186]], 4),
  ], { shadow: { cx: CX, cy: CY, r: RB } });
  const round = ' stroke-linecap="round" stroke-linejoin="round"';
  // clipPath dùng lại path đã có trong defs cho nhẹ
  const ids = new Map([...out.matchAll(/<path id="(\w+)" d="([^"]+)"\/>/g)].map((m) => [m[2], m[1]]));
  return out.replace(/(<clipPath id="\w+">)<path d="([^"]+)"\/>/g, (m, a, d) => (ids.has(d) ? `${a}<use href="#${ids.get(d)}"/>` : m)).replaceAll(round, '').replace('<svg ', `<svg${round} `);
};
