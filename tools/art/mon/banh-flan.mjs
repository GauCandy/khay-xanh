// Bánh flan cà phê: flan úp ra dĩa nhỏ, caramel chảy quanh, rưới cà phê, đá bào, muỗng con.
import {
  svg, plate, rng, at, blobPts, closed, open, op, lin, linU, radU, clip, el, line, dabs, crescent, tube, along,
  softShadow, lerp, clamp, DEG, LIGHT,
} from '../kit.mjs';

// ---------------------------------------------------------------- khối flan (chiếu xiên: mặt trên đẩy lên, lộ thành trước)
const BX = 113, BY = 128, BR = 61; // đáy
const TX = 111, TY = 86, TR = 49; // mặt trên
/** Điểm trên thành bánh: a = góc, t = 0 mép trên .. 1 đáy. */
const P = (a, t, k = 1) => {
  const u = t < 0 ? t : t ** 1.12, bulge = 1.6 * Math.sin(Math.PI * clamp(t));
  const r = (lerp(TR, BR, clamp(u, -1, 1.2)) + bulge) * k;
  return [lerp(TX, BX, u) + r * Math.cos(a * DEG), lerp(TY, BY, u) + r * Math.sin(a * DEG)];
};
/** Đường bao ngoài của mọi tầng bánh. */
function outline(t0 = 0, t1 = 1, n = 30) {
  const cx = lerp(TX, BX, (t0 + t1) / 2), cy = lerp(TY, BY, (t0 + t1) / 2), out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360, dx = Math.cos(a * DEG), dy = Math.sin(a * DEG);
    let best = 0;
    for (let j = 0; j <= 14; j++) {
      const t = lerp(t0, t1, j / 14), c = P(0, t), d = P(180, t), r = (c[0] - d[0]) / 2, ox = (c[0] + d[0]) / 2 - cx, oy = c[1] - cy;
      const b = ox * dx + oy * dy, q = b * b - (ox * ox + oy * oy - r * r);
      if (q >= 0) best = Math.max(best, b + Math.sqrt(q));
    }
    out.push([cx + dx * best, cy + dy * best]);
  }
  return out;
}

// ---------------------------------------------------------------- đá bào
function ice(x, y, r, rot, seed) {
  const R = rng('ice' + seed), n = R.i(5, 6), pts = [];
  for (let i = 0; i < n; i++) { const a = ((i + R.pm(0.3)) / n) * 360 * DEG; pts.push([r * R.r(0.86, 1.18) * Math.cos(a), r * R.r(0.66, 0.92) * Math.sin(a)]); }
  const O = at(x, y, rot).all(pts), d = closed(O, 0.09), k = r * 0.16;
  const I = O.map((p) => [lerp(x, p[0], 0.62) - k, lerp(y, p[1], 0.58) - k]);
  let lo = '';
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, mx = (O[i][0] + O[j][0]) / 2 - x, my = (O[i][1] + O[j][1]) / 2 - y;
    if (mx * LIGHT[0] + my * LIGHT[1] < -r * 0.3) lo += closed([O[i], O[j], I[j], I[i]], 0.03);
  }
  return el(d, '#4F8294', { opacity: 0.34, transform: `translate(${op(r * 0.1)} ${op(r * 0.2)})` }) +
    el(d, lin(['#FFFFFF', '#DDEEF3', '#B9D7E0'])) + el(lo, '#8FBCCB', { opacity: 0.42 }) + el(closed(I, 0.09), '#FFFFFF', { opacity: 0.85 });
}
/** Nhúm đá bào: nền đá vụn xốp ngấm nước đường ở chân, các mảnh to nhỏ xếp chồng lên. */
function heap(list, seed, { wet = 0.85 } = {}) {
  const R = rng('heap' + seed);
  const base = list.map(([x, y, r], i) => closed(at(x, y + r * 0.12).all(blobPts(r * 1.3, r * 1.14, { seed: seed + i, n: 9, wob: 0.09, rough: 1.5 })), 0.1)).join('');
  const grit = list.flatMap(([x, y, r]) => Array.from({ length: 3 }, () => { const a = R() * 360 * DEG, q = r * R.r(0.95, 1.18); return [x + q * Math.cos(a), y + q * 0.88 * Math.sin(a), R.pm(1), R.pm(0.8)]; }));
  return el(base, '#3E1604', { opacity: 0.4, transform: 'translate(1.5 2.8)' }) + el(base, '#E3A862', { opacity: wet, transform: 'translate(.5 1.1)' }) + el(base, '#DCEDF2') +
    dabs(grit, '#A9CBD6', 1.5, { opacity: 0.8 }) + dabs(grit.map(([x, y, a, b]) => [x - 0.7, y - 0.8, a, b]), '#FFFFFF', 1.5) +
    [...list].sort((a, b) => a[1] - b[1]).map(([x, y, r], i) => ice(x, y, r, R.r(0, 180), seed + i)).join('');
}

// ---------------------------------------------------------------- muỗng cà phê nhỏ
function spoon(x, y, rot, s) {
  const t = at(x, y, rot, s);
  const spine = along([[13, 0], [24, 0.6], [42, -0.8], [62, 0.2], [74, 0.6]], 12);
  const h = t.all(tube(spine, (u) => (u < 0.12 ? lerp(4.2, 2.1, u / 0.12) : lerp(1.9, 4.4, ((u - 0.12) / 0.88) ** 1.5))));
  const B = t.all([[-19, 0], [-16.5, -7.6], [-8, -11.8], [2, -11.2], [10.5, -7], [15.5, -2.4], [15.5, 2.4], [10.5, 7], [2, 11.2], [-8, 11.8], [-16.5, 7.6]]);
  const In = t.all([[-16.6, 0], [-14.3, -6.2], [-7.4, -9.5], [1.5, -8.9], [8.6, -5.2], [11.6, 0], [8.6, 5.2], [1.5, 8.9], [-7.4, 9.5], [-14.3, 6.2]]);
  const hd = closed(h), bd = closed(B), id = closed(In);
  let o = '';
  for (const [dx, dy, a] of [[3.4, 5.4, 0.13], [1.9, 3, 0.24]]) o += el(hd, '#0C3B22', { opacity: a, transform: `translate(${dx} ${dy})` }) + el(bd, '#3A1A08', { opacity: a, transform: `translate(${dx} ${dy})` });
  o += el(hd, lin(['#FFFFFF', '#DCE3E0', '#93A19B'], [0.62, 0.38, 0.4, 0.62]));
  o += line(open(t.all(along([[24, -0.9], [42, -2.2], [70, -2]], 6))), '#FFFFFF', 1.5, { opacity: 0.95 }) + line(open(t.all(along([[22, 1.7], [44, 1.2], [73, 3.2]], 6))), '#6F7F78', 1, { opacity: 0.6 });
  o += el(bd, lin(['#FFFFFF', '#E3E9E6', '#8D9B95'])) + el(id, lin(['#7F8E88', '#BAC6C1', '#F4F8F6']));
  // chút caramel đọng trong lòng muỗng
  const q = at(...t(-3, 1), rot, s).all(blobPts(10.4, 6.4, { seed: 'sp', wob: 0.1 }));
  o += clip(id, el(closed(q), lin(['#7A2D07', '#C2661A', '#F0A33C'])) + el(crescent(q, { w: 2, e: 1.2 }), '#FFE2A6', { opacity: 0.9 }));
  return o + line(open(t.all([[-15.6, 3.4], [-11, 8], [-4, 10.1]])), '#FFFFFF', 1.1, { opacity: 0.9 });
}

// ---------------------------------------------------------------- caramel & cà phê chảy
/** Giọt chảy: thân gần thẳng, đầu tròn, gốc loe mềm vào lớp phủ. */
const drip = (a, a0, w, l) => {
  const x = Math.abs(a - a0) / w;
  return Math.max(x < 1 ? l * (1 - x ** 3.4) ** 0.5 : 0, 0.2 * Math.exp(-((x / 1.25) ** 2)));
};
const DRIPS = [[4, 8, 0.52], [96, 6.5, 0.36], [117, 8.5, 0.74], [140, 6.5, 0.38], [163, 8.5, 0.6]];
const COFFEE = [[35, 8, 0.5], [62, 9.5, 1.02]];
const run = (list, base) => (a) => list.reduce((s, [a0, w, l]) => Math.max(s, drip(a, a0, w, l)), base + 0.02 * Math.sin(a * 0.13));
const dripT = run(DRIPS, 0.1), cofT = run(COFFEE, 0.07);
/** Vệt sáng thuôn hai đầu ở sườn trái giọt. */
const shine = (list, min) => list.filter((q) => q[2] >= min).map(([a0, w, l]) =>
  closed(tube([0.3, 0.45, 0.6, 0.75, 0.86].map((k) => P(a0 + w * (k > 0.8 ? 0.34 : 0.46), l * k)), (u) => 0.35 + 1.15 * Math.sin(Math.PI * lerp(0.1, 0.8, u)) ** 1.4))).join('');

export default () => {
  const R = rng('flan'), o = [];
  o.push(plate(120, 118, 104));

  // vũng nước caramel
  const pool = at(114, 126, 0).all([[75, -8], [74, 18], [64, 40], [46, 56], [20, 68], [-8, 69], [-36, 63], [-57, 48], [-69, 26], [-71, 2], [-65, -22], [-50, -43], [-26, -58], [4, -66], [36, -62], [60, -44], [70, -26]]);
  const pd = closed(pool);
  o.push(el(pd, '#6B3208', { opacity: 0.2, transform: 'translate(1 1.8)' }));
  o.push(el(pd, radU([[0, '#7C2D06'], [0.74, '#9E430A'], [0.88, '#C7681A'], [0.96, '#E8952F'], [1, '#F6B653']], 114, 124, 79)));
  o.push(el(crescent(pool, { dir: [-LIGHT[0], -LIGHT[1]], w: 3, e: 0.8 }), '#FFD27A', { opacity: 0.85 }));

  const sil = outline(), sd = closed(sil);
  // bóng bánh đổ lên nước đường
  o.push(clip(pd, softShadow(sil, { dx: 7, dy: 8, grow: 6, o: 0.6, color: '#2E0E02', n: 6 })));

  // cà phê loang trong nước đường dưới chân bánh
  const swirl = at(146, 183, -33).all([[-20, 0], [-10, -6], [4, -7], [18, -5], [27, -1], [18, 2.6], [8, 3], [0, 7], [-12, 6.4]]);
  o.push(clip(pd, el(closed(swirl), '#2A0E04', { opacity: 0.9 }) + el(crescent(swirl, { dir: [-LIGHT[0], -LIGHT[1]], w: 1.8, e: 0.8 }), '#B9743A', { opacity: 0.8 })));
  o.push(line(open([[76, 186], [90, 191], [106, 193]]), '#FFE9B8', 2.4, { opacity: 0.95 }) + dabs([[113, 193.2, 3, -0.2]], '#FFE9B8', 2.2, { opacity: 0.9 }));

  // thân bánh
  let w = el(sd, linU([[0, '#FFEFAE'], [0.22, '#FFE48F'], [0.55, '#FBCB58'], [0.82, '#EFA935'], [1, '#D98822']], 50, 118, 176, 146));
  const at0 = (t, a0, a1, n = 12) => Array.from({ length: n }, (_, i) => P(lerp(a0, a1, i / (n - 1)), t));
  let inn = '';
  inn += el(closed([...at0(0.86, -8, 188), ...at0(1.1, 188, -8)]), '#D07A1B', { opacity: 0.3 });
  inn += el(closed([...at0(0.94, -8, 188), ...at0(1.1, 188, -8)]), '#A34B0C', { opacity: 0.42 });
  // ánh sáng mềm trên thành trái
  inn += el(closed([...at0(0.18, 126, 176, 7), ...at0(0.82, 172, 132, 7)]), '#FFFBE0', { opacity: 0.55 });
  inn += line(open(at0(0.86, 30, 74, 7)), '#FFE7A0', 1.6, { opacity: 0.45 });
  // lỗ hơi li ti của flan hấp
  const pores = [];
  for (let i = 0; i < 20; i++) { const p = P(R.r(8, 172), R.r(0.3, 0.9)); pores.push(p); }
  inn += dabs(pores.map(([x, y]) => [x + 0.4, y + 0.5]), '#FFF6CF', 1.5, { opacity: 0.7 }) + dabs(pores, '#C98624', 1.15, { opacity: 0.6 });
  o.push(w + clip(sd, inn));

  // lớp caramel phủ mặt + giọt chảy
  const cap = [];
  for (let a = -10; a <= 200; a += 3.4) cap.push(P(a, dripT(a)));
  for (let a = 208; a < 350; a += 12) cap.push(P(a, 0, 1.004));
  const cd = closed(cap);
  o.push(clip(sd, el(cd, '#9A4D0C', { opacity: 0.4, transform: 'translate(1.6 2.4)' })));
  o.push(el(cd, linU([[0, '#E9942B'], [0.3, '#CE6C17'], [0.68, '#A5480C'], [1, '#7E2F07']], 60, 100, 168, 150)));
  // giọt: bóng tối sườn phải, vệt sáng sườn trái
  let gd = '';
  for (const [a0, wd, l] of DRIPS) gd += open([P(a0 - wd * 0.8, 0.16), P(a0 - wd * 0.78, l * 0.6), P(a0 - wd * 0.4, l * 0.95)]);
  o.push(clip(cd, line(gd, '#5A1D03', 2.6, { opacity: 0.38 })) + el(shine(DRIPS, 0.35), '#FFDDA0', { opacity: 0.95 }));

  // mặt trên bóng như gương
  const top = Array.from({ length: 28 }, (_, i) => P((i / 28) * 360, 0, 0.985)), td = closed(top);
  o.push(el(td, radU([[0, '#8C3608'], [0.5, '#9F430B'], [0.8, '#BC5B12'], [0.94, '#DC8424'], [1, '#F3AE4A']], TX + 3, TY + 4, 50)));
  o.push(el(crescent(top, { dir: [-LIGHT[0], -LIGHT[1]], w: 2.2, e: 0.2 }), '#FFCF7D', { opacity: 0.8 }));

  // cà phê rưới: loang một góc mặt bánh rồi chảy xuống thành trước
  const cof = [[106, 70], [120, 62], [135, 60], [148, 67], P(-10, 0, 0.94), P(4, 0, 0.985), P(14, 0.03)];
  for (let a = 20; a <= 78; a += 3) cof.push(P(a, cofT(a)));
  cof.push(P(84, 0.02), [107, 123], [99, 112], [92, 101], [90, 89], [95, 78]);
  const fd = closed(cof);
  o.push(clip(sd, el(fd, '#7A3306', { opacity: 0.5, transform: 'translate(1.6 2.6)' })));
  o.push(el(fd, linU([[0, '#6E3415'], [0.35, '#451C0A'], [0.7, '#2A0F05'], [1, '#1C0803']], 88, 66, 158, 170)));
  o.push(el(crescent(cof, { w: 2, e: 0.7, cut: 0.2 }), '#C98A55', { opacity: 0.85 }));
  o.push(clip(fd, line(open(Array.from({ length: 7 }, (_, i) => P(16 + i * 10.5, 0, 0.965))), '#A9683C', 1.7, { opacity: 0.85 })) + el(shine(COFFEE, 0), '#EBC299', { opacity: 0.9 }));
  // ánh phản chiếu trên mặt cà phê
  o.push(line(open([[101, 101], [105, 109], [111, 116]]), '#D9A57A', 2, { opacity: 0.7 }));

  // phản chiếu cửa sổ
  const refl = (r, a0, a1, w0) => el(closed(tube(Array.from({ length: 9 }, (_, i) => P(lerp(a0, a1, i / 8), 0, r)), (u) => w0 * Math.sin(Math.PI * clamp(u, 0.12, 0.88)) ** 0.7)), '#FFF7E4', { opacity: 0.94 });
  o.push(refl(0.84, 186, 246, 3) + refl(0.84, 255, 268, 2.2));

  // đá bào
  o.push(heap([[122, 80, 7.6], [134, 73, 6.6], [134, 86, 8.6], [146, 82, 5.6], [124, 69, 4.4]], 't', { wet: 0.3 }));
  o.push(heap([[47, 128, 6.4], [55, 140, 8.8], [46, 142, 4.6], [58, 155, 9.4], [70, 167, 7.8], [60, 168, 4.6], [82, 178, 5]], 'l'));
  o.push(heap([[173, 90, 6], [180, 101, 7.8], [171, 102, 4.6], [183, 114, 4.8]], 'r'));

  o.push(spoon(189, 143, 62, 0.98));
  return svg(o, { shadow: { cx: 120, cy: 118, r: 104 } });
};
