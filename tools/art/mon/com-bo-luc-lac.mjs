// Cơm bò lúc lắc: bò cắt vuông áp chảo cháy cạnh bóng sốt, ớt chuông, hành tây, muối tiêu chanh.
import {
  svg, plate, bowl, riceMound, tomatoSlice, limeWedge,
  Pen, r1, num, TAU, rng, at, blobPts, closed, open, lin, el, line, dabs, crescent, inset, scatter, body, lerp, clamp, arcPts, LIGHT, DEG,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const RAMP = ['#2A0C05', '#50190B', '#7E3016', '#A74F27', '#D28A50'].map(hex);
/** Màu bò theo độ sáng 0..1. */
const beef = (v) => {
  const u = clamp(v) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(u));
  return '#' + RAMP[i].map((a, k) => Math.round(lerp(a, RAMP[i + 1][k], u - i)).toString(16).padStart(2, '0')).join('');
};
const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
/**
 * Đa giác bo mềm: mỗi góc một đường cong nối hai trung điểm cạnh, trung điểm xê dịch nhẹ cho ra mép thịt cắt tay.
 * Trả về d (chuỗi path) và pts (điểm nằm đúng trên đường, để tính mảng sáng).
 */
function soft(q, R, { k = 0.8, wob = 0.5 } = {}) {
  const n = q.length, m = q.map((p, i) => { const e = mix(p, q[(i + 1) % n], 0.5); return [e[0] + R.pm(wob), e[1] + R.pm(wob)]; });
  const pen = new Pen().M(...m[n - 1]), pts = [];
  q.forEach((p, i) => {
    const a = m[(i + n - 1) % n], b = m[i], c1 = mix(a, p, k), c2 = mix(b, p, k);
    pen.C(...c1, ...c2, ...b);
    pts.push([0, 1].map((z) => 0.125 * (a[z] + b[z]) + 0.375 * (c1[z] + c2[z])), b);
  });
  return { d: pen.Z().d, pts };
}
/** Nét cong ngắn gọn từ p tới q, điểm kéo c. */
const bend = (p, c, q) => `M${num(p[0])} ${num(p[1])}q${[c[0] - p[0], c[1] - p[1], q[0] - p[0], q[1] - p[1]].map(num).join(' ')}`;
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}

/**
 * Khối bò lúc lắc: hộp 3 chiều xoay tự do, chiếu thẳng từ trên.
 * yaw: xoay mặt trên; dir: hướng nghiêng trên tranh (90 = lộ mặt phía dưới); tilt: độ nghiêng.
 * pink: mặt bên lớn cắt đôi lộ ruột hồng; tone: sáng/tối riêng từng miếng.
 */
function cube(x, y, { yaw = 0, dir = 70, tilt = 34, s = 13, k = [1, 1, 0.9], seed = 1, pink = false, tone = 0 } = {}) {
  const R = rng('bo' + seed), cy = Math.cos(yaw * DEG), sy = Math.sin(yaw * DEG), cd = Math.cos(dir * DEG), sd = Math.sin(dir * DEG), ct = Math.cos(tilt * DEG), st = Math.sin(tilt * DEG);
  const rot = ([a, b, c]) => {
    const p = a * cy - b * sy, q = a * sy + b * cy, u = p * cd + q * sd, v = -p * sd + q * cd, U = u * ct + c * -st, Z = u * st + c * ct;
    return [U * cd - v * sd, U * sd + v * cd, Z];
  };
  const V = [];
  for (let i = 0; i < 8; i++) { const p = rot([(i & 1 ? 1 : -1) * s * k[0], (i & 2 ? 1 : -1) * s * k[1], (i & 4 ? 1 : -1) * s * k[2]]); V.push([x + p[0] + R.pm(s * 0.12), y + p[1] + R.pm(s * 0.12)]); }
  const F = [[[1, 0, 0], [1, 3, 7, 5]], [[-1, 0, 0], [0, 4, 6, 2]], [[0, 1, 0], [2, 6, 7, 3]], [[0, -1, 0], [0, 1, 5, 4]], [[0, 0, 1], [4, 5, 7, 6]], [[0, 0, -1], [0, 2, 3, 1]]]
    .map(([n, id]) => ({ n: rot(n), q: id.map((i) => V[i]) })).filter((f) => f.n[2] > 0.1).sort((a, b) => a.n[2] - b.n[2]);
  const M = F[F.length - 1], mc = [0, 1].map((z) => (M.q[0][z] + M.q[1][z] + M.q[2][z] + M.q[3][z]) / 4), H = soft(hull(V), R, { k: 0.84, wob: 0.8 }).d;
  let o = el(H, '#1E0802', { opacity: 0.2, transform: 'translate(3.6 6)' }) + el(H, '#1E0802', { opacity: 0.44, transform: 'translate(1.8 3)' }) + el(H, '#2E0E05'), bevel = '', fib = '', lite = '', P;
  F.forEach((f, i) => {
    // độ sáng làm tròn bậc để các miếng dùng chung gradient
    const main = f === M, b = Math.round(Math.max(0.3, (f.n[0] * -0.5 + f.n[1] * -0.62 + f.n[2] * 0.6 + 0.5) / 1.62 + tone + (f === M ? 0 : 0.12)) * 12) / 12, [A, B, C, D] = f.q;
    P = soft(inset(f.q, s * 0.03), R, { k: 0.86, wob: 0.7 });
    o += el(P.d, lin([beef(b + 0.2), beef(b - 0.18)]), main ? { stroke: '#3B1106', 'stroke-width': r1(s * 0.13), 'stroke-opacity': 0.55 } : {});
    if (pink && i === F.length - 2) o += el(soft(inset(f.q, s * 0.17), R).d, lin(['#F2A08A', '#D86A54', '#963A28']));
    // thớ thịt chạy dọc một chiều, xen sợi sẫm và sợi bóng
    const us = main ? [0.16, 0.31, 0.45, 0.6, 0.74, 0.87] : [0.34, 0.66];
    us.forEach((u, j) => {
      const a = mix(A, B, u + R.pm(0.05)), c = mix(D, C, u + R.pm(0.07)), t0 = R.r(0.12, 0.44), t1 = Math.min(0.9, t0 + R.r(0.26, 0.5)), m = mix(a, c, (t0 + t1) / 2), l = bend(mix(a, c, t0), [m[0] + R.pm(1.8), m[1] + R.pm(1.8)], mix(a, c, t1));
      main && j % 3 === 1 ? (lite += l) : (fib += l);
    });
    if (main) {
      // vết cháy xém dồn về mép khuất
      const sear = scatter(P.pts, 9, R, s * 0.26).filter(([p, q]) => (p - mc[0]) * LO[0] + (q - mc[1]) * LO[1] > s * 0.3);
      o += dabs(sear.map(([p, q]) => [p, q, R.pm(s * 0.16), R.pm(s * 0.16)]), '#260903', s * 0.3, { opacity: 0.34 });
    } else {
      // gờ bóng sốt nơi mặt bên giáp mặt trên
      const far = (e) => { const c = mix(...e, 0.5); return Math.hypot(c[0] - mc[0], c[1] - mc[1]); };
      const e = f.q.map((p, j) => [p, f.q[(j + 1) % 4]]).sort((g, h) => far(g) - far(h))[0], cen = mix(mix(A, C, 0.5), mix(B, D, 0.5), 0.5), q = e.map((p) => mix(p, cen, 0.18));
      bevel += open([mix(q[0], q[1], 0.16), mix(q[0], q[1], 0.84)]);
    }
  });
  const t = at(mc[0] - s * 0.2, mc[1] - s * 0.26, R.r(-36, -14), s / 13);
  return o + line(fib, '#260903', s * 0.085, { opacity: 0.5 }) + line(lite, '#F0B57E', s * 0.07, { opacity: 0.6 }) + line(bevel, '#F2A668', s * 0.11, { opacity: 0.62 }) +
    el(crescent(P.pts, { w: s * 0.22, e: s * 0.1, cut: 0.35 }), '#FFE8CA', { opacity: 0.92 }) +
    dabs([[...t(-3.4, 0.6), R.r(4, 6), R.r(-2.6, -1)]], '#FFDDB4', s * 0.19, { opacity: 0.55 }) + dabs([t(6.4, 0.6)], '#FFE8CA', s * 0.13, { opacity: 0.8 });
}

const PEP = {
  red: { f: ['#FF7A4C', '#EC2F17', '#A8130A'], rim: ['#FFCDA8', '#F98A62'], hi: '#FFF1E8', lo: '#7E0D06' },
  green: { f: ['#A9E551', '#4DB03A', '#1B7A30'], rim: ['#F0FBC8', '#BCE574'], hi: '#FBFFE8', lo: '#12561F' },
};
/** Miếng ớt chuông cắt vuông: vỏ bóng cong, lộ mép cùi dày ở một phía. */
function pepper(x, y, { rot = 0, s = 1, w = 24, h = 19, seed = 1, color = 'red' } = {}) {
  const c = PEP[color], R = rng('ot' + seed), t = at(x, y, rot, s), a = w / 2, b = h / 2, bow = R.r(1.6, 3.2), l = R.pm(1.4), r = R.pm(1.4);
  const P = t.all([[-a + 1, -b + 1 + l], [0, -b - bow], [a - 1, -b + 1 + r], [a + 1, -b + 4], [a, b - 2], [a - 2.4, b], [0, b - bow * 0.8], [-a + 2.4, b + 0.4], [-a, b - 2], [-a - 1, -b + 4]]);
  const rim = [[-a + 0.4, b - 4.6], [0, b - 4.4 - bow * 0.8], [a - 0.6, b - 4.8], [a - 0.4, b - 1.6], [a - 2.6, b - 0.5], [0, b - 0.6 - bow * 0.8], [-a + 2.6, b - 0.2], [-a + 0.6, b - 1.6]];
  return body(P, { fill: lin(c.f), sh: 0.4, shC: '#2A0C04', shD: [1.6, 2.7] }) + line(open(t.all(rim.slice(0, 3).map(([p, q]) => [p, q - 0.7]))), c.lo, 1.6 * s, { opacity: 0.5 }) + el(closed(t.all(rim)), lin(c.rim)) +
    el(crescent(P, { w: 2.4 * s, e: 1.5 * s, cut: 0.4 }), c.hi, { opacity: 0.88 }) +
    line(open(t.all([[-a * 0.3, -b * 0.28], [a * 0.05, -b * 0.5], [a * 0.44, -b * 0.36]])), c.hi, 1.5 * s, { opacity: 0.5 });
}
/** Hai lớp hành tây lồng nhau, trắng trong, đầu xém vàng. */
function onion(x, y, { rot = 0, s = 1, w = 34, seed = 1, layers = 2 } = {}) {
  const R = rng('hanh' + seed), t = at(x, y, rot, s);
  let o = '';
  for (let i = 0; i < layers; i++) {
    const a = (w / 2) * (1 - i * 0.2), u = 11 - i * 1.6, v = 4.4 - i * 0.6, dy = i * 6.4 + R.pm(0.5), dx = i * R.pm(2.4), q = R.pm(1.2);
    const f = (k) => [[-a * 0.95, 5.6 - k * 1.6], [-a * 0.56, lerp(v - 2, -u * 0.52, k) + 1.6], [q, lerp(v - 6.2, -u * 0.86, k) + 1.6], [a * 0.56, lerp(v - 2, -u * 0.52, k) + 1.6], [a * 0.95, 5.6 - k * 1.6]].map(([p, z]) => [p + dx, z + dy]);
    const P = t.all([...f(1), ...f(0).reverse()]), vein = (k) => { const [p, , m, , q] = t.all(f(k)); return bend(p, [2 * m[0] - (p[0] + q[0]) / 2, 2 * m[1] - (p[1] + q[1]) / 2], q); };
    o += body(P, { fill: lin(['#FFFFFF', '#FFF7E0', '#EBCF94']), sh: 0.36, shC: '#2A0C04', shD: [1.3, 2.3] }) + line(vein(0.38) + vein(0.66), '#C4A062', 0.8 * s, { opacity: 0.75 }) +
      line(open(t.all(f(0.86).slice(1, 4))), '#FFFFFF', 1.5 * s, { opacity: 0.95 });
  }
  return o;
}
/** Lá xà lách mép quăn: hai lớp màu dùng chung một đường viền cho nhẹ. Cuống ở phía trái khi rot = 0. */
function lettuce(x, y, { rot = 0, w = 86, h = 60, seed = 1 } = {}) {
  const R = rng('xl' + seed), t = at(x, y, rot), a = w / 2, b = h / 2, P = [], N = 26;
  for (let i = 0; i < N; i++) {
    const q = (i / N) * TAU, c = Math.cos(q), z = Math.sin(q), k = 1 + (c < -0.75 ? 0.02 : i % 2 ? 0.085 : -0.05) + R.pm(0.035);
    P.push([a * c * k, b * z * k * (0.8 + 0.2 * ((c + 1) / 2) ** 0.5)]);
  }
  const d = closed(t.all(P)), o = t(-a * 0.2, 0);
  let v = '';
  for (const u of [-0.6, -0.26, 0.1, 0.44]) for (const k of [-1, 1]) v += bend(t(u * a, 0), t((u + 0.24) * a, k * b * 0.3), t((u + 0.36) * a, k * b * 0.74));
  return el(d, '#1E2A08', { opacity: 0.14, transform: 'translate(3 5.2)' }) + el(d, '#1E2A08', { opacity: 0.3, transform: 'translate(1.5 2.6)' }) + el(d, lin(['#A2DD58', '#5FBC3F', '#2B8D3D']), { stroke: '#DDF7A6', 'stroke-width': 0.9, 'stroke-opacity': 0.8 }) +
    el(d, lin(['#E2F9A2', '#A9E066', '#66BA48']), { opacity: 0.88, transform: `translate(${num(o[0] * 0.16)} ${num(o[1] * 0.16)}) scale(.84)` }) +
    line(v, '#3D9440', 1, { opacity: 0.45, transform: 'translate(.8 1.2)' }) + line(v, '#F2FFCB', 1.4, { opacity: 0.85 }) + line(bend(t(-a * 0.94, 0), t(0, -b * 0.1), t(a * 0.76, 0)), '#F4FFD6', 3.2, { opacity: 0.95 });
}
/** Chén muối tiêu chanh. */
function saltDish(x, y, r) {
  const R = rng('muoi'), ri = r * 0.86, ring = (q) => arcPts(x, y, q, 0, 315, 8);
  const heap = at(x - r * 0.1, y + r * 0.08).all(blobPts(ri * 0.72, ri * 0.62, { seed: 'muoi', n: 10, wob: 0.07 }));
  return body(ring(r), { fill: '#FFFFFF', sh: 0.3, shC: '#12331E', shD: [1.6, 2.8] }) + bowl(x, y, r, { kind: 'green' }) + el(closed(ring(ri)), lin(['#C9D67A', '#E2EAA2', '#F4F7CC'])) +
    body(heap, { fill: lin(['#FFFFFF', '#FBFAF2', '#D4D2BE']), sh: 0.24, shC: '#5A5A20', shD: [0.8, 1.4] }) +
    dabs(scatter(heap, 26, R, 2), '#3B2A20', 1.2) + dabs(scatter(ring(ri * 0.84), 12, R, 3), '#5A4232', 1) + line(open(arcPts(x, y, ri * 0.86, 20, 64, 4)), '#FFFFFF', 1.3, { opacity: 0.85 });
}

export default () => {
  const R = rng('luclac');
  const rice = at(88, 85, -14).all(blobPts(46, 40, { seed: 'com', n: 14, wob: 0.05, rough: 0.5 }));
  const pool = at(144, 141).all(blobPts(51, 43, { seed: 'sot', n: 12, wob: 0.08, rough: 0.6 }));
  const dust = scatter(arcPts(139, 134, 45, 0, 330, 12), 24, R, 6);
  const art = [
    plate(),
    lettuce(64, 146, { rot: 112, w: 86, h: 62, seed: 4 }),
    lettuce(112, 184, { rot: 14, w: 80, h: 46, seed: 9 }),
    el(closed(inset(rice, -2)), '#6F8460', { opacity: 0.3 }),
    riceMound(88, 85, { pts: rice, seed: 3, loose: 5, density: 0.8 }),
    saltDish(161, 65, 21),
    limeWedge(188, 86, { rot: -58, s: 0.8 }),
    tomatoSlice(56, 134, { r: 15.5, seed: 2, rot: 10 }),
    tomatoSlice(67, 156, { r: 16.5, seed: 5, rot: 40 }),
    // sốt áo chảo loang dưới đống bò
    el(closed(pool), '#2A0E05', { opacity: 0.2, transform: 'translate(1.4 2.4)' }), el(closed(pool), lin(['#A85A22', '#7A3613', '#4E1D09']), { opacity: 0.88 }), el(crescent(pool, { dir: LO, w: 2.4, e: 1.4 }), '#F3B064', { opacity: 0.6 }),
    // lớp dưới
    onion(92, 123, { rot: -50, seed: 1 }),
    pepper(189, 124, { rot: 62, seed: 1, color: 'green' }),
    pepper(98, 170, { rot: 28, seed: 2, color: 'green' }),
    onion(193, 150, { rot: 92, seed: 2 }),
    pepper(147, 187, { rot: -6, seed: 3, color: 'red' }),
    cube(166, 108, { yaw: 22, dir: 58, tilt: 30, seed: 1, s: 12.5 }),
    cube(119, 107, { yaw: -18, dir: 112, tilt: 38, seed: 2, s: 12, tone: -0.06 }),
    cube(97, 147, { yaw: 30, dir: 84, tilt: 34, seed: 3, s: 13, pink: true }),
    cube(126, 173, { yaw: 12, dir: 66, tilt: 40, seed: 4, s: 12.5, tone: -0.08 }),
    cube(176, 143, { yaw: -26, dir: 50, tilt: 32, seed: 5, s: 13 }),
    cube(172, 172, { yaw: 34, dir: 82, tilt: 30, seed: 6, s: 12 }),
    // lớp trên
    pepper(142, 97, { rot: -12, seed: 5, color: 'red' }),
    pepper(108, 126, { rot: -58, seed: 6, color: 'red' }),
    pepper(160, 126, { rot: 34, seed: 7, color: 'green' }),
    cube(132, 127, { yaw: 42, dir: 76, tilt: 38, seed: 7, s: 14.5, tone: 0.03 }),
    cube(152, 149, { yaw: -8, dir: 62, tilt: 40, seed: 8, s: 14, pink: true }),
    cube(116, 153, { yaw: 16, dir: 98, tilt: 32, seed: 9, s: 13.5 }),
    onion(152, 171, { rot: -16, seed: 3, s: 0.92 }),
    onion(140, 109, { rot: 18, seed: 4, s: 0.92 }),
    dabs(dust, '#150602', 1.15, { opacity: 0.8 }),
  ].join('');
  // nét tròn đầu khai báo một lần ở nhóm ngoài cho file gọn
  const cap = ' stroke-linecap="round" stroke-linejoin="round"';
  return svg(`<g${cap}>${art.replaceAll(cap, '')}</g>`, { shadow: { cx: 120, cy: 118, r: 104 } });
};
