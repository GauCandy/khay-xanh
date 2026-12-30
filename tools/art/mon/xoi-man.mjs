// Xôi mặn thập cẩm: nếp dẻo trên lá chuối trong khay kraft, lạp xưởng, chà bông, trứng cút, mỡ hành, hành phi.
import {
  svg, rng, at, blobPts, closed, poly, open, lin, rad, radU, el, line, elli, dabs, crescent, inset, body, scatter, inPoly,
  kraftTray, lerp, num, LIGHT, TAU, DEG,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const CX = 120, CY = 117, RX = 78, RY = 71;
const nums = (...v) => v.map(num).join(' ').replace(/ -/g, '-');
/** Sợi cong gọn: từ a tới b, võng qua c (toạ độ tuyệt đối). */
const arcTo = (a, c, b) => `M${nums(...a)}q${nums(c[0] - a[0], c[1] - a[1], b[0] - a[0], b[1] - a[1])}`;

/** Lá chuối cắt miếng; chỉ vẽ gân ở phần lộ ra ngoài ụ xôi. */
function laChuoi(x, y, rot, w, h, seed) {
  const R = rng('la' + seed), t = at(x, y, rot), a = w / 2, b = h / 2, top = [], bot = [];
  for (let i = 0; i <= 4; i++) { const u = i / 4, k = 0.88 + 0.12 * Math.sin(Math.PI * u); top.push([lerp(-a, a, u) + R.pm(1.5), -b * k + R.pm(1.7)]); bot.push([lerp(a, -a, u) + R.pm(1.5), b * k + R.pm(1.7)]); }
  const P = t.all([...top, [a + 2, 0], ...bot, [-a - 2, 0]]), d = closed(P, 0.13), v = ['', ''];
  let i = 0;
  const X = (q) => Math.min(a - 1, Math.max(-a + 1, q));
  for (let q = -a - 5; q < a - 1; q += 4.7, i++) {
    if (Math.abs(q + 6) < 42) continue;
    const u = q < -a ? 0.3 : 0, e = b * (0.87 + 0.1 * Math.cos((q / a) * 1.4));
    for (const k of [-1, 1]) v[i % 2] += arcTo(t(X(q), Math.max(1.5, u * b) * k), t(X(q + 7), b * 0.5 * k), t(X(q + 11 + R.pm()), e * k));
  }
  return el(d, '#0C3B22', { opacity: 0.3, transform: 'translate(2.4 4)' }) + el(d, lin(['#86CF4F', '#4FAA3E', '#2A7C37'])) +
    el(open([t(a + 2, 0), ...t.all(bot), t(-a - 2, 0)], 0.13) + 'z', '#17652D', { opacity: 0.3 }) + line(v[0], '#1E6E2E', 1.1, { opacity: 0.45 }) + line(v[1], '#B4EA78', 0.9, { opacity: 0.5 }) +
      line(poly([t(-a + 1, 0.9), t(a - 1, 0.9)], false), '#256F2E', 5, { opacity: 0.45 }) + line(poly([t(-a, 0), t(a, 0)], false), '#C4EC88', 3) +
    el(crescent(P, { w: 2, e: 0.3 }), '#E0F8B2', { opacity: 0.7 });
}

/** Ụ nếp dẻo: hạt ngắn mẩy bóng, bỏ hạt nằm dưới đồ phủ. hide: [x, y, rx, ry][] */
function upNep(P, hide) {
  const R = rng('nep'), big = inset(P, -2.2), T = [[], [], []], gl = [], gap = 5.3;
  let s = el(closed(P), '#0B2E12', { opacity: 0.2, transform: 'translate(6 9)' }) +
    body(P, { fill: radU([[0, '#FFFDF6'], [0.5, '#FBF1DA'], [0.8, '#EBDAB2'], [1, '#C9AF78']], CX - 22, CY - 26, 108), sh: 0.4, shC: '#0B2E12', shD: [2.4, 4], lo: '#A98848', loW: 14, loO: 0.32 });
  for (let gy = CY - RY - 0.8, row = 0; gy < CY + RY + 4; gy += gap * 0.88, row++) {
    for (let gx = CX - RX - 4 + (row % 2 ? gap / 2 : 0); gx < CX + RX + 4; gx += gap) {
      const x = gx + R.pm(gap * 0.34), y = gy + R.pm(gap * 0.34), a = R() * TAU, L = R.r(2, 3.6), z = R(), v = R.pm(0.34);
      if (!inPoly(big, x, y) || hide.some(([p, q, rx, ry]) => ((x - p) / rx) ** 2 + ((y - q) / ry) ** 2 < 1)) continue;
      const lit = -0.06 + ((x - CX) / RX) * LIGHT[0] + ((y - CY) / RY) * LIGHT[1] + v, dx = Math.cos(a) * L, dy = Math.sin(a) * L;
      if (z < 0.05) continue;
      T[lit > 0.16 ? 0 : lit > -0.46 ? 1 : 2].push([x - dx / 2, y - dy / 2, dx, dy]);
      if (z > 0.84 && lit > -0.4) gl.push([x - dx * 0.2 - 0.6, y - dy * 0.2 - 0.7]);
    }
  }
  ['#EEDDB4', '#FFF6E0', '#FFFFFF'].forEach((c, i) => { s += dabs(T[2 - i], '#A98A4C', 3.8, { opacity: 0.62, transform: 'translate(.8 1.2)' }) + dabs(T[2 - i], c, 3.7); });
  return s + dabs(gl, '#FFFFFF', 1.3);
}

/** Lát lạp xưởng xắt xéo: đỏ au, hạt mỡ trong, mép xém, bóng mỡ. */
function lapXuong(x, y, rot, seed, r = 17, k = 0.65) {
  const R = rng('lx' + seed), P = at(x, y, rot).all(blobPts(r, r * k, { seed: 'lx' + seed, n: 10, wob: 0.03 })), d = closed(P), I = inset(P, 1.3);
  let s = el(d, '#3A0D04', { opacity: 0.42, transform: 'translate(2.2 3.7)' });
  s += el(d, '#6E130B', { transform: 'translate(.9 2)' }) + el(d, rad([[0, '#F65D3E'], [0.5, '#DD3725'], [1, '#AB1E15']], [0.38, 0.34, 0.7]), { stroke: '#8E1C12', 'stroke-width': 1.5 });
  let fat = ''; const small = [];
  for (const [a, b] of scatter(inset(P, 3.2), 12, R, 4)) {
    const q = R.r(0.7, 2), z = poly(at(a, b, R.r(0, 180), q, q * R.r(0.6, 0.95)).all([[-1, -0.3], [0.2, -0.95], [1, 0.1], [-0.3, 0.85]]));
    if (q > 1.1) fat += z; else small.push([a, b, R.pm(0.8), R.pm(0.6)]);
  }
  s += line(fat, '#7A0F0A', 0.8, { fill: '#7A0F0A', opacity: 0.42, transform: 'translate(.5 .8)' }) + line(fat, '#FFE6D6', 0.8, { fill: '#FFE6D6' }) + dabs(small, '#FFB79F', 1.7);
  s += el(crescent(I, { dir: LO, w: 2.6 }), '#6A0C08', { opacity: 0.4 });
  return s + el(crescent(I, { w: 1.9, e: 1.1, cut: 0.3 }), '#FFF1E6', { opacity: 0.88 });
}

/** Chà bông: nhiều nhúm bông tơi, sợi mảnh xù, mỗi nhúm có sáng tối riêng. tufts: [dx, dy, r, số sợi] */
function chaBong(x, y, rot, tufts) {
  const R = rng('chabong'), t = at(x, y, rot), N = 9, shape = [];
  let s = '', hair = '';
  const fib = (px, py, b, L) => { const c = Math.cos(b), z = Math.sin(b), v = R.pm(L * 1.1); return arcTo([px - c * L, py - z * L], [px - z * v, py + c * v], [px + c * L, py + z * L]); };
  const tone = [['#B5752F', 1], ['#D39A49', 1], ['#F6D08A', 1], ['#FFEFC4', 1]];
  const covered = (i, p, q) => tufts.slice(i + 1).some(([dx, dy, r]) => { const [a, b] = t(dx, dy); return ((p - a) / r) ** 2 + ((q - b) / (r * 0.87)) ** 2 < 0.8; });
  let body2 = '';
  for (const [j, [dx, dy, r, n]] of tufts.entries()) {
    const [cx, cy] = t(dx, dy), C = ['', '', '', ''];
    shape.push(closed(at(cx, cy).all(blobPts(r, r * 0.86, { seed: 'nhum' + dx, n: 7, wob: 0.12 }))));
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, q = Math.sqrt(R()) * 1.04, ux = Math.cos(a) * q, uy = Math.sin(a) * q * 0.88, lit = ux * LIGHT[0] + uy * LIGHT[1] + R.pm(0.5) + 0.12, b = a + Math.PI / 2 + R.pm(1.5), L = R.r(1.6, 3.6);
      if (covered(j, cx + ux * r, cy + uy * r)) continue;
      C[lit > 0.46 ? 3 : lit > 0 ? 2 : lit > -0.45 ? 1 : 0] += fib(cx + ux * r, cy + uy * r, b, L);
    }
    for (let i = 0; i < N; i++) { const a = (i + R()) / N * TAU, hx = cx + Math.cos(a) * r * 1.03, hy = cy + Math.sin(a) * r * 0.92, f = fib(hx, hy, a + R.pm(1), R.r(1.8, 3.4)); if (!covered(j, hx, hy) && !tufts.slice(0, j).some(([p, q, e]) => { const [X, Y] = t(p, q); return Math.hypot(X - hx, Y - hy) < e * 0.8; })) hair += f; }
    body2 += elli(cx, cy, r, r * 0.87, rad([[0, '#F5D08C'], [0.62, '#E3AF64'], [1, '#C08440']]));
    C.forEach((d, i) => { if (i > 2) body2 += line(d, '#7A4616', 1.2, { opacity: 0.34, transform: 'translate(.5 .8)' }); body2 += line(d, ...tone[i]); });
  }
  s += el(shape.join(''), '#4A2A08', { opacity: 0.2, transform: 'translate(3.6 5.6)' }) + el(shape.join(''), '#4A2A08', { opacity: 0.34, transform: 'translate(1.8 3)' });
  return s + line(hair, '#DBA354', 0.9) + body2;
}

/** Nửa trứng cút: tròn đầy, lòng đỏ to bùi. */
function trungCut(x, y, r, rot, seed) {
  const u = r / 13, t = at(x, y, rot, u), P = t.all([[-13, 0], [-11.2, -6.8], [-5.4, -10.4], [1.6, -10.7], [8.2, -8.4], [12.6, -3.8], [13.4, 0.6], [12, 5], [7.6, 9], [1.4, 10.9], [-5.6, 10.3], [-11.2, 6.6]]);
  const Y = t.all(blobPts(7.1, 6.8, { seed: 'tc' + seed, n: 9, wob: 0.035 }).map(([a, b]) => [a - 0.6, b])), [yx, yy] = t(-0.6, 0), d = closed(P);
  let s = el(d, '#3A2A08', { opacity: 0.2, transform: 'translate(2.8 4.4)' }) + el(d, '#3A2A08', { opacity: 0.36, transform: 'translate(1.7 2.8)' });
  s += el(d, '#CDBB8E', { transform: 'translate(.7 1.5)' }) + el(d, lin(['#FFFFFF', '#FFFDF5', '#EADFC4'])) + el(crescent(P, { dir: LO, w: 2.4 * u, e: 0.4 }), '#C9B684', { opacity: 0.4 });
  s += line(closed(Y), '#D9A640', 1.6, { opacity: 0.5 }) + el(closed(Y), rad([[0, '#FFE571'], [0.55, '#FFC62B'], [1, '#EF9512']], [0.38, 0.34, 0.72]));
  s += dabs(scatter(inset(Y, 1.8), 6, rng('tc' + seed), 2.6), '#E08F12', 1, { opacity: 0.5 });
  return s + elli(yx - 2.6 * u, yy - 2.8 * u, 2.1 * u, 1.1 * u, '#FFFFFF', -38, { opacity: 0.9 }) + el(crescent(P, { w: 1.3, e: 1, cut: 0.35 }), '#FFFFFF');
}

/** Hành lá xắt khoanh: vòng xanh, ruột nhạt. */
function hanhLa(pts, w = 5) {
  const R = rng('hanhla'), G = [[], []];
  for (const [a, b] of pts) { const k = R() * TAU, L = R.r(0.2, 1.5); G[R.chance(0.6) ? 0 : 1].push([a, b, Math.cos(k) * L, Math.sin(k) * L]); }
  const all = [...G[0], ...G[1]];
  return dabs(all, '#22300A', w + 0.4, { opacity: 0.32, transform: 'translate(.8 1.4)' }) + dabs(G[0], '#259638', w) + dabs(G[1], '#5DBB36', w) +
    dabs(all, '#DDF6AC', w * 0.5) + dabs(all.map(([a, b, c, e]) => [a + c / 2 + 0.2, b + e / 2 + 0.3]), '#5BA53F', w * 0.2) + dabs(all.map(([a, b]) => [a - w * 0.3, b - w * 0.32]), '#F2FFD8', 0.9);
}

/** Mỡ hành rưới thành vệt bóng. */
function moHanh(P) {
  const d = closed(P), R = rng('mohanh');
  return el(d, '#5A4A05', { opacity: 0.2, transform: 'translate(.9 1.7)' }) + el(d, lin(['#EEF08A', '#CBD846', '#9DB22E']), { opacity: 0.58 }) +
    el(crescent(P, { w: 1.8, e: 1, cut: 0.2 }), '#FFFFE2', { opacity: 0.9 }) + dabs(scatter(inset(P, 2), 9, R, 6), '#FFFFF0', 1.2, { opacity: 0.85 });
}

/** Hành phi giòn: vòng cong vàng nâu. */
function hanhPhi(pts, size = 4.4) {
  const R = rng('hanhphi'), D = ['', ''];
  for (const [a, b] of pts) {
    const q = size * R.r(0.6, 1.1), st = R() * TAU, sw = R.r(2.2, 4.6), e = R.r(0.55, 0.9), p = (k) => [a + Math.cos(k) * q, b + Math.sin(k) * q * e], s0 = p(st), s1 = p(st + sw);
    D[R.chance(0.5) ? 1 : 0] += `M${nums(...s0)}a${nums(q, q * e)} 0 ${sw > Math.PI ? 1 : 0} 1 ${nums(s1[0] - s0[0], s1[1] - s0[1])}`;
  }
  return D.map((d, i) => line(d, '#3A1A08', 2.6, { opacity: 0.34, transform: 'translate(.8 1.5)' }) + line(d, ['#8E4712', '#A85A18'][i], 2.6) + line(d, ['#DE8C31', '#F8BA57'][i], 1.6) + line(d, '#FFEDB8', 0.5, { opacity: 0.85, transform: 'translate(-.3 -.4)' })).join('');
}

export default () => {
  const W = 98, H = 88;
  const dome = at(CX, CY).all(blobPts(RX, RY, { seed: 'xoi7', n: 18, wob: 0.035, rough: 0.6 }));

  const fan = [212, 194, 176, 158, 140, 122, 104].map((a, i) => { const r = i % 2 ? 48 : 51, j = i % 2 ? 4 : -4; return [CX - 1 + Math.cos(a * DEG) * r, CY + 1 + Math.sin(a * DEG) * r * 0.9, a + 8 + j, i + 3]; });
  const eggs = [[172, 118, 14.6, -14, 1], [161, 142, 15, 30, 2], [139, 158, 14.2, 64, 3]];
  const tufts = [[-27, 1, 12, 66], [-9, -14, 14, 84], [12, -17, 14, 84], [30, -8, 13, 74], [35, 7, 11, 52], [-15, 10, 13, 70], [20, 10, 14, 76], [3, 0, 16, 90]];
  const hide = [[145, 82, 37, 23], ...fan.map(([x, y]) => [x, y, 12.5, 11]), ...eggs.map(([x, y]) => [x, y, 12, 11]), [120, 121, 10, 6]];
  const oil = at(121, 122, 28).all([[-27, -4], [-18, -11], [-5, -9], [8, -13], [20, -9], [27, -1], [22, 7], [13, 8], [9, 15], [1, 11], [-8, 13], [-17, 7], [-29, 5]]);

  const art = [
    [7, 5, 3, 1, -1, -3].map((q) => `<rect x="${120 - W - q}" y="${117 - H - q}" width="${2 * (W + q)}" height="${2 * (H + q)}" rx="${q + 6}" fill="#0C3B22" opacity=".06" transform="translate(4 7) rotate(-6 120 117)"/>`),
    kraftTray(120, 117, W * 2, H * 2, { rot: -6, seed: 3 }).replace(/<path[^>]*#9C6632[^>]*>/, ''),
    laChuoi(121, 117, 38, 203, 100, 4),
    laChuoi(119, 118, -30, 201, 106, 9),
    upNep(dome, hide),
    fan.map((a) => lapXuong(...a)),
    moHanh(oil),
    chaBong(145, 82, 12, tufts),
    eggs.map((e) => trungCut(...e)),
    hanhPhi(scatter(at(103, 88, -34).all(blobPts(20, 10, { seed: 'hp', n: 10, wob: 0.12 })), 17, rng('hp'), 4.8)),
    hanhPhi([[128, 104], [137, 108], [151, 111], [143, 74], [164, 82]], 4),
    hanhLa([...scatter(inset(oil, 1.5), 25, rng('mohanh'), 5.1), [88, 112], [82, 136], [108, 153], [97, 127], [150, 134], [170, 128], [115, 60], [101, 70], [158, 160]], 4.7),
  ].flat(9).join('');
  // nét tròn đầu khai báo một lần cho nhẹ file; thu nhẹ để bóng không chạm mép khung
  const cap = ' stroke-linecap="round" stroke-linejoin="round"';
  return svg(`<g fill="none"${cap} transform="translate(4.6 3.6) scale(.96)">${art.replaceAll(cap, '').replaceAll(' fill="none"', '')}</g>`);
};
