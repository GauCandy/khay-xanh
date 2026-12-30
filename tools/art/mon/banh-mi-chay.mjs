// Bánh mì nấm nướng: ổ bánh cắt đôi nằm song song trên lá chuối, lát nấm đùi gà nướng sốt nâu trào ra mép bánh.
// Nguyên liệu lặp lại được vẽ một lần rồi <use>; bản mẫu vẽ sẵn ở góc trung bình nên hướng sáng gần như không lệch.
import {
  rng, at, blobPts, closed, open, poly, lin, linU, clip, el, line, elli, dabs, crescent, inset, body, LIGHT, g, scatter, inPoly, num,
  svg, cucumberSlice, coriander, leaf,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const ROT = -23, K = 1.13;
/** Góc (tuyệt đối) của nấm mẫu. */
const NAM = 68;

const sym = (id, content) => `<g id="bmc-${id}">${content}</g>`;
const use = (id, [x, y], rot = 0, s = 1, sx = s) =>
  `<use href="#bmc-${id}" transform="translate(${num(x)} ${num(y)})${rot ? ` rotate(${num(rot)})` : ''}${s !== 1 || sx !== 1 ? ` scale(${sx}${sx === s ? '' : ` ${s}`})` : ''}"/>`;

/** Phần giống hệt nhau ở hai nửa bánh: cất vào kho defs, trả về <use>. */
const KHO = new Map();
const chung = (id, content) => { KHO.set(id, sym(id, content)); return `<use href="#bmc-${id}"/>`; };

/** Lát nấm đùi gà cắt dọc, nướng áo sốt nâu. Gốc ở (x,y), mũ xoè hướng theo rot, dài ~46 ở s=1. */
function nam(x, y, rot, s, seed, bend = 0) {
  const R = rng('nam' + seed), t = at(x, y, rot, s), b = (px) => bend * (px / 42) ** 2;
  const w = (pts, j = 0) => t.all(pts.map(([p, q]) => [p + R.pm(j), q + b(p) + R.pm(j)]));
  const P = w([[0, -6], [9, -7.8], [18, -7.4], [24.6, -8.4], [27.2, -12.2], [30.4, -16], [35.6, -15.6], [41, -10], [44.4, -2], [44, 5], [40, 11.8], [34.8, 16.2], [29.8, 15.8], [26.8, 12], [24.4, 8], [17, 7], [8, 7.6], [0, 6], [-1.8, 0]], 0.35);
  const d = closed(P), ria = w([[30, -14.6], [36, -11.6], [40, -5], [41.2, 1.4], [39.6, 7], [35, 12.4], [30, 14.8]]);
  const marks = [5.4, 13.6, 21.8].map((q) => open(w([[q - 3, 10], [q, 0], [q + 3, -10]], 0.3))).join('') + open(w([[29.6, 12], [33, 1], [35.6, -11]], 0.3));
  return body(P, { fill: lin(['#B8682A', '#7E3B14', '#4A1D07']), sh: 0.5, shD: [1.7, 2.9] }) +
    el(closed(inset(P, 1.5 * s)), lin(['#FFD493', '#E7A055', '#B5642A'])) +
    clip(d,
      line([-3.6, 0.2, 3.8].map((q) => open(w([[1, q], [14, q * 0.9], [26, q * 1.2], [35, q * 2.6]], 0.3))).join(''), '#9A5420', 0.9 * s, { opacity: 0.55 }) +
      line(open(w([[27, -10], [28.6, -5], [28.8, 0], [28.6, 5], [27, 10]])), '#8A4518', 2.4 * s, { opacity: 0.45 }) +
      line(marks, '#6E2E0B', 3.2 * s, { opacity: 0.7 }) + line(marks, '#371202', 1.3 * s, { opacity: 0.6 }) +
      line(open(ria), '#6E300E', 0.8 * s, { opacity: 0.4, transform: 'translate(-1.6 -1.2)' }) +
      line(open(w([[29, -18], [38, -14.6], [44.4, -5], [45.6, 2.4], [43, 10], [36, 17], [29, 19]])), lin(['#9A4E20', '#692C0F', '#3A1404']), 7.4 * s)) +
    el(crescent(P, { dir: LO, w: 2.6 * s }), '#4A1C05', { opacity: 0.3 }) +
    el(crescent(P, { w: 1.7 * s, e: 1.3 * s, cut: 0.6 }), '#FFF6DE', { opacity: 0.9 }) +
    line(open(w([[41.4, -6.4], [42.9, -0.6], [42, 5]])) + open(w([[39.8, 8.4], [38.6, 10.2]])), '#FFDDB0', 1.7 * s, { opacity: 0.9 }) +
    line(open(w([[8, -3.4], [11, -3.3]])) + open(w([[15.8, -3.2], [19, -3.2]])), '#FFF3D6', 1.5 * s, { opacity: 0.8 });
}

/** Mảnh lá chuối lót, gân thưa hơn bản trong kit cho nhẹ file. a, b = nửa rộng, nửa cao. */
function laChuoi(x, y, rot, a, b) {
  const R = rng('la'), t = at(x, y, rot), top = [], bot = [];
  for (let i = 0; i <= 8; i++) { const u = (i / 8) * 2 - 1, k = 0.93 + 0.07 * (1 - u * u); top.push([u * a + R.pm(1.4), -b * k + R.pm(1.8)]); bot.push([-u * a + R.pm(1.4), b * k + R.pm(1.8)]); }
  const P = t.all([...top, [a + 2, -b * 0.35], [a + 1, b * 0.3], ...bot, [-a - 1, b * 0.35], [-a - 2, -b * 0.3]]), d = closed(P, 0.13);
  const v = ['', ''];
  for (let q = -a - 14, i = 0; q < a + 8; q += 7, i++) for (const k of [-1, 1]) v[i % 2] += open(t.all([[q, 1.5 * k], [q + 7 + R.pm(1), k * b * 0.5], [q + 10, k * (b + 2)]]));
  const rib = (dy) => open(t.all([[-a - 4, dy], [0, dy - 0.7], [a + 4, dy]]));
  return el(d, '#0C3B22', { opacity: 0.2, transform: 'translate(1.8 3)' }) + el(d, lin(['#86CF4E', '#4FA93E', '#2A7C37'])) +
    clip(d, el(poly(t.all([[-a - 4, 0], [a + 4, 0], [a + 4, b + 6], [-a - 4, b + 6]])), '#1B6A30', { opacity: 0.26 }) + line(v[0], '#1E6E2E', 1.2, { opacity: 0.38 }) + line(v[1], '#A6E06C', 1, { opacity: 0.45 }) + line(rib(1), '#256F2E', 5.4, { opacity: 0.45 }) + line(rib(0), '#B9E57E', 3.2)) +
    el(crescent(P, { w: 2, e: 0.3 }), '#D7F5A5', { opacity: 0.6 });
}

/** Nhúm đồ chua: cà rốt, củ cải bào sợi, xếp ba lớp. */
function doChua(seed) {
  const R = rng('dc' + seed), t = at(0, 0, ROT);
  let s = '';
  for (let k = 0; k < 3; k++) {
    const c = ['', ''];
    for (let i = 0; i < 7; i++) {
      const q = 1 - k * 0.22, x = R.pm(15 * q), y = R.pm(8 * q), a = R() * Math.PI, L = R.r(7.5, 11.5), b = R.pm(5), u = Math.cos(a), v = Math.sin(a);
      c[(i + k) % 2] += open(t.all([[x - u * L, y - v * L * 0.8], [x - v * b, y + u * b], [x + u * L, y + v * L * 0.8]]));
    }
    s += line(c[0] + c[1], '#8A4A10', 3.6, { opacity: 0.5, transform: 'translate(.8 1.4)' }) + line(c[0], '#FA8418', 3.1) + line(c[1], '#FFFDF2', 3.1) + line(c[0], '#FFC57A', 0.9, { transform: 'translate(-.5 -.6)' }) + line(c[1], '#D9DDB4', 0.8, { transform: 'translate(.7 .9)' });
  }
  return s;
}

/** Vết nứt li ti trên vỏ bánh. */
function crackle(P, n, R) {
  let s = '';
  for (const [x, y] of scatter(P, n, R, 7)) {
    let a = ((ROT + R.pm(75)) * Math.PI) / 180, p = [x, y]; const L = [p];
    for (let i = 0; i < 3; i++) { a += R.pm(1); p = [p[0] + Math.cos(a) * R.r(2, 4.6), p[1] + Math.sin(a) * R.r(2, 4.6)]; if (!inPoly(P, ...p)) break; L.push(p); }
    if (L.length > 2) s += poly(L, false);
  }
  return s;
}

/** Nửa ổ bánh: mặt cắt ở phía -x, đầu nhọn ở +x, mép mở quay xuống. nhan(t) = nhân, tren(t) = phần nhân nằm trên cùng. */
function nua(x, y, seed, cutsAt, nhan, tren) {
  const R = rng('nua' + seed), t = at(0, 0, ROT, K);
  const vert = (stops, y0, y1) => linU(stops, ...t(0, y0), ...t(0, y1));
  const horiz = (stops) => linU(stops, ...t(-80, 0), ...t(84, 0));
  let s = '';
  // nửa dưới
  const B = t.all([[-74, -10], [-30, -12], [30, -12], [68, -6], [81, 1], [82, 9], [75, 18], [60, 27], [36, 33.4], [4, 36.4], [-34, 36.6], [-60, 35.6], [-76, 33], [-80, 18]]), bd = closed(B);
  s += body(B, { fill: vert([[0, '#F8D488'], [0.45, '#F3C26B'], [0.75, '#D08A35'], [1, '#93501C']], 10, 37), sh: 0.42, shC: '#0F2A12', shD: [2.4, 4.4] });
  s += clip(bd, el(bd, horiz([[0, '#9A5420', 0], [0.66, '#9A5420', 0], [1, '#7E3E12', 0.8]])) +
    line(open(t.all([[-68, 29.4], [-20, 31], [28, 28.4], [64, 17]])), '#FFEBB4', 1.7, { opacity: 0.6 }) + line(crackle(inset(B, 3), 12, rng('duoi')), '#8A4A18', 0.5, { opacity: 0.4 }));
  // ruột bánh nửa dưới
  const C = t.all([[-74, -10], [-20, -12], [40, -11], [70, -5], [78, 4], [70, 13], [46, 19.6], [8, 22.6], [-30, 23], [-74, 22.6]]);
  s += el(closed(C), vert(['#C98F45', '#FFF4D6'], 4, 20)) + el(crescent(C, { dir: LO, w: 1.7 }), '#FFF4D6', { opacity: 0.55 });
  s += el(closed(t.all([[-74, -12], [30, -12], [70, -6], [76, 4], [60, 9], [20, 13], [-30, 14], [-74, 13]])), '#6B3A12', { opacity: 0.42 });
  s = chung('duoi', s) + nhan(t);
  // nửa trên
  const T = t.all([[-77, -29], [-56, -33.4], [-24, -35.6], [10, -35.2], [38, -31.4], [61, -23.4], [76, -13], [83.4, -3], [80, 1.6], [66, 0.4], [40, -3.4], [8, -6], [-26, -7], [-56, -7], [-77, -6.4], [-80, -17]]), td = closed(T);
  let nap = el(td, '#3A1505', { opacity: 0.2, transform: 'translate(2.2 6)' }) + el(td, '#3A1505', { opacity: 0.32, transform: 'translate(1.1 4)' });
  nap += el(td, '#DDB974', { transform: 'translate(.8 3)' }) + el(td, '#FFF4D6', { transform: 'translate(.5 2.1)' });
  nap += el(td, vert([[0, '#EBAA4C'], [0.2, '#FFDE96'], [0.45, '#F8C766'], [0.76, '#EBA544'], [1, '#C97D2A']], -36, -3));
  nap += el(td, horiz([[0, '#9A5420', 0.22], [0.1, '#9A5420', 0], [0.68, '#9A5420', 0], [0.88, '#9A5420', 0.5], [1, '#7A3A10', 0.95]]));
  for (const [cx, cy, rx, ry, o] of [[-32, -15, 32, 6, 0.16], [34, -13, 26, 6, 0.2]]) nap += elli(...t(cx, cy), rx * K, ry * K, '#B0641F', ROT, { opacity: o });
  s += chung('nap', nap);
  let top = line(crackle(inset(T, 3), 34, R), '#8A4A18', 0.55, { opacity: 0.36 });
  // đường rạch bung ra
  for (const [cx, cy, L, a] of cutsAt) {
    const q = at(...t(cx, cy), ROT + a, K), h = L / 5;
    const S = q.all([[-L, 1.6], [-L * 0.55, -h * 0.72], [0, -h], [L * 0.55, -h * 0.74], [L, -0.6], [L * 0.6, h * 0.66], [0, h * 0.9], [-L * 0.6, h * 0.86]].map(([p, z]) => [p + R.pm(0.8), z + R.pm(0.5)])), sd = closed(S);
    top += el(sd, '#FFEBB8', { opacity: 0.85, transform: 'translate(-.9 -1.4)' }) + el(sd, '#8E4A18', { opacity: 0.5, transform: 'translate(.7 1.5)' }) + el(sd, lin(['#EFC67C', '#FBE7B8', '#F8DA9C']));
    const fib = Array.from({ length: 7 }, () => { const u = R.r(-0.75, 0.65) * L, v = R.pm(h * 0.5); return poly(q.all([[u, v], [u + R.r(3, 7), v + R.pm(0.9)]]), false); }).join('');
    top += clip(sd, line(open(q.all([[-L, 1], [-L * 0.5, -h * 0.8], [0, -h * 1.05], [L * 0.6, -h * 0.8], [L, -0.6]])), '#9A5420', 2.8, { opacity: 0.45 }) + line(fib, '#CF9A50', 0.6, { opacity: 0.55 }));
  }
  top += dabs(scatter(inset(T, 5), 40, R, 2.6), '#FFFFFF', 1, { opacity: 0.5 });
  s += clip(td, top) + el(crescent(T, { w: 2.4, e: 2.2, cut: 0.35 }), '#FFF8DE', { opacity: 0.85 });
  return g(s + matCat(t, R) + tren(t), { transform: `translate(${x} ${y})` });
}

/** Mặt cắt ổ bánh: viền vỏ, ruột xốp, lớp dưa leo - đồ chua - nấm. */
function matCat(t, R) {
  const vert = (stops) => linU(stops, ...t(0, -32), ...t(0, 36));
  const F = t.all(blobPts(12, 34.4, { seed: 'mc', n: 14, wob: 0.03 }).map(([p, q]) => [p - 76, q + 1.8]));
  let s = el(closed(F), vert(['#EDB45C', '#C9812F', '#8E4C1A']));
  const I = inset(F, 2.4), id = closed(I);
  s += el(id, vert(['#FFFAEA', '#FFF4D6', '#F3DDA9']));
  const holes = scatter(inset(I, 2.4), 22, R, 4.6);
  const lo = dabs(holes.map(([a, b]) => [a, b, R.pm(1), R.pm(1.6)]), '#DDB874', 1.8, { opacity: 0.75 }) + dabs(holes.map(([a, b]) => [a + 0.6, b + 0.9]), '#FFFFFF', 0.9, { opacity: 0.9 });
  let m = el(closed(t.all([[-91, -5], [-80, -8], [-62, -6], [-61, 6], [-62, 18], [-78, 20.4], [-91, 15]])), lin(['#7A3C14', '#4A1D07']));
  m += line(open(t.all([[-90, 16], [-82, 14], [-74, 16.6], [-61, 14.4]])), '#2F8F38', 5) + line(open(t.all([[-90, 15.2], [-82, 13], [-74, 15.6], [-61, 13.4]])), '#9ADD55', 2);
  const wh = [], or = [];
  [[-85, -2, 14], [-79, -4.4, -8], [-71, -3.4, 10], [-83, 1, 0], [-74, 0.6, -16], [-66, -1, 12]].forEach(([a, b, r], i) => (i % 2 ? wh : or).push(poly(t.all([[a - 3, b - r * 0.07], [a + 3, b + r * 0.07]]), false)));
  m += line(or.join(''), '#FF9A2E', 3) + line(wh.join(''), '#FFFDF0', 3);
  for (const [a, b, l, r] of [[-70, 5, 8, -8], [-82, 6.4, 8, 7], [-75, 10.4, 9, -3]]) {
    const P = at(...t(a, b), ROT + r, K).all([[-l, -1.6], [-l * 0.4, -2.7], [l * 0.5, -2.5], [l, -1.4], [l, 1.5], [l * 0.4, 2.6], [-l * 0.5, 2.5], [-l, 1.5]]);
    m += body(P, { fill: lin(['#B0642A', '#7A3C14', '#4A1D07']), sh: 0.45, shD: [0.6, 1.3], soft: false }) + el(closed(inset(P, 1.2)), lin(['#FFF0CE', '#FBD798', '#E5AC62']));
  }
  return chung('mat', s) + lo + chung('lop', clip(id, m) + el(crescent(F, { w: 1.3, e: 0.2, cut: 0.2 }), '#FFE9B4', { opacity: 0.8 }));
}

/** Một nửa nhân: nấm [mẫu, x, y, góc so với thân bánh, cỡ, lật], dưa leo [x, y, cỡ], lá [x, y, góc, cỡ], đồ chua [x, y, góc]. */
const nhan = (nams, duas, las, chuas) => (t) =>
  duas.map(([x, y, s = 1]) => use('dua', t(x, y), 0, s)).join('') +
  las.map(([x, y, a, s = 1]) => use('la', t(x, y), ROT + a, s)).join('') +
  chuas.map(([x, y, a, s = 1]) => use('chua', t(x, y), a, s)).join('') +
  nams.map(([k, x, y, a, s, lat]) => (k === 'nam3' ? use(k, t(x, y), a, s) : use(k, t(x, y), ROT + a - NAM * (lat ? -1 : 1), s, lat ? -s : s))).join('');

/** Rút gọn file: nét tròn khai báo một lần ở gốc, clipPath trỏ lại hình đã có trong defs. */
function gon(out) {
  const ids = new Map([...out.matchAll(/<path id="(\w+)" d="([^"]+)"\/>/g)].map(([, id, d]) => [d, id]));
  return out.replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replace('<svg ', '<svg stroke-linecap="round" stroke-linejoin="round" ')
    .replace(/(<clipPath[^>]*>)<path d="([^"]+)"\/>/g, (m, a, d) => (ids.has(d) ? `${a}<use href="#${ids.get(d)}"/>` : m));
}

export default () => {
  const box = closed(at(119, 117, -5).all([[-96, -83], [0, -86], [96, -83], [97, 0], [96, 83], [0, 86], [-96, 83], [-97, 0]]));
  const n1 = nhan(
    [['nam2', 55, -8, 98, 0.8], ['nam1', 27, -9, 88, 0.94], ['nam1', -47, -9, 92, 1], ['nam3', -23, 18, 0, 0.94]],
    [[-15, 5], [-2, 5], [10, 5]], [[54, 5, 44, 0.95], [67, -2, 26, 0.95], [-60, 6, 80, 0.9], [38, 4, 78, 0.95]], [[-30, 9, 0], [42, 8, 200, 0.8]]);
  const n2 = nhan(
    [['nam1', 57, -8, 100, 0.78], ['nam1', -10, -9, 98, 0.98], ['nam2', -36, -9, 84, 0.98], ['nam3', 18, 16, 2, 0.9]],
    [[-59, 7], [24, 4], [36, 3]], [[56, 4, 48, 0.9], [68, -2, 20, 0.95], [-26, 6, 96, 0.9]], [[10, 8, 180], [-48, 12, 0, 0.7]]);
  const bong = Array.from({ length: 9 }, (_, i) => el(box, '#0C3B22', { stroke: '#0C3B22', 'stroke-width': 15 - i * 1.8, opacity: 0.042, transform: 'translate(3.5 7.5)' })).join('');
  const A = nua(108, 73, 'A', [[-42, -20.4, 22, -15], [5, -20.6, 23, -13], [46, -15.6, 16, 6]], n1, (t) => use('ngo', t(41, 0), 26, 0.9));
  const B = nua(128, 149, 'B', [[-46, -20, 21, -14], [-1, -20.8, 23, -14], [42, -16.6, 18, 3]], n2, (t) => use('ngo', t(4, -1), 22));
  return gon(svg([
    '<defs>', ...KHO.values(), sym('nam1', nam(0, 0, NAM, 1, 'n1', 3)), sym('nam2', nam(0, 0, NAM, 1, 'n2', -4)), sym('nam3', nam(0, 0, ROT + 4, 1, 'n3', -3)),
    sym('dua', cucumberSlice(0, 0, { r: 14, k: 0.94, seed: 'c1' })), sym('chua', doChua('a')),
    sym('la', leaf(0, 0, { len: 27, w: 16, seed: 'a1' })), sym('ngo', coriander(0, 0, { rot: 50, s: 0.7, seed: 'k1', leaves: 5 })), '</defs>',
    laChuoi(119, 117, -5, 101, 88), A, B,
  ], { shadow: bong }));
};
