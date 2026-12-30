// Bánh mì thịt nguội: ổ bánh nằm chéo trên giấy kẻ ô, xẻ dọc, nhân đầy tràn mép.
import {
  svg, rng, at, blobPts, tube, resample, scatter, inset, inPoly, crescent, closed, open, poly, lin, linU, el, g, line, dabs, body, num,
  paperLiner, chilliSlice, lerp, LIGHT, TAU, DEG, along,
} from '../kit.mjs';

const ROT = -35;
const t = at(118, 118, ROT); // trục x cục bộ chạy dọc ổ bánh, y âm là phía nắp (phía sáng)
const LO = [-LIGHT[0], -LIGHT[1]];
const across = (stops, y0, y1) => linU(stops, ...t(0, y0), ...t(0, y1));

// ------------------------------------------------------------------ vỏ bánh
const TOP = [[-117, 7], [-114, -9], [-101, -25], [-77, -38.5], [-43, -47.5], [-4, -51], [37, -48.5], [71, -39.5], [97, -25], [111, -9], [115, 6]];
const LID = [...TOP, [101, -2], [72, -13], [36, -20], [-2, -22.5], [-40, -20.5], [-74, -12.5], [-103, 0]];
const LIP = [[-108, 9], [-86, 17], [-50, 23.5], [-8, 26.5], [34, 25.5], [70, 19.5], [94, 12.5], [112, 6]];
const UNDER = [[113, 19], [101, 33], [75, 44], [38, 51], [-6, 53.5], [-48, 50], [-83, 41], [-106, 28], [-116, 14]];
const BASE = [...LIP, ...UNDER];

/** Vết rạn vỏ, chỉ giữ vết nằm trọn trong đa giác keep. */
function crackle(R, box, n, keep) {
  let d = '';
  for (let i = 0; i < n; i++) {
    let x = R.r(box[0], box[2]), y = R.r(box[1], box[3]), a = R.pm(0.45) - 0.1;
    const pts = [[x, y]];
    for (let k = 0; k < 2; k++) { a += R.pm(0.8); x += Math.cos(a) * R.r(4, 8); y += Math.sin(a) * R.r(2.5, 5); pts.push([x, y]); }
    const T = t.all(pts);
    if (T.every((p) => inPoly(keep, ...p))) d += poly(T, false);
  }
  return d;
}

function crust(L, { fill, seed, box, cracks }) {
  const R = rng('crust' + seed), P = t.all(L), d = closed(P), Q = resample(P, 22);
  const ends = el(d, linU([[0, '#8F4A1A', 0.8], [0.09, '#9A5420', 0.42], [0.24, '#A85E22', 0], [0.78, '#A85E22', 0], [0.92, '#9A5420', 0.45], [1, '#8F4A1A', 0.85]], ...t(-117, 0), ...t(115, 0)));
  const safe = inset(P, 5), toast = scatter(safe, 22, R, 13).map(([x, y]) => [x, y, R.r(5, 9), -R.r(4, 6)]).filter(([x, y, a, b]) => inPoly(safe, x + a, y + b));
  return el(d, fill) + ends +
    dabs(toast, '#B25C16', 6, { opacity: 0.12 }) + line(crackle(R, box, cracks, inset(P, 3)), '#7C3F12', 0.8, { opacity: 0.26 }) +
    el(crescent(Q, { dir: LO, w: 6 }), '#7A3A10', { opacity: 0.3 });
}

/** Đường rạch nở bung: ruột nhạt, gờ vỏ cháy phía trên. */
function score(x, y, len, a, h, seed) {
  const R = rng('sc' + seed), q = at(x, y, a), b = len / 2;
  const L = [[-b, 1.4], [-b * 0.5, -h * 0.75], [b * 0.1, -h], [b * 0.62, -h * 0.72], [b, -1], [b * 0.55, h * 0.66], [-b * 0.05, h * 0.92], [-b * 0.6, h * 0.76]].map(([m, n]) => t(...q(m + R.pm(1), n + R.pm(0.4))));
  const d = closed(L), top = open(L.slice(0, 5));
  const fibre = Array.from({ length: 7 }, (_, i) => { const m = lerp(-b * 0.7, b * 0.7, i / 6) + R.pm(1.5), n = h * 0.6 * (1 - (m / b) ** 2); return poly([t(...q(m - 2.4, n)), t(...q(m + 2.4, -n))], false); }).join('');
  return el(d, across(['#E8B663', '#FBE7B8', '#FFF6DC', '#F8DA9C'], -50, -23)) + line(fibre, '#D09A4E', 0.9, { opacity: 0.3 }) +
    line(top, '#8F4A1A', 2.6, { opacity: 0.8 }) + line(top, '#FFE6A8', 1.3, { transform: 'translate(-1.4 -2)' }) + line(open([...L.slice(4), L[0]]), '#BF7526', 1.1, { opacity: 0.55 });
}

/** Cung ngắn một nét: a -> b, võng qua c. */
const bow = (a, c, b) => `M${num(a[0])} ${num(a[1])}q${num(c[0] - a[0])} ${num(c[1] - a[1])} ${num(b[0] - a[0])} ${num(b[1] - a[1])}`;

// ------------------------------------------------------------------ nhân
// Lát thịt: vẽ vài mẫu quanh gốc rồi đặt lại bằng <use>, xoay ít nên hướng sáng vẫn đúng.
/** Lát chả lụa trắng ngà, vỏ hơi vàng, có lỗ li ti. */
function cha(seed) {
  const R = rng('cha' + seed), P = at(0, 0, ROT).all(blobPts(20, 18.4, { seed: 'ch' + seed, n: 11, wob: 0.03 })), I = inset(P, 1.3), pits = scatter(inset(P, 3.4), 14, R, 4.6);
  return body(P, { fill: '#CB9A63', sh: 0.42, shD: [1.7, 2.3] }) + el(closed(I), lin(['#FFFBF2', '#FEEBD5', '#F0CAA6'])) +
    dabs(pits.slice(0, 8), '#C58F66', 1.6, { opacity: 0.55 }) + dabs(pits.slice(8), '#FFFFFF', 1.9) + el(crescent(I, { w: 2.2, e: 1, cut: 0.3 }), '#FFFFFF', { opacity: 0.9 });
}
/** Lát thịt nguội cuộn: viền da đỏ cam, vòng mỡ trắng xoáy trong nạc hồng. */
function ham(seed) {
  const R = rng('ham' + seed), c = at(0, 0, ROT), P = c.all(blobPts(20, 18.4, { seed: 'hm' + seed, n: 12, wob: 0.05, rough: 0.7 })), I = inset(P, 1.9);
  const sp = open(Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * TAU * 1.35 + seed * 1.3, k = lerp(0.72, 0.16, i / 11) + R.pm(0.03); return c(Math.cos(a) * 20 * k, Math.sin(a) * 18.4 * k); }));
  return body(P, { fill: lin(['#F0602F', '#CB371D', '#931F12']), sh: 0.44, shD: [1.7, 2.3], shC: '#4A1204' }) + el(closed(I), lin(['#FFB3A2', '#F78A7E', '#DC605C'])) +
    line(sp, '#B93D3C', 3.4, { opacity: 0.35, transform: 'translate(.6 1.1)' }) + line(sp, '#FFEDE0', 2.6) +
    dabs(scatter(inset(P, 4), 7, R, 6).map(([p, q]) => [p, q, R.pm(2.6), R.pm(2)]), '#FFE0D2', 1.3, { opacity: 0.8 }) + el(crescent(I, { w: 1.9, e: 0.5, cut: 0.35 }), '#FFF3EC', { opacity: 0.85 });
}
const place = (id, [x, y], rot, sx, sy = sx) => `<use href="#${id}" transform="translate(${num(x)} ${num(y)})rotate(${num(rot)})scale(${sx.toFixed(2)}${sy === sx ? '' : ' ' + sy.toFixed(2)})"/>`;
/** Lát dưa leo cắt dọc: vỏ xanh, ruột trong. */
function cuke(x, y, len, w, rot, seed) {
  const R = rng('ck' + seed), q = at(x, y, rot), b = len / 2;
  const P = tube(along([[-b, 1.5], [-b * 0.4, -0.8], [b * 0.4, -0.8], [b, 1.5]], 7), (u) => (w / 2) * (0.74 + 0.26 * Math.sin(Math.PI * u))).map(([m, n]) => t(...q(m, n)));
  return body(P, { fill: lin(['#6CC447', '#2F9A3E', '#176030']), sh: 0.36, shC: '#1E2A08' }) + el(closed(inset(P, 1.9)), across(['#F6FFDC', '#DDF5AE', '#ABDB76'], y - w / 2, y + w / 2)) +
    dabs(Array.from({ length: Math.floor(len / 6.5) }, (_, i) => { const m = -b + 6 + i * 6.5, p = t(...q(m, R.pm(0.6) - 1)), z = t(...q(m + 1.8, R.pm(0.6) - 1)); return [...p, z[0] - p[0], z[1] - p[1]]; }), '#FFFFF0', 1.8);
}
/** Đồ chua: từng nắm sợi cà rốt và củ cải vắt qua mép bánh. */
function pickle(clumps, seed) {
  const R = rng('dc' + seed), C = [['#FF8A1A', '#C24E06'], ['#FFFEF6', '#BFC096'], ['#F5730E', '#B34404'], ['#FFAA3C', '#CF6A0C'], ['#F9FAE8', '#BFC096']], layers = 3;
  let s = '';
  for (let layer = 0; layer < layers; layer++) {
    const rows = C.map(() => '');
    clumps.forEach(([cx, cy, rx, ry, n], z) => {
      for (let i = 0; i < n; i++) {
        const a = ((i + R()) / n) * TAU, k = Math.sqrt(R()), x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k, b = lerp(-1.1, 1.25, ((i * 3 + layer * 2 + z) % 7) / 6) + R.pm(0.2), L = R.r(7.5, 12), bend = R.pm(9);
        rows[(i * 2 + layer + z) % 5] += bow(t(x - Math.cos(b) * L, y - Math.sin(b) * L), t(x - Math.sin(b) * bend, y + Math.cos(b) * bend), t(x + Math.cos(b) * L, y + Math.sin(b) * L));
      }
    });
    s += g(rows.map((d) => line(d, '#6B2E08', 3.6)).join(''), { opacity: 0.36, transform: 'translate(1.1 1.9)' });
    rows.forEach((d, i) => { s += line(d, C[i][1], 3.3) + line(d, C[i][0], 2.3, { transform: 'translate(-.3 -.4)' }); });
  }
  return s;
}

// ngò: vẽ lá một lần rồi dùng lại
const LEAF = closed([[0, 0.8], [3, -1.6], [4, -4.6], [3.2, -7.6], [5.4, -8], [6.4, -10.4], [8.6, -9.4], [10.8, -9.8], [10.6, -6.8], [9, -3.6], [12.4, -5], [14.4, -6.2], [15.2, -3.8], [17.8, -3.2], [17.2, -0.6], [18.6, 1.6], [16.2, 2.8], [15, 5], [12.6, 4], [9.4, 3.6], [11, 6.4], [10.8, 9.4], [8.4, 9], [6.2, 10], [5.2, 7.6], [3, 7], [3.8, 4.4], [2.8, 2]], 0.16);
const leafDefs = () => {
  const vein = open([[0.4, 0.2], [8, 0], [15.6, 0]]) + open([[5, 0], [7.4, -3], [9, -6]]) + open([[5, 0.4], [7, 3.4], [8.6, 6.4]]) + open([[10, 0], [12, -2], [13.6, -2.4]]);
  const make = (id, c, half) => `<g id="${id}"><path fill="${lin(c, [0, 0, 1, 0.4])}" d="${LEAF}"/><path fill="${half}" opacity=".3" d="M0 .6l18.4 .8l-2.2 1.4l-1.2 2.2l-2.4-1l-3-.4l1.4 2.8l-.2 3l-2.4-.4l-2.2 1l-1-2.4l-2-.6l.8-2.6l-1-2.4z"/>${line(vein, '#E2F9A8', 0.7, { opacity: 0.6 })}</g>`;
  return `<defs><path id="K0" fill="#1E2A08" opacity=".34" d="${LEAF}"/>${make('K1', ['#3FA83A', '#7ED04A', '#4DB33F'], '#0F5A2A')}${make('K2', ['#1F7F35', '#46A93C', '#2B8E3A'], '#0B4422')}</defs>`;
};
const cilantroLeaf = (x, y, rot, s, dark) => `<use href="#K0" transform="translate(${num(x + 1.1)} ${num(y + 1.8)})rotate(${num(rot)})scale(${s.toFixed(2)})"/><use href="#K${dark ? 2 : 1}" transform="translate(${num(x)} ${num(y)})rotate(${num(rot)})scale(${s.toFixed(2)})"/>`;
/** Nhánh ngò: gốc ở điểm cục bộ (x,y), mọc theo rot. */
function sprig(x, y, rot, s, seed, leaves = 6) {
  const R = rng('ng' + seed), q = at(...t(x, y), rot, s), bend = R.pm(6), stem = along([[0, 0], [12, bend * 0.6], [24, bend * 0.4], [33, -bend * 0.4]], 9);
  let st = open(q.all([stem[0], stem[3], stem[6], stem[8]])), lv = '';
  for (let i = 0; i < leaves; i++) {
    const last = i === leaves - 1, p = stem[last ? 8 : Math.round(lerp(2.4, 7, i / (leaves - 2)))], a = last ? R.pm(10) : (i % 2 ? 1 : -1) * R.r(42, 68), L = last ? 0 : R.r(4, 8), e = q(p[0] + Math.cos(a * DEG) * L, p[1] + Math.sin(a * DEG) * L);
    if (!last) st += open([q(...p), e]);
    lv += cilantroLeaf(...e, rot + a, s * R.r(0.78, 1) * (last ? 1.14 : 1), i % 3 === 0);
  }
  return line(st, '#1E2A08', 2 * s, { opacity: 0.28, transform: 'translate(1 1.7)' }) + line(st, '#5BAE3A', 1.8 * s) + lv;
}

export default () => {
  const R = rng('banh-mi-thit');
  const paper = blobPts(96, 90, { seed: 5, n: 14, sq: 9, wob: 0.01 }).map(([x, y]) => at(120, 119, 7)(x, y));
  const lid = t.all(LID), whole = closed(t.all([...TOP, ...UNDER]));
  const jitter = (pts, k) => t.all(pts.map(([x, y]) => [x + R.pm(k), y + R.pm(k)]));

  const crumbL = [[-105, 5], [-90, -9], [-60, -22], [-25, -30], [8, -31.5], [44, -28], [76, -18], [96, -7], [107, 4], [60, 26], [0, 30], [-60, 26]];
  const pate = jitter([[-94, 7], [-80, -5], [-66, -12.5], [-54, -19], [-38, -21.5], [-24, -26], [-8, -25.6], [6, -28.6], [22, -26.4], [38, -25], [52, -20], [68, -15.5], [82, -5], [97, 5], [50, 25], [0, 28], [-50, 25]], 1.1);
  const holes = scatter(t.all([[-70, -18], [-20, -29], [30, -29], [78, -15], [40, -20], [0, -24], [-40, -18]]), 14, R, 4.4);
  // pa tê quết tràn trên mép dưới
  const pateLip = jitter([[-92, 10], [-70, 13], [-40, 17], [-6, 19], [30, 18], [64, 13], [90, 7], [85, 14], [72, 18.5], [61, 23.5], [49, 23.6], [36, 26], [24, 30], [12, 27.4], [-6, 28.4], [-20, 26.6], [-31, 31], [-41, 26.6], [-58, 21.6], [-76, 20]], 0.7);

  // hàng thịt: vẽ từ phải sang trái để lát trái đổ bóng lên lát phải
  const meats = [
    ['H1', 89, 4.5, 8, 0.68, 0.62], ['C1', 71, 4, -14, 0.84, 0.8], ['H2', 53, 0, 6, 0.98], ['H3', 33, 3, 18, 1], ['C2', 13, -1.5, 0, 1.08, 1.05],
    ['H1', -9, 1.5, -12, 1.04], ['C1', -30, -0.5, 12, 1.05, 1.02], ['H2', -51, 3, -8, 0.98, 0.94], ['C2', -70, 5.5, 16, 0.84, 0.78], ['H3', -87, 7.5, 0, 0.67, 0.6],
  ];
  const flour = scatter(inset(lid, 4), 90, R, 2.4).filter((p) => (p[0] - 118) * -0.574 + (p[1] - 118) * -0.819 > 29);
  const crumbs = [[48, 62], [63, 49], [188, 187], [175, 199], [199, 171], [42, 78]];

  return svg([
    leafDefs(),
    `<defs>${[['H1', ham(1)], ['H2', ham(2)], ['H3', ham(4)], ['C1', cha(1)], ['C2', cha(3)], ['X1', chilliSlice(0, 0, { r: 7, rot: -20, seed: 1 })]].map(([id, c]) => `<g id="${id}">${c}</g>`).join('')}</defs>`,
    Array.from({ length: 8 }, (_, i) => el(closed(paper), '#0C3B22', { opacity: 0.042, stroke: '#0C3B22', 'stroke-width': i * 1.8, transform: 'translate(4.5 7)' })),
    paperLiner(120, 119, 190, 178, { rot: 7, seed: 4 }),
    ...[[8.4, 14, 0.07], [7, 11.6, 0.08], [5.6, 9.2, 0.09], [4.2, 7, 0.1], [2.8, 4.8, 0.12], [1.6, 2.8, 0.18]].map(([x, y, o]) => el(whole, '#1F3A16', { opacity: o, transform: `translate(${x} ${y})` })),
    el(whole, '#8A4617'),
    // nắp
    crust(LID, { fill: across([[0, '#DE9438'], [0.12, '#F3C26B'], [0.3, '#FDDD96'], [0.54, '#F3BC5C'], [0.82, '#D98F36'], [1, '#C07728']], -51, -12), seed: 1, box: [-98, -44, 94, -20], cracks: 20 }),
    score(-60, -32, 42, -17, 5.8, 1), score(-9, -40, 48, -6, 6.6, 2), score(45, -36, 44, 9, 6, 3),
    dabs(flour.slice(0, 22), '#FFFDF2', 1.4, { opacity: 0.65 }), dabs(flour.slice(22, 48), '#FFFDF2', 2.8, { opacity: 0.26 }),
    line(open(t.all([[-105, -16], [-77, -34.5], [-42, -43.8], [-4, -47.4], [36, -45]])), '#FFF8DC', 1.8, { opacity: 0.8 }),
    // ruột + pa tê
    el(closed(t.all(crumbL)), '#7A3D12', { opacity: 0.5, transform: 'translate(-1 -1.5)' }),
    el(closed(t.all(crumbL)), across(['#FFFCEE', '#FFF4D6', '#EFD096'], -31, -12)),
    dabs(holes.map(([x, y]) => [x, y, 1.6, -1]), '#DDB878', 1.7, { opacity: 0.7 }),
    body(pate, { fill: across(['#B9764F', '#935337', '#65331C'], -25, 0), sh: 0, hi: '#EDBB94', hiW: 2.6, hiE: 0.8, hiO: 0.9 }),
    // ngò và dưa leo phía lưng
    sprig(-44, -8, -108, 0.86, 3, 5), sprig(56, -4, -84, 0.86, 8, 5),
    cuke(-60, -9.5, 44, 14, -17, 1), cuke(2, -17.5, 54, 14, 1, 2), cuke(71, -7, 42, 13, 17, 3),
    ...meats.map(([id, x, y, rot, sx, sy]) => place(id, t(x, y), rot, sx, sy)),
    // nửa dưới
    el(closed(t.all([...LIP.map(([x, y], i) => [x, y - 5.5 * Math.sin((Math.PI * i) / 7)]), ...[...LIP].reverse().map(([x, y]) => [x, y + 2])])), '#3A1606', { opacity: 0.34 }),
    crust(BASE, { fill: across([[0, '#FBD486'], [0.24, '#F3BE5E'], [0.56, '#DE9638'], [0.82, '#C07728'], [1, '#A35A20']], 14, 54), seed: 2, box: [-94, 28, 92, 46], cracks: 20 }),
    el(closed(t.all([...LIP, ...[...LIP].reverse().map(([x, y], i) => [x, y + 0.4 + 6.6 * Math.sin((Math.PI * i) / 7) ** 0.7 + (i % 7 ? Math.sin(i * 2.1) * 0.8 : 0)])])), across(['#FFFDF0', '#FFF4D6', '#F3D595'], 12, 32)),
    line(open(t.all(LIP.slice(2, 6).map(([x, y]) => [x, y + 9.6]))), '#FFEDBE', 1.4, { opacity: 0.5 }),
    dabs(scatter(t.all([[-90, 27], [-40, 34], [0, 37], [50, 35], [90, 24], [70, 38], [0, 46], [-70, 40]]), 18, R, 5), '#FFFDF2', 1.4, { opacity: 0.42 }),
    body(pateLip, { fill: across(['#A8663F', '#935337', '#6E3A20'], 12, 27), sh: 0.25, soft: false, hi: '#EDBB94', hiW: 1.6, hiO: 0.6 }),
    dabs(scatter(pateLip, 26, R, 4), '#E3AF88', 1.4, { opacity: 0.8 }),
    place('H2', t(67, 14.5), -24, 0.84, 0.6),
    pickle([[-61, 16, 12, 4, 6], [-6, 20, 18, 5.5, 11], [44, 19.5, 12, 4.5, 7]], 2),
    sprig(-24, 14, 168, 0.92, 5, 6), sprig(88, 11, -188, 0.72, 2, 5), cilantroLeaf(...t(15, 17), 35, 1.05, false),
    place('X1', t(-68, 13), 0, 0.92), place('X1', t(4, 12), 38, 1.06), place('X1', t(27, 25), -40, 0.96), place('X1', t(51, 11), -14, 0.86),
    // vụn vỏ bánh
    crumbs.map(([x, y], i) => { const d = closed(at(0, 0, 20).all(blobPts(2.7, 1.8, { seed: 'v', n: 6, wob: 0.2 }))), k = 1 - (i % 3) * 0.16, tr = `translate(${x} ${y})rotate(${i * 50})scale(${num(k)})`; return el(d, '#3A1A08', { opacity: 0.25, transform: `translate(${x + 0.7} ${y + 1.1})rotate(${i * 50})scale(${num(k)})` }) + el(d, i % 2 ? '#F3C26B' : '#D08A38', { transform: tr }); }),
  ]);
};
