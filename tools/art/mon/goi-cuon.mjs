// Gỏi cuốn tôm thịt: ba cuốn bánh tráng trong nằm chéo trên dĩa men, chén tương đậu phộng.
// Tôm, thịt, bún, xà lách trong nhân vẽ một lần rồi dùng lại bằng <use> cho nhẹ file.
import {
  svg, plate, sauceBowl, bowlShade, lettuce, leaf, peanuts, chilliSlice, acrossGrad,
  rng, at, closed, open, tube, along, lin, linU, rad, circ, clip, el, line, dabs, crescent, inset, lerp, num, LIGHT,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const A = -37; // hướng nằm của các cuốn
const use = (id, x, y, r = 0, s = 1) => `<use href="#${id}" transform="translate(${num(x)} ${num(y)})${r ? ` rotate(${num(r)})` : ''}${s !== 1 ? ` scale(${s})` : ''}"/>`;
const def = (id, content) => `<g id="${id}">${content}</g>`;

/** Nửa con tôm luộc chẻ dọc quanh gốc: lưng cong tròn, khoang đỏ cam, bụng trắng hồng. */
function halfShrimp(rot, k = 0) {
  const all = at(0, 0, rot, 0.92).all;
  const mid = along([[-7.6, 10 + k], [-10.8, 2], [-7.4, -5.6], [0.6, -8], [8.4, -5], [11.8, 1.6 - k], [9.4, 8]], 9);
  const wid = (u) => lerp(8.6, 3.2, u ** 1.25) * (u < 0.08 ? 0.84 : 1);
  const P = all(tube(mid, wid)), d = closed(P);
  const nrm = (i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(8, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l, dx / l, dy / l]; };
  let band = '', gap = '';
  for (const i of [0.9, 2.2, 3.5, 4.8, 6.1, 7.2]) {
    const j = Math.floor(i), p = [0, 1].map((q) => lerp(mid[j][q], mid[j + 1][q], i - j)), [nx, ny, fx, fy] = nrm(Math.round(i)), w = wid(i / 8) * 1.05;
    const seg = (o) => open(all([[p[0] + nx * w * 0.7 + fx * o, p[1] + ny * w * 0.7 + fy * o], [p[0] + fx * (o + 1.6), p[1] + fy * (o + 1.6)], [p[0] - nx * w + fx * o, p[1] - ny * w + fy * o]]));
    band += seg(0); gap += seg(-2.2);
  }
  const belly = all(tube(mid.map((p, i) => { const [nx, ny] = nrm(i), w = wid(i / 8) * 0.8; return [p[0] + nx * w, p[1] + ny * w]; }), (u) => lerp(3, 1, u), { cap: false }));
  const tail = all([[8, 7], [5, 12], [6, 15], [9.6, 13.4], [13.6, 15], [13.6, 10.6], [12, 7]]);
  return el(d, '#6E2A10', { opacity: 0.32, transform: 'translate(1 1.7)' }) + el(closed(tail, 0.12), '#E8481E') +
    el(d, lin(['#FFB08C', '#FF7B49', '#EC4E21'])) +
    clip(d, el(closed(belly), '#FFE9DC', { opacity: 0.92 }) + line(band, '#E23A14', 2.8, { opacity: 0.8 }) + line(gap, '#FFF4EC', 1.3, { opacity: 0.9 })) +
    el(crescent(P, { w: 1.9, e: 0.9, cut: 0.35 }), '#FFFFFF', { opacity: 0.6 });
}

/** Lát ba chỉ luộc dài: bì vàng nâu, mỡ trắng, nạc hồng. */
function porkStrip(rot) {
  const t = at(0, 0, rot), P = t.all([[-23, -3], [-20, -7], [-8, -7.6], [6, -7], [19, -7.4], [23, -3.4], [23.4, 3], [19, 7], [5, 6.6], [-9, 7.4], [-20, 6.6], [-23.4, 2]]), d = closed(P);
  const b = (q, z) => open(t.all([[-26, q], [-9, q + z], [8, q - z], [26, q + z * 0.4]]));
  return el(d, '#5A2410', { opacity: 0.3, transform: 'translate(1 1.7)' }) + el(d, lin(['#EDA488', '#DB8163', '#BF6345'])) +
    clip(d, line(b(1.6, 0.8), '#FFF3E4', 2.7) + line(b(-3.4, -0.9), '#FFF3E4', 1.6, { opacity: 0.85 }) + line(b(-0.8, 0.6), '#A84A32', 0.9, { opacity: 0.5 }) + line(b(6.4, 0.3), '#BE7430', 2.8));
}

/** Bún và xà lách chạy dọc trong cuốn, dài hơn cuốn để trượt lệch cho mỗi cuốn một khác. */
function filling(rot, h, b) {
  const R = rng('gc-nhan'), t = at(0, 0, rot), H = h + 12;
  let n = '', v = '';
  for (let i = 0; i < 8; i++) { const q = lerp(-b * 0.5, b * 0.96, i / 7); n += open(t.all([[-H, q + R.pm(1.6)], [-h * 0.4, q + R.pm(2.4)], [h * 0.25, q + R.pm(2.4)], [H, q + R.pm(1.6)]])); }
  const g = [[-H, -b * 1.2]];
  for (let i = 0; i <= 13; i++) g.push([lerp(-H, H, i / 13), -b * 0.3 + (i % 2 ? 2 : -2) + R.pm(1.4)]);
  for (let i = 0; i < 9; i++) { const q = lerp(-h, h, i / 8); v += open(t.all([[q, -b], [q + 3 + R.pm(2), -b * 0.68], [q + 7 + R.pm(2), -b * 0.38]])); }
  return line(n, '#C2B486', 3.7) + line(n, '#FFFDF2', 2.5) +
    el(closed(t.all([...g, [H, -b * 1.2]])), acrossGrad(...t(0, -b * 0.66), rot, b * 0.5, ['#86D544', '#349B35'])) + line(v, '#DDF9A4', 1.2, { opacity: 0.85 });
}

/** Cọng hẹ. */
const chives = (d, w) => line(d, '#1D6B2C', w + 0.9) + line(d, '#3FA83A', w) + line(d, '#B9EC72', w * 0.34, { opacity: 0.9, transform: 'translate(-.5 -.5)' });

/** Một cuốn. tom: [[dọc, ngang, xoay°, kiểu]]; thit: [[dọc, ngang, xoay°]]; he: [[ngang, dài ló ra, độ cong]]; la: [[dọc, ngang, hướng°]] húng trong nhân. */
function roll(x, y, { rot = A, h = 60, b = 20, seed = 1, slide = 0, tom, thit, he, la }) {
  const R = rng('gc' + seed), t = at(x, y, rot), dr = rot - A;
  const P = t.all([[-h + 1, -b * 0.76], [-h * 0.8, -b * 0.98], [-h * 0.25, -b], [h * 0.35, -b * 1.02], [h * 0.86, -b * 0.95], [h + 0.6, -b * 0.7], [h + 2, -b * 0.25], [h, b * 0.15], [h + 1.6, b * 0.52], [h - 1, b * 0.84], [h * 0.8, b], [h * 0.2, b * 1.02], [-h * 0.4, b], [-h * 0.84, b * 0.95], [-h - 0.8, b * 0.64], [-h - 4, 0]].map(([p, q]) => [p + R.pm(0.7), q + R.pm(0.7)])), d = closed(P);

  // xà lách và hẹ ló ra đầu cuốn
  const F = [];
  for (let i = 0; i <= 8; i++) F.push([h + 2 + (7 + (i % 2 ? 2.4 : -0.8)) * Math.sin(Math.PI * (0.1 + 0.1 * i)) ** 0.6, lerp(-b * 0.9, b * 0.36, i / 8)]);
  const fd = closed(t.all([[h - 6, -b * 0.7], ...F, [h - 6, b * 0.3]]));
  let s = el(fd, '#12401F', { opacity: 0.3, transform: 'translate(1.8 3)' }) + el(fd, lin(['#BDEC6C', '#6CC043', '#2F9440'])) + line(open(t.all(F.slice(1, 8).map(([p, q]) => [p - 2.4, q]))), '#EDFCBC', 1, { opacity: 0.85 });
  const stalk = he.map(([q, len, bend]) => open(t.all([[h - 4, q], [h + len * 0.5, q + bend * 0.3], [h + len, q + bend]]))).join('');
  s += line(stalk, '#12401F', 3.6, { opacity: 0.28, transform: 'translate(1.6 3)' }) + chives(stalk, 2.9);

  s += el(d, '#0F3A1E', { opacity: 0.16, transform: 'translate(4.4 7)' }) + el(d, '#0F3A1E', { opacity: 0.32, transform: 'translate(2 3.4)' }) + el(d, '#F2EEDC');

  // nhân nhìn xuyên bánh tráng
  let f = use('gcN', ...t(slide, 0), dr);
  for (const [p, q, r] of la) f += use('gcM', ...t(p, q), r, 0.8);
  f += chives(he.map(([q], i) => open(t.all([[-h * 0.7 + i * 6, b * (0.86 - i * 0.1)], [h * 0.2, b * (0.9 - i * 0.1)], [h * 0.8, q + 1], [h, q]]))).join(''), 2.4);
  for (const [p, q, r] of thit) f += use('gcP', ...t(p, q), dr + r);
  for (const [p, q, r, k] of tom) f += use(k ? 'gcU' : 'gcT', ...t(p, q), dr + r);

  // lớp bánh tráng: đục ở hai mép và hai đầu, mép dán chạy chéo
  f += el(d, acrossGrad(x, y, rot, b, [[0, '#FFFFFF', 0.55], [0.17, '#FFFFFF', 0.16], [0.55, '#FFFFFF', 0.05], [0.82, '#F6FAEC', 0.2], [1, '#D9E6CC', 0.62]]));
  f += el(d, linU([[0, '#FFFFFF', 0.88], [0.09, '#FDFEF8', 0.58], [0.19, '#FFFFFF', 0.06], [0.9, '#FFFFFF', 0.03], [1, '#FFFFFF', 0.6]], ...t(-h, 0), ...t(h, 0)));
  const seam = t.all([[-h - 2, b * 0.3], [-h * 0.4, b * 0.58 + R.pm(1.4)], [h * 0.3, b * 0.5 + R.pm(1.4)], [h + 4, b * 0.68]]), sd = open(seam);
  f += line(sd, '#5F8048', 1.1, { opacity: 0.32, transform: 'translate(.5 1)' }) + line(sd, '#FFFFFF', 1.1, { opacity: 0.9 });
  let pl = '';
  for (const q of [-0.5, -0.05, 0.42]) pl += open(t.all([[-h - 3, q * b * 0.6], [-h * 0.88, q * b * 0.96], [-h * R.r(0.66, 0.76), q * b * 1.2 + R.pm(1.4)]]));
  f += line(pl, '#6F8F5C', 1.3, { opacity: 0.36, transform: 'translate(.7 1.1)' }) + line(pl, '#FFFFFF', 1.2, { opacity: 0.95 });
  s += clip(d, f);

  // mép tối, viền sáng, vệt bóng ướt
  s += el(crescent(P, { dir: LO, w: 4.4 }), '#4E7A3A', { opacity: 0.3 }) + line(d, '#FFFFFF', 1, { opacity: 0.85 });
  const gl = (p, q, z) => open(t.all([[p, z], [(p + q) / 2, z - 0.8], [q, z]]));
  s += line(gl(-h * 0.76, -h * 0.14, -b * 0.7) + gl(-h * 0.01, h * 0.09, -b * 0.7) + gl(h * 0.36, h * 0.82, -b * 0.71), '#FFFFFF', 2.7, { opacity: 0.94 });
  return s;
}

/** Chén tương đậu phộng: tương nâu sánh, đậu rang giã và ớt lát. */
function peanutDip(x, y, r) {
  const ri = r * 0.79;
  return sauceBowl(x, y, r, { kind: 'soy' }) + circ(x + 0.2, y + 0.3, ri, rad(['#C4742F', '#9A4C1C', '#5E270C'], [0.42, 0.6, 0.72])) + bowlShade(x, y, ri, { o: 0.5 }) +
    line(open(at(x, y).all([[-17.4, -5.6], [-14.6, -11], [-9.6, -15.4]])), '#FFE3C0', 1.8, { opacity: 0.8 }) +
    peanuts(x + 1, y + 2, { rx: 11, ry: 8.5, n: 12, seed: 's1', size: 3.7, gap: 4.1 }) +
    chilliSlice(x - 6, y - 7, { r: 4.8, rot: -30, seed: 'gc1' });
}

// vùng cắt trùng hình đã khai báo thì trỏ lại hình đó
const slim = (s) => s.replace(/(<clipPath id="\w+">)<path d="([^"]+)"\/>/g, (m, a, d) => { const k = s.match(new RegExp('<path id="(\\w+)" d="' + d.replace(/[.\-]/g, '\\$&') + '"/>')); return k ? `${a}<use href="#${k[1]}"/>` : m; });

export default () => slim(svg([
  '<defs>' + def('gcT', halfShrimp(A)) + def('gcU', halfShrimp(A - 7, 1.4)) + def('gcP', porkStrip(A)) + def('gcN', filling(A, 60, 20)) + def('gcM', leaf(0, 0, { rot: 100, len: 27, w: 17, seed: 'gcm', kind: 'mint' })) + '</defs>',
  plate(120, 118, 104, { kind: 'enamel' }),
  lettuce(66, 146, { rot: 128, w: 84, h: 62, seed: 'gc1' }),
  lettuce(152, 74, { rot: -52, w: 82, h: 58, seed: 'gc2' }),
  use('gcM', 79, 173, 52, 0.95), use('gcM', 80, 174, -46, 0.9), use('gcM', 79, 174, 4, 1.06),
  // vẽ từ dưới lên để cuốn trên đổ bóng xuống cuốn dưới
  roll(124, 134, { rot: A + 2, seed: 3, h: 58, slide: 5, tom: [[-33, -4, -6], [1, -5, 6, 1], [34, -4, -2]], thit: [[-19, 8.5, 2], [21, 9.5, -3]], he: [[9, 17, -4], [13, 13, 2]], la: [[12, -8, -76]] }),
  roll(103, 101, { rot: A - 1, seed: 2, h: 61, slide: -7, tom: [[-33, -5, 4, 1], [1, -4, -4], [36, -5, 5]], thit: [[-16, 9.5, -3], [25, 8.5, 3]], he: [[5, 24, -6], [9, 27, 0], [13, 18, 4]], la: [[-22, -7, -80], [13, -9, -70]] }),
  roll(81, 69, { rot: A + 1, seed: 1, h: 58, tom: [[-32, -4, -3], [2, -5, 5], [35, -4, -5, 1]], thit: [[-18, 8.5, 3], [22, 9.5, -2]], he: [[8, 21, -4], [13, 16, 2]], la: [[-21, -8, -72]] }),
  peanutDip(169, 168, 31),
], { shadow: { cx: 120, cy: 118, r: 104 } }));
