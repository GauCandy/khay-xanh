// Cơm tôm rim thịt: tôm đất rim ba rọi xém cạnh, cơm trắng, rau muống xào tỏi.
import { svg, rng, at, closed, open, lin, linU, clip, el, line, elli, dabs, inset, tube, lerp, num, along, scatter, LIGHT, DEG, plate, riceMound } from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];
/** Mảng tối dưới-phải và viền sáng trên-trái: dùng lại chính đường viền d, xê dịch rồi cắt trong thân nên rất nhẹ. */
const shade = (d, w, lo, loO, hi, hiW, hiO, inner = '') => clip(d, inner + line(d, lo, w, { opacity: loO, ...mv(-w * 0.24, -w * 0.36) }) + line(d, hi, hiW, { opacity: hiO, ...mv(hiW * 0.36, hiW * 0.52) }));
const mv = (x, y) => ({ transform: `translate(${num(x)} ${num(y)})` });

/** Tôm đất còn vỏ, rim keo: từng đốt vỏ gối nhau, chân bụng, đuôi xoè, đầu cắt lộ thịt. turn = độ cuộn. */
function tomRim(x, y, { rot = 0, s = 1, flip = false, turn = 215 } = {}) {
  const N = 48, L = 62, m = flip ? -1 : 1;
  const raw = [[0, 0]]; let a = -110 * DEG;
  for (let i = 1; i <= N; i++) { const u = i / N; a += ((turn * DEG) / N) * (0.72 + 0.56 * Math.sin(Math.PI * u)) * 0.93; const p = raw[i - 1]; raw.push([p[0] + Math.cos(a) * (L / N), p[1] + Math.sin(a) * (L / N)]); }
  const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]), ox = (Math.min(...xs) + Math.max(...xs)) / 2, oy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const t0 = at(x, y, rot, s), mid = raw.map(([p, q]) => t0((p - ox) * m, q - oy));
  const nor = mid.map((_, i) => { const p = mid[Math.max(0, i - 1)], q = mid[Math.min(N, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [(dy / l) * m, (-dx / l) * m, dx / l, dy / l]; });
  const W = (u) => s * (u < 0.12 ? lerp(7.8, 9.2, u / 0.12) : lerp(9.2, 3.8, ((u - 0.12) / 0.88) ** 1.25));
  // điểm tại u dọc thân, h: -1 bụng .. 1 lưng, k: đẩy về phía đuôi
  const pt = (u, h, k = 0) => { const i = Math.round(Math.min(1, Math.max(0, u)) * N), w = W(u) * h, n = nor[i]; return [mid[i][0] + n[0] * w + n[2] * k * s, mid[i][1] + n[1] * w + n[3] * k * s]; };
  let o = '';
  // đuôi xoè 5 cánh
  const e = pt(1, 0), ang = Math.atan2(nor[N][3], nor[N][2]) / DEG;
  let fan = '', veins = [];
  for (const [da, len, wd] of [[-50, 13.4, 3.7], [47, 12.8, 3.6], [-24, 15.4, 3.7], [23, 15, 3.6], [0, 11.4, 2.8]]) {
    const q = at(e[0], e[1], ang + da, s), v0 = q(3, 0), v1 = q(len * 0.86, 0);
    fan += closed(q.all([[-1, 0], [len * 0.5, -wd], [len * 0.97, -wd * 0.6], [len * 0.97, wd * 0.6], [len * 0.5, wd]]));
    veins.push([...v0, v1[0] - v0[0], v1[1] - v0[1]]);
  }
  o += el(fan, '#3A1003', { opacity: 0.36, ...mv(1.3, 2.3) }) + el(fan, lin(['#FF9A4E', '#E24E14', '#A02406'])) + line(fan, '#5E1503', 0.8, { opacity: 0.55 }) + dabs(veins, '#FFC08A', 0.9 * s, { opacity: 0.8 });
  // chân bơi co dưới bụng
  const legs = [0.12, 0.21, 0.3, 0.39, 0.49, 0.6].map((u) => { const p = pt(u, -0.85), q = pt(u + 0.05, -1.5, 1); return [...p, q[0] - p[0], q[1] - p[1]]; });
  o += dabs(legs, '#6B1A04', 3 * s, { opacity: 0.6 }) + dabs(legs, '#F0803C', 1.7 * s);
  // thân: viền lưng nhấp nhô theo từng đốt vỏ
  const K = [0, 0.19, 0.36, 0.53, 0.69, 0.84, 1];
  const back = [pt(0, 0.96)], belly = [];
  for (let i = 0; i < 6; i++) { back.push(pt((K[i] + K[i + 1]) / 2, 1.07), pt(K[i + 1], i === 5 ? 0.95 : 0.99)); if (i % 2 === 0) belly.unshift(pt(K[i], -1), pt(K[i + 1], -1.04)); }
  belly.unshift(pt(1, -0.95));
  const d = closed([...back, ...belly]);
  o += el(d, '#3A1003', { opacity: 0.2, ...mv(2.6, 4.6) }) + el(d, '#3A1003', { opacity: 0.42, ...mv(1.7, 3) }) + el(d, lin([[0, '#FFC677'], [0.36, '#FF913C'], [0.7, '#EB5C1C'], [1, '#B43A10']]));
  // mép sau đốt vỏ, vệt keo bóng
  let ed = '', g1 = '', g2 = '';
  for (let i = 0; i < 6; i++) {
    const u0 = K[i], u1 = K[i + 1];
    if (i < 5) ed += open([pt(u1, 0.98), pt(u1, 0.1, 2.5), pt(u1, -1.04, 0.9)], 0.24);
    const c = nor[Math.round(((u0 + u1) / 2) * N)], z = c[0] * LIGHT[0] + c[1] * LIGHT[1], h = Math.sign(z) * lerp(0.2, 0.58, Math.abs(z));
    if (Math.abs(z) > 0.3) { const l = open([0.3, 0.55, 0.82].map((v) => pt(lerp(u0, u1, v), h))); if (Math.abs(z) > 0.72) g1 += l; else g2 += l; }
  }
  o += shade(d, 5.4 * s, '#7A1A04', 0.36, '#FFE0A8', 1.7 * s, 0.75, line(ed, '#A02A08', 4.4 * s, { opacity: 0.42 }) + line(ed, '#FFCB90', 1.1 * s, { opacity: 0.92 }));
  // mặt cắt đầu lộ thịt tôm
  const f = pt(0, 0), fa = Math.atan2(nor[0][3], nor[0][2]) / DEG;
  o += elli(...f, 3.7 * s, 7.8 * s, lin(['#FFF3DA', '#FFD2A0', '#EC9656']), fa) + elli(...pt(0, 0.05, -0.2), 1.6 * s, 4.6 * s, '#F2A062', fa, { opacity: 0.5 });
  return o + line(g1, '#FFFFFF', 2.7 * s, { opacity: 0.88 }) + line(g2, '#FFFFFF', 1.5 * s, { opacity: 0.75 });
}

/** Lát ba rọi rim xém cạnh: bì, mỡ trong, nạc nâu xen lớp, có bề dày. */
function baRoi(x, y, { rot = 0, s = 1, w = 44, h = 26, seed = 1 } = {}) {
  const R = rng('br' + seed), t = at(x, y, rot, s), a = w / 2, b = h / 2, bow = R.r(1.5, 3.5);
  const j = ([p, q]) => [a * p + R.pm(0.9), b * q - bow * (1 - p * p) + bow * 0.5 + R.pm(0.7)];
  const P = t.all([[-0.98, -0.72], [-0.5, -1.02], [0.1, -0.94], [0.62, -1.05], [1, -0.62], [1.02, 0.55], [0.6, 1], [-0.2, 1.04], [-0.88, 0.86], [-1.03, 0.1]].map(j));
  const d = closed(P), row = (q) => [-1.12, -0.4, 0.3, 1.12].map((p) => j([p, q + R.pm(0.12)]));
  const strip = (q0, q1, col) => el(closed(t.all([...row(q0), ...row(q1).reverse()]), 0.14), col);
  const fib = Array.from({ length: 13 }, (_, i) => { const p = t(...j([R.r(-0.9, 0.7), i % 2 ? R.r(-0.22, -0.02) : R.r(0.28, 0.48)])), v = t(R.r(3, 7), R.pm(0.8)); return [...p, v[0] - x, v[1] - y]; });
  let o = el(d, '#2E0C02', { opacity: 0.36, ...mv(3, 5.6) }) + el(d, '#4A1705', mv(1.4, 2.8)) + el(d, lin(['#DB6A45', '#B14322', '#7C230D']));
  let tex = strip(-0.62, -0.28, lin(['#FFEDBE', '#FFCF80', '#E89B42'])) + strip(0.04, 0.22, lin(['#FFE3A6', '#F7BC68', '#D98835'])) + strip(0.54, 0.76, lin(['#FFE9B4', '#F9C273', '#DB8D38']));
  tex += line(open(t.all(row(-1))), '#7A2606', b * 0.7 * s) + line(open(t.all(row(-0.82))), '#F09A48', 1.3 * s, { opacity: 0.8 });
  tex += dabs(fib.slice(0, 8), '#5A1B08', 1.1 * s, { opacity: 0.5 }) + dabs(fib.slice(8), '#F2A163', 0.9 * s, { opacity: 0.75 });
  // cạnh xém
  tex += line(d, '#3D1203', 3.8 * s, { opacity: 0.46 });
  o += shade(d, 5.4 * s, '#3A1002', 0.42, '#FFE0A8', 1.8 * s, 0.85, tex);
  const G = [[[-0.7, -0.6], [-0.4, -0.68], [-0.08, -0.66]], [[0.12, -0.65], [0.22, -0.65]], [[0.3, 0.04], [0.5, 0.0], [0.7, 0.06]]];
  return o + line(G.map((q) => open(t.all(q.map(([p, v]) => [a * p, b * v - bow * (0.5 - p * p)])))).join(''), '#FFFFFF', 1.9 * s, { opacity: 0.85 });
}

/** Lá rau muống xào héo mềm, thon dài, cong theo sống lá. */
function laMuong(p0, p1, p2, w, tone) {
  const M = along([p0, p1, p2], 5), T = tube(M, (u, i) => w * [0, 0.95, 1, 0.68, 0][i], { cap: false }), up = T.slice(1, 4), dn = T.slice(6, 9), d = closed([M[0], ...up, M[4], ...dn]);
  const c = [['#79CC40', '#2F9238', '#125A2A'], ['#5AB23A', '#227E34', '#0C4A24'], ['#98DF50', '#45AA3E', '#1A6A2E']][tone];
  // nửa lá phía khuất sáng
  const n = [M[4][1] - M[0][1], M[0][0] - M[4][0]], side = n[0] * LO[0] + n[1] * LO[1] > 0 ? up : dn.reverse();
  return el(d, '#0F2408', { opacity: 0.42, ...mv(1.4, 2.5) }) + el(d, lin(c)) + el(closed([M[0], ...side, M[4], M[3], M[2], M[1]]), '#073B1C', { opacity: 0.36 }) + line(open([M[0], M[2], M[3]]), '#D6F59B', 1, { opacity: 0.85 });
}

/** Rau muống xào tỏi: bó cọng rỗng bóng mỡ, lá rũ. */
function rauMuong() {
  const R = rng('muong');
  const bed = closed([[116, 52], [140, 45], [166, 52], [186, 74], [192, 104], [180, 116], [150, 104], [120, 82]]);
  let o = el(bed, '#12300F', { opacity: 0.32, ...mv(2.2, 4) }) + el(bed, lin(['#2E8E36', '#1B6A2C', '#0C4522']));
  const lv = [
    [[138, 54], [122, 43], [103, 47], 4.9, 1], [[148, 52], [158, 37], [179, 42], 5, 0], [[166, 62], [186, 58], [197, 76], 5, 2], [[182, 84], [198, 90], [199, 112], 4.9, 0],
  ];
  for (const [a, b, c, w, t] of lv) o += laMuong(a, b, c, w, t);
  const stems = [
    [[118, 50], [142, 51], [168, 65], [190, 98]], [[110, 61], [134, 59], [160, 74], [182, 112]], [[114, 73], [136, 75], [154, 90], [166, 116]],
    [[122, 88], [138, 70], [162, 58], [184, 70]], [[130, 44], [148, 60], [160, 84], [178, 118]], [[118, 66], [148, 67], [170, 84], [194, 92]],
  ];
  const ends = [];
  stems.forEach((g, i) => {
    const G = g.map(([a, b]) => [a + R.pm(2), b + R.pm(2)]), d = open(G), w = R.r(5.4, 6.6);
    o += line(d, '#0F2F12', w + 1.2, { opacity: 0.45, ...mv(1.4, 2.4) }) + line(d, '#2E7D2C', w) + line(d, i % 2 ? '#7CC843' : '#96DB54', w * 0.68, mv(-0.4, -0.5)) + line(d, '#F6FFD6', w * 0.2, { opacity: 0.95, 'stroke-dasharray': `${i * 3 + 14} 6 ${20 - i} 9`, ...mv(-0.9, -1.2) });
    if (i !== 4) ends.push([G[0], Math.atan2(G[1][1] - G[0][1], G[1][0] - G[0][0]) / DEG, w]);
  });
  for (const [p, a, w] of ends) o += elli(p[0], p[1], w * 0.36, w * 0.56, '#E2F7AE', a) + elli(p[0], p[1], w * 0.17, w * 0.32, '#2E7D2C', a);
  for (const [a, b, c, w, t] of [[[146, 64], [162, 53], [184, 58], 4.6, 2], [[150, 92], [166, 82], [188, 88], 4.8, 1], [[143, 56], [131, 68], [134, 90], 4.7, 0]]) o += laMuong(a, b, c, w, t);
  return o + toi([[140, 54, 3.2], [162, 74, 4], [150, 80, 3], [174, 78, 3.1], [127, 64, 3], [170, 98, 3.4], [184, 104, 2.8], [146, 68, 2.5], [122, 80, 2.8]], 'rm');
}
/** Tỏi băm phi vàng. */
function toi(list, seed) {
  const R = rng('toi' + seed), S = ['', '']; const hi = [];
  list.forEach(([x, y, r], i) => { S[i % 2] += closed(at(x, y, R.r(0, 180), r / 3).all([[-3, -0.6], [0.2, -2.4], [3, -0.8], [1.6, 2], [-1.8, 1.9]]), 0.12); hi.push([x - r * 0.3, y - r * 0.35, r * 0.25, 0]); });
  return S.map((d) => el(d, '#1E2A08', { opacity: 0.42, ...mv(0.9, 1.6) })).join('') + el(S[0], '#FFE08A') + el(S[1], '#F6C45C') + dabs(hi, '#FFFBE6', 1.5);
}
/** Hành lá xắt khoanh: vòng xanh lõi nhạt, gộp chấm nét tròn cho nhẹ. */
function hanh(list) {
  const p = list.map(([x, y, a]) => [x, y, Math.cos(a) * 1.3, Math.sin(a) * 1.3]);
  return dabs(p, '#2A1204', 6, { opacity: 0.4, ...mv(0.9, 1.7) }) + dabs(p.filter((_, i) => i % 3), '#2F9E3C', 6) + dabs(p.filter((_, i) => i % 3 === 0), '#6FC43E', 6) + dabs(p, '#D8F5A4', 3.7) + dabs(p, '#4E9A3A', 1.5, { opacity: 0.75 });
}

/** Nước rim keo sánh loang dưới đáy, ngấm sang cơm. */
function nuocRim() {
  const P = [[70, 136], [84, 118], [106, 108], [130, 100], [160, 101], [186, 110], [201, 130], [203, 152], [193, 172], [172, 188], [146, 196], [116, 194], [92, 184], [76, 166], [67, 150]].map(([a, b], i) => [a + [0, 2, -2][i % 3], b + [1, -2, 0, 2][i % 4]]);
  const d = closed(P);
  return el(closed(inset(P, -3)), '#E0892F', { opacity: 0.36 }) + el(d, lin(['#B4561A', '#7A2F0B', '#4C1805'])) + shade(d, 5, '#F9A64E', 0.7, '#FFC97F', 2.6, 0.85, dabs(scatter(P, 18, rng('rim'), 10), '#FFB866', 2.2, { opacity: 0.6 }) + line('M118 156c4-4 10-5 15-3M160 168c5-1 9 0 12 3M150 122c5-3 11-3 16 0M108 146c2-3 5-4 8-4M178 160c3 1 5 3 6 6', '#FFD79A', 2.2, { opacity: 0.7 }));
}

/** Lát ớt hiểm xéo: vỏ đỏ, ruột nhạt, hạt vàng. */
const ot = (x, y, r, rot) => elli(x + 0.9, y + 1.7, r, r * 0.74, '#3A0E04', rot, { opacity: 0.42 }) + elli(x, y, r, r * 0.74, lin(['#FF6B45', '#E32812', '#A8150A']), rot) + elli(x, y, r * 0.62, r * 0.42, '#FFC79C', rot) + dabs([[x - r * 0.2, y], [x + r * 0.22, y + 0.3]], '#FFF3C4', r * 0.26);

export default () => {
  const R = rng('com-tom-rim');
  // mép dưới-phải của ụ cơm khuất sau tôm nên cắt gọn cho nhẹ file
  const rice = [[44, 118], [40, 96], [46, 74], [60, 57], [80, 47], [101, 46], [117, 55], [128, 70], [134, 88], [134, 104], [118, 112], [98, 120], [84, 132], [76, 146], [64, 146], [51, 134]];
  const pepper = scatter([[92, 122], [150, 108], [192, 130], [184, 168], [130, 188], [84, 164]], 20, R, 8);
  const art = svg([
    plate(120, 118, 104, { kind: 'enamel' }),
    rauMuong(),
    riceMound(0, 0, { pts: rice, seed: 'tomrim', loose: 5, density: 0.84 }),
    nuocRim(),
    baRoi(93, 125, { rot: -34, seed: 1 }),
    baRoi(178, 116, { rot: 34, seed: 2 }),
    baRoi(98, 180, { rot: 26, seed: 3, w: 42 }),
    tomRim(136, 111, { rot: -14, s: 1.06, turn: 205 }),
    tomRim(187, 147, { rot: 70, s: 1.04, turn: 215 }),
    tomRim(89, 154, { rot: -62, s: 1.04, turn: 218 }),
    baRoi(139, 143, { rot: -14, seed: 4, w: 45, h: 28 }),
    tomRim(166, 177, { rot: 20, s: 1.06, turn: 208, flip: true }),
    tomRim(124, 174, { rot: -28, s: 1.06, turn: 212 }),
    dabs(pepper, '#2A0E04', 1.5, { opacity: 0.75 }),
    toi([[112, 132, 3], [158, 134, 3], [146, 160, 3], [184, 168, 2.8], [106, 166, 2.8]], 'h'),
    hanh([[122, 138, 0.4], [150, 150, 2], [166, 156, 1], [108, 150, 0.2], [140, 126, 2.6], [172, 132, 1.4], [142, 186, 0.6], [88, 138, 2.2], [152, 170, 0.1], [196, 158, 1.8]]),
    ot(131, 152, 5.6, 20), ot(163, 144, 5, -30),
  ], { shadow: { cx: 120, cy: 118, r: 104 } });
  // nét tròn đầu đặt một lần ở thẻ gốc cho nhẹ file
  const cap = ' stroke-linecap="round" stroke-linejoin="round"';
  // clipPath trỏ lại đường viền đã có trong defs
  const ids = new Map([...art.matchAll(/<path id="(\w+)" d="([^"]+)"\/>/g)].map((q) => [q[2], q[1]]));
  const lean = art.replace(/(<clipPath id="\w+">)<path d="([^"]+)"\/>/g, (all, open0, d) => (ids.has(d) ? `${open0}<use href="#${ids.get(d)}"/>` : all));
  return lean.replaceAll(cap, '').replace('<svg', '<svg' + cap).replaceAll('#FFFFFF', '#FFF');
};
