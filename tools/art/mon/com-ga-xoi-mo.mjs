// Cơm gà xối mỡ: đùi góc tư da giòn vắt ngang ụ cơm chiên nghệ, dưa leo, cà chua, chén nước tương tỏi ớt.
import {
  svg, rng, at, closed, open, blobPts, scatter, inset, crescent, along, tube, body, el, line, dabs, circ, clip, g, lin, linU, rad, radU, LIGHT,
  plate, riceMound, cucumberSlice, tomatoSlice, sauceBowl, scallionRings, chilliSlice, softShadow,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

/** Đùi gà góc tư: má đùi bên trái, tỏi gà chếch lên phải, lòi đầu xương. */
function legQuarter(x, y, { rot = 0, s = 1 } = {}) {
  const t = at(x, y, rot, s), R = rng('ga-xoi-mo');
  const SKIN = [
    [63, -37.5], [50, -36.6], [34, -36], [17, -33.6], [3, -28], [-8, -24.6], [-22, -28], [-40, -31], [-57, -26], [-70, -12], [-75, 6], [-70, 23],
    [-56, 35], [-38, 40.5], [-19, 39], [-2, 34], [13, 26.5], [25, 17.6], [37, 8], [49, -3], [60, -14.4], [69.4, -22], [71, -28], [69, -34],
  ];
  const wob = along([...SKIN, SKIN[0]], 33).slice(0, 32).map(([a, b]) => [a + R.pm(0.75), b + R.pm(0.75)]);
  const P = t.all(wob), d = closed(P), S = t.all(SKIN);

  // ---- xương
  const shaft = t.all([[60, -36], [78, -43.4], [82, -34], [64, -25]]);
  const knob = t.all([[77, -44], [81, -50], [87.5, -50.6], [91, -46], [90, -41.6], [93, -37.6], [91.6, -31.6], [85.6, -29.8], [80, -32.6]]);
  let o = softShadow(t.all(SKIN.filter((_, i) => i % 2 === 0)), { dx: 5, dy: 8, grow: 5, o: 0.5, color: '#4A1E04', n: 4 });
  o += body(knob, { fill: lin(['#FFFDF0', '#F6E3B8', '#C99A5A']), lo: '#8A5522', loW: 3.4, loO: 0.4, hi: '#FFFFFF', sh: 0.34 });
  o += body(shaft, { fill: lin(['#FFF6DA', '#EBCB90', '#A9713A']), sh: 0.3 });
  o += line(open(t.all([[82.5, -45], [84.5, -40.6], [83.4, -36]])), '#B98848', 1.3, { opacity: 0.6 });

  // ---- thân da: nền + hai khối tròn
  o += el(d, lin(['#F9A233', '#DD741A', '#97390A']));
  const T = t(-42, -6), K = t(26, -20), Q = t(-34, 8);
  let sk = el(d, radU([[0, '#FFCB5C'], [0.32, '#FAA634', 0.95], [0.68, '#E0761B', 0.8], [1, '#973808', 0.9]], ...T, 56 * s));
  // khối tỏi gà
  const drum = t.all([[66, -39], [48, -38.6], [30, -38], [12, -34], [-3, -24], [-8, -9], [-3, 6], [8, 16], [22, 17], [38, 7], [52, -6], [64, -17], [72, -24], [72, -34]]);
  const dd = closed(drum);
  sk += el(dd, '#5E1E05', { opacity: 0.3, transform: 'translate(-3.4 3.6)' }) + el(dd, '#5E1E05', { opacity: 0.26, transform: 'translate(-1.6 1.8)' });
  const n0 = t(14, -36), n1 = t(35, 10);
  sk += el(dd, linU([[0, '#F9A636'], [0.24, '#FFC856'], [0.5, '#F29426'], [0.8, '#C95C10'], [1, '#8A3006']], ...n0, ...n1));
  // vùng cháy cạnh sậm màu cánh gián
  sk += el(crescent(S, { dir: LO, w: 15 * s, cut: 0 }), '#7A2606', { opacity: 0.34 }) + el(crescent(S, { dir: LO, w: 7 * s, cut: 0 }), '#4E1503', { opacity: 0.42 });
  const burn = (px, py, r, q) => circ(...t(px, py), r * s, rad([[0, '#8A2C05', q], [0.45, '#8A2C05', q * 0.7], [1, '#8A2C05', 0]], [0.5, 0.5, 0.5]));
  sk += burn(-20, 22, 26, 0.62) + burn(-64, 16, 20, 0.5) + burn(-14, -14, 17, 0.55) + burn(60, -28, 17, 0.6) + burn(26, 6, 20, 0.5) + burn(-40, 36, 18, 0.5);

  // ---- da phồng rộp: từng bọng dầu có mép tối và chỏm sáng
  const lit = (p) => { const q = [(p[0] - Q[0]) / (70 * s), (p[1] - Q[1]) / (46 * s)]; return -(q[0] * 0.35 + q[1] * 0.95); };
  const TONE = ['#FFD37A', '#FBAE46', '#CB681C'], small = [[], [], []], spec = [];
  // bọng to: vòm sáng góc trên trái, tối dần về mép dưới phải
  const dome = rad([[0, '#FFD988', 0.85], [0.45, '#F9A941', 0.6], [0.8, '#CE6717', 0.35], [1, '#7A2606', 0.5]], [0.34, 0.3, 0.76]), bigs = [];
  for (const [px, py, r] of [[-54, 6, 5.2], [-44, 15, 3.6], [-30, 2, 4.2], [-36, 25, 4.8], [-17, 10, 3.4], [-57, 24, 3.6], [-20, -14, 3.8], [-8, 22, 4], [6, -8, 4.4], [16, -16, 3.2], [19, 4, 4], [33, -10, 4.8], [44, -20, 3.4], [6, 10, 3.2], [-26, 33, 3]]) {
    const p = t(px + R.pm(1.5), py + R.pm(1.5)), c = closed(at(...p, R.r(-40, 20), s).all(blobPts(r * R.r(1, 1.25), r * R.r(0.6, 0.85), { seed: px, n: 7, wob: 0.24, rough: 0.7 })));
    sk += el(c, '#6E2104', { opacity: 0.26, transform: 'translate(.8 1.1)' }) + el(c, dome);
    spec.push([p[0] - r * 0.4 * s, p[1] - r * 0.42 * s, r * 0.22, -r * 0.12]); bigs.push([...p, r]);
  }
  // bọng li ti thành cụm
  for (const p of scatter(inset(P, 3 * s), 112, R, 4.3 * s)) {
    const l = lit(p) + R.pm(0.35), k = l > 0.3 ? 0 : l > -0.35 ? 1 : 2;
    if ((l > 0.45 && R.chance(0.5)) || bigs.some((b) => Math.hypot(b[0] - p[0], b[1] - p[1]) < (b[2] + 2) * s)) continue;
    small[k].push([...p, R.pm(1.3), R.pm(0.9)]);
    if (l > -0.25 && R.chance(0.3)) spec.push([p[0] - 0.7 * s, p[1] - 0.8 * s]);
  }
  for (let k = 0; k < 3; k++) sk += dabs(small[k], '#6E2104', 2.8 * s, { opacity: 0.34, transform: `translate(${0.8 * s} ${1.2 * s})` });
  for (let k = 0; k < 3; k++) sk += dabs(small[k], TONE[k], 2.5 * s, { opacity: 0.62 });

  // ---- nếp da: khớp gối và chỗ da co lại gần cổ xương, nét vuốt nhọn hai đầu
  const crease = (pts, w) => closed(t.all(tube(along(pts, 7), (u) => w * Math.sin(Math.PI * (0.06 + 0.88 * u)), { cap: false })));
  const folds = [
    [[[-7, -24], [-10.6, -12], [-8, 0], [-1, 10]], 1.3], [[[-10, -23], [-18, -15], [-21, -6]], 0.8], [[[-3, -23], [0, -14], [6, -3]], 0.7], [[[-12, -8], [-20, 0], [-31, 12]], 0.7],
    [[[59, -36], [62, -26], [63.6, -17]], 1.1], [[[52, -35], [55.4, -24], [55.8, -12]], 0.9], [[[45, -28], [47.4, -20], [46.6, -10]], 0.7],
    [[[-66, 4], [-61, 16], [-50, 27]], 0.7], [[[2, 14], [12, 13.6], [22, 9]], 0.7],
  ].map(([p, w]) => crease(p, w)).join('');
  sk += el(folds, '#FFCF74', { opacity: 0.55, transform: 'translate(-1 -.7)' }) + el(folds, '#651D03', { opacity: 0.7 });
  // ánh vàng của dĩa hắt ngược lên mép dưới
  sk += el(crescent(S, { dir: LO, w: 3 * s, e: 1.8 * s, cut: 0.62 }), '#FF9A3C', { opacity: 0.34 });

  // ---- mỡ bóng
  const gl = (pts, w, op, c = '#FFF6D2') => el(closed(t.all(tube(along(pts, 8), (u) => w * Math.sin(Math.PI * (0.08 + 0.84 * u)) ** 0.7 * (1 + 0.22 * Math.sin(u * 17)), { cap: false }))), c, { opacity: op });
  sk += gl([[-66, -1], [-61, -14], [-50, -22.6], [-36, -25]], 5.4, 0.36, '#FFE08C') + gl([[-65, -3], [-60.4, -13.4], [-51, -20.6], [-41, -23]], 2.6, 0.92);
  sk += gl([[-33, -23.6], [-29, -23], [-25.6, -21.6]], 1.7, 0.85);
  sk += gl([[4, -21], [16, -27.4], [31, -30.6], [47, -32]], 5.2, 0.34, '#FFE08C') + gl([[8, -23.6], [18, -28], [29, -30.2], [38, -31]], 2.3, 0.92) + gl([[43, -31.8], [47, -32], [51, -32.4]], 1.4, 0.8);
  sk += gl([[-52, 1], [-46, -5], [-37, -7]], 1.6, 0.55) + gl([[-20, 5], [-14, 1], [-9, -5]], 1.3, 0.4);
  sk += dabs(spec, '#FFF9DE', 1.1 * s, { opacity: 0.85 });
  o += clip(d, sk);
  o += el(crescent(P, { w: 1.5 * s, e: 0.5 * s, cut: 0.25 }), '#FFE7A6', { opacity: 0.75 });
  o += line(d, '#6B2206', 0.8, { opacity: 0.4 });
  return o;
}

export default () => {
  const R = rng('dia-com-ga');
  const cx = 120, cy = 118;
  const ring = (a, r) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const rice = at(107, 77).all(blobPts(63, 39, { seed: 'com-nghe', n: 15, wob: 0.05, rough: 0.5 })).map(([a, b]) => [a, Math.min(b, 101)]); // phần dưới khuất sau đùi gà
  // cùng một lát đặt nhiều chỗ (xoay nhẹ để không lệch hướng sáng) cho file gọn
  const put = (art, [x, y], rot, k = 1) => g(art, { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${k})` });
  const cu = cucumberSlice(0, 0, { r: 16, seed: 'cu2' }), to = tomatoSlice(0, 0, { r: 17, seed: 5 }), ch = chilliSlice(0, 0, { r: 4.2, seed: 1 });
  return svg([
    plate(cx, cy, 104, { kind: 'yellow' }),
    softShadow(rice, { dx: 3, dy: 5, grow: 6, o: 0.5, color: '#7A3E02', n: 2 }),
    riceMound(107, 77, { pts: rice, kind: 'yellow', seed: 'nghe', loose: 5, density: 0.94, sh: 0.42 }),
    // cơm ngả màu nghệ, sậm dần về phía khuất sáng
    el(closed(inset(rice, -1)), linU([[0, '#FFC21A', 0], [0.5, '#F7A800', 0.1], [1, '#C06A00', 0.36]], 70, 40, 140, 122)),
    scallionRings(100, 68, { rx: 46, ry: 22, n: 6, seed: 'hanh', size: 2.2, gap: 13 }),
    put(cu, ring(147, 73), 20), put(cu, ring(132, 75), -16, 1.02), put(cu, ring(116.5, 75), 3),
    put(to, ring(92.5, 68), -24, 0.97), put(to, ring(71, 67), 14),
    sauceBowl(183, 143, 24, { kind: 'soy', dish: 'white' }),
    
    dabs([[176, 151, 1.6, -0.6], [191, 148, 0.8, 1.2], [183, 137, 1.4, 0.7], [189, 155, 1.2, -0.8], [181, 156, 0.6, 1], [194, 141, 1, 0.6]], '#FFF0C2', 1.9, { opacity: 0.92 }),
    put(ch, [178, 145], 0), put(ch, [188, 142], 58, 0.9), put(ch, [185, 151], -52, 0.84),
    legQuarter(118, 117, { rot: -4, s: 1.05 }),
  ], { shadow: { cx, cy, r: 104 } });
};
