// Bún thịt nướng chả giò: tô xanh nhạt, bún trắng, thịt nướng sả xếp quạt, chả giò cắt đôi, đồ chua, đậu phộng.
import {
  svg, rng, at, blobPts, closed, open, poly, lin, rad, clip, el, elli, line, dabs, g, inset, scatter, num, TAU,
  roundShadow, bowl, bowlShade, sauceBowl, acrossGrad,
} from '../kit.mjs';

const LEAF_SH = '#16300A', MEAT_SH = '#2F1004';
/** Làm tròn hạt trang trí cho file nhẹ. */
const ir = (l) => l.map((p) => p.map((v) => Math.round(v)));
const shift = (x, y) => ({ transform: `translate(${num(x)} ${num(y)})` });
/** Khối nhẹ: bóng, thân, hoạ tiết, mép tối dưới-phải và mép sáng trên-trái đều dùng lại cùng một đường viền. */
function khoi(P, { fill, tex = '', lo, loW = 6, loO = 0.45, hi, hiW = 2, hiE = 2, hiO = 0.8, sh = 0.42, shC = MEAT_SH, shD = [1.9, 3.3], k }) {
  const d = closed(P, k);
  return el(d, shC, { opacity: sh * 0.45, ...shift(shD[0] * 1.9, shD[1] * 1.9) }) + el(d, shC, { opacity: sh, ...shift(...shD) }) + el(d, fill) +
    clip(d, tex + (lo ? line(d, lo, loW, { opacity: loO, ...shift(-1.2, -1.7) }) : '') + (hi ? line(d, hi, hiW, { opacity: hiO, ...shift(hiE * 0.62, hiE * 0.8) }) : ''));
}

const TONE = [['#F9A84E', '#D9661F', '#94340B'], ['#F39A42', '#C9561A', '#822A09'], ['#FFB55C', '#E07427', '#9E3C0E']];
/** Lát thịt nạc vai ướp sả nướng than: mép quăn xém, vân mỡ, vệt vỉ, bóng mật. */
function thitNuong(x, y, { rot = 0, seed = 1, w = 50, h = 27, bend = 3, bars = [-0.24, 0.12] } = {}) {
  const R = rng('tn' + seed), t = at(x, y, rot);
  const f = (a, b) => [a, b + bend * ((2 * a) / w) ** 2];
  const P = t.all(blobPts(w / 2, h / 2, { seed: 'tn' + seed, n: 12, wob: 0.13, rough: 0.9, sq: 2.6 }).map((p) => f(...p))), d = closed(P), I = inset(P, 4.4);
  const row = (k, amp) => open(t.all([-0.56, -0.2, 0.16, 0.56].map((u) => f(u * w, h * k + R.pm(amp)))));
  // mép xém, vân mỡ
  let tex = line(d, '#5A1C05', 6, { opacity: 0.42 }) + line(d, '#2C0C03', 2.2, { opacity: 0.5 }) + line(row(-0.17, 2.2), '#FFD084', 3.8, { opacity: 0.6 }) + line(row(0.21, 2.2), '#FFBE6A', 2.2, { opacity: 0.55 });
  // vệt vỉ nướng
  const bd = bars.map((u) => { const q = u * w + R.pm(2); return open(t.all([f(q - 5, h * 0.6), f(q - 1 + R.pm(1), 0), f(q + 5, -h * 0.6)])); }).join('');
  tex += line(bd, '#FFC06A', 2.4, { opacity: 0.55, ...shift(-1.8, -1) }) + line(bd, '#4A1605', 3.4, { opacity: 0.45 }) + line(bd, '#2C0C03', 1.7, { opacity: 0.65 });
  // sả băm và hạt cháy
  const bits = scatter(I, 14, R, 4);
  tex += dabs(ir(bits.slice(0, 8).map(([a, b]) => [a, b, R.pm(2), R.pm(1.6)])), '#FFEBA6', 1.5) + dabs(ir(bits.slice(8)), '#2F0D02', 1.8, { opacity: 0.6 });
  tex += line([[f(-w * 0.35, -h * 0.25), f(-w * 0.22, -h * 0.33), f(-w * 0.07, -h * 0.31)], [f(w * 0.14, -h * 0.26), f(w * 0.24, -h * 0.23)]].map((q) => open(t.all(q))).join(''), '#FFF8E2', 2.1, { opacity: 0.92 });
  return khoi(P, { fill: lin(TONE[seed % 3]), tex, lo: '#3B1003', hi: '#FFE0A0', hiW: 1.7, hiE: 2.4, hiO: 0.75 });
}

/** Nửa cuốn chả giò cắt xéo: mặt cắt (nhân thịt, miến, mộc nhĩ, cà rốt) quay về phía rot. */
function nuaChaGio(x, y, { rot = 0, seed = 1, len = 38, w = 24, face = 9 } = {}) {
  const R = rng('cg' + seed), t = at(x, y, rot), h = len / 2, b = w / 2;
  const P = t.all([[-h - 1, -b * 0.35], [-h + 1.4, -b * 0.84], [-h * 0.4, -b * 1.03], [h * 0.5, -b * 0.99], [h, -b], [h + face * 0.8, 0], [h, b], [h * 0.4, b * 1.02], [-h * 0.4, b * 0.99], [-h + 1.4, b * 0.84], [-h - 1, b * 0.35]].map(([p, q]) => [p + R.pm(0.5), q + R.pm(0.5)]));
  const wrap = [-0.8, -0.02].map((k) => open(t.all([[h * k - 8, b * 1.1], [h * k + 2, b * 0.1], [h * k + 11, -b * 1.1]]))).join('');
  const bl = ir(scatter(P, 18, R, 3.8)), big = bl.slice(0, 11);
  const tex = line(wrap, '#8A4A0C', 1.3, { opacity: 0.45 }) + line(wrap, '#FFE9A6', 1.2, { opacity: 0.6, ...shift(-1.2, -0.9) }) + dabs(big, '#A6560E', 2.8, { opacity: 0.45 }) + dabs(big, '#FFEDB4', 1.8, shift(-0.6, -0.7)) + dabs(bl.slice(11), '#8E430A', 1.5, { opacity: 0.5 });
  let o = khoi(P, { fill: acrossGrad(x, y, rot, b, [[0, '#FFDF80'], [0.35, '#F7AF3C'], [0.75, '#D47C1A'], [1, '#97490B']]), tex, lo: '#6B2C04', loO: 0.32, hi: '#FFF9DC', hiW: 1.8, hiE: 3.2 });
  // mặt cắt
  const F = t.all(blobPts(face, b * 1.02, { seed: 'fc' + seed, n: 9, wob: 0.03 }).map(([p, q]) => [p + h - 0.5, q])), I = closed(inset(F, 2));
  const q = scatter(inset(F, 3.6), 20, R, 2.9), seg = (l, k) => l.map(([a, c]) => [a, c, R.pm(k), R.pm(k)]);
  o += el(closed(F), lin(['#FFEBA4', '#F5AC38', '#B26012'])) + el(I, lin(['#E0A46C', '#BE7C49', '#935226']), { stroke: '#6E3210', 'stroke-width': 0.8 });
  return o + dabs(seg(q.slice(0, 7), 2.4), '#FFF6E0', 2) + dabs(seg(q.slice(7, 11), 1.6), '#FF861C', 2.7) + dabs(seg(q.slice(11, 15), 1.8), '#3B1D14', 2.1) + dabs(q.slice(15, 18), '#62BE3E', 2.2) + dabs(q.slice(18), '#8A4A22', 1.8);
}

/** Lá xà lách quăn, cuống ở gốc (x,y), ngọn hướng rot. */
function xaLach(x, y, { rot = 0, len = 62, w = 50, seed = 1 } = {}) {
  const R = rng('xl' + seed), t = at(x, y, rot), L = [], N = 20;
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU, c = Math.cos(a), k = c < -0.8 ? 0.9 : 1 + (i % 2 ? 0.07 : -0.07) + R.pm(0.03); L.push([len * (0.5 + 0.5 * c * k), (w / 2) * Math.sin(a) * k * (0.8 + 0.2 * c)]); }
  const P = t.all(L), d = closed(P); let v = '';
  for (const u of [0.4, 0.6]) for (const k of [-1, 1]) v += open(t.all([[u * len, 0], [(u + 0.12) * len, k * w * 0.17], [(u + 0.2) * len, k * w * 0.36]]));
  const tex = line(d, '#3FA23C', 8, { opacity: 0.35 }) + line(d, '#2F9440', 3, { opacity: 0.5 }) + line(v, '#3D9440', 1.6, { opacity: 0.4, ...shift(0.9, 1.2) }) + line(v, '#F1FFC8', 1.5, { opacity: 0.85 }) + line(open(t.all([[0, 0], [len * 0.45, 1], [len * 0.9, 0]])), '#F6FFDC', 3.4);
  return khoi(P, { fill: lin(['#D6F492', '#9ADB58', '#4FAE42']), tex, sh: 0.32, shC: LEAF_SH, shD: [1.6, 3], hi: '#F6FFD6', hiW: 1.5, hiE: 1.4 });
}
/** Lá thơm nhỏ; tia: tía tô tím. */
function laThom(x, y, { rot = 0, len = 27, w = 16, tia = false, seed = 1 } = {}) {
  const R = rng('la' + seed), t = at(x, y, rot), b = w / 2, up = [], dn = [];
  for (let i = 1; i < 7; i++) { const u = i / 7, q = b * Math.sin(Math.PI * u ** 0.78) ** 0.85 + (i % 2 ? 0.7 : -0.5); up.push([u * len, -q + R.pm(0.3)]); dn.unshift([u * len, q + R.pm(0.3)]); }
  let v = '';
  for (const u of [0.22, 0.44, 0.64]) for (const k of [-1, 1]) v += poly(t.all([[u * len, 0], [(u + 0.16) * len, k * b * 0.62]]), false);
  const c = tia ? [['#C77BAE', '#8A3F7C', '#4A1D49'], '#F0C4E2'] : [['#8FD94E', '#36A03E', '#15652F'], '#DDF8A4'];
  return khoi(t.all([[0, 0], ...up, [len, 0], ...dn]), { fill: lin(c[0]), tex: line(v, c[1], 0.8, { opacity: 0.65 }) + line(poly(t.all([[-2, 0], [len * 0.92, 0]]), false), c[1], 1.2, { opacity: 0.9 }), sh: 0.36, shC: LEAF_SH, shD: [1.3, 2.4], hi: '#FFFFFF', hiW: 1.2, hiE: 1.3, hiO: 0.4 });
}
/** Thanh dưa leo cắt dọc, còn vỏ một bên. */
function duaLeo(x, y, { rot = 0, len = 52, w = 11 } = {}) {
  const t = at(x, y, rot), d = open(t.all([[-len / 2, 0], [0, -1], [len / 2, 0.6]])), sd = open(t.all([[-len / 2 + 3, -0.5], [0, -1.5], [len / 2 - 3, 0]])), c = { 'stroke-linecap': 'butt' };
  return line(d, LEAF_SH, w, { opacity: 0.35, ...shift(1.8, 3), ...c }) + line(d, '#1F7F34', w, c) + line(d, '#4DB043', w - 1, { ...c, ...shift(-0.7, -0.2) }) + line(d, '#C9EE98', w - 2.6, { ...c, ...shift(-1.4, -0.5) }) + line(d, '#EBFBC8', w * 0.45, { ...c, ...shift(-2.4, -0.8) }) + line(sd, '#A5D672', 2.2, { 'stroke-dasharray': '1 5' }) + line(sd, '#FFFFEC', 1.5, { 'stroke-dasharray': '1 5' });
}
/** Đồ chua bào sợi, nhiều lớp rối. */
function doChua(x, y, { rx = 26, ry = 20, rot = 0, seed = 1, n = 27 } = {}) {
  const R = rng('dc' + seed), t = at(x, y, rot), col = ['#FF8A1C', '#FFFFFF', '#FFA63A', '#F4F7E2', '#F97812'], z = t(0, 0);
  const b0 = closed(t.all(blobPts(rx * 0.7, ry * 0.7, { seed: 'dc' + seed, n: 9, wob: 0.1 })));
  let s = el(b0, MEAT_SH, { opacity: 0.36, ...shift(2, 3.4) }) + el(b0, '#D8741A');
  const rel = (a, b) => { const p = t(a, b); return `${num(p[0] - z[0])} ${num(p[1] - z[1])}`; };
  for (let k = 0; k < 3; k++) {
    const d = col.map(() => '');
    for (let i = 0; i < n / 3; i++) {
      const a = R() * TAU, q = Math.sqrt(R()) * 0.66, b = R.pm(1.1), L = R.r(15, 26), c = Math.cos(b), e = Math.sin(b), p = t(Math.cos(a) * rx * q - (c * L) / 2, Math.sin(a) * ry * q - (e * L) / 2), m = R.pm(8);
      d[i % 5] += `M${num(p[0])} ${num(p[1])}q${rel((c * L) / 2 - e * m, (e * L) / 2 + c * m)} ${rel(c * L, e * L)}`;
    }
    s += d.map((q) => line(q, '#7A3608', 3.4, { opacity: 0.4, ...shift(0.8, 1.4) })).join('') + d.map((q, i) => line(q, col[i], 2.9)).join('') + line(d[0] + d[2], '#FFD9A0', 0.7, shift(-0.6, -0.6));
  }
  return s;
}
/** Hành lá xắt khoanh: các chấm tròn lồng nhau. */
function hanhLa(list) {
  const l = ir(list), a = l.filter((_, i) => i % 3), b = l.filter((_, i) => i % 3 === 0);
  return dabs(l, '#1E1A04', 6, { opacity: 0.4, ...shift(0.8, 1.5) }) + dabs(a, '#2E9E3C', 6) + dabs(b, '#6CC63E', 5.6) + dabs(l, '#DFF7AC', 3.1) + dabs(l, '#4C9A35', 1.4, shift(0.2, 0.2)) + dabs(l, '#F2FFD4', 1, shift(-1.7, -1.7));
}
/** Đậu phộng rang giã dập. */
function dauPhong(list, R) {
  const T = ['', '', '']; const hi = [];
  list.forEach(([x, y], i) => {
    const q = R.r(2.5, 3.9), t = at(x, y, R.r(0, 360), q);
    T[i % 4 === 3 ? 2 : i % 2] += poly(t.all(i % 3 ? [[-1, -0.3], [-0.2, -0.9], [0.9, -0.5], [0.8, 0.5], [-0.2, 0.8]] : [[-1.3, 0], [-0.6, -0.78], [0.7, -0.66], [1.35, 0.1], [0.5, 0.74], [-0.8, 0.66]]));
    hi.push([x - q * 0.35, y - q * 0.45, 1, 0]);
  });
  const j = { 'stroke-linejoin': 'round' };
  return T.map((d) => el(d, MEAT_SH, { opacity: 0.45, stroke: MEAT_SH, 'stroke-width': 1.8, ...j, ...shift(1, 1.9) })).join('') + T.map((d, i) => el(d, '#9C5A1E', { stroke: '#9C5A1E', 'stroke-width': 1.7, ...j }) + el(d, ['#FAD998', '#F0C272', '#D59048'][i], { stroke: ['#FAD998', '#F0C272', '#D59048'][i], 'stroke-width': 0.7, ...j, ...shift(-0.4, -0.5) })).join('') + dabs(hi, '#FFFBEA', 1.2);
}
/** Khoanh ớt đỏ. */
const ot = (x, y, r, rot) => elli(x + 1, y + 1.8, r, r * 0.7, MEAT_SH, rot, { opacity: 0.35 }) + elli(x, y, r, r * 0.72, '#B8170B', rot) + elli(x - 0.4, y - 0.5, r * 0.88, r * 0.6, '#F2452A', rot) + elli(x, y, r * 0.6, r * 0.38, '#FFC9A2', rot) + dabs([[x - r * 0.2, y], [x + r * 0.24, y + 0.3]], '#FFF8DC', r * 0.24);

const CX = 113, CY = 111, RB = 97, RI = 86;
/** Một lớp bún gồm nhiều lọn [số sợi, ...điểm dẫn]; các lọn cùng lớp dùng chung nét vẽ. */
function lopBun(list, seed) {
  const R = rng('bun' + seed), w = 3; let d = '';
  for (const [k, ...G] of list) for (let i = 0; i < k; i++) {
    const o = (i - (k - 1) / 2) * (w + 0.4);
    d += open(G.map((p, j) => {
      const a = G[Math.max(0, j - 1)], b = G[Math.min(G.length - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), q = o + R.pm(0.5);
      return [p[0] - (dy / l) * q, p[1] + (dx / l) * q];
    }));
  }
  return line(d, '#8C7A44', w + 1.6, { opacity: 0.3, ...shift(1.2, 2.2) }) + line(d, '#C4B588', w + 0.9) + line(d, '#EFE7D0', w) + line(d, '#FFFEF8', w * 0.66, shift(-0.4, -0.5));
}
const lai = (id, deg, from, to) => `<use href="#${id}" transform="translate(${num(to[0])} ${num(to[1])}) rotate(${deg}) translate(${num(-from[0])} ${num(-from[1])})"/>`;

export default () => {
  const R = rng('btn');
  const mon = [
    bowl(CX, CY, RB, { kind: 'green' }),
    clip(`M${CX - RI} ${CY}a86 86 0 1 0 172 0a86 86 0 1 0-172 0z`, [
      // bún phủ kín lòng tô
      elli(CX + 3, CY + 12, 90, 82, rad([[0, '#FFFDF2'], [0.75, '#F1E9D0'], [1, '#D3C69A']], [0.5, 0.5, 0.5])),
      lopBun([[7, [22, 116], [42, 162], [84, 192], [140, 192]], [6, [50, 146], [78, 168], [112, 172], [150, 164]]], 1),
      lopBun([[7, [206, 96], [197, 144], [168, 176], [138, 189]], [5, [62, 90], [60, 124], [76, 150], [112, 164]]], 2),
      lopBun([[7, [138, 58], [162, 86], [168, 122], [148, 152], [104, 160]]], 3),
      lopBun([[6, [80, 206], [79, 174], [101, 153], [129, 160], [139, 182], [132, 206]], [5, [156, 200], [154, 170], [172, 150], [204, 154]]], 4),
      bowlShade(CX, CY, 88, { o: 0.24, color: '#2E4A12' }),
    ].join('')),
    // rau lót
    xaLach(94, 92, { rot: 226, len: 88, w: 58, seed: 4 }),
    xaLach(112, 80, { rot: 266, len: 72, w: 62, seed: 2 }),
    // dưa leo, đồ chua
    duaLeo(38, 97, { rot: -72, len: 50 }),
    duaLeo(48, 105, { rot: -80, len: 54 }),
    duaLeo(59, 101, { rot: -64, len: 54 }),
    doChua(56, 146, { rx: 29, ry: 23, rot: 44, seed: 3, n: 36 }),
    // chả giò cắt đôi
    g(nuaChaGio(143, 48, { rot: 110, seed: 1 }), { id: 'btn-c1' }),
    g(nuaChaGio(168, 60, { rot: 123, seed: 2 }), { id: 'btn-c2' }),
    lai('btn-c1', 26, [143, 48], [184, 84]),
    lai('btn-c2', 27, [168, 60], [188, 113]),
    // rau thơm
    laThom(84, 66, { rot: 196, tia: true, len: 33, w: 21, seed: 1 }),
    g(laThom(94, 62, { rot: 236, len: 31, w: 19, seed: 2 }), { id: 'btn-l' }),
    lai('btn-l', 48, [94, 62], [101, 64]),
    // thịt nướng
    g(thitNuong(83, 82, { rot: -40, seed: 1, w: 52, h: 29 }), { id: 'btn-t1' }),
    thitNuong(115, 84, { rot: -18, seed: 2, w: 54, h: 30, bars: [-0.3, 0.02, 0.3] }),
    thitNuong(88, 109, { rot: -34, seed: 3, w: 54, h: 30, bars: [-0.1, 0.24] }),
    lai('btn-t1', 44, [83, 82], [139, 106]),
    thitNuong(112, 118, { rot: -24, seed: 5, w: 58, h: 32, bars: [-0.28, 0.04, 0.33] }),
    thitNuong(144, 134, { rot: 12, seed: 6, w: 52, h: 30, bars: [-0.05, 0.28] }),
    // mỡ hành, đậu phộng, ớt
    hanhLa(scatter(at(116, 108, -14).all([[-36, -10], [0, -18], [34, -8], [36, 10], [4, 18], [-32, 12]]), 17, R, 7)),
    dauPhong(scatter(at(112, 120).all([[-34, -20], [0, -34], [40, -20], [48, 14], [30, 46], [-10, 48], [-34, 26]]), 17, R, 11), R),
    ot(79, 160, 5.6, 20),
    ot(126, 167, 5.2, -30),
    sauceBowl(193, 191, 28, { kind: 'nuocmam', dish: 'white', seed: 2 }),
  ].join('');
  // đầu nét tròn khai một lần ở nhóm ngoài cho file nhẹ
  const net = ' stroke-linecap="round" stroke-linejoin="round"';
  return svg([`<g fill="none"${net}>${mon.replaceAll(net, '').replaceAll(' fill="none"', '')}</g>`], { shadow: roundShadow(CX, CY, RB) });
};
