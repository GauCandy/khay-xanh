// Bánh mì xíu mại: tô trắng ba viên xíu mại sốt cà, hai nửa ổ bánh mì xé tay ôm quanh tô.
import {
  svg, rng, at, blobPts, closed, open, g, lin, linU, radU, clip, el, line, circ, elli, dabs, crescent, inset, arcPts, body,
  scatter, poly, tube, along, roundShadow, lerp, num, LIGHT, bowl, bowlShade, BOWL_INNER, coriander, corianderLeaf,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const B = { x: 91, y: 141, r: 77 };
/** Elip nghiêng viết gọn thành path để gộp nhiều cái vào một phần tử. */
const oval = (x, y, a, b, rot = 0) => { const c = Math.cos(rot / 57.3) * a, n = Math.sin(rot / 57.3) * a, e = `a${num(a)} ${num(b)} ${Math.round(rot)} 1 0 `; return `M${num(x - c)} ${num(y - n)}${e}${num(2 * c)} ${num(2 * n)}${e}${num(-2 * c)} ${num(-2 * n)}z`; };
/** Bóng mềm: một hình, nhiều nét viền nở dần. */
const castShadow = (d, o = 0.32, n = 9) => g(Array.from({ length: n }, (_, i) => el(d, undefined, { 'stroke-width': 1 + i * 1.75, opacity: o / n })).join(''), { fill: '#0C3B22', stroke: '#0C3B22', transform: 'translate(4 7)' });
/** Hành lá xắt khoanh: gom mọi khoanh vào hai lớp màu. */
function rings(list, R, size) {
  let dk = '', md = ''; const hi = [], sh = list.map(([a, b]) => [a + 0.9, b + 1.5]);
  for (const [a, b, k = 1] of list) {
    const q = size * k * R.r(0.82, 1.2), c = oval(a, b, q, q * R.r(0.68, 0.94), R.r(0, 180));
    if (R.chance(0.6)) dk += c; else md += c;
    hi.push([a - q * 0.6, b - q * 0.65]);
  }
  const w = size * 0.74;
  return dabs(sh, '#3A1204', size * 2.7, { opacity: 0.36 }) + line(dk, '#2C9A3A', w, { fill: '#C6EB92' }) + line(md, '#6CC23E', w, { fill: '#E6F9BE' }) + dabs(list, '#4E9A3A', size * 0.62, { opacity: 0.55 }) + dabs(hi, '#F3FFD8', 0.9, { opacity: 0.95 });
}

// ---------------------------------------------------------------- nửa ổ bánh mì
/** Trục ổ là trục x: chóp ở x = -L, đầu xé ở x = 0. W = nửa bề rộng. */
function loafShape(t, L, W, seed) {
  const R = rng('loaf' + seed), up = [], dn = [], N = 9;
  const w = (u) => { const v = Math.min(1, u / 0.56); return W * (1 - (1 - v) ** 2.1) ** 0.5; };
  for (let i = 0; i <= N; i++) {
    const u = (i / N) ** 1.7, x = -L + u * (L - 5);
    up.push([x, -w(u) + R.pm(0.6)]);
    dn.unshift([x, w(u) * 0.98 + R.pm(0.6)]);
  }
  return t.all([...up.slice(0, 0), [-L - 2.6, 0.3], ...up.slice(1), [3, -W * 0.86], [8, -W * 0.5], [10, 0], [8, W * 0.5], [3, W * 0.86], ...dn.slice(0, -1)]);
}

function halfLoaf(x, y, { rot, L = 104, W = 27, seed = 1, cuts }) {
  const R = rng('bread' + seed), t = at(x, y, rot), P = loafShape(t, L, W, seed), d = closed(P);
  // chiều ngang ổ: phía nào quay về nguồn sáng thì sáng
  const n = t(0, -1), side = (n[0] - x) * LIGHT[0] + (n[1] - y) * LIGHT[1] > 0 ? -1 : 1;
  let s = body(P, { fill: linU([[0, '#F9D07C'], [0.3, '#EFB75C'], [0.62, '#D8923C'], [0.86, '#B96C24'], [1, '#97501C']], ...t(-8, side * W), ...t(8, -side * W)), sh: 0 });
  let q = '';
  // chóp cháy vàng sậm
  q += el(d, radU([[0, '#7E3E12', 0.85], [0.45, '#9A5420', 0.5], [1, '#9A5420', 0]], ...t(-L - 4, 0), W * 1.5));
  // dải bóng dọc lưng ổ
  const glow = (y0, w, o) => el(closed(t.all(tube(along([[-L * 0.84, side * W * (y0 - 0.2)], [-L * 0.5, side * W * y0], [-L * 0.14, side * W * (y0 - 0.02)]], 7), (u) => w * Math.sin(Math.PI * (0.06 + 0.88 * u))))), '#FFF0C2', { opacity: o });
  q += glow(0.58, 7, 0.2) + glow(0.68, 2.8, 0.42);
  // vân nứt giòn
  const cr = [];
  for (let i = 0; i < 20; i++) {
    let a = [R.r(-L * 0.94, -4), R.r(-W * 0.9, W * 0.9)], g = R() * 6.28;
    const pts = [a];
    for (let k = 0; k < R.i(2, 4); k++) { g += R.pm(0.8); a = [a[0] + Math.cos(g) * R.r(1.4, 3.4), a[1] + Math.sin(g) * R.r(1.2, 3)]; pts.push(a); }
    cr.push(poly(t.all(pts), false));
  }
  q += line(cr.join(''), '#7A3E12', 0.6, { opacity: 0.3 }) + line(cr.join(''), '#FFE9B4', 0.6, { opacity: 0.45, transform: 'translate(.7 .9)' });
  // rộp da nhỏ
  const bl = scatter(inset(P, 4), 20, R, 6);
  q += dabs(bl.map(([a, b]) => [a + 0.5, b + 0.7]), '#8A4715', 1.7, { opacity: 0.32 }) + dabs(bl, '#FFE3A0', 1.3, { opacity: 0.6 });
  s += clip(d, q);
  s += el(crescent(P, { dir: LO, w: 7 }), '#7A3A10', { opacity: 0.32 }) + el(crescent(P, { w: 1.8, e: 1.2, cut: 0.3 }), '#FFF1C6', { opacity: 0.75 });

  // đường rạch nở bung
  let cut = '';
  cuts.forEach(([cx, cy, len, wd, a], i) => {
    const c = at(...t(cx, cy), rot + a), h = len / 2;
    const top = [[-h, 0.6], [-h * 0.62, -wd * 0.36], [-h * 0.1, -wd * 0.54], [h * 0.45, -wd * 0.42], [h, -0.4]];
    const bot = [[h * 0.56, wd * 0.36], [0, wd * 0.52], [-h * 0.55, wd * 0.34]];
    const S = c.all([...top, ...bot]), sd = closed(S);
    cut += el(sd, '#8E4A17', { opacity: 0.55, stroke: '#8E4A17', 'stroke-width': 3.4 });
    cut += el(sd, linU([[0, '#D79A48'], [0.28, '#F4CF8A'], [0.62, '#FBE7B8'], [1, '#FFF3D0']], ...c(0, side * wd * 0.5), ...c(0, -side * wd * 0.5)));
    const st = [];
    for (let k = 0; k < 9; k++) { const u = lerp(-h * 0.78, h * 0.78, k / 8) + R.pm(1.6), z = wd * 0.34 * (1 - (u / h) ** 2) * R.r(0.6, 1); st.push(poly(c.all([[u - 1.8, -z], [u + 1.8, z]]), false)); }
    cut += clip(sd, line(st.join(''), '#C98A3C', 0.9, { opacity: 0.5 }) + dabs(scatter(S, 8, R, 4), '#FFFDF0', 1.5, { opacity: 0.85 }) + dabs(scatter(S, 6, R, 4), '#C58A40', 1.3, { opacity: 0.55 }));
    // mép vỏ vểnh lên, sậm màu, bắt sáng
    const lip = side < 0 ? top : [[-h, 0.6], ...[...bot].reverse(), [h, -0.4]];
    const lp = open(c.all(lip.map(([u, z]) => [u, z + side * 0.5])));
    cut += line(lp, '#A65A1C', 2.7) + line(open(c.all(lip.map(([u, z]) => [u * 0.94, z + side * 1.3]))), '#FFD98C', 1, { opacity: 0.9 });
  });
  s += clip(d, cut);

  // phấn bột
  const fl = scatter(t.all([[-L * 0.8, -W * 0.7], [-10, -W * 0.8], [-10, W * 0.3], [-L * 0.8, W * 0.2]]), 24, R, 2.4);
  s += clip(d, elli(...t(-L * 0.62, side * W * 0.3), 17, 6.5, '#FFFBEA', rot, { opacity: 0.17 }) + dabs(fl, '#FFFDF2', 0.95, { opacity: 0.75 }));

  // mặt ruột xé
  const F = [], N = 22, q1 = R() * 6, q2 = R() * 6;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, k = 1 + 0.045 * Math.sin(3 * a + q1) + 0.05 * Math.sin(5 * a + q2) + 0.035 * Math.sin(9 * a + q1) + R.pm(0.07);
    const cs = Math.cos(a);
    F.push([1.5 + (cs < 0 ? 18 : 14) * k * cs, W * 0.94 * k * Math.sin(a)]);
  }
  const Q = t.all(F), fd = closed(Q, 0.13);
  // vỏ rách lởm chởm quanh mặt ruột
  s += el(fd, '#8E4A17', { opacity: 0.55, stroke: '#8E4A17', 'stroke-width': 3.6 });
  s += el(fd, radU([[0, '#FFFDF1'], [0.5, '#FFF4D6'], [0.82, '#FBE3AE'], [1, '#EFC883']], ...t(3, side * W * 0.18), W * 1.02));
  let f = '', hd = '';
  for (const [a, b] of scatter(inset(Q, 3.5), 14, R, 5.6)) {
    const p = R.chance(0.3) ? R.r(2.8, 4.4) : R.r(1, 2.2), z = p * R.r(0.5, 0.72), ro = rot + 90 + R.pm(28);
    hd += oval(a, b, p, z, ro);
  }
  f += el(hd, '#D3A255', { opacity: 0.9 }) + el(hd, '#F6DDAA', { transform: 'translate(.5 .8)' });
  const fib = [];
  for (let i = 0; i < 20; i++) { const a = R() * 6.28, k0 = R.r(0.5, 0.72), k1 = k0 + R.r(0.12, 0.26); fib.push(poly(t.all([[1.5 + 14 * k0 * Math.cos(a), W * 0.9 * k0 * Math.sin(a)], [1.5 + 14 * k1 * Math.cos(a + 0.05), W * 0.9 * k1 * Math.sin(a + 0.05)]]), false)); }
  f += line(fib.join(''), '#E3BB78', 0.8, { opacity: 0.5 }) + dabs(scatter(Q, 10, R, 5), '#FFFFFF', 1.8, { opacity: 0.8 });
  f += el(crescent(Q, { w: 3.4 }), '#B9782F', { opacity: 0.3 });
  s += clip(fd, f);
  return s;
}

// ---------------------------------------------------------------- viên xíu mại
function xiuMai(x, y, r, seed, drape) {
  const R = rng('xm' + seed), P = at(x, y).all(blobPts(r, r * 0.97, { seed: 'xm' + seed, n: 13, wob: 0.05, rough: 0.7 })), d = closed(P);
  // sốt dâng quanh chân viên
  let s = el(d, '#7C1206', { opacity: 0.28, stroke: '#7C1206', 'stroke-width': 5, transform: 'translate(2.6 4)' }) + el(d, '#6B0F05', { opacity: 0.42, stroke: '#6B0F05', 'stroke-width': 2, transform: 'translate(1.4 2.2)' });
  s += el(crescent(inset(P, -4.4), { dir: LO, w: 1.7, cut: 0.35 }), '#FFA266', { opacity: 0.75, transform: 'translate(1.2 1.8)' });
  const meat = radU([[0, '#FFD3A0'], [0.36, '#F2AF74'], [0.7, '#D57F47'], [0.92, '#A84E22'], [1, '#7E2E0F']], x - r * 0.3, y - r * 0.36, r * 1.42);
  let lump = '';
  for (const [a, b] of scatter(P, 38, R, r * 0.23)) { const g = R() * 6.28, q = r * R.r(0.02, 0.13); lump += `M${num(a)} ${num(b)}l${num(Math.cos(g) * q)} ${num(Math.sin(g) * q || 0.1)}`; }
  const knobs = (lo, hi, fill, o1, o2) => line(lump, lo, r * 0.2, { opacity: o1, transform: 'translate(.8 1.1)' }) + line(lump, hi, r * 0.2, { opacity: o2, transform: 'translate(-.5 -.6)' }) + line(lump, fill, r * 0.2);
  s += el(d, meat);
  let m = knobs('#7A2A0A', '#FFE8C4', meat, 0.42, 0.46);
  m += dabs(scatter(inset(P, 3), 7, R, r * 0.36).map(([a, b]) => [a, b, R.pm(1.6), R.pm(1.2)]), '#FFF3DA', r * 0.085, { opacity: 0.85 });
  m += el(crescent(P, { dir: LO, w: r * 0.4, pow: 1.1 }), '#7E1A06', { opacity: 0.34 });
  s += clip(d, m);
  // sốt cà chan lên viên
  const D = at(x, y).all(drape.map(([a, k]) => [Math.cos(a / 57.3) * k * r, Math.sin(a / 57.3) * k * r])), dd = closed(D);
  const sauce = radU([[0, '#FF7440'], [0.42, '#F04420'], [0.82, '#CC2A12'], [1, '#A81B0C']], x - r * 0.28, y - r * 0.34, r * 1.35);
  let c = el(dd, '#5E1204', { opacity: 0.4, transform: 'translate(1.1 1.9)' }) + el(dd, sauce);
  c += clip(dd, knobs('#8E1607', '#FFA070', sauce, 0.3, 0.42));
  c += el(crescent(D, { dir: LO, w: 1.7, e: 0.5 }), '#8E1307', { opacity: 0.45 }) + el(crescent(D, { w: 1.4, e: 0.9, cut: 0.2 }), '#FFB38A', { opacity: 0.85 });
  s += clip(d, c);
  // bóng ướt
  const hl = at(x - r * 0.4, y - r * 0.5, -40).all([[-r * 0.36, r * 0.03], [-r * 0.14, -r * 0.12], [r * 0.16, -r * 0.12], [r * 0.38, r * 0.02], [r * 0.14, r * 0.08], [-r * 0.14, r * 0.11]]);
  s += el(closed(hl), '#FFFFFF', { opacity: 0.92 }) + circ(x - r * 0.02, y - r * 0.72, r * 0.055, '#FFFFFF', { opacity: 0.9 }) + circ(x - r * 0.7, y - r * 0.1, r * 0.045, '#FFFFFF', { opacity: 0.8 });
  s += el(crescent(P, { dir: LO, w: 1.3, e: 1.5, cut: 0.55 }), '#FF9A62', { opacity: 0.6 });
  return s;
}

const tomatoBit = (x, y, rot, r, seed) => {
  const P = at(x, y, rot).all(blobPts(r, r * 0.68, { seed: 'tb' + seed, n: 8, wob: 0.13, sq: 2.8 }));
  return body(P, { fill: lin(['#FF8A5C', '#EE4522', '#B81F0E']), lo: '#7E1206', loW: 1.8, hi: '#FFD9C0', hiW: 1.3, hiE: 0.8, sh: 0.34, shC: '#5E0D04', shD: [0.9, 1.5] });
};

/**
 * Gọn file mà không đổi hình: nét đầu tròn khai báo một lần ở thẻ gốc, clipPath dùng lại path có sẵn,
 * đoạn cong nối trơn viết bằng lệnh s (điểm điều khiển là ảnh gương của đoạn trước).
 */
function slim(str) {
  const caps = ' stroke-linecap="round" stroke-linejoin="round"', ids = new Map();
  let o = str.replaceAll(caps, '').replace('<svg', '<svg' + caps);
  for (const [, id, d] of o.matchAll(/<path id="(\w+)" d="([^"]+)"\/>/g)) ids.set(d, id);
  o = o.replace(/(<clipPath id="\w+">)<path d="([^"]+)"\/>/g, (m, a, d) => (ids.has(d) ? `${a}<use href="#${ids.get(d)}"/>` : m));
  return o.replace(/ d="([^"]+)"/g, (_, d) => {
    let prev = null;
    return ` d="${d.replaceAll(' -', '-').replace(/([a-zA-Z])([^a-zA-Z]*)/g, (seg, c, rest) => {
      if (c !== 'c') { prev = null; return seg; }
      const v = rest.match(/-?(?:\d+\.?\d*|\.\d+)/g).map(Number), p = prev;
      prev = v;
      if (!p || Math.abs(p[4] - p[2] - v[0]) > 0.11 || Math.abs(p[5] - p[3] - v[1]) > 0.11) return seg;
      return 's' + v.slice(2).map(num).reduce((a, t) => a + (a && t[0] !== '-' ? ' ' : '') + t, '');
    })}"`;
  });
}

export default () => {
  const { x, y, r } = B, ri = r * BOWL_INNER, R = rng('bmxm');
  const A = { x: 181, y: 52, rot: 7, L: 122, W: 31, seed: 'a', cuts: [[-80, 0, 50, 14.5, -20], [-34, 1, 52, 16, -20]] };
  const C = { x: 199, y: 107, rot: -82, L: 106, W: 29.5, seed: 'c', cuts: [[-69, 0, 46, 14, 20], [-28, 0, 46, 15.5, 20]] };
  const shape = (q) => loafShape(at(q.x, q.y, q.rot), q.L, q.W, q.seed);

  const out = [];
  out.push(castShadow(closed(shape(A))), castShadow(closed(shape(C))), roundShadow(x, y, r, { dx: 5, dy: 8, grow: 8, o: 0.34 }));
  out.push(halfLoaf(A.x, A.y, A), halfLoaf(C.x, C.y, C));
  // bóng tô đổ lên bánh
  const onBread = (q) => clip(closed(shape(q)), circ(x + 3.4, y + 5, r + 2.6, '#4A1E05', { opacity: 0.2 }) + circ(x + 1.6, y + 2.4, r + 1.2, '#4A1E05', { opacity: 0.26 }));
  out.push(onBread(A), onBread(C));
  // vụn bánh
  for (const [a, b, k] of [[206, 63, 3], [213, 68, 1.7]]) {
    const q = at(a, b, k * 90).all(blobPts(k, k * 0.75, { seed: 'v' + a, n: 7, wob: 0.18 }));
    out.push(body(q, { fill: lin(['#FFFBEA', '#FBE7B8', '#DDAE62']), sh: 0.3, shC: '#0C3B22', shD: [0.8, 1.2] }));
  }

  // tô và sốt cà
  out.push(bowl(x, y, r));
  out.push(circ(x, y, ri, radU([[0, '#FF8A3C'], [0.45, '#F7672B'], [0.8, '#E24518'], [1, '#B9260C']], x + 6, y + 8, ri * 1.06)));
  // vệt sốt sánh
  const sw = [];
  for (let i = 0; i < 11; i++) { const a = R() * 360, k = ri * R.r(0.66, 0.93); sw.push(open(arcPts(x, y, k, a, a + R.r(14, 40), 5))); }
  out.push(line(sw.slice(0, 5).join(''), '#A51B0A', 2, { opacity: 0.3 }), line(sw.slice(5).join(''), '#FFB070', 1.6, { opacity: 0.55 }));
  // váng dầu điều
  const oil = scatter(arcPts(x, y, ri * 0.95, 0, 342, 20), 46, R, 4.6);
  out.push([[0, 20, 2.2], [20, 34, 3.6], [34, 44, 5.4]].map(([i, j, w]) => dabs(oil.slice(i, j), '#FFC65C', w, { opacity: 0.6 }) + (w > 3 ? dabs(oil.slice(i, j).map(([a, b]) => [a - w * 0.18, b - w * 0.18]), '#FFFFFF', w * 0.26, { opacity: 0.9 }) : '')));

  out.push(bowlShade(x, y, ri, { color: '#6E1206', o: 0.4 }));
  out.push(line(open(arcPts(x, y, ri * 0.955, 18, 78, 7)), '#FFB98C', 1.9, { opacity: 0.75 }));

  // cà chua xắt mềm trong sốt
  for (const [a, b, ro, k, sd] of [[x - 52, y + 5, 60, 5.6, 1], [x + 53, y + 4, 100, 5.8, 2], [x - 3, y + 57, 8, 5.4, 3], [x + 40, y - 39, 40, 5, 4], [x + 7, y + 55, 60, 3.6, 6]]) out.push(tomatoBit(a, b, ro, k, sd));

  // ba viên xíu mại
  out.push(xiuMai(x - 1, y - 29.5, 26.5, 1, [[2, 0.7], [24, 1.12], [44, 1.1], [60, 0.62], [88, 0.5], [112, 0.66], [140, 0.58], [168, 0.94], [186, 0.98], [206, 0.72], [244, 0.7], [285, 0.76], [325, 0.72]]));
  out.push(xiuMai(x + 28.5, y + 19.5, 26, 2, [[-32, 0.74], [-6, 0.66], [18, 0.84], [36, 0.6], [66, 0.62], [88, 1.12], [112, 1.12], [130, 0.66], [160, 0.56], [196, 0.7], [236, 0.72], [278, 0.7], [306, 0.98]]));
  out.push(xiuMai(x - 28, y + 22, 27, 3, [[0, 0.62], [24, 0.64], [48, 1.1], [70, 1.12], [92, 0.62], [122, 0.54], [148, 0.72], [166, 1.0], [184, 0.96], [206, 0.7], [250, 0.7], [292, 0.76], [330, 0.7]]));

  // hành lá và ngò
  const heap = (a, b, rx, ry, n, gap = 5.2) => scatter(at(x + a, y + b).all(blobPts(rx, ry, { seed: a, n: 10, wob: 0.12 })), n, R, gap);
  out.push(rings([...heap(-34, 25, 15, 12, 7, 6), ...heap(33, 25, 13, 11, 6, 5.8), ...heap(-9, -33, 12, 10, 5, 5.8)], R, 2.8));
  out.push(rings([...heap(-46, -14, 8, 10, 4), ...heap(47, -17, 7, 10, 4), ...heap(1, 50, 10, 6, 4), ...heap(-30, -45, 7, 6, 2), ...heap(56, 14, 3, 7, 2)], R, 2.3));
  out.push(coriander(x - 5, y + 14, { rot: -52, s: 0.92, seed: 4, leaves: 6 }));
  out.push(corianderLeaf(x - 3, y + 11, { rot: 160, s: 0.86, tone: 0 }), corianderLeaf(x - 2, y + 12, { rot: 78, s: 0.78, tone: 1 }));
  return slim(svg(out));
};
