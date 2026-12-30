// Bánh tráng trộn: sợi bánh tráng ngấm sa tế rối trong khay giấy, trứng cút, khô bò, xoài xanh bào, rau răm, tắc.
import {
  svg, rng, at, blobPts, tube, along, Pen, closed, open, poly, arcPts, crescent, inset, scatter, lin, rad, el, line, dabs, body, elli,
  num, kraftTray, quailEgg, LIGHT, DEG, TAU,
} from '../kit.mjs';

// ---------------------------------------------------------------- sợi bánh tráng: dải dẹt, xoắn lật mặt
const TONES = [
  { f: ['#FFEEC4', '#FFCB7C', '#F89E40'], b: ['#F59A3C', '#DA6418'], e: '#BC520E' },
  { f: ['#FFDC98', '#FFAE48', '#EE7E1E'], b: ['#EC842A', '#C84C0C'], e: '#A8400A' },
  { f: ['#FFF6DE', '#FFE0A8', '#FDBD68'], b: ['#FBB45C', '#E67E28'], e: '#C46414' },
  { f: ['#FFC670', '#F88B2C', '#DC5712'], b: ['#DE6C1E', '#B23A08'], e: '#8E3208' },
];
const ribbon = (A, B) => new Pen().M(...A[0]).S(A).L(...B[0]).S(B).Z().d;
/** Một sợi: tâm (x,y), hướng rot, dài L, rộng W, độ cong c1..c3, twist = số nửa vòng xoắn. */
function strip(x, y, rot, L, W, [c1, c2, c3], { tone = 0, twist = 0, phase = 0, sh = 0.34 } = {}) {
  const c = TONES[tone], t = at(x, y, rot), N = 6;
  const mid = along(t.all([[-L / 2, c1], [-L / 6, c2], [L / 6, -c2 * 0.4], [L / 2, c3]]), N);
  const cs = (u) => Math.cos(Math.PI * (phase + twist * u));
  const nrm = (i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
  const segs = []; let cur = null;
  for (let i = 0; i < N; i++) {
    const v = cs(i / (N - 1)), side = v >= 0, h = (W / 2) * (0.3 + 0.7 * Math.abs(v)), [nx, ny] = nrm(i), p = mid[i];
    const a = [p[0] + nx * h, p[1] + ny * h], b = [p[0] - nx * h, p[1] - ny * h];
    if (!cur || cur.side !== side) { const prev = cur; cur = { side, A: prev ? [prev.A.at(-1)] : [], B: prev ? [prev.B.at(-1)] : [], n: nrm(i) }; segs.push(cur); }
    cur.A.push(a); cur.B.push(b);
  }
  let back = '', front = '', shade = '';
  for (const s of segs) {
    if (s.A.length < 2) continue;
    const d = ribbon(s.A, [...s.B].reverse());
    const up = s.n[0] * LIGHT[0] + s.n[1] * LIGHT[1] > 0, hi = up ? s.A : s.B, lo = up ? s.B : s.A;
    shade += el(d, '#5A1E04', { opacity: sh, transform: 'translate(1.3 2.4)' });
    const o = el(d, lin(s.side ? c.f : c.b)) + line(open(lo), c.e, 0.9, { opacity: 0.6 }) + (s.side ? line(open(hi), '#FFFBEA', 1.1, { opacity: 0.85 }) : '');
    s.side ? (front += o) : (back += o);
  }
  return shade + back + front;
}

// ---------------------------------------------------------------- khô bò sợi
function jerky(x, y, rot, L, W, seed) {
  const R = rng('kb' + seed), t = at(x, y, rot), q = R.r(4, 8) * (R.chance(0.5) ? 1 : -1);
  const mid = along([[-L / 2, q * 0.4], [-L * 0.15, -q * 0.5], [L * 0.2, -q * 0.1], [L / 2, q * 0.7]], 5);
  const P = t.all(tube(mid, (u) => (W / 2) * (0.7 + 0.3 * Math.sin(Math.PI * u) + R.pm(0.2)), { cap: false })), fib = open(t.all(mid.map(([a, b], i) => [a * 0.9, b + (i % 2 ? 0.5 : -0.5)])));
  return body(P, { k: 0.13, fill: lin(['#CE5230', '#932614', '#4E0F08']), sh: 0.42, shC: '#3A1204', shD: [1.2, 2.4], soft: false }) +
    line(fib, '#430B05', 0.9, { opacity: 0.6, transform: 'translate(.8 1.3)' }) + line(fib, '#F29A6A', 0.9, { opacity: 0.85, transform: 'translate(-.7 -1.4)' });
}

// ---------------------------------------------------------------- xoài xanh bào
function mango(cx, cy, rx, ry, rot, n, seed, layers = 3) {
  const R = rng('xx' + seed); let out = '';
  for (let k = 0; k < layers; k++) {
    let d = '', skin = '';
    for (let i = 0; i < n / layers; i++) {
      const a = R() * TAU, q = Math.sqrt(R()) * (1 - k * 0.16), L = R.r(26, 40), t = at(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, rot + R.pm(42)), b = R.pm(5);
      const p = t.all([[-L / 2, b], [0, -b * 0.6], [L / 2, b * 0.8]]);
      d += open(p); if (R.chance(0.28)) skin += open([p[1], p[2]]);
    }
    const p = (c, w, o = '', q = d) => (q ? `<path stroke="${c}" stroke-width="${w}"${o} d="${q}"/>` : '');
    out += p('#4A3A06', 3.6, ' opacity=".3" transform="translate(1 1.9)"') + p('#9DB83C', 3.9) + p(k % 2 ? '#F6F8BC' : '#E4EF92', 2.8) + p('#6DB53A', 1, ' transform="translate(.7 .9)"', skin) + p('#FFFFF0', 0.8, ' opacity=".9" transform="translate(-.5 -.6)"');
  }
  return `<g fill="none" stroke-linecap="butt">${out}</g>`;
}

// ---------------------------------------------------------------- đậu phộng rang tách đôi
function nuts(list, seed) {
  const R = rng('dp' + seed); let d = '', cleft = '', top = ''; const hi = [];
  for (const [x, y, k = 1] of list) {
    const r = 4.4 * k * R.r(0.88, 1.12), t = at(x, y, R.r(-70, 70), r), a = t(-0.62, 0), b = t(0.62, 0);
    d += closed(t.all([[-1.35, 0.05], [-0.95, -0.68], [0, -0.84], [0.95, -0.66], [1.4, 0], [0.9, 0.7], [0, 0.82], [-0.95, 0.66]]));
    top += open([a, b]); cleft += open(t.all([[-1, 0.02], [0.1, 0.12], [1.05, 0]])); hi.push([x - r * 0.45, y - r * 0.45, 1, -0.5]);
  }
  return el(d, '#3A1A08', { opacity: 0.4, transform: 'translate(1 1.8)' }) + el(d, '#D9963F') + line(top, '#FBDC9A', 5, { transform: 'translate(-.5 -.7)' }) + line(cleft, '#A8641E', 0.8, { opacity: 0.8 }) + dabs(hi, '#FFFBE6', 1.3, { opacity: 0.95 });
}

// ---------------------------------------------------------------- rau răm: lá thon nhọn, vệt chữ V tím sẫm giữa lá
function ram(x, y, rot, L = 34, W = 10.5, bend = 3) {
  const t = at(x, y, rot), prof = (u) => (W / 2) * Math.sin(Math.PI * u ** 0.72) ** 0.95, spine = (u) => bend * Math.sin(Math.PI * u * 0.9);
  const us = [0.12, 0.32, 0.55, 0.78], up = us.map((u) => [u * L, spine(u) - prof(u)]), dn = us.map((u) => [u * L, spine(u) + prof(u)]), tip = [L * 1.03, spine(1)];
  const P = t.all([[0, 0], ...up, tip, ...[...dn].reverse()]), mid = t.all([[0, 0], [0.35 * L, spine(0.35)], [0.7 * L, spine(0.7)], tip]);
  // nửa lá khuất sáng nằm ở phía dưới-phải của gân
  const low = Math.sin((rot + 90) * DEG) * 0.785 + Math.cos((rot + 90) * DEG) * 0.62 > 0 ? dn : up, half = new Pen().M(...mid[0]).S(t.all([[0, 0], ...low, tip])).S([...mid].reverse()).Z().d;
  const w = 0.7, V = poly(t.all([[0.62 * L, spine(0.62)], [0.42 * L, spine(0.42) - prof(0.42) * w], [0.32 * L, spine(0.32) - prof(0.32) * w], [0.48 * L, spine(0.48)], [0.32 * L, spine(0.32) + prof(0.32) * w], [0.42 * L, spine(0.42) + prof(0.42) * w]]));
  let vein = ''; for (const u of [0.18, 0.42, 0.64]) for (const k of [-1, 1]) vein += poly(t.all([[u * L, spine(u)], [(u + 0.15) * L, spine(u + 0.15) + k * prof(u + 0.15) * 0.8]]), false);
  return body(P, { k: 0.15, fill: lin(['#A9E65C', '#46B040', '#1D7836']), sh: 0.36, shC: '#2A1E04', shD: [1.3, 2.4], soft: false }) +
    el(half, '#0F5128', { opacity: 0.3 }) + el(V, '#5E2440', { opacity: 0.62 }) + line(vein, '#D6F59B', 0.6, { opacity: 0.55 }) + line(open(mid), '#E2F9AE', 1, { opacity: 0.9 });
}
const stem = (pts) => line(open(pts), '#3A1A08', 2.6, { opacity: 0.3, transform: 'translate(1 1.8)' }) + line(open(pts), '#A2453A', 2.3) + line(open(pts), '#E59A78', 0.8, { opacity: 0.8 });

// ---------------------------------------------------------------- tắc cắt đôi: vỏ xanh, ruột cam mọng
function tac(x, y, r, rot, seed) {
  const u = r / 14, t = at(x, y, rot, u), P = t.all(blobPts(14, 13.4, { seed: 'tac' + seed, n: 10, wob: 0.02 }));
  const side = P.map(([a, b]) => [a + 2 * u, b + 3.2 * u]), gl = [];
  let seg = '';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 360, w = 360 / 7 - 9;
    seg += closed(t.all([[Math.cos(a * DEG) * 2, Math.sin(a * DEG) * 2], ...arcPts(0, 0, 11, a - w / 2, a + w / 2, 3)]), 0.12);
    const p = t(...arcPts(0, 0, 8.6, a - 10, a, 2)[0]), q = t(...arcPts(0, 0, 5.4, a - 4, a, 2)[0]); gl.push([...p, (q[0] - p[0]) * 0.7, (q[1] - p[1]) * 0.7]);
  }
  const seeds = [40, 190].map((a) => { const s = t(...arcPts(0, 0, 5.2, a, a, 2)[0]); return elli(...s, 2.3 * u, 1.3 * u, '#FFF8DE', rot + a) + elli(s[0] + 0.5, s[1] + 0.5, 1.4 * u, 0.7 * u, '#DDBB72', rot + a, { opacity: 0.7 }); }).join('');
  return body(side, { fill: lin(['#8CCB3A', '#3F9A35', '#1A6A2C']), sh: 0.42, shC: '#2A1E04', shD: [1.5, 2.8] }) + el(closed(P), lin(['#C6EA62', '#6DB83A', '#2F8A34'])) +
    el(closed(inset(P, 1.4 * u)), '#FFF4CE') + el(seg, lin(['#FFC64A', '#FF9A1A', '#EE7206'])) + dabs(gl, '#FFEDB4', 1.3 * u, { opacity: 0.9 }) + seeds + el(crescent(P, { w: 1.1 * u, e: 0.2 * u }), '#F8FFD8', { opacity: 0.8 });
}

// ---------------------------------------------------------------- sợi lớp dưới
/** Các sợi nằm dưới (lines: mảng đường tâm, cùng lớp cùng màu): dải dẹt vẽ bằng nét chồng bóng, mép, thân, ánh cho nhẹ file. */
function flat(lines, W, tone, deep = false) {
  const c = TONES[tone], d = lines.map((l) => open(l)).join(''), p = (stroke, w, o = '') => `<path stroke="${stroke}" stroke-width="${num(w)}"${o} d="${d}"/>`;
  if (deep) return p('#6A2204', W, ' opacity=".4" transform="translate(1.4 2.5)"') + p(c.e, W + 1.2) + p(c.b[0], W);
  return p('#5A1E04', W, ' opacity=".34" transform="translate(1.4 2.5)"') + p(c.e, W + 1.1) + p(lin(c.f), W) + p('#FFFBEA', 1.1, ' opacity=".8" stroke-dasharray="0 4 38" transform="translate(-1.6 -2)"');
}
const wavy = (x, y, rot, L, c) => at(x, y, rot).all([[-L / 2, c], [-L / 6, -c * 0.7], [L / 6, c * 0.4], [L / 2, -c * 0.6]]);

export default () => {
  const R = rng('a6'), cx = 119, cy = 116, rot = -6;
  const box = poly(at(cx, cy, rot).all([[-94, -81], [94, -81], [94, 81], [-94, 81]]));
  const shadow = `<g fill="#0C3B22" stroke="#0C3B22" stroke-linejoin="round" transform="translate(4 7)">${Array.from({ length: 10 }, (_, i) => `<path opacity=".05" stroke-width="${24 - i * 2}" d="${box}"/>`).join('')}</g>`;
  const out = [kraftTray(cx, cy, 198, 172, { rot, liner: true, seed: 5 }).replace(/<path[^>]*#9C6632[^>]*>/, '')];

  // nền gò sẫm để khe hở giữa các sợi có chiều sâu
  const mound = at(cx, cy - 1, rot).all(blobPts(80, 67, { seed: 'mound', n: 14, wob: 0.04, sq: 2.8 }));
  out.push(el(closed(mound), '#5A2A08', { opacity: 0.3, transform: 'translate(3 5)' }), el(closed(mound), rad(['#DB7526', '#B9520F', '#983C08'])));

  // sợi: lớp chìm, vòng ngoài ôm theo mép gò, vòng trong cuộn rối
  const T = at(cx, cy, rot), ring = (a, k) => { const c = Math.cos(a), n = Math.sin(a); return T(Math.sign(c) * Math.abs(c) ** 0.75 * 86 * k, Math.sign(n) * Math.abs(n) ** 0.75 * 72 * k); };
  const loose = (a, k, s0) => { const p = ring(a, k), r = R.r(16, 26); return R.chance(0.6) ? arcPts(...p, r, s0, s0 + R.r(120, 200), 5, r * R.r(0.72, 1)) : wavy(...p, s0, R.r(48, 66), R.r(6, 11) * (R.chance(0.5) ? 1 : -1)); };
  let base = '';
  for (const [tone, k] of [[3, 0.6], [1, 0.42]]) base += flat(Array.from({ length: 9 }, (_, i) => loose((i / 9) * TAU + R.pm(0.4) + k, k * R.r(0.8, 1.15), R() * 360)), 9.5, tone, true);
  const rim = (a) => { const sw = R.r(0.38, 0.54), k = R.r(0.82, 0.97), lean = R.pm(0.2); return [ring(a - sw, k - lean), ring(a - sw * 0.35, k), ring(a + sw * 0.35, k), ring(a + sw, k + lean * 0.8 - 0.05)]; };
  for (const [i, tone] of [0, 2, 1, 0, 2, 3, 0].entries()) { const a = i * 0.9 + R.pm(0.14); base += flat([rim(a), rim(a + Math.PI + R.pm(0.2))], R.r(9, 11), tone); }
  for (const [i, [tone, k]] of [[2, 0.7], [1, 0.62], [0, 0.7], [0, 0.55], [3, 0.66], [2, 0.6], [2, 0.28]].entries()) { const a = i * 1.35 + R.pm(0.3), s0 = R() * 360; base += flat([loose(a, k, s0), loose(a + Math.PI, k * R.r(0.85, 1.1), s0 + R.r(60, 200))], R.r(9, 11), tone); }
  out.push(`<g fill="none" stroke-linecap="butt">${base}</g>`);

  // vài sợi xoắn lật mặt ở mép
  for (const a of [[52, 84, 62, 66, 11, [9, -8, 9], { tone: 0, twist: 1.1, phase: -0.1 }], [186, 158, 104, 58, 11, [-9, 8, -6], { tone: 2, twist: 1, phase: 0 }], [203, 108, 78, 58, 10.5, [8, -7, 7], { tone: 0, twist: 1.1, phase: -0.05 }], [104, 184, 2, 66, 10.5, [-7, 8, -9], { tone: 0, twist: 1.2, phase: -0.15 }], [150, 54, 8, 60, 10.5, [8, -7, 6], { tone: 2, twist: 1, phase: 0.1 }]]) out.push(strip(...a));

  // xoài bào trái-dưới, khô bò phải
  out.push(mango(76, 144, 18, 14, -28, 24, 1));
  out.push(ram(176, 84, -78, 36, 12, 3), ram(174, 86, -128, 34, 11.5, -3), ram(175, 86, -24, 34, 11.5, 3));
  for (const [i, [x, y, r, L, w]] of [[146, 122, 24, 44, 8.6], [176, 114, -58, 36, 8], [160, 100, 6, 44, 8.6], [172, 124, 34, 36, 7.6], [160, 112, -14, 46, 8.8]].entries()) out.push(jerky(x, y, r, L, w, i));

  out.push(mango(112, 176, 20, 4, 4, 5, 3, 1), mango(152, 60, 9, 5, -20, 6, 4, 1), jerky(66, 72, -40, 32, 7, 11), jerky(136, 174, 12, 34, 7, 12));

  // cụm trứng cút
  out.push(quailEgg(127, 72, { r: 17.5, rot: 28, half: true, seed: 2 }), quailEgg(87, 84, { r: 18.5, rot: -38, half: true, seed: 1 }), quailEgg(116, 105, { r: 18.5, rot: 8, half: true, seed: 3 }));

  // sợi ôm lên trên trứng và xoài
  out.push(strip(66, 112, 64, 58, 10.5, [10, -8, 6], { tone: 2, twist: 1, phase: -0.1 }));
  out.push(strip(117, 137, -8, 70, 11, [9, -9, 10], { tone: 0, twist: 1.1, phase: 0.05 }));
  out.push(strip(104, 57, -16, 56, 10, [-8, 7, -7], { tone: 1, twist: 0.9, phase: -0.1 }));

  // rau răm trước và tắc
  out.push(stem([[92, 180], [104, 172], [118, 165]]), ram(112, 168, -158, 34, 11.5, 3), ram(116, 166, 152, 33, 11, -3), ram(116, 166, -8, 34, 11.5, 3));
  out.push(tac(161, 155, 18.5, 14, 1));

  // đậu phộng rải từng cụm, muối tôm
  out.push(nuts([[104, 130], [113, 134, 0.9], [60, 108], [64, 119, 1.05], [57, 128, 0.85], [152, 82], [147, 92, 0.85], [186, 142], [193, 134, 0.9], [134, 152, 1.05], [140, 160, 0.85], [66, 168], [76, 173, 0.9], [106, 70, 0.8], [84, 62, 0.9]], 1));
  // muối tôm và vảy ớt: né trứng và tắc để mặt trứng sạch
  const calm = [[127, 72, 15], [87, 84, 16], [116, 105, 16], [163, 153, 18]], salt = scatter(inset(mound, 4), 66, R, 6).filter(([x, y]) => !calm.some(([a, b, r]) => Math.hypot(x - a, y - b) < r)).map(([x, y]) => [x, y, R.pm(1.5), R.pm(1.2)]);
  out.push(dabs(salt.slice(0, 15), '#C4200A', 2, { opacity: 0.9 }), dabs(salt.slice(15, 36), '#E2451A', 1.2), dabs(salt.slice(36), '#FFF0D6', 1.1, { opacity: 0.9 }));
  out.push(dabs([[80, 74], [94, 95], [121, 62], [136, 82], [126, 112], [106, 98]], '#D8361A', 1.3));

  // gom thuộc tính nét chung ra ngoài cho nhẹ
  const art = out.flat(9).join('').replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '');
  return svg(`<g stroke-linecap="round" stroke-linejoin="round">${art}</g>`, { shadow });
};
