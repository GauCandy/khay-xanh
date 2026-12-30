// Khoai tây lắc phô mai: hộp giấy kraft sọc xanh/vàng đầy khoai chiên phủ bột phô mai cam, chén tương cà.
import { rng, at, blobPts, closed, open, poly, Pen, lin, linU, rad, clip, el, line, elli, dabs, arcPts, crescent, softShadow, roundShadow, svg, num, g, lerp, clamp, DEG, LIGHT } from '../kit.mjs';

let R;

// ---- cọng khoai: lăng trụ vuông, mặt sáng + mặt tối + đầu cắt ----
const UP = [0.5, 0, 0.5, 1], SIDE = [0, 0.5, 1, 0.5];
const TONES = [
  { a: ['#F4A62B', '#FFE173', '#FFD54F', '#F9B833'], b: ['#C9721A', '#E79C27', '#DB8A1D', '#B8641A'], cap: ['#FFF3BE', '#FFD866'], hi: '#FFF6CC' },
  { a: ['#EE9A22', '#FFD960', '#FFCA42', '#F3A82A'], b: ['#BC6315', '#DC8C1F', '#CD7A19', '#A95715'], cap: ['#FFEDAE', '#FBC84E'], hi: '#FFEFB4' },
  { a: ['#DD8418', '#F9C043', '#F2AC2C', '#DE8C1E'], b: ['#A65210', '#C97618', '#B96715', '#944A12'], cap: ['#FFE39A', '#F0B23A'], hi: '#FFE49A' },
];

const O = '#F0620A';
const DUST = [
  [[0, O, 0.3], [0.22, O, 0], [0.5, O, 0.26], [0.72, O, 0], [1, O, 0]],
  [[0, O, 0], [0.12, O, 0.32], [0.34, O, 0], [0.62, O, 0.2], [1, O, 0]],
  [[0, O, 0.16], [0.3, O, 0], [0.42, O, 0.26], [0.6, O, 0], [1, O, 0.14]],
];

// nét không lặp lại thuộc tính: phải nằm trong <g fill="none" stroke-linecap="round">
const dots = (list, c, w) => {
  let d = '', X = 0, Y = 0;
  for (const p of list) {
    const x = Math.round(p[0] * 10) / 10, y = Math.round(p[1] * 10) / 10, dy = num(y - Y);
    d += (d ? 'm' : 'M') + num(x - X) + (dy[0] === '-' ? '' : ' ') + dy + 'h0'; X = x; Y = y;
  }
  return `<path stroke="${c}" stroke-width="${w}" d="${d}"/>`;
};

// chuỗi số path tương đối gọn
const rel = (ns) => ns.map(num).reduce((a, b) => a + (a && b[0] !== '-' ? ' ' : '') + b, '');
/** Đa giác kín; mỗi phần tử là [x,y] (thẳng) hoặc [mid, end] = cong bậc hai đi qua mid. dp = số lẻ. */
function shape(list, dp = 1) {
  const k = 10 ** dp, q = (v) => Math.round(v * k) / k;
  let [X, Y] = list[0].map(q), d = 'M' + rel([X, Y]);
  const S0 = [X, Y]; let e0 = S0;
  for (const p of list.slice(1)) {
    if (Array.isArray(p[0])) {
      const [m, e] = p, c = [2 * m[0] - (e0[0] + e[0]) / 2, 2 * m[1] - (e0[1] + e[1]) / 2], x = q(e[0]), y = q(e[1]);
      d += 'q' + rel([c[0] - X, c[1] - Y, x - X, y - Y]); X = x; Y = y;
    } else { const x = q(p[0]), y = q(p[1]); d += 'l' + rel([x - X, y - Y]); X = x; Y = y; }
    e0 = [X, Y];
  }
  return d + 'z';
}

/** Cọng khoai từ (x,y) theo hướng ang (0 = lên trên, + = sang phải). w = bề rộng tổng. */
function fry(x, y, ang, len, w, { tone = 0, bend = 0, sh = 0.34, loose = false } = {}) {
  const T = TONES[tone], dx = Math.sin(ang * DEG), dy = -Math.cos(ang * DEG);
  let nx = -dy, ny = dx; // pháp tuyến quay về phía tối
  if (nx * LIGHT[0] + ny * LIGHT[1] > 0) { nx = -nx; ny = -ny; }
  const wa = w * R.r(0.6, 0.68), wb = w - wa, k = w * R.r(0.2, 0.34);
  // q = dọc 0..1, s = ngang (0 = cạnh chung hai mặt)
  const P = (q, s, e = 0) => { const b = bend * 4 * q * (1 - q); return [x + dx * (q * len + e) + nx * (s + b), y + dy * (q * len + e) + ny * (s + b)]; };
  const j = () => R.pm(0.5);
  const A = [P(0, -wa), P(0.5, -wa + j()), P(1, -wa, k)];
  const M = [P(1, 0), P(0.5, j() * 0.6), P(0, 0)];
  const B = [P(1, wb, k * 0.7), P(0.5, wb + j()), P(0, wb)];
  const tip = P(1, wb - wa, k * 1.7);
  const v = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? UP : [0.5, 1, 0.5, 0]) : (dx > 0 ? [1, 0.5, 0, 0.5] : SIDE);
  const g4 = (c) => lin([[0, c[0]], [0.16, c[1]], [0.6, c[2]], ...(loose ? [[1, c[3]]] : [[0.8, c[3]], [1, '#94490F']])], v);
  const outer = shape([A[0], [A[1], A[2]], tip, B[0], [B[1], B[2]]]);
  let s = sh ? el(outer, '#6B2C05', { opacity: sh, transform: 'translate(1.9 1.7)' }) : '';
  s += el(outer, g4(T.b));
  s += el(shape([A[0], [A[1], A[2]], M[0], [M[1], M[2]]]), g4(T.a));
  // bột phô mai: lớp phủ cam loang dọc cọng, vệt bột bám và hạt li ti quanh vệt
  s += el(outer, lin(R.pick(DUST), v));
  s += `<path stroke="${T.hi}" opacity=".75" d="${poly([P(0.1, -0.3), P(0.95, -0.3)], false)}"/>`;
  let patch = ''; const mid = [], fine = [];
  for (let i = 0; i < 2; i++) {
    const q = lerp(0.42, 0.97, (i + R.r(0.1, 0.9)) / 2), h = R.r(3.5, 7.5) / len, a = -wa + R.r(-0.1, 1.6), b = wb * R.r(-0.3, 0.95), c = lerp(a, b, R.r(0.3, 0.7));
    // vệt bột mép lởm chởm, không tròn trịa
    const m = 11; patch += shape(Array.from({ length: m }, (_, z) => { const o = (z / m) * Math.PI * 2, r = R.r(0.55, 1.15); return P(clamp(q + Math.cos(o) * h * 1.25 * r, 0.03, 0.99), clamp(c + Math.sin(o) * (b - a) * 0.55 * r, -wa + 0.4, wb - 0.4)); }), 0);
    for (let z = 0; z < 5; z++) mid.push(P(clamp(q + R.pm(1.5) * h, 0.05, 0.98), R.r(-wa + 0.9, wb - 0.9)));
    for (let z = 0; z < 4; z++) fine.push(P(clamp(q + R.pm(2.6) * h, 0.05, 0.99), R.r(-wa + 0.6, wb - 0.6)));
  }
  s += el(patch, '#F2660B', { opacity: 0.5 }) + dots(mid, '#EE5C06', R.pick([1.6, 1.9])) + dots(fine, '#C23F04', 1);
  s += el(poly([A[2], tip, B[0], M[0]]), lin(T.cap));
  return s;
}

// ---- hộp giấy ----
const ROT = 7, t = at(103, 126, ROT);
const rim = (n = 9) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1; return [u * 59, -13 + 22 * (1 - u * u) ** 0.85]; });
const bot = (n = 9) => Array.from({ length: n }, (_, i) => { const u = 1 - i / (n - 1) * 2; return [u * 43, 83 + 8 * (1 - u * u)]; });

function carton() {
  const top = t.all(rim()), base = t.all(bot());
  const d = new Pen().M(...top[0]).S(top).L(...base[0]).S(base).Z().d;
  let s = el(d, '#FBEBC8');
  // sọc dọc thuôn về đáy
  const cols = ['#2FA04A', 0, '#FFC425', 0, '#2FA04A', 0, '#FFC425', 0, '#2FA04A'];
  const by = {}; const W = [1.25, 0.5, 1.05, 0.5, 1.25, 0.5, 1.05, 0.5, 1.25], sum = W.reduce((a, b) => a + b);
  let u = 0;
  cols.forEach((c, i) => {
    const a = (u / sum) * 2 - 1; u += W[i]; const b = (u / sum) * 2 - 1;
    if (c) by[c] = (by[c] || '') + poly(t.all([[a * 60, -16], [b * 60, -16], [b * 60, 12], [b * 42.5, 94], [a * 42.5, 94], [a * 60, 12]].map(([x, y], z) => (z === 2 || z === 5 ? [x * 0.955, y] : [x, y]))));
  });
  s += clip(d, Object.entries(by).map(([c, p]) => el(p, c)).join('') +
    // khối tròn: sáng trái, tối phải, tối dần xuống đáy
    el(d, linU([[0, '#FFFFFF', 0.12], [0.2, '#FFFFFF', 0.34], [0.42, '#FFFFFF', 0], [0.66, '#0C3B22', 0.06], [1, '#0C3B22', 0.46]], ...t(-56, 20), ...t(56, 34))) +
    el(d, linU([[0, '#5A2B08', 0.3], [0.2, '#5A2B08', 0]], ...t(0, -4), ...t(0, 88))) +
    el(d, linU([[0, '#0C3B22', 0], [1, '#0C3B22', 0.26]], ...t(0, 58), ...t(0, 92))));
  // nhãn kem hình miếng phô mai
  const c = t(-1, 50), L = t.all(blobPts(21, 20.5, { seed: 4, n: 14, wob: 0.01 }).map(([x, y]) => [x - 1, y + 50]));
  s += el(closed(L), '#0C3B22', { opacity: 0.22, transform: 'translate(1 1.6)' }) + el(closed(L), lin(['#FFFDF2', '#FFF3CF', '#EFDCA8']));
  const q = at(c[0], c[1], ROT - 4, 1.06);
  s += el(poly(q.all([[-13, 1], [9, -10], [13, -1], [13, 1]])), '#FFE27A') + el(poly(q.all([[-13, 1], [13, 0], [13, 10], [-13, 11]])), lin(['#FFB81F', '#F08A12']));
  s += [[-6, 6, 2.6], [3.5, 4.2, 1.8], [8.5, 8, 2]].map(([x, y, r]) => elli(...q(x, y), r, r * 0.9, '#D96F0C')).join('') + elli(...q(6, -4.2), 2.6, 1.4, '#F2B233', -14);
  // mép giấy kraft dày
  s += line(open(top), '#7A4517', 5.2, { opacity: 0.35, transform: 'translate(.8 2.2)' }) + line(open(top), '#C98F4E', 4.2) + line(open(top.map(([x, y]) => [x - 0.4, y - 0.9])), '#F6D7A2', 1.8);
  return s;
}

// ---- chén tương cà nhìn chếch ----
function ketchup(x, y) {
  const E = (dy, rx, ry, a0 = 0, a1 = 337.5, n = 16) => arcPts(x, y + dy, rx, a0, a1, n, ry);
  const wall = new Pen().M(x - 31, y);
  const side = [[x - 31, y], [x - 29, y + 14], [x - 21, y + 27], [x, y + 33.5], [x + 21, y + 27], [x + 29, y + 14], [x + 31, y]];
  const d = wall.S(side).Z().d;
  let s = el(d, linU(['#FFFFFF', '#EDF4E7', '#9DBA95'], x - 28, y, x + 30, y + 22));
  s += clip(d, line(open([[x - 32, y + 8], [x - 28, y + 15], [x - 19.6, y + 23.4], [x, y + 29], [x + 19.6, y + 23.4], [x + 28, y + 15], [x + 32, y + 8]]), '#2F9E44', 2.4));
  s += elli(x, y, 31, 22.5, lin(['#FFFFFF', '#F3F8EF', '#CBDAC5'])) + elli(x + 0.2, y + 0.6, 27, 18.8, lin(['#A9BDA3', '#E8F0E3', '#FFFFFF']));
  const sauce = E(2, 25.4, 16.8), sd = closed(sauce);
  s += el(sd, rad(['#FF5A34', '#E63217', '#B01B0B'], [0.4, 0.55, 0.7]));
  s += el(crescent(sauce, { w: 6, cut: -0.1 }), '#7A0F04', { opacity: 0.4 });
  // lọn sốt
  const sw = at(x + 5, y + 5, -8);
  s += line(open(sw.all([[-14, 1], [-5, -5], [7, -4], [10, 1], [3, 4.5], [-4, 2.4]])), '#A3170A', 3.4, { opacity: 0.55, transform: 'translate(.6 1.4)' });
  s += line(open(sw.all([[-14, 1], [-5, -5], [7, -4], [10, 1], [3, 4.5], [-4, 2.4]])), '#FF6440', 2.8);
  s += line(open(sw.all([[-11, -1.4], [-5, -5.4], [2, -5.8]])), '#FFD9C8', 1.5, { opacity: 0.9 });
  return s;
}

// ---- xếp khoai trong hộp ----
function pile() {
  const out = [];
  const row = (n, half, y, tone, l0, l1, fan, wd) => {
    const list = Array.from({ length: n }, (_, i) => {
      const u = (i / (n - 1)) * 2 - 1;
      return { u, x: u * half + R.pm(2), a: u * fan + R.pm(6), l: lerp(l1, l0, Math.abs(u) ** 1.6) + R.pm(8) };
    });
    // vẽ xen kẽ để cọng chồng nhau tự nhiên
    for (const i of R.shuffle(list.map((_, i) => i))) {
      const f = list[i], p = t(f.x - Math.tan(f.a * DEG) * (y + 8) * 0.9, y);
      out.push(fry(p[0], p[1], f.a + ROT, f.l, R.r(wd, wd + 1.8), { tone: Array.isArray(tone) ? R.pick(tone) : tone, bend: R.pm(2.6) }));
    }
  };
  row(9, 48, 16, [2, 2, 1], 98, 126, 34, 12);
  row(9, 48, 18, [1, 2, 0], 78, 106, 38, 12);
  row(8, 45, 20, [0, 0, 1], 58, 82, 33, 12.2);
  const top = (x, y, a, l, o) => { const p = t(x, y); out.push(fry(p[0], p[1], a + ROT, l, 12.6, { tone: 0, ...o })); };
  top(38, 8, -52, 66, { bend: 2 });
  top(-40, 6, 24, 54, { bend: -1.5 });
  top(12, 16, 58, 62, { bend: 2 });
  return g(out.join(''), HAIR);
}
const HAIR = { fill: 'none', 'stroke-linecap': 'round' };

export default () => {
  R = rng('khoai-lac-9');
  const back = t.all([[-57, -12], [-46, -24], [0, -32], [46, -24], [57, -12], [40, 20], [-40, 20]]);
  const foot = t.all([[-52, 20], [52, 14], [45, 84], [0, 92], [-45, 84]]);
  const kx = 188, ky = 177;
  // bột rơi trên bàn
  const crumbs = [...Array.from({ length: 16 }, () => [R.r(20, 52), R.r(172, 226)]), ...Array.from({ length: 12 }, () => [R.r(134, 160), R.r(198, 224)])];
  return svg([
    softShadow(foot, { dx: 9, dy: 7, grow: 8, o: 0.42, n: 11 }),
    roundShadow(kx, ky + 14, 28, { dx: 5, dy: 6, grow: 9, o: 0.36, ry: 19 }),
    dabs(crumbs, '#F0780F', 1.7, { opacity: 0.85 }), dabs(crumbs.slice(0, 20).map(([x, y]) => [x + R.pm(5), y + R.pm(5)]), '#D9540A', 1.2, { opacity: 0.8 }),
    el(closed(back), '#A85A18'),
    pile(),
    carton(),
    // khoai rơi trước hộp
    g(fry(18, 192, 116, 46, 12, { tone: 1, sh: 0.3, bend: -1.5, loose: true }) + fry(24, 218, 74, 44, 12.4, { tone: 0, sh: 0.3, bend: 1.2, loose: true }), HAIR),
    ketchup(kx, ky),
    // cọng khoai chấm tương
    g(fry(226, 137, 218, 44, 12.4, { tone: 0, bend: 1, sh: 0.25, loose: true }), HAIR),
    el(closed([[191, 172], [195, 168.4], [198.2, 164.6], [201.6, 166.4], [205.4, 167.4], [206.4, 171.6], [204, 176.4], [197, 178.4], [191.6, 176.6]]), '#8E1206', { opacity: 0.45, transform: 'translate(-.6 1.8)' }),
    el(closed([[191, 172], [195, 168.4], [198.2, 164.6], [201.6, 166.4], [205.4, 167.4], [206.4, 171.6], [204, 176.4], [197, 178.4], [191.6, 176.6]]), lin(['#FF6A44', '#E8351A', '#C9240F'])),
    line(open([[194.4, 171.8], [196.6, 169.6], [198.8, 167.6]]), '#FFD9C8', 1.5, { opacity: 0.9 }),
  ]);
};
