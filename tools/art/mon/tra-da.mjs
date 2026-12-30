// Trà đá: ly bia hơi thủy tinh tái chế có khía, trà vàng nhạt, đá viên to, hơi nước đọng ngoài ly.
import { svg, el, line, elli, circ, g, clip, lin, linU, rad, dabs, closed, open, tube, Pen, lerp, rng, DEG, r1, inset } from '../kit.mjs';

const CX = 120;
const TOP = { y: 38, r: 70, ry: 11.2 }, BOT = { y: 212.5, r: 50, ry: 8.4 };
const T = (y) => (y - TOP.y) / (BOT.y - TOP.y);
const R = (y) => lerp(TOP.r, BOT.r, T(y));
const RY = (y) => lerp(TOP.ry, BOT.ry, T(y));
/** Điểm trên mặt trước ly tại độ cao y, góc a (độ, 0 = chính diện, âm = trái). k: co vào lòng ly. */
const on = (y, a, k = 0) => [CX + (R(y) - k) * Math.sin(a * DEG), y + (RY(y) - k * 0.16) * Math.cos(a * DEG)];
const ell = (y, rx, ry) => `M${r1(CX - rx)} ${r1(y)}a${r1(rx)} ${r1(ry)} 0 1 1 ${r1(2 * rx)} 0a${r1(rx)} ${r1(ry)} 0 1 1 ${r1(-2 * rx)} 0z`;
/** Khối nón cụt nhìn ngang: mép trên là cung sau (back) hoặc cung trước của elip. */
function barrel(y0, y1, k, { back = true, corner = 5 } = {}) {
  const a = R(y0) - k, b = R(y1) - k, ry0 = RY(y0) - k * 0.16, ry1 = RY(y1) - k * 0.16;
  const f = (v) => r1(v);
  return `M${f(CX - a)} ${f(y0)}L${f(CX - b - corner * 0.11)} ${f(y1 - corner)}Q${f(CX - b)} ${f(y1 + 1)} ${f(CX - b * 0.9)} ${f(y1 + ry1 * 0.46)}`
    + `A${f(b)} ${f(ry1)} 0 0 0 ${f(CX + b * 0.9)} ${f(y1 + ry1 * 0.46)}Q${f(CX + b)} ${f(y1 + 1)} ${f(CX + b + corner * 0.11)} ${f(y1 - corner)}`
    + `L${f(CX + a)} ${f(y0)}A${f(a)} ${f(ry0)} 0 0 ${back ? 0 : 1} ${f(CX - a)} ${f(y0)}z`;
}

// ---------------------------------------------------------------- đá viên
function roundPoly(pts, r) {
  const n = pts.length, pen = new Pen();
  const cut = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.min(r / l, 0.46); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; };
  pts.forEach((p, i) => {
    const a = cut(p, pts[(i - 1 + n) % n]), b = cut(p, pts[(i + 1) % n]);
    i ? pen.L(...a) : pen.M(...a);
    pen.C(lerp(a[0], p[0], 0.6), lerp(a[1], p[1], 0.6), lerp(b[0], p[0], 0.6), lerp(b[1], p[1], 0.6), ...b);
  });
  return pen.Z().d;
}
function hull(P) {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}
/** Khối đá xoay 3 chiều, chiếu thẳng: 3 mặt sáng tối khác nhau, góc tròn, lõi đục, bọt khí. */
function ice(x, y, s, [ax, ay, az], { seed = 1, wet = 0, o = 1 } = {}) {
  const Q = rng('da' + seed);
  const rot = ([a, b, c]) => {
    let t = [a * Math.cos(ay) + c * Math.sin(ay), b, -a * Math.sin(ay) + c * Math.cos(ay)];
    t = [t[0], t[1] * Math.cos(ax) - t[2] * Math.sin(ax), t[1] * Math.sin(ax) + t[2] * Math.cos(ax)];
    return [t[0] * Math.cos(az) - t[1] * Math.sin(az), t[0] * Math.sin(az) + t[1] * Math.cos(az), t[2]];
  };
  const dim = [s * Q.r(0.96, 1.08), s * Q.r(0.88, 1), s * Q.r(0.94, 1.04)];
  const pt = (v) => { const q = rot(v.map((c, i) => c * dim[i])); return [x + q[0], y + q[1]]; };
  const faces = [];
  for (let i = 0; i < 3; i++) for (const sg of [-1, 1]) {
    const nrm = [0, 0, 0]; nrm[i] = sg;
    const n = rot(nrm);
    if (n[2] <= 0.02) continue;
    const u = (i + 1) % 3, w = (i + 2) % 3;
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const v = [0, 0, 0]; v[i] = sg; v[u] = p; v[w] = q; return pt(v); });
    faces.push({ P, k: -0.45 * n[0] - 0.8 * n[1] + 0.4 * n[2] });
  }
  faces.sort((a, b) => a.k - b.k);
  const V = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) V.push(pt([a, b, c]));
  const H = hull(V), d = roundPoly(H, s * 0.36);
  const c = wet ? { sh: '#A65E0C', base: '#FFE7A8', lo: '#DF9F35', mid: '#FFE6A8', hi: '#FFFDF2' } : { sh: '#8A6420', base: '#E4F3EE', lo: '#8FC3B6', mid: '#CFE9E2', hi: '#FFFFFF' };
  let m = el(d, c.sh, { opacity: wet ? 0.2 : 0.24, transform: 'translate(1.4 2.4)' });
  m += el(d, c.base, { opacity: wet ? 0.5 : 0.8 });
  const tone = [[c.lo, wet ? 0.62 : 0.78], [c.mid, wet ? 0.62 : 0.8], [c.hi, wet ? 0.86 : 0.97]];
  faces.forEach((f, i) => {
    const [col, a] = tone[faces.length === 3 ? i : i + 1];
    m += el(roundPoly(inset(f.P, 0.9), s * 0.26), lin([[0, col, a], [0.6, col, a * 0.8], [1, col, a * 0.95]]));
  });
  // lõi đục và vết nứt trong khối đá
  m += elli(x + s * 0.12, y + s * 0.16, s * 0.62, s * 0.46, rad([[0, '#FFFFFF', wet ? 0.34 : 0.42], [1, '#FFFFFF', 0]], [0.5, 0.5, 0.5]), Q.r(-30, 30));
  const a0 = Q.r(0, 360);
  m += dabs([0, 1, 2, 3, 4].map((i) => { const a = (a0 + i * 72 + Q.pm(28)) * DEG, r0 = s * Q.r(0.08, 0.3), l = s * Q.r(0.1, 0.34); return [x + r0 * Math.cos(a), y + s * 0.02 + r0 * Math.sin(a), l * Math.cos(a), l * Math.sin(a)]; }), '#FFFFFF', 0.7, { opacity: wet ? 0.38 : 0.6 });
  // gờ sáng viền khối
  m += line(d, wet ? '#FFF7DC' : '#FFFFFF', 0.9, { opacity: wet ? 0.85 : 1 });
  // ánh chói ở cạnh trên-trái của mặt sáng nhất
  const F = inset(faces[faces.length - 1].P, s * 0.24);
  const e = F.map((p, i) => [p, F[(i + 1) % 4]]).sort((a, b) => (a[0][0] + a[1][0] + a[0][1] * 1.3 + a[1][1] * 1.3) - (b[0][0] + b[1][0] + b[0][1] * 1.3 + b[1][1] * 1.3))[0];
  const mid = (t) => [lerp(e[0][0], e[1][0], t), lerp(e[0][1], e[1][1], t)];
  m += line(`M${mid(0.12).map(r1)}L${mid(0.7).map(r1)}`, '#FFFFFF', 2.2, { opacity: wet ? 0.8 : 1 });
  return g(m, { opacity: o < 1 ? o : undefined });
}

// ---------------------------------------------------------------- khía dọc
const STEP = 20, FY0 = 82, FY1 = 199;
function flute(a) {
  const h = STEP / 2 - 0.9, c = (v) => Math.max(-89, Math.min(89, v));
  const L = c(a - h), M = c(a), N = c(a + h), q = c(a - h * 0.62), p = c(a + h * 0.62);
  const pen = new Pen().M(...on(FY0 + 7, L));
  pen.S([on(FY0 + 7, L), on(FY0 + 1.8, q), on(FY0, M), on(FY0 + 1.8, p), on(FY0 + 7, N)]);
  pen.L(...on(FY1 - 5, N));
  pen.S([on(FY1 - 5, N), on(FY1 - 1.2, p), on(FY1, M), on(FY1 - 1.2, q), on(FY1 - 5, L)]);
  return pen.Z().d;
}
const ANG = [-80, -60, -40, -20, 0, 20, 40, 60, 80];

// ---------------------------------------------------------------- giọt nước
function drop(x, y, r, tail = 0) {
  const P = [[x, y - r * 1.25], [x + r * 0.72, y - r * 0.35], [x + r * 0.86, y + r * 0.42], [x, y + r], [x - r * 0.86, y + r * 0.42], [x - r * 0.72, y - r * 0.35]];
  const d = closed(P);
  let s = '';
  if (tail) s += el(closed(tube([[x + 0.6, y - r - tail], [x - 0.3, y - r - tail * 0.5], [x, y - r * 0.6]], (t) => lerp(0.4, r * 0.5, t))), linU([[0, '#FFFFFF', 0], [1, '#FFFFFF', 0.55]], x, y - r - tail, x, y));
  s += el(d, '#5B3A08', { opacity: 0.32, transform: 'translate(.7 1.1)' });
  s += el(d, linU([[0, '#C98A2A', 0.55], [0.5, '#FFF1CC', 0.75], [1, '#FFFFFF', 0.95]], x - r * 0.4, y - r * 1.2, x + r * 0.4, y + r));
  s += circ(x - r * 0.3, y - r * 0.32, r * 0.27, '#FFFFFF');
  return s;
}

export default () => {
  const LQ = 60, LB = 188, K = 6;
  const outer = barrel(TOP.y, BOT.y, 0);
  const tea = barrel(LQ, LB, K, { corner: 7 }), teaFront = barrel(LQ, LB, K, { back: false, corner: 7 });
  const surf = ell(LQ, R(LQ) - K, RY(LQ) - 1);
  const out = [];

  // bóng dưới đất, vệt sáng hổ phách xuyên qua trà
  out.push(elli(128, 217.5, 76, 10.5, rad([[0, '#0C3B22', 0.42], [0.55, '#0C3B22', 0.3], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5])));
  out.push(elli(150, 219, 34, 4.4, rad([[0, '#FFC94F', 0.75], [1, '#FFC94F', 0]], [0.5, 0.5, 0.5])));

  // lớp sau: thành ly phía sau
  out.push(el(outer, linU([[0, '#7DBE97', 0.62], [0.09, '#CFEBD8', 0.42], [0.5, '#EAF6EE', 0.36], [0.9, '#CFEBD8', 0.44], [1, '#5FA67E', 0.66]], CX - 70, 0, CX + 70, 0)));
  out.push(el(ell(TOP.y, TOP.r - 4, TOP.ry - 2), linU([[0, '#8CC7A3', 0.5], [1, '#F3FBF5', 0.5]], 0, TOP.y - 10, 0, TOP.y + 10)));

  // trà
  out.push(el(tea, linU([[0, '#FFE79C'], [0.35, '#FAD067'], [0.72, '#F0B540'], [1, '#D99328']], 0, LQ, 0, LB + 6)));
  out.push(clip(tea, [
    elli(98, 178, 52, 30, rad([[0, '#FFE28A', 0.75], [1, '#FFE28A', 0]], [0.5, 0.5, 0.5])),
    el(tea, linU([[0, '#A85A08', 0.5], [0.13, '#A85A08', 0.06], [0.3, '#FFF0B8', 0.2], [0.75, '#A85A08', 0], [0.9, '#A85A08', 0.16], [1, '#94500A', 0.5]], CX - 62, 0, CX + 62, 0)),
  ].join('')));
  out.push(el(surf, linU([[0, '#F2C465'], [1, '#FFEDB4']], 0, LQ - 10, 0, LQ + 10)));
  out.push(line(ell(LQ, R(LQ) - K - 0.6, RY(LQ) - 1.4), '#FFF9E2', 1.1, { opacity: 0.8 }));

  // đá chìm (xa trước, gần sau)
  const below = [
    ice(126, 164, 13.5, [-0.6, 0.55, 0.3], { seed: 9, wet: 1, o: 0.55 }),
    ice(92, 141, 15.5, [-0.55, -0.55, -0.3], { seed: 7, wet: 1, o: 0.8 }),
    ice(143, 134, 16.5, [-0.6, 0.8, 0.22], { seed: 8, wet: 1, o: 0.85 }),
    ice(81, 98, 16, [-0.5, 0.5, 0.34], { seed: 4, wet: 1, o: 0.95 }),
    ice(161, 94, 15, [-0.6, -0.5, -0.3], { seed: 6, wet: 1, o: 0.95 }),
    ice(120, 101, 18, [-0.58, -0.7, 0.1], { seed: 5, wet: 1 }),
  ].join('');
  out.push(clip(tea, below));

  const ring = el(ell(TOP.y, TOP.r, TOP.ry) + ell(TOP.y, TOP.r - 4.2, TOP.ry - 2.5), linU([[0, '#A9DABC', 0.85], [0.5, '#D3EFDC', 0.7], [1, '#7DC09A', 0.85]], CX - 70, 0, CX + 70, 0), { 'fill-rule': 'evenodd' });
  out.push(clip(`M40 10H200V${TOP.y}H40z`, ring));
  out.push(line(open([91, 115, 140, 165, 195, 220, 245, 269].map((a) => [CX + (TOP.r - 0.8) * Math.sin(a * DEG), TOP.y + (TOP.ry - 0.6) * Math.cos(a * DEG)])), '#FFFFFF', 1.3, { opacity: 0.85 }));

  // đá nổi, nhô khỏi miệng ly
  const inner = `M${CX - TOP.r + 5} 0H${CX + TOP.r - 5}V${TOP.y}L${CX + 60} 120H${CX - 60}L${CX - TOP.r + 5} ${TOP.y}z`;
  const above = [
    ice(142, 36, 14.5, [-0.6, 0.9, 0.34], { seed: 14 }),
    ice(82, 52, 16.5, [-0.55, 0.5, -0.3], { seed: 11 }),
    ice(160, 56, 15.5, [-0.6, -0.5, 0.26], { seed: 12 }),
    ice(117, 50, 19.5, [-0.62, 0.62, -0.12], { seed: 13 }),
  ].join('');
  out.push(clip(inner, above));
  // trà phủ trước chân đá nổi, đậm dần xuống đáy
  out.push(el(teaFront, linU([[0, '#FFD566', 0.42], [0.3, '#FAC44C', 0.14], [0.7, '#EDAA32', 0.2], [1, '#CF861C', 0.42]], 0, LQ, 0, LB + 6)));
  out.push(line(open([-84, -60, -35, -10, 15, 40, 62, 84].map((a) => on(LQ, a, K))), '#FFF8DA', 1.5, { opacity: 0.85 }));

  // bọt li ti bám thành
  const Q = rng('tra-da');
  out.push(dabs(Array.from({ length: 14 }, () => on(Q.r(78, 184), Q.r(-62, 62), 8)), '#FFF6D2', 1.5, { opacity: 0.7 }));

  // đáy ly dày: xanh ve chai, dải khúc xạ, ánh trà hắt xuống
  const foot = [
    el(barrel(LB - 4, BOT.y, 0, { back: false }), linU([[0, '#A9D9B9', 0.2], [0.35, '#8CCAA2', 0.7], [1, '#5FAA80', 0.88]], 0, LB - 2, 0, BOT.y + 8)),
    elli(CX - 2, LB + 13, 38, 5.6, rad([[0, '#FFD873', 0.95], [0.6, '#F7C558', 0.55], [1, '#F7C558', 0]], [0.5, 0.5, 0.5])),
    line(open([-72, -45, -15, 15, 45, 72].map((a) => on(BOT.y - 5.5, a, 4))), '#EFFBF2', 2.6, { opacity: 0.8 }),
    line(open([-66, -40, -10].map((a) => on(BOT.y - 1, a, 2))), '#FFFFFF', 1.2, { opacity: 0.7 }),
    line(open([10, 40, 72].map((a) => on(BOT.y - 0.8, a, 0.8))), '#2F7A52', 1.6, { opacity: 0.5 }),
    dabs([[96, 205], [141, 203], [128, 209], [109, 211]], '#F6FFF8', 1.4, { opacity: 0.8 }),
  ].join('');
  out.push(clip(outer, foot));

  // khía dọc: mỗi rãnh lõm nên bóng ở trái, sáng ở phải
  const F = ANG.map((a) => [a, flute(a)]);
  const shade = (col, dk, lt) => F.map(([a, d]) => {
    const e = Math.abs(a) / 80;
    return el(d, lin([[0, col, dk * (0.75 + e * 0.5)], [0.32, col, dk * 0.2], [0.55, '#FFFFFF', 0.02], [0.86, '#FFFFFF', lt * (a > 0 ? 0.7 : 1)], [1, '#FFFFFF', lt * 0.35]], [0, 0, 1, 0]));
  }).join('');
  out.push(clip(teaFront, shade('#9C5A0A', 0.44, 0.42)));
  out.push(clip(`M40 ${LB + 1}Q120 ${LB + 15} 200 ${LB + 1}V230H40z`, shade('#1F6B45', 0.4, 0.5)));
  // gờ giữa hai rãnh và vòm đầu rãnh
  out.push(F.map(([a, d]) => line(d, linU([[0, '#FFFFFF', 0.85], [0.12, '#FFFFFF', 0.5], [1, '#FFFFFF', 0.38]], 0, FY0, 0, FY1), Math.abs(a) > 70 ? 0.8 : 1.1)).join(''));

  // hai thành bên dày, ánh xanh ve chai
  for (const s of [-1, 1]) {
    const e = (y, k) => [CX + s * (R(y) - k), y];
    out.push(el(closed([e(TOP.y + 2, 0.4), e(120, 0.2), e(BOT.y - 6, 0.4), e(BOT.y - 12, 4.6), e(120, 5), e(TOP.y + 4, 4.4)], 0.02), s < 0 ? '#79BD95' : '#4F9A72', { opacity: s < 0 ? 0.6 : 0.62 }));
    out.push(line(`M${e(TOP.y + 6, 1.4).map(r1)}L${e(BOT.y - 8, 1.4).map(r1)}`, '#F4FFF7', 1.2, { opacity: s < 0 ? 0.9 : 0.6 }));
  }

  // dải miệng trơn và vành ly
  out.push(el(barrel(TOP.y, 80, 0, { back: false, corner: 1 }), linU([[0, '#FFFFFF', 0.34], [0.3, '#FFFFFF', 0.06], [0.75, '#FFFFFF', 0], [1, '#FFFFFF', 0.14]], CX - 68, 0, CX + 68, 0)));
  out.push(clip(`M40 ${TOP.y}H200V60H40z`, ring));
  out.push(line(open([-90, -70, -45, -20, 5, 30, 55, 75, 90].map((a) => on(TOP.y, a, 1))), '#FFFFFF', 2.5, { opacity: 0.9 }));
  out.push(line(open([-88, -60, -30, 0, 30, 60, 88].map((a) => on(TOP.y + 2.8, a, 0.6))), '#4F9A72', 1, { opacity: 0.5 }));

  // phản chiếu dọc
  const hl = (a, y0, y1, w) => {
    const h = y1 - y0, m = w / h, W = [0.05, 0.75, 1, 1, 0.8, 0.45, 0.05], t = [0, m, m * 3, 0.35, 0.65, 1 - m, 1];
    return closed(tube(t.map((v) => { const y = lerp(y0, y1, v); return [on(y, a)[0], y]; }), (_, i) => w * W[i], { cap: false }), 0.12);
  };
  out.push(el(hl(-52, 60, 178, 2.7), '#FFFFFF', { opacity: 0.74 }));
  out.push(el(hl(-52, 186, 196, 2), '#FFFFFF', { opacity: 0.7 }));
  out.push(el(hl(60, 66, 160, 1.2), '#FFFFFF', { opacity: 0.4 }));

  // hơi nước đọng ngoài ly
  const D = [[83, 118, 3.4, 0], [101, 152, 4.2, 22], [137, 88, 3, 0], [150, 121, 4.4, 26], [120, 132, 2.6, 0], [163, 156, 3.2, 0], [128, 174, 3.4, 12], [90, 181, 2.6, 0], [147, 183, 2.4, 0], [109, 101, 2.4, 0], [170, 101, 2.6, 0]];
  out.push(D.map((v) => drop(...v)).join(''));
  out.push(dabs(Array.from({ length: 26 }, () => on(Q.r(74, 192), Q.r(-66, 66))), '#FFFFFF', 1.5, { opacity: 0.6 }));

  return svg(out);
};
