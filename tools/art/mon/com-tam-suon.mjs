// Cơm tấm sườn bì chả: dĩa trắng viền xanh, cơm tấm bên trái, sườn cốt lết nướng than gác lên cơm,
// chả trứng, bì trộn thính, mỡ hành, dưa leo cà chua, chén nước mắm ớt ở mép dĩa.
import {
  rng, at, svg, plate, sauceBowl, cucumberSlice, tomatoSlice,
  body, blobPts, closed, open, tube, along, inset, crescent, scatter, inPoly, bbox, clip, g, el, line, dabs, elli, lin, linU, radU, num, r1, lerp, LIGHT, TAU,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

// ---- vị trí các món trên dĩa
const CUC = [[43, 141, 15], [54, 157, 15.5], [70, 170, 16]];
const TOM = [92, 180, 16];
const MEAT = [[72, 104], [74, 88], [84, 74], [98, 65], [114, 61], [130, 63.5], [146, 60], [160, 51], [173, 48], [183, 56], [188, 72], [188.6, 91], [183, 107], [172, 118], [157, 122.5], [142, 130], [126, 139], [108, 142.5], [91, 137.6], [78.6, 124]];
const RIB = [[186, 118], [192.4, 102], [194, 83], [190.6, 65], [183.6, 49], [178, 35]];

// miếng sườn phóng nhẹ quanh tâm (134, 100) cho nổi bật
const K = 1.06, big = (p) => [134 + (p[0] - 134) * K, 99 + (p[1] - 99) * K];
const BIG = MEAT.map(big);

const pair = (a, b) => { const p = num(a), q = num(b); return p + (q[0] === '-' ? '' : ' ') + q; };
/** Nhiều hạt/vệt ngắn, ghi toạ độ tương đối cho nhẹ file. list [x, y, dx, dy]. */
function grains(list) {
  let d = '', X = 0, Y = 0;
  for (const [x, y, u, v] of list) {
    d += (d ? 'm' : 'M') + pair(x - X, y - Y) + 'l' + pair(u, v);
    X = r1(X + r1(x - X)); Y = r1(Y + r1(y - Y)); X = r1(X + r1(u)); Y = r1(Y + r1(v));
  }
  return d;
}

/** Cơm tấm úp chén: vòm hạt gãy ngắn, chỉ vẽ hạt ở phần không bị món khác che. */
function rice() {
  const R = rng('tam2'), P = at(82, 100).all(blobPts(54, 57, { seed: 'tam', n: 16, wob: 0.035, rough: 0.4 })), d = closed(P);
  const [x0, y0, x1, y1] = bbox(P), cx = 82, cy = 100, gap = 3.75, hideMeat = inset(BIG, 3), edge = inset(P, -0.8);
  const T = [[], [], []];
  let row = 0;
  for (let y = y0; y < y1 + 1; y += gap * 0.9, row++) {
    const line1 = [];
    for (let x = x0 + (row % 2 ? gap / 2 : 0); x < x1 + 1; x += gap) line1.push(x);
    if (row % 2) line1.reverse();
    for (const gx of line1) {
      const px = gx + R.pm(1.4), py = y + R.pm(1.4);
      if (!inPoly(edge, px, py) || inPoly(hideMeat, px, py) || CUC.some(([a, b, r]) => Math.hypot(a - px, b - py) < r - 1.5)) continue;
      const a = Math.sin(px * 0.09 + py * 0.05) * 1.9 + R.pm(1.2), L = R.r(0.5, 1.7), u = Math.cos(a) * L, v = Math.sin(a) * L;
      const lit = ((px - cx) / 54) * LIGHT[0] + ((py - cy) / 57) * LIGHT[1] + R.pm(0.34);
      if (R.chance(0.95)) T[lit > 0.12 ? 0 : lit > -0.42 ? 1 : 2].push([px, py, u, v]);
    }
  }
  let s = line(d, '#7F8F5C', 7, { opacity: 0.13 }) + line(d, '#A68A4A', 3.4, { opacity: 0.38 });
  s += body(P, { fill: radU([[0, '#FFFDF3'], [0.5, '#F6EBCB'], [1, '#D3BB82']], 66, 76, 76), sh: 0.34, shC: '#4A3208', shD: [2.4, 4], lo: '#A98C4C', loW: 10, loO: 0.4 });
  [[2, '#F1E4C0'], [1, '#FFF9E8'], [0, '#FFFFFF']].forEach(([i, c]) => { const q = grains(T[i]); s += line(q, '#A88A48', 2.65, { opacity: 0.5, transform: 'translate(.7 1)' }) + line(q, c, 2.5); });
  // bóng miếng sườn đổ lên cơm
  return s + clip(d, el(closed(BIG), '#5A3208', { opacity: 0.3, transform: 'translate(-2.5 3.5)' }) + line(closed(BIG), '#5A3208', 6, { opacity: 0.16 }));
}

/** Mỡ hành: hành lá xắt nhuyễn óng mỡ trong vùng P, thêm tóp mỡ vàng. */
function moHanh(P, { seed = 1, n = 30, gap = 3.9, size = 5, sheen = 0.4, fat = 4 } = {}) {
  const R = rng('mh' + seed), pts = scatter(P, n, R, gap);
  let s = '';
  if (sheen) s += el(closed(P), lin(['#DDE04A', '#A9BC22']), { opacity: sheen }) + el(crescent(P, { w: 2, e: 0.8 }), '#FFFFD2', { opacity: 0.8 });
  // cọng hành xắt xéo nằm lẫn
  const cut = scatter(P, Math.round(n * 0.55), R, 4.6).map(([a, b]) => { const q = R() * TAU, L = R.r(2.6, 4.6); return [a, b, Math.cos(q) * L, Math.sin(q) * L]; });
  s += dabs(cut, '#1C3A08', 3, { opacity: 0.32, transform: 'translate(.7 1.2)' }) + dabs(cut.filter((_, i) => i % 2), '#2B8F38', 2.7) + dabs(cut.filter((_, i) => !(i % 2)), '#58B53A', 2.7) + dabs(cut.map(([a, b, u, v]) => [a - 0.4, b - 0.6, u * 0.8, v * 0.8]), '#C9F08A', 0.7, { opacity: 0.85 });
  for (const [k, w, dk, md] of [[0, size, '#2C9A3A', '#C9EE92'], [1, size * 0.82, '#5DB93A', '#E6F9BC'], [2, size * 1.16, '#38A33A', '#D8F4A6']]) {
    const q = pts.filter((_, i) => i % 3 === k).map(([a, b]) => { const z = R() * TAU; return [a, b, Math.cos(z) * w * 0.2, Math.sin(z) * w * 0.2]; });
    s += dabs(q, '#1C3A08', w, { opacity: 0.34, transform: 'translate(.7 1.3)' }) + dabs(q, dk, w) + dabs(q, md, w * 0.6) + dabs(q, '#5FA83C', w * 0.2, { opacity: 0.8 }) + dabs(q.map(([a, b]) => [a - w * 0.24, b - w * 0.28]), '#FBFFE4', 0.9, { opacity: 0.9 });
  }
  for (const [a, b] of scatter(inset(P, 3), fat, R, 10)) s += body(at(a, b, R.r(0, 90)).all(blobPts(R.r(2.2, 3.4), R.r(1.8, 2.5), { seed: a, n: 7, wob: 0.16, sq: 2.8 })), { fill: lin(['#FFF0B8', '#F6C050', '#CC8420']), sh: 0.34, soft: false, shD: [0.9, 1.5] });
  return s;
}

/** Bì trộn thính: sợi da trong và thịt thái chỉ, rắc bột gạo rang. */
function bi(x, y, rot) {
  const R = rng('bi4'), t = at(x, y, rot), P = t.all(blobPts(31, 19, { seed: 'bi', n: 12, wob: 0.09 }));
  let s = body(P, { fill: '#EBCB92', lo: '#7A4A16', loW: 7, loO: 0.45, sh: 0.32, shD: [2, 3.4] });
  const C = ['#D8A65C', '#FBE6B8', '#EBC686', '#FFF4D6', '#FFFCF2'];
  for (let k = 0; k < 9; k++) {
    let d = '';
    for (let i = 0; i < 8; i++) {
      const a = R() * TAU, q = Math.sqrt(R()) * (0.78 - k * 0.03), cx = Math.cos(a) * 34 * q, cy = Math.sin(a) * 22 * q, b = R.pm(1.1) + (k % 3 === 0 ? 1.2 : 0), L = R.r(9, 14), bend = R.pm(6), c = Math.cos(b), z = Math.sin(b);
      const p = t(cx - c * L, cy - z * L), m = t(cx - z * bend, cy + c * bend), e = t(cx + c * L, cy + z * L);
      d += 'M' + pair(...p) + 'q' + pair(m[0] - p[0], m[1] - p[1]) + ' ' + pair(e[0] - p[0], e[1] - p[1]);
    }
    s += line(d, '#7A4A16', 2.3, { opacity: 0.42, transform: 'translate(.8 1.2)' }) + line(d, C[(k + 1) % 5], 1.9);
  }
  return s + dabs(scatter(P, 30, R, 3), '#B9742A', 1.1, { opacity: 0.8 }) ;
}

// Sườn cốt lết: xương sườn ôm mép phải và ló đầu lên trên, mép mỡ cháy cạnh ở bên trái và dưới.
function chop() {
  const R = rng('suon-tam'), O = MEAT.map(([a, b]) => [a + R.pm(1), b + R.pm(1)]), d = closed(O);
  const mid = along(RIB, 9), bw = (u) => 6.5 + 2.4 * Math.max(0, (u - 0.7) / 0.3) ** 1.5 + 0.8 * Math.max(0, (0.2 - u) / 0.2);
  const B = tube(mid, bw), bd = closed(B), [ex, ey] = mid[8];
  let s = el(d, '#3A1A08', { opacity: 0.16, transform: 'translate(4 10)' });
  s += body(B, { fill: lin(['#FFF6DC', '#F4D9A6', '#C48D4C']), lo: '#7A4518', loW: 4.4, hi: '#FFFFFF', hiW: 2.2, sh: 0.36, shD: [2, 3.6] });
  s += clip(bd, elli(ex - 0.4, ey + 0.2, 6, 4.2, '#E2B679', 16) + elli(ex - 0.2, ey + 0.6, 3.8, 2.4, '#B87A42', 16, { opacity: 0.9 }) +
    dabs(scatter(B, 14, R, 4).map(([a, b]) => [a, b, R.pm(1), R.pm(2.4)]), '#96561F', 1.1, { opacity: 0.5 }) + line(open(mid.slice(0, 7).map(([a, b]) => [a - 4, b + 1])), '#7A340C', 6, { opacity: 0.45 }));
  // bề dày miếng thịt
  s += el(d, '#5B2207', { transform: 'translate(1 5)' }) + el(d, '#AE5A1E', { transform: 'translate(.6 2.8)' });
  s += el(d, linU([[0, '#FDC062'], [0.32, '#EE983C'], [0.66, '#CF6C22'], [1, '#9A430F']], 92, 56, 162, 144));
  let t = '';
  // dải mỡ rìa trái-dưới, trong và vàng
  const fat = [[146, 131], [127, 139], [108, 141.6], [91, 136], [79, 123], [73.4, 104], [76.4, 88.6], [87, 75], [100, 66]];
  t += line(open(fat), '#8E3D0E', 12.5, { opacity: 0.4 }) + line(open(fat), '#FBC468', 9) + line(open(fat), '#FFE6AC', 3, { opacity: 0.8, transform: 'translate(-.4 -1)' });
  // thớ thịt
  const f1 = [], f2 = [];
  for (const [x, y] of scatter(inset(O, 7), 66, R, 4.6)) {
    const a = -0.62 + (x - 130) * 0.007 + (y - 98) * 0.006 + R.pm(0.22), L = R.r(3, 8);
    (R.chance(0.45) ? f1 : f2).push([x, y, Math.cos(a) * L, Math.sin(a) * L]);
  }
  t += dabs(f1, '#94400E', 1.1, { opacity: 0.45 }) + dabs(f2, '#FFD488', 1, { opacity: 0.6 });
  // gân chia múi thịt
  const seam = [[149, 58], [151, 73], [159, 87], [170, 96], [184, 100]];
  t += line(open(seam), '#7A300A', 3, { opacity: 0.5 }) + line(open(seam.map(([a, b]) => [a - 1.5, b + 0.8])), '#FFD694', 1.8, { opacity: 0.9 });
  // vệt vỉ nướng: đậm nhạt không đều, có chỗ đứt
  const bar = ['', ''];
  [[82, 0, 1], [101, 0, 1], [119, 0, 1], [138, 0, 1], [157, 0, 1], [174, 0, 1]].forEach(([x, a, b], i) => {
    const y0 = 150, y1 = 44, f = (u) => [x - 14 + 34 * u + Math.sin(u * 3 + i) * 1.6, lerp(y0, y1, u)], u = (k) => lerp(a, b, k);
    bar[i % 2] += closed(tube([0, 0.2, 0.42, 0.62, 0.82, 1].map((k) => f(u(k))), (k) => (i % 2 ? 1.8 : 2.6) + R.pm(0.9)));
  });
  t += bar.map((b, i) => line(b, '#8E3A0C', 4, { opacity: 0.32 }) + el(b, i ? '#5E260A' : '#451805', { opacity: i ? 0.7 : 0.86 }) + line(b, '#FFBE6A', 0.7, { opacity: 0.4, transform: 'translate(-1.5 -.8)' })).join('');
  // cháy cạnh
  const rim1 = inset(O, 6);
  t += dabs(scatter(O, 130, R, 3).filter(([a, b]) => !inPoly(rim1, a, b)).slice(0, 30).map(([a, b]) => [a, b, R.pm(2.6), R.pm(2)]), '#3A1203', 2.4, { opacity: 0.55 });
  // sả tỏi băm bám mặt
  const bits = scatter(inset(O, 8), 40, R, 6), hi = bits.slice(0, 26).map(([a, b]) => [a, b, R.pm(1.5), R.pm(1)]);
  t += dabs(hi, '#4A1804', 1.9, { opacity: 0.5, transform: 'translate(.6 .9)' }) + dabs(hi, '#FFE6A4', 1.5) + dabs(bits.slice(26), '#5A1E05', 1.7, { opacity: 0.6 });
  s += clip(d, t);
  s += el(crescent(O, { dir: LO, w: 7 }), '#4A1804', { opacity: 0.36 }) + el(crescent(O, { w: 2.2, e: 0.9, cut: 0.3 }), '#FFF6D6', { opacity: 0.85 });
  // mật bóng
  const G = [[[91, 80], [100, 72.6], [112, 69.6]], [[118, 69.6], [123, 70]], [[157, 60], [166, 56], [174, 57.6]], [[83.6, 100], [84, 109], [88.6, 118]], [[131, 80], [140, 78.6]], [[163, 106], [175, 104.6]], [[108, 128], [121, 126]]];
  return s + el(G.map((L) => closed(tube(along(L, 4), (u) => 2 * Math.sin(Math.PI * (0.12 + 0.76 * u))))).join(''), '#FFFCEC', { opacity: 0.9 });
}

/** Lát chả trứng hấp nằm nghiêng: lớp lòng đỏ óng phía trên, thân thịt trứng lẫn miến và nấm mèo. */
function cha(x, y, rot, seed) {
  const R = rng('cha' + seed), t = at(x, y, rot), k = 0.15;
  const P = t.all([[-26, -13], [-13, -15], [2, -15.6], [16, -15], [26, -12.6], [28, -4], [26.6, 6], [24, 12.6], [10, 14.4], [-6, 14.6], [-21, 13.4], [-25.6, 5], [-27.6, -4]]), d = closed(P, k);
  const Y = closed(t.all([[-31, -20], [0, -22], [31, -20], [31, -4.6], [20, -3.4], [10, -5.4], [0, -3.8], [-10, -5.6], [-20, -3.6], [-31, -5.4]]));
  const spots = scatter(t.all([[-26, -2], [26, -2], [24, 13], [-24, 13]]), 40, R, 3), pick = (a, b, u, v) => spots.slice(a, b).map(([p, q]) => [p, q, R.pm(u), R.pm(v)]);
  let mien = '';
  for (const [p, q] of spots.slice(0, 11)) { const a = R() * TAU, L = R.r(4, 7); mien += 'M' + pair(p, q) + 'q' + pair(Math.cos(a) * L * 0.5 + R.pm(2.4), Math.sin(a) * L * 0.5 + R.pm(2.4)) + ' ' + pair(Math.cos(a) * L, Math.sin(a) * L); }
  return el(d, '#3A1A08', { opacity: 0.15, transform: 'translate(3 6)' }) + el(d, '#3A1A08', { opacity: 0.3, transform: 'translate(1.6 3.4)' }) + el(d, '#9A5F35', { transform: 'translate(.8 1.8)' }) + el(d, lin(['#F6CF9E', '#E2AC78', '#BE7F4E'])) +
    clip(d, dabs(pick(11, 22, 1.8, 1.2), '#5A3420', 2, { opacity: 0.85 }) + dabs(pick(22, 30, 1.2, 1), '#F07F2E', 1.9, { opacity: 0.9 }) + line(mien, '#FFF6DF', 1.2, { opacity: 0.9 }) + dabs(spots.slice(30), '#A8683C', 1.6, { opacity: 0.5 }) +
      el(Y, '#8E4A14', { opacity: 0.35, transform: 'translate(.4 1.8)' }) + el(Y, linU([[0, '#FFDB4A'], [0.5, '#FFB51E'], [1, '#F08A14']], ...t(-24, -18), ...t(20, 0))) + dabs(scatter(t.all([[-24, -12], [24, -12], [24, -7], [-24, -7]]), 9, R, 4), '#FFEE9C', 1.6, { opacity: 0.8 })) +
    line(open(t.all([[-21, -11.6], [-8, -12.8], [6, -13]])), '#FFFDE6', 2, { opacity: 0.92 }) + line(open(t.all([[11, -12.8], [14, -12.6]])), '#FFFDE6', 2, { opacity: 0.92 });
}

const onRice = [[50, 62], [60, 56], [68, 62], [67, 73], [71, 84], [66, 96], [69, 108], [60, 117], [50, 112], [47, 100], [41, 90], [46, 76]];
const onMeat = [[101, 112], [110, 102], [121, 100], [130, 91], [141, 88], [146, 93], [139, 101], [130, 106], [121, 114], [110, 118]];

/** Dồn thuộc tính nét chung lên thẻ gốc, cho clipPath dùng lại path có sẵn, bỏ khoảng trắng thừa để file gọn. */
function slim(s) {
  const id = new Map([...s.matchAll(/<path id="(\w+)" d="([^"]+)"\/>/g)].map((m) => [m[2], m[1]]));
  return s.replace(/(<clipPath id="\w+">)<path d="([^"]+)"\/>/g, (m, a, d) => (id.has(d) ? `${a}<use href="#${id.get(d)}"/>` : m))
    .replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replaceAll(' fill="none"', '')
    .replace('<svg ', '<svg fill="none" stroke-linecap="round" stroke-linejoin="round" ')
    .replace(/ d="[^"]+"/g, (d) => (/c/.test(d) || d.split('M').length < 7 ? d : d.replace(/M(-?[\d.]+)( ?-?[\d.]+)/g, (m, x, y) => `M${Math.round(x)} ${Math.round(y)}`)).replace(/(\.\d+) (?=\.)/g, '$1').replace(/ (?=-)/g, ''));
}

export default () => slim(svg([
  plate(120, 118, 105),
  rice(),
  moHanh(onRice, { seed: 'com', n: 32, gap: 4.6, size: 5, sheen: 0.45, fat: 5 }),
  g(cucumberSlice(...CUC[0].slice(0, 2), { r: 15.4, seed: 'q0' }), { id: 'dua1' }),
  CUC.slice(1).map(([x, y], i) => `<use href="#dua1" transform="translate(${num(x - CUC[0][0])} ${num(y - CUC[0][1])}) rotate(${i ? -16 : 13} ${CUC[0][0]} ${CUC[0][1]})"/>`),
  tomatoSlice(...TOM.slice(0, 2), { r: TOM[2], seed: 'd', rot: 14 }),
  bi(174, 140, -28),
  g(chop() + moHanh(onMeat, { seed: 'suon', n: 22, gap: 4.4, size: 4.9, sheen: 0.3, fat: 4 }), { transform: `translate(${num(134 - 134 * K)} ${num(99 - 99 * K)}) scale(${K})` }),
  '<use href="#cha1" transform="translate(22 -8) rotate(10 123 183)"/>',
  g(cha(123, 183, -13, 1), { id: 'cha1' }),
  sauceBowl(192, 180, 27, { kind: 'nuocmam', seed: 'nm' }),
], { shadow: { cx: 120, cy: 118, r: 105 } }));
