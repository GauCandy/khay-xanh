// Bánh bao trứng muối: xửng tre tròn, một bánh nguyên xếp nếp và một bánh bẻ đôi lộ nhân.
import {
  Pen, rng, at, blobPts, closed, open, poly, arcPts, resample, scatter, inset, crescent, inPoly, lerp, num, body,
  lin, linU, rad, radU, pattern, clip, el, line, circ, elli, dabs, svg, eggHalf, LIGHT, TAU, DEG,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const CX = 120, CY = 118;
const arc = (r, a0, a1) => open(arcPts(CX, CY, r, a0, a1, Math.max(4, Math.ceil(Math.abs(a1 - a0) / 18))));
/** Cung ngắn ghi bằng lệnh A cho gọn. */
const arcA = (r, a0, a1) => { const p = arcPts(CX, CY, r, a0, a1, 2); return `M${p[0].map(num).join(' ')}A${num(r)} ${num(r)} 0 0 1 ${p[1].map(num).join(' ')}`; };
/** Một đoạn bezier đi qua đúng 4 điểm. */
const bez = ([p0, p1, p2, p3]) => {
  const c = (a, b, d, e) => [0, 1].map((i) => (a * p0[i] + b * p1[i] + d * p2[i] + e * p3[i]) / 6);
  return [c(-5, 18, -9, 2), c(2, -9, 18, -5), p3];
};
const lens = (A, B) => { const pen = new Pen().M(...A[0]).C(...bez(A).flat()); const r = [...B].reverse(); return pen.L(...r[0]).C(...bez(r).flat()).Z().d; };
const ring = (r, stroke, w, o = 1) => `<circle cx="${CX}" cy="${CY}" r="${num(r)}" fill="none" stroke="${stroke}" stroke-width="${num(w)}"${o < 1 ? ` opacity="${o}"` : ''}/>`;

// ---------------------------------------------------------------- xửng tre
function steamer() {
  const R = rng('xung');
  let s = circ(CX, CY, 104, lin(['#F3D292', '#CF9A4E', '#8F5B22']));
  // vành ngoài: hai lớp nứa uốn, giữa có khe tối
  s += ring(101.2, lin(['#FFEBBB', '#E9C07A', '#B57E39']), 3.6) + ring(98.6, '#7C4D1B', 1, 0.6);
  s += ring(95.4, lin(['#FBDFA4', '#DDAE64', '#A97231']), 5) + ring(92.4, '#74461A', 1.1, 0.65);
  s += ring(89.6, lin(['#F6D595', '#D8A75C', '#BB843F']), 4.2);
  // thớ tre chạy theo vành
  const grain = [];
  for (let i = 0; i < 26; i++) { const a = R() * 360, q = R.pick([100.4, 102, 94.2, 96.4, 89.2, 90.6]); grain.push(arcA(q, a, a + R.r(12, 34))); }
  s += line(grain.join(''), '#8A5A22', 0.6, { opacity: 0.4 });
  // thành trong và sàn nan
  s += circ(CX, CY, 87.4, lin(['#5A3411', '#A87235', '#EBC27C']));
  const slat = `<path fill="#875622" d="M0 0h11v60H0z"/><path fill="#E9C27C" d="M.9 0h9.2v60H.9z"/><path fill="#FBE3AE" d="M1.5 0h2.4v60H1.5z"/><path fill="#CF9B55" d="M7.9 0h2.2v60H7.9z"/><path stroke="#B27C39" stroke-width=".5" opacity=".7" d="M5.2 4v22M6.6 30v25"/>`;
  s += circ(CX + 0.6, CY + 0.9, 84.6, pattern(11, 60, slat, `rotate(52 ${CX} ${CY})`));
  s += circ(CX, CY, 85, radU([[0, '#FFF3CF', 0.25], [0.62, '#C48A40', 0], [1, '#5A3310', 0.5]], CX + 12, CY + 14, 98));
  const pts = arcPts(CX, CY, 85, 0, 330, 12);
  s += el(crescent(pts, { w: 15, cut: -0.15, pow: 0.9 }), '#3F2208', { opacity: 0.2 }) + el(crescent(pts, { w: 7, cut: -0.1 }), '#3F2208', { opacity: 0.32 });
  // lạt buộc ở chỗ giáp mối
  for (const c of [-38, 146]) {
    const st = [], sd = [];
    for (let i = 0; i < 6; i++) {
      const a = c + i * 3.6, k = i % 2 ? 1.8 : -0.4, p = arcPts(CX, CY, 88.6, a, a, 2)[0], q = arcPts(CX, CY, 102.4, a + k, a + k, 2)[0];
      st.push([...p, q[0] - p[0], q[1] - p[1]]); sd.push([p[0] + 1.1, p[1] + 1.4, q[0] - p[0], q[1] - p[1]]);
    }
    s += dabs(sd, '#4E2C0C', 3.4, { opacity: 0.45 }) + dabs(st, '#C88F45', 3.3) + dabs(st, '#F0CB86', 2) + dabs(st.map(([x, y, a, b]) => [x - 0.5, y - 0.5, a, b]), '#FFF0C8', 0.7, { opacity: 0.9 });
  }
  return s + line(arc(101.6, 196, 250), '#FFF9E2', 1.7, { opacity: 0.9 }) + line(arc(95.4, 204, 236), '#FFF9E2', 1.4, { opacity: 0.6 });
}

/** Miếng giấy lót hấp vuông, hơi vênh góc. */
function paper(x, y, w, rot, seed) {
  const R = rng('giay' + seed), t = at(x, y, rot), a = w / 2, P = [];
  const side = (x0, y0, x1, y1) => { for (const u of [0, 0.06, 0.5, 0.94]) P.push([lerp(x0, x1, u) + R.pm(0.9), lerp(y0, y1, u) + R.pm(0.9)]); };
  side(-a, -a, a, -a); side(a, -a, a, a); side(a, a, -a, a); side(-a, a, -a, -a);
  const p = t.all(P), d = closed(p, 0.12);
  const f = (x0, y0, x1, y1) => open(t.all([[x0 * a, y0 * a], [((x0 + x1) / 2) * a + 2, ((y0 + y1) / 2) * a + 1], [x1 * a, y1 * a]]));
  const folds = f(-1, -0.45, -0.4, -1) + f(0.45, 1, 1, 0.4) + f(0.5, -1, 1, -0.55) + f(-1, 0.5, -0.5, 1);
  return el(d, '#3F2208', { opacity: 0.2, transform: 'translate(2.6 4)' }) + el(d, '#3F2208', { opacity: 0.28, transform: 'translate(1.2 1.9)' }) +
    el(d, lin(['#F3FBDD', '#DDF0BC', '#B9D98F'])) + clip(d, line(folds, '#6E9A48', 1.3, { opacity: 0.35 }) + line(folds, '#FFFFFF', 1, { opacity: 0.9, transform: 'translate(-1 -.9)' })) +
    el(crescent(p, { w: 1.3, e: 0.3 }), '#FFFFFF', { opacity: 0.9 });
}

/**
 * Nếp xếp toả từ núm. (kx, ky) là núm; edge(a) cho khoảng cách tới mép theo góc.
 * Mỗi rãnh có sườn sáng/sườn tối tính theo hướng sáng.
 */
function pleats(kx, ky, edge, { n = 14, r0 = 6, a0 = 0, a1 = 360, twist = 26, seed = 1, reach = 0.84, span } = {}) {
  const R = rng('nep' + seed), step = (a1 - a0) / n, W = span ?? step * 0.62;
  let hi = '', lo = '', groove = '';
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + 0.5) * step + R.pm(step * 0.13), len = reach * R.r(0.9, 1.06);
    const guide = (off) => Array.from({ length: 4 }, (_, j) => {
      const u = j / 3, th = (a + off * [0.4, 0.8, 0.86, 0.2][j] + twist * (1 - u) ** 1.4) * DEG, q = lerp(r0, edge(th) * len, u);
      return [kx + Math.cos(th) * q, ky + Math.sin(th) * q];
    });
    const mid = guide(0), th = (a + twist * 0.3) * DEG, tan = [-Math.sin(th), Math.cos(th)], k = tan[0] * LIGHT[0] + tan[1] * LIGHT[1];
    for (const sg of [1, -1]) {
      const lit = -sg * k, w = lens(mid, guide(sg * W * (0.55 + 0.3 * Math.abs(lit))));
      if (lit > 0) hi += w; else lo += w;
    }
    const off = (z) => mid.map(([x, y], j) => { const q = z * [1.4, 1, 0.5, 0.05][j], v = Math.atan2(y - ky, x - kx); return [x - Math.sin(v) * q, y + Math.cos(v) * q]; });
    groove += lens(off(1), off(-1));
  }
  return { hi, lo, groove };
}

/** Bánh nguyên, nhìn hơi xéo từ trên. */
function wholeBun(x, y, r) {
  const P = at(x, y, -14).all(resample(blobPts(r, r * 0.965, { seed: 'bun1', n: 14, wob: 0.022, rough: 0.5 }), 20)), d = closed(P);
  const kx = x - 1, ky = y - 2;
  const edge = (th) => r + (x - kx) * Math.cos(th) + (y - ky) * Math.sin(th);
  const p = pleats(kx, ky, edge, { n: 15, r0: 5.6, twist: 38, seed: 'a', reach: 0.82 });
  const fade = (c, o) => radU([[0, c, o], [0.35, c, o * 0.85], [1, c, 0]], kx, ky, r * 0.86);
  let s = el(d, '#3F4A12', { opacity: 0.12, transform: 'translate(6 9)' }) + el(d, '#3F3A12', { opacity: 0.2, transform: 'translate(3.6 5.6)' }) + el(d, '#3A2A08', { opacity: 0.26, transform: 'translate(1.5 2.4)' });
  s += el(d, radU([[0, '#FFFFFF'], [0.42, '#FFFDF6'], [0.72, '#F8F0DE'], [0.9, '#E9DEC5'], [1, '#D8C9A8']], x - r * 0.3, y - r * 0.36, r * 1.42));
  s += clip(d, el(p.lo, fade('#CDBB94', 0.72)) + el(p.hi, fade('#FFFFFF', 0.95)) + el(p.groove, fade('#A08757', 0.95)));
  s += el(crescent(P, { dir: LO, w: 8, e: 0 }), '#C6B48C', { opacity: 0.26 }) + el(crescent(P, { dir: LO, w: 2, e: 1.2, cut: 0.35 }), '#F2F6D6', { opacity: 0.7 });
  s += el(crescent(P, { w: 3.4, e: 2.2, cut: 0.35 }), '#FFFFFF', { opacity: 0.95 });
  // núm xoắn
  const K = at(kx, ky, 12).all(blobPts(8, 7.2, { seed: 'num', n: 9, wob: 0.1 }));
  s += el(closed(K), '#8E7544', { opacity: 0.42, transform: 'translate(1 1.6)' }) + el(closed(K), rad(['#FFFFFF', '#FBF3E1', '#DDCDA8'], [0.36, 0.3, 0.72]));
  const sw = (off) => open(Array.from({ length: 6 }, (_, i) => { const a = (off + i * 46) * DEG, q = 1 + i * 1.12; return [kx + Math.cos(a) * q, ky + Math.sin(a) * q * 0.9]; }));
  return s + line(sw(20) + sw(200), '#A58C5C', 1.15, { opacity: 0.75 }) + line(sw(4) + sw(184), '#FFFFFF', 0.9, { opacity: 0.9 });
}

/** Mép xé: thêm răng cưa xốp vào đường kín. */
function ragged(pts, n, amp, seed) {
  const R = rng('xe' + seed), q = resample(pts, n), c = [q.reduce((a, p) => a + p[0], 0) / n, q.reduce((a, p) => a + p[1], 0) / n];
  return q.map((p) => { const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy) || 1, k = R.pm(amp); return [p[0] + (dx / l) * k, p[1] + (dy / l) * k]; });
}

/** Ruột bánh xốp: lỗ khí nhỏ, thớ mềm. */
function crumb(P, hole, n, seed, k = 1) {
  const R = rng('ruot' + seed), pts = scatter(P, n, R, 3.1 * k).filter(([a, b]) => !inPoly(hole, a, b));
  const B = pts.filter((_, i) => i % 4 === 0).map(([x, y]) => [x, y, R.pm(1.3), R.pm(0.8)]), D = pts.filter((_, i) => i % 4);
  return dabs(B.map(([x, y, a, b]) => [x + 0.5, y + 0.7, a, b]), '#FFFFFF', 1.7 * k) + dabs(B, '#E6D3AB', 1.2 * k, { opacity: 0.75 }) + dabs(D, '#E3CFA6', 0.8 * k, { opacity: 0.75 });
}

const TONES = ['#DFA27C', '#CB835B', '#ECBA95', '#BC7347'];
/** Thịt băm: list [x, y, r], xếp thành `deep` lớp chồng nhau, mỗi lớp có bóng riêng. Viền cùng màu bo tròn cạnh miếng. */
function mince(list, deep, seed) {
  const R = rng('thit' + seed), L = Array.from({ length: deep }, () => ['', '', '', '']);
  list.forEach(([x, y, r], i) => {
    const e = r - 0.7;
    L[i % deep][R.i(0, 3)] += poly(at(x, y, R.r(0, 180)).all(blobPts(e, e * R.r(0.6, 0.85), { seed: seed + i, n: r < 3.3 ? 5 : 7, wob: 0.26, rough: 0.9 })));
  });
  return L.map((q) => el(q.join(''), '#5E2C10', { opacity: 0.42, stroke: '#5E2C10', transform: 'translate(.8 1.4)' }) + q.map((d, i) => el(d, TONES[i], { stroke: TONES[i], 'stroke-width': 1.6 })).join('')).join('') +
    dabs(list.map(([x, y, r]) => [x - r * 0.3, y - r * 0.32, r * 0.3, -r * 0.12]), '#FFE9D6', 1, { opacity: 0.75 });
}
/** Nhân thịt băm nấm mèo: khối thịt dính nhau, mặt lổn nhổn. hide: vùng bị trứng che thì khỏi vẽ. */
function filling(F, hide) {
  const R = rng('nhan'), d = closed(F), seen = (gap) => ([x, y]) => hide.every(([a, b, r]) => Math.hypot(a - x, b - y) > r - gap);
  let s = el(d, lin(['#C58560', '#A9683F', '#814926']));
  s += mince(scatter(F, 110, R, 4).filter(seen(1.5)).map(([x, y]) => [x, y, R.r(2.3, 4.7)]), 4, 'a');
  s += dabs(scatter(F, 56, R, 3).filter(seen(0)), '#8A4A24', 0.9, { opacity: 0.55 }) + dabs(scatter(F, 44, R, 3.4).filter(seen(0)), '#FFE3C8', 0.9, { opacity: 0.8 });
  const ear = scatter(inset(F, 3), 26, R, 6.4).filter(seen(1)).map(([x, y]) => { const a = R() * TAU, l = R.r(2.2, 4.4); return open([[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + R.pm(1.6), y + R.pm(1.6)], [x + Math.cos(a) * l, y + Math.sin(a) * l]]); }).join('');
  return clip(d, s + line(ear, '#2B1610', 2.2) + line(ear, '#8A6250', 0.6, { opacity: 0.75, transform: 'translate(-.4 -.6)' }));
}

/** Nửa lòng đỏ trứng muối: cam sậm, bở cát, rịn dầu. */
function saltedYolk(x, y, r) {
  const R = rng('muoi'), P = at(x, y).all(resample(blobPts(r, r * 0.95, { seed: 'muoi', n: 12, wob: 0.03 }), 18)), d = closed(P);
  let s = body(P, { fill: rad([[0, '#F58A1A'], [0.7, '#E8620A'], [1, '#B93A04']], [0.4, 0.36, 0.7]), sh: 0.42, shC: '#4A1602', shD: [1.6, 2.6] });
  const I = inset(P, 1.5), di = closed(I);
  s += el(di, rad([[0, '#FFC64A'], [0.34, '#FF9E1F'], [0.75, '#FB7A0C'], [1, '#E4570A']], [0.4, 0.36, 0.68]));
  s += clip(di, dabs(scatter(I, 32, R, 2.6), '#D94E06', 1.1, { opacity: 0.55 }) + dabs(scatter(I, 34, R, 2.6), '#FFDC7A', 1.05, { opacity: 0.85 }));
  s += el(crescent(I, { dir: LO, w: 3, e: 0.6 }), '#FFB347', { opacity: 0.6 });
  return s + elli(x - r * 0.36, y - r * 0.42, r * 0.3, r * 0.15, '#FFFFFF', -38, { opacity: 0.92 }) + circ(x + r * 0.02, y - r * 0.62, r * 0.075, '#FFFFFF', { opacity: 0.9 });
}

/** Bánh bẻ đôi, mặt ruột ngửa về phía người nhìn. */
function tornBun(x, y, rot, k) {
  const t = at(x, y, rot, k);
  // vỏ phía sau
  const S = t.all(resample([[-58, 4], [-55, -20], [-41, -39], [-21, -49], [2, -52], [25, -48], [44, -36], [56, -17], [58, 6], [52, 28], [36, 41], [0, 45], [-36, 41], [-52, 28]], 19)), ds = closed(S);
  let s = el(ds, '#3F4A12', { opacity: 0.12, transform: 'translate(6 9)' }) + el(ds, '#3F3A12', { opacity: 0.16, transform: 'translate(3.6 5.6)' }) + el(ds, '#3A2A08', { opacity: 0.24, transform: 'translate(1.5 2.4)' });
  s += el(ds, linU([[0, '#FFFFFF'], [0.4, '#FFFBF0'], [0.75, '#EFE5CF'], [1, '#D3C3A0']], ...t(-40, -52), ...t(46, 40)));
  const [kx, ky] = t(2, -30);
  const cs = Math.cos, sn = Math.sin;
  const edge = (th) => { let q = 4; while (q < 90 && inPoly(S, kx + cs(th) * q, ky + sn(th) * q)) q += 1; return q; };
  const p = pleats(kx, ky, edge, { n: 11, r0: 3, a0: 172 + rot, a1: 368 + rot, twist: 14, seed: 'b', reach: 0.9, span: 11 });
  const fade = (c, o) => radU([[0, c, o], [0.4, c, o * 0.9], [1, c, 0]], kx, ky, 52 * k);
  s += clip(ds, el(p.lo, fade('#D3C29D', 0.8)) + el(p.hi, fade('#FFFFFF', 0.95)) + el(p.groove, fade('#B39A69', 0.95)));
  s += el(crescent(S, { w: 2.6, e: 1.6, cut: 0.35 }), '#FFFFFF', { opacity: 0.95 }) + el(crescent(S, { dir: LO, w: 6 }), '#B9A67C', { opacity: 0.3 });

  // mặt xé
  const face0 = t.all([[-54, 12], [-50, -8], [-37, -22], [-19, -30], [-6, -35], [3, -37], [12, -34], [26, -29], [41, -19], [51, -5], [54, 13], [49, 30], [35, 40], [12, 43.5], [-14, 43.5], [-36, 40], [-50, 30]]);
  const face = ragged(face0, 40, 1.5 * k, 'mat'), df = closed(face, 0.2);
  const hole = t.all(resample([[-39, 13], [-35, -4], [-22, -15], [-4, -21], [14, -20], [30, -11], [39, 4], [38, 20], [28, 31], [6, 34.5], [-18, 33.5], [-33, 26]], 16));
  s += el(df, '#A08A5C', { opacity: 0.16, transform: 'translate(-.6 -3)' }) + el(df, '#A08A5C', { opacity: 0.28, transform: 'translate(-.3 -1.3)' });
  s += el(df, radU([[0, '#FFF1D3'], [0.62, '#FFF9EA'], [0.86, '#FFFEFA'], [1, '#FBF3E0']], ...t(0, 8), 57 * k));
  const Q = rng('tho'), fib = [], [fx, fy] = t(0, 10);
  for (let i = 0; i < 34; i++) {
    const a = Q() * TAU, c = Math.cos(a), n = Math.sin(a), q0 = Q.r(0.76, 0.9), q1 = q0 + Q.r(0.02, 0.1), X = 54 * k, Y = (n < 0 ? 46 : 33) * k;
    fib.push([fx + c * X * q0, fy + n * Y * q0, c * X * (q1 - q0) + Q.pm(1.2), n * Y * (q1 - q0) + Q.pm(1.2)]);
  }
  s += clip(df, dabs(fib, '#EBDAB4', 0.9, { opacity: 0.6 }) + dabs(fib.map(([a, b, c, e]) => [a - 0.5, b - 0.6, c, e]), '#FFFFFF', 0.8) + crumb(face, inset(hole, -2.4), 130, 'm', k) + el(crescent(face0, { dir: LO, w: 9 }), '#CDB88C', { opacity: 0.32 }));
  s += el(crescent(face0, { w: 2, e: 0.9 }), '#FFFFFF', { opacity: 1 });

  // hốc nhân: dầu thịt thấm viền rồi khe tối
  const stain = closed(ragged(inset(hole, -3.4 * k), 18, 1.2, 'tham'), 0.2);
  s += el(stain, '#F3CD8C', { opacity: 0.55 }) + el(closed(inset(hole, -1.2)), '#D99A55', { opacity: 0.6 }) + el(closed(hole), lin(['#5A2A0D', '#8A4A20', '#A9683A']));
  const F = ragged(t.all([[-36, 14], [-32, 0], [-20, -9], [-3, -14.5], [14, -14], [28, -6], [36, 6], [35.5, 20], [26, 30], [6, 33.5], [-17, 32.5], [-31, 25]]), 20, 1.3 * k, 'nhan');
  s += filling(F, [[...t(-15.5, 7.5), 13 * k], [...t(16, 9.5), 16 * k]]);

  // trứng cút và lòng đỏ muối
  s += eggHalf(...t(-15.5, 7.5), { r: 16.4 * k, rot: rot - 62, seed: 'cut' });
  const [mx, my] = t(16, 9.5), oil = at(mx, my, 20).all(blobPts(19.5 * k, 18 * k, { seed: 'dau', n: 13, wob: 0.12 }));
  s += el(closed(oil), '#FF8A12', { opacity: 0.38 }) + saltedYolk(mx, my, 16 * k);
  // vụn thịt đè nhẹ lên chân trứng cho có lớp
  const bits = [[-25, 23.5, 3.6], [-20, 26, 2.8], [-9, 25.5, 4], [-3, 28.5, 3], [0.5, 22.5, 3.2], [27, 25, 3.8], [21, 27.5, 2.8], [11, 27, 4], [15.5, 29.5, 2.6], [1, -5, 3.4], [5, -8, 2.6]];
  s += mince(bits.map(([a, b, q]) => [...t(a, b), q * k]), 3, 'b');
  const strip = (pts) => { const q = open(t.all(pts)); return line(q, '#4A1602', 3.1, { opacity: 0.3, transform: 'translate(.7 1.2)' }) + line(q, '#2B1610', 2.7) + line(q, '#94705E', 0.7, { opacity: 0.85, transform: 'translate(-.4 -.7)' }); };
  s += strip([[-20, 29], [-15, 26.4], [-10.5, 28.8]]) + strip([[19, 29], [23, 26.8], [27.4, 28.6]]) + strip([[-2.6, -9.5], [1.5, -11.4], [6, -9]]);
  return s;
}

/** Mẩu vỏ bánh xé rời. */
function chunk(x, y, rot, k) {
  const t = at(x, y, rot, k);
  const S = t.all(resample([[-17, 3], [-14, -8], [-4, -13], [8, -12], [16, -5], [17, 4], [9, 9], [-5, 11], [-13, 9]], 18));
  const C = ragged(t.all([[-15, 4], [-9, -2], [1, -4.6], [11, -3.4], [16, 2], [15, 7], [7, 11], [-5, 12], [-13, 9.4]]), 24, 0.9, 'mau');
  return body(S, { fill: lin(['#FFFFFF', '#FBF4E4', '#D9CBAA']), lo: '#B9A67C', loW: 4, loO: 0.3, sh: 0.32, shD: [1.6, 2.6] }) + el(crescent(S, { w: 2, e: 1.2, cut: 0.3 }), '#FFFFFF') +
    el(closed(C, 0.2), '#8E7544', { opacity: 0.3, transform: 'translate(-.4 -1)' }) + el(closed(C, 0.2), lin(['#FFFEF8', '#FFF6E2', '#F3E3C0'])) + clip(closed(C, 0.2), crumb(C, [[0, 0], [0, 0], [0, 0]], 34, 'c', 0.8)) +
    el(closed(t.all([[-3, 7], [2, 4.6], [8, 5.4], [10, 8.4], [5, 11], [-1, 10.6]])), '#EDB566', { opacity: 0.6 });
}

/** Nhẹ file: kiểu nét chung đưa lên nhóm gốc, clipPath trùng hình thì trỏ lại path đã có. */
const slim = (out) => {
  const ids = new Map([...out.matchAll(/<path id="(\w+)" d="([^"]+)"\/>/g)].map((m) => [m[2], m[1]]));
  out = out.replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replaceAll('#FFFFFF', '#fff').replace('</defs>', '</defs><g stroke-linecap="round" stroke-linejoin="round">').replace('</svg>', '</g></svg>');
  return out.replace(/(<clipPath id="\w+">)<path d="([^"]+)"\/>/g, (m, a, d) => (ids.has(d) ? `${a}<use href="#${ids.get(d)}"/>` : m));
};

export default () => slim(svg([
  steamer(),
  clip(closed(arcPts(CX, CY, 84.6, 0, 330, 12)), paper(84, 82, 88, 14, 1) + paper(145, 144, 104, -10, 2)),
  wholeBun(82, 78, 45),
  chunk(66, 158, -24, 1.05),
  tornBun(146, 142, -7, 1.04),
], { shadow: { cx: CX, cy: CY, r: 104 } }));
