// Bánh mì chảo ốp la: chảo gang tay cầm ngắn, hai trứng lòng đào, pa tê, xúc xích khứa, sốt cà, ổ bánh mì vàng giòn gác thành chảo.
import {
  rng, at, blobPts, closed, open, lin, linU, rad, radU, clip, el, line, circ, elli, dabs, crescent, inset, tube, arcPts, body, along, resample, scatter,
  inPoly, lerp, num, LIGHT, roundShadow, svg, scallionRings, coriander,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
const CX = 131, CY = 129, PR = 83; // chảo
const arc = (r, a0, a1, cx = CX, cy = CY) => open(arcPts(cx, cy, r, a0, a1, Math.max(4, Math.ceil(Math.abs(a1 - a0) / 18))));

// ---------------------------------------------------------------- chảo gang
const HANDLE = at(CX, CY, 46).all([[72, -16], [88, -11.5], [104, -8.6], [117, -9], [124, -6], [126.5, 0], [124, 6], [117, 9], [104, 8.6], [88, 11.5], [72, 16]]);

function pan() {
  const iron = lin(['#6A6963', '#3B3A36', '#191816']);
  const h = at(CX, CY, 46);
  let s = body(HANDLE, { fill: iron, hi: '#C4C1B4', hiW: 2, hiE: 1.2, hiO: 0.6, lo: '#000000', loO: 0.35, sh: 0 });
  s += line(open(h.all([[86, 0], [106, 0]])), '#141311', 5, { opacity: 0.55 }) + line(open(h.all([[86, 1.6], [106, 1.4]])), '#7D7A70', 1, { opacity: 0.55 });
  s += elli(...h(117, 0), 4.6, 3.4, '#1C3A25', 46) + elli(...h(117.6, 0.5), 3.4, 2.4, '#CFE3C4', 46, { opacity: 0.55 });
  s += circ(CX, CY, PR, iron);
  s += `<circle cx="${CX}" cy="${CY}" r="${num(PR * 0.966)}" fill="none" stroke="${lin(['#C9C6BA', '#56544E', '#2C2B28'])}" stroke-width="2.5"/>`;
  s += circ(CX, CY, PR * 0.925, lin(['#0B0A09', '#292825', '#5C5951'])) + circ(CX, CY, PR * 0.87, rad(['#46423B', '#2E2B27', '#1C1A17'], [0.42, 0.4, 0.62]));
  s += line(arc(PR * 0.966, -58, -22), '#F6F3E6', 1.5, { opacity: 0.6 }) + line(arc(PR * 0.966, 96, 150), '#D8D5C8', 1.1, { opacity: 0.35 });
  return s;
}

// ---------------------------------------------------------------- sốt cà loang đáy chảo
function sauce() {
  const R = rng('sotca'), P = at(CX + 1, CY + 1).all(blobPts(68, 67.5, { seed: 'sot3', n: 16, wob: 0.035, rough: 0.9 })), d = closed(P);
  let s = el(d, '#0A0302', { opacity: 0.5, transform: 'translate(.8 1.4)' }) + el(d, rad([[0, '#F4672E'], [0.55, '#DC3F18'], [1, '#A6230A']], [0.42, 0.4, 0.66]));
  s += el(crescent(P, { dir: LO, w: 5, e: 1 }), '#7A1505', { opacity: 0.5 });
  let t = '';
  for (const [x, y] of scatter(inset(P, 5), 7, R, 15)) t += closed(at(x, y, R.r(0, 180)).all(blobPts(R.r(2.4, 4.6), R.r(1.6, 2.8), { seed: 'ca' + x, n: 7, wob: 0.18 })));
  s += el(t, '#8E1B06', { opacity: 0.3, transform: 'translate(.7 1.1)' }) + el(t, lin(['#FF8A52', '#E5431D']));
  s += dabs(scatter(inset(P, 3), 22, R, 5), '#FFB347', 2.1, { opacity: 0.6 }) + dabs(scatter(inset(P, 3), 16, R, 6), '#FFE3A6', 1, { opacity: 0.9 });
  s += line(arc(63.5, 60, 84) + arc(63.5, 12, 34) + arc(62.5, 118, 138), '#FFD0A0', 1.8, { opacity: 0.75 });
  return s;
}

// ---------------------------------------------------------------- trứng ốp la viền ren giòn
function egg(x, y, r, { seed = 1, rot = 0, sq = 0.93, yx = 0, yy = 0, yr = 14.4 } = {}) {
  const R = rng('trung' + seed), P = at(x, y, rot).all(blobPts(r, r * sq, { seed: 'op' + seed, n: 16, wob: 0.075, rough: 0.7 }));
  const d = closed(P), W = inset(P, 3.1), w = closed(W);
  let s = el(d, '#3A0D03', { opacity: 0.2, transform: 'translate(2.8 4.4)' }) + el(d, '#3A0D03', { opacity: 0.36, transform: 'translate(1.4 2.3)' });
  s += el(d, lin(['#DB9A3C', '#B4631A', '#7D3A0B'])) + line(w, lin(['#FBE0A0', '#EDB65A', '#D28A30']), 3.2);
  s += el(w, rad([[0, '#FFFFFF'], [0.7, '#FFFEF8'], [1, '#F6EACB']], [0.45, 0.42, 0.6]));
  // ren giòn: bọt phồng dọc mép
  const rim = resample(inset(P, 2.6), 39).map(([a, b]) => [a + R.pm(1.5), b + R.pm(1.5)]);
  s += clip(d, dabs(rim.filter((_, i) => i % 3 === 0), '#A85C16', 2.2, { opacity: 0.5 }) + dabs(rim.filter((_, i) => i % 3 === 1), '#FFF6DC', 2.6, { opacity: 0.95 }) + dabs(rim.filter((_, i) => i % 3 === 2), '#E3A548', 1.7, { opacity: 0.7 }));
  const inner = inset(P, 8), deep = inset(P, 5.4);
  const bub = scatter(deep, 60, R, 4).filter(([a, b]) => !inPoly(inner, a, b)).slice(0, 13);
  s += dabs(bub.map(([a, b]) => [a + 0.5, b + 0.7]), '#D9BC82', 3.3, { opacity: 0.6 }) + dabs(bub, '#FFFFFF', 2.6);
  s += el(crescent(W, { dir: LO, w: 6, e: 2 }), '#E3CD9C', { opacity: 0.5 });
  // lòng trắng dày nhô quanh lòng đỏ
  const px = x + yx, py = y + yy, T = at(px + 0.8, py + 1).all(blobPts(yr * 1.62, yr * 1.5, { seed: 'day' + seed, n: 12, wob: 0.07 }));
  s += el(crescent(T, { dir: LO, w: 4.4 }), '#DCCB9F', { opacity: 0.55 }) + el(crescent(T, { w: 3, e: 0.6 }), '#FFFFFF');
  // lòng đỏ
  const Y = at(px, py).all(blobPts(yr, yr * 0.965, { seed: 'do' + seed, n: 12, wob: 0.022 })), yd = closed(Y);
  s += el(yd, '#C07A12', { opacity: 0.22, transform: 'translate(2.4 3.6)' }) + el(yd, '#B96A08', { opacity: 0.4, transform: 'translate(1.1 1.8)' });
  s += el(yd, rad([[0, '#FFE75A'], [0.4, '#FFC21F'], [0.78, '#FB9A0E'], [1, '#EC760A']], [0.37, 0.32, 0.76]));
  s += el(crescent(Y, { dir: LO, w: yr * 0.2, e: yr * 0.09 }), '#FFDA66', { opacity: 0.7 });
  const hl = at(px - yr * 0.36, py - yr * 0.4, -38).all([[-yr * 0.36, yr * 0.05], [-yr * 0.18, -yr * 0.15], [yr * 0.14, -yr * 0.17], [yr * 0.36, 0], [yr * 0.12, yr * 0.1], [-yr * 0.14, yr * 0.13]]);
  s += el(closed(hl), '#FFFFFF', { opacity: 0.96 }) + circ(px + yr * 0.12, py - yr * 0.66, yr * 0.075, '#FFFFFF', { opacity: 0.95 });
  // tiêu xay
  const pep = scatter(at(px + 3, py + 2).all(arcPts(0, 0, yr * 1.5, 0, 330, 12)), 15, R, 3.4);
  return s + dabs(pep.slice(0, 9), '#3B2414', 1.05, { opacity: 0.85 }) + dabs(pep.slice(9), '#6A4224', 1.5, { opacity: 0.75 });
}

// ---------------------------------------------------------------- viên pa tê múc: vòm mịn, chân tơi, lốm đốm mỡ và tiêu
function pate(x, y, { rot = 0 } = {}) {
  const R = rng('pate'), t = at(x, y, rot);
  const B = t.all(blobPts(21, 16.4, { seed: 'pt4', n: 15, wob: 0.07, rough: 1.5 }));
  const D = t.all(blobPts(17, 12.8, { seed: 'pv', n: 12, wob: 0.03 }).map(([a, b]) => [a - 0.8, b - 1.8])), d = closed(D);
  let o = body(B, { fill: lin(['#D79C7C', '#AD6C50', '#77402C']), lo: '#4E2012', loW: 4, loO: 0.4, hi: '#FFE6D4', hiW: 1.6, hiE: 0.8, sh: 0.46, shC: '#3A0D03', shD: [2, 3.2] });
  o += el(d, '#4E2012', { opacity: 0.32, transform: 'translate(1 1.8)' }) + el(d, rad([[0, '#F6CFB3'], [0.5, '#DFA283'], [1, '#B26F52']], [0.36, 0.3, 0.8]));
  let g1 = '', g2 = '';
  for (const k of [-5.4, -0.4, 4.6]) { const L = [[-19, k + 3.4], [-6, k - 1.6], [7, k - 1.8], [19, k + 2.6]]; g1 += open(t.all(L)); g2 += open(t.all(L.map(([a, b]) => [a, b + 1.2]))); }
  const pts = scatter(B, 28, R, 3.6);
  o += clip(d, line(g2, '#8A4A33', 1.1, { opacity: 0.32 }) + line(g1, '#FFE9D8', 0.9, { opacity: 0.55 }));
  o += dabs(pts.slice(0, 10), '#5E2C1C', 1.4, { opacity: 0.6 }) + dabs(pts.slice(10, 21), '#FFF3E6', 1.5, { opacity: 0.8 }) + dabs(pts.slice(21), '#9C543A', 2, { opacity: 0.4 });
  return o + el(crescent(D, { w: 2.2, e: 1.2, cut: 0.4 }), '#FFFFFF', { opacity: 0.7 });
}

// ---------------------------------------------------------------- xúc xích áp chảo
function sausage(x, y, { rot = 0, len = 62, w = 19 } = {}) {
  const R = rng('xx'), t = at(x, y, rot), h = len / 2 - w / 2, b = w / 2;
  const P = t.all(resample(tube([[-h, 1.8], [-h / 2, -0.8], [0, -1.8], [h / 2, -0.8], [h, 1.8]], b), 18)), d = closed(P);
  let o = body(P, { fill: linU([[0, '#F4794A'], [0.4, '#D2401F'], [0.75, '#A3240F'], [1, '#6E1206']], ...t(-2, -b - 1), ...t(2, b + 1)), sh: 0.42, shC: '#3A0D03', shD: [1.8, 3] });
  let gap = '', skin = '', lit = '';
  for (let i = 0; i < 4; i++) {
    const q = lerp(-h * 0.84, h * 0.84, i / 3) + R.pm(0.8), y0 = Math.abs(i - 1.5) * 0.9 - 1.4, L = along([[q - 5.4, y0 + b * 0.74], [q, y0], [q + 5.4, y0 - b * 0.74]], 5);
    gap += closed(t.all(tube(L, (u) => 2.7 * Math.sin(Math.PI * (0.06 + 0.88 * u)), { cap: false })));
    skin += open(t.all(L.map(([a, c], k) => [a - 2.6 * Math.sin((Math.PI * k) / 4), c - 1.2 * Math.sin((Math.PI * k) / 4)])));
    lit += open(t.all(L.slice(1, 4).map(([a, c], k) => [a + 1.1 * Math.sin((Math.PI * (k + 1)) / 4), c + 0.5])));
  }
  return o + clip(d, el(gap, lin(['#F58F6C', '#FFC7A6'])) + line(lit, '#FFE6D2', 1, { opacity: 0.8 }) + line(skin, '#5A1004', 1.3, { opacity: 0.75 }) + dabs(scatter(P, 9, R, 5).map(([a, c]) => [a, c, R.pm(2), R.pm(1)]), '#5A1004', 1.7, { opacity: 0.4 })) +
    el(crescent(P, { w: 2.4, e: 1.8, cut: 0.45 }), '#FFE4D4', { opacity: 0.85 });
}
function coin(x, y, r, rot, seed) {
  const R = rng('kx' + seed), P = at(x, y, rot).all(blobPts(r, r * 0.92, { seed: 'kx' + seed, n: 10, wob: 0.03 })), I = inset(P, r * 0.16), d = closed(I);
  return body(P, { fill: lin(['#D9502A', '#A32A12', '#6E1206']), sh: 0.42, shC: '#3A0D03', shD: [1.4, 2.3] }) + el(d, lin(['#FFC9A8', '#F99C78', '#E0694A'])) +
    clip(d, line(closed(inset(P, r * 0.24)), '#A8431E', r * 0.2, { opacity: 0.35 }) + dabs(scatter(I, 5, R, r * 0.4).map(([a, b]) => [a, b, R.pm(3), R.pm(2)]), '#A8431E', 1.5, { opacity: 0.45 }) + dabs(scatter(I, 6, R, r * 0.34), '#FFF0E4', 1.3, { opacity: 0.9 })) + el(crescent(I, { w: r * 0.15, e: r * 0.08, cut: 0.35 }), '#FFFFFF', { opacity: 0.8 });
}

// Hành tây xắt múi: các vòng cung lồng nhau, hơi trong.
function onion(x, y, r, a0, a1) {
  const d = [1, 0.7, 0.42].map((k, i) => arc(r * k, a0 + i * 7, a1 - i * 9, x, y)).join('');
  return line(d, '#3A0D03', 2.9, { opacity: 0.32, transform: 'translate(1 1.6)' }) + line(d, '#D8A765', 2.8) + line(d, '#FFF3D2', 1.9) + line(d, '#FFFFFF', 0.7, { opacity: 0.9 });
}
// Bóng đổ mềm bằng ba lớp dời dần.
const drop = (d, color, o, k = 1) => [[6, 8.6, 0.4], [4.2, 6, 0.6], [2.2, 3.2, 0.9]].map(([a, b, q]) => el(d, color, { opacity: o * q, transform: `translate(${num(a * k)} ${num(b * k)})` })).join('');

// ---------------------------------------------------------------- ổ bánh mì
function loaf(x, y, { rot = -42, len = 156, w = 27 } = {}) {
  const R = rng('omi'), t = at(x, y, rot), h = len / 2;
  const N = 22, P = t.all(Array.from({ length: N }, (_, i) => {
    const a = ((i + 0.5) / N) * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), px = Math.sign(c) * Math.abs(c) ** 0.88;
    return [h * px, w * Math.sign(z) * Math.abs(z) ** 0.92 * (1 - 0.1 * px ** 4) * (1 + 0.018 * Math.sin(px * 8)) + R.pm(0.25)];
  })), d = closed(P);
  const across = (st) => linU(st, ...t(0, -w - 3), ...t(0, w + 3));
  // bóng gác lên thành chảo
  let s = drop(d, '#10200E', 0.24) + el(d, across([[0, '#FCDD98'], [0.24, '#F5C670'], [0.52, '#EBAE55'], [0.78, '#D28C38'], [1, '#A55D22']]));
  let tex = '';
  for (const k of [-1, 1]) { const c = t(k * (h + 2), 3); tex += circ(...c, 34, radU([[0, '#8A4517', 0.9], [0.35, '#9A5420', 0.55], [1, '#9A5420', 0]], ...c, 34)); }
  // mảng nướng sậm và vân nứt li ti
  for (const [a, b] of scatter(t.all([[-h, -w], [h, -w], [h, w], [-h, w]]), 4, R, 20)) tex += el(closed(at(a, b, rot + R.pm(20)).all(blobPts(R.r(6, 12), R.r(2.4, 4.6), { seed: 'nau' + a, n: 8, wob: 0.16 }))), R.chance(0.5) ? '#A65D1E' : '#FFE0A0', { opacity: 0.2 });
  let ck = '';
  for (const [a, b] of scatter(P, 13, R, 11)) { const q = at(a, b, rot + R.r(-70, 70)); ck += open(q.all([[-3.6, 0], [0, R.pm(1.5)], [3.8, R.pm(1)]])); }
  tex += line(ck, '#7E3F12', 0.6, { opacity: 0.32 }) + line(ck, '#FFF0C6', 0.6, { opacity: 0.35, transform: 'translate(.6 .8)' });
  s += clip(d, tex);
  s += el(crescent(P, { dir: LO, w: 7 }), '#7A3A10', { opacity: 0.36 });
  // ba vết rạch nở bung
  for (const [q, y0, ln, wd, a] of [[-37, -1, 46, 5.6, -13], [2, -3.4, 54, 7.4, -13], [41, -1, 44, 5.4, -11]]) {
    const m = at(...t(q, y0), rot + a), hl = ln / 2;
    const S = m.all(tube(along([[-hl, 1.6], [-hl * 0.4, -0.6], [hl * 0.4, -0.8], [hl, 1.4]], 7), (u) => wd * Math.sin(Math.PI * (0.05 + 0.9 * u)) ** 0.8 + R.pm(0.3), { cap: false }));
    const sd = closed(S);
    s += line(sd, '#A25A1E', 3.8, { opacity: 0.55 }) + el(sd, linU([[0, '#D9984A'], [0.3, '#FBE2AC'], [0.62, '#FFF1CC'], [1, '#F0C274']], ...m(0, -wd), ...m(0, wd)));
    const fb = []; for (let i = 0; i < 10; i++) { const u = R.r(-0.86, 0.86) * hl, v = R.pm(wd * 0.7), p = m(u, v), z = m(u + R.r(2, 6), v + R.pm(1.4)); fb.push([...p, z[0] - p[0], z[1] - p[1]]); }
    s += clip(sd, dabs(fb.slice(0, 5), '#DDA456', 0.9, { opacity: 0.65 }) + dabs(fb.slice(5), '#FFFFFF', 1.2, { opacity: 0.85 }) + el(crescent(S, { w: 3.2 }), '#B4702A', { opacity: 0.55 }));
    // mép vỏ vểnh bắt sáng
    const E = along([[-hl, 1], [-hl * 0.45, -wd * 0.98], [hl * 0.35, -wd * 1.06], [hl, 0.8]], 7);
    s += el(closed(m.all(tube(E, (u) => 1.7 * Math.sin(Math.PI * (0.06 + 0.88 * u)), { cap: false }))), '#B4682A') + line(open(m.all(E.slice(1, 6).map(([a1, b1]) => [a1, b1 - 1]))), '#FFE9B4', 1, { opacity: 0.9 });
  }
  // bóng vỏ và bột áo
  s += el(crescent(P, { w: 4.4, e: 2.8, cut: 0.5 }), '#FFF3CC', { opacity: 0.62 });
  const fl = scatter(inset(P, 3), 34, R, 4.5);
  return s + dabs(fl.slice(0, 22), '#FFFFFF', 1, { opacity: 0.6 }) + dabs(fl.slice(22), '#FFFFFF', 1.7, { opacity: 0.4 });
}

// Đầu nét tròn khai báo một lần ở nhóm ngoài cho nhẹ file.
const ROUND = ' stroke-linecap="round" stroke-linejoin="round"';
const slim = (parts) => `<g${ROUND}>${parts.join('').replaceAll(ROUND, '')}</g>`;

export default () => svg(slim([
  drop(closed(HANDLE), '#0C3B22', 0.16, 0.95),
  pan(),
  sauce(),
  onion(172, 158, 15, -38, 84),
  onion(92, 160, 13, 62, 176),
  coin(188, 120, 11.5, 60, 3),
  coin(184, 138.5, 12, 15, 5),
  egg(147, 103, 36, { seed: 2, rot: 20, yx: 1, yy: -2, yr: 15.4 }),
  egg(106, 137, 37, { seed: 5, rot: -30, yx: -1, yy: -1, yr: 16 }),
  sausage(125, 180.5, { rot: -7, len: 64, w: 20 }),
  coriander(170, 143, { rot: 200, s: 0.74, seed: 3, leaves: 3 }),
  pate(162, 159, { rot: -28 }),
  scallionRings(0, 0, { pts: [[126, 148], [136, 130], [150, 122], [166, 124], [172, 134], [150, 142], [142, 156]], n: 5, seed: 6, size: 2.5, gap: 9 }),
  scallionRings(0, 0, { pts: [[82, 158], [100, 160], [120, 164], [108, 172], [92, 170]], n: 3, seed: 9, size: 2.4, gap: 8 }),
  loaf(75, 71),
]), { shadow: roundShadow(CX, CY, PR, { grow: 9, o: 0.36 }) });
