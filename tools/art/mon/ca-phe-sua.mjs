// Cà phê sữa đá: ly thấp đế dày, cà phê đậm trên lớp sữa đặc, đá viên to, thìa dài, phin nhôm đứng cạnh.
import {
  svg, rng, Pen, closed, tube, along, poly, el, line, circ, elli, g, clip, lin, linU, rad, dabs, lerp, at, DEG, crescent,
} from '../kit.mjs';

// ---------------------------------------------------------------- hình học cái ly
const CX = 79, RIM = 72, BASE = 222, RX = 60, BX = 50, K = 0.16;
const YS = 92, FLOOR = 203;                       // mặt cà phê, đáy trong
const hw = (y) => lerp(RX, BX, (y - RIM) / (BASE - 10 - RIM)); // nửa bề rộng ngoài
const hi = (y) => hw(y) - 3.6;                    // nửa bề rộng lòng ly

const glassD = () => {
  const p = new Pen().M(CX - RX, RIM).L(CX - hw(208), 208);
  p.C(CX - hw(208) + 0.8, 218, CX - 27, 223.5, CX, 223.5).C(CX + 27, 223.5, CX + hw(208) - 0.8, 218, CX + hw(208), 208);
  p.L(CX + RX, RIM).C(CX + RX, RIM + 13, CX - RX, RIM + 13, CX - RX, RIM);
  return p.Z().d;
};
/** Khối chất lỏng từ mặt y0 (mép trước cong xuống) tới đáy trong. */
const liquidD = (y0) => {
  const a = hi(y0), b = hi(196), e = a * K * 1.32;
  return new Pen().M(CX - a, y0).C(CX - a, y0 + e, CX + a, y0 + e, CX + a, y0).L(CX + b, 196)
    .C(CX + b - 1, 204, CX + 26, 209, CX, 209).C(CX - 26, 209, CX - b + 1, 204, CX - b, 196).Z().d;
};
/** Như trên nhưng gồm cả nửa sau của mặt thoáng. */
const liquidFullD = (y0) => {
  const a = hi(y0), b = hi(196), e = a * K * 1.32;
  return new Pen().M(CX - a, y0).C(CX - a, y0 - e, CX + a, y0 - e, CX + a, y0).L(CX + b, 196)
    .C(CX + b - 1, 204, CX + 26, 209, CX, 209).C(CX - 26, 209, CX - b + 1, 204, CX - b, 196).Z().d;
};

// ---------------------------------------------------------------- đá viên
const roundPoly = (pts, r) => {
  const n = pts.length, pen = new Pen();
  pts.forEach((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const ra = Math.min(r, la * 0.45), rb = Math.min(r, lb * 0.45);
    const s = [p[0] + ((a[0] - p[0]) * ra) / la, p[1] + ((a[1] - p[1]) * ra) / la];
    const e = [p[0] + ((b[0] - p[0]) * rb) / lb, p[1] + ((b[1] - p[1]) * rb) / lb];
    if (i) pen.L(...s); else pen.M(...s);
    pen.C(lerp(s[0], p[0], 0.62), lerp(s[1], p[1], 0.62), lerp(e[0], p[0], 0.62), lerp(e[1], p[1], 0.62), ...e);
  });
  return pen.Z().d;
};
const hull = (P) => {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (q) => { const h = []; for (const v of q) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], v) <= 0) h.pop(); h.push(v); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
};
// Hai bảng màu: ló trên không khí (trắng xanh) và chìm trong cà phê (hổ phách).
const AIR = { sil: [[0, '#FFFFFF'], [1, '#E3F1F1']], top: ['#FFFFFF', '#DDEFF1'], mid: [[0, '#CFE5E8'], [0.6, '#E2F0F1'], [1, '#C9DFE0']], dark: [[0, '#8FB9C1'], [0.6, '#B4D2D6'], [1, '#CFE0DE']], shade: '#3D6A70', edge: '#fff', so: 0.25 };
const DIP = { sil: [[0, '#F2CB98'], [1, '#B06C38']], top: ['#EBBE88', '#C98A52'], mid: [[0, '#A9632F'], [0.6, '#8A4A20'], [1, '#6B3414']], dark: [[0, '#6A3315'], [0.6, '#57280F'], [1, '#7C4019']], shade: '#1C0A04', edge: '#FFE3BC', so: 0.45 };
function iceCube(cx, cy, s, yaw, pitch, roll, { o = 1, seed = 1, C = AIR } = {}) {
  const R = rng('ice' + seed);
  const [cyw, syw, cp, sp, cr, sr] = [yaw, pitch, roll].flatMap((d) => [Math.cos(d * DEG), Math.sin(d * DEG)]);
  const rot = ([x, y, z]) => {
    [x, z] = [x * cyw + z * syw, -x * syw + z * cyw];
    [y, z] = [y * cp - z * sp, y * sp + z * cp];
    [x, y] = [x * cr - y * sr, x * sr + y * cr];
    return [x, y, z];
  };
  const h = s / 2, V = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push(rot([x, y, z]));
  const P = V.map((v) => [cx + v[0] * h, cy + v[1] * h]);
  const quads = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
  const faces = quads.map((q) => {
    const c = [0, 1, 2].map((k) => q.reduce((t, i) => t + V[i][k], 0) / 4);
    return { q, c, l: -0.5 * c[0] - 0.8 * c[1] + 0.3 * c[2] };
  }).filter((f) => f.c[2] > 0.04).sort((a, b) => a.l - b.l);
  const sil = roundPoly(hull(P), s * 0.16);
  let out = el(sil, C.shade, { opacity: C.so, transform: 'translate(1.6 2.2)' });
  out += el(sil, lin(C.sil));
  faces.forEach((f, i) => {
    const m = [cx + f.c[0] * h, cy + f.c[1] * h];
    const q = f.q.map((j) => [lerp(P[j][0], m[0], 0.09), lerp(P[j][1], m[1], 0.09)]);
    const top = i === faces.length - 1, dark = i === 0 && faces.length > 1;
    out += el(roundPoly(q, s * 0.12), lin(top ? C.top : dark ? C.dark : C.mid));
    // góc trong khúc xạ sáng
    const k = (u, v) => { const a = [lerp(q[0][0], q[1][0], u), lerp(q[0][1], q[1][1], u)], b = [lerp(q[3][0], q[2][0], u), lerp(q[3][1], q[2][1], u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
    if (!top) {
      out += el(roundPoly([k(0.12, 0.14), k(0.62, 0.14), k(0.4, 0.5), k(0.12, 0.74)], s * 0.08), C.edge, { opacity: C === AIR ? 0.5 : 0.22 });
      out += line(poly([k(0.86, 0.3), k(0.86, 0.8)], false), C.edge, 1.1, { opacity: 0.6 });
    } else out += line(poly([k(0.2, 0.16), k(0.2, 0.62)], false), '#fff', 1.6, { opacity: C === AIR ? 1 : 0.55 });
  });
  out += dabs(Array.from({ length: 4 }, () => [cx + R.pm(h * 0.45), cy + R.pm(h * 0.45)]), C.edge, 1.2, { opacity: 0.75 });
  return g(out, { opacity: o === 1 ? undefined : o });
}

// ---------------------------------------------------------------- sữa loang
const wave = (pts, fill, o) => {
  const p = new Pen().M(CX - 62, 216).L(...pts[0]).S(pts).L(CX + 62, 216);
  return el(p.Z().d, fill, o);
};
const plume = (pts, w0) => {
  const l = along(pts, 8), y1 = pts[0][1], y0 = pts[pts.length - 1][1] - 3;
  const w = (t) => w0 * (1 - t) ** 0.75 * (1 + 0.22 * Math.sin(t * 6.5 + 0.6)) + 1;
  const halo = linU([[0, '#D8934F', 0], [0.6, '#D8934F', 1]], 0, y0, 0, y1);
  return [[4.4, 0.18], [2.1, 0.28]].map(([e, q]) => el(closed(tube(l, (t) => w(t) + e)), halo, { opacity: q })).join('')
    + el(closed(tube(l, w)), linU([[0, '#D9A062', 0], [0.4, '#DDAA6C', 0.5], [0.75, '#EFCB97', 0.85], [1, '#FBE6C0', 0.95]], 0, y0, 0, y1));
};

function milk() {
  const X = (v) => CX + v;

  return [
    el(poly([[X(-62), 128], [X(62), 128], [X(62), 216], [X(-62), 216]]), linU([[0, '#8A4319', 0], [0.55, '#A65A26', 0.75], [1, '#C98746', 1]], 0, 128, 0, 176)),
    wave([[X(-62), 160], [X(-46), 154], [X(-30), 159], [X(-12), 167], [X(6), 160], [X(20), 151], [X(36), 156], [X(50), 164], [X(62), 158]], '#BE7A3E', { opacity: 0.75 }),
    // cuộn khói sữa bốc lên
    plume([[X(-44), 180], [X(-45), 166], [X(-35), 153], [X(-24), 143], [X(-24), 130], [X(-33), 121]], 9),
    plume([[X(-10), 182], [X(-14), 171], [X(-7), 161], [X(4), 155], [X(7), 147]], 6),
    plume([[X(27), 181], [X(29), 167], [X(19), 154], [X(13), 141], [X(20), 128], [X(31), 121], [X(33), 112]], 10),
    plume([[X(47), 178], [X(48), 166], [X(42), 156], [X(45), 145]], 5.5),
    wave([[X(-62), 172], [X(-48), 168], [X(-34), 166], [X(-18), 173], [X(-2), 175], [X(14), 168], [X(28), 166], [X(42), 172], [X(62), 167]], '#E2B376', { opacity: 0.9 }),
    wave([[X(-62), 178], [X(-46), 175], [X(-32), 172], [X(-16), 179], [X(0), 180], [X(16), 174], [X(30), 173], [X(44), 178], [X(62), 174]], linU([[0, '#FFF6E2'], [0.5, '#FFEBC4'], [1, '#F4D397']], 0, 172, 0, 210)),
    // vệt cà phê chìm xuống sữa
    el(closed(tube(along([[X(-50), 186], [X(-32), 180.5], [X(-14), 186.5], [X(4), 189], [X(20), 184]], 10), (t) => 1.7 * Math.sin(Math.PI * t) + 0.2)), '#E0AC6C', { opacity: 0.55 }),
    el(closed(tube(along([[X(8), 192], [X(24), 187], [X(38), 187], [X(50), 190]], 8), (t) => 1.4 * Math.sin(Math.PI * t) + 0.2)), '#E0AC6C', { opacity: 0.45 }),
    el(closed(tube(along([[X(-40), 194], [X(-24), 190.5], [X(-8), 195.5], [X(6), 196.5]], 8), (t) => 1.3 * Math.sin(Math.PI * t) + 0.2)), '#FFFFFF', { opacity: 0.75 }),
  ].join('');
}

// ---------------------------------------------------------------- thìa dài
function spoon() {
  const A = [43, 187], B = [176, 17];
  const L = Array.from({ length: 11 }, (_, i) => [lerp(A[0], B[0], i / 10), lerp(A[1], B[1], i / 10)]);
  const w = (t) => 2.5 + 3.7 * Math.max(0, (t - 0.66) / 0.34) ** 1.25;
  const pts = tube(L, w);
  const ang = Math.atan2(B[1] - A[1], B[0] - A[0]), nx = -Math.sin(ang), ny = Math.cos(ang);
  const metal = linU([[0, '#8FA09B'], [0.28, '#F7FAF9'], [0.55, '#C9D3D0'], [1, '#7C8C88']], 150 - nx * 5, 50 - ny * 5, 150 + nx * 5, 50 + ny * 5);
  const P = (t, k) => [lerp(A[0], B[0], t) + nx * k, lerp(A[1], B[1], t) + ny * k];
  return el(closed(pts), metal)
    + el(crescent(pts, { dir: [0.75, 0.66], w: 1.5 }), '#5B6B67', { opacity: 0.5 })
    + line(poly([P(0.56, -0.9), P(0.93, -2.4)], false), '#fff', 1.2, { opacity: 0.9 })
    + el(closed([P(0.86, -0.4), P(0.95, -2.6), P(0.99, -0.2), P(0.95, 2.4)]), '#9AA9A5', { opacity: 0.45 })
    + line(poly([P(0.88, 0.6), P(0.965, 2.2)], false), '#fff', 0.9, { opacity: 0.8 });
}

// ---------------------------------------------------------------- phin nhôm
function phin(cx, by) {
  const e = 0.17;
  const steel = (r) => linU([[0, '#8C9996'], [0.1, '#C6D0CD'], [0.24, '#FFFFFF'], [0.36, '#E3E9E7'], [0.55, '#AEBAB7'], [0.72, '#8A9794'], [0.86, '#B9C4C1'], [0.94, '#DDE4E2'], [1, '#83908D']], cx - r, 0, cx + r, 0);
  const cyl = (r0, y0, r1, y1, fill, o) => el(new Pen().M(cx - r0, y0).L(cx - r1, y1).C(cx - r1, y1 + r1 * e * 1.32, cx + r1, y1 + r1 * e * 1.32, cx + r1, y1).L(cx + r0, y0)
    .C(cx + r0, y0 - r0 * e * 1.32, cx - r0, y0 - r0 * e * 1.32, cx - r0, y0).Z().d, fill, o);
  const arc = (r, y, a = 1, b = a) => new Pen().M(cx - r * a, y + r * e * Math.sqrt(1 - a * a)).C(cx - r * a * 0.6, y + r * e * 1.18, cx + r * b * 0.6, y + r * e * 1.18, cx + r * b, y + r * e * Math.sqrt(1 - b * b)).d;
  const R0 = 47, y = by - 12;       // đĩa đế
  const top = y - 68;               // miệng cốc
  return [
    // vành đế
    cyl(30, y, 29, y + 6, steel(30)),
    cyl(30, y, 29, y + 6, '#24352F', { opacity: 0.35 }),
    cyl(R0, y - 2, R0 - 1.5, y + 2.2, steel(R0)),
    elli(cx, y - 2, R0, R0 * e, lin(['#FFFFFF', '#C4CFCC', '#94A19E'], [0, 0.2, 1, 0.8])),
    elli(cx, y - 1.6, R0 - 3.4, (R0 - 3.4) * e, lin(['#A3B0AD', '#CDD6D4', '#F1F5F4'], [0, 0.1, 1, 0.9])),
    elli(cx + 3, y - 1.4, 38, 38 * e, '#4C5E58', 0, { opacity: 0.4 }),
    line(arc(R0 - 1, y - 1.6, 0.9, 0.5), '#fff', 1.3, { opacity: 0.9 }),
    // tai cầm
    line(new Pen().M(cx + 32, top + 17).C(cx + 47, top + 13, cx + 49, top + 36, cx + 32.5, top + 38).d, '#7B8986', 5),
    line(new Pen().M(cx + 32, top + 16.4).C(cx + 46.4, top + 12.6, cx + 48, top + 35, cx + 32.5, top + 37.2).d, '#DCE4E1', 2.4),
    // thân cốc
    cyl(34, top, 32, y - 3.4, steel(34)),
    cyl(34, top, 32, y - 3.4, linU([[0, '#1F3A30', 0.3], [0.18, '#1F3A30', 0], [0.8, '#1F3A30', 0], [1, '#1F3A30', 0.28]], 0, top, 0, y)),
    // gân dập
    ...[top + 21, y - 14].map((v) => line(arc(33.2, v, 0.97), '#6C7B77', 1.5, { opacity: 0.65 }) + line(arc(33.2, v + 1.8, 0.97), '#fff', 1.3, { opacity: 0.75 })),
    // ánh nâu của ly cà phê hắt sang
    cyl(34, top + 8, 32, y - 4, linU([[0, '#B4713A', 0.4], [1, '#B4713A', 0]], cx - 34, 0, cx - 20, 0)),
    // nắp
    cyl(38, top - 3, 37, top + 5, steel(38)),
    cyl(37, top + 3, 37, top + 5.4, '#42524D', { opacity: 0.35 }),
    elli(cx, top - 3, 38, 38 * e, lin(['#FFFFFF', '#D8E0DE', '#9BA8A5'], [0, 0.1, 1, 0.9])),
    line(arc(37.4, top - 2.8, 0.93, 0.6), '#fff', 1.4),
    el(new Pen().M(cx - 27, top - 4).C(cx - 24, top - 11, cx - 13, top - 13.5, cx, top - 13.5).C(cx + 13, top - 13.5, cx + 24, top - 11, cx + 27, top - 4).C(cx + 20, top + 0.6, cx - 20, top + 0.6, cx - 27, top - 4).Z().d,
      linU([[0, '#9AA8A4'], [0.25, '#FFFFFF'], [0.5, '#CBD5D2'], [0.78, '#8E9C98'], [1, '#C3CDCA']], cx - 27, 0, cx + 27, 0)),
    // núm
    elli(cx, top - 13, 9.4, 2.2, '#4C5E58', 0, { opacity: 0.45 }),
    el(new Pen().M(cx - 4.4, top - 13).C(cx - 4.2, top - 17, cx - 8, top - 18, cx - 8, top - 21.4).C(cx - 8, top - 26, cx + 8, top - 26, cx + 8, top - 21.4).C(cx + 8, top - 18, cx + 4.2, top - 17, cx + 4.4, top - 13).C(cx + 2, top - 12, cx - 2, top - 12, cx - 4.4, top - 13).Z().d,
      linU([[0, '#8B9995'], [0.3, '#FFFFFF'], [0.6, '#B7C3BF'], [1, '#75837F']], cx - 8, 0, cx + 8, 0)),
    elli(cx - 1.4, top - 22.8, 4.6, 1.2, '#fff', 0, { opacity: 0.9 }),
    // vệt sáng thân
    el(poly([[cx - 20, top + 12], [cx - 14.5, top + 12.6], [cx - 14.2, y - 7], [cx - 19, y - 7.6]]), '#fff', { opacity: 0.55 }),
  ].join('');
}

// ---------------------------------------------------------------- hạt cà phê
function bean(x, y, s, rot) {
  const t = at(x, y, rot, s);
  const pts = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return t(7.6 * Math.cos(a), 5 * Math.sin(a) * (1 + 0.05 * Math.cos(a))); });
  const seam = [t(-6.6, 0.6), t(-2.4, -1.3), t(2.2, 1.2), t(6.6, -0.6)];
  return elli(x + 1.4, y + s * 4.2, s * 8, s * 2.4, '#0C3B22', 0, { opacity: 0.3 })
    + el(closed(pts), rad(['#A5673A', '#6B3517', '#3C1A0A']))
    + el(closed(tube(along(seam, 8), 0.8 * s)), '#2A1006', { opacity: 0.85 })
    + el(crescent(pts, { w: 1.6 * s, e: 0.8 * s, cut: 0.35 }), '#F0C79B', { opacity: 0.75 });
}

// [x, y, cạnh, xoay, ngửa, nghiêng, hạt giống]
const UP = [[60, 72, 37, 40, -28, -7, 1], [101, 75, 34, 24, -30, 12, 6], [49, 95, 33, 30, -26, -13, 2], [113, 96, 28, 36, -24, -10, 7], [82, 99, 41, -34, -27, 8, 3]];
const DOWN = [[56, 134, 32, 28, -24, 16, 4], [104, 131, 31, -36, -22, -12, 5]];
const cube = ([x, y, s, a, b, c, seed], C, o) => iceCube(x, y, s, a, b, c, { seed, C, o });

export default () => {
  const G = glassD(), Lf = liquidFullD(YS), Lq = liquidD(YS), a = hi(YS);
  const IN = poly([[CX - 60, 20], [CX + 60, 20], [CX + hi(RIM), RIM], [CX + hi(125), 125], [CX - hi(125), 125], [CX - hi(RIM), RIM]]);
  const drops = [[-46, 116, 1.8], [-33, 131, 1.3], [-47, 146, 2.3], [-24, 114, 1.2], [42, 119, 2.1], [45, 141, 1.4], [33, 131, 1.2], [42, 163, 2.2], [-39, 170, 1.4], [26, 171, 1.5]];
  return svg([
    // bóng đất
    elli(CX + 6, 221, 68, 9.5, rad([[0, '#0C3B22', 0.5], [0.6, '#0C3B22', 0.32], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5])),
    elli(178, 213.5, 54, 8, rad([[0, '#0C3B22', 0.5], [0.6, '#0C3B22', 0.3], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5])),
    phin(174, 217),

    // ---- lớp sau của ly
    el(G, '#EAF6EE', { opacity: 0.4 }),
    elli(CX, RIM, RX, RX * K, '#DDEFE6', 0, { opacity: 0.55 }),
    line(new Pen().M(CX - RX, RIM).C(CX - RX, RIM - 12.8, CX + RX, RIM - 12.8, CX + RX, RIM).d, '#5F947B', 3.4, { opacity: 0.35, 'stroke-linecap': 'butt' }),
    line(new Pen().M(CX - RX, RIM).C(CX - RX, RIM - 12.6, CX + RX, RIM - 12.6, CX + RX, RIM).d, '#fff', 2.1, { opacity: 0.95, 'stroke-linecap': 'butt' }),

    // ---- cà phê
    el(Lf, linU([[0, '#4A1F0C'], [0.3, '#331307'], [0.55, '#43190A'], [0.75, '#7A3813'], [1, '#A65A26']], 0, YS, 0, 178)),
    elli(CX, YS, a, a * K, linU([[0, '#A8622F'], [0.4, '#7A3C17'], [1, '#5A2810']], CX - a, 0, CX + a, 0)),

    // ---- đá, thìa, sữa
    clip(Lf, cube(DOWN[0], DIP, 0.95) + cube(DOWN[1], DIP, 0.9) + spoon() + el(Lf, '#4A1F0C', { opacity: 0.3 }) + milk()),
    clip(IN, UP.slice(0, 2).map((c) => cube(c, AIR)).join('')),
    clip('M0 0h240V' + (YS + 6) + 'H0z', spoon()),
    clip(IN, UP.slice(2).map((c) => cube(c, AIR)).join('')),
    clip(Lq, el(Lq, linU([[0, '#4A1F0C'], [0.55, '#2C0F05'], [0.8, '#43190A', 0.6], [1, '#6A2E10', 0]], 0, YS, 0, 146)) + UP.slice(2).map((c) => cube(c, DIP)).join('')
      + el(Lq, linU([[0, '#6B2E10', 0.1], [0.4, '#3A1508', 0.28], [1, '#3A1508', 0]], 0, YS, 0, 150))),
    line(new Pen().M(CX - a, YS).C(CX - a, YS + a * K * 1.32, CX + a, YS + a * K * 1.32, CX + a, YS).d, '#E3A364', 1.6, { opacity: 0.85 }),
    // ánh hổ phách ở hai mép
    clip(Lq, el(poly([[CX + a, YS - 4], [CX + a - 11, YS + 4], [CX + hi(170) - 8, 172], [CX + hi(170) + 2, 172]]), linU([[0, '#E08A3C', 0], [1, '#E08A3C', 0.6]], CX + 42, 0, CX + 56, 0))
      + el(poly([[CX - a, YS - 4], [CX - a + 10, YS + 4], [CX - hi(170) + 7, 172], [CX - hi(170) - 2, 172]]), linU([[0, '#E08A3C', 0.55], [1, '#E08A3C', 0]], CX - 56, 0, CX - 43, 0))
      + el(poly([[CX + 20, 160], [CX + 60, 160], [CX + 60, 214], [CX + 20, 214]]), linU([[0, '#C98B45', 0], [1, '#C98B45', 0.45]], CX + 22, 0, CX + 52, 0))),

    // ---- đế dày
    el(new Pen().M(CX - hw(200) + 1, 200).C(CX - 44, 208, CX - 24, 211, CX, 211).C(CX + 24, 211, CX + 44, 208, CX + hw(200) - 1, 200).L(CX + hw(208), 208).C(CX + hw(208) - 0.8, 218, CX + 27, 223.5, CX, 223.5).C(CX - 27, 223.5, CX - hw(208) + 0.8, 218, CX - hw(208), 208).Z().d,
      linU([[0, '#F6FBF7', 0.95], [0.3, '#D3E8DB', 0.95], [0.62, '#A9CBB8', 0.95], [1, '#CDE4D6', 0.95]], CX - 50, 0, CX + 50, 0)),
    el(new Pen().M(CX - 42, 211).C(CX - 28, 216, CX - 12, 217, CX + 2, 217).C(CX + 18, 217, CX + 32, 215, CX + 42, 210.5).C(CX + 30, 218.5, CX + 14, 220, CX, 220).C(CX - 18, 220, CX - 34, 218, CX - 42, 211).Z().d, '#F3CF94', { opacity: 0.75 }),
    line(new Pen().M(CX - 40, 208.6).C(CX - 24, 212.4, CX + 6, 213, CX + 24, 211.4).d, '#fff', 1.8, { opacity: 0.95 }),
    line(new Pen().M(CX - 36, 217.8).C(CX - 22, 221.6, CX + 8, 222, CX + 22, 220.6).d, '#fff', 1.2, { opacity: 0.8 }),

    // ---- lớp trước của ly
    el(G, linU([[0, '#5E8F78', 0.5], [0.035, '#FFFFFF', 0.5], [0.075, '#FFFFFF', 0], [0.93, '#FFFFFF', 0], [0.965, '#FFFFFF', 0.45], [1, '#4E7F68', 0.55]], CX - 58, 0, CX + 58, 0)),
    el(closed(tube(along([[CX - 47.5, 84], [CX - 45.5, 120], [CX - 42, 172]], 10), (t) => 2.9 * Math.sin(Math.PI * (0.1 + t * 0.86)) ** 0.7)), '#fff', { opacity: 0.72 }),
    el(closed(tube(along([[CX - 41, 181], [CX - 40, 196]], 5), (t) => 1.9 * Math.sin(Math.PI * (0.15 + t * 0.7)))), '#fff', { opacity: 0.7 }),
    el(closed(tube(along([[CX + 49.5, 90], [CX + 47, 130], [CX + 43.5, 186]], 10), (t) => 1.2 * Math.sin(Math.PI * (0.1 + t * 0.8)))), '#fff', { opacity: 0.45 }),
    // miệng ly
    line(new Pen().M(CX - RX, RIM).C(CX - RX, RIM + 12.8, CX + RX, RIM + 12.8, CX + RX, RIM).d, '#5F947B', 3.6, { opacity: 0.4, 'stroke-linecap': 'butt' }),
    line(new Pen().M(CX - RX, RIM).C(CX - RX, RIM + 12.6, CX + RX, RIM + 12.6, CX + RX, RIM).d, '#fff', 2.2, { opacity: 0.95, 'stroke-linecap': 'butt' }),
    // giọt đọng
    ...drops.map(([dx, y, r]) => elli(CX + dx + 0.5, y + 0.8, r, r * 1.3, '#1C0A04', 0, { opacity: 0.35 }) + elli(CX + dx, y, r, r * 1.3, lin([[0, '#6B3517', 0.9], [0.5, '#D9A873', 0.9], [1, '#FFF6E8', 0.95]])) + circ(CX + dx - r * 0.3, y - r * 0.5, r * 0.4, '#fff')),

    bean(150, 217, 1.02, -24),
    bean(166, 220.5, 1.05, 16),
  ]);
};
