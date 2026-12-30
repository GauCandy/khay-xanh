// Cơm đậu hũ sả ớt: đậu hũ chiên vàng áo sả băm và ớt, cơm trắng, bông cải, cà rốt luộc, chén canh rong biển.
import {
  svg, rng, at, blobPts, closed, open, poly, lin, linU, rad, clip, el, line, circ, elli, dabs, crescent, inset, tube, arcPts, body, along, scatter, lerp, LIGHT, roundShadow, pattern, num,
  plate, bowl, BOWL_INNER, riceMound, fatDrops, carrotSlice,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

/** Bao lồi, để nối mặt trên với đáy thành khối. */
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const o = [];
    for (const q of list) {
      while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop();
      o.push(q);
    }
    return o.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}

/** Đa giác bo góc r, cạnh hơi phồng ra ngoài: path rất ngắn. */
function puffy(C, r = 4, bulge = 0.8) {
  const n = C.length, cx = C.reduce((m, c) => m + c[0], 0) / n, cy = C.reduce((m, c) => m + c[1], 0) / n;
  const to = (p, q, k) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = Math.min(k / l, 0.45); return [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; };
  let [px, py] = to(C[0], C[1], r).map((v) => Math.round(v * 10) / 10), d = 'M' + num(px) + ' ' + num(py);
  const Q = (a, b) => { d += 'q' + [a[0] - px, a[1] - py, b[0] - px, b[1] - py].map(num).join(' ').replace(/ -/g, '-'); px += Math.round((b[0] - px) * 10) / 10; py += Math.round((b[1] - py) * 10) / 10; };
  for (let i = 0; i < n; i++) {
    const a = C[i], b = C[(i + 1) % n], c = C[(i + 2) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(mx - cx, my - cy);
    Q([mx + ((mx - cx) / l) * bulge * 2, my + ((my - cy) / l) * bulge * 2], to(b, a, r)); Q(b, to(b, c, r));
  }
  return d + 'z';
}

/** Sả băm phi vàng lẫn ớt băm, rải trong vùng pts. */
function minced(pts, { n = 14, red = 4, gap = 2.4, seed = 1 } = {}) {
  const R = rng('sa' + seed), tones = ['#FFF4BC', '#F6D266', '#CF8A24'], T = tones.map(() => []);
  for (const [x, y] of scatter(pts, n, R, gap)) {
    const a = R.r(-1.5, 1.5), L = R.r(1.2, 3.8);
    T[R.pick([0, 0, 1, 1, 2])].push([x, y, Math.cos(a) * L, Math.sin(a) * L]);
  }
  const chi = scatter(pts, red, R, 6).map(([x, y]) => [x, y, R.pm(2.4), R.pm(1.8)]);
  return dabs([...T.flat(), ...chi], '#6E2E04', 1.9, { opacity: 0.5, transform: 'translate(.6 1)' }) + T.map((t, i) => dabs(t, tones[i], 1.45)).join('') +
    dabs(chi, '#D81F12', 2.7) + dabs(chi.map(([x, y]) => [x - 0.2, y - 0.6]), '#FF8A66', 1);
}

/** Khối đậu hũ chiên: mặt trên phồng vàng, hai mặt bên; cut = mặt bên trái là vết cắt lộ ruột trắng. */
function tofuCube(x, y, { rot = 25, w = 34, h = 32, dep = 12, seed = 1, cut = false, n = 17, red = 3 } = {}) {
  const R = rng('dau' + seed), t = at(x, y, rot), a = w / 2, b = h / 2, j = () => R.pm(0.7);
  const C = t.all([[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => [p + j(), q + j()]));
  const E = [1.2, dep], H = hull([...C, ...C.map(([p, q]) => [p + E[0], q + E[1]])]);
  const bi = C.reduce((m, c, i) => (c[1] > C[m][1] ? i : m), 0), B = C[bi], L = [C[(bi + 3) % 4], C[(bi + 1) % 4]].sort((p, q) => p[0] - q[0])[0];
  const x0 = Math.min(...H.map((p) => p[0])), x1 = Math.max(...H.map((p) => p[0]));
  const k = (B[0] + E[0] * 0.6 - x0) / (x1 - x0);
  const side = lin([[0, '#EDA038'], [k - 0.05, '#D47A26'], [k + 0.05, '#A64E10'], [1, '#7E3508']], [0, 0.5, 1, 0.5]);
  const dH = puffy(H, 4, 0.3);
  let s = el(dH, '#3A1605', { opacity: 0.22, transform: 'translate(3.6 5.2)' }) + line(dH, '#4A1C04', 2.2, { opacity: 0.4, transform: 'translate(.6 .9)' }) + el(dH, side);
  if (cut) {
    // ruột đậu trắng ngà viền vỏ vàng
    const m = (u, v) => [lerp(L[0], B[0], u) + E[0] * v, lerp(L[1], B[1], u) + E[1] * v];
    const F = [m(0.09, 0.32), m(0.5, 0.28), m(0.93, 0.32), m(0.95, 0.62), m(0.91, 0.95), m(0.5, 0.98), m(0.1, 0.92), m(0.06, 0.6)];
    s += el(closed(F, 0.1), lin(['#FFFFFF', '#FFF7E2', '#EED9A8'])) + dabs(scatter(inset(F, 1), 7, R, 2.6), '#D6B97C', 0.9, { opacity: 0.75 });
  }
  const dP = puffy(C);
  s += el(dP, lin(['#F9C45A', '#DF8C26', '#A85213'])) + el(dP, rad([[0, '#FFEBA6'], [0.5, '#FFCB60'], [1, '#EA982F']], [0.38, 0.34, 0.72]), { transform: `translate(${num(x * 0.14 - 0.3)} ${num(y * 0.14 - 0.5)}) scale(.86)` });
  s += dabs(scatter(t.all([[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => [p * 0.8, q * 0.8])), 7, R, 6).map(([p, q]) => [p, q, R.pm(2), R.pm(1.2)]), '#B9681A', 2, { opacity: 0.3 });
  s += line(open(t.all([[-a + 1.6, b * 0.55], [-a + 1.3, -b + 5], [-a + 5, -b + 1.3], [a * 0.5, -b + 1.2]]), 0.1), '#FFFCEB', 1.6, { opacity: 0.9 });
  // lớp sả ớt đọng thành mảng trên mặt đậu
  const [sx, sy] = [x + R.pm(2), y + R.pm(2)], S = at(sx, sy, rot).all(arcPts(0, 0, a * 0.84, 0, 330, 12, b * 0.78));
  return s + elli(sx, sy, a * 0.8, b * 0.7, '#D26A12', rot + R.pm(14), { opacity: 0.28 }) + minced(S, { n, red, seed });
}

/** Lá chuối lót: gân là hoạ tiết lặp cho nhẹ file. */
function leafBed(x, y, { rot = -24, w = 178, h = 124 } = {}) {
  const R = rng('lachuoi'), t = at(x, y, rot), a = w / 2, b = h / 2, up = [], dn = [];
  for (let i = 0; i <= 4; i++) { const u = i / 4, k = b * (0.86 + 0.14 * Math.sin(Math.PI * u)); up.push([lerp(-a, a, u) + R.pm(1.5), -k + R.pm(2.2)]); dn.push([lerp(a, -a, u) + R.pm(1.5), k + R.pm(2.2)]); }
  const P = t.all([...up, [a + 2, 0], ...dn, [-a - 2, 0]]), d = closed(P, 0.12);
  const vein = (q) => 'M' + q + ' 0q8 ' + num(b * 0.5) + ' 10 ' + num(b + 6), set = (o) => [-10.4, 0, 10.4].map((q) => vein(q + o)).join('');
  const tile = line(set(0), '#1E6E2E', 1.1, { opacity: 0.45 }) + line(set(1.3), '#B4EA78', 0.8, { opacity: 0.4 }) + line(set(5.2), '#1E6E2E', 0.7, { opacity: 0.3 });
  const half = (k) => poly(t.all([[-a - 6, 0], [a + 6, 0], [a + 6, k * (b + 5)], [-a - 6, k * (b + 5)]]));
  const fill = (k) => pattern(10.4, b + 6, tile, 'translate(' + num(x) + ' ' + num(y) + ') rotate(' + rot + ')' + (k < 0 ? ' scale(1 -1)' : ''));
  const rib = (o) => open(t.all([[-a - 4, o], [0, o - 0.6], [a + 4, o]]));
  return el(d, '#0C3B22', { opacity: 0.28, transform: 'translate(2.2 3.6)' }) + el(d, lin(['#7CC64A', '#4BA43C', '#2C7F38'])) +
    clip(d, el(half(1), '#1B6A30', { opacity: 0.3 }) + el(half(-1), fill(-1)) + el(half(1), fill(1)) + line(rib(0.8), '#256F2E', 5.4, { opacity: 0.45 }) + line(rib(0), '#B9E57E', 3.2)) +
    line(open(P.slice(0, 5)), '#D7F5A5', 1.3, { opacity: 0.7 });
}

/** Đóng dấu cùng một hình ở nhiều chỗ: spots [x, y, góc, tỉ lệ]. */
const stamp = (id, art, spots) => `<defs><g id="${id}">${art}</g></defs>` + spots.map(([x, y, r, k]) => `<use href="#${id}" transform="translate(${x} ${y})rotate(${r})scale(${k})"/>`).join('');

/** Lát ớt đỏ xéo thấy hạt. */
function chilliRing(x, y, r, rot) {
  const e = (k, f, o) => elli(x, y, r * k, r * 0.72 * k, f, rot, o), t = at(x, y, rot);
  return elli(x + 1, y + 1.7, r, r * 0.74, '#4A1204', rot, { opacity: 0.4 }) + e(1, lin(['#FF6B45', '#E8341A', '#A8150A'])) + e(0.7, '#F79A6C') + e(0.6, '#FFD3AE') +
    dabs([t(-r * 0.24, 0.3), t(r * 0.08, -0.5), t(r * 0.28, 0.6)], '#FFF8DC', 1.2) + line(open(t.all(arcPts(0, 0, r * 0.86, 190, 262, 4, r * 0.6))), '#FFE1D2', 0.9, { opacity: 0.85 });
}

/** Trái ớt hiểm nguyên, cuống ở phía trái. */
function redChilli(x, y, rot) {
  const t = at(x, y, rot), d = closed(t.all([[-15, -3], [-6, -3.6], [6, -0.6], [18, 3.4], [5, 5.2], [-7, 4], [-15, 3]]));
  return el(d, '#4A1204', { opacity: 0.4, transform: 'translate(1.6 2.8)' }) + el(d, lin(['#FF6B45', '#E12A14', '#96110A'])) + line(open(t.all([[-10, -1.6], [-3, -1.8], [6, 1.1]])), '#FFE3D6', 1.3, { opacity: 0.85 }) +
    line(open(t.all([[-24, -2], [-19, 0.6], [-15, 0]])), '#4E9F35', 2.2) + line(open(t.all([[-14.6, -2.2], [-13.6, 0], [-14.6, 2.2]])), '#5DAE45', 3.2);
}

/** Lát sả cắt khoanh. */
const saRing = (x, y, r, rot) => elli(x + 0.8, y + 1.4, r, r * 0.8, '#5A2A05', rot, { opacity: 0.38 }) + elli(x, y, r, r * 0.8, lin(['#F4F7B8', '#CBD67A', '#9DB04E']), rot) +
  elli(x, y, r * 0.8, r * 0.62, '#FFFCE0', rot) + elli(x, y, r * 0.56, r * 0.42, '#D9A9B4', rot) + elli(x, y, r * 0.43, r * 0.3, '#FFF9DC', rot) + elli(x, y, r * 0.18, r * 0.13, '#C7A46A', rot);

/** Cây sả tươi cắt khúc, gốc trắng tím ở phía trái. */
function lemongrass(x, y, { rot = 0, len = 62, w = 11, seed = 1 } = {}) {
  const t = at(x, y, rot), mid = along([[-len / 2, 0], [-len * 0.1, -1.6], [len / 2, 1]], 6);
  const P = t.all(tube(mid, (u) => (w / 2) * (0.92 + 0.22 * Math.sin(Math.PI * Math.min(1, u * 2.4)) - 0.3 * u))), d = closed(P), a = t(-len / 2, 0), b = t(len / 2, 0);
  const lay = (o0, o1, u0) => open(t.all([[lerp(-len / 2, len / 2, u0), o0], [0, lerp(o0, o1, 0.5) - 1], [len / 2 + 2, o1]]));
  void seed;
  return body(P, { fill: linU([[0, '#F8F0E4'], [0.14, '#F0D3D8'], [0.34, '#F6F6CC'], [0.7, '#C9E08A'], [1, '#7DB848']], ...a, ...b), soft: false, sh: 0.4, shC: '#16300F', shD: [2, 3.4] }) +
    clip(d, line(lay(3.6, 0.6, 0.02) + lay(-1.2, 2.6, 0.3) + lay(1, -2.2, 0.12), '#7F9A3E', 1, { opacity: 0.6 }) + line(lay(-3, -1.4, 0.05), '#FFFFFF', 1.6, { opacity: 0.85 })) +
    elli(...a, 2.9, w * 0.47, '#C9B07A', rot) + elli(...a, 2.3, w * 0.4, '#FFFBE4', rot) + elli(...a, 1.4, w * 0.24, '#D7A5B2', rot) + elli(...a, 0.8, w * 0.13, '#FFF9E2', rot);
}

/** Bông cải xanh: cuống hướng theo rot, tán nhiều nụ. */
function broccoli(x, y, { rot = 90, s = 1, seed = 1 } = {}) {
  const R = rng('bc' + seed), t = at(x, y, rot, s);
  const stem = t.all([[2, -7], [12, -5.4], [20, -5], [25, -5.6], [27, 0], [25, 5.6], [20, 5], [12, 5.6], [2, 7]]);
  const ds = closed(stem);
  let o = el(ds, '#16300F', { opacity: 0.36, transform: 'translate(1.8 3)' }) + el(ds, lin(['#EAF7B8', '#B5DB74', '#5F9A38'])) + line(open(t.all([[8, -1.6], [16, -1.4], [23, -2]])), '#F6FFD6', 1.3 * s, { opacity: 0.8 });
  const bumps = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + R.pm(0.16), q = R.r(10, 12.4); bumps.push([Math.cos(a) * q * 0.86 - 2, Math.sin(a) * q * 1.08, R.r(5.4, 7)]); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6; bumps.push([Math.cos(a) * 4.8 - 2, Math.sin(a) * 5.6, R.r(5.6, 6.8)]); }
  const abs = bumps.map(([a, b, r]) => [...t(a, b), r * s]), [cx, cy] = t(-2, 0);
  o += elli(cx + 2, cy + 3.4, 16.6 * s, 17.6 * s, '#16300F', rot, { opacity: 0.32 });
  const gr = rad([[0, '#A6E45C'], [0.5, '#4BAA3A'], [0.86, '#1D7431'], [1, '#0E4722']], [0.36, 0.3, 0.72]);
  const byY = (p, q) => q[1] - p[1];
  for (const [a, b, r] of [...abs.slice(0, 9).sort(byY), ...abs.slice(9).sort(byY)]) o += circ(a, b, r, gr);
  const li = [], dk = [];
  for (const [a, b, r] of abs) for (let i = 0; i < 3; i++) { const q = R() * 6.28, z = r * Math.sqrt(R()) * 0.85, u = Math.cos(q) * z, v = Math.sin(q) * z; (u + v < r * 0.25 ? li : dk).push([a + u, b + v]); }
  return o + dabs(dk, '#125527', 1.5 * s, { opacity: 0.55 }) + dabs(li, '#D3F58E', 1.4 * s, { opacity: 0.8 });
}

/** Chén canh rong biển với đậu hũ non. */
function seaweedSoup(x, y, r) {
  const ri = r * BOWL_INNER, R = rng('rongbien'), lip = `M${num(x - ri)} ${num(y)}a${num(ri)} ${num(ri)} 0 0 1 ${num(ri * 2)} 0a${num(ri)} ${num(ri)} 0 0 1 ${num(-ri * 2)} 0z`;
  const disc = (cx, cy, q) => `M${num(cx - q)} ${num(cy)}a${num(q)} ${num(q)} 0 1 1 0 .1z`;
  // vành lưỡi liềm = hình tròn lòng chén trừ hình tròn lệch tâm
  const rim = (k, o, color, a) => el(disc(x, y, ri) + disc(x + ri * o, y + ri * o, ri * k), color, { opacity: a, 'fill-rule': 'evenodd' });
  const weed = (cx, cy, rot, L, W, i) => {
    const mid = along([[-L, R.pm(3)], [-L * 0.3, R.pm(5)], [L * 0.35, R.pm(5)], [L, R.pm(3)]], 6);
    const T = at(cx, cy, rot), d = closed(T.all(tube(mid, (u) => W * (0.6 + 0.4 * Math.sin(Math.PI * u)) * (Math.round(u * 5) % 2 ? 1.2 : 0.8))));
    return el(d, '#4A3A08', { opacity: 0.32, transform: 'translate(.8 1.5)' }) + el(d, lin(i % 2 ? ['#46A653', '#1C6437', '#0C3B24'] : ['#36904C', '#14502D', '#08301D'])) +
      line(open(T.all(mid.slice(1, 5).map(([p, q]) => [p, q - W * 0.45]))), '#A5DE8C', 0.9, { opacity: 0.7 });
  };
  const cube = (cx, cy, rot, w) => {
    const q = w / 2 - 1.2, d = poly(at(cx, cy, rot).all([[-q, -q], [q, -q], [q, q], [-q, q]]));
    return line(d, '#4A2A08', 2.6, { opacity: 0.35, transform: 'translate(1 1.7)' }) + line(d, '#E3D0A2', 2.8) + line(d, '#FFFDF4', 2.2, { fill: '#FFFDF4', transform: 'translate(-.4 -.5)' });
  };
  const food = weed(x - 13, y - 9, -28, 13, 5, 0) + weed(x + 11, y - 13, 32, 12, 4.6, 1) + weed(x + 14, y + 8, -52, 12, 4.8, 0) + weed(x - 9, y + 13, 18, 13, 5.2, 1) + weed(x + 1, y - 1, -14, 11, 4.4, 0) +
    cube(x - 6, y + 2, 18, 9) + cube(x + 9, y - 3, 48, 8.4) + cube(x + 3, y + 14, -10, 8);
  return roundShadow(x, y, r, { dx: 3.5, dy: 6, grow: 5, o: 0.42 }) + bowl(x, y, r) +
    circ(x, y, ri, rad(['#FCE9B4', '#F1CB74', '#CE963C'], [0.56, 0.58, 0.55])) + rim(0.94, -0.045, '#FFFAE3', 0.35) + fatDrops(x, y, ri * 0.9, { kind: 'clear', n: 6, seed: 4 }) + clip(lip, food) + rim(0.92, 0.056, '#5A2B08', 0.2) + rim(0.96, 0.028, '#5A2B08', 0.26) + line(open(arcPts(x, y, ri * 0.8, 200, 236, 4)), '#FFFFFF', 1.7, { opacity: 0.75 });
}

/** Nén path chỉ gồm vệt ngắn (hạt cơm, sả băm): đi tới vệt gần nhất bằng toạ độ tương đối. Hình không đổi. */
const shorten = (art) => art.replace(/ d="((?:M-?[\d.]+[ -][-\d.]+(?:l[-\d. ]+|h0)){4,})"/g, (_, d) => {
  const rest = d.slice(1).split('M').map((q) => q.split(/[lh]/).map((v) => (v.match(/-?(?:\d+\.?\d*|\.\d+)/g)).map(Number))).map(([p, [dx, dy = 0]]) => [...p, dx, dy]);
  const pair = (a, b) => { const [u, v] = [num(a), num(b)]; return u + (v[0] === '-' || (v[0] === '.' && u.includes('.')) ? '' : ' ') + v; };
  let x = 0, y = 0, out = '';
  while (rest.length) {
    let k = 0;
    rest.forEach((q, i) => { if (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(rest[k][0] - x, rest[k][1] - y)) k = i; });
    const [[a, b, dx, dy]] = rest.splice(k, 1);
    out += (out ? 'm' + pair(a - x, b - y) : 'M' + pair(a, b)) + (dx || dy ? 'l' + pair(dx, dy) : 'h0');
    x = a + dx; y = b + dy;
  }
  return ` d="${out}"`;
});

export default () => {
  const px = 111, py = 127, pr = 97;
  // [x, y, tuỳ chọn] từ sau ra trước
  const cubes = [
    [118, 107, { rot: 14, seed: 1 }],
    [152, 104, { rot: 40, seed: 2 }],
    [180, 126, { rot: 16, seed: 3, w: 32 }],
    [105, 137, { rot: 34, seed: 4, cut: true }],
    [168, 157, { rot: 42, seed: 6 }],
    [131, 166, { rot: 20, seed: 7, cut: true }],
    [141, 131, { rot: 28, seed: 8, w: 38, h: 36, dep: 14, cut: true, n: 18, red: 4 }],
  ];
  const glaze = at(143, 146).all(blobPts(62, 49, { seed: 'sot', n: 11, wob: 0.09 }));
  const spill = at(143, 142).all(arcPts(0, 0, 58, 0, 330, 12, 46));
  const art = [
    plate(px, py, pr, { kind: 'green' }),
    leafBed(px + 1, py + 1),
    riceMound(74, 100, { rx: 46, ry: 41, rot: -24, seed: 3, loose: 5, density: 0.8 }),
    el(closed(glaze), '#7A3606', { opacity: 0.35, transform: 'translate(1 1.8)' }), el(closed(glaze), lin(['#E59A2E', '#B9611A']), { opacity: 0.75 }),
    el(crescent(glaze, { dir: LO, w: 2.4, e: 3 }), '#FFE9A8', { opacity: 0.7 }),
    broccoli(52, 146, { rot: 158, s: 1.04, seed: 1 }),
    stamp('caRot', carrotSlice(0, 0, { r: 11.2, rot: 10 }), [[47, 171, 0, 1], [60, 183, 16, 1.04], [75, 191, -12, 0.98]]),
    broccoli(83, 164, { rot: 74, s: 1.14, seed: 2 }),
    ...cubes.map(([x, y, o]) => tofuCube(x, y, o)),
    minced(spill, { n: 26, red: 9, gap: 5.5, seed: 'phu' }),
    stamp('sa', saRing(0, 0, 5.2, 0), [[158, 120, 20, 1.04], [121, 148, -30, 0.96], [172, 176, 40, 0.96]]),
    stamp('ot', chilliRing(0, 0, 5.6, 0), [[137, 122, -20, 1.08], [155, 141, 30, 1], [112, 122, 10, 0.96], [143, 170, -40, 1], [183, 142, 60, 0.93]]),
    lemongrass(166, 194, { rot: -36, len: 60 }),
    redChilli(189, 184, -56),
    seaweedSoup(187, 54, 38),
  ].join('');
  // thuộc tính nét chung đặt một lần ở nhóm ngoài
  const cap = ' stroke-linecap="round" stroke-linejoin="round"';
  return shorten(svg(`<g fill="none"${cap}>${art.replaceAll(cap, '').replaceAll(' fill="none"', '')}</g>`, { shadow: roundShadow(px, py, pr) }));
};
