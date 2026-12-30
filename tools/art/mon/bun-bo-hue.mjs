// Bún bò Huế: nước sa tế đỏ cam, bún sợi to, bắp bò vân gân, khoanh giò heo, chả cua, sả, rau chuối bào.
import {
  rng, at, blobPts, closed, open, tube, resample, inset, scatter, arcPts, crescent, clip, body, el, line, circ, elli, dabs,
  lin, linU, rad, radU, svg, LIGHT, lerp,
  bowl, bowlShade, BOWL_INNER, noodleStrand, fatDrops, coriander, chilliSlice,
} from '../kit.mjs';

const CX = 120, CY = 118, RB = 104, RI = RB * BOWL_INNER;
const LO = [-LIGHT[0], -LIGHT[1]];

/** Chia đa giác P thành các ô gần hạt nhất (Voronoi) để làm thớ cơ có gân chen giữa. */
function cells(P, seeds) {
  return seeds.map((a, i) => {
    let q = P;
    seeds.forEach((b, j) => {
      if (i === j) return;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1];
      const side = (p) => (p[0] - mx) * nx + (p[1] - my) * ny, out = [];
      q.forEach((p, k) => {
        const n = q[(k + 1) % q.length], sp = side(p), sn = side(n);
        if (sp <= 0) out.push(p);
        if (sp < 0 !== sn < 0) { const t = sp / (sp - sn); out.push([lerp(p[0], n[0], t), lerp(p[1], n[1], t)]); }
      });
      q = out;
    });
    return q;
  });
}

/** Lát bắp bò hầm: thớ nâu hồng mịn, một đường gân xoáy từ giữa ra và vài nhánh chạy tới mép. Khung chuẩn 60 x 44. */
const GAN = [
  { q: [[-3, 1], [0, -3.4], [-6.4, -5.6], [-11, 0], [-6.5, 6.6], [3, 6.8], [9.4, 0], [5.6, -9], [-5, -13], [-17, -11], [-24.5, -11.5]], w: [0.5, 1.5, 0.7] },
  { q: [[8.8, 1], [15, 3.4], [20, 0.6], [27.5, 2.4]], w: [1.5, 1, 1.7] },
  { q: [[2, 6.6], [6.4, 11], [6, 15], [9, 20.4]], w: [1.2, 0.8, 1.5] },
  { q: [[-10.6, 2], [-16.4, 3], [-19, 7.4], [-24.6, 9.4]], w: [1.1, 0.7, 1.4] },
  { q: [[6.4, -8.4], [12, -10.6], [15, -15], [20, -15.4]] },
  { q: [[14.6, 3.8], [16, 8.6], [20.6, 11.4]] },
  { q: [[-11, -12.4], [-13.4, -5.6], [-19, -3.6]] },
];
function shank(x, y, { rot = 0, w = 60, h = 44, seed = 1, fx = 1, fy = 1 } = {}) {
  const R = rng('shank' + seed), t = at(x, y, rot, 1), kx = (w / 60) * fx, ky = (h / 44) * fy;
  const P = t.all(blobPts(w / 2, h / 2, { seed: 'sh' + seed, n: 13, wob: 0.1, sq: 2.25 }));
  let gan = '', nhanh = '';
  for (const { q, w } of GAN) {
    const pts = t.all(q.map(([p, z]) => [(p + R.pm(0.9)) * kx, (z + R.pm(0.9)) * ky]));
    if (!w) { nhanh += open(pts); continue; }
    const [a, m, b] = w;
    gan += closed(tube(pts, (u) => 0.84 * (u < 0.5 ? lerp(a, m, u * 2) : lerp(m, b, u * 2 - 1)), { cap: false }));
  }
  const core = closed(t.all([[-11, 0], [-6.5, 6.6], [3, 6.8], [9.4, 0], [5.6, -9], [-5, -11]].map(([p, z]) => [p * kx, z * ky])));
  const fib = [], hi = [];
  scatter(inset(P, 4), 28, R, 4.6).forEach(([a, b], i) => { const v = Math.atan2(b - y, a - x) + 1.35 + R.pm(0.3); (i % 2 ? hi : fib).push([a, b, Math.cos(v) * 2.6, Math.sin(v) * 2.6]); });
  return body(P, { fill: lin(['#D8936F', '#AC6144', '#7A3825']), sh: 0.42, shC: '#4A1204', shD: [1.6, 2.8] }) +
    el(core, '#E3A583', { opacity: 0.4 }) + dabs(fib, '#5E2415', 1, { opacity: 0.42 }) + dabs(hi, '#F3BE9C', 1, { opacity: 0.55 }) +
    line(nhanh, '#54200F', 1.3, { opacity: 0.5, transform: 'translate(.7 1.1)' }) + line(nhanh, '#F6D09E', 1.25) +
    el(gan, '#54200F', { opacity: 0.5, transform: 'translate(.7 1.2)' }) + el(gan, lin(['#FFEFD2', '#F8D3A2', '#E3A96C'])) +
    line(closed(P), lin(['#A85C3E', '#74331F', '#4C1C10']), 1.6) +
    el(crescent(P, { w: 2.6, e: 1.3, cut: 0.3 }), '#FFEFDD', { opacity: 0.8 }) + el(crescent(P, { dir: LO, w: 4 }), '#3E1006', { opacity: 0.32 });
}

/** Khoanh giò heo: da vàng bóng, lớp mỡ trắng, thịt hồng, xương ống có tuỷ. */
function knuckle(x, y, { r = 27, rot = 0, seed = 1 } = {}) {
  const R = rng('gio' + seed), u = r / 27, t = at(x, y, rot, u);
  const L = blobPts(27, 24.5, { seed: 'gio' + seed, n: 13, wob: 0.085 }), P = t.all(L), meat = inset(L, 7), M = t.all(meat);
  let s = body(P, { fill: lin(['#FFD690', '#EBA54E', '#B0632A']), lo: '#6E2C08', loW: 3 * u, sh: 0.42, shC: '#4A1204', shD: [1.8, 3] });
  s += el(closed(t.all(inset(L, 3.1))), lin(['#FFFFFF', '#FFF3E2', '#F2CFAE'])) + el(closed(inset(M, -0.7)), '#F4C3A4');
  const seeds = [[-12, -8], [3, -15], [16, -6], [13, 9], [-2, 13], [-15, 6]], fib = [];
  let lob = '';
  cells(resample(meat, 22), seeds).forEach((c, i) => {
    const q = t.all(inset(resample(c, 7), 0.55)), a = Math.atan2(seeds[i][1], seeds[i][0]) + 1.4;
    lob += el(closed(q), lin(i % 2 ? ['#F6B79C', '#DE8A6C', '#B86048'] : ['#EFA78C', '#D37B60', '#AC543C']));
    scatter(inset(q, 2), 4, R, 3).forEach((p) => fib.push([p[0], p[1], Math.cos(a) * 2.8, Math.sin(a) * 2.8]));
  });
  s += lob + dabs(fib, '#FFE6D4', 0.9, { opacity: 0.7 });
  const B = t.all(blobPts(8, 7, { seed: 'x' + seed, n: 9, wob: 0.09 }));
  s += el(closed(inset(B, -1.2)), '#8A3A22', { opacity: 0.5 }) + el(closed(B), lin(['#FFFFFF', '#FFF3D8', '#E3C695']));
  s += el(closed(inset(B, 2.7 * u)), rad(['#A83E26', '#C9583A', '#E98A62'], [0.4, 0.36, 0.7])) + dabs([[x - 1.2, y - 0.6], [x + 1.6, y + 1], [x + 0.4, y - 1.8]], '#F9C4A0', 1, { opacity: 0.8 });
  return s + el(crescent(P, { w: 1.8 * u, e: 0.8 * u, cut: 0.25 }), '#FFFCEC', { opacity: 0.95 });
}

/** Viên chả cua cam, mặt gồ ghề lẫn thịt cua, gạch và tiêu. */
function crabBall(x, y, { r = 14, seed = 1 } = {}) {
  const R = rng('cua' + seed), P = at(x, y).all(blobPts(r, r * 0.93, { seed: 'cua' + seed, n: 11, wob: 0.07, rough: 0.8 }));
  const sp = scatter(inset(P, r * 0.1), 34, R, r * 0.19), v = (k) => ([a, b]) => [a, b, R.pm(k), R.pm(k * 0.7)];
  return body(P, { fill: rad([[0, '#FFC67C'], [0.42, '#F78E3C'], [0.78, '#D95A1C'], [1, '#9C340C']], [0.36, 0.32, 0.72]), sh: 0.42, shC: '#4A1204', shD: [1.6, 2.8] }) +
    dabs(sp.slice(0, 12).map(v(1.5)), '#A83A0C', 1.5, { opacity: 0.5 }) + dabs(sp.slice(8, 22).map(([a, b]) => [a - 0.5, b - 0.6]).map(v(1.6)), '#FFE2B0', 1.1, { opacity: 0.85 }) + dabs(sp.slice(22, 28), '#D0260C', 1.9, { opacity: 0.8 }) + dabs(sp.slice(28), '#3E1404', 1, { opacity: 0.75 }) +
    el(crescent(P, { dir: LO, w: r * 0.24, e: r * 0.05 }), '#FFB36A', { opacity: 0.38 }) +
    elli(x - r * 0.38, y - r * 0.46, r * 0.25, r * 0.11, '#FFFDF0', -38, { opacity: 0.9 });
}

/** Khúc sả đập dập: gốc phình trắng ửng tím, bẹ tách lớp, ngọn ngả xanh, mặt cắt có vòng. */
function lemongrass(x, y, { rot = 0, len = 56, w = 11 } = {}) {
  const t = at(x, y, rot), h = len / 2;
  const mid = [[-h, 0.4], [-h * 0.55, -0.6], [0, -1], [h * 0.5, 0.2], [h, -0.4]];
  const P = t.all(tube(mid, (u) => (w / 2) * [1, 1.16, 0.96, 0.78, 0.72][Math.round(u * 4)], { cap: false }));
  const fl = closed(t.all([[-h * 0.1, w * 0.3], [h * 0.4, w * 0.62], [h * 1.08, w * 0.98], [h * 0.98, w * 0.56], [h * 0.5, w * 0.2]]));
  const vein = (k, a = 0, b = 5) => open(t.all(mid.slice(a, b).map(([p, q], i) => [p, q + w * k * [1, 1.14, 0.96, 0.78, 0.72][i + a]])));
  const fill = linU([[0, '#EBC9DA'], [0.14, '#FBEFF0'], [0.34, '#FFFFEE'], [0.62, '#E3F0B4'], [1, '#97C957']], ...t(-h, 0), ...t(h, 0));
  const [ex, ey] = t(-h, 0.4);
  return el(fl, '#4A1204', { opacity: 0.34, transform: 'translate(1.2 2.2)' }) + el(fl, fill) + line(fl, '#7FA043', 0.6, { opacity: 0.7 }) +
    body(P, { k: 0.14, fill, sh: 0.38, shC: '#4A1204', shD: [1.4, 2.4], lo: '#5E8A2A', loW: 2.8, loO: 0.42 }) +
    line(vein(-0.24) + vein(0.04, 1) + vein(0.26, 0, 4), '#8FA84A', 0.8, { opacity: 0.8 }) + line(vein(-0.34, 0, 4) + vein(-0.06, 0, 4), '#FFFFFF', 1, { opacity: 0.9 }) +
    elli(ex, ey, w * 0.27, w * 0.5, lin(['#FFFFF6', '#F3EFD0', '#D2C79A']), rot) + elli(ex, ey, w * 0.17, w * 0.33, 'none', rot, { stroke: '#BE7FA6', 'stroke-width': 0.9 }) + elli(ex, ey, w * 0.07, w * 0.14, '#A9BE5A', rot);
}

/** Rau chuối (bắp chuối) bào: sợi cong mảnh trắng kem ửng hồng, mép tím nâu nhạt. */
function blossom(x, y, { rx = 30, ry = 20, rot = 0, n = 8, seed = 1 } = {}) {
  const R = rng('chuoi' + seed), t = at(x, y, rot);
  let s = body(t.all(blobPts(rx * 0.7, ry * 0.7, { seed: 'cb' + seed, n: 11, wob: 0.13 })), { fill: lin(['#F3D3C2', '#D6A0A2', '#96546C']), sh: 0.36, shC: '#4A1204', shD: [1.6, 2.6] });
  for (const [edge, core] of [['#94486C', '#E9A9B6'], ['#B0708A', '#FBDDD0'], ['#B48078', '#FFF3DE'], ['#A8607C', '#FFF8EA']]) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, q = Math.sqrt(R()) * 0.68, r = R.r(12, 22), st = R() * 360, sp = R.r(34, 56), o = arcPts(0, 0, r, st - sp, st + sp, 4, r * R.r(0.75, 1));
      const mx = (o[1][0] + o[2][0]) / 2, my = (o[1][1] + o[2][1]) / 2;
      d += open(t.all(o.map(([p, z]) => [Math.cos(a) * rx * q + p - mx, Math.sin(a) * ry * q + z - my])));
    }
    s += line(d, '#4E1428', 3.2, { opacity: 0.3, transform: 'translate(.9 1.5)' }) + line(d, edge, 3.1) + line(d, core, 2.3, { transform: 'translate(-.3 -.4)' });
  }
  return s;
}

/** Lá rau răm thon dài, có vệt sẫm chữ V. */
function rauRam(x, y, rot, len, w) {
  const t = at(x, y, rot), P = t.all([[0, 0], [len * 0.22, -w * 0.42], [len * 0.5, -w * 0.46], [len, 0], [len * 0.5, w * 0.46], [len * 0.22, w * 0.42]]);
  return body(P, { fill: lin(['#A6E05A', '#48AC3E', '#1C7434']), sh: 0.34, shC: '#3A1204', shD: [1.2, 2.1], soft: false }) +
    el(closed(t.all([[0, 0], [len * 0.5, 0.2], [len, 0], [len * 0.5, w * 0.46], [len * 0.22, w * 0.42]])), '#0F4A25', { opacity: 0.25 }) +
    line(open(t.all([[len * 0.34, -w * 0.3], [len * 0.5, 0], [len * 0.34, w * 0.3]])), '#5A2A4A', 2, { opacity: 0.38 }) +
    line(open(t.all([[-3, 0.3], [len * 0.5, 0], [len * 0.93, 0]])), '#DDF7A0', 0.9, { opacity: 0.9 });
}

/** Hành lá xắt xéo: khoanh hở lòng, to nhỏ khác nhau, gộp chung path. [x, y, dx, dy] là độ dài vát. */
function scallions(list, w = 5.2) {
  const mv = (a, b, k = 1) => list.map(([x, y, p, q]) => [x + a, y + b, p * k, q * k]);
  return dabs(list, '#3A1204', w, { opacity: 0.32, transform: 'translate(.8 1.5)' }) + dabs(list, '#23893A', w) + dabs(mv(-0.35, -0.45), '#63BE3C', w * 0.82) + dabs(mv(0.25, 0.3), '#2F8F38', w * 0.56) + dabs(mv(0.45, 0.55), '#DDF3AE', w * 0.42);
}

/** Lát sả thái khoanh mỏng. */
const ring = (x, y, r, rot) => elli(x + 0.7, y + 1.2, r, r * 0.84, '#4A1204', rot, { opacity: 0.35 }) + elli(x, y, r, r * 0.84, lin(['#FBFFE2', '#DDEBA0', '#A9CB62']), rot) + elli(x, y, r * 0.62, r * 0.5, 'none', rot, { stroke: '#C890AE', 'stroke-width': 0.8 }) + elli(x, y, r * 0.24, r * 0.2, '#9DB650', rot);

/** Gộp thuộc tính nét lặp lại lên nhóm cha cho file nhẹ (mọi mảng tô đều tự ghi fill riêng). */
const gon = (c) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${c.flat(9).join('').replace(/ stroke-linecap="round"| stroke-linejoin="round"| fill="none"/g, '')}</g>`;

export default () => {
  const inner = closed(arcPts(CX, CY, RI, 0, 345, 24));

  // nước dùng sa tế
  let soup = circ(CX, CY, RI, radU([[0, '#FF9A3C'], [0.45, '#F4601E'], [0.8, '#DB3A12'], [1, '#A31F0A']], CX + 14, CY + 20, RI * 1.12));
  soup += el(crescent(arcPts(CX, CY, RI * 0.955, 0, 342, 20), { dir: LO, w: 7, pow: 1.3, cut: 0.25 }), '#FFB25E', { opacity: 0.55 });
  const oil = (list) => list.map(([x, y, r]) => elli(x, y, r, r * 0.9, '#FF8A34', 0, { opacity: 0.5 }) + elli(x, y, r, r * 0.9, 'none', 0, { stroke: '#FFC684', 'stroke-width': 0.7, opacity: 0.6 })).join('') +
    dabs(list.map(([x, y, r]) => [x - r * 0.5, y - r * 0.35, r * 0.3, -r * 0.2]), '#FFF4DC', 1, { opacity: 0.9 });
  // vụn sa tế: ớt đỏ sẫm, hạt vàng, tép sả
  const R = rng('sate'), bits = scatter(arcPts(CX, CY, RI * 0.93, -10, 170, 14).concat(arcPts(CX, CY + 6, RI * 0.66, 170, -10, 10)), 40, R, 4.6), bit = (k) => ([a, b]) => [a, b, R.pm(k), R.pm(k)];
  const sate = dabs(bits.slice(0, 20).map(bit(1.6)), '#9A1606', 1.7, { opacity: 0.85 }) + dabs(bits.slice(20, 30).map(bit(1)), '#FFD257', 1.3) + dabs(bits.slice(30).map(bit(2.2)), '#FFF0BE', 1, { opacity: 0.85 });
  const sheen = line(open(arcPts(CX, CY, RI * 0.93, 96, 126, 4)) + open(arcPts(CX, CY, RI * 0.93, 131, 136, 2)), '#FFE0B4', 1.9, { opacity: 0.5 });

  // bún sợi to, gắp thành lọn
  const N = [
    [[58, 124], [62, 146], [84, 168], [114, 178]],
    [[70, 112], [72, 132], [94, 153], [126, 162]],
    [[158, 170], [130, 183], [100, 174], [74, 150]],
    [[98, 134], [118, 117], [144, 116], [162, 126]],
    [[66, 116], [92, 100], [122, 108], [134, 132]],
    [[132, 104], [118, 126], [96, 136], [84, 156]],
    [[92, 110], [112, 122], [118, 142], [106, 166]],
  ];
  const nest = N.map((q, i) => noodleStrand(q, { kind: 'bun', w: 4.4, k: i % 3 === 2 ? 3 : 4, seed: 'b' + i, sh: 0.5 })).join('');
  const sink = circ(CX, CY, RI, radU([[0, '#F4601E', 0], [0.6, '#F4601E', 0], [0.82, '#EE5418', 0.5], [1, '#DB3A12', 0.9]], CX - 4, CY + 8, RI * 0.98));

  return svg(gon([
    bowl(CX, CY, RB),
    soup,
    clip(inner, fatDrops(CX, CY, RI * 0.94, { kind: 'boHue', seed: 4, n: 6 }) + nest + sink),
    sate, sheen,
    oil([[187, 146, 5.4], [180, 156, 2.8], [195, 133, 2.4], [57, 163, 4.2], [70, 179, 2.6], [138, 195, 4.6], [120, 199, 2], [90, 188, 3]]),
    lemongrass(170, 164, { rot: -40, len: 54, w: 11.5 }),
    blossom(76, 74, { rx: 34, ry: 25, rot: -36, seed: 5 }),
    knuckle(68, 126, { r: 28, rot: -12, seed: 3 }),
    crabBall(112, 173, { r: 14.5, seed: 1 }),
    crabBall(137, 163, { r: 13, seed: 2 }),
    shank(126, 62, { rot: -10, w: 61, h: 44, seed: 1 }),
    shank(163, 82, { rot: 30, w: 61, h: 44, seed: 2, fy: -1 }),
    shank(160, 119, { rot: 68, w: 57, h: 43, seed: 5, fx: -1 }),
    rauRam(116, 119, 150, 31, 11), rauRam(115, 115, 190, 32, 11),
    coriander(111, 132, { rot: -64, s: 1.02, seed: 6, leaves: 4 }),
    scallions([[88, 151, 1.6, 0.8], [108, 146, 0.8, -1.8], [122, 141, 2.2, 0.4], [145, 145, 1.2, 1.4], [84, 162, -1.4, 1.2]]),
    scallions([[99, 157, 1.2, 1], [131, 147, -1, 1.6], [113, 153, 1.8, -0.4], [97, 145, 0.4, 1.4], [134, 137, 1.4, -0.8]], 4),
    chilliSlice(141, 94, { r: 5.6, rot: -20, seed: 1 }),
    chilliSlice(92, 150, { r: 5.2, rot: 30, seed: 2 }),
    ring(196, 116, 4.4, 20), ring(57, 156, 4, -30),
    bowlShade(CX, CY, RI, { color: '#5A1206', o: 0.5 }),
  ]), { shadow: { cx: CX, cy: CY, r: RB } });
};
