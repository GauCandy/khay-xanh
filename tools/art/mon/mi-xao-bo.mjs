// Mì xào bò rau cải: dĩa men đen, mì trứng xào óng dầu hào, bò lát, cải ngọt, cà rốt tỉa, hành tây.
import {
  svg, rng, at, blobPts, closed, open, lin, linU, rad, radU, el, circ, elli, dabs, crescent, tube, along, arcPts, body, lerp, num, LIGHT, DEG, TAU,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const CX = 120, CY = 117;
let clips = 0;
/** Cắt theo d; clipPath nằm trong thân tranh để d trùng được gộp thành <use>. */
const clip = (d, content) => { const id = `m${++clips}`; return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${content}</g>`; };
/** Nét gọn: đầu tròn và fill none lấy từ thẻ <g> bọc ngoài cùng nên không lặp thuộc tính. */
const line = (d, c, w, o = {}) => `<path stroke="${c}" stroke-width="${num(w)}"${Object.entries(o).map(([k, v]) => ` ${k}="${typeof v === 'number' ? num(v) : v}"`).join('')} d="${d}"/>`;

// ------------------------------------------------------------ dĩa men đen ánh xanh
function darkPlate(cx, cy, r) {
  const ring = (q, a0, a1) => open(arcPts(cx, cy, r * q, a0, a1, 6));
  return circ(cx, cy, r, lin(['#66736B', '#38433D', '#1B2420'])) +
    `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r - 1)}" fill="none" stroke="${lin(['#B9C6BC', '#5A675F', '#0F1613'])}" stroke-width="2"/>` +
    circ(cx, cy, r * 0.89, lin(['#0D1411', '#2A342F', '#5B6A61'])) +
    circ(cx + 0.6, cy + 1, r * 0.865, rad(['#3A463F', '#28312C', '#1A221E'], [0.42, 0.4, 0.62])) +
    line(ring(0.945, 196, 244), '#F2FBF2', 3, { opacity: 0.6 }) + line(ring(0.945, 251, 258), '#F2FBF2', 3, { opacity: 0.6 }) +
    line(ring(0.945, 24, 62), '#DDEBDD', 1.6, { opacity: 0.3 });
}

// ------------------------------------------------------------ mì trứng
const TONE = {
  deep: { dk: '#8A4708', sh: '#C97A14', b: '#E39A22', hi: '#FFD777' },
  mid: { dk: '#A35A0A', sh: '#E79A1E', b: '#FBBC36', hi: '#FFEBA6' },
  top: { dk: '#AE650D', sh: '#F2AB2A', b: '#FFCD4C', hi: '#FFF7CF' },
};
/** Một lọn k sợi tròn chạy dọc guide, xoè nhẹ ở hai đầu. */
function lock(guide, { k = 5, w = 3.9, tone = 'mid', seed = 1, sh = 0.34, fan = 0.35, n = 6 } = {}) {
  const R = rng('lk' + seed), c = TONE[tone], G = along(guide, n);
  let d = '';
  const J = Array.from({ length: k }, () => [R.pm(0.9), R.pm(0.9), R.r(0, 0.1), R.r(0, 0.1)]);
  for (let i = 0; i < k; i++) {
    const o = (i - (k - 1) / 2) * (w + 0.25);
    d += open(G.map((p, j) => {
      const a = G[Math.max(0, j - 1)], b = G[Math.min(n - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = j / (n - 1);
      const oo = o * (1 + fan * (2 * u - 1) ** 2) + lerp(J[i][0], J[i][1], u) * 0.7;
      const e = j === 0 ? -J[i][2] * 40 : j === n - 1 ? J[i][3] * 40 : 0;
      return [p[0] - (dy / l) * oo + (dx / l) * e, p[1] + (dx / l) * oo + (dy / l) * e];
    }));
  }
  const up = (q) => ({ transform: `translate(${num(-w * q)} ${num(-w * q * 1.25)})` });
  return line(d, '#4A2203', w + 1.6, { opacity: sh, transform: 'translate(1.3 2.3)' }) + line(d, c.dk, w + 1) + (tone === 'top' ? line(d, c.sh, w) : '') + line(d, c.b, w * (tone === 'top' ? 0.62 : 0.78), up(0.11)) +
    line(d, c.hi, w * 0.24, { ...up(0.2), opacity: 0.95, 'stroke-dasharray': `${R.i(9, 15)} ${R.i(5, 8)} ${R.i(4, 7)} ${R.i(9, 14)}` });
}
const ell = (x, y, rx, ry, rot, a0, a1, n = 5) => at(x, y, rot).all(arcPts(0, 0, rx, a0, a1, n, ry));

// ------------------------------------------------------------ cải ngọt: cọng trắng xanh, phiến lá xanh bóng
function choy(x, y, { rot = 0, len = 80, w = 34, stem = 0.4, sw = 6, bend = 8, seed = 1 } = {}) {
  const R = rng('ch' + seed), t = at(x, y, rot);
  const mid = along(t.all([[0, 0], [len * 0.35, bend * 0.75], [len * 0.7, bend * 0.6], [len, -bend * 0.6]]), 25);
  const m = (u, v) => { const i = Math.min(23, Math.max(0, Math.floor(u * 24))), f = u * 24 - i, a = mid[i], b = mid[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx * f - (dy / l) * v, a[1] + dy * f + (dx / l) * v]; };
  const prof = (q) => (w / 2) * Math.sin(Math.PI * q ** 0.8) ** 0.62;
  const N = 9, A = [], B = [], s0 = stem * 0.86;
  for (let i = 0; i <= N; i++) {
    const q = i / N, u = lerp(s0, 1, q), z = i && i < N ? (i % 2 ? 1.5 : -1.2) : 0;
    A.push(m(u, -prof(q) - z + R.pm(0.7)));
    if (i && i < N) B.unshift(m(u, prof(q) + (i % 2 ? -1.1 : 1.5) + R.pm(0.7)));
  }
  const P = [...A, ...B], d = closed(P);
  const pB = m(stem, 0), pT = m(1, 0);
  let vein = '', gl = '';
  [0.2, 0.38, 0.56, 0.73].forEach((q) => { for (const k of [-1, 1]) { const f = (e, v) => m(Math.min(0.99, lerp(s0, 1, q + e)), k * prof(Math.min(0.97, q + e)) * v); vein += open([m(lerp(s0, 1, q), 0), f(0.07, 0.42), f(0.17, 0.84)]); } });
  for (const q of [0.3, 0.48, 0.65]) { const f = (e, v) => m(lerp(s0, 1, q + e), prof(q + e) * v); gl += open([f(0.02, -0.34), f(0.07, -0.55), f(0.11, -0.74)]); }
  const half = closed([m(s0, 0), m(lerp(s0, 1, 0.5), 0), m(1, 0), m(0.93, w * 0.62), m(lerp(s0, 1, 0.5), w * 0.75), m(s0, w * 0.4)], 0.12);
  const leafS = body(P, { fill: linU([[0, '#8FD64A'], [0.35, '#43AE3B'], [1, '#167A35']], ...pB, ...pT), sh: 0.36, shC: '#2A1D04', shD: [1.6, 2.7] }) +
    clip(d, el(half, '#0C5A2C', { opacity: 0.3 })) + line(vein, '#0D5A2A', 1.5, { opacity: 0.3, transform: 'translate(.7 1)' }) + line(vein, '#C9F28C', 1, { opacity: 0.8 }) +
    line(gl, '#F4FFDC', 2.2, { opacity: 0.55 }) + el(crescent(P, { w: 2, e: 0.9, cut: 0.35 }), '#E4FFB4', { opacity: 0.65 });
  const Us = [0, 0.1, 0.22, 0.34, 0.46, 0.6, 0.76, 0.92].map((q) => q * (stem < 0.3 ? 1 : 1));
  const S = tube(Us.map((u) => m(u, 0)), (q) => (Us[Math.round(q * 7)] <= stem ? lerp(sw, sw * 0.62, Us[Math.round(q * 7)] / stem) : lerp(sw * 0.5, 0.5, ((Us[Math.round(q * 7)] - stem) / (0.92 - stem)) ** 0.7)));
  const rib = [-0.42, 0.05, 0.5].map((k) => open([m(0.03, sw * k), m(stem * 0.5, sw * k * 0.85), m(stem * 0.95, sw * k * 0.45)])).join('');
  return leafS + body(S, { fill: linU([[0, '#FFFFF0'], [0.32, '#EEF8C9'], [0.62, '#C4E98A'], [1, '#A9E06A']], ...m(0, 0), ...m(0.92, 0)), soft: false, sh: 0.4, shC: '#1E2A08', shD: [1, 1.9], lo: '#5E9A34', loW: sw * 0.55, loO: 0.5 }) +
    line(rib, '#8FBF5A', 0.8, { opacity: 0.55 }) + line(open([m(0.05, -sw * 0.5), m(stem * 0.55, -sw * 0.42), m(stem, -sw * 0.24)]), '#FFFFFF', 1.5, { opacity: 0.9 });
}

// ------------------------------------------------------------ bò lát xào dầu hào: mép xém, thớ thịt, cong mép
function beef(x, y, { rot = 0, w = 46, h = 28, seed = 1, curl = 1 } = {}) {
  const R = rng('bf' + seed), t = at(x, y, rot), a = w / 2, b = h / 2;
  const P = t.all([[-a, b * 0.1], [-a * 0.82, -b * 0.7], [-a * 0.35, -b * 0.92], [a * 0.1, -b * 0.78], [a * 0.5, -b], [a * 0.92, -b * 0.55], [a, b * 0.12], [a * 0.72, b * 0.72], [a * 0.25, b * 0.8], [-a * 0.2, b], [-a * 0.7, b * 0.74]].map(([p, q]) => [p + R.pm(w * 0.045), q + R.pm(h * 0.07)]));
  const d = closed(P);
  let g1 = '', g2 = '';
  for (let i = 0; i < 6; i++) {
    const v = lerp(-b * 0.74, b * 0.74, i / 5) + R.pm(1), p = -a * R.r(0.35, 0.95), q = a * R.r(0.3, 0.9), z = R.r(1, 2.6);
    const o = open(t.all([[p, v], [lerp(p, q, 0.35), v - z], [lerp(p, q, 0.7), v + z * 0.7], [q, v - z * 0.2]]));
    if (i % 2) g1 += o; else g2 += o;
  }
  // mép thịt cuộn lên
  const F = t.all([[-a * 0.95, b * 0.32], [-a * 0.45, b * 0.36], [a * 0.05, b * 0.22], [a * 0.5, b * 0.3], [a * 0.82, b * 0.5], [a * 0.42, b * 0.95], [-a * 0.15, b * 1.12], [-a * 0.68, b * 0.86]]);
  const gloss = open(t.all([[-a * 0.62, -b * 0.42], [-a * 0.3, -b * 0.6], [a * 0.02, -b * 0.5]])) + open(t.all([[a * 0.2, -b * 0.52], [a * 0.36, -b * 0.6]]));
  let s = body(P, { fill: lin(['#DB935A', '#AC5C35', '#6B2C16']), sh: 0.42, shC: '#331204', shD: [1.6, 2.7] }) +
    clip(d, line(d, '#54200C', 3.4, { opacity: 0.5 }) + line(g2, '#5A2410', 1.5, { opacity: 0.55 }) + line(g1, '#EDB886', 1.3, { opacity: 0.75 })) +
    el(crescent(P, { w: 2, e: 0.8, cut: 0.25 }), '#FFDDB0', { opacity: 0.8 });
  if (curl) s += clip(d, el(closed(F), '#2E0F05', { opacity: 0.4, transform: 'translate(-.8 -1.6)' })) + body(F, { fill: lin(['#E8A66C', '#B9683D', '#78361B']), sh: 0, hi: '#FFE2B8', hiW: 1.7, hiE: 0.6, hiO: 0.85 });
  return s + line(gloss, '#FFF4DE', 1.9, { opacity: 0.8 });
}

// ------------------------------------------------------------ cà rốt tỉa hoa, có bề dày
function carrot(x, y, { r = 11, rot = 0, sq = 0.86, tilt = 0 } = {}) {
  const T = at(x, y, tilt, 1, 1), pt = (a, k) => { const q = (a + rot) * DEG; return T(Math.cos(q) * r * k, Math.sin(q) * r * k * sq); };
  const P = Array.from({ length: 20 }, (_, i) => pt((i / 20) * 360 + [0, 4, 0, -4][i % 4], [1.06, 1, 0.7, 1][i % 4]));
  const Q = P.map(([a, b]) => [a + 1, b + 2.4]), rays = [], c = [];
  for (let i = 0; i < 5; i++) { const p = pt(i * 72 + 9, 0.5), q = pt(i * 72 + 9, 0.76); rays.push([...p, q[0] - p[0], q[1] - p[1]]); c.push(pt(i * 72 + 45, 0.42)); }
  return body(Q, { fill: '#C9520A', soft: false, sh: 0.4, shC: '#3A1604', shD: [1.2, 1.9] }) + body(P, { fill: lin(['#FFB04A', '#FF8A1C', '#EE6D0C']), sh: 0, hi: '#FFEBC0', hiW: 1.5, hiE: 0.7, hiO: 0.85 }) +
    elli(x, y, r * 0.44, r * 0.44 * sq, '#FFC368', tilt, { opacity: 0.9 }) + dabs(rays, '#DB5F08', 1, { opacity: 0.55 }) + dabs([[x - r * 0.12, y - r * 0.12, -r * 0.16, r * 0.02]], '#FFF3D4', 1.5, { opacity: 0.8 });
}

// ------------------------------------------------------------ múi hành tây trong
function onion(x, y, { rot = 0, r = 17, w = 6, span = 125, seed = 1 } = {}) {
  const t = at(x, y, rot), G = arcPts(0, 0, r, -90 - span / 2, -90 + span / 2, 9, r * 0.82).map(([a, b]) => t(a, b + r * 0.5));
  const P = tube(G, (q) => 0.7 + (w / 2) * Math.sin(Math.PI * q) ** 0.6);
  const f = (k) => open(G.slice(1, 8).map(([a, b], i) => { const p = G[i], q = G[i + 2], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [a - ((q[1] - p[1]) / l) * k * w, b + ((q[0] - p[0]) / l) * k * w]; }));
  return body(P, { fill: lin(['#FFFFFA', '#FBF3D2', '#E3C98A']), soft: false, sh: 0.4, shC: '#3E2204', shD: [1.1, 2], lo: '#B98A3C', loW: 1.6, loO: 0.45 }) + line(f(0.14), '#D9BE7C', 0.8, { opacity: 0.8 }) + line(f(-0.2), '#FFFFFF', 1.2, { opacity: 0.95 });
}

export default () => {
  clips = 0;
  const R = rng('mi-xao-bo-5');
  let nest = body(at(CX, CY + 1).all(blobPts(83, 81, { seed: 'mx', n: 14, wob: 0.035 })), { fill: radU(['#B4660C', '#8F4A08', '#5E2C05'], CX - 8, CY - 10, 88), sh: 0.4, shC: '#050A07', shD: [2, 3.4] });

  // vòng ngoài: sợi sẫm, cạnh xém giòn
  for (let i = 0; i < 9; i++) {
    const a = i * 40 + R.pm(9), q = R.r(68, 75), sp = R.r(30, 42), k1 = R.r(0.72, 0.9);
    const g = arcPts(CX, CY, q, a - sp, a + sp, 5, q * 0.97).map(([x, y], j) => { const k = j === 4 ? k1 : j === 0 ? 0.86 : 1; return [CX + (x - CX) * k, CY + (y - CY) * k]; });
    nest += lock(g, { k: i % 2 ? 4 : 5, tone: i % 3 === 1 ? 'deep' : 'mid', seed: 'o' + i, n: 5 });
  }
  // lớp giữa: cuộn chéo nhiều hướng
  const M = [
    [90, 80, 34, 25, 20, 150, 350, 5], [166, 146, 30, 27, -50, -50, 140, 5],
  ];
  M.forEach(([x, y, rx, ry, rot, a0, a1, k], i) => { nest += lock(ell(x, y, rx, ry, rot, a0, a1, 6), { k, tone: i % 2 ? 'top' : 'mid', seed: 'm' + i, n: 6 }); });
  // lớp trên, chỗ mì lộ ra nhiều nhất
  nest += lock(ell(72, 118, 22, 36, 14, 80, 300, 6), { k: 5, tone: 'top', seed: 't1', n: 6 });
  nest += lock([[50, 146], [70, 138], [90, 146], [106, 166], [128, 180]], { k: 4, tone: 'mid', seed: 't4', n: 6 });
  nest += lock([[96, 176], [112, 162], [132, 158], [154, 166], [170, 160]], { k: 4, tone: 'top', seed: 't2', n: 6 });
  nest += lock([[58, 84], [76, 72], [98, 74], [114, 90]], { k: 4, tone: 'top', seed: 't3', n: 5 });
  nest += lock([[112, 80], [128, 70], [146, 70], [168, 84]], { k: 4, tone: 'mid', seed: 't5', n: 4 });
  nest += lock([[106, 100], [124, 87], [146, 88], [166, 106]], { k: 5, tone: 'mid', seed: 't6', n: 4 });
  // sợi lẻ chạy lệch cho đĩa mì tự nhiên
  nest += lock([[44, 108], [58, 124], [60, 146], [76, 164], [98, 168]], { k: 1, tone: 'top', seed: 's1', n: 5, sh: 0.45 });
  nest += lock([[98, 178], [122, 187], [146, 180], [168, 178], [184, 158]], { k: 2, tone: 'top', seed: 's2', n: 5, sh: 0.45 });

  const top = [
    choy(88, 126, { rot: 136, len: 60, w: 33, stem: 0.36, sw: 5.6, bend: 5, seed: 6 }),
    choy(116, 104, { rot: -88, len: 82, w: 40, stem: 0.4, sw: 6.2, bend: -6, seed: 1 }),
    choy(144, 116, { rot: -14, len: 76, w: 38, stem: 0.36, sw: 6.2, bend: 8, seed: 2 }),
    choy(128, 110, { rot: -50, len: 94, w: 44, stem: 0.42, sw: 7, bend: 6, seed: 3 }),
    onion(84, 92, { rot: -30, r: 19, w: 7, seed: 1 }),
    beef(160, 144, { rot: 42, w: 48, h: 32, seed: 4 }),
    beef(92, 116, { rot: -28, w: 50, h: 33, seed: 1 }),
    onion(152, 118, { rot: 52, r: 20, w: 7, seed: 3 }),
    beef(130, 118, { rot: 12, w: 54, h: 35, seed: 2 }),
    beef(114, 146, { rot: -8, w: 54, h: 34, seed: 3 }),
    onion(166, 164, { rot: 142, r: 18, w: 7, seed: 2 }),
    carrot(178, 122, { r: 12.5, rot: 12 }),
    carrot(136, 168, { r: 13.5, rot: 40 }),
    carrot(64, 98, { r: 12.5, rot: 5 }),
    carrot(96, 172, { r: 11.5, rot: 60 }),
    // vài sợi mì vắt qua thịt cho món quyện vào nhau
    lock([[104, 132], [120, 128], [136, 134], [147, 146], [160, 162]], { k: 2, tone: 'top', seed: 'x1', sh: 0.5, n: 5 }),
  ].join('');
  return svg([`<g fill="none" stroke-linecap="round" stroke-linejoin="round">`, darkPlate(CX, CY, 105), nest, top, '</g>'], { shadow: { cx: CX, cy: CY, r: 104, grow: 8 } });
};
