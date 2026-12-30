// Chè Thái sầu riêng: chén thuỷ tinh, nước cốt dừa đá bào, hạt lựu củ năng, thạch xanh vàng, mít, nhãn, cơm sầu riêng.
import { rng, at, blobPts, closed, poly, open, tube, arcPts, crescent, lin, rad, radU, clip, el, line, circ, elli, dabs, svg, num, LIGHT, roundShadow } from '../kit.mjs';

const CX = 120, CY = 117, R0 = 105, RI = 90;
const DOWN = [-LIGHT[0], -LIGHT[1]];
const SH = '#7A5A2A';
const arc = (r, a0, a1) => open(arcPts(CX, CY, r, a0, a1, Math.max(3, Math.ceil(Math.abs(a1 - a0) / 24))));
const ring = (r, stroke, w, o = 1) => `<circle cx="${CX}" cy="${CY}" r="${num(r)}" fill="none" stroke="${stroke}" stroke-width="${w}"${o === 1 ? '' : ` opacity="${o}"`}/>`;
const polar = (a, r) => [CX + r * Math.cos((a * Math.PI) / 180), CY + r * Math.sin((a * Math.PI) / 180)];

// ---------------------------------------------------------------- chén thuỷ tinh dập múi, miệng lượn nhẹ
function glassBack() {
  const n = 22, rim = Array.from({ length: n * 4 }, (_, i) => polar((i / (n * 4)) * 360, R0 - [2.3, 0.5, 0, 0.5][i % 4]));
  const groove = (da, r0, r1) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 360 + da, p = polar(a, r0), q = polar(a, r1); return [p[0], p[1], q[0] - p[0], q[1] - p[1]]; });
  const d = closed(rim);
  return el(d, lin([[0, '#FFFFFF', 0.96], [0.42, '#E2F5EC', 0.9], [1, '#A3D4BF', 0.94]])) +
    dabs(groove(0, RI + 3.5, R0 - 3), '#4F9C80', 1.4, { opacity: 0.3 }) +
    dabs(groove(1.1, RI + 3.5, R0 - 3), '#FFFFFF', 1.6, { opacity: 0.9 }) +
    line(d, lin(['#BFE0D1', '#FFFFFF', '#5FA88B']), 1.3) +
    ring(RI + 1.3, lin(['#5A9F84', '#A9D3C1', '#FFFFFF']), 2.4, 0.75);
}
const glassFront = () =>
  line(arc(R0 - 8, 196, 240), '#FFFFFF', 5.2) + line(arc(R0 - 8, 249, 256), '#FFFFFF', 5.2) +
  line(arc(R0 - 7.6, 26, 60), '#FFFFFF', 2.8, { opacity: 0.85 }) + line(arc(R0 - 7.6, 67, 72), '#FFFFFF', 2.8, { opacity: 0.85 });

// ---------------------------------------------------------------- nước cốt dừa
function milk() {
  const rim = arcPts(CX, CY, RI, 0, 337.5, 16);
  return circ(CX, CY, RI, radU(['#FFFFFF', [0.62, '#FFFEF8'], [0.86, '#F9F5E6'], [1, '#E9E5CF']], CX - 6, CY - 2, RI * 1.08)) +
    el(crescent(rim, { w: 12, cut: -0.2, pow: 0.9 }), '#8E9A6A', { opacity: 0.17 }) +
    el(crescent(rim, { w: 5, cut: -0.1 }), '#5F7C58', { opacity: 0.22 });
}

// ---------------------------------------------------------------- đá bào: gộp mọi mảnh theo sắc độ
function ice(list) {
  const q = { base: '', w: '', m: '', k: '', e: '' };
  list.forEach(([x, y, r], z) => {
    const R = rng('ice' + z), n = R.i(5, 6), rot = R() * 360, P = [];
    for (let i = 0; i < n; i++) { const a = ((rot + (i / n) * 360 + R.pm(14)) * Math.PI) / 180, k = r * R.r(0.8, 1.14); P.push([x + k * Math.cos(a), y + k * 0.88 * Math.sin(a)]); }
    const c = [x + R.pm(r * 0.22), y + R.pm(r * 0.22)];
    q.base += poly(P);
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2 - x, my = (a[1] + b[1]) / 2 - y, l = Math.hypot(mx, my) || 1, k = (mx * LIGHT[0] + my * LIGHT[1]) / l;
      if (k > 0.3) q.w += poly([a, b, c]); else if (k < -0.75) q.k += poly([a, b, c]); else if (k < -0.2) q.m += poly([a, b, c]);
    }
    q.e += poly([P[0], c, P[Math.floor(n / 2)]], false);
  });
  return el(q.base, '#4F7568', { opacity: 0.26, transform: 'translate(1.4 2.2)' }) + el(q.base, '#E3F4F2') + el(q.w, '#FFFFFF') + el(q.m, '#C3E3E2') + el(q.k, '#A2CFD0') + line(q.e, '#FFFFFF', 0.9);
}

// ---------------------------------------------------------------- thạch: thanh trong, cắt vuông đầu
const JELLY = {
  g: { f: ['#17893A', '#35B045', '#8FE45C'], glow: '#D6FF8E' },
  y: { f: ['#F0AE00', '#FFCF1A', '#FFE95E'], glow: '#FFFDC9' },
};
function jelly(x, y, rot, len = 40, { w = 4.8, bend = 2, c = 'g' } = {}) {
  const m = JELLY[c], t = at(x, y, rot), h = len / 2, q = 1.4;
  const b = (u) => bend * (1 - (u / h) ** 2);
  const P = t.all([[-h, -w + q], [-h + q, b(h - q) - w], [0, bend - w], [h - q, b(h - q) - w], [h, -w + q], [h, w - q], [h - q, b(h - q) + w], [0, bend + w], [-h + q, b(h - q) + w], [-h, w - q]]);
  const d = closed(P, 0.11);
  const nrm = at(0, 0, rot)(0, -1), sg = nrm[0] * LIGHT[0] + nrm[1] * LIGHT[1] > 0 ? 1 : -1;
  const lane = (k, a, z) => open(t.all([a, (a + z) / 2, z].map((u) => [u, b(u) - w * k * sg])));
  const nx = nrm[0] * 0.5 * sg, ny = nrm[1] * 0.5 * sg;
  return el(d, SH, { opacity: 0.32, transform: 'translate(1.5 2.5)' }) +
    el(d, lin(m.f, [0.5 + nx, 0.5 + ny, 0.5 - nx, 0.5 - ny])) +
    line(lane(-0.55, -h + 4, h - 4), m.glow, w * 0.46, { opacity: 0.62 }) +
    line(lane(0.52, -h + 3.6, h * 0.35) + lane(0.52, h * 0.56, h * 0.66), '#FFFFFF', w * 0.36, { opacity: 0.93 });
}

// ---------------------------------------------------------------- mít: sợi dày vàng nghệ, thớ dọc
function jackfruit(x, y, rot, len = 46, { w = 6, bend = 4, seed = 1 } = {}) {
  const R = rng('mit' + seed), t = at(x, y, rot), h = len / 2;
  const c = (u) => bend * (1 - u * u) + 1.1 * Math.sin(u * 5 + seed);
  const W = (k) => w * (0.7 + 0.3 * Math.sin(Math.PI * k)) * R.r(0.9, 1.1);
  const P = t.all(tube([-1, -0.5, 0, 0.5, 1].map((u) => [u * h, c(u)]), W, { cap: false }));
  const fib = [-0.45, 0, 0.45].map((k) => open(t.all([-0.9 + R() * 0.3, 0, 0.95 - R() * 0.3].map((u) => [u * h, c(u) + k * w]))));
  const d = closed(P, 0.14);
  return el(d, SH, { opacity: 0.34, transform: 'translate(1.6 2.6)' }) + el(d, lin(['#FFE25E', '#FFC526', '#F5A00E'])) +
    line(fib.join(''), '#DB8400', 0.9, { opacity: 0.6 }) +
    el(crescent(P, { dir: DOWN, w: 2.2 }), '#D47800', { opacity: 0.4 }) +
    el(crescent(P, { w: 2.2, e: 0.8 }), '#FFFACB', { opacity: 0.95 });
}

// ---------------------------------------------------------------- nhãn bóc vỏ: cùi trong như ngọc, miệng rách nơi lấy hạt
function longan(x, y, r, rot, seed) {
  const P = at(x, y, rot).all(blobPts(r, r * 0.95, { seed: 'nhan' + seed, n: 10, wob: 0.045 }));
  // miệng trái cắt lệch sang một bên, lòng rỗng màu sữa
  const H = at(x, y, rot, r).all([[0.98, -0.02], [0.86, -0.4], [0.6, -0.62], [0.38, -0.5], [0.34, -0.1], [0.46, 0.34], [0.7, 0.56], [0.9, 0.36]]);
  const d = closed(P), hd = closed(H);
  return el(d, SH, { opacity: 0.36, transform: 'translate(1.8 3)' }) +
    el(d, rad(['#FFFFFF', '#F7F7EE', [0.7, '#DDE1CC'], '#AFBE9C'], [0.36, 0.32, 0.8])) +
    el(crescent(P, { dir: DOWN, w: r * 0.26, e: r * 0.09 }), '#FFFFFF', { opacity: 0.6 }) +
    el(hd, lin(['#C3C5A4', '#DDDEC8', '#F2F1E2'])) + line(hd, '#FFFFFF', 1.5) +
    elli(x - r * 0.42, y - r * 0.46, r * 0.3, r * 0.16, '#FFFFFF', -40);
}

// ---------------------------------------------------------------- hạt lựu: củ năng áo bột đỏ, lõi trắng mờ
const RUBY = [0, 1, 2, 3].map((i) => {
  const P = blobPts(6.5, 5.7, { seed: 'luu' + i, n: 7, wob: 0.1, sq: 3 }), d = closed(P);
  return `<g id="luu${i}">` + el(d, '#6B1420', { opacity: 0.36, transform: 'translate(1.3 2.2)' }) + el(d, rad(['#FF6A70', '#EC2140', '#B8092A'], [0.62, 0.68, 0.74])) +
    el(closed(blobPts(3.1, 2.3, { seed: 'loi' + i, n: 6, wob: 0.16, sq: 3 }).map(([a, b]) => [a + 0.7, b + 0.9])), '#FFD3CC', { opacity: 0.66 }) +
    el(crescent(P, { dir: DOWN, w: 1.8, e: 0.7 }), '#FF9FA2', { opacity: 0.75 }) +
    line('M-3.7-1.1c.4-1.3 1.2-2.1 2.7-2.6', '#FFFFFF', 1.8, { opacity: 0.95 }) + circ(1.7, -3.7, 0.7, '#FFFFFF') + '</g>';
}).join('');
const ruby = (x, y, s, i) => `<use href="#luu${i % 4}" transform="translate(${num(x)} ${num(y)})${s === 1 ? '' : ` scale(${s.toFixed(2)})`}"/>`;

// ---------------------------------------------------------------- cơm sầu riêng: mấy múi mềm béo chồng lên nhau
function lobe(x, y, rot, len, w, { bend = 4, seed = 1 } = {}) {
  const R = rng('sr' + seed), t = at(x, y, rot), h = len / 2;
  const base = (u) => bend * (1 - u * u);
  const P = t.all(Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), q = 1 / (Math.abs(u) ** 2.35 + Math.abs(v) ** 2.35) ** (1 / 2.35);
    return [u * q * h, base(u * q) + v * q * w * (1 - 0.17 * u) * R.r(0.95, 1.06)];
  }));
  const d = closed(P);
  // nếp gấp mềm thuôn hai đầu, chạy dọc múi
  const folds = [[-0.12, -0.78, 0.5, 0.1], [0.36, -0.35, 0.84, 0.08], [-0.5, -0.1, 0.8, -0.1], [0.6, -0.72, -0.1, 0.07]].map(([k, a, z, v]) =>
    closed(t.all(tube([0, 0.34, 0.67, 1].map((q) => { const u = a + (z - a) * q; return [u * h, base(u) + w * (k * (1.08 - 0.42 * u * u) + v * Math.sin(q * 5.4))]; }), (q) => 0.25 + 1.05 * Math.sin(Math.PI * q), { cap: false })))).join('');
  return el(d, '#7A4A08', { opacity: 0.15, transform: 'translate(3.4 5.8)' }) + el(d, '#7A4A08', { opacity: 0.32, transform: 'translate(1.7 3)' }) +
    el(d, lin(['#FFF7BE', '#FFE47A', '#F2B93A'])) +
    el(crescent(P, { dir: DOWN, w: w * 0.55 }), '#DB9110', { opacity: 0.3 }) +
    el(folds, '#FFFDE4', { opacity: 0.9, transform: 'translate(.8 1.9)' }) + el(folds, '#D3921D', { opacity: 0.62 }) +
    el(crescent(P, { w: w * 0.3, e: w * 0.14, cut: 0.3 }), '#FFFFFF', { opacity: 0.85 });
}
const pool = (x, y) => el(closed(at(x, y, -14).all(blobPts(55, 39, { seed: 'kem', n: 11, wob: 0.1 }))), '#FFE88F', { opacity: 0.5 });
const durian = (x, y) =>
  lobe(x + 21, y - 13, 26, 58, 17.5, { bend: -3, seed: 1 }) +
  lobe(x - 18, y - 8, -42, 60, 18, { bend: -3, seed: 2 }) +
  lobe(x + 6, y + 10, -10, 76, 19.5, { bend: 5, seed: 3 });

export default () => {
  const R = rng('che-thai');
  const inner = closed(arcPts(CX, CY, RI, 0, 337.5, 16));
  const shards = ice([[78, 50, 8], [92, 42, 8.5], [107, 38, 7], [148, 43, 9], [163, 49, 7.5], [191, 88, 8.5], [198, 104, 7], [186, 102, 7], [191, 152, 8], [181, 167, 9], [168, 178, 7], [72, 176, 9], [60, 164, 7.5], [86, 186, 7.5], [100, 190, 7], [42, 118, 7], [122, 194, 7.5]]);
  const strips = [
    jelly(50, 96, -74, 36, { c: 'y', bend: -2 }), jelly(61, 82, -52, 44, { bend: -2 }), jelly(84, 60, -22, 42, { bend: -2 }), jelly(72, 76, -62, 40, { c: 'y', bend: 2 }), jelly(84, 78, -34, 44, { bend: 2 }), jelly(66, 106, -12, 38, { bend: 2 }), jelly(108, 60, 10, 38, { c: 'y', bend: -2 }),
    jelly(158, 58, 24, 40, { bend: -2 }), jelly(181, 86, 66, 38, { bend: -2 }), jelly(168, 72, 48, 40, { c: 'y', bend: 2 }),
    jelly(148, 187, -10, 38, { c: 'y', bend: 2 }), jelly(158, 173, -36, 42, { bend: 2 }), jelly(130, 175, 16, 42, { bend: 2 }),
  ];
  const mit = [jackfruit(192, 123, 86, 42, { seed: 1, bend: -3 }), jackfruit(180, 133, 68, 46, { seed: 2, bend: -4 }), jackfruit(165, 142, 48, 46, { seed: 3, bend: -3 }), jackfruit(146, 151, 24, 46, { seed: 4, bend: 3 })];
  const nhan = [longan(131, 47, 13, -200, 2), longan(93, 172, 13, 150, 1), longan(112, 158, 14, 40, 3)];
  const spots = [[56, 122], [68, 118], [80, 122], [47, 134], [59, 134], [71, 131], [84, 134], [96, 140], [51, 146], [63, 146], [76, 145], [89, 147], [58, 158], [70, 158], [82, 157], [65, 139], [78, 139], [72, 151],
    [95, 78], [104, 71], [168, 101], [177, 107], [140, 164], [160, 160], [133, 181], [150, 60]];
  const rubies = '<defs>' + RUBY + '</defs>' + spots.map(([x, y], i) => ruby(x + R.pm(1), y + R.pm(1), R.r(0.95, 1.2), i)).join('');
  return svg([
    glassBack(), milk(), clip(inner, shards), pool(126, 108),
    strips.join(''), mit.join(''), nhan.join(''), rubies,
    durian(122, 103), glassFront(),
  ], { shadow: roundShadow(CX, CY, R0 - 1, { o: 0.3 }) });
};
