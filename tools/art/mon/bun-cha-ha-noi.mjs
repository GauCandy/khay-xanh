// Bún chả Hà Nội: mẹt tre, tô nước chấm chả viên + ba chỉ nướng than, bún rối trên lá chuối, rau sống.
import {
  rng, at, blobPts, closed, open, poly, lin, rad, radU, clip, el, line, circ, elli, dabs, crescent, inset, arcPts, along, scatter, num, LIGHT, DEG, svg,
  met, bowl, bowlShade, BOWL_INNER, corianderLeaf, carrotSlice, chilliSlice,
} from '../kit.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

let uid = 0;
/** Hình dùng nhiều lần (bóng, thân, mặt nạ cắt) nhưng chỉ ghi đường nét một lần. */
function hinh(d) {
  const k = 'm' + uid++;
  return {
    def: `<defs><path id="${k}" d="${d}"/><clipPath id="${k}c"><use href="#${k}"/></clipPath></defs>`,
    u: (a) => `<use href="#${k}" ${a}/>`,
    clip: (c) => `<g clip-path="url(#${k}c)">${c}</g>`,
  };
}
/** Miếng đồ ăn ngâm trong nước chấm: quầng chìm màu hổ phách + viền nước bắt sáng phía dưới. */
const dip = (H) => H.def + H.u('fill="#8F4A0A" stroke="#8F4A0A" stroke-width="4" opacity=".3" transform="translate(1.8 2.8)"') + H.u('fill="none" stroke="#FFE9A6" stroke-width="1.2" opacity=".45" transform="translate(.8 1.1)"');

/** Mép tối phía dưới-phải và viền mỡ bóng phía trên-trái: chính đường viền dịch đi rồi cắt theo hình. */
const toi = (H, w, o) => H.u(`fill="none" stroke="#3A1303" stroke-width="${w}" opacity="${o}" transform="translate(${num(-w * 0.24)} ${num(-w * 0.32)})"`);
const bong = (H, w, e) => H.u(`fill="none" stroke="#FFF1CE" stroke-width="${w}" opacity=".62" transform="translate(${num(e * 0.62)} ${num(e * 0.785)})"`);

/** Chả viên nướng than: viên nặn tay hơi dẹt, mép sần xém, vệt vỉ kẹp, mỡ bóng. */
function patty(x, y, { r = 16, rot = 0, seed = 1 } = {}) {
  const R = rng('patty' + seed), t = at(x, y, rot);
  const P = t.all(blobPts(r, r * 0.94, { seed: 'pt' + seed, n: 13, wob: 0.055, rough: 0.9 })), H = hinh(closed(P));
  const bits = scatter(inset(P, r * 0.15), 21, R, r * 0.27), lump = bits.slice(0, 14).map(([a, b]) => [a, b, R.pm(2), R.pm(1.4)]);
  // thịt băm lổn nhổn
  let tex = dabs(lump, '#6E2A06', r * 0.17, { opacity: 0.42, transform: 'translate(.7 1)' }) + dabs(lump, '#FFC476', r * 0.13, { opacity: 0.62 });
  // vệt vỉ
  const bars = [-0.46, 0.06, 0.55].map((k) => { const h = r * Math.sqrt(1 - k * k), q = k * r; return open(t.all([[q - 1.4, h * R.r(0.8, 1)], [q + R.pm(1), R.pm(3)], [q + 1.6, -h * R.r(0.78, 1)]])); }).join('');
  tex += line(bars, '#FFC57C', r * 0.17, { opacity: 0.45, transform: 'translate(-1.1 -.4)' }) + line(bars, '#3A1303', r * 0.135, { opacity: 0.68 });
  // mép xém than
  tex += toi(H, 7, 0.38) + dabs(P.filter((_, i) => (i + seed) % 3 === 0).map(([a, b]) => [a, b, R.pm(3), R.pm(3)]), '#2A0C02', r * 0.24, { opacity: 0.5 });
  // hành băm
  tex += dabs(bits.slice(18, 22).map(([a, b]) => [a, b, R.pm(1.5), R.pm(1)]), '#8CC63F', r * 0.09);
  return dip(H) + H.u(`fill="${rad([[0, '#FBB962'], [0.45, '#DA8431'], [0.8, '#A65116'], [1, '#702C08']], [0.38, 0.34, 0.7])}"`) + H.clip(tex + bong(H, 2, 3)) +
    elli(x - r * 0.26, y - r * 0.36, r * 0.27, r * 0.11, '#FFF8E6', -36, { opacity: 0.9 }) +
    dabs([[x + r * 0.2, y - r * 0.5], [x + r * 0.34, y + r * 0.14], [x - r * 0.44, y + r * 0.26], [x - r * 0.05, y + r * 0.46]], '#FFF3D4', r * 0.1, { opacity: 0.9 });
}

/** Lát ba chỉ nướng mỏng uốn sóng: nạc nâu xen hai lớp mỡ vàng trong, mép và hai đầu xém. */
function belly(x, y, { rot = 0, len = 46, w = 18, bend = 5, seed = 1 } = {}) {
  const R = rng('belly' + seed), t = at(x, y, rot), h = len / 2, N = 6;
  const mid = along([[-h, bend * 0.5], [-h * 0.4, -bend * 0.55], [h * 0.25, -bend * 0.2], [h, bend * 0.75]], N);
  const off = (v, j = 0) => mid.map((p, i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = v * (w / 2) * (0.95 + 0.1 * Math.sin(i * 2.3 + seed)) + R.pm(j); return [p[0] - ((b[1] - a[1]) / l) * q, p[1] + ((b[0] - a[0]) / l) * q]; });
  const P = t.all([...off(-1), [h + 1.8, mid[N - 1][1]], ...off(1).reverse(), [-h - 1.8, mid[0][1]]]), H = hinh(closed(P));
  const path = (v, j) => open(t.all(off(v, j)));
  const f1 = path(-0.56, 0.5), f2 = path(0.2, 0.6);
  // bì xém, hai lớp mỡ
  let tex = line(path(-1, 0.3), '#7A330A', w * 0.2) + line(f1, '#7A330A', w * 0.3, { opacity: 0.5, transform: 'translate(.4 .9)' }) + line(f2, '#7A330A', w * 0.27, { opacity: 0.5, transform: 'translate(.4 .9)' }) +
    line(f1, '#FFD27C', w * 0.25) + line(f2, '#FBC76E', w * 0.2) + line(f1, '#FFF1C4', w * 0.1, { opacity: 0.85, transform: 'translate(-.3 -.5)' }) + line(f2, '#FFEDBC', w * 0.07, { opacity: 0.8, transform: 'translate(-.3 -.5)' });
  // sớ nạc
  const fib = Array.from({ length: 11 }, (_, i) => { const p = off(i % 3 ? R.r(0.46, 0.86) : -0.16), k = R.i(0, N - 2), a = t(...p[k]), b = t(p[k][0] + R.r(4, 7), p[k][1] + R.pm(0.9)); return [...a, b[0] - a[0], b[1] - a[1]]; });
  tex += dabs(fib.slice(0, 5), '#5E2306', 1.1, { opacity: 0.5 }) + dabs(fib.slice(5), '#FFB468', 1.1, { opacity: 0.8 });
  // hai vệt vỉ nhạt, đốm cháy ở mép và hai đầu
  tex += line([-0.3, 0.34].map((k) => { const q = k * h + R.pm(2), m = bend * (k * k * 0.9 - 0.45); return open(t.all([[q - 3, m + w * 0.5], [q + 3, m - w * 0.5]])); }).join(''), '#3A1303', 2.2, { opacity: 0.4 });
  tex += toi(H, 5, 0.42) + dabs(P.filter((_, i) => i % 7 > 4 || i % 5 === seed).map(([a, b]) => [a, b, R.pm(2.4), R.pm(2.4)]), '#260A02', 4.4, { opacity: 0.55 });
  return dip(H) + H.u(`fill="${lin(['#E2903F', '#BC601E', '#87390C'])}"`) + H.clip(tex + bong(H, 1.3, 1.9));
}

/** Lát đu đủ xanh ngâm chua, trong mờ. */
function papaya(x, y, { rot = 0, w = 19, h = 13, seed = 1 } = {}) {
  const R = rng('pa' + seed), a = w / 2, b = h / 2, t = at(x, y, rot);
  const P = t.all([[-a, -b * 0.75], [-a * 0.2, -b * 1.02], [a * 0.8, -b * 0.8], [a, 0], [a * 0.85, b * 0.85], [0, b], [-a * 0.9, b * 0.7]].map(([p, q]) => [p + R.pm(0.6), q + R.pm(0.6)])), d = closed(P, 0.13);
  return line(d, '#8F4A0A', 3, { opacity: 0.26, transform: 'translate(1.3 2.1)' }) + el(d, lin(['#FBFFE0', '#E1F1AA', '#B2D26A'])) +
    line(open(t.all([[-a * 0.6, -b * 0.15], [0, -b * 0.35], [a * 0.6, -b * 0.1]])) + open(t.all([[-a * 0.5, b * 0.4], [0, b * 0.25], [a * 0.55, b * 0.42]])), '#9CC252', 0.8, { opacity: 0.6 }) +
    el(crescent(P, { w: 1.5, e: 0.7, cut: 0.35 }), '#FFFFFF', { opacity: 0.9 });
}

/** Lá thơm mép răng cưa, gốc ở (x,y). c: 'xanh' | 'tia' (tía tô). */
function la(x, y, { rot = 0, len = 26, w = 16, c = 'xanh', seed = 1 } = {}) {
  const R = rng('la' + seed), t = at(x, y, rot), N = 5, b = w / 2, prof = (u) => Math.sin(Math.PI * u ** 0.74) ** 0.8;
  const side = (k) => Array.from({ length: N * 2 - 1 }, (_, i) => { const u = (i + 1) / (N * 2), z = i % 2 ? -0.7 : 0.9; return [u * len + z, k * (b * prof(u) + z * 0.9 + R.pm(0.3))]; });
  const U = side(-1), D = side(1), d = poly(t.all([[0, 0], ...U, [len + 1, 0], ...D.reverse()]));
  const m = c === 'tia' ? { f: ['#B4699C', '#83407A', '#4E2150'], v: '#EDBEDD', dk: '#33103A' } : { f: ['#A2E05A', '#48AE41', '#1F7A36'], v: '#DDF8A4', dk: '#0F4F26' };
  const dark = -Math.sin(rot * DEG) * LO[0] + Math.cos(rot * DEG) * LO[1] > 0 ? D : U;
  let v = ''; for (const u of [0.16, 0.36, 0.56]) for (const k of [-1, 1]) v += open(t.all([[u * len, 0], [(u + 0.2) * len, k * b * prof(u + 0.18) * 0.72]]));
  return el(d, '#1E2A08', { opacity: 0.32, transform: 'translate(1.3 2.3)' }) + el(d, lin(m.f)) + el(poly(t.all([[0, 0], ...(dark === U ? U : [...D].reverse()), [len, 0]])), m.dk, { opacity: 0.24 }) +
    line(v, m.v, 0.7, { opacity: 0.6 }) + line(open(t.all([[-3, 0.3], [len * 0.92, 0]])), m.v, 1.1, { opacity: 0.9 });
}
/** Ngọn rau thơm: vài lá chụm gốc. */
const ngon = (x, y, rot, list, o) => list.map(([a, k], i) => la(x, y, { rot: rot + a, len: 27 * k, w: 17 * k, seed: `${x}-${i}`, ...o })).join('');

/** Lá xà lách mép quăn. */
function xaLach(x, y, { rot = 0, w = 74, h = 54, seed = 1 } = {}) {
  const R = rng('xl' + seed), t = at(x, y, rot), a = w / 2, b = h / 2, N = 26;
  const P = t.all(Array.from({ length: N }, (_, i) => { const q = (i / N) * 360 * DEG, c = Math.cos(q), k = 1 + (c < -0.75 ? 0.2 : 1) * ((i % 2 ? 0.075 : -0.055) + R.pm(0.03)); return [a * c * k, b * Math.sin(q) * k * (0.8 + 0.2 * Math.sqrt((c + 1) / 2))]; })), d = closed(P);
  let v = ''; for (const u of [-0.6, -0.28, 0.06, 0.38]) for (const k of [-1, 1]) v += open(t.all([[u * a, 0], [(u + 0.2) * a, k * b * 0.36], [(u + 0.32) * a, k * b * 0.7]]));
  return el(d, '#1E2A08', { opacity: 0.3, transform: 'translate(1.8 3.2)' }) + el(d, lin(['#A2DE58', '#62BC3F', '#2B8F3D'])) + el(closed(t.all(blobPts(a * 0.84, b * 0.76, { seed: 'xl' + seed, n: 13, wob: 0.09 }))), lin(['#E2FAA2', '#ABE267', '#6CBD4B']), { opacity: 0.85 }) +
    line(v, '#3D9440', 1.2, { opacity: 0.4, transform: 'translate(.9 1.3)' }) + line(v, '#F1FFC8', 1.5, { opacity: 0.85 }) + line(open(t.all([[-a * 0.95, 0], [-a * 0.2, -b * 0.04], [a * 0.75, 0]])), '#F6FFDC', 3.4);
}

/** Miếng lá chuối lót bún. */
function laChuoi(x, y, { rot = 0, w = 104, h = 80 } = {}) {
  const R = rng('lc2'), t = at(x, y, rot), a = w / 2, b = h / 2, up = [], dn = [];
  for (let i = 0; i <= 6; i++) { const u = i / 6, k = 0.88 + 0.12 * Math.sin(Math.PI * u); up.push([-a + w * u + R.pm(1.4), -b * k + R.pm(1.7)]); dn.unshift([-a + w * u + R.pm(1.4), b * k + R.pm(1.7)]); }
  const P = t.all([...up, [a + 1.5, 0], ...dn, [-a - 1.5, 0]]), d = closed(P, 0.12), v = [[], []];
  let i = 0;
  for (let q = -a + 2; q < a - 9; q += 4.6, i++) for (const k of [-1, 1]) { const p = t(q, k * 2.5), e = t(q + 8, k * b * 0.86); v[i % 2].push([...p, e[0] - p[0], e[1] - p[1]]); }
  const half = poly(t.all([[-a - 1, 0], [a + 1, 0], ...dn]));
  return el(d, '#0C3B22', { opacity: 0.3, transform: 'translate(2.4 4)' }) + el(d, lin(['#86CE4E', '#4FA93E', '#2C8239'])) + el(half, '#176430', { opacity: 0.3 }) + dabs(v[0], '#1A672B', 1.1, { opacity: 0.45 }) + dabs(v[1], '#B0E874', 0.9, { opacity: 0.5 }) +
    line(open(t.all([[-a, 1], [a, 1]])), '#1F6A2C', 5, { opacity: 0.45 }) + line(open(t.all([[-a, 0], [a, 0]])), '#BFEA84', 3) + el(crescent(P, { w: 2, e: 0.3 }), '#DDF8AC', { opacity: 0.6 });
}

/** Bún rối: các lọn sợi mảnh cuộn chồng nhau, vẽ bằng cung elip nên rất nhẹ. */
function bunRoi(x, y, { rx = 38, ry = 32, rot = 0, n = 13, seed = 1 } = {}) {
  const R = rng('bun' + seed), T = at(x, y, rot), g = 2.25;
  let defs = '', out = '', id = 0;
  const skein = (d) => {
    const k = 'n' + id++;
    defs += `<path id="${k}" d="${d}"/>`;
    const u = (c, w, more = '') => `<use href="#${k}" stroke="${c}" stroke-width="${w}"${more}/>`;
    out += u('#7D6A3C', 3.4, ' opacity=".22" transform="translate(1 1.7)"') + u('#C4B68C', 2.75) + u('#FFFDF3', 1.85);
  };
  const loop = (cx, cy, r, asp, tilt, a0, span, k) => {
    let d = '';
    for (let i = 0; i < k; i++) {
      const q = r - i * g + R.pm(0.25), qy = Math.max(1.5, r * asp - i * g), t = at(cx, cy, tilt), e = (a) => t(q * Math.cos(a * DEG), qy * Math.sin(a * DEG)), s0 = a0 + R.pm(7), s1 = a0 + span + R.pm(9), A = e(s0), B = e(s1);
      if (q < 2) break;
      d += `M${num(A[0])} ${num(A[1])}A${num(q)} ${num(qy)} ${num(tilt)} ${s1 - s0 > 180 ? 1 : 0} 1 ${num(B[0])} ${num(B[1])}`;
    }
    skein(d);
  };
  for (let i = 0; i < n; i++) {
    const u = i / n, r = (u < 0.5 ? 0.6 : 0.44) * R.r(0.86, 1.12) * rx, th = i * 137.5 + R.pm(18), o = (rx - r - 1) * (u < 0.75 ? R.r(0.8, 1) : R.r(0.25, 0.7)), c = T(Math.cos(th * DEG) * o, (Math.sin(th * DEG) * o * ry) / rx);
    loop(c[0], c[1], r, R.r(0.68, 0.86), rot + R.pm(28), th - rot - R.r(90, 130) + (u < 0.5 ? 0 : R.pm(80)), R.r(190, 270), i % 3 ? 5 : 4);
  }
  // cuộn xoáy trên cùng
  const c = T(-rx * 0.1, -ry * 0.06);
  loop(c[0], c[1], rx * 0.46, 0.84, rot - 12, 150, 285, 7);
  return el(closed(T.all(blobPts(rx * 0.86, ry * 0.86, { seed: 'bb' + seed, n: 10, wob: 0.05 }))), '#E9DFC2') + `<defs>${defs}</defs><g fill="none" stroke-linecap="round">${out}</g>`;
}

/** Một mẫu nhỏ dùng lại nhiều lần: list [x, y, xoay, tỉ lệ]. */
const stamp = (id, art, list) => `<defs><g id="${id}">${art}</g></defs>` + list.map(([x, y, a = 0, s = 1]) => `<use href="#${id}" transform="translate(${num(x)} ${num(y)})${a ? ` rotate(${a})` : ''}${s === 1 ? '' : ` scale(${s})`}"/>`).join('');

export default () => {
  uid = 0;
  const X = 93, Y = 138, r = 61, ri = r * BOWL_INNER, R = rng('buncha');
  const inner = (k) => arcPts(X, Y, ri * k, 0, 330, 12);

  const nx = 160, ny = 75;
  const bun = laChuoi(nx, ny - 1, { rot: 24, w: 104, h: 80 }) + elli(nx + 3, ny + 5, 39, 33, '#0F3D1C', 20, { opacity: 0.3 }) + bunRoi(nx, ny, { rx: 39, ry: 33, rot: 18, seed: 2 });

  // nhánh ngò: một lá vẽ sẵn, đóng nhiều lần quanh cọng
  const cong = open([[157, 163], [166, 152], [177, 143], [187, 134]]) + open([[165, 153], [163, 143]]) + open([[168, 150], [178, 151]]) + open([[177, 143], [175, 133]]) + open([[179, 141], [189, 142]]);
  const ngo = line(cong, '#1E2A08', 2, { opacity: 0.25, transform: 'translate(.9 1.7)' }) + line(cong, '#4E9F35', 1.7) + line(cong, '#C4EC7C', 0.6) +
    stamp('k2', corianderLeaf(0, 0, { rot: -45, tone: 1 }), [[163, 145, -62, 0.92], [176, 151, 50, 0.9], [175, 135, -44, 1.02], [187, 142, 42, 0.98], [186, 135, 2, 1.12]]);
  const rau = ngon(66, 86, -112, [[-52, 0.9], [44, 1], [-10, 1.1]]) + la(84, 82, { rot: -82, len: 31, w: 20, c: 'tia', seed: 3 }) +
    xaLach(175, 146, { rot: -66, w: 76, h: 54, seed: 5 }) + ngo +
    ngon(164, 170, -8, [[-50, 0.95], [52, 0.95], [2, 1.15]], { c: 'tia' }) + ngon(146, 186, -6, [[-42, 0.85], [14, 0.95]]);

  // tô nước chấm
  const nuoc = circ(X, Y, ri, radU([[0, '#FFEBAE'], [0.5, '#FBCB66'], [0.85, '#E9A53A'], [1, '#C87F20']], X + ri * 0.25, Y + ri * 0.3, ri * 1.2)) +
    el(crescent(arcPts(X, Y, ri * 0.95, 0, 340, 14), { dir: LO, w: ri * 0.08, pow: 1.4, cut: 0.3 }), '#FFF9DC', { opacity: 0.6 }) +
    dabs(scatter(inner(0.92), 12, R, 9), '#FFF3C2', 4.4, { opacity: 0.55 }) + dabs(scatter(inner(0.92), 16, R, 7), '#FFF8DA', 2.2, { opacity: 0.7 });
  const doChua = papaya(132, 139, { rot: 66, seed: 1 }) + papaya(127, 155, { rot: -30, seed: 2 }) + papaya(113, 176, { rot: 10, h: 12, seed: 3 }) + papaya(68, 173, { rot: 34, w: 18, h: 12, seed: 4 });
  const thit = belly(60, 124, { rot: -64, len: 46, w: 19, bend: 5, seed: 1 }) + belly(77, 107, { rot: -36, len: 50, w: 20, bend: -4, seed: 2 }) + belly(108, 104, { rot: 12, len: 50, w: 20, bend: 5, seed: 3 }) +
    patty(73, 147, { r: 16.5, rot: 20, seed: 1 }) + patty(95, 166, { r: 15.5, rot: 44, seed: 2 }) + patty(105, 137, { r: 18, rot: 30, seed: 3 });
  const rac = stamp('k0', carrotSlice(0, 0, { r: 7.8, rot: 12 }), [[133, 122, 0, 0.92], [121, 165, 18], [56, 163, -14, 0.9]]) + stamp('k1', chilliSlice(0, 0, { r: 4.2, rot: 20 }), [[127, 147], [79, 176, -34], [87, 128, 24]]) +
    dabs(scatter(inner(0.86), 11, R, 10).map(([a, b]) => [a, b, R.pm(1.3), R.pm(1)]), '#FFF9E0', 1.7) + dabs(scatter(inner(0.9), 12, R, 8), '#4A2408', 0.9, { opacity: 0.6 });

  const to = circ(X + 4, Y + 6.5, r + 1.5, '#3A1A08', { opacity: 0.14 }) + circ(X + 2.4, Y + 4, r + 0.4, '#3A1A08', { opacity: 0.26 }) + bowl(X, Y, r) + nuoc +
    clip(`M${X - ri} ${Y}a${ri} ${ri} 0 1 1 ${ri * 2} 0a${ri} ${ri} 0 1 1 ${-ri * 2} 0z`, doChua + thit + rac + bowlShade(X, Y, ri, { color: '#7A3E08', o: 0.34 }));

  // đầu nét tròn khai báo một lần ở thẻ gốc cho nhẹ file
  return svg([met(120, 118, 105), bun, rau, to], { shadow: { cx: 120, cy: 118, r: 105 } })
    .replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replace('<svg ', '<svg stroke-linecap="round" stroke-linejoin="round" ');
};
