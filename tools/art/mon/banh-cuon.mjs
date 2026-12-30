// Bánh cuốn chả lụa: bánh tráng hấp mỏng thấy nhân thịt nấm, chả lụa, giá trụng, dưa leo bào, hành phi, nước mắm.
import {
  svg, rng, at, blobPts, closed, open, tube, along, arcPts, scatter, lin, linU, clip, el, line, dabs, body,
  lerp, clamp, num, DEG, plate, sauceBowl,
} from '../kit.mjs';

/** Vụn nhân vẽ bằng vệt tròn đầu: thịt băm nâu vàng, nấm hương, nấm mèo. o = độ đậm, k = cỡ. */
function crumbs(pts, R, { o = 1, k = 1 } = {}) {
  const pk = [], pk2 = [], sm = [], ear = [], hi = [];
  for (const [x, y] of pts) {
    const kind = R(), a = R() * 6.28, c = Math.cos(a) * k, z = Math.sin(a) * k;
    if (kind < 0.3) { pk.push([x, y, c * 1.5, z * 1.5]); hi.push([x - 0.9 * k, y - 1.1 * k, c, z]); }
    else if (kind < 0.54) { pk2.push([x, y, c * 1.2, z * 1.2]); hi.push([x - 0.5 * k, y - 0.7 * k]); }
    else if (kind < 0.77) sm.push([x - c, y - z, c * 3.2, z * 3.2]);
    else ear.push([x - c * 1.6, y - z * 1.6, c * 4.4, z * 4.4]);
  }
  return dabs(sm, '#74401C', 3 * k, { opacity: 0.8 * o }) + dabs(pk, '#A95F2E', 5 * k, { opacity: 0.85 * o }) + dabs(pk2, '#BC7440', 3.6 * k, { opacity: 0.9 * o }) + dabs(ear, '#2F1A10', 2 * k, { opacity: 0.86 * o }) + dabs(hi, '#F8CFA0', 1.2 * k, { opacity: 0.75 * o });
}

/** Một cuốn bánh mềm, ướt dầu: nhân sẫm in mờ qua bánh trong, mí gấp dọc thân, đầu phải lòi nhân. */
function roll(x, y, { rot = 0, len = 100, b = 15, bend = 3, seed = 1 } = {}) {
  const R = rng('roll' + seed), t = at(x, y, rot), h = len / 2, N = 7;
  const mid = along([[-h, bend], [-h * 0.45, -bend * 0.5], [h * 0.25, -bend * 0.4], [h, bend * 0.6]], N);
  const wv = Array.from({ length: N }, () => R.pm(0.05));
  const w = (u, i) => b * (0.8 + 0.2 * Math.sin(Math.PI * clamp(u * 0.86 + 0.07)) ** 0.7 + wv[i]);
  // toạ độ dọc u 0..1, ngang v -1..1
  const c = (u, v) => { const f = clamp(u) * (N - 1), i = Math.min(N - 2, Math.floor(f)), k = f - i; return t(lerp(mid[i][0], mid[i + 1][0], k) + (u - clamp(u)) * len, lerp(mid[i][1], mid[i + 1][1], k) + v * b); };
  const T = tube(mid, w, { cap: false }), A = T.slice(0, N), B = T.slice(N);
  const P = t.all([[-h - 5.5, bend - 2], ...A, [h + 1.6, bend * 0.6 - b * 0.42], [h - 0.4, bend * 0.6 + b * 0.05], [h + 1.4, bend * 0.6 + b * 0.5], ...B, [-h - 6.5, bend + 4]]), d = closed(P);
  const run = (us, vf) => open(us.map((u) => c(u, vf(u))));
  const nx = -Math.sin(rot * DEG), ny = Math.cos(rot * DEG);
  const across = (stops) => linU(stops, x - nx * b, y - ny * b, x + nx * b, y + ny * b);

  // nhân lòi ở đầu cắt, nằm dưới mép bánh
  const mouth = [[0.97, -0.62], [1.03, -0.56], [1.065, -0.2], [1.06, 0.2], [1.035, 0.58], [0.97, 0.66]].map(([u, v]) => c(u, v));
  const inM = [[1.02, -0.46], [1.05, -0.2], [1.035, 0.04], [1.055, 0.24], [1.02, 0.46], [1.012, -0.12], [1.01, 0.3], [1.045, -0.34], [1.03, 0.36]].map(([u, v]) => c(u, v));
  let s = el(closed(mouth), '#3A1A08', { opacity: 0.34, transform: 'translate(2 3)' }) + el(closed(mouth), lin(['#B4703E', '#7C431F'])) + crumbs(inM, R, { k: 0.92 });

  s += line(d, '#CDB98F', 1.3, { opacity: 0.8 });
  s += body(P, { fill: across([[0, '#FFFEF9'], [0.42, '#FBF3DF'], [0.8, '#EEDFBF'], [1, '#D0B98A']]), sh: 0.36, shC: '#4A2A0C', shD: [1.7, 3] });

  // quầng nhân mờ dần ra mép rồi tới từng vụn
  const spine = run([0.15, 0.42, 0.72, 1.05], (u) => 0.02 + 0.09 * Math.sin(u * 13 + seed * 2));
  const box = [0.1, 0.32, 0.55, 0.78, 0.99].map((u) => c(u, -0.5)).concat([0.99, 0.78, 0.55, 0.32, 0.1].map((u) => c(u, 0.52)));
  const deep = scatter(box, 17, R, 7);
  let f = line(spine, '#E3AE76', b * 1.62, { opacity: 0.28 }) + line(spine, '#C98A50', b * 1.28, { opacity: 0.3 }) + line(spine, '#A5632F', b * 0.88, { opacity: 0.32 });
  f += dabs(deep.map(([p, q]) => [p, q, R.pm(3), R.pm(2)]), '#8A4A20', 5, { opacity: 0.24 }) + crumbs(scatter(box, 30, R, 5), R, { o: 0.8 });
  // màng bánh trong phủ lên: đục ở lưng và mép
  f += el(d, across([[0, '#FFFFFF', 0.96], [0.22, '#FFFDF6', 0.46], [0.46, '#FFF9EA', 0.14], [0.74, '#FFF4DC', 0.26], [1, '#E6D3A8', 0.8]]));

  // lớp bánh thứ hai gấp chồng dọc thân
  const fe = (u) => 0.3 + 0.12 * Math.sin(u * 6 + seed * 1.7) + 0.05 * Math.sin(u * 15 + seed);
  const us = [-0.08, 0.14, 0.36, 0.58, 0.8, 1.05];
  f += el(closed([...us.map((u) => c(u, fe(u))), c(1.05, 1.5), c(-0.08, 1.5)], 0.14), '#FFFAEC', { opacity: 0.5 });
  // nếp nhăn mềm
  const wr = [[-0.05, 0.16, -0.3, -0.42], [-0.06, 0.13, 0.16, 0.02], [-0.04, 0.2, 0.62, 0.74], [0.82, 1, -0.6, -0.44], [0.8, 1, 0.76, 0.62]];
  const folds = run(us, fe) + wr.map(([u0, u1, v0, v1]) => open([c(u0, v0), c((u0 + u1) / 2, (v0 + v1) / 2 + 0.08), c(u1, v1)])).join('');
  f += line(folds, '#9A6F3A', 1.3, { opacity: 0.32, transform: 'translate(-.5 1.3)' }) + line(folds, '#FFFFFF', 1, { opacity: 0.82 });
  // mép tối dưới-phải, mép sáng trên-trái: viền lệch rồi cắt theo thân
  f += line(d, '#A27E48', 5.4, { opacity: 0.3, transform: 'translate(-1.3 -1.8)' }) + line(d, '#FFFFFF', 2.6, { opacity: 0.92, transform: 'translate(.7 .9)' });
  s += clip(d, f);
  // mép bánh ở đầu cắt
  s += line(open([c(1.0, -0.74), c(1.014, -0.42), c(0.994, 0.05), c(1.012, 0.5), c(1.0, 0.76)]), '#FFFFFF', 1.5);
  // bóng ướt
  return s + line(run([0.14, 0.24, 0.35, 0.46], (u) => -0.56 - 0.05 * Math.sin(u * 9)), '#FFFFFF', 2.3, { opacity: 0.92 }) + line(run([0.53, 0.57], () => -0.57), '#FFFFFF', 2.2, { opacity: 0.88 }) + line(run([0.68, 0.78, 0.9], (u) => -0.5 + 0.1 * u), '#FFFFFF', 1.3, { opacity: 0.6 });
}

/** Giá trụng: thân mập trong, một hạt vàng ở đầu. list: [x, y, rot, dài, cong]. */
function sprouts(list) {
  let st = '', tail = ''; const hd = [], h2 = [];
  for (const [x, y, rot, L, k] of list) {
    const t = at(x, y, rot), e = t(L / 2, k * 0.5), z = t(L / 2 + 1.6, k * 0.5 + 2.6);
    st += open(t.all([[-L / 2, k * 0.6], [L * 0.04, -k * 0.6], [L / 2, k * 0.5]]));
    tail += open(t.all([[-L / 2, k * 0.6], [-L / 2 - 6, k * 0.6 + 1.6]]));
    hd.push([...e, z[0] - e[0], z[1] - e[1]]); h2.push([e[0] - 0.7, e[1] - 0.8]);
  }
  const sh = { opacity: 0.26, transform: 'translate(1 2)' };
  return line(tail, '#D9CB9A', 1.2) + line(st, '#4A3A10', 4, sh) + dabs(hd, '#4A3A10', 5, sh) + line(st, '#CFC592', 4.1) + line(st, '#FFFFF2', 3) + line(st, '#FFFFFF', 0.9, { transform: 'translate(-.5 -.7)' }) + dabs(hd, '#BE8F22', 4.8) + dabs(hd, '#F8DC68', 3.7) + dabs(h2, '#FFFAD2', 1.4);
}

/** Đống giá, vẽ từng lượt để cọng trên đè cọng dưới. */
function heap(x, y, { rx, ry, rot = 0, n = 18, seed = 1 }) {
  const R = rng('gia' + seed), P = scatter(at(x, y, rot).all(arcPts(0, 0, rx, 0, 330, 12, ry)), n, R, 5.4);
  let s = ''; for (let i = 0; i < P.length; i += 5) s += sprouts(P.slice(i, i + 5).map(([a, b]) => [a, b, rot + R.pm(48) + (R.chance(0.4) ? 180 : 0), R.r(21, 28), R.pick([-1, 1]) * R.r(2.5, 5)]));
  return s;
}

/** Dưa leo bào sợi: ruột xanh nhạt, vài sợi còn vỏ đậm. */
function cucumber(x, y, { rx, ry, rot = 0, n = 28, seed = 1 }) {
  const R = rng('dl' + seed), t = at(x, y, rot), LAY = 3;
  let s = body(t.all(blobPts(rx * 0.95, ry * 0.95, { seed: 'dl' + seed, n: 9, wob: 0.1 })), { fill: lin(['#B6DE74', '#8CC552', '#5C9C38']), sh: 0.28 });
  const P = scatter(t.all(arcPts(0, 0, rx, 0, 330, 12, ry)), n, R, 4);
  for (let l = 0; l < LAY; l++) {
    const G = ['', '', ''];
    P.filter((_, i) => i % LAY === l).forEach(([a, b], i) => {
      const q = at(a, b, rot + R.r(-85, 85)), L = R.r(10, 15), k = R.pm(6);
      G[i % 3] += open(q.all([[-L, k * 0.4], [0, -k * 0.6], [L, k * 0.4]]));
    });
    const all = G.join('');
    s += line(all, '#2F5E1A', 3.5, { opacity: 0.42, transform: 'translate(.8 1.4)' }) + line(G[0], '#C6EA8E', 2.9) + line(G[1], '#EEFBCB', 2.9) + line(G[2], l % 2 ? '#8FCB55' : '#3F9A3A', 2.7) + line(all, '#FFFFFF', 0.7, { opacity: 0.6, transform: 'translate(-.5 -.6)' });
  }
  return s;
}

/** Cung elip xoay rot°, từ góc a0 tới a1, viết bằng lệnh A cho gọn. */
function arcD(x, y, rx, ry, rot, a0, a1) {
  const t = at(x, y, rot), p = t(rx * Math.cos(a0 * DEG), ry * Math.sin(a0 * DEG)), e = t(rx * Math.cos(a1 * DEG), ry * Math.sin(a1 * DEG));
  return 'M' + num(p[0]) + ' ' + num(p[1]) + 'A' + num(rx) + ' ' + num(ry) + ' ' + Math.round(rot) + ' ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + num(e[0]) + ' ' + num(e[1]);
}

/** Nửa khoanh chả lụa: vỏ nâu nhạt, ruột hồng ngà mịn có lỗ khí, thấy bề dày ở mặt cắt. */
function cha(x, y, { r = 23, rot = 0, seed = 1 } = {}) {
  const R = rng('cha' + seed), ry = r * R.r(0.93, 1), half = (k, o = 0) => { const q = at(x, y, rot)(0, -o); return arcD(q[0], q[1], r * k, ry * k, rot, 180, 360) + 'z'; };
  const holes = scatter(at(x, y, rot).all([[-r * 0.8, -r * 0.14], [-r * 0.6, -r * 0.62], [0, -r * 0.86], [r * 0.6, -r * 0.62], [r * 0.8, -r * 0.14]]), 24, R, r * 0.17);
  const o = half(1), i = half(0.935, r * 0.012);
  return line(o, '#3A1A08', 2, { fill: '#3A1A08', opacity: 0.14, transform: 'translate(3 4.6)' }) + line(o, '#3A1A08', 1.6, { fill: '#3A1A08', opacity: 0.26, transform: 'translate(1.7 2.8)' }) +
    line(o, '#C79A6A', 2, { fill: '#C79A6A', transform: 'translate(.8 1.5)' }) + line(o, '#E2BE94', 1.6, { fill: '#E2BE94' }) + el(i, lin(['#FFF6E9', '#FCE3CF', '#F0C7AB'])) +
    dabs(holes.slice(0, 15), '#CB9474', 1.6, { opacity: 0.6 }) + dabs(holes.slice(15), '#FFFFFF', 1.9, { opacity: 0.9 }) +
    line(arcD(x, y, r * 0.84, ry * 0.84, rot, 192, 236), '#FFFFFF', 1.8, { opacity: 0.85 });
}

/** Hành phi giòn: cọng cong nâu vàng, xen vụn sẫm. */
function shallots(pts, n, gap, seed, size = 4.2) {
  const R = rng('hp' + seed), G = ['', '', '']; const bits = [];
  for (const [a, b] of scatter(pts, n, R, gap)) {
    if (R.chance(0.16)) { bits.push([a, b, R.pm(1.8), R.pm(1.8)]); continue; }
    const q = size * R.r(0.62, 1.12), st = R() * 360;
    G[R.i(0, 2)] += arcD(a, b, q, q * R.r(0.45, 0.85), R.r(0, 180), st, st + R.r(100, 250));
  }
  const C = [['#7E3B0C', '#C8701F'], ['#94500F', '#E39A34'], ['#A8641A', '#F8C05A']];
  let s = '';
  for (const d of G) s += line(d, '#3A1A08', 2.4, { opacity: 0.3, transform: 'translate(.9 1.6)' });
  s += dabs(bits, '#7A380C', 2.6) + dabs(bits, '#C46E22', 1.4);
  G.forEach((d, i) => { s += line(d, C[i][0], 2.6) + line(d, C[i][1], 1.6); });
  return s + line(G[2], '#FFF0BE', 0.5, { opacity: 0.85, transform: 'translate(-.3 -.4)' });
}

/** Đưa kiểu đầu nét tròn lên nhóm cha cho file nhẹ. */
const slim = (list) => '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' + list.flat(9).join('').replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replaceAll(' fill="none"', '').replaceAll('#FFFFFF', '#FFF') + '</g>';

const strip = (rx, ry, seed) => at(100, 101, 64).all(blobPts(rx, ry, { seed, n: 12, wob: 0.13 }));

export default () => svg(slim([
  plate(120, 118, 104),
  // dưa leo bào và giá trụng lót phía trước
  cucumber(73, 163, { rx: 27, ry: 17, rot: 34, n: 30, seed: 4 }),
  heap(124, 173, { rx: 31, ry: 13, rot: -16, n: 20, seed: 7 }),
  // chả lụa xếp quạt ôm vành dĩa
  [[143, 173, 160], [159, 162.5, 137], [170.5, 146, 113], [175.5, 126, 90]].map(([x, y, r], i) => cha(x, y, { r: 22.5, rot: r, seed: i + 1 })),
  // bánh cuốn xếp lớp
  roll(84, 65, { rot: -24, len: 92, seed: 1, bend: 3 }),
  roll(90, 88, { rot: -21, len: 106, seed: 2, bend: -3 }),
  roll(102, 112, { rot: -26, len: 104, seed: 3, bend: 4 }),
  roll(108, 137, { rot: -21, len: 100, seed: 4, bend: 2 }),
  sauceBowl(173, 66, 28, { kind: 'nuocmam', seed: 2 }),
  // hành phi thật nhiều
  shallots(strip(56, 21, 5), 58, 4.8, 2),
  shallots(strip(42, 12, 6), 36, 4.6, 9, 4.6),
  shallots(at(136, 163, -20).all(blobPts(22, 9, { seed: 8 })), 6, 8, 5, 3.8),
]), { shadow: { r: 104 } });
