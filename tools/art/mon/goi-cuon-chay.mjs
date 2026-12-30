// Gỏi cuốn chay: một cuốn nguyên và hai cuốn cắt đôi dựng mặt cắt lên, trên lá chuối lót mẹt tre, chén tương đậu phộng.
import {
  svg, rng, at, blobPts, closed, open, poly, lin, pattern, clip, el, line, g, dabs, crescent, inset, resample, scatter, lerp, num, LIGHT, TAU, DEG,
  met, sauceBowl, leaf, chilliSlice, acrossGrad,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const GOLD = ['#FFD777', '#F0A738', '#C4761A'], CREAM = ['#FFFDF0', '#FFF3D2', '#F0D9A4'];

/** Bao lồi, để nối miệng và đáy khúc cuốn thành một thân. */
function hull(pts) {
  const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(P), ...half(P.reverse())];
}
const ring = (r, wave, n, R) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = r * (1 + (i % 2 ? wave : -wave) + R.pm(wave * 0.6)); return [Math.cos(a) * q, Math.sin(a) * q]; });

/** Lá chuối cắt miếng, mép có vài chỗ rách theo gân. Gân dùng hoạ tiết lặp cho nhẹ file. */
function leafMat(x, y, rot, w, h) {
  const R = rng('mat'), t = at(x, y, rot), a = w / 2, b = h / 2, up = [], dn = [];
  for (let i = 0; i <= 8; i++) { const u = i / 8, k = 0.87 + 0.13 * Math.sin(Math.PI * u); up.push([lerp(-a, a, u) + R.pm(1.5), -b * k + R.pm(1.6)]); dn.push([lerp(a, -a, u) + R.pm(1.5), b * k + R.pm(1.6)]); }
  dn.splice(3, 0, [a * 0.34, b * 0.99], [a * 0.27, b * 0.72], [a * 0.28, b * 1.0]);
  const P = t.all([...up, [a + 2, -b * 0.3], [a + 1, b * 0.3], ...dn, [-a - 1, b * 0.35], [-a - 2, -b * 0.3]]), d = closed(P, 0.1);
  const vein = (k) => pattern(6, 40, '<path stroke="#1E6E2E" stroke-width="1.1" opacity=".42" d="M1.5 0v40"/><path stroke="#B4EA7A" stroke-width=".9" opacity=".5" d="M4.4 0v40"/>', `translate(${num(x)} ${num(y)}) rotate(${rot}) skewX(${k})`);
  const side = (k) => poly(t.all([[-a - 5, 0], [a + 5, 0], [a + 5, k * (b + 5)], [-a - 5, k * (b + 5)]]));
  const rib = open(t.all([[-a - 4, 0], [0, -0.7], [a + 4, 0]]));
  return el(d, '#0C3B22', { opacity: 0.3, transform: 'translate(2.2 3.6)' }) + el(d, lin(['#7CC64A', '#4BA43C', '#2C7F38'])) +
    clip(d, el(side(1), '#1B6A30', { opacity: 0.28 }) + el(side(-1), vein(-13)) + el(side(1), vein(13)) + line(rib, '#256F2E', 5.4, { opacity: 0.45, transform: 'translate(0 .8)' }) + line(rib, '#B9E57E', 3.2)) +
    el(crescent(P, { w: 2, e: 0.3 }), '#D7F5A5', { opacity: 0.6 });
}

/** Nhân mặt cắt bán kính 24 quanh gốc: xà lách, bún, đậu hũ chiên, cà rốt, bắp cải tím. */
function filling(seed, alt) {
  const R = rng('fill' + seed), r = 24, T = (pts) => pts.map((p) => [p[0] * r, p[1] * r]);
  const box = (cx, cy, w, h, rot) => { const q = 0.36; return T(at(cx, cy, rot).all([[-w * q, -h / 2], [w * q, -h / 2], [w / 2, -h * q], [w / 2, h * q], [w * q, h / 2], [-w * q, h / 2], [-w / 2, h * q], [-w / 2, -h * q]].map(([a, b]) => [a + R.pm(0.015), b + R.pm(0.015)]))); };
  let s = el(closed(T(ring(0.9, 0.028, 22, R))), lin(['#8FD648', '#4DAE36', '#227A33'])) + el(closed(T(ring(0.825, 0.04, 18, R))), lin(['#E4FAAC', '#B4E66C', '#74C246']));
  const core = closed(T(ring(0.755, 0.03, 16, R)));
  s += el(core, lin(['#4C9A34', '#3F9236', '#27752E']));
  // bún: đầu sợi tròn
  const area = T([[-0.74, 0.08], [-0.4, 0], [-0.08, 0.06], [0, 0.3], [0.04, 0.74], [-0.36, 0.7], [-0.7, 0.4]]), dots = dabs(scatter(area, 19, R, r * 0.14), '#FFFDF3', 4.1);
  let i = el(closed(area), '#CDBE92') + dots.replace('#FFFDF3', '#9E8B60').replace('<path', '<path opacity=".6" transform="translate(.4 .7)"') + dots;
  // bắp cải tím: sợi cong viền sáng
  let cab = '';
  for (const [a, b, q, z] of [[0.36, 0.22, 0.34, 6], [0.34, 0.39, 0.32, -5], [0.27, 0.56, 0.27, 5]]) cab += open(T(at(a, b, z + R.pm(8)).all([[-q, 0.06], [-q * 0.35, -0.06], [q * 0.35, -0.05], [q, 0.08]])));
  i += line(cab, '#3A0F48', 4.2, { opacity: 0.55, transform: 'translate(.4 .9)' }) + line(cab, '#82309A', 3.7) + line(cab, '#E0A8EA', 1.1, { transform: 'translate(-.2 -.6)' });
  // cà rốt que cắt ngang
  let car = '', edge = '';
  const cs = alt ? [[-0.56, -0.1, 0.24], [-0.54, -0.37, 0.22], [-0.29, -0.23, 0.26], [-0.27, -0.52, 0.23], [0.01, -0.58, 0.23], [0.29, -0.56, 0.2]] : [[-0.6, -0.06, 0.22], [-0.33, -0.12, 0.24], [-0.56, -0.32, 0.23], [-0.31, -0.39, 0.25], [-0.12, -0.6, 0.21], [0.14, -0.6, 0.23], [0.4, -0.54, 0.19]];
  for (const [a, b, z] of cs) { const P = box(a, b, z * 1.1, z, R.r(-32, 32)); car += poly(P); edge += poly([P[6], P[7], P[0], P[1]], false); }
  i += el(car, '#7A2A05', { opacity: 0.5, transform: 'translate(.6 1)' }) + el(car, '#FF8A1C') + line(edge, '#FFC876', 1);
  // đậu hũ chiên: viền vàng, ruột trắng
  const tf = alt ? box(0.24, -0.15, 0.68, 0.56, -11) : box(0.23, -0.18, 0.76, 0.52, 9), td = closed(tf, 0.1), ti = inset(tf, 1.7);
  i += el(td, '#5A2A05', { opacity: 0.45, transform: 'translate(.7 1.3)' }) + el(td, lin(GOLD)) + el(closed(ti, 0.1), lin(CREAM)) + dabs(scatter(inset(ti, 1.2), 5, R, 3.4), '#DDBF82', 1);
  return s + clip(core, i);
}
const FILL = [filling('p', false), filling('q', true)];

// Hai dáng thân dùng lại cho bốn khúc. ax/ay: vector xuống đáy, see: nhân thấy qua bánh tráng [vị trí ngang, loại].
const DANG = [
  { ax: 1, ay: 19, seed: 'a', see: [[-0.5, 'carot'], [-0.04, 'bun'], [0.48, 'cai']] },
  { ax: -1, ay: 18, seed: 'c', see: [[-0.5, 'bun'], [-0.06, 'dau'], [0.36, 'carot'], [0.62, 'cai']] },
];
/** Nửa cuốn dựng đứng. (x,y) tâm mặt cắt, s cỡ (1 = bán kính 25), turn/flip xoay lật phần nhân. */
function halfRoll(X, Y, { s: size = 1, dang = 0, turn = 0, flip = 1, kind = 0 } = {}) {
  const { ax, ay, seed, see } = DANG[dang], x = 0, y = 0, r = 25, k = 0.9;
  const ell = (px, py, q, w) => at(px, py).all(blobPts(r * q, r * q * k, { seed: w + seed, n: 16, wob: 0.018 }));
  const top = ell(x, y, 1, 'h'), P = resample(hull([...top, ...ell(x + ax * 0.55, y + ay * 0.55, 1.035, 'm'), ...ell(x + ax, y + ay, 0.95, 'g')]), 17), d = closed(P);
  const v = (u, v0, v1, sway = 0) => open([v0, (v0 + v1) / 2, v1].map((q, i) => [x + u * r + ax * q + (i - 1) * sway, y + r * k * Math.sqrt(Math.max(0, 1 - u * u)) + ay * q]));
  let s = el(d, '#0B2F14', { opacity: 0.2, transform: 'translate(3.4 5)' }) + el(d, '#0B2F14', { opacity: 0.34, transform: 'translate(1.6 2.6)' }) + el(d, lin(['#A9E063', '#6DBC40', '#2F8433']));
  let i = line(v(-0.8, 0, 0.9, 2) + v(0.8, 0, 0.85, -2) + v(-0.1, 0, 0.95, 3) + v(0.3, 0, 0.95, 2), '#23782D', 2.6, { opacity: 0.55 });
  const R = rng('see' + seed), bunch = (u, n, gap, a, b, z) => Array.from({ length: n }, (_, q) => v(u + (q - (n - 1) / 2) * gap, a + R.r(0, 0.1), b - R.r(0, 0.14), z * R.pm(1))).join('');
  for (const [u, c] of see) {
    if (c === 'bun') i += line(v(u, 0, 0.68, 1.2), '#FBFBE6', 8.6, { opacity: 0.95 }) + line(bunch(u, 3, 0.1, 0.04, 0.8, 1.4), '#93AE62', 0.8, { opacity: 0.7 });
    if (c === 'carot') i += line(bunch(u, 2, 0.14, 0, 0.84, 2.2), '#F7720C', 3);
    if (c === 'cai') i += line(bunch(u, 3, 0.09, 0, 0.8, 2.4), '#7C2A92', 1.9);
    if (c === 'dau') i += line(v(u, 0.1, 0.58, 0.6), '#B96A12', 10) + line(v(u, 0.1, 0.56, 0.6), '#FFC95C', 7.8);
  }
  i += el(d, acrossGrad(x + ax / 2, y, 90, r, [[0, '#FFFFFF', 0.8], [0.24, '#FFFFFF', 0.5], [0.6, '#FBFFEF', 0.4], [0.84, '#DCEBC0', 0.44], [1, '#7FA25C', 0.72]]));
  // nếp bánh tráng ôm thân
  const fold = (q, a0, a1, dy) => open([0, 0.33, 0.67, 1].map((u) => { const a = lerp(a0, a1, u) * DEG; return [x + ax * q + Math.cos(a) * r, y + ay * q + Math.sin(a) * r * k + dy * u]; }));
  const f = fold(0.5, 156, 64, 3.4) + fold(0.84, 114, 30, -3);
  i += line(f, '#4F8A3A', 1.1, { opacity: 0.28, transform: 'translate(.3 1)' }) + line(f, '#FFFFFF', 1, { opacity: 0.7 }) + line(v(-0.76, 0.16, 0.8), '#FFFFFF', 2.4, { opacity: 0.92 });
  s += i;
  // mặt cắt: mép bánh tráng rồi nhân
  s += el(closed(top), lin(['#FFFFFF', '#F6FAE9', '#D3DEBD'])) + g(FILL[kind], { transform: `scale(1.04 .94)rotate(${turn})${flip < 0 ? 'scale(-1 1)' : ''}` });
  s += el(crescent(top, { w: 1.9, e: 0.5, cut: 0.2 }), '#FFFFFF', { opacity: 0.95 });
  return g(s, { transform: `translate(${X} ${Y})${size === 1 ? '' : `scale(${size})`}` });
}

/** Cuốn nguyên nằm ngang, nhìn xuyên bánh tráng thấy đậu hũ, cà rốt, bắp cải tím, bún. */
function wholeRoll(x, y, { rot = 0, len = 100, w = 38, seed = 1 } = {}) {
  const R = rng('whole' + seed), t = at(x, y, rot), a = len / 2, b = w / 2;
  const P = t.all([[-a, -b * 0.42], [-a * 0.91, -b * 0.86], [-a * 0.7, -b], [-a * 0.2, -b * 1.03], [a * 0.4, -b * 1.01], [a * 0.84, -b * 0.93], [a * 0.97, -b * 0.6], [a * 1.02, 0], [a * 0.96, b * 0.64], [a * 0.8, b * 0.96], [a * 0.3, b * 1.03], [-a * 0.4, b * 1.03], [-a * 0.82, b * 0.94], [-a * 0.98, b * 0.55]]), d = closed(P);
  let s = el(d, '#0B2F14', { opacity: 0.2, transform: 'translate(3.4 5.4)' }) + el(d, '#0B2F14', { opacity: 0.34, transform: 'translate(1.6 2.8)' }) + el(d, lin(['#F1F8D6', '#D3EBA4', '#9CCB6C']));
  // lá xà lách bên dưới
  const lt = []; const N = 9;
  for (let i = 0; i <= N; i++) lt.push([lerp(-a * 0.9, a * 0.9, i / N), -b * 0.72 + (i % 2 ? 1.6 : -1.6)]);
  for (let i = 0; i <= N; i++) lt.push([lerp(a * 0.92, -a * 0.9, i / N), b * 0.8 + (i % 2 ? 1.6 : -1.4)]);
  let i = el(closed(t.all(lt)), lin(['#93D94E', '#57B53C', '#2E8E38'])), vein = '';
  for (let q = -0.8; q < 0.8; q += 0.26) vein += poly(t.all([[q * a, b * 0.1], [q * a + 8, b * 0.8]]), false) + poly(t.all([[q * a, -b * 0.1], [q * a + 8, -b * 0.7]]), false);
  i += line(vein, '#D9F79A', 1.1, { opacity: 0.7 });
  const strand = (y0, amp, x0 = -0.84, x1 = 0.86) => open(t.all([0, 1, 2, 3].map((q) => [lerp(x0, x1, q / 3) * a, y0 + R.pm(amp)])));
  let nd = ''; for (let q = 0; q < 4; q++) nd += strand(-b * 0.62 + q * 2.1, 1.1);
  i += line(nd, '#C9BE94', 2.5, { opacity: 0.6, transform: 'translate(.4 .8)' }) + line(nd, '#FFFFF6', 2.1);
  const pu = strand(b * 0.5, 1.5) + strand(b * 0.64, 1.3, -0.7, 0.8);
  i += line(pu, '#5A1C6C', 3.6) + line(pu, '#A54CB4', 1.9);
  let cr = '';
  for (const [cx, cy, l, z] of [[-0.45, 0.26, 40, 2], [0.36, 0.3, 46, -3], [-0.05, 0.12, 44, 1.5], [0.62, 0.1, 26, -4], [-0.7, 0.06, 20, 5]]) cr += poly(t.all(at(cx * a, cy * b, z).all([[-l / 2, 0], [l / 2, 0]])), false);
  i += line(cr, '#A83E05', 4, { opacity: 0.6, transform: 'translate(.4 .8)' }) + line(cr, '#FA7D14', 3.7) + line(cr, '#FFC063', 1, { opacity: 0.9, transform: 'translate(-.3 -.8)' });
  // ba miếng đậu hũ chiên
  [[-0.55, -0.24, -5], [-0.02, -0.28, 3], [0.52, -0.24, -3]].forEach(([cx, cy, z], n) => {
    const q = t.all(at(cx * a, cy * b, z).all(blobPts(11.6, 6.9, { seed: 'wt' + n, n: 12, wob: 0.03, sq: 6 }))), qd = closed(q, 0.12);
    i += el(qd, '#5A3205', { opacity: 0.4, transform: 'translate(.8 1.5)' }) + el(qd, lin(GOLD)) + el(closed(inset(q, 1.7), 0.12), lin(['#FFEDB4', '#FBCB69', '#EBA53C'])) + dabs(scatter(inset(q, 2), 5, R, 3), '#B8701C', 1.2, { opacity: 0.5 });
  });
  // bánh tráng mờ, hai đầu gấp lại nên đục hơn
  i += el(d, acrossGrad(x, y, rot, b, [[0, '#FFFFFF', 0.78], [0.2, '#FFFFFF', 0.28], [0.62, '#FBFFF0', 0.18], [0.86, '#DDEBC2', 0.4], [1, '#8FAE6C', 0.72]]));
  for (const k of [-1, 1]) {
    const cap = t.all([[k * a * 1.06, -b], [k * a * 0.78, -b * 1.1], [k * a * 0.72, -b * 0.2], [k * a * 0.79, b * 0.5], [k * a * 0.76, b * 1.1], [k * a * 1.06, b]]), e = open(cap.slice(1, 5));
    const pl = [-0.45, 0.05, 0.5].map((q) => poly(t.all([[k * a * 1.02, q * b * 0.5], [k * a * 0.82, q * b * 1.2]]), false)).join('');
    i += el(closed(cap), '#FFFFFF', { opacity: 0.36 }) + line(e, '#FFFFFF', 1.1, { opacity: 0.7 }) + line(pl, '#6F9650', 1, { opacity: 0.35, transform: 'translate(.4 .9)' }) + line(pl, '#FFFFFF', 1, { opacity: 0.85 });
  }
  s += clip(d, i) + el(crescent(P, { dir: LO, w: 3.4 }), '#3B6B2C', { opacity: 0.3 });
  s += line(open(t.all([[-a * 0.66, -b * 0.76], [-a * 0.3, -b * 0.82], [a * 0.14, -b * 0.79]])) + open(t.all([[a * 0.27, -b * 0.79], [a * 0.42, -b * 0.8]])), '#FFFFFF', 2.8, { opacity: 0.95 });
  return s + el(crescent(P, { w: 1.2, e: 0.2 }), '#FFFFFF', { opacity: 0.85 });
}

/** Lá xà lách nhỏ mép quăn, cuống quay về phía trái khi rot = 0. */
function salad(x, y, rot, a, b) {
  const R = rng('sl'), t = at(x, y, rot), N = 22;
  const L = Array.from({ length: N }, (_, i) => { const q = (i / N) * TAU, c = Math.cos(q), k = 1 + (c < -0.75 ? 0 : (i % 2 ? 0.075 : -0.055) + R.pm(0.03)); return [a * c * k, b * Math.sin(q) * k * (0.8 + 0.2 * ((c + 1) / 2))]; });
  const P = t.all(L), d = closed(P); let v = '';
  for (const u of [-0.5, -0.15, 0.2, 0.5]) for (const k of [-1, 1]) v += open(t.all([[u * a, 0], [(u + 0.2) * a, k * b * 0.36], [(u + 0.32) * a, k * b * 0.72]]));
  return el(d, '#0B2F14', { opacity: 0.32, transform: 'translate(1.8 3)' }) + el(d, lin(['#A9E15F', '#62BC3E', '#2B8C3C'])) + el(closed(t.all(L.map(([p, q]) => [p * 0.86, q * 0.84]))), lin(['#E2FAA2', '#A9E066', '#62B646']), { opacity: 0.9 }) +
    line(v, '#3D9440', 1.6, { opacity: 0.35, transform: 'translate(.8 1.2)' }) + line(v, '#F2FFCB', 1.4, { opacity: 0.85 }) + line(open(t.all([[-a * 0.96, 0], [0, -1], [a * 0.8, 0]])), '#F6FFDC', 3.4) + el(crescent(P, { w: 1.6, e: 0.5 }), '#F4FFD2', { opacity: 0.7 });
}

const HUNG = leaf(0, 0, { rot: -30, len: 29, w: 17, seed: 'g1' }), OT = chilliSlice(0, 0, { r: 5, rot: 10, seed: 1 });
export default () => svg([
  met(120, 118, 104),
  leafMat(114, 124, -17, 184, 122),
  salad(180, 143, 30, 28, 25),
  wholeRoll(88, 70, { rot: -17, len: 108, w: 41 }),
  sauceBowl(175, 80, 30, { kind: 'hoisin', dish: 'white', seed: 'gcc' }),
  g(HUNG, { transform: 'translate(175 148)rotate(-34)' }),
  g(HUNG, { transform: 'translate(177 150)rotate(42)scale(.92)' }),
  halfRoll(107, 115, { s: 0.98, dang: 1, turn: 12, kind: 1 }),
  halfRoll(57, 123, { dang: 0, turn: -8, flip: -1, kind: 0 }),
  halfRoll(137, 156, { s: 1.02, dang: 0, turn: -58, kind: 0 }),
  halfRoll(85, 162, { s: 1.04, dang: 1, turn: 38, kind: 1 }),
  g(OT, { transform: 'translate(177 177)' }),
  g(OT, { transform: 'translate(187 170)rotate(-40)scale(.8)' }),
], { shadow: { cx: 120, cy: 118, r: 104 } });
