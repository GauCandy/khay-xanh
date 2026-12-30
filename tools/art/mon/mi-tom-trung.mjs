// Mì tôm trứng xúc xích: nồi nhôm vàng hai quai, mì gói quăn, trứng lòng đào vỡ lòng.
import {
  svg, rng, at, blobPts, closed, open, along, arcPts, inset, crescent, scatter, lin, linU, radU, clip, g, r1,
  el, line, circ, elli, dabs, body, lerp, num, LIGHT, DEG, fatDrops, bowlShade, chilliSlice,
} from '../kit.mjs';

const CX = 120, CY = 117, R0 = 95, RI = R0 * 0.875;
const LO = [-LIGHT[0], -LIGHT[1]];
const ring = (r, stroke, w, o = 1) => `<circle cx="${CX}" cy="${CY}" r="${num(r)}" fill="none" stroke="${stroke}" stroke-width="${w}" opacity="${o}"/>`;
const arc = (r, a0, a1) => open(arcPts(CX, CY, r, a0, a1, Math.max(4, Math.ceil(Math.abs(a1 - a0) / 16))));
const pol = (r, a) => [CX + r * Math.cos(a * DEG), CY + r * Math.sin(a * DEG)];

// ---------------------------------------------------------------- nồi nhôm vàng
function handles() {
  const loop = [-16, 164].map((rot) => open(at(CX, CY, rot).all([[86, -21], [98, -20], [106.5, -13], [108.5, 0], [106.5, 13], [98, 20], [86, 21]]))).join('');
  return line(loop, '#0C3B22', 9, { opacity: 0.2, transform: 'translate(3.4 6)' }) + line(loop, '#8A5A08', 8.4) + line(loop, '#E2AC2C', 6.8) +
    line(loop, '#F9D667', 4, { transform: 'translate(-.6 -.8)' }) + line(loop, '#FFF7CF', 1.3, { opacity: 0.95, transform: 'translate(-1.3 -1.6)' });
}
function pot() {
  let s = circ(CX, CY, R0, lin(['#FFF0A6', '#F2C642', '#B87C10']));
  s += ring(R0 - 0.7, lin(['#FFFBE0', '#F6D05A', '#8E5C06']), 1.4);
  s += ring(R0 * 0.965, lin(['#FFF9D2', '#FBDD74', '#DDA22A']), 3.2);
  s += circ(CX, CY, R0 * 0.93, lin(['#8F5D08', '#DDA428', '#FFE88E']));
  s += ring(R0 * 0.915, lin(['#6E4504', '#C98F1C', '#FFF6C4']), 1, 0.7) + ring(R0 * 0.895, lin(['#7A4E06', '#D79E26', '#FFF2B0']), 0.8, 0.6);
  s += line(arc(R0 * 0.966, 196, 250), '#FFFFFF', 2.3, { opacity: 0.95 }) + line(arc(R0 * 0.966, 257, 264), '#FFFFFF', 2.3, { opacity: 0.95 }) + line(arc(R0 * 0.966, 22, 50), '#FFF9DC', 1.6, { opacity: 0.8 });
  return s;
}

// ---------------------------------------------------------------- mì gói quăn: các sợi cùng nhịp lượn sóng
const TONE = {
  deep: { dark: '#9A4C08', shade: '#D98420', base: '#EFA338', hi: '#FFC86A' },
  top: { dark: '#A9620A', shade: '#EFA92A', base: '#FFD154', hi: '#FFF3B8' },
  lit: { dark: '#AE690E', shade: '#F5B636', base: '#FFDC6C', hi: '#FFFAD6' },
};
/** Đường lượn qua các đỉnh sóng, tay nắm song song đường dẫn; dùng lệnh "s" cho gọn file. */
function wavePath(P, T) {
  const h = 0.4, f = (v) => num(v), J = (a) => a.map(f).reduce((q, t) => q + (q && t[0] !== '-' ? ' ' : '') + t, '');
  let [x, y] = P[0].map(r1), d = 'M' + J([x, y]);
  for (let j = 1; j < P.length; j++) {
    const [px, py] = P[j], [tx, ty] = T[j], l = Math.hypot(px - x, py - y) * h, e = [r1(px - x), r1(py - y)];
    d += 's' + J([e[0] - tx * l, e[1] - ty * l, e[0], e[1]]); x = r1(x + e[0]); y = r1(y + e[1]);
  }
  return d;
}
function curly(guide, { k = 4, seed = 1, tone = 'top', w = 4, amp = 2.3, wl = 13 } = {}) {
  const m = TONE[tone], R = rng('curl' + seed);
  let L = 0; for (let i = 1; i < guide.length; i++) L += Math.hypot(guide[i][0] - guide[i - 1][0], guide[i][1] - guide[i - 1][1]);
  const G = along(guide, Math.max(5, Math.round((L * 1.04) / (wl / 2)) + 1));
  const T = G.map((_, j) => { const a = G[Math.max(0, j - 1)], b = G[Math.min(G.length - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; });
  let d = '';
  for (let i = 0; i < k; i++) {
    const o = (i - (k - 1) / 2) * (w + 0.5), cut = R.i(0, 1), end = G.length - R.i(0, 1);
    d += wavePath(G.map((p, j) => { const q = o + (j % 2 ? 1 : -1) * amp * R.r(0.86, 1.14); return [p[0] - T[j][1] * q, p[1] + T[j][0] * q]; }).slice(cut, end), T.slice(cut, end));
  }
  const n = (c, sw, dx, dy, o) => el(d, 'none', { stroke: c, 'stroke-width': sw, opacity: o, transform: dx ? `translate(${num(dx)} ${num(dy)})` : '' });
  return tone === 'deep' ? n(m.dark, w + 0.9) + n(m.shade, w - 0.1) + n(m.base, w * 0.5, -0.5, -0.6)
    : n('#6B2F04', w + 1.2, 1.4, 2.3, 0.34) + n(m.dark, w + 1) + n(m.shade, w) + n(m.base, w * 0.64, -0.5, -0.6) + n(m.hi, w * 0.22, -0.9, -1.1, 0.95);
}
const noodles = (list) => g(list.map(([gd, k, tone], i) => curly(gd, { k, seed: tone + i, tone })).join(''), { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const sweep = (r0, a0, r1, a1, n = 7, wob = 0) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return pol(lerp(r0, r1, u) + wob * Math.sin(u * Math.PI * 2), lerp(a0, a1, u)); });

// ---------------------------------------------------------------- xúc xích cắt lát xéo, có bề dày
function sausage(x, y, { r = 14, rot = 0, seed = 1, k = 0.8 } = {}) {
  const Rn = rng('sau' + seed), P = at(x, y, rot).all(blobPts(r, r * k, { seed: 'sau' + seed, n: 10, wob: 0.03 }));
  const S = P.map(([a, b]) => [a + 2.2, b + 3]);
  let s = body(S, { fill: lin(['#E8522E', '#C2351B', '#7E1B0C']), sh: 0.46, shD: [1.8, 2.8], shC: '#5A1E04', soft: false });
  s += el(closed(P), lin(['#F4704A', '#D8452A', '#B5301A']));
  const I = inset(P, r * 0.1);
  s += el(closed(I), lin(['#FFC4B0', '#FA9A86', '#E26A58']));
  s += dabs(scatter(inset(P, r * 0.28), 8, Rn, r * 0.3).map(([a, b]) => [a, b, Rn.pm(1), Rn.pm(0.8)]), '#FFE3D6', r * 0.1, { opacity: 0.9 }) +
    dabs(scatter(inset(P, r * 0.28), 5, Rn, r * 0.42).map(([a, b]) => [a, b, Rn.pm(1.8), Rn.pm(1.2)]), '#C24A38', r * 0.09, { opacity: 0.5 });
  return s + el(crescent(I, { w: r * 0.15, e: r * 0.08, cut: 0.3 }), '#FFF6F0', { opacity: 0.9 });
}

// ---------------------------------------------------------------- trứng lòng đào: lòng trắng mềm, lòng đỏ vỡ chảy
function egg(x, y) {
  const t = at(x, y, 0, 1.12);
  const P = t.all([[-35, -3], [-33, -15], [-24, -25], [-11, -28], [1, -31], [14, -28], [22, -22], [32, -17], [37, -5], [34, 6], [35, 16], [26, 25], [15, 25], [5, 31], [-9, 30], [-18, 24], [-29, 20], [-35, 9]]);
  const d = closed(P);
  let s = el(d, '#6B2A04', { opacity: 0.24, stroke: '#6B2A04', 'stroke-width': 4, transform: 'translate(2.4 4.2)' });
  s += el(d, '#FFE9BF', { stroke: '#FFE9BF', 'stroke-width': 3.2, opacity: 0.8 });
  s += body(P, { fill: radU([[0, '#FFFFFF'], [0.66, '#FFFDF6'], [1, '#F6E6C4']], x - 5, y - 6, 42), sh: 0.3, shC: '#6B2A04', shD: [1.2, 2.2], lo: '#D9A95A', loW: 5, loO: 0.42, hi: '#FFFFFF', hiW: 2.4, hiE: 1.6, hiO: 1 });
  // nếp gợn của lòng trắng
  s += line(open(t.all([[-27, 6], [-24, 14], [-15, 18.5], [-8, 23]])) + open(t.all([[-25, -12], [-19, -20], [-9, -23]])) + open(t.all([[27, -9], [29, 0], [27, 8]])), '#E9D2A2', 1.7, { opacity: 0.75 });
  s += line(open(t.all([[-26, 4.6], [-23, 12.4], [-14, 17], [-7.4, 21.4]])), '#FFFFFF', 1.2);
  // lòng đỏ chảy: vũng loang xuống mép dưới-phải
  const run = t.all([[-10, 5], [3, 0], [13, -4], [20, 0], [24.5, 6.5], [31, 11], [34.6, 17.5], [33.4, 25], [28.4, 29.4], [23, 28.6], [18.6, 30.6], [13, 33.6], [6.6, 31.6], [3, 26.6], [-3.6, 23.4], [-10, 15]]);
  s += el(closed(run), '#A85A08', { opacity: 0.34, transform: 'translate(1.3 2.1)' });
  s += el(closed(run), linU([[0, '#FF9A0C'], [0.5, '#FFA915'], [1, '#FF8A06']], ...t(4, 4), ...t(26, 32)));
  s += el(crescent(run, { dir: LO, w: 2.4, e: 0.3 }), '#DB5F02', { opacity: 0.55 });
  s += line(open(t.all([[18.6, 4.6], [22, 10.4], [27.4, 14.2], [30, 18.6]])), '#FFE99A', 2, { opacity: 0.95 }) + dabs([t(29.6, 22.8)], '#FFE99A', 2) + line(open(t.all([[2.4, 20.4], [6.4, 24.4], [10.6, 27.4]])), '#FFE28A', 1.7, { opacity: 0.8 });
  // lòng đỏ căng bóng
  const Y = t.all(blobPts(17, 16.4, { seed: 'yolk', n: 14, wob: 0.03 }).map(([a, b]) => [a - 2, b - 3])), [yx, yy] = t(-2, -3);
  s += el(closed(Y), '#B8670A', { opacity: 0.36, transform: 'translate(1.3 2.4)' });
  s += el(closed(Y), radU([[0, '#FFD93A'], [0.42, '#FFB010'], [0.8, '#FA8606'], [1, '#E76503']], yx - 5, yy - 6, 25));
  s += el(crescent(Y, { dir: LO, w: 3.4, e: 1.5 }), '#FFC14A', { opacity: 0.6 });
  s += elli(yx - 6, yy - 7.4, 5, 2.7, '#FFFFFF', -38, { opacity: 0.97 }) + circ(yx + 0.6, yy - 11, 1.2, '#FFFFFF', { opacity: 0.95 });
  return s;
}

/** Khúc lá hành cắt xéo. */
const green = (x, y, rot, len = 11, w = 4.6) => {
  const P = at(x, y, rot).all([[-len / 2, w * 0.45], [-len / 2 + 2.6, -w * 0.5], [0, -w * 0.62], [len / 2, -w * 0.42], [len / 2 - 2.6, w * 0.5], [0, w * 0.4]]);
  return body(P, { fill: lin(['#A6E45A', '#4DB23C', '#1F7A34']), sh: 0.34, shC: '#3A2204', shD: [0.9, 1.6], soft: false, k: 0.12 }) + line(open(at(x, y, rot).all([[-len / 2 + 3, -w * 0.22], [len / 2 - 2, -w * 0.18]])), '#E6FFB8', 0.9, { opacity: 0.85 });
};

/** Hành lá xắt khoanh: vòng nét dày, ruột sáng. */
function rings(list, seed, size = 2.9) {
  const R = rng('ring' + seed); let a = '', b = ''; const hi = [], dot = [];
  for (const [x, y] of list) {
    const q = size * R.r(0.78, 1.22), k = q * R.r(0.7, 0.98), rot = R.i(0, 170) * DEG, dx = q * Math.cos(rot), dy = q * Math.sin(rot), [x0, y0] = [r1(x - dx), r1(y - dy)], z = `a${num(q)} ${num(k)} ${Math.round(rot / DEG)} 1 0 `;
    const p = `M${num(x0)} ${num(y0)}${z}${num(2 * dx)} ${num(2 * dy)}${z}${num(-2 * dx)} ${num(-2 * dy)}z`;
    if (R.chance(0.62)) a += p; else b += p;
    hi.push([x - q * 0.7, y - q * 0.75]); dot.push([x + 0.2, y + 0.3]);
  }
  const w = size * 0.74;
  return el(a, 'none', { stroke: '#4A2204', 'stroke-width': w + 0.3, opacity: 0.34, transform: 'translate(.9 1.5)' }) + el(b, 'none', { stroke: '#4A2204', 'stroke-width': w + 0.3, opacity: 0.34, transform: 'translate(.9 1.5)' }) +
    el(a, '#C6EB92', { stroke: '#27923A', 'stroke-width': w }) + el(b, '#E6F9BD', { stroke: '#66BE3A', 'stroke-width': w }) + dabs(dot, '#4E9A3A', size * 0.36, { opacity: 0.5 }) + dabs(hi, '#F2FFD6', 0.9, { opacity: 0.95 });
}
const P = (...list) => list.map(([r, a]) => pol(r, a));

export default () => {
  const q = num(RI), inner = `M${num(CX - RI)} ${CY}a${q} ${q} 0 1 0 ${num(2 * RI)} 0a${q} ${q} 0 1 0 ${num(-2 * RI)} 0z`;
  const soup = circ(CX, CY, RI, radU([[0, '#FFB84A'], [0.6, '#F28A22'], [1, '#C2540C']], CX + 12, CY + 16, RI * 1.06));

  // lớp mì chìm dưới nước
  const deep = noodles([
    [sweep(70, 62, 69, 124, 5, 2), 3, 'deep'], [sweep(70, 236, 70, 288, 5, -2), 3, 'deep'], [sweep(70, -58, 66, 66, 7, 2), 3, 'deep'],
    [sweep(48, 262, 46, 350, 5), 3, 'deep'],
  ]);
  const glaze = circ(CX, CY, RI, '#F0861E', { opacity: 0.28 });

  // lớp mì trên mặt: lọn cuộn quanh trứng, bẻ khúc và đè lên nhau
  const top = noodles([
    [sweep(47, 200, 48, 282, 6, 2), 3, 'top'],
    [sweep(45, -44, 48, 36, 6, 2), 4, 'top'],
    [sweep(63, -14, 66, 44, 5, 2), 4, 'top'],
    [sweep(66, 206, 62, 276, 5, 3), 4, 'lit'],
    [sweep(65, 34, 61, 124, 6, -3), 4, 'top'],
    [P([44, 78], [58, 72], [70, 58], [71, 42], [60, 30], [46, 30]), 3, 'lit'],
    [sweep(64, 128, 66, 214, 6, 2), 4, 'top'],
    [P([42, 178], [57, 172], [70, 158], [70, 140], [58, 126], [44, 122]), 4, 'lit'],
    [P([72, 118], [64, 108], [58, 96], [60, 82], [70, 74]), 3, 'lit'],
    [P([74, 246], [62, 234], [52, 216], [50, 196]), 3, 'lit'],
  ]);

  const slices = [[58, 252, 14.2, -14], [55, 275, 15, 6], [54, 299, 15.6, 28], [55, 323, 15.2, 50], [58, 345, 14.4, 72]]
    .map(([q, a, r, rot], i) => sausage(...pol(q, a), { r, rot, seed: i + 1 })).join('');

  const food = soup + deep + glaze + fatDrops(CX, CY, RI * 0.96, { kind: 'miTom', seed: 5, n: 6 }) + top + slices + egg(115, 125);

  const garnish =
    green(...pol(65, 178), 48, 12) + green(...pol(57, 132), -24, 12) + green(...pol(67, 34), 66) + green(...pol(68, 88), 12, 12) +
    rings(P([70, 122], [62, 118], [66, 131], [72, 145], [62, 146], [70, 161], [60, 166], [73, 172]), 3, 3.1) +
    rings(P([62, 200], [70, 206], [54, 204], [55, 226]), 5, 2.9) + rings([[89, 112], [96, 104], [87, 121], [105, 102]], 8, 2.6) +
    rings(P([60, 24], [68, 20], [72, 31], [61, 38], [68, 62], [60, 70]), 6, 3) +
    chilliSlice(...pol(65, 154), { r: 6.4, rot: 20, seed: 1 }) + chilliSlice(...pol(60, 104), { r: 6.4, rot: -30, seed: 2 }) + chilliSlice(...pol(66, 8), { r: 6.4, rot: 60, seed: 3 }) + chilliSlice(...pol(63, 226), { r: 5.6, rot: 0, seed: 5 });

  return svg([
    handles(), pot(), clip(inner, food), bowlShade(CX, CY, RI, { color: '#5A2604', o: 0.5 }), garnish,
  ], { shadow: { cx: CX, cy: CY, r: R0 } });
};
