// Sinh tố bơ: ly eo cong đựng bơ xay sánh, vệt sữa đặc trên thành ly, nửa trái bơ còn hột tựa bên chân ly.
import {
  svg, rng, lerp, DEG, Pen, closed, open, at, tube, along, inset, crescent, clip,
  lin, linU, rad, radU, el, line, circ, elli, dabs,
} from '../kit.mjs';

const CX = 88;
const RIM_Y = 52, RIM = 46, RIM_RY = 7.4;
/** Nửa bề rộng ngoài của ly theo độ cao. */
const OUT = [[52, 46], [66, 43.6], [84, 39.6], [101, 37.2], [118, 37.6], [136, 41], [153, 43.6], [169, 42], [183, 34.5], [194, 22], [200, 14], [204.5, 12.2], [208.5, 15], [212, 25], [215.5, 34], [218, 36]];
/** Lòng ly (mép sinh tố). */
const IN = [[60, 41.4], [68, 39.7], [84, 36.2], [101, 33.8], [118, 34.2], [136, 37.6], [153, 40.2], [168, 38.8], [180, 32.4], [188, 22], [192, 11]];
const hwAt = (tab, y) => {
  if (y <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (y <= tab[i][0]) return lerp(tab[i - 1][1], tab[i][1], (y - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]));
  return tab[tab.length - 1][1];
};
const side = (tab, s, dx = 0) => tab.map(([y, w]) => [CX + s * (w + dx), y]);

// ---------------------------------------------------------------- hình ly
const K = 0.5523;
function glassPath() {
  const L = side(OUT, -1), R = side(OUT, 1).reverse();
  const p = new Pen().M(...L[0]).S(L);
  const bx = 36, by = 5.6, y = 218;
  p.C(CX - bx, y + by * K, CX - bx * K, y + by, CX, y + by).C(CX + bx * K, y + by, CX + bx, y + by * K, CX + bx, y);
  p.S(R);
  p.C(CX + RIM, RIM_Y - RIM_RY * K, CX + RIM * K, RIM_Y - RIM_RY, CX, RIM_Y - RIM_RY).C(CX - RIM * K, RIM_Y - RIM_RY, CX - RIM, RIM_Y - RIM_RY * K, CX - RIM, RIM_Y);
  return p.Z().d;
}
function liquidPath() {
  const L = side(IN, -1), R = side(IN, 1).reverse();
  const p = new Pen().M(...L[0]).S([...L, [CX, 194.4], ...R]);
  const [w, y, h] = [IN[0][1], IN[0][0], 6.4];
  p.C(CX + w, y - h * K, CX + w * K, y - h, CX, y - h).C(CX - w * K, y - h, CX - w, y - h * K, CX - w, y);
  return p.Z().d;
}

// ---------------------------------------------------------------- vệt sữa đặc quấn quanh thành ly
/** Dải sữa chạy chéo trên mặt trụ: a0..a1 là góc nhìn, y0..y1 độ cao, sag độ võng. */
function ribbon(R, { a0 = -82, a1 = 82, y0, y1, sag = 6, w = 3.4, drips = [] }) {
  const pts = [], n = 15, ph = R.r(0, 6);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = lerp(a0, a1, t) * DEG;
    const y = lerp(y0, y1, t) + sag * Math.cos(a) + Math.sin(t * 9 + ph) * 1.1;
    pts.push([CX + (hwAt(IN, y) + 0.6) * Math.sin(a), y]);
  }
  const wAt = (t) => w * (0.5 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.02)) + 0.24 * Math.sin(t * 13 + ph));
  let d = closed(tube(pts, wAt));
  for (const [t, len, dw] of drips) {
    const i = t * (n - 1), k = Math.min(n - 2, Math.floor(i)), x = lerp(pts[k][0], pts[k + 1][0], i - k), y = lerp(pts[k][1], pts[k + 1][1], i - k);
    const mv = (hwAt(IN, y + len) - hwAt(IN, y)) * ((x - CX) / hwAt(IN, y));
    const ln = along([[x, y + w * 0.35], [x + mv * 0.4 + 0.4, y + len * 0.5], [x + mv, y + len]], 8);
    // gốc loe hoà vào dải, thân thon, đầu giọt phình
    d += closed(tube(ln, (u) => dw * (u < 0.18 ? 1.9 - u * 5.5 : u < 0.72 ? 0.9 - (u - 0.18) * 0.4 : 0.68 + 0.62 * Math.sin(((u - 0.72) / 0.28) * 2.2)), { cap: true }));
  }
  return d;
}

function smoothie() {
  const R = rng('sinh-to-bo');
  const d = liquidPath();
  const milk = [
    ribbon(R, { y0: 66, y1: 92, sag: 9, w: 4.2, drips: [[0.3, 25, 1.9], [0.44, 13, 1.6], [0.7, 30, 2.1]] }),
    ribbon(R, { y0: 104, y1: 131, sag: 8, w: 3.5, drips: [[0.34, 15, 1.6], [0.56, 27, 2.1], [0.8, 14, 1.5]] }),
    ribbon(R, { y0: 147, y1: 163, sag: 9, w: 2.7, drips: [[0.42, 15, 1.6], [0.64, 10, 1.3]] }),
  ].join('');
  // dải bơ sậm và nhạt xoáy ngầm trong ly
  const swirl = [[84, 108, 5, '#A9C858', 0.5], [98, 116, 3, '#EEF4BE', 0.7], [132, 150, 6, '#A3C452', 0.42], [142, 158, 3, '#EEF4BE', 0.55], [170, 176, 4, '#9DBE4C', 0.4]]
    .map(([y0, y1, w, c, o]) => el(ribbon(R, { y0, y1, sag: 8, w }), c, { opacity: o })).join('');
  const bubbles = [];
  for (let i = 0; i < 16; i++) { const y = R.r(72, 184); bubbles.push([CX + hwAt(IN, y) * R.r(-0.8, 0.85), y]); }
  const inner = swirl
    + el(milk, '#6F9330', { opacity: 0.32, transform: 'translate(1.1 1.9)' })
    + el(milk, linU([[0, '#FFFDF3'], [0.6, '#FFF7DC'], [1, '#F3E3B0']], CX - 40, 0, CX + 40, 0))
    + dabs(bubbles, '#F4F8CF', 1.5, { opacity: 0.75 })
    // khối tròn của ly: tối dần về hai mép, phải đậm hơn
    + el(d, linU([[0, '#6E9A22', 0.42], [0.1, '#86AE33', 0.14], [0.26, '#FFFFFF', 0.14], [0.45, '#FFFFFF', 0], [0.68, '#7FA82C', 0.07], [0.9, '#6B9A22', 0.3], [1, '#4F7F16', 0.5]], CX - 42, 0, CX + 42, 0))
    + elli(CX + 4, 196, 44, 24, rad([[0, '#5E8A1C', 0.42], [0.55, '#5E8A1C', 0.2], [1, '#5E8A1C', 0]], [0.5, 0.5, 0.5]));
  return el(d, linU([[0, '#EDF3B0'], [0.35, '#DDE98F'], [0.75, '#C9DC70'], [1, '#B2CC55']], 0, 56, 0, 194)) + clip(d, inner);
}

/** Mặt sinh tố đánh sánh, vun lên thành gợn xoáy, rưới sữa đặc. */
function crown() {
  const y = 59.5, w = 41;
  const base = [[-w, 0], [-37, -4.6], [-29, -8.6], [-20, -11.4], [-11, -15.8], [-1, -18.6], [8, -17.2], [16, -13.2], [25, -9.8], [33, -7], [38.5, -3.6], [w, 0], [33, 4], [18, 6.4], [0, 7.2], [-18, 6.4], [-33, 4]];
  const T = at(CX, y), P = T.all(base), d = closed(P);
  const fold1 = closed(T.all([[-36, -2.6], [-24, -7.4], [-8, -8], [10, -6], [27, -5.4], [37, -2.4], [27, 0.6], [8, 1.6], [-14, 1], [-28, -0.4]]));
  const fold2 = closed(T.all([[-19, -9], [-9, -13], [2, -13.6], [12, -11], [21, -8.4], [11, -6.6], [-3, -6.8], [-13, -7.4]]));
  const tip = closed(T.all([[-9, -14.2], [-2, -18], [6, -17], [11, -14], [4, -12.4], [-4, -12.6]]));
  const milk = closed(tube(along(T.all([[-33, -2.4], [-22, 2.2], [-4, 3.4], [16, 1.4], [27, -3], [16, -5.6], [-2, -5], [-15, -6.6], [-9, -10], [3, -10.4], [10, -12.6], [3, -15.4]]), 34), (t) => 1.75 - 0.6 * t + 0.35 * Math.sin(t * 17)));
  return el(d, linU([[0, '#EDF4BD'], [0.55, '#D9E797'], [1, '#B9D067']], CX - 30, y - 20, CX + 34, y + 6))
    + clip(d, el(fold1, '#93B343', { opacity: 0.45, transform: 'translate(1 2)' }) + el(fold1, lin(['#F0F6C6', '#CADC7E']))
      + el(fold2, '#93B343', { opacity: 0.45, transform: 'translate(1 2)' }) + el(fold2, lin(['#F4F9D0', '#CFE087']))
      + el(tip, '#93B343', { opacity: 0.4, transform: 'translate(.8 1.6)' }) + el(tip, lin(['#F8FBDD', '#D6E592']))
      + el(milk, '#7D9C35', { opacity: 0.38, transform: 'translate(.8 1.5)' }) + el(milk, lin(['#FFFFFA', '#FBEFC8'])));
}

// ---------------------------------------------------------------- ống hút vàng gập đầu
function straw() {
  const A = [103, 62], B = [115.5, 25], C = [120.5, 17.6], D = [129, 15.2], E = [150, 14.2];
  const w = 5;
  const tubeD = (off, hw, p) => {
    const ln = along(p, 26), n = ln.length;
    const sh = ln.map((q, i) => { const a = ln[Math.max(0, i - 1)], b = ln[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] + ((b[1] - a[1]) / l) * off, q[1] - ((b[0] - a[0]) / l) * off]; });
    return closed(tube(sh, hw, { cap: false }), 0.12);
  };
  const path = [A, [109.4, 43], B, C, D, E];
  const d = tubeD(0, w, path);
  // nếp gấp khúc cong
  const ribs = along([[113.8, 30], B, C, D, [133, 15]], 9).map((q, i, l) => {
    const a = l[Math.max(0, i - 1)], b = l[Math.min(8, i + 1)], k = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / k, ny = (b[0] - a[0]) / k;
    return `M${(q[0] + nx * 5.3).toFixed(1)} ${(q[1] + ny * 5.3).toFixed(1)}L${(q[0] - nx * 5.3).toFixed(1)} ${(q[1] - ny * 5.3).toFixed(1)}`;
  }).join('');
  return el(d, linU([[0, '#FFD33B'], [1, '#F7B413']], 104, 20, 132, 40))
    + el(tubeD(-3.1, 1.9, path), '#D98A06', { opacity: 0.6 })
    + clip(d, line(ribs, '#C97E05', 1.5, { opacity: 0.55 }) + line(ribs, '#FFE98F', 0.8, { opacity: 0.8, transform: 'translate(1.3 -.5)' }))
    + el(tubeD(2, 1, path), '#FFF6C4', { opacity: 0.92 })
    + elli(150, 14.2, 2.4, 5, '#FFE27A', -2) + elli(150.3, 14.2, 1.5, 3.7, '#A9660A', -2);
}

// ---------------------------------------------------------------- lớp kính
function glassBack(d) {
  return el(d, linU([[0, '#DDF0E3'], [1, '#EAF6EE']], CX - 40, 0, CX + 40, 0), { opacity: 0.42 })
    + elli(CX, RIM_Y, RIM - 1, RIM_RY - 0.6, '#CFE6D6', 0, { opacity: 0.5 })
    + `<path fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity=".85" d="M${CX - RIM + 1} ${RIM_Y}a${RIM - 1} ${RIM_RY} 0 0 1 ${2 * RIM - 2} 0"/>`;
}

function foot() {
  // cổ và chân đế dày, bắt màu xanh của sinh tố
  const neck = closed([[CX - 21, 193.6], [CX - 13.6, 199.6], [CX - 11.2, 204.6], [CX - 14, 209], [CX, 211.6], [CX + 14, 209], [CX + 11.2, 204.6], [CX + 13.6, 199.6], [CX + 21, 193.6], [CX, 197.8]]);
  return elli(CX, 217.6, 35.2, 5.8, linU([[0, '#B9DDC4', 0.9], [0.35, '#F4FBF5', 0.85], [0.7, '#CBE7D2', 0.85], [1, '#8FC3A0', 0.9]], CX - 35, 0, CX + 35, 0))
    + el(neck, linU([[0, '#B5D27A', 0.75], [0.3, '#F1F8DC', 0.9], [0.62, '#CFE3A2', 0.75], [1, '#8DB65A', 0.8]], CX - 16, 0, CX + 16, 0))
    + el(closed([[CX - 26, 214.4], [CX - 12, 211.2], [CX + 4, 211.4], [CX + 17, 213], [CX + 6, 215.4], [CX - 12, 216]]), '#FFFFFF', { opacity: 0.75 })
    + el(closed([[CX - 6, 205], [CX + 2, 203.6], [CX + 8, 205], [CX + 2, 207.2]]), '#FFFFFF', { opacity: 0.6 })
    + line(`M${CX - 33} 219.4c12 4.6 54 4.6 66 0`, '#FFFFFF', 1.3, { opacity: 0.85 })
    + line(`M${CX - 28} 221.6c16 2.4 40 2.4 56 0`, '#5E9E78', 0.9, { opacity: 0.45 });
}

function glassFront(d) {
  const R = rng('hoi-nuoc');
  const edge = (s, y0, y1, dx) => open(along(OUT.filter(([y]) => y >= y0 && y <= y1).map(([y, w]) => [CX + s * (w + dx), y]), 9));
  // vệt sáng dài bên trái ôm theo eo ly
  const hl = tube(along(OUT.filter(([y]) => y >= 66 && y <= 169).map(([y, w]) => [CX - w * 0.74, y + 2]), 12), (t) => 2.7 * Math.sin(Math.PI * Math.min(0.97, 0.1 + t * 0.86)) ** 0.55);
  const hl2 = tube(along([[CX - 31.5, 176], [CX - 27, 183], [CX - 20.5, 189.6]], 6), (t) => 1.9 * Math.sin(Math.PI * (0.12 + t * 0.76)));
  const hr = tube(along(OUT.filter(([y]) => y >= 84 && y <= 169).map(([y, w]) => [CX + w * 0.84, y]), 10), (t) => 1.15 * Math.sin(Math.PI * (0.08 + t * 0.84)));
  const drops = [[-0.36, 98, 1.7], [-0.12, 126, 2.1], [0.3, 116, 1.5], [0.56, 100, 2], [0.62, 138, 1.6], [-0.42, 146, 1.6], [0.2, 172, 1.9], [-0.08, 183, 1.4], [0.06, 86, 1.3], [0.44, 78, 1.5]];
  const dr = drops.map(([k, y, r]) => {
    const x = CX + hwAt(OUT, y) * k, h = r * R.r(1.15, 1.45);
    return elli(x + 0.5, y + 0.9, r, h, '#4E7420', 0, { opacity: 0.32 }) + elli(x, y, r, h, lin([[0, '#DDEBA8'], [1, '#FBFFE9']]), 0, { opacity: 0.92 }) + circ(x - r * 0.32, y - h * 0.4, r * 0.34, '#FFFFFF');
  }).join('');
  return line(edge(-1, 52, 200, -0.7), '#FFFFFF', 1.4, { opacity: 0.8 })
    + line(edge(1, 52, 200, -0.7), '#7FB08C', 1.2, { opacity: 0.55 })
    + line(edge(1, 60, 190, -2.2), '#FFFFFF', 0.9, { opacity: 0.55 })
    + dr
    + el(closed(hl), '#FFFFFF', { opacity: 0.72 }) + el(closed(hl2), '#FFFFFF', { opacity: 0.6 }) + el(closed(hr), '#FFFFFF', { opacity: 0.38 })
    + `<path fill="none" stroke="#5E9E78" stroke-width="1" opacity=".4" d="M${CX - RIM + 0.6} ${RIM_Y + 1.4}a${RIM - 0.6} ${RIM_RY} 0 0 0 ${2 * RIM - 1.2} 0"/>`
    + `<path fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" opacity=".95" d="M${CX - RIM + 0.8} ${RIM_Y}a${RIM - 0.8} ${RIM_RY} 0 0 0 ${2 * RIM - 1.6} 0"/>`;
}

// ---------------------------------------------------------------- nửa trái bơ còn hột
function avocado(x, y, rot) {
  const R = rng('bo-sap');
  const half = [[1, -51], [11.5, -48.6], [19.5, -40.5], [23.6, -28], [28, -14], [34, 0], [38, 15], [36.8, 30], [29, 42.5], [15, 49.6], [0, 51], [-15, 49.4], [-28.6, 42], [-36.4, 29.5], [-37.6, 14.6], [-33.4, -0.4], [-27, -14.4], [-22.4, -28], [-17.6, -40.6], [-9.4, -48.8]];
  const T = at(x, y, rot);
  const face = T.all(half);
  // lưng vỏ nhô ra phía sau bên phải
  const skin = T.all(half.map(([a, b]) => [a * 1.02 + 6.4, b * 1.0 - 1.2]));
  const skinD = closed(skin);
  let s = el(skinD, linU([[0, '#5C8F35'], [0.5, '#38691F'], [1, '#1E4215']], x - 20, y - 50, x + 46, y + 40));
  const bumps = [], pits = [];
  for (let i = 0; i < 210; i++) {
    const k = R.r(0, half.length), a = half[Math.floor(k)], b = half[(Math.floor(k) + 1) % half.length], u = k % 1;
    const o = R.r(1.5, 6.6), q = [lerp(a[0], b[0], u) + o, lerp(a[1], b[1], u) - 1.2];
    if (q[0] > 8) (R.chance(0.5) ? bumps : pits).push(T(...q));
  }
  s += clip(skinD, dabs(pits, '#16330F', 1.7, { opacity: 0.55 }) + dabs(bumps, '#8DB853', 1.3, { opacity: 0.6 }) + line(closed(T.all(half.map(([a, b]) => [a * 1.02 + 4.8, b - 1.2]))), '#A9CF6A', 1, { opacity: 0.4 }));
  // mặt cắt: viền vỏ, lớp xanh sát vỏ, chuyển dần sang ruột vàng bơ
  s += el(closed(face), '#2F5E1C');
  const tones = [[1.5, '#79B231'], [2.6, '#92C341'], [3.8, '#A8CF51'], [5.2, '#BAD962'], [6.8, '#C9E073'], [8.6, '#D5E681'], [10.6, '#DFEA8D'], [12.8, '#E8EE98'], [15.2, '#F0F0A2'], [17.8, '#F6F1AA']];
  for (const [w, c] of tones) s += el(closed(inset(face, w)), c);
  const flesh = inset(face, 1.5);
  s += el(closed(flesh), linU([[0, '#FFFFFF', 0.3], [0.45, '#FFFFFF', 0], [1, '#6E8F1E', 0.22]], x - 30, y - 45, x + 28, y + 45));
  s += el(crescent(inset(face, 3), { w: 3, e: 1.2 }), '#FFFFFF', { opacity: 0.55 });
  // vệt dao mịn trên thịt bơ
  s += line(open(T.all([[-9, -34], [-13, -22], [-18, -10]])), '#FFFFFF', 2.6, { opacity: 0.6 }) + line(open(T.all([[-20.5, -4.5], [-22, -1]])), '#FFFFFF', 2.4, { opacity: 0.5 });
  s += line(open(T.all([[4, -38], [8, -26], [13, -13]])), '#C3D163', 1, { opacity: 0.55 }) + line(open(T.all([[10, -32], [13.6, -22]])), '#C3D163', 0.9, { opacity: 0.45 });
  // hốc và hột
  const [px, py] = T(0.4, 17);
  const cav = [], pit = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, e = 1 + 0.035 * Math.sin(a * 2 + 1) + 0.02 * Math.sin(3 * a);
    cav.push([px + 21.6 * e * Math.cos(a), py + 22 * e * Math.sin(a)]);
    pit.push([px + 0.3 + 18.6 * e * Math.cos(a), py + 0.2 + 19 * e * Math.sin(a)]);
  }
  s += el(closed(cav), lin([[0, '#A9B745'], [0.5, '#CBD36A'], [1, '#F6F3B4']]))
    + el(closed(pit), '#6B5A16', { opacity: 0.4, transform: 'translate(1.3 1.8)' })
    + el(closed(pit), radU([[0, '#D99A58'], [0.35, '#B4713A'], [0.72, '#83481F'], [1, '#5A2D11']], px - 6, py - 7, 29))
    + el(crescent(pit, { dir: [0.62, 0.785], w: 5.5 }), '#3F1C08', { opacity: 0.42 })
    + el(crescent(pit, { dir: [0.62, 0.785], w: 1.3, e: 2.6, cut: 0.45 }), '#E3A768', { opacity: 0.32 });
  const TP = at(px, py, rot);
  s += line(open(TP.all([[-3, -16], [2, -6], [1, 5], [5, 15]])) + open(TP.all([[7, -14], [10, -4], [9, 6]])) + open(TP.all([[-11, 2], [-8, 9], [-3, 14.6]])), '#5E3012', 0.8, { opacity: 0.4 });
  s += elli(px - 7.6, py - 8.8, 5.4, 3.1, '#FFF1D8', -42, { opacity: 0.85 }) + circ(px - 12, py - 1.8, 1.2, '#FFF1D8', { opacity: 0.7 });
  return { s, face, skin };
}

export default () => {
  const d = glassPath();
  const av = avocado(163, 169.5, -13);
  const shadow = elli(118, 220, 98, 12.5, rad([[0, '#0C3B22', 0.4], [0.55, '#0C3B22', 0.26], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]))
    + elli(CX + 3, 220.8, 46, 7, rad([[0, '#0C3B22', 0.4], [0.7, '#0C3B22', 0.3], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5])) + elli(171, 219.6, 42, 6.4, rad([[0, '#0C3B22', 0.55], [0.5, '#0C3B22', 0.38], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]));
  return svg([
    shadow,
    glassBack(d),
    foot(),
    smoothie(),
    straw(),
    crown(),
    glassFront(d),
    clip(d, el(closed(av.face), '#1E4A12', { opacity: 0.16, transform: 'translate(-5 3)' }) + el(closed(av.face), '#1E4A12', { opacity: 0.2, transform: 'translate(-2.4 1.6)' })),
    av.s,
  ]);
};
