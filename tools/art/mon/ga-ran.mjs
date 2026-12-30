// Gà rán giòn: hai đùi tỏi áo bột sần, khoai chiên, chén bắp cải trộn trên khay kraft lót giấy kẻ ô.
import {
  rng, at, blobPts, closed, open, poly, lin, radU, linU, el, line, circ, elli, dabs, crescent, inset, resample, scatter,
  arcPts, softShadow, lerp, clamp, op, g, LIGHT, TAU, DEG, svg, kraftTray,
} from '../kit.mjs';

const BROWN = '#3A1A08';
// thang màu vỏ bột chiên: khe cháy cạnh -> đỉnh vàng ươm
const CRUST = ['#9C420C', '#B95610', '#D06C14', '#E98A1F', '#F7A733', '#FFC355', '#FFDC88'];

/** Đường gấp khúc toạ độ nguyên, dùng trong nhóm scale(.1) để file nhẹ. */
function tiny(pts, close = true) {
  let [X, Y] = pts[0].map((v) => Math.round(v * 10)), d = `M${X} ${Y}l`;
  for (const [a, b] of pts.slice(1)) {
    const x = Math.round(a * 10), y = Math.round(b * 10), dx = x - X, dy = y - Y;
    d += (d.endsWith('l') || dx < 0 ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy; X = x; Y = y;
  }
  return d + (close ? 'z' : '');
}

/** Mép sần: nhiều múi bột phồng, khe giữa các múi lõm nhọn. */
function craggy(pts, R, amp = 3.4) {
  const P = resample(pts, 260), N = P.map((_, i) => {
    const a = P[(i + 257) % 260], b = P[(i + 3) % 260], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const out = [];
  let i = 0;
  while (i < 252) {
    const w = Math.min(260 - i, R.i(9, 17)), h = amp * R.r(0.45, 1.15) * (w / 10), skew = R.r(0.3, 0.7);
    for (const [u, k] of [[0, -0.5], [skew * 0.55, 0.85], [(1.1 + skew) / 2, 0.8]]) {
      const j = Math.floor(i + u * w) % 260;
      out.push([P[j][0] + N[j][0] * h * k, P[j][1] + N[j][1] * h * k]);
    }
    i += w;
  }
  return out;
}

/** Vảy bột: miếng méo dẹt; góc được bo bằng nét viền cùng màu nên file nhẹ. */
function flake(x, y, r, R) {
  const n = r > 9 ? 8 : r > 4.6 ? 6 : 5, rot = R.r(0, 360), e = R.r(0.5, 0.95), T = at(x, y, rot);
  return T.all(Array.from({ length: n }, (_, i) => {
    const a = ((i + R.pm(0.3)) / n) * TAU, k = r * R.r(0.6, 1.08);
    return [Math.cos(a) * k, Math.sin(a) * k * e];
  }));
}
/** Nét sáng dọc các cạnh hướng về nguồn sáng của một vảy. */
function litEdge(F, cx, cy, inn) {
  const n = F.length, on = F.map((p, i) => { const q = F[(i + 1) % n]; return ((p[0] + q[0]) / 2 - cx) * LIGHT[0] + ((p[1] + q[1]) / 2 - cy) * LIGHT[1] > inn * 0.75; });
  let k = on.findIndex((v, i) => v && !on[(i + n - 1) % n]); if (k < 0) return '';
  const pts = [F[k]]; while (on[k % n] && pts.length <= n) pts.push(F[++k % n]);
  return tiny(pts.map(([a, b]) => [lerp(a, cx, 0.12), lerp(b, cy, 0.12)]), false);
}

/** Đùi tỏi chiên bột. Gốc ở giữa phần thịt, xương chĩa về phía rot. fat: độ mập. */
function drumstick(x, y, { rot = 0, s = 1, fat = 1, seed = 1 } = {}) {
  const R = rng('dr' + seed), t = at(x, y, rot, s);
  const up = [[-47, -6], [-43, -19], [-31, -32], [-11, -39], [11, -36], [28, -27], [42, -18.5], [53, -15]];
  const dn = [[55, 0], [52, 14], [40, 18], [26, 27], [9, 36], [-12, 39.5], [-31, 33], [-43, 20], [-47.5, 7]];
  const base = [...up, ...dn].map(([a, b]) => [a, b * fat]);
  const half = (a) => { const q = up.map(([m, n]) => [m, -n * fat]); for (let i = 1; i < q.length; i++) if (a < q[i][0]) return lerp(q[i - 1][1], q[i][1], clamp((a - q[i - 1][0]) / (q[i][0] - q[i - 1][0]))); return 15; };
  const c = Math.cos(rot * DEG), n = Math.sin(rot * DEG);
  // độ sáng tại điểm cục bộ, coi miếng gà như khối tròn xoay
  const lit = (a, b) => {
    const v = clamp(b / half(a), -1, 1), e = a < -14 ? (a + 14) / 34 : a > 30 ? 0.18 : 0.08, z = Math.sqrt(Math.max(0, 1 - v * v * 0.9 - Math.min(0, e) ** 2 * 0.6));
    const nx = e * c - v * n, ny = e * n + v * c;
    return clamp(0.5 * z + 0.46 * (nx * LIGHT[0] + ny * LIGHT[1]) + 0.22);
  };
  const P = t.all(craggy(base, R)), d = closed(P, 0.13);
  let o = '';

  // xương
  const bone = t.all([[44, -7.5], [60, -6.6], [70, -7.2], [75, -11.5], [83, -12.4], [88.5, -7.5], [87.5, -1.6], [90, 3.4], [87, 10], [79.5, 11.6], [73.5, 7.4], [60, 6.4], [44, 7.5]]);
  const bd = closed(bone);
  o += el(bd, BROWN, { opacity: 0.12, transform: 'translate(4 7)' }) + el(bd, BROWN, { opacity: 0.2, transform: 'translate(2.4 4)' });
  o += [[2, 3.4, 0.24], [4, 6.6, 0.14], [6, 10, 0.08]].map(([a, b, q]) => el(d, BROWN, { opacity: q, transform: `translate(${a} ${b})` })).join('');
  o += el(bd, lin(['#FFFDF2', '#FBEBCB', '#DDB988']));
  o += el(crescent(bone, { dir: [-LIGHT[0], -LIGHT[1]], w: 4.6 }), '#B98249', { opacity: 0.55 }) + el(crescent(bone, { w: 2.2, e: 1.2 }), '#FFFFFF', { opacity: 0.95 });
  o += line(open(t.all([[80, -3], [83.5, -0.6], [83, 3.4]])), '#C6955E', 1.3 * s, { opacity: 0.6 });
  o += elli(...t(52.5, 0), 9 * s, 6 * s, '#7A3D12', rot, { opacity: 0.5 });

  // thân
  const hx = x + LIGHT[0] * 17 * s, hy = y + LIGHT[1] * 17 * s;
  o += el(d, radU([[0, '#F6A431'], [0.5, '#E58A20'], [0.82, '#BF5C10'], [1, '#8A3609']], hx, hy, 66 * s));

  // vảy bột ba cỡ, cỡ nhỏ nằm trên; mỗi lớp có bóng riêng
  const inner = inset(base, 3.2), core = resample(t.all(base), 18);
  const layer = (zone, count, r0, r1, gap, lift, shO, jit = 0.6) => {
    const tone = CRUST.map(() => ''), rim = [];
    for (const [a, b] of scatter(zone, count, R, gap)) {
      const L = lit(a, b), [px, py] = t(a, b), r = R.r(r0, r1) * s, F = flake(px, py, r, R);
      tone[Math.round(clamp(L * 5.7 + lift + R.pm(jit), 0, 6))] += tiny(F);
      if (L > 0.55) rim.push(litEdge(F, px, py, r * 0.62));
    }
    const u = 10 * s, thin = { 'stroke-linecap': 'round', stroke: '#FFF3C8', 'stroke-width': op(0.85 * u), opacity: 0.8 };
    return g(
      g(tone.map((p) => el(p)).join(''), { fill: '#7A2C06', stroke: '#7A2C06', opacity: shO, transform: `translate(${Math.round((0.5 + r1 * 0.07) * u)} ${Math.round((0.8 + r1 * 0.12) * u)})` }) +
      tone.map((p, i) => el(p, CRUST[i], { stroke: CRUST[i] })).join('') +
      el(rim.join(''), 'none', thin),
      { transform: 'scale(.1)', 'stroke-linejoin': 'round', 'stroke-width': op(r1 * 0.55 * u) });
  };
  o += layer(inset(base, 9), 18, 10, 13.5, 13, -0.4, 0.45, 0.4) + layer(inset(base, 1.5), 36, 5.6, 8.6, 9.4, 0, 0.5) +
    el(crescent(core, { dir: [-LIGHT[0], -LIGHT[1]], w: 19 * s, cut: 0, e: -1 }), '#7A2C06', { opacity: 0.27 });
  o += layer(inset(base, 0.5), 40, 2.8, 4.8, 6.6, 0.4, 0.5);
  // ánh dầu ấm trên đỉnh khối
  o += circ(hx + 3, hy + 3, 30 * s, radU([[0, '#FFF0B0', 0.42], [0.5, '#FFE08A', 0.2], [1, '#FFD060', 0]], hx + 3, hy + 3, 30 * s));

  // khe cháy cạnh, vụn bột, ớt bột
  const dots = scatter(inner, 96, R, 3.6).map(([a, b]) => [...t(a, b), lit(a, b)]);
  o += dabs(dots.slice(0, 22).map(([a, b]) => [a, b, R.pm(2.2), R.pm(1.6)]), '#7A2C06', 1.3 * s, { opacity: 0.6 });
  o += dabs(dots.slice(22, 72).filter((p) => p[2] > 0.4).map(([a, b]) => [a, b]), '#FFE6A6', 1.7 * s, { opacity: 0.95 });
  o += dabs(dots.slice(72, 88).map(([a, b]) => [a, b]), '#D42B0C', 1.3 * s, { opacity: 0.8 });
  return o;
}

const op1 = (v) => Math.round(v * 10) / 10;
const hull = (pts) => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (q) => { const h = []; for (const v of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], v) <= 0) h.pop(); h.push(v); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
};
/** Cọng khoai chiên hình hộp: mặt trên sáng, mặt bên sậm, đầu xém vàng. */
function fry(x, y, rot, len, w, R) {
  const t = at(x, y, rot), a = len / 2, b = w / 2, bow = R.pm(1.6);
  const top = t.all([[-a, -b + R.pm(0.5)], [0, -b + bow], [a, -b + R.pm(0.6)], [a + R.pm(1), b], [0, b + bow], [-a + R.pm(1), b]]);
  const low = top.map(([p, q]) => [p + 1.7, q + 3.7]), H = hull([...top, ...low]), A = t(-a, 0), B = t(a, 0);
  return el(poly(H), BROWN, { opacity: 0.3, transform: 'translate(1.6 2.8)' }) + el(poly(H), '#D98A1C') +
    el(poly(top), linU([[0, '#F0A32A'], [0.45, '#FFE070'], [1, '#F0A32A']], ...A, ...B)) +
    line(open(t.all([[-a + 3, -b + 1.3], [0, -b + bow + 1.2], [a - 4, -b + 1.4]])), '#FFF6C6', 1.3, { opacity: 0.9 });
}

/** Chén nhỏ bắp cải trộn: sợi bắp cải trắng, xanh, tím và cà rốt, vun đầy. */
function slaw(x, y, r) {
  const R = rng('slaw7'), ri = r * 0.84;
  let o = circ(x + 3.4, y + 6, r + 1.5, BROWN, { opacity: 0.16 }) + circ(x + 2, y + 3.6, r + 0.6, BROWN, { opacity: 0.26 });
  o += circ(x, y, r, lin(['#D9F5B0', '#8ACB57', '#3F9440'])) + circ(x, y, r * 0.91, lin(['#4F9A3D', '#8CCB5C', '#D5F2AE']));
  o += line(open(arcPts(x, y, r * 0.955, 196, 252, 5)), '#FBFFEC', 1.8, { opacity: 0.95 });
  const heap = at(x + 0.3, y - 0.8).all(blobPts(ri * 0.98, ri * 0.96, { seed: 5, n: 14, wob: 0.06, rough: 0.6 }));
  o += el(closed(heap), '#2E5A1C', { opacity: 0.4, transform: 'translate(1 2)' }) + el(closed(heap), radU(['#FAFBDD', '#E2EDB2', '#B3CF72'], x - 7, y - 9, ri * 1.4));
  // bốn lớp sợi chồng nhau, mỗi lớp gộp theo màu cho nhẹ
  const pal = [['#C2E27A', 4], ['#FFFFF2', 6], ['#EDF6C6', 5], ['#FF9426', 2], ['#A9509A', 2]];
  for (let k = 0; k < 4; k++) {
    let sh = '', top = '';
    for (const [col, n] of pal) {
      let dd = '';
      for (let i = 0; i < n - (k === 3 && n > 3 ? 1 : 0); i++) {
        const a = R() * TAU, q = ri * 0.7 * Math.sqrt(R()), l = R.r(6.5, 11), b = R.r(3, 8) * (R.chance(0.5) ? 1 : -1);
        const [A, C, B] = at(x + Math.cos(a) * q, y - 1 + Math.sin(a) * q, a / DEG + 90 + R.pm(60)).all([[-l, b * 0.6], [R.pm(3), -b * 1.3], [l, b * 0.6]]);
        dd += `M${op1(A[0])} ${op1(A[1])}Q${op1(C[0])} ${op1(C[1])} ${op1(B[0])} ${op1(B[1])}`;
      }
      const w = n < 3 ? 2 : 2.6;
      sh += el(dd, '', { 'stroke-width': w + 0.3 }); top += el(dd, '', { stroke: col, 'stroke-width': w });
    }
    o += g(g(sh, { stroke: '#56681C', opacity: 0.42, transform: 'translate(.7 1.3)' }) + top, { fill: 'none', 'stroke-linecap': 'round' });
  }
  return o;
}

export default () => {
  const R = rng('garan');
  const fries = [
    [150, 60, -62, 66], [196, 92, -24, 50], [172, 58, -46, 72], [133, 46, -84, 56], [189, 74, -30, 58], [160, 48, -72, 70], [198, 112, 6, 40],
    [181, 52, -52, 62], [146, 42, -98, 50], [176, 84, -38, 62], [192, 62, -14, 44], [164, 74, -58, 60],
  ].map(([x, y, rot, len]) => fry(x, y, rot + R.pm(4), len, R.r(8, 9.6), R)).join('');
  const tray = at(120, 122, -4).all([[-101, -80], [0, -80], [101, -80], [101, 0], [101, 80], [0, 80], [-101, 80], [-101, 0]]);
  // vụn bột rơi trên giấy
  const crumbs = [[52, 126], [47, 133], [60, 137], [44, 78], [58, 60], [70, 178], [112, 188], [124, 184], [140, 178], [64, 119], [148, 186], [51, 69]].map(([x, y]) => [x, y, R.pm(1.4), R.pm(1)]);
  return svg([
    kraftTray(120, 120, 206, 166, { rot: -4, liner: true, seed: 3 }),
    dabs(crumbs.map(([x, y, ...v]) => [x + 0.8, y + 1.3, ...v]), BROWN, 2.6, { opacity: 0.3 }) + dabs(crumbs, '#E08A22', 2.5) + dabs(crumbs.map(([x, y]) => [x - 0.4, y - 0.5]), '#FFD27A', 1.1),
    fries,
    slaw(189, 163, 31),
    drumstick(92, 82, { rot: 157, s: 0.94, fat: 1.08, seed: 4 }),
    drumstick(121, 137, { rot: 137, s: 1.06, fat: 0.98, seed: 9 }),
  ], { shadow: softShadow(tray, { dx: 3.5, dy: 8, grow: 6, o: 0.4, n: 8 }) });
};
