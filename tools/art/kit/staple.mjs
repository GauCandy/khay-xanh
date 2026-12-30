// Cơm, sợi, nước dùng.
import { rng, at, blobPts, open, radU, el, line, circ, dabs, crescent, inset, arcPts, body, lerp, num, LIGHT, along, scatter, inPoly, bbox, TAU, DEG } from './core.mjs';

const LO = [-LIGHT[0], -LIGHT[1]];

const RICE = {
  white: { base: ['#FFFFFF', '#FBF6E6', '#E4D7B4'], deep: '#C9B688', tones: ['#FFFFFF', '#FFFDF4', '#F1E7CC'], len: 3.6, w: 2.3, gap: 4.1 },
  broken: { base: ['#FFFFFF', '#FBF5E3', '#E2D4AE'], deep: '#C6B282', tones: ['#FFFFFF', '#FFFCF0', '#EFE4C6'], len: 1.5, w: 2.25, gap: 3.4 },
  yellow: { base: ['#FFE58A', '#FBC93F', '#DB951A'], deep: '#B8720E', tones: ['#FFF0AE', '#FFDB66', '#F3BA35'], len: 3.4, w: 2.3, gap: 4.1 },
  fried: { base: ['#FBE3A6', '#EFC46F', '#C98C36'], deep: '#A2691F', tones: ['#FFF3CF', '#FBE0A0', '#EDBE68'], len: 3.4, w: 2.3, gap: 4.1 },
  sticky: { base: ['#FFFFFF', '#FBF4DF', '#E0CFA4'], deep: '#CDB98A', tones: ['#FFFFFF', '#FFFBEE', '#F3E8CB'], len: 2.6, w: 3.1, gap: 4.3 },
  stickyYellow: { base: ['#FFE98F', '#FFD04A', '#E09E1D'], deep: '#C07F12', tones: ['#FFF4B8', '#FFE07A', '#F8C742'], len: 2.6, w: 3.1, gap: 4.3 },
  black: { base: ['#6B3355', '#481B3A', '#2A0D22'], deep: '#1C0716', tones: ['#A8628C', '#7A3A62', '#552145'], len: 2.8, w: 2.6, gap: 3.9 },
};
/**
 * Ụ cơm thấy rõ hạt. kind: white | broken | yellow | fried | sticky | stickyYellow | black.
 * pts: đường viền tuỳ chọn (toạ độ tranh) thay cho rx/ry. loose = số hạt rơi quanh mép.
 */
export function riceMound(x, y, { rx = 56, ry = 46, rot = 0, seed = 1, kind = 'white', pts, loose = 8, density = 1, sh = 0.3 } = {}) {
  const m = RICE[kind], R = rng('rice' + seed);
  const P = pts ?? at(x, y, rot).all(blobPts(rx, ry, { seed: 'r' + seed, n: 16, wob: 0.05, rough: 0.5 }));
  const [x0, y0, x1, y1] = bbox(P), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
  let s = body(P, { fill: radU([[0, m.base[0]], [0.55, m.base[1]], [1, m.base[2]]], cx - hx * 0.25, cy - hy * 0.3, Math.max(hx, hy) * 1.18), sh, shC: '#4A3208', shD: [2, 3.2], lo: m.deep, loW: 9, loO: 0.32 });
  const gap = m.gap / Math.sqrt(density), T = [[], [], []], D = [];
  const big = inset(P, -1.2);
  for (let gy = y0 - 2; gy < y1 + 2; gy += gap * 0.92) {
    const odd = Math.round((gy - y0) / (gap * 0.92)) % 2;
    for (let gx = x0 - 2 + (odd ? gap / 2 : 0); gx < x1 + 2; gx += gap) {
      const px = gx + R.pm(gap * 0.42), py = gy + R.pm(gap * 0.42);
      if (!inPoly(big, px, py)) continue;
      const a = Math.sin(px * 0.09 + py * 0.05) * 1.9 + Math.cos(py * 0.11 - px * 0.04) * 1.6 + R.pm(0.9);
      const L = m.len * R.r(0.75, 1.15), dx = Math.cos(a) * L, dy = Math.sin(a) * L;
      const lit = ((px - cx) / hx) * LIGHT[0] + ((py - cy) / hy) * LIGHT[1] + R.pm(0.42);
      if (R.chance(0.09)) { D.push([px, py, dx * 0.7, dy * 0.7]); continue; }
      T[lit > 0.2 ? 0 : lit > -0.45 ? 1 : 2].push([px - dx / 2, py - dy / 2, dx, dy]);
    }
  }
  for (let i = 0; i < loose; i++) {
    const p = R.pick(P), k = R.r(1.02, 1.12), a = R() * TAU, L = m.len * 0.9;
    T[1].push([cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, Math.cos(a) * L, Math.sin(a) * L]);
  }
  s += dabs(D, m.deep, m.w * 0.8, { opacity: 0.5 });
  for (const i of [2, 1, 0]) s += dabs(T[i], m.deep, m.w, { opacity: 0.55, transform: 'translate(.6 .9)' }) + dabs(T[i], m.tones[i], m.w);
  return s;
}

const NOODLE = {
  bun: { w: 2.9, k: 5, base: '#FFFEF8', dark: '#C9BC98', hi: '#FFFFFF', shade: '#EFE7D0' },
  pho: { w: 5.6, k: 3, base: '#FFFBEC', dark: '#C9A667', hi: '#FFFFFF', shade: '#F1E3BF' },
  mi: { w: 3.1, k: 3, base: '#FFD35A', dark: '#B8720E', hi: '#FFF0B0', shade: '#F0B030', wave: 1.7 },
  miQuang: { w: 5.4, k: 3, base: '#FFD54F', dark: '#BF7D10', hi: '#FFF1B4', shade: '#F2B52E' },
  hutieu: { w: 2.5, k: 5, base: '#FFFDF2', dark: '#C5AF7E', hi: '#FFFFFF', shade: '#EFE4C6' },
};
/** Một lọn sợi song song chạy theo đường `guide` (toạ độ tranh). kind như noodleNest. */
export function noodleStrand(guide, { kind = 'bun', k, seed = 1, w, sh = 0.32 } = {}) {
  const m = NOODLE[kind], R = rng('st' + seed), ww = w ?? m.w, kk = k ?? m.k;
  let ds = '';
  const n = Math.max(5, Math.round(guide.length * 1.2));
  const G = along(guide, m.wave ? n * 4 : n);
  for (let i = 0; i < kk; i++) {
    const o = (i - (kk - 1) / 2) * (ww + 0.35), ph = R.pm(0.4);
    ds += open(G.map((p, j) => {
      const a = G[Math.max(0, j - 1)], b = G[Math.min(G.length - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const oo = o + (m.wave ? (j % 2 ? 1 : -1) * m.wave + ph : 0) + R.pm(ww * 0.12);
      return [p[0] - (dy / l) * oo, p[1] + (dx / l) * oo];
    }));
  }
  const up = { transform: `translate(${num(-ww * 0.14)} ${num(-ww * 0.18)})` };
  return line(ds, m.dark, ww + 1, { opacity: sh, transform: 'translate(1 1.7)' }) + line(ds, m.dark, ww + 0.9) + line(ds, m.shade, ww) + line(ds, m.base, ww * 0.66, up) + line(ds, m.hi, ww * 0.2, { opacity: 0.9, transform: `translate(${num(-ww * 0.22)} ${num(-ww * 0.28)})` });
}
/** Búi sợi cuộn trong vùng elip rx, ry. kind: bun | pho | mi | miQuang | hutieu. n = số lọn. */
export function noodleNest(x, y, { rx = 50, ry = 42, rot = 0, seed = 1, kind = 'bun', n = 12, base = true } = {}) {
  const m = NOODLE[kind], R = rng('nest' + seed + kind), t = at(x, y, rot);
  let s = '';
  if (base) s += body(t.all(blobPts(rx * 0.95, ry * 0.95, { seed: 'n' + seed, n: 14, wob: 0.06 })), { fill: m.shade, lo: m.dark, loW: 8, loO: 0.5, sh: 0.26, shD: [1.6, 2.6] });
  // các vòng sợi lệch tâm, chồng chéo nhiều hướng như gắp ra tô
  for (let i = 0; i < n; i++) {
    const u = i / n, q = lerp(0.66, 0.34, u) * R.r(0.88, 1.12), th = (i * 137.5 + R.pm(24)) * DEG, off = (0.94 - q) * R.r(0.62, 0.98);
    const cx = Math.cos(th) * off, cy = Math.sin(th) * off, tilt = at(0, 0, R() * 180), a0 = th / DEG + 180 + R.pm(70), asp = R.r(0.62, 0.95);
    const loop = arcPts(0, 0, q, a0 - R.r(75, 120), a0 + R.r(75, 120), 6, q * asp).map((p) => tilt(...p)).map(([a, b]) => { let X = cx + a, Y = cy + b; const l = Math.hypot(X, Y); if (l > 0.95) { X *= 0.95 / l; Y *= 0.95 / l; } return [X * rx, Y * ry]; });
    s += noodleStrand(t.all(loop), { kind, seed: seed + '-' + i, k: m.k - (i % 3 === 2 ? 1 : 0) });
  }
  return s;
}

const BROTH = {
  pho: { c: ['#F6C767', '#E3A03A', '#B9701A'], fat: '#FFE9A8', ring: '#FFF4CF' },
  clear: { c: ['#FBE3A4', '#EFC469', '#CC933A'], fat: '#FFF1C2', ring: '#FFFAE3' },
  boHue: { c: ['#F0803A', '#D4501C', '#96290C'], fat: '#FF8A3C', ring: '#FFC48A' },
  rieu: { c: ['#F9A54B', '#E67425', '#AE4310'], fat: '#FFB55A', ring: '#FFDDA6' },
  kimchi: { c: ['#F2643A', '#D2341A', '#8E1709'], fat: '#FF7A45', ring: '#FFB48C' },
  chay: { c: ['#F0BE6A', '#D28F38', '#9C5E1B'], fat: '#FFE1A0', ring: '#FFF1CC' },
  miTom: { c: ['#FBC05A', '#EE8D2B', '#BC5A14'], fat: '#FFD98C', ring: '#FFEFC8' },
};
/** Mặt nước dùng bán kính r (dùng r = R tô * 0.86) với váng mỡ. kind: pho|clear|boHue|rieu|kimchi|chay|miTom. */
export function broth(cx, cy, r, { kind = 'pho', seed = 1, drops = 34 } = {}) {
  const m = BROTH[kind];
  return circ(cx, cy, r, radU([[0, m.c[0]], [0.62, m.c[1]], [1, m.c[2]]], cx + r * 0.12, cy + r * 0.16, r * 1.05)) +
    el(crescent(at(cx, cy).all(arcPts(0, 0, r * 0.94, 0, 342, 20)), { dir: LO, w: r * 0.1, e: 0, pow: 1.4, cut: 0.3 }), m.ring, { opacity: 0.35 }) +
    fatDrops(cx, cy, r * 0.93, { kind, seed, n: drops });
}
/** Riêng váng mỡ, để rắc thêm lên chỗ nước hở. */
export function fatDrops(cx, cy, r, { kind = 'pho', seed = 1, n = 20 } = {}) {
  const m = BROTH[kind], R = rng('fat' + seed); let s = '', ring = ''; const hi = [];
  for (const [x, y] of scatter(arcPts(cx, cy, r, 0, 342, 20), n, R, 5.5)) {
    const q = R.chance(0.25) ? R.r(3, 4.6) : R.r(1.1, 2.4);
    s += circ(x, y, q, m.fat, { opacity: 0.55 });
    if (q > 1.6) { ring += `<circle cx="${num(x)}" cy="${num(y)}" r="${num(q)}" fill="none" stroke="${m.ring}" stroke-width=".6" opacity=".85"/>`; hi.push([x - q * 0.35, y - q * 0.4]); }
  }
  return s + ring + dabs(hi, '#FFFFFF', 0.9, { opacity: 0.85 });
}
