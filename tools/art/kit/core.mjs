// Lõi hình học và ánh sáng cho bộ tranh món ăn. Ánh sáng luôn tới từ góc trên bên trái.
// Mọi nguyên liệu tính điểm trong toạ độ tuyệt đối nên xoay món không làm xoay hướng sáng.

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
/** Vector đơn vị chỉ VỀ PHÍA nguồn sáng. */
export const LIGHT = [-0.62, -0.785];

// ---------------------------------------------------------------- ngẫu nhiên có hạt giống
export function rng(seed = 1) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let a = h >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.r = (lo, hi) => lo + (hi - lo) * f();
  f.i = (lo, hi) => Math.floor(f.r(lo, hi + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.pm = (k = 1) => (f() * 2 - 1) * k;
  f.j = (v, k = 0.15) => v * (1 + (f() * 2 - 1) * k);
  f.chance = (p) => f() < p;
  f.shuffle = (arr) => {
    const o = [...arr];
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    return o;
  };
  return f;
}

// ---------------------------------------------------------------- số và chuỗi path
export const r1 = (v) => { const x = Math.round(v * 10) / 10; return x === 0 ? 0 : x; };
export const num = (v) => String(r1(v)).replace(/^(-?)0\./, '$1.');
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const join = (ns) => {
  let s = '';
  for (const n of ns) {
    const t = num(n);
    if (s && !(t[0] === '-' || (t[0] === '.' && /\.\d*$/.test(s)))) s += ' ';
    s += t;
  }
  return s;
};

/** Bút vẽ path tương đối, tự bù sai số làm tròn. */
export class Pen {
  constructor() { this.d = ''; this.x = 0; this.y = 0; }
  M(x, y) { this.d += 'M' + join([x, y]); this.x = r1(x); this.y = r1(y); this.sx = this.x; this.sy = this.y; return this; }
  L(x, y) { this.d += 'l' + join([x - this.x, y - this.y]); this.x = r1(this.x + r1(x - this.x)); this.y = r1(this.y + r1(y - this.y)); return this; }
  C(a, b, c, d, x, y) {
    const { x: X, y: Y } = this;
    this.d += 'c' + join([a - X, b - Y, c - X, d - Y, x - X, y - Y]);
    this.x = r1(X + r1(x - X)); this.y = r1(Y + r1(y - Y)); return this;
  }
  /** Đi mượt (Catmull-Rom) qua các điểm, bắt đầu từ điểm đầu đã M/L tới. */
  S(pts, k = 1 / 6) {
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
      this.C(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
    }
    return this;
  }
  Z() { this.d += 'z'; this.x = this.sx; this.y = this.sy; return this; }
  toString() { return this.d; }
}

/** Đường cong mượt kín qua các điểm -> chuỗi d. */
export function closed(pts, k = 1 / 6) {
  const n = pts.length, pen = new Pen().M(...pts[0]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    pen.C(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
  }
  return pen.Z().d;
}
/** Đường cong mượt hở. */
export const open = (pts, k = 1 / 6) => new Pen().M(...pts[0]).S(pts, k).d;
/** Đa giác thẳng cạnh. */
export function poly(pts, close = true) {
  const pen = new Pen().M(...pts[0]);
  for (let i = 1; i < pts.length; i++) pen.L(...pts[i]);
  return (close ? pen.Z() : pen).d;
}

// ---------------------------------------------------------------- biến đổi
/** at(x,y,rot°,sx,sy) -> hàm t(px,py) đổi điểm cục bộ sang toạ độ tranh; t.all(pts) đổi cả mảng. */
export function at(x, y, rot = 0, s = 1, sy = s) {
  const c = Math.cos(rot * DEG), n = Math.sin(rot * DEG);
  const t = (px, py) => [x + px * s * c - py * sy * n, y + px * s * n + py * sy * c];
  t.all = (pts) => pts.map((p) => t(p[0], p[1]));
  t.s = s; t.rot = rot; t.x = x; t.y = y;
  return t;
}

// ---------------------------------------------------------------- tạo điểm
/** Hình hữu cơ quanh gốc: elip méo nhẹ. sq > 2 vuông dần. */
export function blobPts(rx, ry = rx, { seed = 1, n = 12, wob = 0.07, sq = 2, rough = 0.25 } = {}) {
  const R = rng('b' + seed), a1 = R() * TAU, a2 = R() * TAU, a3 = R() * TAU, off = R() * 0.4;
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + off) / n) * TAU, c = Math.cos(a), s = Math.sin(a);
    const base = sq === 2 ? 1 : 1 / Math.pow(Math.abs(c) ** sq + Math.abs(s) ** sq, 1 / sq);
    const k = base * (1 + wob * (0.55 * Math.sin(2 * a + a1) + 0.45 * Math.sin(3 * a + a2) + 0.3 * Math.sin(5 * a + a3) + rough * R.pm()));
    out.push([rx * k * c, ry * k * s]);
  }
  return out;
}
/** Thanh thuôn quanh đường tâm: w(t) là NỬA bề rộng tại t 0..1 (hoặc số). Trả về điểm kín. */
export function tube(line, w, { cap = true } = {}) {
  const f = typeof w === 'function' ? w : () => w;
  const n = line.length, A = [], B = [];
  for (let i = 0; i < n; i++) {
    const p = line[i], a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const h = f(i / (n - 1), i);
    if (cap && i === 0) B.push([p[0] - dx * h * 0.8, p[1] - dy * h * 0.8]);
    A.push([p[0] + dy * h, p[1] - dx * h]); B.push([p[0] - dy * h, p[1] + dx * h]);
    if (cap && i === n - 1) A.push([p[0] + dx * h * 0.8, p[1] + dy * h * 0.8]);
  }
  return [...A, ...B.reverse()];
}
/** Cung tròn thành điểm. */
export function arcPts(cx, cy, r, a0, a1, n = 8, ry = r) {
  return Array.from({ length: n }, (_, i) => { const a = lerp(a0, a1, i / (n - 1)) * DEG; return [cx + r * Math.cos(a), cy + ry * Math.sin(a)]; });
}
/** Lấy n điểm đều trên đường gấp khúc hở đã làm mượt. */
export function along(pts, n) {
  const fine = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    for (let j = 0; j < 8; j++) {
      const t = j / 8, t2 = t * t, t3 = t2 * t;
      fine.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  fine.push(pts[pts.length - 1]);
  const L = [0];
  for (let i = 1; i < fine.length; i++) L.push(L[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const out = []; let j = 0;
  for (let i = 0; i < n; i++) {
    const want = (L[L.length - 1] * i) / (n - 1);
    while (j < L.length - 2 && L[j + 1] < want) j++;
    const t = (want - L[j]) / (L[j + 1] - L[j] || 1);
    out.push([lerp(fine[j][0], fine[j + 1][0], t), lerp(fine[j][1], fine[j + 1][1], t)]);
  }
  return out;
}
/** Lấy lại n điểm đều trên đường kín. */
export const resample = (pts, n) => along([...pts, pts[0]], n + 1).slice(0, n);

export function inPoly(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export function bbox(pts) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
/** Rải điểm cách nhau ít nhất `gap` trong đa giác (đã sắp ngẫu nhiên). */
export function scatter(pts, n, R, gap = 0) {
  const [x0, y0, x1, y1] = bbox(pts), out = [];
  for (let i = 0; i < n * 30 && out.length < n; i++) {
    const x = R.r(x0, x1), y = R.r(y0, y1);
    if (!inPoly(pts, x, y)) continue;
    if (gap && out.some((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 < gap * gap)) continue;
    out.push([x, y]);
  }
  return out;
}

function normals(pts) {
  const n = pts.length; let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area > 0 ? 1 : -1;
  return pts.map((_, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [(sg * dy) / l, (-sg * dx) / l];
  });
}
/** Co (w > 0) hoặc nở (w < 0) đường kín theo pháp tuyến. */
export const inset = (pts, w) => { const N = normals(pts); return pts.map((p, i) => [p[0] - N[i][0] * w, p[1] - N[i][1] * w]); };

/**
 * Mảng sáng/tối hình lưỡi liềm ôm theo mép phía `dir`. w = bề dày tối đa, e = lùi vào từ mép.
 * Trả về chuỗi d ('' nếu không có).
 */
export function crescent(pts, { dir = LIGHT, w = 3, e = 0, cut = 0.12, pow = 0.8 } = {}) {
  const N = normals(pts), n = pts.length;
  const amt = N.map((v) => { const k = v[0] * dir[0] + v[1] * dir[1]; return k <= cut ? 0 : ((k - cut) / (1 - cut)) ** pow; });
  let start = amt.findIndex((v, i) => v === 0 && amt[(i + 1) % n] > 0);
  if (start < 0) return '';
  let d = '', i = 0;
  while (i < n) {
    const run = [];
    let j = (start + i) % n;
    if (!(amt[j] === 0 && amt[(j + 1) % n] > 0)) { i++; continue; }
    run.push(j); i++;
    while (i <= n) { j = (start + i) % n; run.push(j); if (amt[j] === 0) break; i++; }
    if (run.length < 3) continue;
    const off = (k, ww) => [pts[k][0] - N[k][0] * ww, pts[k][1] - N[k][1] * ww];
    const A = run.map((k) => off(k, e)), B = run.map((k) => off(k, e + w * amt[k])).reverse();
    d += new Pen().M(...A[0]).S(A).S(B).Z().d;
  }
  return d;
}

// ---------------------------------------------------------------- sổ defs (chỉ phần dùng tới mới được ghi ra)
const REG = new Map(); let seq = 0;
function reg(kind, content) {
  const key = kind + content;
  if (!REG.has(key)) REG.set(key, { tok: `\u27e8${seq++}\u27e9`, content });
  return REG.get(key).tok;
}
const TOK = new Map();
const tokInfo = (tok) => { if (!TOK.has(tok)) for (const v of REG.values()) TOK.set(v.tok, v.content); return TOK.get(tok); };

const stopsOf = (stops) => {
  const list = stops.map((s, i) => (Array.isArray(s) ? s : [stops.length === 1 ? 0 : i / (stops.length - 1), s]));
  return list.map(([o, c, a]) => `<stop${o ? ` offset="${num2(o)}"` : ''} stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${num2(a)}"`}/>`).join('');
};
const num2 = (v) => String(Math.round(v * 100) / 100).replace(/^(-?)0\./, '$1.');
export const op = num2;

/** Gradient thẳng theo hộp bao của hình, mặc định sáng trên-trái -> tối dưới-phải. stops: ['#a','#b'] hoặc [[0,'#a',alpha],...] */
export function lin(stops, [x1, y1, x2, y2] = [0.15, 0.05, 0.85, 0.95]) {
  return `url(#${reg('l', `<linearGradient id="__" x1="${num2(x1)}" y1="${num2(y1)}" x2="${num2(x2)}" y2="${num2(y2)}">${stopsOf(stops)}</linearGradient>`)})`;
}
/** Gradient thẳng theo toạ độ tranh. */
export function linU(stops, x1, y1, x2, y2) {
  return `url(#${reg('u', `<linearGradient id="__" gradientUnits="userSpaceOnUse" x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}">${stopsOf(stops)}</linearGradient>`)})`;
}
/** Gradient tròn theo hộp bao; tâm mặc định lệch về phía sáng. */
export function rad(stops, [cx, cy, r] = [0.36, 0.32, 0.75]) {
  return `url(#${reg('r', `<radialGradient id="__" cx="${num2(cx)}" cy="${num2(cy)}" r="${num2(r)}">${stopsOf(stops)}</radialGradient>`)})`;
}
/** Gradient tròn theo toạ độ tranh. */
export function radU(stops, cx, cy, r) {
  return `url(#${reg('v', `<radialGradient id="__" gradientUnits="userSpaceOnUse" cx="${num(cx)}" cy="${num(cy)}" r="${num(r)}">${stopsOf(stops)}</radialGradient>`)})`;
}
/** Hoạ tiết lặp (đan tre...). */
export function pattern(w, h, content, transform = '') {
  return `url(#${reg('p', `<pattern id="__" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${transform ? ` patternTransform="${transform}"` : ''}>${content}</pattern>`)})`;
}
/** Cắt nội dung theo hình d. */
export function clip(d, content) {
  if (!content) return '';
  return `<g clip-path="url(#${reg('c', `<clipPath id="__"><path d="${d}"/></clipPath>`)})">${content}</g>`;
}

// ---------------------------------------------------------------- phần tử
const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false && v !== '').map(([k, v]) => ` ${k}="${typeof v === 'number' ? num2(v) : v}"`).join('');
export const el = (d, fill, o = {}) => (d ? `<path${attrs({ fill, ...o })} d="${d}"/>` : '');
/** Nét vẽ đầu tròn. */
export const line = (d, stroke, w, o = {}) => (d ? `<path${attrs({ fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o })} d="${d}"/>` : '');
export const circ = (cx, cy, r, fill, o = {}) => `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r)}"${attrs({ fill, ...o })}/>`;
export const elli = (cx, cy, rx, ry, fill, rot = 0, o = {}) => `<ellipse cx="${num(cx)}" cy="${num(cy)}" rx="${num(rx)}" ry="${num(ry)}"${rot ? ` transform="rotate(${num(rot)} ${num(cx)} ${num(cy)})"` : ''}${attrs({ fill, ...o })}/>`;
export const g = (content, o = {}) => `<g${attrs(o)}>${content}</g>`;
/** Nhiều chấm/vệt ngắn gộp thành một path nét tròn: list [x,y] hoặc [x,y,dx,dy]. */
export function dabs(list, color, w, o = {}) {
  if (!list.length) return '';
  const pen = new Pen(); let d = '';
  for (const [x, y, dx = 0, dy = 0] of list) { d += 'M' + join([x, y]) + (dx || dy ? 'l' + join([dx, dy]) : 'h0'); }
  void pen;
  return line(d, color, w, o);
}

/**
 * Khối nguyên liệu chuẩn: bóng tiếp xúc + thân + mảng tối dưới-phải + mảng sáng trên-trái.
 * fill: màu hoặc gradient. lo/hi: màu mảng tối/sáng (bỏ trống = không vẽ).
 */
export function body(pts, { fill, lo, loW = 4, loO = 0.45, hi, hiW = 2.4, hiE = 1.4, hiO = 0.7, sh = 0.3, shC = '#3A1A08', shD = [1.4, 2.2], soft = true, k } = {}) {
  const d = closed(pts, k);
  let s = '';
  if (sh) {
    if (soft) s += el(d, shC, { opacity: sh * 0.45, transform: `translate(${num(shD[0] * 1.9)} ${num(shD[1] * 1.9)})` });
    s += el(d, shC, { opacity: sh, transform: `translate(${num(shD[0])} ${num(shD[1])})` });
  }
  s += el(d, fill);
  if (lo) s += el(crescent(pts, { dir: [-LIGHT[0], -LIGHT[1]], w: loW }), lo, { opacity: loO });
  if (hi) s += el(crescent(pts, { w: hiW, e: hiE }), hi, { opacity: hiO });
  return s;
}
/** Bóng mềm không dùng filter: chồng nhiều lớp nở dần. */
export function softShadow(pts, { dx = 4, dy = 7, grow = 7, o = 0.36, color = '#0C3B22', n = 9 } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const q = inset(pts, lerp(-grow, grow * 0.5, i / (n - 1)));
    s += el(closed(q), color, { opacity: o / n, transform: `translate(${num(dx)} ${num(dy)})` });
  }
  return s;
}
/** Bóng tròn dưới tô/dĩa. */
export const roundShadow = (cx, cy, r, { dx = 5, dy = 9, grow = 9, o = 0.36, ry = r } = {}) =>
  elli(cx + dx, cy + dy, r + grow, ry + grow, rad([[0, '#0C3B22', o], [1 - (2.2 * grow) / (r + grow), '#0C3B22', o], [1 - grow / (r + grow), '#0C3B22', o * 0.5], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]));

// ---------------------------------------------------------------- đóng gói svg
const idOf = (i) => { let s = ''; i++; while (i > 0) { i--; s = String.fromCharCode(97 + (i % 26)) + s; i = Math.floor(i / 26); } return s; };

/**
 * Bọc nội dung thành file svg hoàn chỉnh.
 * shadow: { cx, cy, r } cho đồ đựng tròn, chuỗi svg tự vẽ, hoặc false.
 */
export function svg(content, { shadow = false } = {}) {
  let bodyStr = (typeof shadow === 'string' ? shadow : shadow ? roundShadow(shadow.cx ?? 120, shadow.cy ?? 118, shadow.r ?? 104, shadow) : '') + (Array.isArray(content) ? content.flat(9).join('') : content);
  // path lặp lại -> <use>
  const count = new Map();
  bodyStr.replace(/ d="([^"]{60,})"/g, (_, d) => { count.set(d, (count.get(d) || 0) + 1); });
  const map = new Map(); let defs = '';
  let nId = 0;
  const shared = new Map();
  for (const [d, c] of count) if (c > 1) shared.set(d, null);
  bodyStr = bodyStr.replace(/<path([^>]*?) d="([^"]{60,})"\/>/g, (m, a, d) => {
    if (!shared.has(d)) return m;
    if (!shared.get(d)) { const id = idOf(nId++); shared.set(d, id); defs += `<path id="${id}" d="${d}"/>`; }
    return `<use href="#${shared.get(d)}"${a}/>`;
  });
  const resolve = (s) => s.replace(/\u27e8\d+\u27e9/g, (tok) => {
    if (!map.has(tok)) { const id = idOf(nId++); map.set(tok, id); defs += resolve(tokInfo(tok).replace('id="__"', `id="${id}"`)); }
    return map.get(tok);
  });
  bodyStr = resolve(bodyStr);
  const nan = bodyStr.match(/NaN|undefined|Infinity/);
  if (nan) throw new Error('svg có giá trị hỏng: ' + bodyStr.slice(Math.max(0, nan.index - 120), nan.index + 40));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 240 240"><defs>${defs}</defs>${bodyStr}</svg>\n`;
}
