// Đồ đựng nhìn thẳng từ trên xuống. Mỗi hàm trả về chuỗi svg; lòng đồ đựng có bán kính ghi ở *_INNER.
import { rng, at, blobPts, closed, poly, open, lin, linU, rad, radU, pattern, clip, el, line, circ, elli, g, dabs, crescent, inset, tube, arcPts, body, lerp, num, LIGHT, softShadow, along } from './core.mjs';

const arc = (cx, cy, r, a0, a1) => open(arcPts(cx, cy, r, a0, a1, Math.max(4, Math.ceil(Math.abs(a1 - a0) / 18))));

const MELA = {
  enamel: { rim: ['#FFFFFF', '#F7FAF3', '#DDE7D8'], wall: ['#C3D2BE', '#E9F0E4', '#FFFFFF'], floor: ['#FFFFFF', '#F6F9F2', '#E6EDE1'], edge: ['#D3E0CD', '#EEF3EA', '#A3B89E'], line: '#2F9E44', gloss: '#FFFFFF' },
  green: { rim: ['#EAF8D3', '#CFECAC', '#A3CF7E'], wall: ['#8FBF6C', '#BFE09B', '#E2F5C8'], floor: ['#DDF3C1', '#CBE8A9', '#B2D98D'], edge: ['#F6FFE8', '#7FAF5D'], line: '#5DAE45', gloss: '#FBFFF2' },
  yellow: { rim: ['#FFE88F', '#FFCF3D', '#EBA416'], wall: ['#D98E0C', '#FAC02E', '#FFE27A'], floor: ['#FFDB5C', '#FDC934', '#F2B31E'], edge: ['#FFF3BF', '#C77F0C'], line: '#F0A915', gloss: '#FFF8DC' },
};

/** Dĩa tròn. kind: 'enamel' (trắng viền xanh) | 'green' | 'yellow'. Lòng phẳng bán kính r*0.76. */
export function plate(cx = 120, cy = 118, r = 104, { kind = 'enamel' } = {}) {
  const m = MELA[kind];
  return circ(cx, cy, r, lin(m.rim)) +
    `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r - 0.7)}" fill="none" stroke="${lin(m.edge)}" stroke-width="1.4"/>` +
    `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r - 4.2)}" fill="none" stroke="${m.line}" stroke-width="${kind === 'enamel' ? 2.1 : 1.2}" opacity="${kind === 'enamel' ? 0.95 : 0.55}"/>` +
    circ(cx, cy, r * 0.795, lin(m.wall)) +
    circ(cx + 0.6, cy + 0.9, r * 0.765, rad(m.floor, [0.42, 0.4, 0.62])) +
    line(arc(cx, cy, r * 0.89, 198, 248), m.gloss, r * 0.036, { opacity: 0.95 }) +
    line(arc(cx, cy, r * 0.89, 256, 264), m.gloss, r * 0.036, { opacity: 0.95 }) +
    line(arc(cx, cy, r * 0.885, 30, 62), m.gloss, r * 0.018, { opacity: 0.6 });
}
export const PLATE_INNER = 0.76;

const BOWL = {
  white: { rim: ['#FFFFFF', '#F7FAF3', '#D3DFCE'], wall: ['#AFC2AA', '#E3ECDE', '#FFFFFF'], edge: ['#D3E0CD', '#EEF3EA', '#98AE93'], line: '#2F9E44', w: 2.3 },
  green: { rim: ['#EAF8D3', '#CFECAC', '#9BC977'], wall: ['#7DB05B', '#B7DB92', '#E4F6CB'], edge: ['#F8FFEC', '#77A756'], line: '#5DAE45', w: 1.3 },
  yellow: { rim: ['#FFE88F', '#FFCF3D', '#E59C12'], wall: ['#C98008', '#F5B827', '#FFE58A'], edge: ['#FFF3BF', '#C07909'], line: '#F0A915', w: 1.3 },
};
/** Tô sâu nhìn từ trên. Lòng (mặt nước) bán kính r*0.86. Vẽ xong đồ ăn thì phủ bowlShade(). */
export function bowl(cx = 120, cy = 118, r = 104, { kind = 'white' } = {}) {
  const m = BOWL[kind];
  return circ(cx, cy, r, lin(m.rim)) +
    `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r - 0.7)}" fill="none" stroke="${lin(m.edge)}" stroke-width="1.4"/>` +
    `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r * 0.955)}" fill="none" stroke="${m.line}" stroke-width="${m.w}" opacity=".95"/>` +
    circ(cx, cy, r * 0.91, lin(m.wall)) +
    line(arc(cx, cy, r * 0.978, 200, 250), '#FFFFFF', r * 0.016, { opacity: 0.9 });
}
export const BOWL_INNER = 0.86;
/** Bóng của thành tô đổ lên phần đồ ăn phía trên-trái, thêm chiều sâu. ri = bán kính lòng. */
export function bowlShade(cx, cy, ri, { color = '#5A2B08', o = 0.42 } = {}) {
  const pts = arcPts(cx, cy, ri, 0, 337.5, 16);
  return el(crescent(pts, { w: ri * 0.15, cut: -0.2, pow: 0.9 }), color, { opacity: o * 0.45 }) + el(crescent(pts, { w: ri * 0.07, cut: -0.1 }), color, { opacity: o * 0.6 });
}

/** Tộ/nồi đất nâu có hai quai. Lòng bán kính r*0.84. */
export function clayPot(cx = 120, cy = 118, r = 92, { rot = -18 } = {}) {
  const t = at(cx, cy, rot, r / 92);
  let s = '';
  for (const k of [-1, 1]) {
    const lug = t.all([[78 * k, -19], [96 * k, -17], [109 * k, -9], [112 * k, 1], [108 * k, 11], [95 * k, 18], [78 * k, 20]]);
    s += body(lug, { fill: lin(['#C27B4B', '#8F4E2B', '#5E2D17']), lo: '#3B190B', hi: '#E9AE7C', hiO: 0.55, sh: 0 });
    s += elli(...t(94 * k, 1), 5.5 * t.s, 9 * t.s, '#43200F', rot, { opacity: 0.75 });
  }
  s += circ(cx, cy, r, lin(['#C98253', '#935030', '#54270F']));
  s += `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r * 0.955)}" fill="none" stroke="${lin(['#F0BD8E', '#8A4825', '#6E3517'])}" stroke-width="${num(r * 0.03)}"/>`;
  s += circ(cx, cy, r * 0.9, lin(['#2E1207', '#6B3319', '#A9633B']));
  s += circ(cx, cy, r * 0.845, '#4A210E');
  // vết men và khói bếp
  const R = rng('pot');
  s += dabs(Array.from({ length: 26 }, () => { const a = R() * 360, q = r * R.r(0.915, 0.985), p = arcPts(cx, cy, q, a, a, 2)[0]; return p; }), '#3E1B0B', 1.3, { opacity: 0.4 });
  return s + line(arc(cx, cy, r * 0.957, 196, 246), '#FFE2C2', r * 0.02, { opacity: 0.75 });
}
export const POT_INNER = 0.84;

/** Chảo gang nhỏ. handle: góc tay cầm (độ, 45 = dưới-phải) hoặc 'ears' cho hai quai ngang. Lòng r*0.86. */
export function ironPan(cx = 120, cy = 118, r = 88, { handle = 'ears' } = {}) {
  const dark = lin(['#5B5A55', '#33322F', '#171614']);
  let s = '';
  if (handle === 'ears') {
    for (const k of [0, 180]) {
      const t = at(cx, cy, k - 14, r / 88);
      const ear = t.all([[80, -21], [97, -18], [106, -9], [107, 4], [101, 14], [80, 20]]);
      s += body(ear, { fill: dark, hi: '#A4A297', hiO: 0.6, lo: '#000000', sh: 0 });
      s += elli(...t(94, -1), 4.5 * t.s, 8.5 * t.s, '#0D2C18', k - 14, { opacity: 0.45 });
    }
  } else {
    const t = at(cx, cy, handle, r / 88);
    s += body(t.all([[78, -15], [100, -11], [140, -9], [160, -10], [168, 0], [160, 10], [140, 9], [100, 11], [78, 15]]), { fill: dark, hi: '#A4A297', hiO: 0.6, sh: 0 });
    s += elli(...t(155, 0), 5 * t.s, 3.2 * t.s, '#0F2A18', handle, { opacity: 0.6 });
  }
  s += circ(cx, cy, r, dark);
  s += `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r * 0.965)}" fill="none" stroke="${lin(['#B5B2A6', '#4A4844', '#2A2926'])}" stroke-width="${num(r * 0.028)}"/>`;
  s += circ(cx, cy, r * 0.92, lin(['#0C0B0A', '#2B2A27', '#55524B']));
  s += circ(cx, cy, r * 0.865, rad(['#46433D', '#302E2A', '#201E1B'], [0.42, 0.4, 0.62]));
  return s + line(arc(cx, cy, r * 0.965, 198, 244), '#EFECE0', r * 0.017, { opacity: 0.65 });
}
export const PAN_INNER = 0.86;

/** Miếng lá chuối cắt, gân song song. w dọc sống lá, h ngang. */
export function bananaLeaf(x, y, { rot = 0, s = 1, w = 150, h = 96, seed = 1, sh = 0.28 } = {}) {
  const R = rng('leaf' + seed), t = at(x, y, rot, s), hw = w / 2, hh = h / 2;
  const top = [], bot = [];
  const N = 9;
  for (let i = 0; i <= N; i++) {
    const u = i / N, k = 0.86 + 0.14 * Math.sin(Math.PI * u);
    top.push([lerp(-hw, hw, u) + R.pm(1.5), -hh * k + R.pm(1.6)]);
    bot.push([lerp(hw, -hw, u) + R.pm(1.5), hh * k + R.pm(1.6)]);
  }
  const pts = t.all([...top, [hw + 2, -hh * 0.35], [hw + 1, hh * 0.3], ...bot, [-hw - 1, hh * 0.35], [-hw - 2, -hh * 0.3]]);
  const d = closed(pts, 0.12);
  let v1 = [], v2 = [];
  for (let q = -hw - 14; q < hw + 14; q += 5.2) {
    const j = R.pm(0.8);
    (Math.round(q) % 2 ? v1 : v2).push(open(t.all([[q + j, -1.5], [q + 7 + j, -hh * 0.5], [q + 10 + j, -hh - 2]])), open(t.all([[q + j, 1.5], [q + 7 + j, hh * 0.5], [q + 10 + j, hh + 2]])));
  }
  const up = closed(t.all([[-hw - 4, 0], [hw + 4, 0], [hw + 4, hh + 6], [-hw - 4, hh + 6]]), 0);
  return el(d, '#0C3B22', { opacity: sh, transform: 'translate(2.2 3.6)' }) +
    el(d, lin(['#7CC64A', '#4BA43C', '#2C7F38'])) +
    clip(d, el(up, '#1B6A30', { opacity: 0.3 }) + line(v1.join(''), '#1E6E2E', 1.1, { opacity: 0.42 }) + line(v2.join(''), '#A6E06C', 0.9, { opacity: 0.45 }) +
      line(open(t.all([[-hw - 4, 0.8], [0, 0.2], [hw + 4, 0.8]])), '#256F2E', 5.4, { opacity: 0.45 }) + line(open(t.all([[-hw - 4, 0], [0, -0.6], [hw + 4, 0]])), '#B9E57E', 3.2)) +
    el(crescent(pts, { w: 2, e: 0.3 }), '#D7F5A5', { opacity: 0.6 });
}

/** Khay giấy kraft nhìn từ trên. Lòng rộng (w-26) x (h-26). liner: lót giấy nến kẻ ô xanh. */
export function kraftTray(cx = 120, cy = 118, w = 204, h = 156, { rot = 0, liner = false, seed = 1 } = {}) {
  const t = at(cx, cy, rot), R = rng('kraft' + seed), a = w / 2, b = h / 2, q = 13;
  const j = () => R.pm(0.9);
  const O = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => [x + j(), y + j()]);
  const I = [[-a + q, -b + q], [a - q, -b + q], [a - q, b - q], [-a + q, b - q]].map(([x, y]) => [x + j(), y + j()]);
  const col = ['#A9713A', '#E9BE86', '#F2CD9A', '#B57E45'];
  const out = t.all(O.flatMap(([x, y], i) => { const [p, n] = [O[(i + 3) % 4], O[(i + 1) % 4]]; const m = (z, k) => [lerp(x, z[0], k), lerp(y, z[1], k)]; return [m(p, 0.02), m(n, 0.02)]; }));
  let s = el(poly(out), '#D6A468');
  for (let i = 0; i < 4; i++) {
    const k = (i + 1) % 4;
    s += el(poly(t.all([O[i], O[k], I[k], I[i]].map(([x, y], z) => (z < 2 ? [x * 0.99, y * 0.988] : [x, y])))), i === 0 || i === 3 ? col[i] : col[i]);
  }
  const floor = poly(t.all(I));
  s += el(floor, linU(['#D9A467', '#E6B87F', '#EDC592'], ...t(-a, -b), ...t(a, b)));
  // nếp gấp góc
  s += line(O.map((p, i) => open(t.all([[p[0] * 0.985, p[1] * 0.98], I[i]]))).join(''), '#8E5B2B', 1, { opacity: 0.55 });
  s += dabs(Array.from({ length: 70 }, () => { const p = t(R.r(-a + 4, a - 4), R.r(-b + 4, b - 4)); return [...p, R.pm(2), R.pm(1.2)]; }), '#9C6632', 0.6, { opacity: 0.35 });
  s += el(poly(t.all([I[0], I[1], [I[1][0], I[1][1] + 7], [I[0][0] + 7, I[0][1] + 7], [I[3][0] + 7, I[3][1]], I[3]])), '#6B3F17', { opacity: 0.22 });
  s += line(poly(out), '#F9DDB4', 1.5, { opacity: 0.85 });
  if (liner) s += paperLiner(cx, cy, w - q * 1.5, h - q * 1.5, { rot: rot + 2, seed });
  return s;
}
/** Giấy nến kẻ ô xanh lót dưới món chiên. */
export function paperLiner(cx, cy, w, h, { rot = 0, seed = 1, color = '#58B04A' } = {}) {
  const R = rng('liner' + seed), t = at(cx, cy, rot), a = w / 2, b = h / 2, pts = [];
  const edge = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) pts.push([lerp(x0, x1, i / n) + R.pm(1.8), lerp(y0, y1, i / n) + R.pm(1.8)]); };
  edge(-a, -b, a, -b, 7); edge(a, -b, a, b, 5); edge(a, b, -a, b, 7); edge(-a, b, -a, -b, 5);
  const P = t.all(pts), d = closed(P, 0.14);
  const tile = pattern(15, 15, `<path fill="${color}" opacity=".32" d="M0 0h7.5v15h-7.5z"/><path fill="${color}" opacity=".32" d="M0 0h15v7.5h-15z"/>`, `rotate(${rot + 45} ${num(cx)} ${num(cy)})`);
  const fold = (x0, y0, x1, y1) => line(open(t.all([[x0, y0], [lerp(x0, x1, 0.5) + 3, lerp(y0, y1, 0.5) + 2], [x1, y1]])), '#0C3B22', 1.4, { opacity: 0.09 }) + line(open(t.all([[x0 + 1.4, y0 + 1], [lerp(x0, x1, 0.5) + 4.4, lerp(y0, y1, 0.5) + 3], [x1 + 1.4, y1 + 1]])), '#FFFFFF', 1.2, { opacity: 0.9 });
  return el(d, '#5A3514', { opacity: 0.22, transform: 'translate(1.6 2.4)' }) + el(d, lin(['#FFFFFF', '#FBFBF2', '#E9EDDC'])) + el(d, tile) +
    clip(d, fold(-a, -b * 0.5, -a * 0.4, -b) + fold(a * 0.35, b, a, b * 0.2) + fold(-a * 0.9, b * 0.9, -a * 0.2, b * 0.5));
}

/** Mẹt tre đan. Lòng bán kính r*0.86. */
export function met(cx = 120, cy = 118, r = 104) {
  const strip = (x, y, w, h, vert) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${vert ? '#E2B469' : '#EFCB86'}"/>` +
    (vert ? `<path stroke="#FBE3AE" stroke-width=".9" opacity=".8" d="M${x + 1.6} ${y + 0.6}v${h - 1.2}"/><path stroke="#B27B35" stroke-width=".9" opacity=".55" d="M${x + w - 1.1} ${y + 0.6}v${h - 1.2}"/>`
      : `<path stroke="#FFF1CB" stroke-width=".9" opacity=".85" d="M${x + 0.6} ${y + 1.6}h${w - 1.2}"/><path stroke="#BC863F" stroke-width=".9" opacity=".55" d="M${x + 0.6} ${y + h - 1.1}h${w - 1.2}"/>`);
  // đan lóng mốt 2x2
  const c = 8, z = 7.2;
  const tile = `<path fill="#8A5A25" d="M0 0h16v16h-16z"/>` + strip(0.4, 0.4, z, c * 2 - 0.8, true).replace(/height="15.2"/, 'height="15.2"') + strip(c + 0.4, 0.4, z, c * 2 - 0.8, true) +
    strip(-0.6, 0.4, c + 1.2, z, false) + strip(c - 0.6, c + 0.4, c + 1.2, z, false);
  const p = pattern(16, 16, tile, `rotate(38 ${num(cx)} ${num(cy)})`);
  let s = circ(cx, cy, r, lin(['#E8BC72', '#C48D45', '#8E5C24']));
  s += circ(cx, cy, r * 0.875, '#7A4C1C') + circ(cx + 0.5, cy + 0.8, r * 0.865, p);
  s += circ(cx, cy, r * 0.865, radU([[0, '#FFF0C4', 0.28], [0.7, '#C98F45', 0], [1, '#6B3E12', 0.42]], cx - r * 0.1, cy - r * 0.12, r * 0.92));
  // vành cạp nứa + lạt buộc
  s += `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r * 0.968)}" fill="none" stroke="#F6D796" stroke-width="${num(r * 0.022)}" opacity=".85"/>`;
  s += `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r * 0.93)}" fill="none" stroke="#7E5120" stroke-width="1.2" opacity=".6"/>`;
  s += `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r * 0.897)}" fill="none" stroke="#EBC47E" stroke-width="${num(r * 0.03)}" opacity=".9"/>`;
  const R = rng('met'), ties = [], sh = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 360 + R.pm(2.5), p0 = arcPts(cx, cy, r * 0.872, a, a, 2)[0], p1 = arcPts(cx, cy, r * 0.993, a + 1.6, a + 1.6, 2)[0];
    ties.push([p0[0], p0[1], p1[0] - p0[0], p1[1] - p0[1]]); sh.push([p0[0] + 1.3, p0[1] + 1.4, p1[0] - p0[0], p1[1] - p0[1]]);
  }
  return s + dabs(sh, '#5F3A12', 3.4, { opacity: 0.4 }) + dabs(ties, '#D9A355', 3.2) + dabs(ties.map(([x, y, dx, dy]) => [x - 0.6, y - 0.6, dx, dy]), '#FBE2AC', 1, { opacity: 0.85 });
}
export const MET_INNER = 0.86;

/** Chén nhỏ đựng nước chấm. kind: nuocmam | hoisin | tuongot | soy | mamtom | muoi | mayo. dish: màu chén 'white'|'green'|'yellow'. */
export function sauceBowl(x, y, r = 26, { kind = 'nuocmam', dish = 'white', seed = 1 } = {}) {
  const m = BOWL[dish], R = rng('sauce' + seed + kind), ri = r * 0.78;
  const LIQ = {
    nuocmam: ['#F2B23E', '#D9832A', '#A9540F'], hoisin: ['#A85B2A', '#7E3A17', '#54220B'], tuongot: ['#F4512C', '#DD2F17', '#A81B0C'],
    soy: ['#7A3E1C', '#4A2110', '#2A1108'], mamtom: ['#B78BA0', '#8E5F79', '#683F58'], muoi: ['#FFE3C9', '#F7B98C', '#DE8A56'], mayo: ['#FFFBE8', '#FBEFC4', '#EAD796'],
  }[kind];
  let s = circ(x + r * 0.09, y + r * 0.16, r * 1.02, '#3A1A08', { opacity: 0.16 }) + circ(x + r * 0.05, y + r * 0.09, r, '#3A1A08', { opacity: 0.24 });
  s += circ(x, y, r, lin(m.rim)) + `<circle cx="${num(x)}" cy="${num(y)}" r="${num(r - 1.7)}" fill="none" stroke="${m.line}" stroke-width="1.1" opacity=".9"/>`;
  s += circ(x, y, r * 0.84, lin(m.wall)) + circ(x + 0.2, y + 0.3, ri, rad(LIQ, [0.4, 0.62, 0.72]));
  s += bowlShade(x, y, ri, { o: 0.5 });
  const inC = arcPts(x, y, ri * 0.74, 0, 330, 12);
  if (kind === 'nuocmam') {
    s += dabs(scatter2(inC, 9, R, 4), '#FFF3CF', 1.8, { opacity: 0.9 });
    for (const [a, b] of scatter2(inC, 5, R, 7)) s += chiliRing(a, b, R.r(2.3, 3.1), R);
    s += line(arc(x, y, ri * 0.72, 200, 238), '#FFF6D8', 1.7, { opacity: 0.8 });
  } else if (kind === 'hoisin') {
    for (const [a, b] of scatter2(inC, 13, R, 3.4)) s += nutBit(a, b, R.r(1.7, 3), R);
    s += line(open(at(x, y, 20).all([[-ri * 0.5, 3], [-ri * 0.2, -4], [ri * 0.2, 2], [ri * 0.55, -3]])), '#E03A1E', 1.7);
    s += line(arc(x, y, ri * 0.76, 196, 236), '#E9B98A', 1.6, { opacity: 0.7 });
  } else if (kind === 'muoi') {
    s += dabs(scatter2(arcPts(x, y, ri * 0.92, 0, 330, 12), 34, R, 1.6), '#D8431C', 1.2) + dabs(scatter2(inC, 18, R, 2), '#FFFFFF', 1.2);
  } else {
    s += el(crescent(at(x, y).all(blobPts(ri * 0.72, ri * 0.66, { seed: kind + seed, wob: 0.05 })), { dir: [-LIGHT[0], -LIGHT[1]], w: ri * 0.16 }), LIQ[2], { opacity: 0.35 });
    s += line(arc(x, y, ri * 0.7, 200, 245), '#FFFFFF', 1.8, { opacity: kind === 'mayo' ? 0.95 : 0.6 });
    s += line(arc(x, y, ri * 0.7, 255, 261), '#FFFFFF', 1.8, { opacity: 0.6 });
  }
  return s;
}
const scatter2 = (pts, n, R, gap) => { const o = []; const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, rr = (Math.max(...xs) - Math.min(...xs)) / 2; for (let i = 0; i < n * 40 && o.length < n; i++) { const a = R() * 360, q = rr * Math.sqrt(R()), p = [cx + q * Math.cos((a * Math.PI) / 180), cy + q * Math.sin((a * Math.PI) / 180)]; if (o.every((z) => Math.hypot(z[0] - p[0], z[1] - p[1]) > gap)) o.push(p); } return o; };
const chiliRing = (x, y, r, R) => elli(x + 0.4, y + 0.7, r, r * 0.75, '#7A2A05', 0, { opacity: 0.35 }) + elli(x, y, r, r * R.r(0.65, 0.9), lin(['#FF6A45', '#D92A14']), R.r(-50, 50)) + elli(x, y, r * 0.5, r * 0.36, '#FFC58F');
const nutBit = (x, y, r, R) => { const p = at(x, y, R.r(0, 180), r).all([[-1, -0.3], [-0.2, -0.9], [0.9, -0.4], [0.8, 0.5], [-0.3, 0.8]]); return el(closed(p), '#3A1505', { opacity: 0.35, transform: 'translate(.5 .8)' }) + el(closed(p), lin(['#FCE6B4', '#E8B964', '#C48A3A'])); };
