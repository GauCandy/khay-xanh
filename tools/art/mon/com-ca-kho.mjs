// Cơm cá kho tộ: tộ đất với hai khứa cá lóc keo mặn, tiêu xanh, ớt hiểm; chén cơm trắng và dĩa rau luộc.
import {
  svg, rng, at, blobPts, closed, open, tube, along, arcPts, scatter, inset, crescent, clip, lin, rad, radU, el, line, circ, g, dabs, poly, body, lerp, num, inPoly, roundShadow, LIGHT, clayPot, POT_INNER, bowl, bowlShade, plate, riceMound, chilli, chilliSlice,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

/** Khứa cá cắt ngang hình móng ngựa: da sẫm bao quanh, thớ thịt trắng, xương sống giữa, khoang bụng mở phía dưới. */
function fishSteak(x, y, { rot = 0, s = 1, seed = 1, curl = 0, th = [3.4, 8.4] } = {}) {
  const R = rng('fish' + seed), t = at(x, y, rot, s), j = (k = 0.6) => R.pm(k);
  const half = [[13, -35.2], [27.5, -27], [36, -10], [35.5, 9], [29.5, 25], [21, 36.5], [12.4, 39], [7.8, 32], [8.6, 20]];
  const L = half.map(([a, b]) => [a + j(), b + j()]), Q = half.map(([a, b], i) => [-a + j() + (i > 3 && i < 8 ? curl : 0), b + j() - (i > 3 && i < 8 ? curl * 0.5 : 0)]);
  const P = t.all([[0, -36.5], ...L, [0, 11], ...Q.reverse()]), d = closed(P);
  // bóng trong nước kho, rồi bề dày khứa cá là lớp da bóng
  let o = el(d, '#2A0D03', { opacity: 0.35, transform: `translate(${num(th[0] * 1.9)} ${num(th[1] * 1.7)})` });
  for (let i = 4; i >= 1; i--) o += el(d, i > 2 ? '#21110B' : '#3B2117', { transform: `translate(${num((th[0] * i) / 4)} ${num((th[1] * i) / 4)})` });
  const side = P.slice(1, 7).concat([P[7]]), out = P.slice(11, 17), sh = (pts, k, e) => pts.filter((p) => !inPoly(P, p[0] + th[0] * 0.6, p[1] + th[1] * 0.6)).map(([a, b]) => [a + th[0] * k + e, b + th[1] * k]);
  for (const run of [side, out]) {
    const q = sh(along(run, 15), 0.62, 0);
    if (q.length < 4) continue;
    o += line(open(q.slice(1, -1)), '#7B4A2C', 2.6, { opacity: 0.7 }) + dabs(q.slice(1, -1).map(([a, b], i) => [a + j(0.3), b + (i % 2 ? 1.5 : -0.6), 1.1, 1.2]), '#1C0C06', 0.9, { opacity: 0.6 });
    const m = Math.floor(q.length / 2); o += line(open(sh(along(run, 15), 0.42, 0).slice(m - 2, m + 2)), '#FFD3A0', 1.2, { opacity: 0.85 });
  }
  // vành da, lớp mỡ keo, thịt
  o += el(d, lin(['#6B4326', '#3B2114', '#22110A']));
  const F = inset(P, 3.4 * s), fd = closed(F), c0 = t(-5, -9);
  o += el(fd, radU([[0, '#FBD592'], [0.4, '#F2B760'], [0.75, '#DE8E38'], [1, '#B5601C']], ...c0, 42 * s), { stroke: lin(['#F0A745', '#C46A1F', '#8A3F0F']), 'stroke-width': 2.4 * s });
  // thớ thịt: múi lưng là các cung lồng nhau bung ra mép ngoài, hai vách bụng là vân chạy dọc
  let wh = '';
  for (const k of [-1, 1]) {
    for (const q of [1, 0.73, 0.46, 0.22]) {
      const pts = [[2.6, -7 - 21.5 * q], [2.5 + 9.5 * q, -7.6 - 20.5 * q], [3.5 + 20.5 * q, -7 - 13 * q], [4.5 + 25.5 * q, -5.2 - 2.4 * q], [4.5 + 24 * q, -3.4 + 1.2 * q]];
      wh += open(t.all(pts.map(([a, b]) => [a * k + j(0.4), b + j(0.4)])));
    }
    for (const [a, b] of [[2.6, 0], [9.6, 1.4]]) wh += open(t.all([[12.5 + a, 6.5 + b], [15 + a * 1.1, 15 + b], [13.6 + a * 0.9, 25 - b], [12 + a * 0.5, 33 - b * 1.6]].map(([p, r]) => [p * k + j(0.4), r + j(0.4)])));
  }
  let inn = '';
  for (const k of [-1, 1]) inn += el(closed(t.all([[19, -1], [27, -3.6], [36, -5], [36, 4], [27, 3]].map(([a, b]) => [a * k, b]))), '#A9540F', { opacity: 0.34 });
  inn += line(wh, '#A9540F', 2.5 * s, { opacity: 0.42, transform: 'translate(.6 1)' }) + line(wh, '#FFF3D2', 1.35 * s, { opacity: 0.92 });
  // nước kho áo lên phía khuất sáng và mép trên
  inn += el(crescent(F, { dir: LO, w: 12 * s, cut: -0.1, pow: 1.3 }), '#8E3408', { opacity: 0.42 }) + el(crescent(F, { w: 6 * s, cut: 0, pow: 1.3 }), '#D9791F', { opacity: 0.42 });
  o += clip(fd, inn);
  // xương: gai lưng, xương sườn, đốt sống
  const bone = (pts, w) => { const b = closed(t.all(tube(pts, (u) => w * (1 - 0.7 * u), { cap: false }))); return el(b, '#7A370C', { opacity: 0.5, transform: 'translate(.8 1.2)' }) + el(b, lin(['#FFFFF6', '#F1DDB2'])); };
  o += bone([[0, -4], [0.9, -14], [0.2, -26]], 1.8 * s) + bone([[4, 5], [9, 11], [11.4, 21]], 1.2 * s) + bone([[-4, 5], [-9, 11], [-11.4, 20]], 1.2 * s);
  const V = t.all(blobPts(7.8, 7.3, { seed: 'v' + seed, n: 9, wob: 0.06 }).map(([a, b]) => [a, b + 0.6])), [vx, vy] = t(0, 0.6);
  o += body(V, { fill: lin(['#FFFFFB', '#FBEBC8', '#D9B27A']), sh: 0.45, shC: '#7A330A', shD: [0.9, 1.6], soft: false }) + circ(vx, vy, 4.4 * s, '#D8AE74') + circ(vx + 0.3, vy + 0.4, 3.7 * s, '#F6E2B8') + circ(vx, vy, 1.7 * s, '#8A4413');
  // keo óng: viền sáng và vệt bóng ướt trên mặt thịt
  const gl = (a0, a1, r) => open(arcPts(x, y, r * s, a0, a1, 5, r * s * 0.98));
  return o + el(crescent(inset(P, 0.4 * s), { w: 1.5 * s, e: 0.3, cut: 0.25 }), '#FFD9A0', { opacity: 0.8 }) + line(gl(204, 236, 28) + gl(243, 249, 28), '#FFFFFF', 2.4 * s, { opacity: 0.85 }) + line(gl(8, 28, 27), '#FFE3AE', 1.6 * s, { opacity: 0.6 });
}

/** Khúc đuôi cá: thân thuôn phủ vảy, vây đuôi xoè có tia. Gốc ở (x,y), mọc theo rot, dài ~54. */
function fishTail(x, y, { rot = 90, s = 1 } = {}) {
  const t = at(x, y, rot, s);
  const B = t.all([[-4, -16], [8, -14.5], [20, -10.5], [30, -7.6], [35, -8], [35, 8], [30, 7.6], [20, 10.5], [8, 14.5], [-4, 16]]);
  const F = t.all([[28, -5], [35, -11], [43, -17.5], [52, -20.5], [55, -15], [54, -8], [55.5, -1], [54.5, 7], [55.5, 14], [52, 19.5], [43, 17], [35, 11], [28, 5]]);
  const rays = [-0.95, -0.66, -0.36, -0.08, 0.2, 0.5, 0.8].map((k) => open(t.all([[31, k * 5], [41, k * 13], [52.5, k * 18.5]]))).join('');
  let o = body(F, { fill: lin(['#C07A3C', '#7C421C', '#43200E']), sh: 0.4, shC: '#2A0D03', shD: [2.4, 4.2], lo: '#2A0F05', loW: 4 });
  o += line(rays, '#2E1408', 1.5, { opacity: 0.7, transform: 'translate(.6 .8)' }) + line(rays, '#EDB273', 1, { opacity: 0.9 });
  o += el(crescent(F, { w: 1.4, e: 0.3 }), '#FFD9A0', { opacity: 0.8 });
  let sc = '';
  for (let i = 0; i < 6; i++) for (let k = -2; k <= 2; k++) { const px = 3 + i * 5, py = (k + (i % 2 ? 0.5 : 0)) * lerp(6.4, 3.6, i / 5); if (Math.abs(py) < lerp(15, 7, i / 5)) sc += poly(t.all([[px - 1.6, py - 2.6], [px + 1.4, py], [px - 1.6, py + 2.6]]), false); }
  o += body(B, { fill: lin(['#A5683A', '#5E3520', '#2A140B']), sh: 0.4, shC: '#2A0D03', shD: [2.6, 4.6], lo: '#1C0B05', loW: 5, loO: 0.5 });
  o += line(sc, '#1F0E07', 1.2, { opacity: 0.6, transform: 'translate(.4 .6)' }) + line(sc, '#E0A062', 0.8, { opacity: 0.75 });
  return o + el(crescent(B, { w: 2, e: 1.4 }), '#FFD9A0', { opacity: 0.8 });
}

/** Hột tiêu xanh căng bóng. */
const pepper = (x, y, r) => circ(x + r * 0.3, y + r * 0.5, r * 1.04, '#2A0D03', { opacity: 0.42 }) + circ(x, y, r, rad(['#DDF27A', '#86C23A', '#3B7A1E'], [0.36, 0.32, 0.72]));
/** Nhánh tiêu xanh: cuống với hột mọc sít hai bên. */
function pepperSprig(guide, { seed = 1, r = 3.1, n = 9 } = {}) {
  const R = rng('pp' + seed), G = along(guide, n), it = [];
  for (let i = 0; i < n; i++) {
    const p = G[i], a = G[Math.max(0, i - 1)], b = G[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, q = r * lerp(1.05, 0.72, i / n);
    if (i > 0) for (const k of [-1, 1]) if (R.chance(0.92)) it.push([p[0] + nx * q * 0.95 * k + R.pm(0.7), p[1] + ny * q * 0.95 * k + R.pm(0.7), q * R.r(0.88, 1.08)]);
  }
  const S = [guide[0], ...G.slice(1)];
  const hi = it.map(([x, y, q]) => [x - q * 0.34, y - q * 0.38]);
  return line(open(S), '#2A0D03', 2.6, { opacity: 0.35, transform: 'translate(1 1.6)' }) + line(open(S), '#5E9A2C', 1.9) + it.map((p) => pepper(...p)).join('') + dabs(hi, '#FBFFE0', r * 0.42, { opacity: 0.95 });
}

/** Nước kho sánh sôi lăn tăn. */
function sauce(cx, cy, r) {
  const R = rng('kho');
  let s = circ(cx, cy, r, radU([[0, '#E58425'], [0.5, '#BC5312'], [0.82, '#873209'], [1, '#521906']], cx + r * 0.1, cy + r * 0.12, r * 1.02));
  // vệt keo bóng
  for (const [a0, a1, q, w, o] of [[20, 66, 0.86, 3.4, 0.5], [96, 150, 0.88, 3, 0.45], [205, 262, 0.84, 2.6, 0.35], [292, 335, 0.88, 2.6, 0.35]]) s += line(open(arcPts(cx, cy, r * q, a0, a1, 6)), '#F79A3E', w, { opacity: o });
  return s + dabs(Array.from({ length: 40 }, () => { const a = R() * 6.283, q = r * R.r(0.9, 0.99); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }), '#E88A35', 1.6, { opacity: 0.6 });
}
/** Bong bóng sôi: vòng hổ phách, đốm sáng. */
function bubbles(list) {
  let s = ''; const hi = [], lo = [];
  for (const [x, y, r] of list) {
    s += circ(x, y, r, rad([[0, '#FFC46B', 0.7], [0.6, '#E58425', 0.75], [0.84, '#FFDDA0', 1], [1, '#7A2C08', 0.9]], [0.5, 0.5, 0.5]));
    hi.push([x - r * 0.36, y - r * 0.4]); if (r > 2.4) lo.push([x + r * 0.42, y + r * 0.4]);
  }
  return s + dabs(hi, '#FFFFFF', 1.1, { opacity: 0.95 }) + dabs(lo, '#FFE9BE', 0.8, { opacity: 0.8 });
}

/** Rau luộc xếp bó: cọng nhạt song song, lá mềm rủ một đầu. */
function boiledGreens(x, y, { rot = 0, seed = 1 } = {}) {
  const R = rng('luoc' + seed), t = at(x, y, rot);
  let s = el(closed(t.all(blobPts(33, 20, { seed: 'bg' + seed, n: 12 }))), '#7A4A02', { opacity: 0.32, transform: 'translate(2 3.4)' });
  const leafAt = (px, py, a, len, w, tone) => {
    const q = at(...t(px, py), rot + a), n = 5, A = [], B = [];
    for (let i = 1; i < n; i++) { const u = i / n, h = (w / 2) * Math.sin(Math.PI * u ** 0.8) * R.r(0.94, 1.08); A.push([len * u, -h]); B.unshift([len * u, h * R.r(0.95, 1.06)]); }
    const P = q.all([[0, 0], ...A, [len, R.pm(1.5)], ...B]), c = [['#7FD04A', '#3FA336', '#1C6E30'], ['#5DBB3F', '#2C8A34', '#135628'], ['#A0DE58', '#58B23C', '#2A8034']][tone];
    const v = open(q.all([[0, 0], [len * 0.5, 0.8], [len * 0.92, 0]])), sv = [0.26, 0.46, 0.66].map((u) => poly(q.all([[len * (u + 0.14), -w * 0.28], [len * u, 0.4], [len * (u + 0.14), w * 0.28]]), false)).join('');
    return body(P, { fill: lin(c), sh: 0.34, shC: '#0A3313', shD: [1.1, 1.9], soft: false, hi: '#E2FAB0', hiW: 1.6, hiE: 0.9, hiO: 0.65 }) + line(sv, '#CFF09A', 0.6, { opacity: 0.6 }) + line(v, '#DDF7AE', 1.3, { opacity: 0.9 });
  };
  s += leafAt(4, -13, -22, 30, 17, 1) + leafAt(6, 13, 26, 28, 17, 1);
  let st = '';
  for (let i = 0; i < 7; i++) { const v = lerp(-12.6, 12.6, i / 6) + R.pm(1), e = R.r(4, 15); st += open(t.all([[-29 + R.pm(4) + Math.abs(v) * 0.35, v * 0.9], [-10, v * 0.72 + R.pm(2)], [e, v * 0.86 + R.pm(2)]])); }
  s += line(st, '#0F3D14', 5.6, { opacity: 0.4, transform: 'translate(1 1.8)' }) + line(st, '#4E9E36', 4.9) + line(st, '#A9DC6A', 3.5, { transform: 'translate(-.3 -.4)' }) + line(st, '#F0FCCB', 1, { opacity: 0.9, transform: 'translate(-.8 -1)' });
  s += leafAt(2, -6, -8, 31, 18, 0) + leafAt(0, 8, 14, 32, 18, 2) + leafAt(9, 0, 2, 24, 14, 0);
  return s;
}

export default () => {
  const PX = 118, PY = 97, PR = 87, ri = PR * POT_INNER, R = rng('cakho');
  const RX = 181, RY = 179, RR = 46, GX = 57, GY = 181, GR = 42;
  const A = [85, 97], B = [146, 75];
  const dry = ([a, b]) => Math.hypot(a - A[0] - 2, b - A[1] - 5) > 38 && Math.hypot(a - B[0] - 2, b - B[1] - 5) > 37;
  const free = scatter(arcPts(PX, PY, ri * 0.93, 0, 342, 20), 46, R, 6.5).filter(dry).map(([a, b]) => [a, b, R.r(1.3, 2.4)]);
  // cụm bọt sôi sát thành tộ và quanh khứa cá
  for (const [a, b, n] of [[64, 60, 7], [133, 37, 6], [81, 154, 7], [152, 146, 4], [179, 118, 4], [96, 48, 3]]) {
    for (let i = 0; i < n; i++) { const w = i * 2.4 + R.pm(0.5), q = i ? 3.2 + i * 0.75 : 0; free.push([a + Math.cos(w) * q * 1.3, b + Math.sin(w) * q * 0.9, i ? R.r(1.7, 3.6) : 4.8]); }
  }
  const disc = (x, y, r) => closed(arcPts(x, y, r, 0, 330, 12));
  const art = [
    roundShadow(GX, GY, GR, { dx: 4, dy: 7, grow: 7 }), roundShadow(PX, PY, PR, { dx: 6, dy: 10, grow: 9 }), roundShadow(RX, RY, RR, { dx: 4, dy: 7, grow: 7 }),
    plate(GX, GY, GR, { kind: 'yellow' }), boiledGreens(GX - 1, GY + 1, { rot: 30, seed: 3 }),
    clip(disc(GX, GY, GR), circ(PX - 1, PY + 6, PR + 3, '#3A1A08', { opacity: 0.26 })),
    clayPot(PX, PY, PR, { rot: -18 }), sauce(PX, PY, ri),
    bubbles(free),
    fishTail(127, 106, { rot: 106, s: 1 }),
    fishSteak(B[0], B[1], { rot: 40, s: 0.93, seed: 2, curl: 1.5 }),
    fishSteak(A[0], A[1], { rot: -24, s: 0.98, seed: 5, curl: 3 }),
    bowlShade(PX, PY, ri, { color: '#220A02', o: 0.6 }),
    chilli(106, 45, { rot: -22, s: 1, len: 36, w: 8, seed: 3 }),
    pepperSprig([[171, 106], [162, 118], [149, 126], [138, 138]], { seed: 2, r: 3.3, n: 8 }),
    chilliSlice(76, 143, { r: 5.4, rot: 20, seed: 4 }), chilliSlice(113, 66, { r: 5, rot: -30, seed: 6 }),
    pepper(66, 112, 3.1), pepper(72.5, 116, 2.8), pepper(170, 74, 3), dabs([[65, 110.8], [71.5, 115], [169, 72.9]], '#FBFFE0', 1.3),
    clip(disc(PX, PY, PR), circ(RX - 1, RY, RR + 4, '#1E0A03', { opacity: 0.2 }) + circ(RX, RY + 0.5, RR + 2, '#1E0A03', { opacity: 0.3 })),
    bowl(RX, RY, RR), circ(RX, RY, RR * 0.87, '#DCCDA2'), riceMound(RX, RY, { rx: 38, ry: 37, seed: 4, loose: 0, sh: 0.2, density: 0.76 }),
  ].flat().join('');
  // thuộc tính nét tròn gom lên nhóm ngoài cho nhẹ file
  return svg([g(art.replaceAll(' stroke-linecap="round" stroke-linejoin="round"', ''), { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]);
};
