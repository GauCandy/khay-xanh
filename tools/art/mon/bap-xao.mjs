// Bắp xào tép bơ: tô nhựa xanh lá nhạt đầy hạt bắp bóng bơ, tép khô, hành lá, tương ớt, cục bơ đang chảy, muỗng gỗ.
import * as K from '../kit.mjs';
const { rng, at, blobPts, closed, open, lin, linU, radU, clip, el, elli, g, line, circ, crescent, tube, body, along, svg, num, LIGHT, bowl, bowlShade, arcPts, dabs } = K;

const DARK = [-LIGHT[0], -LIGHT[1]];
const CX = 111, CY = 127, R0 = 94, RI = R0 * 0.865;

// ------------------------------------------------------------------ hạt bắp
// Mỗi mẫu hạt nướng sẵn góc xoay để hướng sáng luôn đúng, đặt nhiều lần bằng <use>.
const TOOTH = [[0, 7.7], [-4.3, 3.9], [-6.8, -1.2], [-5.5, -5.8], [0, -7.2], [5.6, -5.7], [6.7, -1], [4.4, 4]];
const TIP = [[0, 7.4], [-2.8, 5], [0, 3.8], [2.8, 5]];
const GERM = [[0, -2.8], [-2.6, 1.6], [0, 5.4], [2.6, 1.6]];
const TONE = {
  gold: { f: ['#FFF07A', '#FFD226', '#F7A40F'], lo: '#CE6A08', tip: '#FFF7CF' },
  deep: { f: ['#FFE556', '#FFBF1A', '#EC8E0A'], lo: '#B85A06', tip: '#FFEFB4' },
  milk: { f: ['#FFFCDC', '#FFEFA2', '#F2C552'], lo: '#CC8A22', tip: '#FFFFF0' },
};
function kernel(kind, rot, tone, seed) {
  const R = rng('k' + seed), c = TONE[tone], t = at(0, 0, rot, R.r(1.02, 1.14));
  const j = (P) => t.all(P.map(([x, y]) => [x * 1.02 + R.pm(0.35), y + R.pm(0.35)]));
  const P = kind === 'crown' ? t.all(blobPts(6.7, 5.7, { seed: 'c' + seed, n: 8, sq: 2.6, wob: 0.05 })) : j(TOOTH);
  const d = closed(P);
  let o = el(d, '#7A3204', { opacity: 0.42, transform: 'translate(1 1.7)' }) + el(d, lin(c.f));
  if (kind !== 'crown') o += el(closed(j(TIP)), c.tip);
  if (kind === 'germ') o += el(closed(j(GERM)), lin(['#FFFDE6', '#FFF0B0']), { opacity: 0.85 });
  o += el(crescent(P, { dir: DARK, w: 2.6 }), c.lo, { opacity: 0.36 });
  if (kind === 'crown') o += el(crescent(t.all(blobPts(3.1, 1.9, { seed: 'd' + seed, n: 7 })), { w: 1.5, cut: 0 }), c.lo, { opacity: 0.4 });
  if (kind === 'toast') o += el(closed(t.all([[-3.4, -5.6], [0.4, -6.3], [4, -5], [2.8, -2.6], [-1.4, -2.2]])), '#A5480A', { opacity: 0.5 });
  o += el(crescent(P, { w: 2, e: 1, cut: 0.3 }), '#FFF', { opacity: 0.88 });
  return o;
}
const KINDS = [
  ['tooth', 0, 'gold'], ['tooth', 58, 'gold'], ['tooth', 205, 'gold'], ['tooth', 300, 'gold'],
  ['crown', 12, 'gold'], ['crown', 125, 'deep'], ['germ', 28, 'gold'], ['tooth', 255, 'deep'],
  ['tooth', 340, 'milk'], ['crown', 100, 'milk'], ['toast', 95, 'gold'],
];
const WEIGHT = KINDS.flatMap(([k, , t], i) => Array(k === 'toast' ? 1 : t === 'milk' ? 2 : 4).fill(i));
const use = (id, x, y) => `<use href="#${id}" x="${num(x)}" y="${num(y)}"/>`;

/** Rải hạt trong vòng tròn, ngoài trước trong sau để đống bắp vun lên. */
function heap(cx, cy, r, gap, seed, skip = () => false) {
  const R = rng(seed), P = [];
  for (let i = 0; i < 9000; i++) {
    const a = R() * Math.PI * 2, q = r * Math.sqrt(R()), x = cx + q * Math.cos(a), y = cy + q * Math.sin(a);
    if (skip(x, y) || P.some((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 < gap * gap)) continue;
    P.push([x, y, q + R.pm(7)]);
  }
  P.sort((a, b) => b[2] - a[2]);
  return P.map(([x, y]) => use('k' + R.pick(WEIGHT), x, y)).join('');
}

// ------------------------------------------------------------------ tép khô
function tep(rot, flip, seed) {
  const R = rng('t' + seed), t0 = at(0, 0, rot, 1), t = (x, y) => t0(flip ? -x : x, y), all = (P) => P.map((p) => t(...p));
  const mid = along([[-9, 3.2], [-7.5, -2.4], [-2.6, -6.2], [3, -5.4], [6.6, -1.3], [6.4, 3.4]].map(([x, y]) => [x + R.pm(0.5), y + R.pm(0.5)]), 8);
  const wid = (u) => (u < 0.06 ? 1.9 : 3.4 - 2 * u);
  const P = all(tube(mid, wid)), d = closed(P);
  const tail = closed(all([[5.8, 2.8], [3.8, 6.4], [4.6, 8.6], [6.4, 7], [8.4, 8.8], [9.2, 5.8], [7.3, 2.8]]), 0.12);
  const whisk = open(all([[-9.8, 4], [-11.6, 9], [-8.4, 13.4]])) + open(all([[-9.2, 4.6], [-7.6, 9], [-3.2, 11.4]]));
  let seg = ''; const legs = [];
  for (const i of [1, 2, 3, 4]) { const [x, y] = mid[i], k = wid(i / 7); const l = Math.hypot(x + 0.6, y - 2.5) || 1, ix = (-0.6 - x) / l, iy = (2.5 - y) / l; const a = t(x + ix * k * 0.7, y + iy * k * 0.7), b = t(x + ix * (k + 2.6) - 0.8, y + iy * (k + 2.6)); legs.push([...a, b[0] - a[0], b[1] - a[1]]); }
  for (const i of [2, 3, 4, 5]) { const a = mid[i - 1], b = mid[i + 1], [x, y] = mid[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, k = wid(i / 7) + 0.4; seg += open(all([[x + nx * k, y + ny * k], [x + 0.8, y], [x - nx * k, y - ny * k]])); }
  const eye = t(-7.5, 1.8);
  return line(whisk, '#C8461A', 0.7) + dabs(legs, '#C2410F', 1) + el(d + tail, '#5E1C02', { opacity: 0.5, transform: 'translate(1.1 1.9)' }) +
    el(tail, lin(['#FF8A4A', '#C93C10'])) + el(d, lin(['#FFB47C', '#F5662E', '#C23A0E'])) + clip(d, line(seg, '#A62B06', 1, { opacity: 0.75 })) +
    el(crescent(P, { dir: DARK, w: 1.8 }), '#8A1F04', { opacity: 0.4 }) + el(crescent(P, { w: 1.3, e: 0.7, cut: 0.3 }), '#FFF1DE', { opacity: 0.9 }) + circ(...eye, 0.95, '#2C0E04');
}
const TEP = [[0, 0], [140, 0], [40, 1]];

// ------------------------------------------------------------------ hành lá cắt xéo
function hanh(rot, len, seed) {
  const R = rng('h' + seed), t = at(0, 0, rot), P = t.all(tube([[-len / 2, R.pm(0.8)], [0, R.pm(1.4)], [len / 2, R.pm(0.8)]], 2.4));
  return body(P, { fill: lin(['#8FDB45', '#3FA93A', '#1A7A32']), sh: 0.4, shC: '#4A2A04', shD: [0.9, 1.6], soft: false }) + line(open(t.all([[-len * 0.42, -0.5], [len * 0.4, -0.5]])), '#E2FBAE', 0.9, { opacity: 0.85 });
}
function khoanh(rot, r, k, dark) {
  return elli(0.9, 1.6, r, r * k, '#4A2A04', rot, { opacity: 0.4 }) + elli(0, 0, r, r * k, lin(dark ? ['#5CC24A', '#27953A', '#15702E'] : ['#A5E35A', '#62BC3C', '#349A3A']), rot) +
    elli(0, 0, r * 0.62, r * k * 0.58, dark ? '#CDEF9C' : '#F0FBCB', rot) + elli(0.3, 0.4, r * 0.3, r * k * 0.26, '#4E9A3A', rot, { opacity: 0.6 }) + circ(-r * 0.55, -r * k * 0.62, 0.55, '#F4FFDC');
}
const HANH = [khoanh(20, 4, 0.82, 1), khoanh(110, 3.6, 0.74, 0), khoanh(150, 4.3, 0.7, 1), hanh(28, 13, 1), hanh(-50, 12, 2)];

// ------------------------------------------------------------------ muỗng gỗ
const SP = at(153, 101, -50);
function spoon() {
  const L = [[-27, 0], [-24.6, -10], [-15, -17], [-1, -18.6], [12, -15.4], [22, -8.6], [32, -4.6], [52, -4], [80, -4.6], [98, -5.6], [105, -3.6], [107, 0], [105, 3.6], [98, 5.6], [80, 4.6], [52, 4], [32, 4.6], [22, 8.6], [12, 15.4], [-1, 18.6], [-15, 17], [-24.6, 10]];
  const P = SP.all(L), d = closed(P), I = SP.all([[-23, 0], [-20.6, -8.6], [-12, -14], [-1, -15.2], [9, -12.6], [17, -7], [20, 0], [17, 7], [9, 12.6], [-1, 15.2], [-12, 14], [-20.6, 8.6]]), di = closed(I);
  const grain = [-2.2, 0.2, 2.1].map((q) => open(SP.all([[27, q * 0.9], [50, q * 0.7 + 0.5], [76, q - 0.4], [102, q * 1.1]]))).join('');
  return el(d, '#6B2E04', { opacity: 0.2, transform: 'translate(3.6 5.4)' }) + el(d, '#6B2E04', { opacity: 0.34, transform: 'translate(1.7 2.9)' }) +
    el(d, linU(['#F2C68B', '#D9974F', '#A9652A'], ...SP(40, -14), ...SP(40, 14))) + clip(d, line(grain, '#8A4B1A', 0.8, { opacity: 0.5 })) +
    el(crescent(P, { dir: DARK, w: 2.4 }), '#6E3610', { opacity: 0.4 }) + el(crescent(P, { w: 1.7, e: 0.8, cut: 0.3 }), '#FFEFD0', { opacity: 0.85 }) +
    el(di, linU(['#9A5A24', '#C98741', '#E9B675'], ...SP(4, -17), ...SP(-8, 16)));
}

// ------------------------------------------------------------------ cục bơ đang chảy
const BX = 91, BY = 103;
function butter() {
  const t = at(BX, BY, -7, 1.1), melt = t.all([[-26, 3], [-26, -8], [-16, -12], [-5, -18.5], [7, -16.5], [19, -13], [26, -4], [23, 6], [30, 15], [28, 23], [19, 20], [12, 23], [10, 34], [4, 39], [-2, 33], [-5, 24.5], [-16, 20], [-25, 24], [-28, 15]]);
  const top = t.all([[-20.4, -1.6], [-18, -4.4], [-3, -14], [2, -14.4], [18.4, -5], [20, -1.6], [17.4, 1.6], [3, 9.6], [-1.6, 9.8], [-18, 1.4]]);
  const all = t.all([[-20.4, -1.6], [-18, -4.4], [-3, -14], [2, -14.4], [18.4, -5], [20, -1.6], [20.6, 7], [19, 11.6], [11, 17.4], [3, 21.6], [-2, 22], [-11, 17.6], [-19.4, 12.4], [-21, 7]]);
  const right = t.all([[0.6, 9.6], [18, 1], [22, -4], [24, 14], [2, 26]]);
  return el(closed(melt), '#8A4304', { opacity: 0.3, transform: 'translate(1 1.8)' }) + el(closed(melt), lin(['#FFE970', '#FFD02E', '#F2A010']), { opacity: 0.74 }) +
    el(crescent(melt, { w: 1.7, e: 1.2, cut: 0.35 }), '#FFFFF0', { opacity: 0.9 }) + el(crescent(melt, { dir: DARK, w: 2.2, e: 0.6 }), '#D07808', { opacity: 0.5 }) +
    el(closed(all), '#8A4304', { opacity: 0.32, transform: 'translate(2 3)' }) + el(closed(all), lin(['#FFF3A6', '#FFE27A', '#F9CB4A'])) + clip(closed(all), el(closed(right, 0.05), '#EDAE2C', { opacity: 0.62 })) +
    el(closed(top, 0.13), lin(['#FFFFF4', '#FFFBD2', '#FFF0A0'])) + el(crescent(top, { w: 1.8, e: 0.6 }), '#FFF') +
    line(open(t.all([[-15.5, 5.6], [-15.2, 10]])) + open(t.all([[-10, 8.6], [-9.8, 11.4]])), '#FFFFF0', 2, { opacity: 0.9 });
}

// ------------------------------------------------------------------ tương ớt
function sauce() {
  // vệt xịt lượn sóng từ chai tương, ôm theo thành tô
  const Z = Array.from({ length: 34 }, (_, i) => {
    const u = i / 33, w = Math.sin(u * Math.PI * 6.5), a = ((150 - 80 * u + 1.6 * Math.sin(u * 13)) * Math.PI) / 180, r = 53 + (6.6 - 2.4 * u) * Math.tanh(2.1 * w);
    return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  });
  const d = open(Z), up = (k) => ({ transform: `translate(${k})` }), drops = [[...Z[0], 3.3], [...Z[33], 2.9], [Z[33][0] + 8, Z[33][1] - 2.5, 1.8], [Z[0][0] - 5.5, Z[0][1] - 6, 1.6]];
  const dot = (c, k) => drops.map(([x, y, r]) => circ(x, y, r - k, c)).join('');
  return line(d, '#6B1602', 5, { opacity: 0.42, ...up('1.1 2') }) + line(d, '#B0170A', 5) + dot('#B0170A', 0) + g(line(d, '#EF3718', 3.8) + dot('#EF3718', 0.6), up('-.4 -.5')) +
    line(d, '#FFD3C0', 1, { opacity: 0.9, 'stroke-dasharray': '6 5', ...up('-1.1 -1.3') });
}

export default () => {
  const grp = (p, list) => list.map((c, i) => `<g id="${p}${i}">${c}</g>`).join('');
  const defs = `<defs>${grp('k', KINDS.map(([k, r, t], i) => kernel(k, r, t, i)))}${grp('t', TEP.map(([r, f], i) => tep(r, f, i)))}${grp('h', HANH)}</defs>`;
  const inSpoon = (x, y) => { const dx = x - 153, dy = y - 101, a = (50 * Math.PI) / 180, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a); return (u / 24) ** 2 + (v / 15) ** 2 < 1; };
  const nearButter = (x, y) => ((x - BX) / 20) ** 2 + ((y - BY - 4) / 15) ** 2 < 1;
  return svg([
    defs,
    bowl(CX, CY, R0, { kind: 'green' }),
    circ(CX, CY, RI, '#C9730C'),
    clip(closed(at(CX, CY).all(blobPts(RI + 1, RI + 1, { wob: 0, rough: 0, n: 14 }))), heap(CX, CY, RI - 1, 10, 'nen', (x, y) => Math.hypot(x - CX, y - CY) < RI * 0.68) + heap(CX, CY, RI * 0.66, 14.5, 'day', nearButter) +
      circ(CX, CY, RI + 6, radU([[0.62, '#A85204', 0], [0.92, '#A85204', 0.3]], CX - 2, CY - 2, RI + 6)) + bowlShade(CX, CY, RI + 1, { o: 0.42 })),
    // vài hạt tràn lên thành tô phía gần người ăn
    [[-13, 0, 2], [3, 3, 7], [17, -3, 10], [38, 1, 5], [49, 4, 3], [63, -2, 1], [83, 0, 0], [94, 3, 6], [108, -3, 2], [128, 1, 7], [139, -3, 4], [156, 0, 8]].map(([a, q, k]) => use('k' + k, ...arcPts(CX, CY, RI + q, a, a, 2)[0])),
    heap(CX + 2, CY + 3, RI * 0.83, 11, 'vun', (x, y) => nearButter(x, y) || inSpoon(x, y)),
    spoon(),
    // hạt nằm trong lòng muỗng và vài hạt đè lên mép muỗng
    [[-12, -6, 1], [-13, 5, 7], [-3, -7, 5], [-3, 7, 3], [7, -4, 2], [7, 4, 4], [-5, 0, 8]].map(([u, v, k]) => use('k' + k, ...SP(u, v))),
    use('t1', ...SP(1, 0)),
    [[-29, 2, 6], [-24, 14, 3]].map(([u, v, k]) => use('k' + k, ...SP(u, v))),
    sauce(),
    butter(),
    // tép khô
    [[2, 62, 77], [0, 119, 68], [1, 45, 113], [2, 137, 140], [0, 168, 152], [1, 91, 201], [2, 149, 184], [0, 54, 146], [1, 104, 151]].map(([k, x, y]) => use('t' + k, x, y)),
    // hành lá
    [[0, 52, 88], [1, 82, 62], [2, 98, 69], [1, 138, 83], [0, 128, 92], [2, 60, 128], [1, 45, 131], [0, 120, 139], [1, 152, 131], [2, 153, 160], [0, 171, 132], [1, 178, 142], [1, 123, 189], [0, 113, 201], [2, 77, 184], [1, 66, 170], [0, 128, 166], [1, 160, 167]].map(([k, x, y]) => use('h' + k, x, y)),
    [[3, 141, 62], [4, 40, 99], [4, 87, 158], [4, 171, 165], [3, 121, 127], [3, 131, 201]].map(([k, x, y]) => use('h' + k, x, y)),
  ], { shadow: { cx: CX, cy: CY, r: R0 } });
};
