// Bún riêu cua: tô trắng, nước dùng cà chua cam đỏ, tảng riêu cua xốp có gạch là nhân vật chính.
import {
  svg, rng, at, blobPts, closed, open, lin, rad, radU, el, line, circ, elli, dabs, crescent, inset, arcPts, body, scatter, resample, roundShadow, num, lerp, LIGHT,
  bowl, BOWL_INNER,
} from '../kit.mjs';

const CX = 112, CY = 111, R0 = 99, RI = R0 * BOWL_INNER;
const LO = [-LIGHT[0], -LIGHT[1]];
const SOFT = [0.5, 0.5, 0.5];

// ---------------------------------------------------------------- nước dùng cà chua
function soup() {
  const R = rng('soup-rieu');
  let s = circ(CX, CY, RI, radU([[0, '#FF9A3C'], [0.5, '#F56E20'], [0.82, '#DD4A12'], [1, '#AE300A']], CX + 10, CY + 14, RI * 1.05));
  s += el(crescent(arcPts(CX, CY, RI * 0.95, 0, 336, 15), { dir: LO, w: 6, pow: 1.4, cut: 0.35 }), '#FFC58A', { opacity: 0.5 });
  // váng dầu điều chỉ vẽ ở vành nước hở
  const big = [], small = [], hi = [];
  for (const [x, y] of scatter(arcPts(CX, CY, RI * 0.93, 0, 342, 20), 70, R, 5)) {
    if (Math.hypot(x - CX, y - CY) < RI * 0.7) continue;
    if (R.chance(0.36)) { big.push([x, y]); hi.push([x - 1.4, y - 1.5]); } else small.push([x, y]);
  }
  return s + dabs(small, '#FFB347', 3, { opacity: 0.8 }) + dabs(big, '#FFE0A0', 7.8, { opacity: 0.75 }) + dabs(big, '#FF9A35', 6.4, { opacity: 0.9 }) + dabs(hi, '#FFFFFF', 1.4, { opacity: 0.95 });
}

// ---------------------------------------------------------------- bún: lọn sợi đặt đúng chỗ lộ ra quanh tảng riêu
function lon(guide, k = 5, w = 3) {
  const ds = Array.from({ length: k }, (_, i) => (i - (k - 1) / 2) * (w + 0.4)).map((o) => open(guide.map((p, j) => {
    const a = guide[Math.max(0, j - 1)], b = guide[Math.min(guide.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / l) * o, p[1] + ((b[0] - a[0]) / l) * o];
  }))).join('');
  return line(ds, '#8E6A3A', w + 1.2, { opacity: 0.34, transform: 'translate(1 1.8)' }) + line(ds, '#C9BC98', w + 0.9) + line(ds, '#F1EAD6', w) + line(ds, '#FFFEF8', w * 0.62, { transform: 'translate(-.4 -.5)' });
}
function bun() {
  return body(at(108, 122).all(blobPts(57, 48, { seed: 'bun', n: 10, wob: 0.05 })), { fill: lin(['#F7F0DC', '#E9DEC0', '#CDB98A']), sh: 0.34, shC: '#7A2404', shD: [1.8, 3] }) + [
    [[94, 77], [62, 88], [50, 116], [62, 148]],
    [[158, 98], [157, 130], [134, 159]],
    [[58, 142], [84, 168], [128, 168]],
    [[70, 134], [84, 154], [112, 162], [144, 150]],
    [[122, 172], [104, 160], [100, 140]],
  ].map((q, i) => lon(q, i === 4 ? 4 : 5)).join('');
}

// ---------------------------------------------------------------- riêu cua
const DARK = rad([[0, '#8A3510', 0.7], [0.6, '#8A3510', 0.4], [1, '#8A3510', 0]], SOFT);
const GLOW = rad([[0, '#FF7F0A', 0.9], [0.5, '#FF8A14', 0.5], [1, '#FF8A14', 0]], SOFT);
const CURD = [['#FFF1D2', '#FFD49A', '#F6AC66', '#DE853F'], ['#FFE3B6', '#FAB976', '#E6934C', '#C76C2B'], ['#FCC98F', '#E99B59', '#CB7437', '#A65021']]
  .map((c) => rad(c.map((v, i) => [[0, 0.4, 0.78, 1][i], v]), [0.33, 0.29, 0.8]));
const ROE = rad(['#FFE07A', '#FF9F1F', '#E2600A']);
/**
 * Tảng riêu xốp: các mảng óc đậu mềm chồng dần vào giữa, trên mỗi mảng lấm tấm vụn thịt cua
 * (vụn phía sáng nhạt màu, phía khuất nâu) và gạch cua cam loang ở khe.
 */
function rieu(x, y, rx, ry, { seed = 1, rot = 0, size = 10, roe = 3, grain = 8, skip } = {}) {
  let nth = 0;
  const R = rng('rieu' + seed), P = at(x, y, rot).all(blobPts(rx, ry, { seed: 'ri' + seed, n: 13, wob: 0.13, rough: 1.7 }));
  let s = body(P, { fill: lin(['#F0B070', '#CF8245', '#97491D']), sh: 0.42, shC: '#5A1604', shD: [1.5, 2.6] });
  const L = scatter(inset(P, size * 0.3), 60, R, size * 1.02).map((p) => [...p, Math.hypot((p[0] - x) / rx, (p[1] - y) / ry)]).sort((a, b) => b[2] - a[2]);
  const T = [[], [], [], []];
  for (const [a, b, q] of L) {
    if (skip && ((a - skip[0]) / skip[2]) ** 2 + ((b - skip[1]) / skip[3]) ** 2 < 1) continue; // bị tảng lớn che khuất
    const r = size * R.r(0.74, 1.1) * lerp(1.05, 0.8, q), lit = ((a - x) / rx) * LIGHT[0] + ((b - y) / ry) * LIGHT[1] + R.pm(0.3);
    const an = R.r(0, 360), ry2 = r * R.r(0.74, 0.92), f = CURD[lit > 0 ? 0 : lit > -0.5 ? 1 : 2];
    // tảng nhỏ phía dưới: xen mảng elip cho nhẹ file, vụn thịt phủ lên che hết nét đều
    s += circ(a + r * 0.2, b + r * 0.3, r * 1.04, DARK) + (nth++ % 5 >= (skip ? 1 : 3) ? elli(a, b, r, ry2, f, (an % 50) - 25) : el(closed(at(a, b, an).all(blobPts(r, ry2, { seed: seed + 'k' + num(a), n: 6, wob: 0.12, rough: 1.3 }))), f));
    const ph = R.r(0, 6.283);
    for (let i = 0; i < grain; i++) {
      const w = ph + i * 2.4 + R.pm(0.3), d = Math.sqrt((i + 0.5) / grain) * R.r(0.86, 1), u = Math.cos(w) * d, v = Math.sin(w) * d, k = u * LIGHT[0] + v * LIGHT[1] + R.pm(0.3);
      T[k > 0.42 ? 3 : k > 0.02 ? 2 : k > -0.36 ? 1 : 0].push(i % 3 ? [a + u * r, b + v * r] : [a + u * r, b + v * r, R.pm(1.7), R.pm(1.2)]);
    }
  }
  for (const [a, b] of resample(inset(P, 1.6), Math.round(rx * 0.8))) { const k = ((a - x) / rx) * LIGHT[0] + ((b - y) / ry) * LIGHT[1]; T[k > 0.4 ? 3 : k > -0.1 ? 2 : k > -0.6 ? 1 : 0].push([a + R.pm(1.3), b + R.pm(1.3)]); }
  s += dabs(T[0], '#9A4A1C', 1.5, { opacity: 0.55 }) + dabs(T[1], '#D98F50', 2, { opacity: 0.75 }) + dabs(T[2], '#FFDDAA', 2.1, { opacity: 0.8 }) + dabs(T[3], '#FFFBEC', 1.7, { opacity: 0.95 });
  const fleck = [], shine = [];
  for (const [a, b] of scatter(inset(P, size * 0.5), roe, R, size * 1.5)) {
    const r = size * R.r(0.26, 0.42), B = closed(at(a, b, R.r(0, 180)).all(blobPts(r * 1.35, r * 0.9, { seed: seed + 'g' + num(a), n: 5, wob: 0.2 })));
    s += circ(a, b, r * 3, GLOW) + el(B, '#7A2404', { opacity: 0.4, transform: 'translate(.6 1.1)' }) + el(B, ROE);
    shine.push([a - r * 0.5, b - r * 0.35, r * 0.4, -r * 0.1]);
    for (let i = 0; i < 4; i++) { const w = R.r(0, 6.283), d = r * R.r(1.6, 2.7); fleck.push([a + Math.cos(w) * d, b + Math.sin(w) * d]); }
  }
  return s + dabs(fleck, '#F57C12', 2.1) + dabs(shine, '#FFFDE8', 1.3);
}
/** Vụn riêu nhỏ trôi trên mặt nước. */
function vun(x, y, r, seed) {
  const R = rng('vun' + seed), P = at(x, y).all(blobPts(r * 1.2, r, { seed: 'v' + seed, n: 9, wob: 0.14, rough: 1.8 }));
  const T = [[], [], []];
  for (const [a, b] of scatter(P, 18, R, r * 0.3)) T[(a - x) * LIGHT[0] + (b - y) * LIGHT[1] + R.pm(r * 0.4) > 0 ? 2 : R.chance(0.6) ? 1 : 0].push([a, b, R.pm(1.1), R.pm(0.8)]);
  return body(P, { fill: CURD[1], sh: 0.36, shC: '#5A1604', shD: [1, 1.7] }) + dabs(T[0], '#9A4A1C', 1.5, { opacity: 0.6 }) + dabs(T[1], '#D98F50', 2, { opacity: 0.8 }) + dabs(T[2], '#FFEBCB', 2, { opacity: 0.9 }) + dabs([[x + r * 0.2, y - r * 0.1, 0.8, 0.5]], '#FF8F1A', r * 0.55);
}

// ---------------------------------------------------------------- cà chua múi cau, nấu mềm
function tomato(x, y, { rot = 0, s = 1, seed = 1 } = {}) {
  const t = at(x, y, rot, s);
  const P = t.all([[-19, -3], [-12, -7.7], [0, -8.6], [12, -7.2], [19, -2.4], [16.2, 6.4], [8.6, 13], [-1, 15], [-10, 12.2], [-16.8, 5.4]]);
  const F = t.all([[-17, -3], [-10, -6.4], [0, -7], [10.6, -6], [17, -2.2], [12, 5.4], [0, 9.8], [-12.4, 5.2]]);
  let o = body(P, { fill: lin(['#FF5A34', '#DE2512', '#970F07']), sh: 0.4, shC: '#5A1003', shD: [1.6, 2.7] }) + el(closed(F), lin(['#FF9A73', '#F9623F', '#E23F24']));
  let G = ''; const seeds = [];
  for (const [a, b, q] of [[-7.8, 0.6, 30], [7.2, 1.2, -28]]) {
    G += closed(at(...t(a, b), rot + q, s).all(blobPts(5.3, 3, { seed: 'gel' + seed + a, n: 6, wob: 0.09 })));
    for (const p of [[-2.4, -0.5], [0.3, 1], [2.6, -0.7]]) seeds.push(t(a + p[0], b + p[1]));
  }
  o += el(G, '#DB2F15') + dabs(seeds, '#FFE08A', 1.8 * s) + line(open(t.all([[0, -5], [0.4, 1], [0, 6.6]])), '#FFC3A0', 2 * s, { opacity: 0.75 });
  return o + line(open(t.all([[-12, -4.4], [0, -5.4], [12, -4]])), '#FFD9C2', 1.6 * s, { opacity: 0.85 }) + line(open(t.all([[-12.4, 8.2], [-6.4, 12], [3, 13]])), '#FFB49C', 1.3 * s, { opacity: 0.75 });
}

// ---------------------------------------------------------------- đậu hũ chiên phồng, có mặt cắt trắng
function dau(x, y, { rot = 0, w = 27, h = 21, d = 9, seed = 1 } = {}) {
  const R = rng('dau' + seed), t = at(x, y, rot), a = w / 2, b = h / 2;
  const box = (y1) => t.all([[-a + 3, -b], [0, -b - 0.8], [a - 3, -b], [a, -b + 3], [a + 0.6, (y1 - b) / 2], [a, y1 - 3], [a - 3, y1], [0, y1 + 0.7], [-a + 3, y1], [-a, y1 - 3], [-a - 0.6, (y1 - b) / 2], [-a, -b + 3]].map(([p, q]) => [p + R.pm(0.5), q + R.pm(0.5)]));
  const top = box(b), dt = closed(top);
  return body(box(b + d), { fill: lin(['#E0A04A', '#C97E28', '#8F4E12']), sh: 0.42, shC: '#5A1604', shD: [1.8, 3] }) +
    el(closed(t.all([[-a + 1.8, b - 3], [a - 1.8, b - 3], [a - 2.2, b + d - 2.4], [0, b + d - 1.6], [-a + 2.2, b + d - 2.4]]), 0.08), lin(['#FFFBEA', '#F8E7BE', '#DDBB7C'])) +
    el(dt, '#7A3E0C', { opacity: 0.35, transform: 'translate(.4 1.1)' }) + el(dt, lin(['#FFDE86', '#F5AE3C', '#CF7D1C'])) + el(poly8(inset(top, 3)), lin(['#FFEDB0', '#FFC95E', '#EDA036']), { opacity: 0.9 }) +
    dabs(scatter(inset(top, 3), 12, R, 3.4).map(([p, q]) => [p, q, R.pm(2.2), R.pm(1.3)]), '#B4661A', 1.5, { opacity: 0.45 }) + dabs(scatter(inset(top, 2), 7, R, 4), '#FFF8D8', 1.4, { opacity: 0.9 }) +
    line(open(t.all([[-a + 1.6, b - 4], [-a + 1.5, -b + 3.4], [-a + 3.6, -b + 1.5], [a - 4, -b + 1.4]])), '#FFFFFF', 1.5, { opacity: 0.8 });
}
const poly8 = (p) => closed(p.filter((_, i) => i % 3 !== 1));

// ---------------------------------------------------------------- chả lụa
function cha(x, y, r, seed) {
  const R = rng('cha' + seed), a = arcPts(x, y, r * 0.84, 0, 330, 12);
  return elli(x + 2.2, y + 3.8, r, r * 0.97, '#5A1604', 0, { opacity: 0.18 }) + elli(x + 1.2, y + 2.1, r, r * 0.97, '#5A1604', 0, { opacity: 0.34 }) + elli(x, y, r, r * 0.97, '#D3AA7C') + elli(x - 0.2, y - 0.2, r * 0.94, r * 0.91, lin(['#FFF6EA', '#FCE3CF', '#EFC5A8'])) +
    dabs(scatter(a, 15, R, r * 0.24), '#C99474', 1.4, { opacity: 0.6 }) + dabs(scatter(a, 9, R, r * 0.27), '#FFFFFF', 1.6, { opacity: 0.9 }) + line(open(arcPts(x, y, r * 0.8, 192, 262, 4)), '#FFFFFF', r * 0.1, { opacity: 0.85 });
}

// ---------------------------------------------------------------- lá tía tô, mép răng cưa
function tiaTo(x, y, { rot = 0, len = 34, w = 24 } = {}) {
  const t = at(x, y, rot), up = [[0.04, 0.12], [0.16, 0.66], [0.21, 0.6], [0.34, 0.98], [0.4, 0.86], [0.55, 0.96], [0.6, 0.8], [0.76, 0.66], [0.8, 0.5]];
  const side = (k) => up.map(([u, v]) => [u * len, v * k * w / 2]);
  const P = t.all([[-1, 0], ...side(-1), [len, 0], ...side(1).reverse()]);
  let v = '';
  for (const [u, e] of [[0.16, 0.7], [0.36, 0.74], [0.56, 0.6]]) for (const k of [-1, 1]) v += open(t.all([[u * len, 0], [(u + 0.12) * len, k * e * w * 0.24], [(u + 0.19) * len, k * e * w * 0.5]]));
  return body(P, { k: 0.12, fill: lin(['#C27BAB', '#873F7C', '#4A1D49']), sh: 0.36, shC: '#3A0F08', shD: [1.2, 2.2] }) +
    el(closed(t.all([[0, 0], [len, 0], ...side(0.96).reverse()]), 0.12), '#35103A', { opacity: 0.32 }) +
    line(v, '#F0C2DF', 0.8, { opacity: 0.6 }) + line(open(t.all([[-5, 0.4], [len * 0.5, -0.3], [len * 0.94, 0]])), '#F0C2DF', 1.3, { opacity: 0.9 });
}

// ---------------------------------------------------------------- rau sống bào: rau muống chẻ xoăn, tía tô, bắp chuối
function rauBao(x, y, { rx = 26, ry = 16, rot = 0, n = 18, seed = 1 } = {}) {
  const R = rng('rau' + seed), t = at(x, y, rot);
  const C = [['#1F7A34', '#4DB53F', '#C9F58C'], ['#2F9440', '#93DA50', '#F4FFCE'], ['#4A1D49', '#94488A', '#E9B5D8'], ['#A88A5A', '#F3E6C0', '#FFFFFF']];
  let s = el(closed(t.all(blobPts(rx * 0.74, ry * 0.7, { seed: 'rb' + seed, n: 9, wob: 0.12 }))), '#1F6B2C');
  // mỗi lượt gom vài sợi cùng màu cho nhẹ file
  for (const [ci, m] of [[0, n * 0.24], [1, n * 0.2], [3, 2], [0, n * 0.2], [2, 2], [1, n * 0.24]]) {
    let d = '';
    for (let i = 0; i < Math.round(m); i++) {
      const q = R.chance(0.5) ? 1 : -1, len = rx * R.r(0.62, 1), h = R.r(3.4, 5.6), m2 = at(R.pm(0.36) * rx, R.pm(0.72) * ry, R.pm(48));
      const L = [[-len * 0.62, -h * 0.5 * q], [-len * 0.1, h * 0.8 * q], [len * 0.54, -h * 0.5 * q], [len * 0.42, -h * 2.1 * q], [len * 0.25, -h * 1.3 * q]];
      d += open(t.all(L.slice(0, R.chance(0.7) ? 5 : 3).map((p) => m2(...p))));
    }
    const w = R.r(2.7, 3.3), c = C[ci];
    s += line(d, '#12380F', w + 0.7, { opacity: 0.36, transform: 'translate(1 1.7)' }) + line(d, c[0], w + 0.5) + line(d, c[1], w * 0.78) + line(d, c[2], w * 0.27, { opacity: 0.9, transform: 'translate(-.4 -.5)' });
  }
  return s;
}

// ---------------------------------------------------------------- hành lá xắt khoanh, gom chung nét cho nhẹ
function hanh(list) {
  const R = rng('hanh'), A = list.map(([x, y]) => [x, y, R.pm(1.4), R.pm(1.1)]), dk = A.filter((_, i) => i % 2), lt = A.filter((_, i) => !(i % 2));
  return dabs(A, '#4A1A06', 6.8, { opacity: 0.38, transform: 'translate(.9 1.6)' }) + dabs(dk, '#1F8A35', 6.6) + dabs(lt, '#57B63A', 6) + dabs(A, '#CDF096', 3.4) + dabs(A, '#4E9A3A', 1.2, { opacity: 0.8 }) + dabs(A.map(([x, y]) => [x - 1.9, y - 1.7]), '#F4FFDC', 1, { opacity: 0.95 });
}

/** Lát ớt xéo: list [x, y, góc]. */
function ot(list) {
  const A = list.map(([x, y, rot]) => { const t = at(x, y, rot), a = t(-1.3, 0), v = t(1.3, 0); return [...a, v[0] - a[0], v[1] - a[1]]; });
  return dabs(A, '#4A0E04', 7.4, { opacity: 0.4, transform: 'translate(.9 1.5)' }) + dabs(A, '#B5180B', 7.4) + dabs(A, '#F4502C', 6.3, { transform: 'translate(-.3 -.4)' }) + dabs(A, '#FFD2AE', 3.6) + dabs(A.flatMap(([a, b, c, d]) => [[a, b], [a + c, b + d]]), '#FFF6D8', 1.4);
}

/** Chén mắm tôm để riêng. */
function mamTom(x, y, r) {
  const ri = r * 0.78;
  return circ(x + 2, y + 3.4, r * 1.01, '#3A1A08', { opacity: 0.24 }) + circ(x, y, r, lin(['#FFFFFF', '#F7FAF3', '#D3DFCE'])) + circ(x, y, r - 1.9, '#2F9E44') + circ(x, y, r - 3, lin(['#FFFFFF', '#F4F8F0', '#DDE7D8'])) + circ(x, y, r * 0.83, lin(['#AFC2AA', '#E3ECDE', '#FFFFFF'])) +
    circ(x, y, ri, rad(['#BE93A8', '#93637F', '#6B4159'], [0.42, 0.62, 0.72])) + circ(x, y, ri, radU([[0.74, '#3E1C30', 0], [1, '#3E1C30', 0.6]], x + 2.4, y + 3, ri * 1.16)) + line(open(arcPts(x, y, ri * 0.74, 196, 236, 4)), '#F6E4EE', 1.7, { opacity: 0.8 });
}

export default () => svg([
  bowl(CX, CY, R0),
  soup(),
  bun(),
  vun(41, 95, 6.6, 1), vun(160, 178, 7.4, 2), vun(79, 185, 5, 3),
  tomato(60, 66, { rot: 138, s: 1.06, seed: 2 }),
  cha(46, 128, 18, 3), cha(58, 145, 18, 5),
  tiaTo(120, 55, { rot: -66 }),
  tiaTo(135, 61, { rot: -24, len: 37, w: 26 }),
  rauBao(102, 54, { rx: 35, ry: 17, rot: -8, seed: 3, n: 18 }),
  dau(168, 122, { rot: -16, seed: 2 }), dau(150, 149, { rot: 12, seed: 6 }),
  tomato(106, 172, { rot: 16, s: 1.04, seed: 4 }),
  rieu(79, 113, 25, 20, { seed: 'h1', rot: -24, roe: 2, skip: [117, 96, 29, 19] }),
  rieu(118, 133, 28, 17, { seed: 'h3', rot: 4, roe: 2, skip: [117, 96, 32, 21] }),
  rieu(117, 95, 38, 27, { seed: 'h2', rot: -8, size: 11.8, roe: 4, grain: 14 }),
  tomato(173, 88, { rot: -66, s: 0.9, seed: 6 }),
  hanh([[79, 95], [98, 98], [136, 88], [113, 82], [133, 114], [85, 126], [121, 130], [96, 151], [155, 101], [146, 170]]),
  ot([[86, 153, 25], [94, 159, -30]]),
  // bóng thành tô đổ xuống phía trên-trái
  circ(CX, CY, RI, radU([[0.74, '#5A1604', 0], [0.88, '#5A1604', 0.13], [1, '#5A1604', 0.52]], CX + 11, CY + 14, RI * 1.17)),
  mamTom(202, 199, 25),
  // bọt mắm tôm đánh nổi và lát ớt
  dabs([[196, 194], [199, 191], [192, 199], [206, 208], [210, 205], [213, 199]], '#E9CFE0', 2.6, { opacity: 0.8 }), dabs([[194, 196], [208, 207], [203, 192]], '#F7E8F2', 1.5),
  ot([[203, 200, -24]]),
], { shadow: roundShadow(CX, CY, R0) + roundShadow(202, 199, 25, { dx: 3, dy: 5, grow: 6, o: 0.3 }) });
