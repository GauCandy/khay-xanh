// Cơm chiên Dương Châu: dĩa cơm rang vàng tơi, tôm, lạp xưởng, trứng, cà rốt hạt lựu, đậu Hà Lan, hành lá.
import {
  svg, plate, rng, at, blobPts, closed as closedC, open as openC, poly, inset, crescent as crescentC, clip, body, el, line, circ, dabs, tube, along,
  lin, rad, radU, num, lerp, inPoly, bbox, scatter, LIGHT, TAU, DEG,
} from '../kit.mjs';

const CX = 120, CY = 118, RAD = 85;

// ---------------------------------------------------------------- path gọn
/** Đổi 'c' thành 's' khi tay nắm đầu đối xứng với tay nắm trước (đường Catmull-Rom luôn vậy): nhẹ hơn một phần ba. */
function gon(d) {
  const tok = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [], N = { M: 2, m: 2, l: 2, c: 6, h: 1, v: 1, z: 0 };
  let out = '', last = '', ref = null;
  const put = (c, v) => {
    let q = '';
    for (const n of v) { const t = num(n); q += (q && !(t[0] === '-' || (t[0] === '.' && /\.\d*$/.test(q))) ? ' ' : '') + t; }
    out += (c === last && c !== 'M' && q[0] === '-' ? '' : c) + q; last = c;
  };
  for (let i = 0; i < tok.length;) {
    const c = tok[i++], v = tok.slice(i, i + N[c]).map(Number); i += N[c];
    if (c !== 'c') { put(c, v); ref = null; continue; }
    if (ref && Math.abs(ref[0] - v[0]) < 0.17 && Math.abs(ref[1] - v[1]) < 0.17) put('s', v.slice(2)); else put('c', v);
    ref = [v[4] - v[2], v[5] - v[3]];
  }
  return out;
}
const closed = (p, k) => gon(closedC(p, k)), open = (p, k) => gon(openC(p, k)), crescent = (p, o) => gon(crescentC(p, o));

// ---------------------------------------------------------------- mặt cơm gồ ghề
/** Độ cao ụ cơm: vòm thấp + các cụm cơm nhấp nhô. */
const height = (x, y) => {
  const u = (x - CX) / RAD, v = (y - CY) / RAD, q = Math.min(1, u * u + v * v);
  return 24 * Math.sqrt(1.06 - q) + 2.6 * Math.sin(x * 0.19 + Math.sin(y * 0.13) * 1.5) + 2.4 * Math.cos(y * 0.21 + Math.sin(x * 0.11) * 1.7);
};
const lit = (x, y) => {
  const e = 1.5, dx = (height(x + e, y) - height(x - e, y)) / (2 * e), dy = (height(x, y + e) - height(x, y - e)) / (2 * e);
  return (-dx * LIGHT[0] - dy * LIGHT[1] + 0.95) / Math.hypot(dx, dy, 1);
};

/** Gom hạt cơm [x,y,dx,dy] thành một path tương đối, làm tròn nửa đơn vị cho gọn. */
function grains(list) {
  let d = '', x = 0, y = 0;
  const pair = (a, b) => { const p = num(a), q = num(b); return p + (q[0] === '-' || (q[0] === '.' && p.includes('.')) ? '' : ' ') + q; };
  list.forEach(([a, b, dx, dy], i) => {
    const [X, Y, DX, DY] = [a, b, dx, dy].map((v) => Math.round(v * 2) / 2);
    d += (i ? 'm' : 'M') + pair(X - x, Y - y) + 'l' + pair(DX, DY);
    x = X + DX; y = Y + DY;
  });
  return d;
}
const TONES = ['#EFB64C', '#FACB5C', '#FFE08C', '#FFF3CB'];
const DEEP = '#A3630F';
const riceStroke = (d, tone, w, o = 0.55) => line(d, DEEP, w, { opacity: o, transform: 'translate(.7 1.1)' }) + line(d, tone, w);

function riceLayer(P, { seed, gap, len, w, keep = 1, bias = 0, avoid = () => false }) {
  const R = rng(seed), T = TONES.map(() => []), [x0, y0, x1, y1] = bbox(P);
  let row = 0;
  for (let gy = y0; gy < y1; gy += gap * 0.9, row++) {
    for (let gx = x0 + (row % 2 ? gap / 2 : 0); gx < x1; gx += gap) {
      const x = gx + R.pm(gap * 0.4), y = gy + R.pm(gap * 0.4), a = R() * Math.PI, L = len * R.r(0.75, 1.2), z = R.pm(0.24), k = R();
      if (k > keep || !inPoly(P, x, y) || avoid(x, y)) continue;
      const v = lit(x, y) + z + bias, dx = Math.cos(a) * L, dy = Math.sin(a) * L;
      T[v > 1.13 ? 3 : v > 0.86 ? 2 : v > 0.56 ? 1 : 0].push([x - dx / 2, y - dy / 2, dx, dy]);
    }
  }
  return T.map((l, i) => (l.length ? riceStroke(grains(l), TONES[i], w) : '')).join('');
}

// ---------------------------------------------------------------- nguyên liệu tự vẽ
/** Tôm lột vỏ xào: thân mập cuộn tròn, khoang cam hồng xen trắng. */
function tom(x, y, { rot = 0, s = 1, flip = false, tail = true, curl = 0 } = {}) {
  const t0 = at(x, y, rot, s), all = (Q) => Q.map(([a, b]) => t0(flip ? -a : a, b));
  const mid = along([[-11, 13], [-16.5, 4], [-14, -7.5], [-3, -14], [8.5, -11.5], [14, -2.5], [12 - curl, 6.5]], 9);
  const wid = (u) => lerp(8.6, 3.6, u ** 1.2) * (u < 0.06 ? 0.8 : 1);
  const nr = (i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(8, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
  const off = (i, k) => { const [nx, ny] = nr(i), w = wid(i / 8) * k; return [mid[i][0] + nx * w, mid[i][1] + ny * w]; };
  const P = all(tube(mid, wid)), d = closed(P);
  let o = '';
  if (tail) {
    const e = 12 - curl, f = [[[e, 6], [e - 5, 10.6], [e - 7.6, 16], [e - 4.4, 17.6], [e + 0.4, 13.4], [e + 2, 8]], [[e, 7], [e + 1.4, 13], [e + 3.6, 18.4], [e + 7, 16], [e + 6.4, 10], [e + 2.4, 5]]].map((q) => closed(all(q))).join('');
    o += el(f, '#5A1A04', { opacity: 0.4, transform: 'translate(1 1.8)' }) + el(f, lin(['#FF7A45', '#D93A17', '#9E2208']));
  }
  o += el(d, '#5A1A04', { opacity: 0.2, transform: 'translate(2.4 4)' }) + el(d, '#5A1A04', { opacity: 0.4, transform: 'translate(1.3 2.2)' }) + el(d, lin(['#FFB48E', '#FC7E4A', '#E04E22']));
  const belly = open(all([0, 1, 2, 3, 4, 5, 6, 7].map((i) => off(i, 0.62))));
  const seg = [1, 2, 3, 4, 5, 6].map((i) => { const a = off(i + 0, 1), b = off(i, -1), [nx, ny] = nr(i); return open(all([a, [mid[i][0] + ny * 1.8, mid[i][1] - nx * 1.8], b])); }).join('');
  o += clip(d, line(belly, '#FFE4D2', 4.6 * s, { opacity: 0.8 }) + line(seg, '#E5431A', 3 * s, { opacity: 0.7 }) + line(seg, '#FFF4EA', 1.3 * s, { opacity: 0.85, transform: `translate(${num(-1.5 * s)} ${num(-0.9 * s)})` }));
  // mép sáng/tối
  return o + el(crescent(P, { dir: [-LIGHT[0], -LIGHT[1]], w: 2.4 * s, cut: 0.3 }), '#9A2A08', { opacity: 0.3 }) + el(crescent(P, { w: 2 * s, e: 1.1 * s, cut: 0.45 }), '#FFFFFF', { opacity: 0.85 });
}
/** Lát lạp xưởng xắt xéo: vỏ sẫm, thịt đỏ trong, hạt mỡ trắng to nhỏ. */
function lapXuong(x, y, r, rot, seed) {
  const R = rng('lx' + seed), P = at(x, y, rot).all(blobPts(r * 1.1, r * 0.84, { seed: 'lx' + seed, n: 8, wob: 0.03 })), d = closed(P);
  const pts = scatter(inset(P, r * 0.24), 11, R, r * 0.33).map(([a, b]) => [a, b, R.pm(r * 0.16), R.pm(r * 0.12)]);
  const hi = open(at(x, y, rot).all([0, 1, 2, 3].map((i) => { const a = (205 + i * 22 - rot) * DEG; return [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.67]; })));
  return el(d, '#5A2606', { opacity: 0.42, transform: 'translate(1.5 2.5)' }) + el(d, lin(['#F9704F', '#DB3521', '#A61D15']), { stroke: lin(['#C23422', '#7A130D']), 'stroke-width': 1.7 }) +
    dabs(pts.slice(0, 5), '#FFE6D6', r * 0.25, { opacity: 0.95 }) + dabs(pts.slice(5), '#FFC4AA', r * 0.15, { opacity: 0.9 }) + line(hi, '#FFF1E6', 1.3, { opacity: 0.85 });
}
/** Vụn trứng tráng xốp: ba cục phồng dính nhau, vàng tươi lẫn chút lòng trắng. */
function eggBit(x, y, r, rot, seed) {
  const R = rng('eg' + seed), t = at(x, y, rot);
  const lobes = [[-r * 0.42, R.pm(r * 0.14), r * 0.78], [r * 0.46, -r * R.r(0.12, 0.34), r * 0.66], [r * R.r(0.1, 0.34), r * 0.42, r * 0.6]].map(([a, b, q], i) => ({ c: t(a, b), q, P: at(...t(a, b), rot).all(blobPts(q * 1.08, q * 0.94, { seed: seed + 'l' + i, n: 6, wob: 0.12, rough: 0.8 })) }));
  const d = lobes.map((l) => closed(l.P)).join('');
  // nếp lõm phía dưới-phải mỗi cục, vệt sáng phía trên-trái
  const arc = (l, a0, a1, k) => open([0, 1, 2].map((n) => { const a = lerp(a0, a1, n / 2) * DEG; return [l.c[0] + Math.cos(a) * l.q * k, l.c[1] + Math.sin(a) * l.q * k]; }));
  return el(d, '#7A4206', { opacity: 0.42, transform: 'translate(1.2 2.2)' }) + el(d, lin(['#FFEF7A', '#FFD52A', '#F5AC10'])) +
    line(lobes.map((l) => arc(l, -8, 100, 0.8)).join(''), '#DE8F08', r * 0.2, { opacity: 0.6 }) + line(lobes.map((l) => arc(l, 195, 275, 0.62)).join(''), '#FFFDE2', r * 0.24, { opacity: 0.95 }) +
    (seed % 2 ? '' : dabs([[lobes[0].c[0], lobes[0].c[1] + r * 0.2, R.pm(2), 1]], '#FFFFFF', r * 0.4, { opacity: 0.9 }));
}
/** Cà rốt hạt lựu, thấy mặt trên và hai mặt bên. */
function carrotDice(list) {
  let side = '', top = ''; const hi = [];
  for (const [x, y, s, rot] of list) {
    const t = at(x, y, rot), h = s / 2, dx = s * 0.2, dy = s * 0.36, sq = t.all([[-h, -h * 0.94], [h * 0.96, -h], [h, h * 0.92], [-h * 0.94, h]]);
    for (let i = 0; i < 4; i++) { const a = sq[i], b = sq[(i + 1) % 4]; if ((b[1] - a[1]) * dx - (b[0] - a[0]) * dy > 0) side += poly([a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]]); }
    top += poly(sq);
    const a = t(-h * 0.7, -h * 0.7), b = t(h * 0.6, -h * 0.74); hi.push([a[0], a[1], b[0] - a[0], b[1] - a[1]]);
  }
  const rj = (c) => ({ stroke: c, 'stroke-width': 1, 'stroke-linejoin': 'round' });
  return el(side, '#5A2606', { ...rj('#5A2606'), opacity: 0.4, transform: 'translate(1 1.7)' }) + el(side, '#D65A06', rj('#D65A06')) + el(top, '#FF9429', rj('#FF9429')) + dabs(hi, '#FFDDA0', 1.2, { opacity: 0.95 });
}
/** Đậu Hà Lan tròn căng. */
function peas(list) {
  const f = rad([[0, '#CDF56E'], [0.45, '#70CB2F'], [1, '#2B8A20']], [0.36, 0.3, 0.72]);
  return dabs(list.map(([x, y]) => [x + 0.9, y + 1.8]), '#4A2A06', 8.6, { opacity: 0.38 }) +
    list.map(([x, y, r]) => circ(x, y, r, f)).join('') +
    dabs(list.map(([x, y, r]) => [x - r * 0.38, y - r * 0.44, r * 0.16, -r * 0.1]), '#F8FFDC', 1.5, { opacity: 0.95 });
}
/** Hành lá xắt nhuyễn: khoanh nhỏ hai tông. */
function hanhLa(list) {
  const d = (L) => grains(L.map(([x, y, a]) => [x - Math.cos(a) * 0.6, y - Math.sin(a) * 0.6, Math.cos(a) * 1.2, Math.sin(a) * 1.2]));
  const all = d(list);
  return line(all, '#22300A', 5.4, { opacity: 0.34, transform: 'translate(.8 1.3)' }) + line(all, '#279436', 5.4) + line(d(list.filter((_, i) => i % 3 === 0)), '#5DB936', 5.4) + line(all, '#D3F2A0', 2.9) + line(all, '#58A63E', 1.1, { opacity: 0.7 });
}

export default () => {
  const R = rng('duongchau');
  const P = at(CX, CY).all(blobPts(RAD, RAD * 0.98, { seed: 'dc3', n: 20, wob: 0.022, rough: 0.9 }));

  const SHR = [
    { x: 96, y: 83, rot: -22, s: 1 },
    { x: 157, y: 98, rot: 34, s: 0.96, flip: true, tail: false, curl: 3 },
    { x: 77, y: 146, rot: -96, s: 0.9, curl: 1 },
    { x: 128, y: 139, rot: 12, s: 1.18 },
  ];
  // [x, y, bán kính, góc]
  const LX = [
    [55, 104, 9.6, -30], [67, 113, 9.2, 24], [128, 58, 9.8, 18], [142, 65, 9, -34], [184, 121, 9.6, 60], [174, 130, 8.8, 10],
    [100, 177, 9.8, -14], [113, 181, 9, 40], [97, 117, 9, -24], [160, 168, 9.6, 34],
  ];
  const EGG = [[70, 73, 9], [122, 86, 7.6], [173, 78, 9.4], [120, 111, 6.8], [48, 130, 7.6], [103, 157, 8.6], [153, 128, 8.2], [134, 171, 8], [180, 150, 7.8], [66, 172, 7], [103, 53, 6.6]];
  const busy = [...SHR.map((q) => [q.x, q.y, 19.5 * q.s]), ...LX, ...EGG];
  const free = (x, y, m) => busy.every(([a, b, q]) => Math.hypot(a - x, b - y) > q + m);

  // rau củ nhỏ lấp vào chỗ trống
  const inner = inset(P, 7), pea = [], car = [], put = [];
  for (const [x, y] of scatter(inner, 260, R, 5)) {
    if (!free(x, y, 2.4) || put.some(([a, b]) => Math.hypot(a - x, b - y) < 10.4)) continue;
    put.push([x, y]);
    if (pea.length <= car.length * 1.3) pea.push([x, y, R.r(3.9, 4.8)]); else car.push([x, y, R.r(6.6, 8), R.r(-40, 40)]);
    if (put.length > 33) break;
  }

  let s = plate(CX, CY, 104);
  s += body(inset(P, 2.5), { fill: radU([[0, '#F4BE50'], [0.6, '#DE9A34'], [1, '#BC7520']], CX - 20, CY - 24, 118), sh: 0.26, shC: '#4A3A08', shD: [3, 4.4] });
  const under = (x, y) => SHR.some((q) => { const h = Math.hypot(q.x - x, q.y - y) / q.s; return h > 8 && h < 17 && y - q.y < 6; }) || [...LX, ...EGG, ...pea, ...car.map((q) => [q[0] + 1, q[1] + 1.5, q[2] * 0.7])].some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] * 0.72);
  s += riceLayer(P, { seed: 'g1', gap: 5.85, len: 4, w: 3.5, avoid: under });
  // hạt rơi trên lòng dĩa
  const st = Array.from({ length: 13 }, () => { const a = R() * TAU, q = RAD * R.r(1.02, 1.09), b = R() * Math.PI; return [CX + Math.cos(a) * q, CY + Math.sin(a) * q, Math.cos(b) * 3.4, Math.sin(b) * 3.4]; });
  s += line(grains(st), '#6B5A28', 3.4, { opacity: 0.35, transform: 'translate(.8 1.3)' }) + line(grains(st), TONES[2], 3.4);

  s += EGG.map((e, i) => eggBit(e[0], e[1], e[2], R.r(0, 180), i)).join('');
  s += carrotDice(car) + peas(pea);
  s += LX.map((e, i) => lapXuong(...e, i)).join('');
  // lớp hạt thứ hai vùi chân nguyên liệu
  const near = (L, k) => (x, y) => L.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] * k);
  const [nl, np, nc, ne] = [near(LX, 0.86), near(pea, 0.95), near(car, 0.7), near(EGG, 0.95)];
  const core = (x, y) => SHR.some((q) => Math.hypot(q.x - x, q.y - y) < 18 * q.s) || nl(x, y) || np(x, y) || nc(x, y) || ne(x, y);
  s += riceLayer(inset(P, 4), { seed: 'g2', gap: 6.7, len: 4, w: 3.4, keep: 0.48, bias: 0.14, avoid: core });
  s += SHR.map((q) => tom(q.x, q.y, q)).join('');
  // hạt bám mép dưới tôm và trên lạp xưởng
  const cling = [];
  for (const q of SHR) for (let i = 0; i < 6; i++) { const a = R.r(-20, 200) * DEG, k = R.r(18, 21) * q.s, b = R() * Math.PI; cling.push([q.x + Math.cos(a) * k, q.y + Math.sin(a) * k, Math.cos(b) * 3.7, Math.sin(b) * 3.7]); }
  for (const q of LX) { const a = R.r(-10, 170) * DEG, b = R() * Math.PI; cling.push([q[0] + Math.cos(a) * q[2] * 0.9, q[1] + Math.sin(a) * q[2] * 0.8, Math.cos(b) * 3.6, Math.sin(b) * 3.6]); }
  s += riceStroke(grains(cling), TONES[2], 3.4, 0.5) + riceStroke(grains([[88, 94, 2.6, 2.4], [144, 106, 1.6, 3.2], [115, 147, 3.2, 1.4], [138, 127, 2.2, 2.8]]), TONES[3], 3.4, 0.5);
  s += hanhLa(scatter(inset(P, 9), 26, R, 15).map(([x, y]) => [x, y, R() * TAU]));
  // thuộc tính nét chung đưa lên nhóm cha cho nhẹ file
  s = '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' + s.replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replaceAll(' fill="none"', '') + '</g>';
  return svg(s, { shadow: { cx: CX, cy: CY, r: 104 } });
};
