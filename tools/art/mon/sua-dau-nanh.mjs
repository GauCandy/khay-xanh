// Sữa đậu nành: chai thuỷ tinh kiểu cũ, ống hút vàng, lá dứa phía sau, vài hạt đậu dưới chân chai.
import { svg, el, line, elli, circ, g, clip, linU, rad, closed, open, along, tube, crescent, blobPts, at, lerp, Pen } from '../kit.mjs';

const CX = 118;
// nửa bề rộng chai theo chiều cao [hw, y]
const PROFILE = [
  [14.6, 67], [14.4, 74], [14.8, 82], [16.8, 91], [21.6, 101], [29, 112], [36.5, 123], [41.6, 135], [43.6, 148],
  [44, 162], [44, 178], [43.8, 192], [43.2, 203], [41.4, 212], [37.5, 217.5],
];
const hwAt = (y) => {
  for (let i = 1; i < PROFILE.length; i++) if (y <= PROFILE[i][1]) return lerp(PROFILE[i - 1][0], PROFILE[i][0], (y - PROFILE[i - 1][1]) / (PROFILE[i][1] - PROFILE[i - 1][1]));
  return 37;
};
/** Thân chai co vào `e`, từ y0 tới đáy; đáy cong theo elip. */
function hull(e, y0, up = 0, top = 0) {
  const P = PROFILE.filter((p) => p[1] > y0 + 2).map(([h, y], i, a) => [h - e, y - (i >= a.length - 3 ? up : 0)]);
  const R = [[hwAt(y0) - e, y0], ...P], pen = new Pen();
  const right = R.map(([h, y]) => [CX + h, y]), left = R.map(([h, y]) => [CX - h, y]).reverse();
  const b = right[right.length - 1], c = left[0];
  pen.M(...right[0]).S(right).C(b[0] - 7, b[1] + 5.6, c[0] + 7, c[1] + 5.6, c[0], c[1]).S(left);
  if (top) pen.C(left[left.length - 1][0] + 3, y0 + top, right[0][0] - 3, y0 + top, right[0][0], y0);
  return pen.Z().d;
}
/** Dải ngang ôm mặt trụ (vành in, gờ nổi). */
const hoop = (y, e = 0, sag = 5.4) => { const h = hwAt(y) - e; return new Pen().M(CX - h, y).C(CX - h * 0.62, y + sag, CX + h * 0.62, y + sag, CX + h, y).d; };

// ---------------------------------------------------------------- lá dứa
function blade(pts, w, { hi = '#8FD24A', mid = '#4FAE36', lo = '#1F7A33', rib = '#C9EC86', tip = 0.62, over = '' } = {}) {
  const L = along(pts, 11);
  const f = (t) => w * Math.min(1, 0.72 + t * 1.6) * (t < tip ? 1 : Math.max(0.03, 1 - ((t - tip) / (1 - tip)) ** 1.7));
  const all = tube(L, f, { cap: false });
  const A = all.slice(0, 11), B = all.slice(11).reverse();
  const a = L[0], z = L[10], grad = (s) => linU(s, a[0], a[1], z[0], z[1]);
  const shift = (side, k) => L.map((p, i) => [lerp(p[0], side[i][0], k), lerp(p[1], side[i][1], k)]);
  let s = el(closed(all), grad([lo, mid, hi]));
  s += el(closed([...L, ...[...B].reverse()]), '#0E5A2A', { opacity: 0.34 });
  s += el(closed([...L, ...shift(A, 0.98).reverse()]), '#C8F07E', { opacity: 0.2 });
  const vein = (P, i0, i1, k, c, o) => el(closed(tube(P.slice(i0, i1), (t) => k * Math.min(1, 0.25 + 2.4 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92))), { cap: false })), c, { opacity: o });
  s += vein(shift(A, 0.52), 0, 10, 0.36, '#DDF7A0', 0.5) + vein(shift(B, 0.52), 0, 10, 0.36, '#0B4F25', 0.38);
  s += vein(shift(A, 0.93), 1, 11, 0.5, '#E9FBB8', 0.6);
  s += vein(L, 0, 11, 0.72, rib, 0.95);
  return s + clip(closed(all), over);
}

// ---------------------------------------------------------------- hạt đậu nành
function bean(x, y, r, rot, seed, eye = true) {
  const t = at(x, y, rot), pts = t.all(blobPts(r * 1.07, r * 0.96, { seed: 'dau' + seed, n: 10, wob: 0.035 }));
  let s = elli(x + 1.6, y + r * 0.78, r * 1.25, r * 0.42, '#24451C', 0, { opacity: 0.3 });
  s += el(closed(pts), rad([[0, '#FFF6CB'], [0.4, '#FBDD83'], [0.8, '#EBB648'], [1, '#C98A28']], [0.36, 0.28, 0.8]));
  s += el(crescent(pts, { dir: [0.62, 0.785], w: r * 0.36 }), '#9A5F18', { opacity: 0.4 });
  if (eye) { const [ex, ey] = t(r * 0.42, r * 0.12); s += elli(ex, ey, r * 0.3, r * 0.12, '#A56A22', rot + 68, { opacity: 0.75 }) + elli(ex - 0.4, ey - 0.3, r * 0.17, r * 0.045, '#FFEDBC', rot + 68, { opacity: 0.9 }); }
  s += elli(x - r * 0.42, y - r * 0.42, r * 0.34, r * 0.17, '#FFFFFF', -38, { opacity: 0.85 });
  return s;
}

// ---------------------------------------------------------------- hình in men trên chai: quả đậu và hai lá
function emblem(x, y) {
  const G = '#2C9A47', D = '#1C7A38', t = at(x, y, -24);
  const mid = along([t(-22, 5), t(-8, 0.5), t(8, 0.5), t(22, 5)], 27);
  const pod = tube(mid, (k) => (k < 0.04 || k > 0.96 ? 1.2 : 7.4 + 1.5 * Math.cos((k - 0.5) * Math.PI * 2 * 3.2)));
  const lf = (bx, by, rot, l, w) => { const q = at(bx, by, rot); return [closed(q.all([[0, 0], [l * 0.3, -w], [l * 0.7, -w * 0.72], [l, 0], [l * 0.7, w * 0.72], [l * 0.3, w]])), open([q(1, 0), q(l * 0.82, 0)])]; };
  const [sx, sy] = t(21, 4);
  let s = '';
  for (const [d, v] of [lf(sx - 2, sy - 3, -152, 24, 7), lf(sx, sy - 1, -84, 22, 7.6)]) s += el(d, G, { stroke: '#FFF8E2', 'stroke-width': 1.4 }) + line(v, '#F4F8D8', 1.1);
  s += line(open([t(21, 4.6), t(26, 8), t(28, 13)]), D, 2);
  s += el(closed(pod), G, { stroke: '#FFF8E2', 'stroke-width': 1.4 });
  for (const u of [-13.4, 0, 13.4]) { const [bx, by] = t(u, u ? 2.4 : 0.7); s += circ(bx, by, 4.7, '#FFD23F') + circ(bx - 1.2, by - 1.3, 1.5, '#FFF3B8'); }
  return s;
}

export default () => {
  const out = [];

  // bóng đất
  const shadow = elli(CX + 6, 221, 84, 12.5, rad([[0, '#0C3B22', 0.42], [0.55, '#0C3B22', 0.24], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]));

  // lá dứa phía sau
  const back = { lo: '#125C28', mid: '#2C8A36', hi: '#58B544' };
  out.push(blade([[122, 204], [160, 168], [186, 128], [196, 84]], 9, { ...back }));
  out.push(blade([[112, 204], [70, 158], [50, 104], [52, 40]], 10.5, { ...back }));
  out.push(blade([[114, 206], [62, 180], [29, 140], [15, 86]], 10));
  // lá gập: phần ngọn lật xuống qua nếp gấp, thấy mặt dưới nhạt hơn
  const under = new Pen().M(150, 135).L(196, 135).C(202, 131.6, 214, 132.4, 221, 138).L(240, 141).L(240, 230).L(150, 230).Z().d;
  out.push(clip(under, blade([[122, 206], [166, 190], [194, 162], [208, 135], [213, 125]], 9, { tip: 1.2, lo: '#2F8A35', mid: '#4CA83A', hi: '#5DB440', over: el(closed([[190, 138], [214, 132], [222, 150], [219, 176], [209, 188], [202, 168], [198, 152]]), '#0B4A22', { opacity: 0.32 }) })));
  out.push(clip(under, blade([[205, 126], [209, 136], [216, 158], [217, 180], [212, 200]], 9.6, { lo: '#7CC247', mid: '#A6DB66', hi: '#6DB743', rib: '#EAF9BE', tip: 0.36 })));
  out.push(line(new Pen().M(199.4, 135.4).C(204, 132.6, 213, 133.2, 219, 137.6).d, '#E4F8AE', 1.2, { opacity: 0.85 }));

  // ---- chai: lớp sau
  const outer = hull(0, 66), liquid = hull(3.6, 84, 3.4), glass = '#EAF6EE';
  out.push(el(outer, linU([[0, '#D3EBDB', 0.95], [0.16, glass, 0.6], [0.84, glass, 0.55], [1, '#A9D3B8', 0.95]], CX - 44, 0, CX + 44, 0)));

  // ---- ống hút phần dưới miệng chai, chìm trong sữa
  const straw = [[113, 96], [118.6, 74], [124.4, 50], [129.4, 29]], strawD = open(straw);
  const pipe = (d, w = 10) => line(d, '#D98A00', w) + line(d, '#FFC21A', w - 1.8) + line(d, '#FFE37A', w * 0.3, { transform: 'translate(-1.9 -.5)' });
  out.push(pipe(strawD));

  // ---- sữa
  const milkTop = 84, mh = hwAt(milkTop) - 3.6;
  out.push(el(liquid, linU([[0, '#FFFDF1'], [0.55, '#FFF8E1'], [1, '#FBEDC6']], 0, 84, 0, 220)));
  const milk = [];
  milk.push(el(liquid, linU([[0, '#D3AA58', 0.5], [0.12, '#EBCF90', 0.3], [0.3, '#FFFFFF', 0.6], [0.56, '#FFFFFF', 0], [0.8, '#EBCB84', 0.22], [1, '#C4964A', 0.55]], CX - 41, 0, CX + 41, 0)));
  milk.push(elli(CX, 219, 44, 13, '#D9AE5E', 0, { opacity: 0.22 }));
  out.push(clip(liquid, milk.join('')));
  out.push(elli(CX, milkTop, mh, 2.7, '#FFFDF2') + elli(CX + 0.6, milkTop + 0.6, mh - 2, 1.7, '#F5E6BC'));
  out.push(clip(new Pen().M(100, 40).L(140, 40).L(140, 84.4).L(100, 84.4).Z().d, pipe(strawD)));

  // ---- hình in
  out.push(g(emblem(117, 163), { opacity: 0.96 }));
  out.push(line(hoop(191, 1.5), '#2C9A47', 3) + line(hoop(196.4, 1.6), '#FFC928', 2.2));
  out.push(line(hoop(131, 1.5, 4.6), '#2C9A47', 2.2));

  // ---- chai: lớp trước
  const front = [];
  // khối trụ: tối hai mép
  front.push(el(outer, linU([[0, '#2E7B4A', 0.42], [0.07, '#7DB892', 0.16], [0.2, '#FFFFFF', 0], [0.8, '#7A5A20', 0], [0.94, '#5F6E30', 0.16], [1, '#1F6B3C', 0.46]], CX - 44, 0, CX + 44, 0)));
  // mép kính ở cổ và vai, giữ dáng chai trên nền sáng
  const edge = (k) => open(PROFILE.slice(0, 9).map(([h, y]) => [CX + k * (h - 0.7), y]));
  front.push(line(edge(1), '#5DA57A', 1.8, { opacity: 0.7 }) + line(edge(-1), '#7DBB95', 1.5, { opacity: 0.6 }));
  // đáy dày khúc xạ
  front.push(line(hoop(209.5, 3, 5.8), '#FFFFFF', 2.2, { opacity: 0.75 }) + line(hoop(213.4, 3, 5.8), '#6FB487', 2.6, { opacity: 0.5 }) + line(hoop(216.8, 1, 5.4), '#F4FFF6', 1.5, { opacity: 0.85 }));
  // vệt sáng trái dài, thuôn
  front.push(el(closed(tube(along([[CX - 34.5, 194], [CX - 35.4, 164], [CX - 33.6, 139], [CX - 26, 121], [CX - 15.6, 104], [CX - 10.6, 92]], 14), (t) => 2.7 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.6 * (1 - 0.42 * t))), '#FFFFFF', { opacity: 0.8 }));
  front.push(el(closed(tube([[CX - 34, 201.5], [CX - 33.4, 204.5]], 1.9)), '#FFFFFF', { opacity: 0.7 }));
  // vệt phải mảnh
  front.push(line(open([[CX + 37.6, 200], [CX + 38.4, 170], [CX + 37.4, 146], [CX + 32.6, 129]]), '#FFFFFF', 1.8, { opacity: 0.5 }));
  front.push(line(open([[CX - 10.4, 88], [CX - 10.4, 70]]), '#FFFFFF', 2.4, { opacity: 0.8 }) + line(open([[CX + 11, 88], [CX + 10.8, 70]]), '#FFFFFF', 1.2, { opacity: 0.5 }));
  out.push(clip(outer, front.join('')));

  // ---- cổ và miệng chai
  const lip = (y, h, ry, k = 1) => new Pen().M(CX - h, y).C(CX - h - 1.6 * k, y + 3, CX - h - 1.4 * k, y + 7, CX - h + 1, y + 9.4).C(CX - h * 0.5, y + 9.4 + ry, CX + h * 0.5, y + 9.4 + ry, CX + h - 1, y + 9.4).C(CX + h + 1.4 * k, y + 7, CX + h + 1.6 * k, y + 3, CX + h, y).C(CX + h * 0.6, y - ry, CX - h * 0.6, y - ry, CX - h, y).Z().d;
  const lipD = lip(56.5, 17.4, 3.6);
  out.push(elli(CX, 68.6, 14.6, 2.6, '#2F7D4C', 0, { opacity: 0.3 }));
  out.push(el(lipD, linU([[0, '#9CCDB0', 0.9], [0.2, '#F4FFF7', 0.72], [0.5, '#DDF1E4', 0.5], [0.8, '#EAF9EF', 0.65], [1, '#7DB994', 0.95]], CX - 19, 0, CX + 19, 0)));
  out.push(line(new Pen().M(CX - 16.6, 65.6).C(CX - 9, 70, CX + 9, 70, CX + 16.6, 65.6).d, '#4E9A6B', 1.3, { opacity: 0.6 }));
  out.push(elli(CX, 56.4, 17.2, 3.2, '#BFE0CB', 0, { opacity: 0.75 }) + elli(CX, 56.6, 13.6, 2.2, '#5FA37B', 0, { opacity: 0.55 }));
  // ống hút ra khỏi miệng, đoạn gấp khúc
  const mouth = new Pen().M(96, 0).L(230, 0).L(230, 57.4).C(130, 57.4, CX + 8, 58.6, CX, 58.6).L(96, 58.6).Z().d;
  const bend = [[122.6, 57.6], [126, 43.4], [129, 30.5], [133, 24.4], [140, 21], [160, 14.6]];
  let top = line(open(bend), '#D98A00', 10.4, { 'stroke-linecap': 'butt' }) + line(open(bend), '#FFC21A', 8.4, { 'stroke-linecap': 'butt' });
  top += line(open([[120.8, 57], [124.1, 43], [127, 30], [131.4, 22.8], [139.2, 19], [159, 12.6]]), '#FFEA94', 2.5, { 'stroke-linecap': 'butt' });
  top += line(open([[126, 57], [129.3, 43.6], [131.7, 33]]), '#E89B00', 1.6, { opacity: 0.6 });
  for (const [x, y, a] of [[127.9, 35, 14], [129.4, 30.2, 22], [132, 26, 38], [135.8, 23.2, 58], [140.6, 21, 70]]) {
    const q = at(x, y, a); top += line(open([q(-4.6, 0), q(0, 1.1), q(4.6, 0)]), '#C97A00', 1.2, { opacity: 0.75 });
  }
  top += elli(160.2, 14.5, 2.3, 5.2, '#E09400', -17) + elli(160.5, 14.4, 1.5, 4, '#8A5200', -17);
  out.push(clip(mouth, top));
  out.push(line(new Pen().M(CX - 17, 57).C(CX - 11, 60.9, CX + 11, 60.9, CX + 17, 57).d, '#FFFFFF', 1.7, { opacity: 0.95 }));
  out.push(line(open([[CX - 15.4, 60], [CX - 15.2, 64]]), '#FFFFFF', 2.2, { opacity: 0.9 }));

  // ---- giọt nước đọng
  const drops = [[82, 180, 2], [147, 141, 1.8], [150, 156, 2.6], [151.6, 182, 1.7], [146, 203, 2.2], [92, 204, 1.6], [96, 125, 1.5], [139, 122, 1.4], [88, 147, 1.4]];
  for (const [x, y, r] of drops) {
    out.push(elli(x + 0.5, y + 0.8, r, r * 1.25, '#8A6A2A', 0, { opacity: 0.3 }) + elli(x, y, r, r * 1.22, rad([[0, '#FFFFFF', 0.45], [0.7, '#F3F7E6', 0.85], [1, '#FFFFFF', 1]], [0.4, 0.3, 0.8])) + circ(x - r * 0.3, y - r * 0.45, r * 0.32, '#FFFFFF'));
  }

  // ---- hạt đậu dưới chân chai
  const beans = [[60, 213, 7.2, 20], [174, 212, 7.4, -30], [187, 217, 7, 40], [73, 218.5, 8, -18], [51, 221, 6.6, 60], [161, 219.5, 8.2, 12], [176, 223.6, 7.4, 80], [88, 224.4, 7, 34], [201, 223.5, 6.2, -14]];
  beans.forEach(([x, y, r, a], i) => out.push(bean(x, y, r, a, i, ![0, 4, 6].includes(i))));
  return svg(out, { shadow });
};
