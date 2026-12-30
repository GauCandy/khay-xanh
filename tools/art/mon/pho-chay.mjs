// Phở chay nấm: tô xanh nhạt, nước dùng củ cải trong, nấm hương khứa hoa là nhân vật chính.
import {
  svg, rng, at, blobPts, closed, open, arcPts, along, inset, scatter, crescent, lin, radU, clip, el, line, circ, dabs, body, g, num, lerp, LIGHT, DEG, TAU,
  bowl, bowlShade, BOWL_INNER, coriander, corianderLeaf, scallionRings, scallionStalk,
} from '../kit.mjs';

const CX = 120, CY = 118, RO = 104, RI = RO * BOWL_INNER;
const LO = [-LIGHT[0], -LIGHT[1]];

/** Lọn bánh phở bản dẹt: mặt phẳng, chỉ hai mép bắt sáng/tối. */
function ribbon(guide, { k = 4, w = 7.1, seed = 1, sh = 0.34 } = {}) {
  const R = rng('rb' + seed), n = guide.length + 1, G = along(guide, n);
  const off = (o, wob) => open(G.map((p, j) => {
    const a = G[Math.max(0, j - 1)], b = G[Math.min(n - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, oo = o + wob[j];
    return [p[0] - (dy / l) * oo, p[1] + (dx / l) * oo];
  }));
  let mid = '';
  for (let i = 0; i < k; i++) {
    const ph = R() * TAU, wob = G.map((_, j) => Math.sin(ph + j * 0.9) * w * 0.12 + R.pm(w * 0.05));
    mid += off((i - (k - 1) / 2) * (w + 0.1), wob);
  }
  const st = (stroke, sw, mv, opacity) => el(mid, undefined, { stroke, 'stroke-width': sw, opacity, transform: mv && `translate(${mv})` });
  return g(st('#7A4A12', w + 1, '1.2 2.1', sh) + st('#C99F5A', w + 0.9) + st('#EBD9AE', w) + st('#FFF9E6', w * 0.8, '-.4 -.5') + st('#FFF', w * 0.2, '-1.5 -1.7'), { fill: 'none', 'stroke-linecap': 'round' });
}

/** Tai nấm hương nhìn từ trên: mũ nâu bóng, ba rãnh khứa chữ V lộ thịt nấm trắng ngà. */
function shiitake(x, y, r, { rot = 0, seed = 1, k = 0.95 } = {}) {
  const R = rng('sk' + seed), t = at(x, y, rot, r), P = at(x, y, rot).all(blobPts(r, r * k, { seed: 'sk' + seed, n: 13, wob: 0.045 }));
  let s = body(P, { fill: radU([[0, '#C98A50'], [0.42, '#A0622F'], [0.78, '#74401C'], [1, '#4A240E']], x - r * 0.3, y - r * 0.36, r * 1.42), sh: 0.44, shC: '#3A1A05', shD: [2, 3.4] });
  // vành mũ cuộn sáng, da nấm lấm tấm
  const I = inset(P, r * 0.1);
  const freck = scatter(I, 26, R, r * 0.17).filter(([a, b]) => Math.hypot(a - x, b - y) > r * 0.42);
  s += el(crescent(P, { dir: LO, w: r * 0.3 }), '#2E1306', { opacity: 0.42 }) +
    dabs(freck.map(([a, b]) => [a, b, R.pm(1.3), R.pm(1.3)]), '#4F270F', r * 0.052, { opacity: 0.5 }) +
    dabs(freck.slice(0, 10).map(([a, b]) => [a - 0.8, b - 0.9, R.pm(1.2), R.pm(1)]), '#E2AC74', r * 0.042, { opacity: 0.62 });
  s += el(crescent(P, { dir: LO, w: r * 0.055, e: r * 0.02, cut: 0.35 }), '#D79C62', { opacity: 0.55 });
  s += el(crescent(P, { w: r * 0.13, e: r * 0.07, cut: 0.32 }), '#FFE3BC', { opacity: 0.72 });
  // rãnh khứa: mỗi rãnh có sườn sáng, sườn tối và đáy
  const arms = [0, 60, 120].map((a) => a + R.pm(5)), hw = 0.175, L = 0.8;
  const prof = (u) => hw * Math.sin(Math.PI * u) ** 0.8;
  const us = [0, 0.14, 0.5, 0.86, 1];
  let whole = '', dark = '', deep = '';
  for (const a of arms) {
    const q = at(0, 0, a), ln = L * R.r(0.95, 1.05), up = us.map((u) => q(lerp(-ln, ln, u), -prof(u))), dn = us.map((u) => q(lerp(-ln, ln, u), prof(u))), md = us.map((u) => q(lerp(-ln, ln, u), 0));
    whole += closed(t.all([...up, ...dn.slice(1, -1).reverse()]), 0.14);
    // sườn quay lưng về phía sáng là sườn nằm phía sáng của rãnh
    const w = (a + rot + 90) * DEG, lit = Math.cos(w) * LIGHT[0] + Math.sin(w) * LIGHT[1] > 0;
    dark += closed(t.all([...(lit ? dn : up), md[2]]), 0.14);
    deep += open(t.all([md[1], md[3]]));
  }
  s += el(whole, '#3B1A08', { opacity: 0.55, transform: `translate(${(-r * 0.035).toFixed(1)} ${(-r * 0.045).toFixed(1)})` });
  s += el(whole, '#FFF6DF') + el(dark, '#E9C692', { opacity: 0.95 }) + line(deep, '#C2925A', r * 0.035, { opacity: 0.75 });
  // ánh nước dùng còn đọng trên mũ
  const gl = arcPts(x, y, r * 0.72, rot % 1 + 214, 232, 4);
  return s + line(open(gl), '#FFFFFF', r * 0.085, { opacity: 0.75 }) + dabs([arcPts(x, y, r * 0.72, 243, 244, 2)[0]], '#FFFFFF', r * 0.085, { opacity: 0.75 });
}

/** Lát nấm đùi gà cắt dọc, áp chảo vàng mép. Gốc ở -x, mũ ở +x, dài ~64 ở s=1. */
function kingSlice(x, y, { rot = 0, s = 1, seed = 1 } = {}) {
  const R = rng('kg' + seed), t = at(x, y, rot, s), j = () => R.pm(0.7);
  const half = [[-31, -5.4], [-23, -8.2], [-8, -8.9], [8, -8.2], [14, -10.6], [16.4, -15], [21, -16.4], [27, -12.6], [31, -5.4]];
  const L = [...half.map(([a, b]) => [a + j(), b + j()]), [32, 0.4], ...half.slice().reverse().map(([a, b]) => [a + j(), -b * 0.96 + j()]), [-32.6, 0]];
  const P = t.all(L), d = closed(P);
  const skin = closed(t.all([[15, -17.5], [22, -18], [30, -13], [34, 0], [30, 13], [22, 18], [15, 17.5], [19.6, 13.4], [25.4, 9.6], [28.4, 0], [25.4, -9.6], [19.6, -13.4]]));
  const fib = [-4.8, -1.4, 2, 5.4].map((q) => open(t.all([[-29 + R.r(0, 5), q * 0.86], [-10, q + R.pm(0.6)], [R.r(5, 11), q * 0.92]]))).join('');
  const gill = [-9.5, -5.6, -1.6, 2.4, 6.2, 9.8].map((q) => open(t.all([[10.6 + Math.abs(q) * 0.42, q * 1.12], [16 + Math.abs(q) * 0.18, q * 1.24]]))).join('');
  const sear = scatter(inset(P, 4 * s), 6, R, 8 * s).map(([a, b]) => { const q = at(0, 0, rot)(R.r(2, 5) * s, R.pm(0.5)); return [a, b, ...q]; });
  return body(P, { fill: lin(['#FFFBEC', '#FDEFCF', '#EFCF9A']), sh: 0.4, shC: '#4A2405', shD: [1.7, 2.9] }) +
    clip(d, line(d, '#D08F3E', 5 * s, { opacity: 0.34 }) + line(d, '#B8742A', 2.2 * s, { opacity: 0.55 }) + el(skin, '#A8703C', { opacity: 0.72 }) +
      dabs(sear, '#D9A052', 2.6 * s, { opacity: 0.4 }) + line(fib, '#C99A5C', 0.9 * s, { opacity: 0.6 }) + line(fib, '#FFFFF4', 0.8 * s, { opacity: 0.75, transform: 'translate(-.5 -1)' }) + line(gill, '#A8743A', 1 * s, { opacity: 0.7 })) +
    el(crescent(P, { w: 2 * s, e: 0.6 * s, cut: 0.35 }), '#FFFDF0', { opacity: 0.85 });
}

/** Đậu hũ non: khối trắng mịn, thấy bề dày phía dưới-phải. */
function silken(x, y, { rot = 0, w = 27, h = 24, seed = 1 } = {}) {
  const R = rng('st' + seed), a = w / 2, b = h / 2, c = 3.2, j = () => R.pm(0.55);
  const T = [[-a, -b + c], [-a + c, -b], [0, -b - 0.5], [a - c, -b], [a, -b + c], [a + 0.5, 0], [a, b - c], [a - c, b], [0, b + 0.5], [-a + c, b], [-a, b - c], [-a - 0.4, 0]].map(([p, q]) => [p + j(), q + j()]);
  const P = at(x, y, rot).all(T), B = P.map(([p, q]) => [p + 2.4, q + 4]);
  const dB = closed(B, 0.14), dP = closed(P, 0.14);
  const mids = P.map(([p, q]) => [p + 1.2, q + 2]);
  return el(dB, '#4A2405', { opacity: 0.18, transform: 'translate(2 3.4)' }) + el(dB, '#4A2405', { opacity: 0.3, transform: 'translate(.9 1.6)' }) +
    el(dB, lin(['#EFDDB4', '#DDBE84', '#C79A56'])) + el(closed(mids, 0.14), lin(['#F6E8C8', '#E9D2A2', '#DCBB7F'])) + el(dP, lin(['#FFFFFF', '#FFFCF1', '#F6EBD0'])) +
    el(crescent(P, { w: 2.2, e: 1, cut: 0.35 }), '#FFFFFF');
}

/** Cà rốt tỉa hoa năm cánh, mỗi cánh có gân nổi. */
function carrotFlower(x, y, r, { rot = 0 } = {}) {
  const N = 5, pts = [];
  for (let i = 0; i < N; i++) for (const [da, q] of [[-36, 0.6], [-22, 0.95], [0, 1.07], [22, 0.95]]) { const a = (rot + i * 72 + da) * DEG; pts.push([x + Math.cos(a) * r * q, y + Math.sin(a) * r * q]); }
  let s = body(pts, { k: 0.15, fill: lin(['#FFB347', '#FF8A1A', '#E2640A']), sh: 0.4, shC: '#4A1E04', shD: [1.5, 2.6], lo: '#B94A04', loW: r * 0.16, loO: 0.5 });
  let cut = '', pet = '';
  for (let i = 0; i < N; i++) {
    const a = rot + i * 72, q = at(x, y, a, r);
    pet += closed(q.all([[0.34, 0], [0.66, -0.23], [0.9, 0], [0.66, 0.23]]));
    cut += open(at(x, y, a + 36, r).all([[0.24, 0], [0.56, 0]]));
  }
  s += el(pet, '#FFC266', { opacity: 0.7 }) + line(cut, '#C24F05', r * 0.1, { opacity: 0.75 }) + circ(x, y, r * 0.27, '#D9620A', { opacity: 0.6 }) + circ(x - r * 0.03, y - r * 0.04, r * 0.24, '#FFC769');
  return s + el(crescent(pts, { w: r * 0.13, e: r * 0.06, cut: 0.3 }), '#FFF0CC', { opacity: 0.9 });
}

/** Đường Catmull-Rom có tay nắm đối xứng nên đoạn "c" nối tiếp viết gọn được thành "s", hình không đổi. */
function slim(str) {
  const fmt = (ns) => ns.reduce((o, n) => { const t = num(n); return o + (o && !(t[0] === '-' || (t[0] === '.' && /\.\d*$/.test(o))) ? ' ' : '') + t; }, '');
  return str.replace(/ d="([^"]+)"/g, (_, d) => {
    let prev = null, out = '';
    for (const [, c, a] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      if (c !== 'c') { prev = null; out += c + a; continue; }
      const n = a.match(/-?\d*\.?\d+/g).map(Number);
      const same = prev && Math.abs(prev[4] - prev[2] - n[0]) < 0.16 && Math.abs(prev[5] - prev[3] - n[1]) < 0.16;
      out += same ? 's' + fmt(n.slice(2)) : 'c' + fmt(n);
      prev = n;
    }
    return ` d="${out}"`;
  });
}

export default () => {
  const inner = closed(arcPts(CX, CY, RI, 0, 330, 12));
  const brothC = circ(CX, CY, RI, radU([[0, '#FBDD9A'], [0.55, '#F0C06A'], [0.85, '#DDA24A'], [1, '#BE7F32']], CX + 12, CY + 16, RI * 1.06)) +
    el(crescent(arcPts(CX, CY, RI * 0.955, 0, 337.5, 16), { dir: LO, w: 8, pow: 1.4, cut: 0.3 }), '#FFF1C8', { opacity: 0.42 });

  // --- bánh phở: các lọn vắt qua nhau, chừa nước ở mép phải và mép trên
  const locks = [
    [[[53, 107], [48, 138], [66, 176], [108, 194]], 3], [[[172, 118], [188, 142], [172, 174], [140, 190]], 3],
    [[[86, 90], [124, 84], [156, 104], [168, 136]], 4], [[[150, 176], [150, 156], [130, 134], [92, 118]], 3], [[[84, 112], [104, 117], [126, 131], [142, 160]], 4],
    [[[70, 113], [86, 132], [104, 156], [108, 190]], 4], [[[62, 172], [88, 190], [124, 194], [160, 176]], 3], [[[58, 113], [59, 148], [90, 176], [152, 172]], 4],
  ];
  const noodles = locks.map(([p, k], i) => ribbon(p, { k, seed: i + 1 })).join('');
  const sink = circ(CX, CY, RI, radU([[0, '#E8B45C', 0], [0.72, '#E8B45C', 0], [0.9, '#DFA24A', 0.45], [1, '#C98B3A', 0.85]], CX - 2, CY + 2, RI));

  // váng dầu hành rất ít, chỉ ở chỗ nước hở
  const spots = [[116, 44, 3.4], [122, 52, 1.6], [76, 54, 2.6], [70, 61, 1.4], [57, 76, 3.1], [84, 48, 1.3], [164, 42, 1.5], [170, 54, 3.2], [176, 60, 1.5], [197, 83, 1.7], [200, 128, 2.6], [202, 137, 1.4], [182, 177, 2.9], [175, 184, 1.5], [168, 188, 2.2], [122, 66, 1.3]];
  const drops = spots.map(([a, b, q]) => circ(a, b, q, '#FFF0C0', { opacity: 0.5, stroke: '#FFF9E0', 'stroke-width': 0.6 })).join('') + dabs(spots.filter((p) => p[2] > 2).map(([a, b, q]) => [a - q * 0.35, b - q * 0.4]), '#FFFFFF', 1, { opacity: 0.9 });
  const flower = carrotFlower(0, 0, 14.5, { rot: -12 });

  const art = [
    bowl(CX, CY, RO, { kind: 'green' }),
    brothC,
    clip(inner, noodles + sink),
    drops,
    // nấm đùi gà xoè quạt bên trái
    kingSlice(102, 73, { rot: 254, s: 0.96, seed: 1 }),
    kingSlice(83, 86, { rot: 219, s: 0.98, seed: 2 }),
    kingSlice(75, 107, { rot: 184, s: 0.98, seed: 3 }),
    // đậu hũ non bên phải dưới
    silken(179, 147, { rot: 12, w: 28, h: 25, seed: 1 }),
    silken(155, 172, { rot: -14, w: 28, h: 25, seed: 2 }),
    silken(150, 144, { rot: 28, w: 25, h: 23, seed: 3 }),
    // hành lá
    scallionStalk(108, 178, { rot: 18, len: 34, seed: 2 }),
    // nấm hương
    shiitake(183, 107, 21.5, { rot: 20, seed: 4 }),
    shiitake(143, 54, 19.5, { rot: 8, seed: 2 }),
    shiitake(146, 95, 29, { rot: -6, seed: 3 }),
    g(flower, { transform: 'translate(73 154)' }),
    g(flower, { transform: 'translate(183 74) rotate(24) scale(.8)' }),
    coriander(82, 134, { rot: 12, s: 1.14, seed: 3, leaves: 6 }),
    corianderLeaf(83, 134, { rot: 196, s: 0.95, tone: 1 }),
    scallionRings(0, 0, { pts: [[60, 122], [110, 112], [140, 130], [130, 186], [90, 184], [52, 140]], n: 8, seed: 4, size: 2.7, gap: 11 }),
    corianderLeaf(163, 160, { rot: -38, s: 0.92, tone: 0 }),
    corianderLeaf(164, 160, { rot: 62, s: 0.74, tone: 1 }),
    bowlShade(CX, CY, RI, { color: '#5A3408', o: 0.3 }),
  ].join('');
  // đầu nét tròn khai báo một lần ở nhóm ngoài cho file nhẹ
  const cap = ' stroke-linecap="round" stroke-linejoin="round"';
  return slim(svg(`<g${cap}>${art.replaceAll(cap, '').replaceAll(' stroke-linecap="round"', '')}</g>`, { shadow: { cx: CX, cy: CY, r: RO } }));
};
