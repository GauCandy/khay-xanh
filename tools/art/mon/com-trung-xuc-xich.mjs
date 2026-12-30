// Cơm trứng ốp la xúc xích: hai trứng lòng đào rìa cháy giòn là nhân vật chính, xúc xích khứa áp chảo, dưa leo, cà chua, nước tương.
import {
  rng, at, blobPts, closed, open, lin, linU, rad, radU, el, line, circ, dabs, crescent, inset, tube, along, resample,
  scatter, inPoly, body, lerp, num, LIGHT, TAU, svg, plate, riceMound, cucumberSlice, tomatoSlice,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

// ------------------------------------------------------------------ trứng ốp la
/** Lòng trắng: rìa ren vàng nâu, bong bóng dầu, gờ lòng trắng đặc quanh lòng đỏ. L = đường viền cục bộ. */
function eggWhite(x, y, L, { rot = 0, s = 1, seed = 1, yolk = [0, 0, 15] } = {}) {
  const R = rng('ew' + seed), t = at(x, y, rot, s);
  const smooth = resample(t.all(L), 30);
  // rìa giòn nhăn nhẹ, chỗ sâu chỗ nông
  const w1 = R() * TAU, w2 = R() * TAU;
  const edge = smooth.map((p, i, a) => {
    const c = [x, y], l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, k = (i % 2 ? 0.8 : -0.8) + R.pm(0.7);
    return [p[0] + ((p[0] - c[0]) / l) * k, p[1] + ((p[1] - c[1]) / l) * k];
  });
  const crisp = (i, n) => 2.3 + 1.1 * Math.sin((i / n) * TAU * 2 + w1) + 0.7 * Math.sin((i / n) * TAU * 5 + w2);
  const N1 = inset(edge, 1), dir = edge.map((p, i) => [N1[i][0] - p[0], N1[i][1] - p[1]]);
  const step = (k) => edge.map((p, i) => { const c = crisp(i, edge.length) * k; return [p[0] + dir[i][0] * c, p[1] + dir[i][1] * c]; });
  const gold = step(0.55), white = step(1.35), dW = closed(white);

  let o = body(edge, { fill: lin(['#E8A740', '#C1701B', '#8A430B']), sh: 0.4, shC: '#4A2C06', shD: [1.9, 3.1] });
  o += el(closed(gold), lin(['#FFDC8C', '#F2B24A', '#D58A2A']));
  o += el(dW, radU([[0, '#FFFFFF'], [0.62, '#FFFEF9'], [0.86, '#FCF5E1'], [1, '#F3E2B8']], x - 5, y - 6, 44 * s));

  // đốm cháy sém trên rìa + bọt dầu nhỏ
  const ring = scatter(inset(edge, 0.7), 90, R, 2.4).filter(([a, b]) => !inPoly(inset(white, 1.4), a, b));
  o += dabs(ring.filter((_, i) => i % 2), '#9A4E0E', 1.5, { opacity: 0.6 }) + dabs(ring.filter((_, i) => i % 2 === 0), '#FFF0C4', 1.4, { opacity: 0.85 });
  o += el(crescent(white, { dir: LO, w: 5.4 * s, e: 0.4 }), '#D9BE86', { opacity: 0.4 });
  o += line(open(inset(edge, 0.9).filter((_, i) => i <= 10)), '#FFF3CC', 0.8, { opacity: 0.7 });

  // bong bóng phồng trên lòng trắng
  const [yx, yy] = t(yolk[0], yolk[1]), yr = yolk[2] * s;
  const bub = scatter(inset(white, 5.2 * s), 15, R, 7 * s).filter(([a, b]) => Math.hypot(a - yx, b - yy) > yr * 1.62);
  for (const [k, w] of [[0, 2.6], [1, 3.9], [2, 5.1]]) {
    const L = bub.filter((_, i) => i % 3 === k);
    o += dabs(L.map(([p, q]) => [p + 0.5, q + 0.8]), '#D8C08C', w * s, { opacity: 0.5 }) + dabs(L, '#FFFFFF', w * 0.88 * s);
  }

  // gờ lòng trắng đặc ôm lòng đỏ
  const thick = at(yx + 1.2 * s, yy + 1.6 * s).all(blobPts(yr * 1.5, yr * 1.4, { seed: 'th' + seed, n: 13, wob: 0.07 }));
  o += el(closed(thick), '#CDB37C', { opacity: 0.3, transform: `translate(${num(1.2 * s)} ${num(1.9 * s)})` });
  o += el(closed(thick), rad([[0, '#FFFFFF'], [0.7, '#FFFFFF'], [1, '#FBF3DF']], [0.42, 0.4, 0.62]));
  o += el(crescent(thick, { dir: LO, w: 2.4 * s, e: 0.6 }), '#DCC898', { opacity: 0.42 });
  return o;
}
/** Lòng đỏ bóng căng, còn chảy. run = điểm dòng lòng đào chảy (toạ độ tranh). */
function yolkBall(x, y, r, { seed = 1, run, runW } = {}) {
  const Y = at(x, y).all(blobPts(r, r * 0.965, { seed: 'yk' + seed, n: 13, wob: 0.022 })), d = closed(Y);
  let o = '';
  if (run) {
    const P = resample(tube(along(run, 8), runW), 20), dr = closed(P);
    o += el(dr, '#7A3E05', { opacity: 0.28, transform: 'translate(1.3 2.1)' });
    o += el(dr, linU([[0, '#FFA313'], [0.4, '#FFBE22'], [1, '#FFA00F']], run[0][0], run[0][1], ...run[run.length - 1]));
    o += el(crescent(P, { dir: LO, w: 2.3, e: 0.2 }), '#E06F05', { opacity: 0.6 });
    o += el(crescent(P, { w: 1.3, e: 1.5, cut: 0.35 }), '#FFF6C8', { opacity: 0.95 });
  }
  o += el(d, '#A8640C', { opacity: 0.42, transform: `translate(${num(r * 0.09)} ${num(r * 0.15)})` });
  o += el(d, rad([[0, '#FFE24D'], [0.38, '#FFC324'], [0.74, '#FF9D0E'], [1, '#EE6F04']], [0.37, 0.33, 0.76]));
  o += el(crescent(Y, { dir: LO, w: r * 0.17, e: r * 0.08, cut: 0.25 }), '#FFCB4A', { opacity: 0.6 });
  // ánh cửa sổ bếp hắt lên màng lòng đỏ
  const h = at(x - r * 0.33, y - r * 0.42, -38, r / 16);
  o += el(closed(h.all([[-5.6, 0.6], [-3.4, -1.9], [0.6, -2.6], [4.6, -1.7], [5.8, 0.3], [3.4, 1.3], [-0.4, 1.1], [-3.6, 2]])), '#FFFFFF', { opacity: 0.95 });
  o += circ(x + r * 0.16, y - r * 0.66, r * 0.07, '#FFFFFF', { opacity: 0.95 });
  return o;
}

// ------------------------------------------------------------------ xúc xích khứa áp chảo
function scoredSausage(x, y, { rot = 0, len = 92, w = 22, seed = 1, bend = 4, cuts = 5 } = {}) {
  const R = rng('sx' + seed), t = at(x, y, rot), h = len / 2, b = w / 2;
  const mid = (u) => { const q = u * 2 - 1; return [q * h, bend * (q * q - 0.4)]; };
  const slot = Array.from({ length: cuts }, (_, i) => lerp(0.17, 0.83, i / (cuts - 1)) + R.pm(0.008));
  // hai đầu tròn căng, thân hơi thắt ở mỗi vết khứa
  const cap = (b * 1.05) / len;
  const half = (u) => {
    const e = Math.min(u, 1 - u), k = e >= cap ? 1 : Math.sqrt(Math.max(0, 1 - (1 - e / cap) ** 2));
    let n = 1; for (const c of slot) n -= 0.075 * Math.exp(-(((u - c) / 0.03) ** 2));
    return b * k * n;
  };
  const us = [0.004, 0.025, 0.06, ...Array.from({ length: 10 }, (_, i) => lerp(0.115, 0.885, i / 9)), 0.94, 0.975, 0.996];
  const P = t.all(tube(us.map(mid), (_, i) => half(us[i]), { cap: false }));
  // sáng tối theo mặt trụ, vuông góc với thân
  const across = (stops) => linU(stops, ...t(1, -b), ...t(-1, b));
  let o = body(P, { fill: across([[0, '#F98A58'], [0.24, '#F06A3E'], [0.55, '#D5431F'], [0.82, '#A92A12'], [1, '#7C1A0A']]), sh: 0.42, shC: '#3A1405', shD: [2, 3.4] });
  // núm thắt hai đầu
  for (const k of [-1, 1]) { const [mx, my] = mid(k < 0 ? 0.012 : 0.988); o += el(closed(t.all(blobPts(1.9, 2.5, { seed: 'n' + k + seed, n: 7 }).map(([p, q]) => [mx + p, my + q]))), '#8A220D', { opacity: 0.75 }); }
  let char = '', inn = '', gl = '', gl2 = '';
  // mảng da xém nâu ở giữa hai vết khứa
  for (let i = 0; i < cuts - 1; i++) {
    const [cx, cy] = mid((slot[i] + slot[i + 1]) / 2);
    char += closed(t.all(blobPts(len * 0.05, w * 0.2, { seed: seed + 'c' + i, n: 6, wob: 0.12 }).map(([p, q]) => [cx + p - q * 0.4, cy + q + w * 0.13])));
  }
  for (const u of slot) {
    const [cx, cy] = mid(u), ln = R.r(0.37, 0.42);
    const L = (k, e, sx = 0) => closed(t.all(tube(Array.from({ length: 4 }, (_, j) => { const v = (j / 3) * 2 - 1; return [cx + sx - v * w * 0.27, cy + v * w * ln * e]; }), (q) => k * Math.sin(Math.PI * (0.04 + 0.92 * q)), { cap: false })));
    inn += L(2.6, 0.92, 0.35);
  }
  const E = [0.05, ...slot, 0.95];
  for (let i = 0; i < E.length - 1; i++) {
    const u0 = lerp(E[i], E[i + 1], i ? 0.5 : 0.35), u1 = lerp(E[i], E[i + 1], 0.93), p = mid(u0), q = mid(u1);
    gl += open(t.all([[p[0] + 1.6, p[1] - w * 0.27], [(p[0] + q[0]) / 2 + 1.6, (p[1] + q[1]) / 2 - w * 0.3], [q[0] + 1.6, q[1] - w * 0.27]]));
    gl2 += open(t.all([[p[0] - 4, p[1] + w * 0.36], [q[0] - 5, q[1] + w * 0.36]]));
  }
  o += el(char, '#6B1A08', { opacity: 0.42 }) + line(gl2, '#FF9A66', 1.3, { opacity: 0.4 }) + line(inn, '#6E1D09', 1.9, { opacity: 0.9 }) + el(inn, across([[0.1, '#FFE0C6'], [0.5, '#FFBE98'], [0.9, '#F08C62']])) + dabs(scatter(inset(P, 1), 11, R, 6), '#5E1606', 1.1, { opacity: 0.4 });
  o += el(crescent(P, { dir: LO, w: 3.4, e: 0 }), '#4E0F04', { opacity: 0.4 });
  return o + line(gl, '#FFF3E8', 2.1, { opacity: 0.93 });
}

// ------------------------------------------------------------------ nước tương
/** Tia nước tương rưới tay: chỗ dày chỗ mảnh, thấm loang nhẹ vào lòng trắng. guides: { pts, w: [bề dày từng điểm] }. */
function soy(guides, drops) {
  let d = '', hi = '', halo = '';
  for (const { pts, w } of guides) {
    const n = pts.length + 1, G = along(pts, n);
    const ww = (u) => { const q = u * (w.length - 1), i = Math.min(w.length - 2, Math.floor(q)); return lerp(w[i], w[i + 1], q - i); };
    d += closed(tube(G, ww));
    halo += open(G);
    hi += open(G.slice(1, -1).map(([p, q], i) => { const k = ww((i + 1) / (n - 1)); return [p - k * 0.2, q - k * 0.36]; }));
  }
  for (const [x, y, r] of drops) { d += closed(at(x, y).all(blobPts(r, r * 0.84, { seed: 'sd' + x, n: 7, wob: 0.07 }))); if (r > 1.3) hi += open([[x - r * 0.5, y - r * 0.3], [x - r * 0.1, y - r * 0.52]]); }
  return line(halo, '#B4661C', 4.4, { opacity: 0.2 }) + el(d, '#3A1604', { opacity: 0.22, transform: 'translate(.7 1.2)' }) + el(d, lin(['#9A4C14', '#64290A', '#431903']), { opacity: 0.94 }) + line(hi, '#FFC98A', 0.6, { opacity: 0.8 });
}

const EGG_A = [[-37, -6], [-33, -22], [-20, -29], [-7, -33], [8, -30], [21, -32], [33, -22], [37, -7], [33, 6], [36, 18], [24, 28], [10, 27], [-3, 33], [-18, 29], [-30, 22], [-33, 8]];
const EGG_B = [[-35, -4], [-36, -18], [-25, -29], [-11, -28], [2, -34], [17, -31], [28, -22], [38, -14], [37, 2], [32, 15], [23, 22], [15, 32], [0, 31], [-13, 34], [-26, 26], [-31, 11]];
// ụ cơm khoét phần nằm khuất dưới trứng để file nhẹ
const RICE = [[42, 96], [44, 74], [55, 57], [72, 46], [93, 40], [116, 41], [137, 46], [155, 57], [168, 73], [174, 93], [173, 112], [164, 108], [164, 90], [146, 80], [120, 82], [112, 70], [96, 64], [72, 66], [58, 80], [60, 100], [66, 112], [86, 118], [104, 114], [110, 126], [124, 138], [146, 137], [160, 126], [170, 122], [164, 142], [146, 156], [124, 170], [100, 170], [82, 160], [68, 146], [54, 128], [44, 114]];

export default () => {
  const A = { x: 86, y: 90, rot: -8, s: 1.1, y0: [-2, -2, 16] }, B = { x: 137, y: 109, rot: 6, s: 1.16, y0: [1, -3, 16.4] };
  const ya = at(A.x, A.y, A.rot, A.s)(A.y0[0], A.y0[1]), yb = at(B.x, B.y, B.rot, B.s)(B.y0[0], B.y0[1]);
  const R = rng('tieu');
  const pepper = [...scatter(at(...ya).all(blobPts(27, 24)), 11, R, 5), ...scatter(at(...yb).all(blobPts(29, 27)), 13, R, 5)];
  return svg([
    plate(120, 118, 104, { kind: 'green' }),
    // cà chua nép sau ụ cơm
    tomatoSlice(165, 56, { r: 18, rot: 20, seed: 4 }),
    tomatoSlice(185, 80, { r: 18.5, rot: 52, seed: 7 }),
    riceMound(108, 106, { pts: RICE, seed: 12, loose: 0, density: 0.85 }),
    // dưa leo ôm mép trái dưới
    cucumberSlice(48, 126, { r: 15.5, rot: 10, seed: 'a' }),
    cucumberSlice(55, 144, { r: 16, rot: 40, seed: 'b' }),
    cucumberSlice(68, 160, { r: 16.5, rot: 75, seed: 'c' }),
    cucumberSlice(85, 173, { r: 16, rot: 120, seed: 'd' }),
    scoredSausage(159, 157, { rot: -27, len: 90, w: 21, seed: 1, bend: 6 }),
    scoredSausage(148, 181, { rot: -21, len: 90, w: 21, seed: 2, bend: 6 }),
    eggWhite(A.x, A.y, EGG_A, { rot: A.rot, s: A.s, seed: 3, yolk: A.y0 }),
    eggWhite(B.x, B.y, EGG_B, { rot: B.rot, s: B.s, seed: 8, yolk: B.y0 }),
    // vẩy tay một nhịp từ phải qua trái: các tia cùng hướng, đầu tia đọng giọt
    soy([
      { pts: [[79, 58], [70, 66], [63, 78], [58, 91]], w: [0.4, 0.7, 1, 1.7] },
      { pts: [[107, 62], [105, 80], [103, 96], [96, 113], [92, 119]], w: [0.4, 0.8, 0.9, 1.1, 1.8] },
      { pts: [[131, 77], [121, 85], [114, 99], [111, 116], [106, 131]], w: [0.4, 0.8, 1.2, 0.9, 1.9] },
      { pts: [[161, 84], [163, 98], [160, 113], [152, 128]], w: [0.4, 0.8, 1, 1.8] },
      { pts: [[99, 48], [94, 52], [90, 57]], w: [0.4, 0.8, 1.4] },
    ], [[55, 96.5, 1.2], [103.5, 137, 1.4], [101, 148, 1.9], [93, 144, 1.1], [148, 133, 1.2], [109, 54, 1.1], [70, 115, 1.3], [172, 101, 1], [118, 150, 1.2]]),
    yolkBall(...ya, 17.8, { seed: 1 }),
    yolkBall(...yb, 19, { seed: 2, run: [[yb[0] - 3, yb[1] + 9], [yb[0] - 8, yb[1] + 21], [yb[0] - 8, yb[1] + 33], [yb[0] - 12, yb[1] + 46]], runW: (u) => lerp(8.2, 3.8, Math.min(1, u * 1.5)) + (u > 0.72 ? 2.4 * Math.sin((Math.PI * (u - 0.72)) / 0.4) : 0) }),
    dabs(pepper, '#3B2A1C', 0.95, { opacity: 0.8 }),
  ], { shadow: { cx: 120, cy: 118, r: 104 } });
};
