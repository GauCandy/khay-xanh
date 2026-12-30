// Mì cay kim chi hải sản: tô đá đen, nước dùng đỏ au, mì xoăn, kim chi, tôm, mực, nấm kim châm, trứng lòng đào.
import {
  svg, rng, at, blobPts, closed, open, tube, along, arcPts, inset, crescent, clip, scatter, body,
  lin, linU, rad, radU, el, line, circ, elli, dabs, num, lerp, clamp, LIGHT,
  bowlShade, shrimp, eggHalf, chilliSlice,
} from '../kit.mjs';

const CX = 120, CY = 116, R0 = 104, RI = 88;
const LO = [-LIGHT[0], -LIGHT[1]];

/** Rút gọn file: gom kiểu đầu nét về thẻ gốc; đường Catmull-Rom có điểm điều khiển đối xứng nên c -> s, bỏ chữ lệnh lặp. */
function slim(out) {
  const join = (ns) => ns.reduce((q, n) => { const t = num(n); return q + (q && !(t[0] === '-' || (t[0] === '.' && /\.\d*$/.test(q))) ? ' ' : '') + t; }, '');
  // vùng cắt trùng với hình đã có trong defs thì trỏ lại hình đó
  const ids = new Map([...out.matchAll(/<path id="(\w+)" d="([^"]+)"/g)].map((m) => [m[2], m[1]]));
  out = out.replace(/(<clipPath[^>]*>)<path d="([^"]+)"\/>/g, (m, h, d) => (ids.has(d) ? `${h}<use href="#${ids.get(d)}"/>` : m));
  return out.replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replace('<svg ', '<svg stroke-linecap="round" stroke-linejoin="round" ').replace(/ d="([^"]+)"/g, (m, d) => {
    if (/[^Mlchz\d\s.-]/.test(d)) return m;
    let r = '', last = '', px = null, py = null;
    for (const [, c, a] of d.matchAll(/([Mlchz])([^Mlchz]*)/g)) {
      const v = (a.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
      let k = c, w = v;
      if (c === 'c') {
        if (px !== null && Math.abs(v[0] - px) < 0.16 && Math.abs(v[1] - py) < 0.16) { k = 's'; w = v.slice(2); }
        px = v[4] - v[2]; py = v[5] - v[3];
      } else px = null;
      const t = join(w);
      if (k === last && 'sc'.includes(k)) r += (t[0] === '-' || (t[0] === '.' && /\.\d*$/.test(r)) ? '' : ' ') + t; else r += k + t;
      last = k;
    }
    return ` d="${r}"`;
  });
}

// ---------------------------------------------------------------- tô đá đen
function stoneBowl() {
  const R = rng('da'), ring = (r, stroke, w, o) => `<circle cx="${CX}" cy="${CY}" r="${num(r)}" fill="none" stroke="${stroke}" stroke-width="${w}"${o ? ` opacity="${o}"` : ''}/>`;
  const arc = (r, a, b) => open(arcPts(CX, CY, r, a, b, 6));
  const speck = (n) => Array.from({ length: n }, () => arcPts(CX, CY, R.r(91.5, 102.5), R() * 360, 0, 2)[0]);
  return circ(CX, CY, R0, lin(['#6A6963', '#373632', '#131211'])) +
    ring(R0 - 1, lin(['#A9A79C', '#4A4844', '#1C1B19']), 1.8) +
    ring(97.4, lin(['#7C7A72', '#403E3A', '#2B2A27']), 7) +
    dabs(speck(36), '#0B0A09', 1.5, { opacity: 0.5 }) + dabs(speck(30), '#C9C6B8', 1, { opacity: 0.42 }) +
    circ(CX, CY, 92.6, lin(['#080706', '#24211E', '#6B665C'])) +
    line(arc(99, 196, 246), '#F6F3E6', 2.2, { opacity: 0.7 }) + line(arc(99, 253, 260), '#F6F3E6', 2.2, { opacity: 0.6 }) + line(arc(99.5, 28, 60), '#D8D4C4', 1.3, { opacity: 0.35 });
}
function redBroth() {
  return circ(CX, CY, RI, radU([[0, '#F0522A'], [0.6, '#D02A12'], [0.86, '#A81808'], [1, '#6E0C04']], CX + 8, CY + 12, RI * 1.06)) +
    line(open(arcPts(CX, CY, RI - 3.6, 14, 88, 7)), '#FF9A6A', 2, { opacity: 0.5 });
}
/** Váng dầu ớt và ớt bột nổi quanh mép, chỉ vẽ ở chỗ nước hở. */
function chilliOil() {
  const R = rng('vang'), pt = (r, a) => arcPts(CX, CY, r, a, 0, 2)[0], big = [], small = [], fl = [];
  for (const a of [34, 47, 84, 113, 126, 163, 175, 187, 244, 257, 297, 325, 342, 356, 9]) big.push([...pt(RI - R.r(6, 17), a + R.pm(1.5)).map((v) => Math.round(v)), Math.round(R.r(1.9, 4.1) * 5) / 5]);
  for (let i = 0; i < 36; i++) small.push(pt(RI - R.r(4, 24), R() * 360));
  for (let i = 0; i < 30; i++) fl.push([...pt(RI - R.r(4, 26), R() * 360), R.pm(1.3), R.pm(1.3)]);
  const o = big.map(([x, y, q]) => `M${num(x - q)} ${num(y)}a${num(q)} ${num(q)} 0 1 0 ${num(q * 2)} 0a${num(q)} ${num(q)} 0 1 0 ${num(-q * 2)} 0z`).join('');
  return dabs(small, '#FF8A4E', 1.9, { opacity: 0.6 }) + dabs(fl, '#5E0A02', 1.5, { opacity: 0.75 }) +
    line(o, '#FFC29A', 0.7, { fill: '#FF7A45', 'fill-opacity': 0.6, opacity: 0.9 }) + dabs(big.map(([x, y, q]) => [x - q * 0.35, y - q * 0.42]), '#FFFFFF', 1.1, { opacity: 0.9 });
}

/** Đường mượt trên lưới nguyên (toạ độ phóng K lần) để sợi mì nhẹ file. */
const K = 2.5;
function snake(pts, k = 0.2) {
  const P = pts.map((p) => p.map((v) => Math.round(v * K))), f = (v) => { const q = String(Math.round(v)); return q[0] === '-' ? q : ' ' + q; };
  let d = `M${P[0][0]}${f(P[0][1])}s`;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], c = P[i + 2] ?? b;
    d += f(b[0] - (c[0] - a[0]) * k - a[0]) + f(b[1] - (c[1] - a[1]) * k - a[1]) + f(b[0] - a[0]) + f(b[1] - a[1]);
  }
  return d.replace('s ', 's');
}
// ---------------------------------------------------------------- mì gói xoăn: các sợi gợn cùng nhịp
function curl(guide, { k = 4, w = 3.9, amp = 2.3, step = 6, seed = 1, dim = false } = {}) {
  let L = 0; for (let i = 1; i < guide.length; i++) L += Math.hypot(guide[i][0] - guide[i - 1][0], guide[i][1] - guide[i - 1][1]);
  const G = along(guide, Math.max(6, Math.round(L / step))), R = rng('mi' + seed);
  let d = '';
  for (let i = 0; i < k; i++) {
    const o = (i - (k - 1) / 2) * (w + 0.25), cut = R.i(0, 1), pts = [];
    for (let j = cut; j < G.length - R.i(0, 1); j++) {
      const a = G[Math.max(0, j - 1)], b = G[Math.min(G.length - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const q = o + (j % 2 ? amp : -amp) * R.r(0.85, 1.15);
      pts.push([G[j][0] - (dy / l) * q, G[j][1] + (dx / l) * q]);
    }
    d += snake(pts);
  }
  const z = (c, q, o) => line(d, c, q * K, o), up = (x, y) => `translate(${num(x * K)} ${num(y * K)})`;
  const body = dim ? z('#7A1E06', w + 1) + z('#CF6A1C', w) + z('#E8902F', w * 0.5, { transform: up(-0.4, -0.6) })
    : z('#5E0E03', w + 1.4, { opacity: 0.42, transform: up(1.3, 2.2) }) + z('#A8480F', w + 1) + z('#F09A2C', w) + z('#FFCB55', w * 0.64, { transform: up(-0.4, -0.6) }) + z('#FFF3BE', w * 0.22, { opacity: 0.95, transform: up(-0.7, -1) });
  return `<g transform="scale(${1 / K})">${body}</g>`;
}
function noodles() {
  const base = at(116, 124).all(blobPts(67, 60, { seed: 'nenmi', n: 14, wob: 0.06 }));
  const A = (x, y, r, a, b, ry = r) => arcPts(x, y, r, a, b, 7, ry);
  const paths = [
    A(112, 122, 60, 128, 222, 56), A(116, 120, 62, 44, 128, 58), A(120, 126, 50, -16, 48),
    A(98, 116, 40, 66, 186, 32), A(150, 124, 32, 70, 200, 34), A(108, 176, 42, 205, 322, 34),
    A(112, 108, 32, 8, 160, 28), A(124, 144, 32, 186, 330, 26),
  ];
  // lớp mì chìm dưới nước, sẫm hơn, lấp các khoảng hở
  const deep = [[[58, 108], [86, 104], [112, 107], [134, 106]], [[62, 132], [92, 128], [130, 134], [170, 130]], [[92, 156], [118, 152], [146, 156], [166, 152]]].map((p, i) => curl(p, { seed: 'd' + i, k: 5, w: 4.1, step: 7, amp: 2.6, dim: true })).join('');
  return el(closed(base), '#4E0A02', { opacity: 0.4, transform: 'translate(2 3.4)' }) + el(closed(base), rad(['#A83A0C', '#94260A', '#7A1606'])) + deep + paths.map((p, i) => curl(p, { seed: i, k: i > 5 ? 3 : 4 })).join('');
}

// ---------------------------------------------------------------- kim chi cải thảo
// miếng cải cắt khúc: sống trắng bè ra ở gốc (cắt phẳng), lá nhăn đỏ, chót lá vàng xanh
function kimchi(x, y, { rot = 0, s = 1, seed = 1, len = 54, w = 38, bend = 5 } = {}) {
  const R = rng('kc' + seed), t = at(x, y, rot, s), N = 12, top = [], bot = [], a = len / 2;
  const mid = (u) => [lerp(-a, a, u), Math.sin(u * Math.PI) * -bend];
  const hw = (u) => lerp(9.2, w / 2, Math.sin(clamp((u - 0.12) / 0.6) * Math.PI / 2)) * (u > 0.8 ? Math.sqrt(Math.max(0.2, 1 - ((u - 0.8) / 0.22) ** 2)) : 1);
  for (let i = 0; i <= N; i++) {
    const u = i / N, [mx, my] = mid(u), f = clamp((u - 0.12) * 4), z = (i % 2 ? 2 : -1.8) * f;
    top.push([mx + R.pm(1.4) * f, my - hw(u) - z - R.pm(1) * f]); bot.push([mx + R.pm(1.4) * f, my + hw(u) - z + R.pm(1) * f]);
  }
  const P = t.all([...top, [a + 1.5, -3], [a - 0.6, 2.5], ...bot.reverse(), [-a - 0.8, 0]]), d = closed(P, 0.15);
  const rb = (u) => lerp(8, 0.8, clamp(u / 0.8) ** 0.75), rib = t.all([...[0, 0.18, 0.4, 0.62, 0.82].map((u) => { const [p, q] = mid(u); return [p, q - rb(u)]; }), ...[0.82, 0.62, 0.4, 0.18, 0].map((u) => { const [p, q] = mid(u); return [p, q + rb(u)]; })]);
  let vein = '', dark = '', gr = '';
  for (const u of [0.2, 0.36, 0.52, 0.68]) for (const k of [-1, 1]) {
    const [p, q] = mid(u), v = Math.min(0.94, u + 0.24), [c, e] = mid(v), h = hw(Math.min(0.88, v)) * 0.96;
    vein += open(t.all([[p, q + k * rb(u) * 0.8], [lerp(p, c, 0.5), q + k * h * 0.52], [c, e + k * h]]));
    dark += open(t.all([[p + 5, q + k * rb(u)], [lerp(p, c, 0.5) + 4.6, q + k * h * 0.55], [c + 4.6, e + k * h]]));
  }
  for (const k of [-0.5, 0.05, 0.55]) gr += open(t.all([0.02, 0.24, 0.5].map((u) => { const [p, q] = mid(u); return [p, q + rb(u) * k]; })));
  const inner = inset(P, 2.6 * s), fl = scatter(inner, 14, R, 4 * s), fl2 = scatter(inner, 9, R, 5.5 * s);
  const wet = [0.44, 0.6, 0.76].map((u, i) => { const [p, q] = mid(u), h = hw(u) * 0.66; return open(t.all([[p, q - h], [p + 3.6, q - h - 0.6 + i * 0.5]])); }).join('');
  return body(P, { fill: linU([[0, '#FFB861'], [0.3, '#F97A2E'], [0.62, '#E33C15'], [0.86, '#CF3410'], [1, '#D98A2B']], ...t(-a, 0), ...t(a, 0)), sh: 0.44, shC: '#3E0702', shD: [1.7, 3], lo: '#7E0E04', loW: 5 * s, loO: 0.4, k: 0.15 }) +
    clip(d, line(dark, '#8E1006', 3 * s, { opacity: 0.45 }) + line(vein, '#FFB765', 1.5 * s, { opacity: 0.85 })) +
    el(closed(rib, 0.13), linU([[0, '#FFFBEA'], [0.35, '#FFEBC0'], [0.75, '#FFC67C'], [1, '#FF9A4A']], ...t(-a, 0), ...t(len * 0.34, 0))) +
    line(gr, '#F0A35C', 1 * s, { opacity: 0.75 }) + el(crescent(rib, { dir: LO, w: 2.4 * s }), '#E4581F', { opacity: 0.55 }) +
    dabs(fl, '#A3140A', 1.5 * s, { opacity: 0.85 }) + dabs(fl2.map((p) => [...p, R.pm(1.6), R.pm(1.6)]), '#D62A10', 1.8 * s) +
    el(crescent(P, { w: 1.7 * s, e: 0.7 * s, cut: 0.2 }), '#FFE2AE', { opacity: 0.85 }) + line(wet, '#FFFFFF', 1.6 * s, { opacity: 0.85 });
}

// ---------------------------------------------------------------- nấm kim châm: bó chân, xoè mũ
function enokiBundle(x, y, { rot = 0, s = 1, seed = 1 } = {}) {
  const R = rng('kcm' + seed), t = at(x, y, rot, s);
  const row = (n, spread, l0, l1, r) => {
    let stems = '', o = ''; const caps = [];
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : i / (n - 1) - 0.5, L = R.r(l0, l1) - Math.abs(u) * 9, y1 = u * spread + R.pm(1.6);
      stems += open(t.all([[0, u * 13], [L * 0.45, u * 17 + R.pm(1.2)], [L, y1]]));
      caps.push([...t(L + 1, y1), r * R.r(0.85, 1.2)]);
    }
    o += line(stems, '#6E1A05', 3.6 * s, { opacity: 0.34, transform: 'translate(1.2 2.1)' }) + line(stems, '#CFA66C', 3.2 * s) + line(stems, '#FFF4DA', 2.3 * s) + line(stems, '#FFFFFF', 0.8 * s, { opacity: 0.9, transform: 'translate(-.4 -.5)' });
    for (const [a, b, q] of R.shuffle(caps)) o += cap(a, b, q > r ? 1 : 0);
    return o;
  };
  // hai cỡ mũ nấm vẽ một lần, còn lại dùng <use>
  const seen = {};
  const cap = (a, b, i) => {
    const u = `<use href="#mu${i}" x="${num(a)}" y="${num(b)}"/>`; if (seen[i]) return u;
    seen[i] = 1; const q = [3.6, 4.4][i] * s;
    return `<defs><g id="mu${i}">${circ(0.9, 1.5, q, '#7A3A12', { opacity: 0.45 })}${elli(0, 0, q, q * 0.9, rad(['#FFFFFF', '#FFF3D4', '#E0B878'], [0.36, 0.3, 0.72]), rot + 90)}${circ(-q * 0.3, -q * 0.36, q * 0.26, '#FFFFFF')}</g></defs>${u}`;
  };
  return row(8, 50, 52, 62, 3.9) + row(7, 38, 40, 49, 4) + row(4, 21, 28, 35, 3.9);
}

// ---------------------------------------------------------------- khoanh mực dày, viền da tím hồng
function squid(x, y, { r = 15, rot = 0, seed = 1, h = 4.4, k = 0.82 } = {}) {
  const O = at(x, y, rot).all(blobPts(r, r * k, { seed: 'mu' + seed, n: 12, wob: 0.05 })), I = inset(O, r * 0.37);
  const dn = (P, m) => P.map(([a, b]) => [a + m * 0.35, b + m]), low = dn(O, h), hole = closed(I);
  // thành ngoài: hợp của mặt trên và mặt dưới
  const side = 'evenodd';
  let s = el(closed(low) + closed(dn(I, h * 0.3)), '#4A0A02', { opacity: 0.4, 'fill-rule': side, transform: 'translate(1.4 2.2)' });
  s += el(closed(low) + closed(dn(I, h * 0.3)), lin(['#F3B7A8', '#DB8C86', '#A9566A']), { 'fill-rule': side });
  s += el(closed(O) + hole, lin(['#FFFFFF', '#FFF3EA', '#F1D2C2']), { 'fill-rule': side });
  s += clip(hole, line(closed(dn(I, -h * 0.1)), '#E2AFA0', h * 1.1, { opacity: 0.95 }));
  s += line(closed(inset(O, r * 0.05)), '#D98C8C', 0.9, { opacity: 0.7 }) + line(hole, '#C98A7A', 0.8, { opacity: 0.7 });
  return s + el(crescent(O, { w: r * 0.15, e: r * 0.09, cut: 0.25 }), '#FFFFFF');
}

// ---------------------------------------------------------------- hành lá xắt khoanh to
function scallions(list, seed = 1) {
  const R = rng('hanh' + seed), d = ['', ''], pith = [], hi = [];
  for (const [x, y, q] of list) {
    d[R.chance(0.65) ? 0 : 1] += closed(at(x, y, R.r(0, 180)).all(blobPts(q, q * R.r(0.72, 0.95), { seed: x, n: 6, wob: 0.05 })));
    pith.push([x + 0.2, y + 0.2]); hi.push([x - q * 0.62, y - q * 0.62]);
  }
  return d.map((p) => line(p, '#3A0D02', 2.4, { opacity: 0.4, transform: 'translate(.9 1.5)' })).join('') + line(d[0], '#259238', 2.4, { fill: '#C6EB92' }) + line(d[1], '#63BE3A', 2.4, { fill: '#E3F7B9' }) +
    dabs(pith, '#4E9A3A', 1.4, { opacity: 0.55 }) + dabs(hi, '#F0FFD0', 0.9, { opacity: 0.95 });
}

export default () => slim(svg([
  stoneBowl(),
  redBroth(),
  chilliOil(),
  noodles(),
  bowlShade(CX, CY, RI, { color: '#2A0501', o: 0.6 }),
  enokiBundle(92, 102, { rot: 206, s: 1.02, seed: 2 }),
  kimchi(100, 56, { rot: -100, s: 0.96, seed: 5, bend: -4 }),
  kimchi(127, 58, { rot: -38, s: 0.98, seed: 3 }),
  kimchi(111, 82, { rot: 12, s: 1.08, seed: 8 }),
  shrimp(173, 141, { rot: 58, s: 1.4 }),
  shrimp(168, 77, { rot: -54, s: 1.5 }),
  squid(105, 181, { r: 14, rot: 10, seed: 4 }),
  squid(139, 183, { r: 14.6, rot: -24, seed: 2 }),
  squid(122, 169, { r: 16, rot: 18, seed: 7 }),
  eggHalf(75, 150, { r: 25, rot: -32, tone: 'jammy' }),
  scallions([[104, 114, 3.3], [115, 112, 3], [124, 111, 4], [97, 131, 2.8], [117, 128, 3.4], [105, 137, 2.9], [87, 133, 3.5], [127, 142, 3.3], [132, 134, 3.1], [139, 121, 3.4], [116, 146, 2.7], [97, 121, 2.6]]),
  chilliSlice(108, 121, { r: 6, rot: 20, seed: 1 }),
  chilliSlice(137, 131, { r: 5.4, rot: -30, seed: 2 }),
], { shadow: { cx: CX, cy: CY, r: R0 } }));
