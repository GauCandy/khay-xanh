// Cơm thịt kho trứng: ba rọi khối dày kho nước dừa, trứng vịt thấm màu, dưa giá, dưa leo.
import { rng, at, blobPts, resample, closed, open, lin, linU, rad, clip, el, line, circ, elli, dabs, crescent, inset, scatter, body, num, LIGHT, svg, plate, riceMound, cucumberSlice, scallionRings } from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const mv = (dx, dy) => ({ transform: `translate(${num(dx)} ${num(dy)})` });

/** Bao lồi, dùng làm bóng dáng cho khối đùn xuống. */
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (q) => q.reduce((h, c) => {
    while (h.length > 1) {
      const [a, b] = h.slice(-2);
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break;
      h.pop();
    }
    h.push(c);
    return h;
  }, []);
  return [...half(p).slice(0, -1), ...half(p.reverse()).slice(0, -1)];
}

/**
 * Khối ba rọi kho. up: 'skin' = da ngửa lên, vân nạc mỡ chạy quanh thành khối; 'cut' = mặt cắt ngửa lên.
 * w, h: mặt trên; dep: bề dày thấy được.
 */
function pork(x, y, { rot = 0, w = 34, h = 26, dep = 16, seed = 1, up = 'skin' } = {}) {
  const R = rng('tk' + seed), t = at(x, y, rot);
  const face = (k = 0) => resample(blobPts(w / 2, h / 2, { seed: 'tk' + seed, n: 14, wob: 0.035, sq: 4.4, rough: 0.5 }), 11).map(([a, b]) => [a + R.pm(k), b + R.pm(k)]);
  const P = t.all(face()), dx = dep * 0.1, down = (q, u) => q.map(([a, b]) => [a + dx * u, b + dep * u]);
  const H = resample(hull([...P, ...down(P, 1)]), 16), hd = closed(H), d = closed(P);
  const cy = y + dep;
  let s = el(hd, '#2A0E02', { opacity: 0.2, ...mv(4, 6) }) + el(hd, '#2A0E02', { opacity: 0.42, ...mv(1.8, 3) });
  s += el(hd, '#6E2C0A');
  // cung mép trước để kẻ thớ
  const front = P.filter((_, i) => { const p = P[(i + 10) % 11], n = P[(i + 1) % 11]; return p[0] - n[0] > 1.2; }).sort((a, b) => a[0] - b[0]);
  const edge = (u, k = 0.7) => open(down(front, u).map(([a, b]) => [a, b + R.pm(k)]));

  if (up === 'skin') {
    let side = '';
    for (const [u, c] of [[0.84, '#9C4A17'], [0.68, '#F0B45A'], [0.55, '#A04E1B'], [0.38, '#F6C873'], [0.12, '#5E1F05']]) side += u === 0.68 || u === 0.38 ? el(closed(down(t.all(face(0.6)), u)), c) : el(d, c, mv(dx * u, dep * u));
    side += line(edge(0.95), '#D98A45', 1, { opacity: 0.65, 'stroke-dasharray': '4 3 7 4' }) + line(edge(0.8), '#5E2206', 1, { opacity: 0.5, 'stroke-dasharray': '6 3 3 5' });
    side += line(edge(0.63), '#6E2C0A', 1, { opacity: 0.55, 'stroke-dasharray': '5 4 8 3' }) + line(edge(0.27), '#FFE7AE', 1.5, { opacity: 0.75, 'stroke-dasharray': '8 5 3 6' });
    s += clip(hd, side);
  } else {
    const row = (q, a = 1.1) => open(t.all([-0.62, -0.28, 0.06, 0.34, 0.62].map((k) => [w * k, h * q + R.pm(a)])));
    const bands = [[-0.42, h * 0.24, '#7A2C08'], [0.06, h * 0.25, '#96481A'], [0.41, h * 0.26, '#8A3D12']].map(([q, wd, c]) => [row(q), wd, c]);
    const fib = [row(0.0, 0.8), row(0.1, 0.8), row(0.36, 0.8)], shine = [row(-0.2, 0.7), row(0.22, 0.7)];
    const strip = (u) => bands.map(([b, wd, c]) => line(b, c, wd, mv(dx * u, dep * u))).join('');
    s += clip(hd, el(hd, '#D9943F') + [1, 0.72, 0.44, 0.18].map(strip).join('') + el(hd, '#3A1202', { opacity: 0.44 }));
    s += el(d, lin(['#FFD98E', '#F2B65C', '#D08A35'])) + clip(d, strip(0) + line(fib.join(''), '#D98A45', 0.9, { opacity: 0.75, 'stroke-dasharray': '5 3 8 4' }) + line(fib.slice(1).join(''), '#4E1A04', 0.9, { opacity: 0.45, 'stroke-dasharray': '4 5', ...mv(0.6, 1.4) }) + line(shine.join(''), '#FFF0C4', 1.3, { opacity: 0.8, 'stroke-dasharray': '7 4 3 5' }));
  }
  // thành khối tối dần về phải-dưới
  const dark = linU([[0, '#2E0C01', 0], [0.5, '#2E0C01', 0.1], [1, '#2E0C01', 0.62]], x - w * 0.42, y, x + w * 0.5, cy + h * 0.3);
  if (up === 'skin') {
    s += el(hd, dark);
    s += el(d, linU([[0, '#E88A35'], [0.32, '#BE5614'], [0.72, '#8C340A'], [1, '#642005']], x - w * 0.4, y - h * 0.5, x + w * 0.4, y + h * 0.5));
    s += clip(d, dabs(scatter(P, 9, R, 5), '#4A1602', 1.1, { opacity: 0.45 }) + el(closed(at(x + w * 0.1, y + h * 0.16, rot).all(blobPts(w * 0.3, h * 0.2, { seed: 'g' + seed, wob: 0.16 }))), '#EE8A2C', { opacity: 0.4 }));
    const drip = [[0.3, 0.52], [0.66, 0.36]].map(([k, u]) => { const [a, b] = front[Math.round(k * (front.length - 1))], z = b + dep * u; return [[a - 4.6, b - 2.4], [a - 2.6, b + 1.4], [a - 1.9, z - 2], [a + 0.3, z + 1.2], [a + 2.3, z - 2], [a + 2.9, b + 1], [a + 5, b - 2.6]]; });
    s += el(drip.map((q) => closed(q)).join(''), '#8E370A') + line(drip.map((q) => open([[q[2][0] + 1, q[1][1] + 1.5], [q[2][0] + 1.1, q[2][1] + 0.6]])).join(''), '#FFC98A', 1, { opacity: 0.9 });
    s += line(edge(-0.03, 0.2), '#F3A24C', 1.1, { opacity: 0.6 });
  } else s += el(crescent(H, { dir: LO, w: 6 }), '#2E0C01', { opacity: 0.45 }) + line(edge(0, 0.2), '#FFE3A6', 0.8, { opacity: 0.3 });
  // lớp nước màu bóng: viền sáng + vệt phản chiếu
  s += el(crescent(P, { w: 2.6, e: 1.6, cut: 0.3 }), '#FFE6B4', { opacity: 0.85 });
  const gl = at(x - w * 0.12, y - h * 0.14, rot - 6);
  s += el(closed(gl.all([[-w * 0.2, 0.6], [-w * 0.05, -1.9], [w * 0.17, -1.7], [w * 0.22, 0.1], [w * 0.05, 1.5], [-w * 0.12, 2.1]])), '#FFF6E0', { opacity: up === 'skin' ? 0.9 : 0.6 });
  return s + circ(...gl(w * 0.31, 0.6), 1, '#FFF6E0', { opacity: 0.85 });
}

const EGG = [[-20, 0], [-17, -9.6], [-8, -14.8], [2.4, -15.2], [12.6, -11.8], [19, -5], [20.2, 1], [18, 7.4], [11, 12.8], [1, 15.4], [-8.6, 14.4], [-17, 9.2]];

/** Trứng vịt kho nguyên quả: nâu cánh gián không đều, bóng nước màu. */
function egg(x, y, { rot = 0, s = 1 } = {}) {
  const P = at(x, y, rot, s).all(EGG), d = closed(P), R = rng('tv'), low = (w) => el(crescent(P, { dir: LO, w: w * s, cut: -0.3, pow: 1.2 }), '#7A2F06', { opacity: 0.2 });
  return body(P, { fill: rad([[0, '#FBC67C'], [0.3, '#E2923F'], [0.68, '#B05A18'], [1, '#6E2E09']], [0.35, 0.28, 0.8]), sh: 0.42, shC: '#2A0E02', shD: [2, 3.4] }) +
    low(11) + low(6) + clip(d, dabs(scatter(inset(P, 4), 6, R, 7), '#6E2A06', 0.9, { opacity: 0.3 }) + line(open(at(x, y, rot, s).all([[-15, 8], [-4, 11.5], [9, 9.5], [17, 3]])), '#FFC479', 1.8 * s, { opacity: 0.45 })) +
    el(crescent(P, { dir: LO, w: 5 * s }), '#4A1A04', { opacity: 0.4 }) +
    elli(x - 6 * s, y - 7.2 * s, 6 * s, 2.5 * s, '#FFFBEF', rot * 0.4 - 26, { opacity: 0.92 }) + circ(x + 2.4 * s, y - 9.6 * s, 1.2 * s, '#FFFBEF', { opacity: 0.85 });
}

/** Nửa trứng kho: vỏ ngoài nâu, lòng trắng ngả màu dần vào trong, lòng đỏ bùi. */
function half(x, y, { rot = 0, s = 1, seed = 1 } = {}) {
  const R = rng('nt' + seed), t = at(x, y, rot, s), P = t.all(EGG), I = inset(P, 1.9 * s), d = closed(P);
  const Y = t.all(blobPts(9.4, 9, { seed: 'ld' + seed, n: 11, wob: 0.04 }).map(([a, b]) => [a - 1.6, b])), [hx, hy] = t(-1.6, 0);
  let o = el(d, '#2A0E02', { opacity: 0.18, ...mv(4, 8.6) }) + el(d, '#2A0E02', { opacity: 0.4, ...mv(2.4, 6.2) }) + el(d, lin(['#C87A32', '#8E4412', '#5A2206']), mv(0.8, 3.4));
  o += el(d, lin(['#D98F45', '#A65A1E', '#8A3F0E'])) + el(closed(I), rad([[0, '#FFFFFF'], [0.62, '#FFF9EA'], [0.85, '#F8DCA8'], [1, '#DC9F52']], [0.47, 0.47, 0.54]));
  o += el(crescent(I, { w: 1.7 * s, e: 1.3 * s, cut: 0.35 }), '#FFFFFF', { opacity: 0.95 });
  o += el(closed(inset(Y, -1 * s)), '#D79A3C', { opacity: 0.45 }) + el(closed(Y), rad([[0, '#FFD95C'], [0.6, '#FFB929'], [1, '#EE8E12']], [0.4, 0.36, 0.7]));
  o += dabs(scatter(inset(Y, 1.8 * s), 12, R, 2.6 * s), '#E2840E', 1.2 * s, { opacity: 0.6 }) + dabs(scatter(inset(Y, 2 * s), 8, R, 3 * s), '#FFF0A6', 1.1 * s, { opacity: 0.85 });
  return o + el(crescent(Y, { dir: LO, w: 2 * s }), '#C96A06', { opacity: 0.35 }) + elli(hx - 3 * s, hy - 4 * s, 2.7 * s, 1.3 * s, '#FFFFFF', -36, { opacity: 0.8 });
}

/** Dưa giá: cọng giá mập cong, đầu vàng, lẫn sợi cà rốt và lá hẹ, xếp nhiều lớp. */
function duaGia(x, y, { rx = 28, ry = 15, rot = 0, seed = 1, layers = 3 } = {}) {
  const R = rng('dg' + seed), t = at(x, y, rot);
  let s = el(closed(t.all(blobPts(rx * 0.95, ry, { seed: 'n' + seed }))), '#1E3A10', { opacity: 0.24, ...mv(2, 4) });
  const curve = (k, len, bend) => {
    const a = R() * 6.283, q = Math.sqrt(R()) * k, cx = Math.cos(a) * rx * q, cy = Math.sin(a) * ry * q, b = R.pm(0.95) + (R.chance(0.5) ? Math.PI : 0), L = (len / 2) * R.r(0.8, 1.15), m = R.pm(bend), c = Math.cos(b), n = Math.sin(b);
    return { d: open(t.all([[cx - c * L, cy - n * L], [cx - c * L * 0.3 - n * m, cy - n * L * 0.3 + c * m], [cx + c * L * 0.4 - n * m * 0.8, cy + n * L * 0.4 + c * m * 0.8], [cx + c * L, cy + n * L]])), e: t(cx + c * L, cy + n * L), f: t(cx + c * (L + 1.6) - n * 1.6, cy + n * (L + 1.6) + c * 1.6) };
  };
  const strand = (d, w, c) => line(d, '#2A2208', w + 0.5, { opacity: 0.3, ...mv(0.8, 1.5) }) + line(d, c[0], w + 0.5) + line(d, c[1], w - 0.2) + line(d, c[2], w * 0.32, { opacity: 0.9, ...mv(-0.3, -0.4) });
  const many = (n, ...a) => Array.from({ length: n }, () => curve(...a).d).join('');
  for (let i = 0; i < layers; i++) {
    const k = 0.86 - i * 0.16, G = Array.from({ length: 6 }, () => curve(k, 22, 5)), hd = G.map(({ e, f }) => [...e, f[0] - e[0], f[1] - e[1]]);
    s += strand(G.map((q) => q.d).join(''), 3.1, ['#C2B682', '#FBFAEA', '#FFFFFF']);
    s += dabs(hd, '#B08A22', 4) + dabs(hd, '#F3D968', 3.1) + dabs(hd.map(([a, b]) => [a - 0.5, b - 0.6]), '#FFFBD8', 1.1);
    s += strand(many(2, k, 21, 4), 2.4, ['#C9600C', '#FF9726', '#FFD69A']);
    if (i) s += strand(many(2, k, 24, 5), 2.3, ['#1C6A2C', '#3FA83F', '#C2F08E']);
  }
  return s;
}

/** Nước kho sóng sánh loang trên dĩa. */
function sauce() {
  const P = [[96, 112], [110, 96], [132, 84], [158, 82], [182, 92], [196, 110], [198, 132], [191, 152], [178, 170], [160, 184], [140, 189], [124, 182], [117, 168], [106, 156], [95, 142], [91, 126]], d = closed(P);
  return el(d, '#1E3A10', { opacity: 0.24, ...mv(1.4, 2.6) }) + el(d, '#D9822A') + el(closed(inset(P, 2)), rad([[0, '#7A2E06'], [0.6, '#9A460C'], [1, '#C46A1C']], [0.5, 0.5, 0.56])) +
    el(crescent(P, { w: 2, e: 2.8, cut: 0.4 }), '#FFDFA8', { opacity: 0.75 }) + el(crescent(P, { dir: LO, w: 2.6, e: 2.6, cut: 0.3 }), '#FFB868', { opacity: 0.65 });
}

/** Nước kho chan thấm vào mép cơm: loang nhạt dần, không có viền cứng. */
function soaked(rice) {
  const R = rng('chan'), C = [122, 100], zone = at(...C).all(blobPts(33, 26, { seed: 'chan', n: 10, wob: 0.12 })).filter((p) => p[0] < 150);
  const g = scatter(zone, 80, R, 3.1).filter(([a, b]) => ((a - C[0]) / 34) ** 2 + ((b - C[1]) / 27) ** 2 < R.r(0.5, 1.1) && !(a > 121 && b > 79)).map(([a, b]) => { const q = R.r(0, 3.1); return [a, b, Math.cos(q) * 3.3, Math.sin(q) * 3.3]; });
  return clip(closed(rice), elli(...C, 45, 36, rad([[0, '#A34A08', 0.85], [0.5, '#C06612', 0.66], [0.78, '#E09A40', 0.34], [1, '#F0BE74', 0]], [0.5, 0.5, 0.5]))) +
    dabs(g, '#7A3306', 2.2, { opacity: 0.4, ...mv(0.6, 1) }) + dabs(g.filter((_, i) => i % 2), '#E09A48', 2.2) + dabs(g.filter((_, i) => i % 2 === 0), '#FBD090', 2.2);
}

// ụ cơm khoét phần khuất dưới thịt cho nhẹ file
const RICE = [[44, 86], [46, 70], [56, 56], [71, 46], [89, 41], [108, 41], [126, 45], [141, 54], [151, 65], [154, 76], [143, 84], [129, 90], [122, 101], [117, 112], [106, 121], [91, 126], [73, 122], [57, 113], [47, 100]];

const CAPS = ' stroke-linecap="round" stroke-linejoin="round"';
/** Đưa thuộc tính nét chung lên thẻ g bọc ngoài cho nhẹ file. */
const lite = (parts) => `<g fill="none"${CAPS}>${parts.join('').replaceAll(CAPS, '').replaceAll(' fill="none"', '')}</g>`;

export default () => svg(lite([
  plate(120, 118, 104, { kind: 'green' }),
  sauce(),
  riceMound(0, 0, { pts: RICE, seed: 'tk9', loose: 4, density: 0.88 }),
  soaked(RICE),
  // dưa leo ôm mép trái, dưa giá phía trước
  `<g id="dua-leo">${cucumberSlice(48, 119, { r: 16, rot: 10, seed: 'a' })}</g>`, cucumberSlice(55.5, 135, { r: 16, rot: 50, seed: 'b' }), '<use href="#dua-leo" x="18.5" y="31.5"/>',
  duaGia(94, 169, { rx: 29, ry: 14, rot: 16, seed: 2 }),
  // trứng và thịt, từ sau ra trước
  egg(177, 78, { rot: 34, s: 1.06 }),
  pork(137, 88, { rot: -8, w: 40, h: 29, dep: 17, seed: 3, up: 'cut' }),
  pork(177, 109, { rot: 13, w: 38, h: 28, dep: 18, seed: 4 }),
  pork(107, 119, { rot: 9, w: 37, h: 28, dep: 18, seed: 6 }),
  pork(143, 122, { rot: -11, w: 43, h: 31, dep: 21, seed: 8 }),
  scallionRings(142, 113, { rx: 42, ry: 18, n: 7, seed: 'hl', size: 2.4, gap: 11 }),
  dabs(scatter(at(142, 118).all(blobPts(46, 30, { seed: 'tieu' })), 15, rng('tieu'), 8), '#2A1206', 1.1, { opacity: 0.8 }),
  half(181, 152, { rot: -42, s: 1, seed: 1 }),
  half(147, 175, { rot: -8, s: 1.08, seed: 3 }),
]), { shadow: { cx: 120, cy: 118, r: 104 } });
