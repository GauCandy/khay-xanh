// Cá viên chiên: hai xiên tre nằm chéo trên khay kraft, tương ớt rưới zíc zắc, chén tương đen, dưa leo.
import {
  svg, rng, at, blobPts, closed, open, lin, linU, rad, clip, el, line, circ, elli, dabs, inset, tube, along, scatter, arcPts, lerp, num,
  kraftTray, sauceBowl, bowlShade, cucumberSlice,
} from '../kit.mjs';

/** Khối viên tròn chung: thân, vân, mảng tối, ánh hắt, đốm bóng dầu. */
function ball(x, y, r, seed, { fill, wob = 0.045, patch, patchO, lo, rim, tex }) {
  const R = rng('v' + seed), P = at(x, y).all(blobPts(r, r * 0.97, { seed: 'v' + seed, n: 8, wob, rough: 0.4 })), d = closed(P);
  const spots = scatter(P, 8, R, r * 0.42).map(([a, b]) => [a, b, R.pm(r * 0.22), R.pm(r * 0.18)]);
  return el(d, rad(fill, [0.36, 0.31, 0.74])) + clip(d, dabs(spots.slice(0, 5), patch, r * 0.36, { opacity: patchO }) + dabs(spots.slice(5), patch, r * 0.2, { opacity: patchO }) + tex(P, R) +
    circ(x - r * 0.2, y - r * 0.25, r * 1.2, 'none', { stroke: lo, 'stroke-width': r * 0.44, opacity: 0.38 })) + line(open(arcPts(x, y, r * 0.88, 18, 82, 4)), rim, r * 0.07, { opacity: 0.6 });
}
const shine = (x, y, r) => elli(x - r * 0.4, y - r * 0.58, r * 0.29, r * 0.12, '#FFFCEF', -36, { opacity: 0.94 }) + circ(x - r * 0.05, y - r * 0.77, r * 0.065, '#FFFCEF', { opacity: 0.85 });

/** Cá viên chiên phồng: da vàng rám loang, bọng dầu nổi, đốm cháy cạnh. */
const fishBall = (x, y, r, rot, seed) => ball(x, y, r, seed, {
  fill: [[0, '#FFE894'], [0.38, '#FDC44C'], [0.74, '#E69223'], [1, '#A9510D']], patch: '#B9600F', patchO: 0.26, lo: '#7A3206', rim: '#FFDC90',
  tex: (P, R) => {
    const b = scatter(inset(P, 1.2), 18, R, r * 0.27), big = b.slice(0, 5), sm = b.slice(5, 11), up = (l, k) => l.map(([p, q]) => [p - r * k, q - r * k * 1.2]);
    return dabs(big, '#9E4B0A', r * 0.25, { opacity: 0.4 }) + dabs(up(big, 0.03), '#F7B443', r * 0.2) + dabs(up(big, 0.065), '#FFF0B8', r * 0.09, { opacity: 0.95 }) +
      dabs(sm, '#FFEBAE', r * 0.08, { opacity: 0.85 }) + dabs(b.slice(11), '#8A3F08', r * 0.065, { opacity: 0.6 });
  },
}) + shine(x, y, r);
/** Bò viên: nâu, mặt bóng dai, đốm tiêu và gân. */
const beefBall = (x, y, r, rot, seed) => ball(x, y, r, seed, {
  fill: [[0, '#D49A6A'], [0.4, '#A8693C'], [0.76, '#7A4422'], [1, '#48220E']], wob: 0.03, patch: '#5A2A10', patchO: 0.17, lo: '#2C1206', rim: '#E2A877',
  tex: (P, R) => { const s = scatter(inset(P, 1.4), 19, R, r * 0.25); return dabs(s.slice(0, 11), '#35160A', r * 0.075, { opacity: 0.65 }) + dabs(s.slice(11).map(([a, b]) => [a, b, R.pm(1.5), R.pm(1)]), '#EFC8A2', r * 0.07, { opacity: 0.75 }); },
}) + shine(x, y, r);
/** Tôm viên: cam hồng, vân tôm trắng hồng, vụn đỏ. */
const shrimpBall = (x, y, r, rot, seed) => ball(x, y, r, seed, {
  fill: [[0, '#FFBC92'], [0.4, '#FF8A55'], [0.76, '#E65B2B'], [1, '#A93210']], patch: '#C23A12', patchO: 0.24, lo: '#7C1E06', rim: '#FFC9A2',
  tex: (P, R) => {
    const s = [...scatter(inset(P, 3), 5, R, r * 0.62), ...scatter(inset(P, 1.4), 13, R, r * 0.33)], c = s.slice(0, 5).map(([a, b]) => open(at(a, b, R.r(0, 360), r / 18).all([[-3, 1.8], [-1.6, -1.5], [1.8, -1.4], [3, 1.4]]))).join('');
    return line(c, '#B8340F', r * 0.14, { opacity: 0.5, transform: 'translate(.5 .8)' }) + line(c, '#FFD9BF', r * 0.1, { opacity: 0.95 }) + dabs(s.slice(5, 12), '#CC3410', r * 0.12, { opacity: 0.7 }) + dabs(s.slice(12), '#FFD0A6', r * 0.09, { opacity: 0.9 });
  },
}) + shine(x, y, r);

/** Xiên tre tròn, đầu nhọn phía +x. */
function stick(t, a, b) {
  const d = closed(t.all([[a, -2.4], [b - 13, -2], [b, -0.2], [b - 13, 2], [a, 2.4], [a - 1, 0]]), 0.04);
  return el(d, '#4A2A0C', { opacity: 0.16, transform: 'translate(3.2 5)' }) + el(d, '#4A2A0C', { opacity: 0.32, transform: 'translate(1.6 2.6)' }) + el(d, linU(['#FFEBB8', '#EDC880', '#B27A34'], ...t(0, -2.4), ...t(0, 2.4))) +
    line(open(t.all([[a + 1.6, -1.2], [b - 13, -1]]), 0), '#FFFBE6', 0.8, { opacity: 0.9 }) + elli(...t(a, 0), 1.1, 2.3, '#D0A056', t.rot);
}

/** Tương rưới zíc zắc dọc xiên: dải dày mỏng không đều, đọng giọt ở khúc quanh. */
function drizzle(t, a, b, { amp, step, w, seed }) {
  const R = rng('dz' + seed), key = [];
  let k = R.chance(0.5) ? 1 : -1;
  for (let u = a; u <= b; u += step * R.r(0.8, 1.2)) { key.push([u, k * amp * R.r(0.74, 1.14)]); k = -k; }
  const M = 2, mid = along(key, (key.length - 1) * M + 1), W = mid.map((_, i) => w * (0.94 + 0.3 * Math.cos((i / M) * Math.PI * 2) + R.pm(0.08)));
  W[0] = w * 1.3; W[W.length - 1] = w * 0.8;
  const d = closed(t.all(tube(mid, (_, i) => W[i])));
  const glint = key.slice(0, -1).map((p, i) => { const q = key[i + 1], m = (z) => [lerp(p[0], q[0], z) - 0.4, lerp(p[1], q[1], z) - 0.6]; return open(t.all([m(0.26), m(0.6)])); }).join('');
  return el(d, '#5A1A04', { opacity: 0.42, transform: 'translate(1.1 1.9)' }) + el(d, '#9A1308') + el(d, lin(['#FF5F38', '#F0321A', '#D41F0E']), { transform: 'translate(-.5 -.65)' }) + line(glint, '#FFCDB8', 1.1, { opacity: 0.92 });
}

/** Một xiên: que, bóng đổ, các viên, tương ớt. */
function skewer(cx, cy, rot, list, { from = -117, to = 106, step = 36, seed = 1 } = {}) {
  const t = at(cx, cy, rot), n = list.length, half = ((n - 1) / 2) * step;
  const balls = list.map(([kind, r, dy], i) => { const [x, y] = t(i * step - half + 4, dy); return { kind, r, x, y, i }; });
  let s = '';
  for (const b of balls) s += circ(b.x + 5, b.y + 8, b.r * 1.03, rad([[0, '#4A2408', 0.5], [0.72, '#4A2408', 0.42], [1, '#4A2408', 0]], [0.5, 0.5, 0.5]));
  s += stick(t, from, to);
  for (const b of balls) s += { ca: fishBall, bo: beefBall, tom: shrimpBall }[b.kind](b.x, b.y, b.r, rot, seed + '-' + b.i);
  return s + drizzle(t, -half - 9, half + 18, { seed, amp: 9.6, step: 12, w: 2.15 });
}

/** Chén tương đen quệt tương ớt xoáy vào nhau. */
function sauces(x, y, r) {
  const ri = r * 0.78, t = at(x, y, -24, ri / 20);
  const red = t.all([[-19.4, 2], [-12, -4], [-4, -4], [4, 2], [10, 2.4], [13, -1.6], [9, -5.6], [13, -8], [17.4, -2], [15, 7], [10, 10], [11, 16.4], [0, 20], [-13, 15]]);
  const pool = closed(red);
  return sauceBowl(x, y, r, { kind: 'soy', dish: 'yellow' }) + circ(x + 0.2, y + 0.3, ri, rad(['#8B431E', '#5F2810', '#371409'], [0.42, 0.4, 0.66])) +
    clip(closed(arcPts(x, y, ri, 0, 315, 8)), el(pool, '#2A0C04', { opacity: 0.5, transform: 'translate(.8 1.4)' }) + el(pool, lin(['#FF6238', '#EC3118', '#C21D0D']))) +
    bowlShade(x, y, ri, { o: 0.5 }) + line(open(t.all([[-6, -14.6], [0, -15.6], [6, -14.2]])), '#F0C49C', 1.7, { opacity: 0.75 }) + line(open(t.all([[-9, 9.6], [-4, 13], [2, 13.8]])), '#FFD8C6', 1.4, { opacity: 0.7 });
}

/** Vết dầu thấm giấy. */
const grease = (list) => list.map(([x, y, rx, ry, a]) => elli(x, y, rx, ry, '#D9A93A', a, { opacity: 0.18 })).join('');

/** Bóng mềm dưới khay: chồng chữ nhật bo góc nở dần. */
const trayShadow = (x, y, w, h, rot) => `<g fill="#0C3B22" fill-opacity=".042" transform="rotate(${rot} ${x} ${y})">` + Array.from({ length: 10 }, (_, i) => { const e = lerp(9, -5, i / 9); return `<rect x="${num(x - w / 2 - e)}" y="${num(y - h / 2 - e)}" width="${num(w + 2 * e)}" height="${num(h + 2 * e)}" rx="${num(e + 8)}"/>`; }).join('') + '</g>';

export default () => {
  const cu = [[167.5, 183.5, 14, 5], [181.6, 173.6, 14.4, 40], [193.6, 160.6, 14, 80]];
  return svg([
    kraftTray(119, 118, 206, 176, { rot: -3, liner: true, seed: 4 }),
    grease([[110, 109, 72, 20, -34], [134, 146, 66, 20, -31]]),
    sauces(59, 74, 26),
    skewer(107, 101, -34, [['ca', 19.4, 0.6], ['tom', 18.2, -0.7], ['ca', 20, 0.5], ['bo', 18.4, 0], ['ca', 19.4, -0.6]], { seed: 3 }),
    skewer(127.5, 140, -31, [['tom', 18.4, -0.4], ['ca', 19.8, 0.6], ['bo', 18.6, -0.4], ['ca', 19.8, 0.4], ['tom', 18.2, -0.5]], { seed: 8 }),
    cu.map(([x, y, r, a], i) => cucumberSlice(x, y, { r, rot: a, seed: 'cv' + i })),
  ], { shadow: trayShadow(123, 126, 203, 172, -3) });
};
