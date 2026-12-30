// Hủ tiếu Nam Vang: nước trong, sợi mảnh trong veo, đôi tôm, gan, thịt băm, trứng cút, hẹ giá, tỏi phi.
import {
  svg, bowl, bowlShade, quailEgg, rng, at, blobPts, closed, open, poly, lin, radU, clip, el, line, circ, elli, dabs,
  crescent, inset, tube, arcPts, body, lerp, num, LIGHT, along, scatter,
} from '../kit.mjs';

const CX = 120, CY = 118, RO = 104, RI = RO * 0.86;
const LO = [-LIGHT[0], -LIGHT[1]];

// ---------------------------------------------------------------- nước dùng trong
function clearBroth() {
  let s = circ(CX, CY, RI, radU([[0, '#FFF8DF'], [0.55, '#FEEEC0'], [0.86, '#FADF9E'], [1, '#F1CE80']], CX + 8, CY + 12, RI * 1.06));
  s += el(crescent(arcPts(CX, CY, RI * 0.965, 0, 342, 20), { dir: LO, w: 6, pow: 1.4, cut: 0.3 }), '#FFFBE6', { opacity: 0.6 });
  return s;
}
function oil(list) {
  let s = '', ring = ''; const hi = [];
  for (const [x, y, r] of list) {
    s += circ(x, y, r, '#FFF0B4', { opacity: 0.6 });
    ring += `<circle cx="${num(x)}" cy="${num(y)}" r="${num(r)}" fill="none" stroke="#C98B2C" stroke-width=".7" opacity=".5"/>`;
    hi.push([x - r * 0.35, y - r * 0.4]);
  }
  return s + ring + dabs(hi, '#FFFFFF', 1.1, { opacity: 0.95 });
}

// ---------------------------------------------------------------- sợi hủ tiếu dai, trong
/** guides: một hoặc nhiều đường dẫn (cùng lớp, không cắt nhau). */
function hank(guides, { k = 6, w = 2, seed = 1, o = 1, spread = 0.5 } = {}) {
  const R = rng('hank' + seed);
  let ds = '';
  for (const guide of Array.isArray(guides[0][0]) ? guides : [guides]) {
    const G = along(guide, Math.max(4, guide.length));
    for (let i = 0; i < k; i++) {
      const off = (i - (k - 1) / 2) * (w + 0.45), fan = R.pm(spread);
      ds += open(G.map((p, j) => {
        const a = G[Math.max(0, j - 1)], b = G[Math.min(G.length - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const u = j / (G.length - 1), q = off * (1 + 0.22 * Math.sin(u * Math.PI * 2 + seed)) + fan * Math.sin(u * 5);
        return [p[0] - (dy / l) * q, p[1] + (dx / l) * q];
      }));
    }
  }
  const s = line(ds, '#8A5E1C', w + 1.1, { opacity: 0.24, transform: 'translate(.9 1.6)' }) + line(ds, '#C49A52', w + 0.8, { opacity: 0.85 }) +
    line(ds, '#F4E6C0', w) + line(ds, '#FFFEF6', w * 0.62, { opacity: 0.95, transform: 'translate(-.25 -.35)' });
  return o < 1 ? `<g opacity="${o}">${s}</g>` : s;
}

// ---------------------------------------------------------------- tôm luộc bóc nõn, từng đốt xếp lớp
function prawn(x, y, { rot = 0, s = 1 } = {}) {
  const t = at(x, y, rot, s), all = (P) => P.map((p) => t(...p));
  const N = 48, mid = along([[-13, 15], [-18.5, 5], [-15.5, -7.5], [-4.5, -15.5], [8.5, -13.5], [16, -4.5], [15.4, 6]], N + 1);
  const wid = (u) => lerp(9.6, 3.5, u ** 1.1);
  const fr = (u) => {
    const i = Math.min(N, Math.max(0, Math.round(u * N))), a = mid[Math.max(0, i - 1)], b = mid[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return { p: mid[i], n: [dy / l, -dx / l], f: [dx / l, dy / l], w: wid(u) };
  };
  // q: -1 mép lưng, 1 mép bụng
  const P = (u, q, push = 0) => { const { p, n, f, w } = fr(u); return [p[0] - n[0] * q * w + f[0] * push, p[1] - n[1] * q * w + f[1] * push]; };
  const outline = all(tube(along(mid, 11), (u) => wid(u) * (u < 0.05 ? 0.8 : 1)));
  let o = el(closed(outline), '#5A2408', { opacity: 0.16, transform: 'translate(2.8 4.4)' }) + el(closed(outline), '#5A2408', { opacity: 0.34, transform: 'translate(1.4 2.4)' });
  // đuôi xoè
  const fins = [
    [[14, 7], [8.6, 10.5], [4.4, 16.6], [5, 21.4], [10.4, 19.6], [14.6, 13.6]],
    [[17, 7], [20.4, 10.6], [23, 16.4], [27, 18.4], [27, 12.6], [23, 7.2], [18, 5]],
    [[13.6, 7], [12.6, 13], [13.4, 20.4], [17, 24], [19.8, 19.4], [19.2, 12], [17, 6.6]],
  ];
  for (const F of fins) o += body(all(F), { fill: lin(['#FF7A45', '#E8431C', '#A82408']), hi: '#FFC9A8', hiW: 1.7 * s, hiE: 0.6 * s, hiO: 0.85, sh: 0.3, shC: '#5A2408', shD: [1, 1.7], soft: false });
  o += line(open(all([[13.4, 9], [9.6, 14], [7.4, 18.4]])) + open(all([[15.6, 9], [15.8, 15], [16.4, 21]])) + open(all([[18.4, 7.8], [22, 11.6], [25, 15.6]])), '#8E1C06', 0.8 * s, { opacity: 0.5 });
  // sáu đốt, vẽ từ đuôi lên đầu để đốt trước chờm lên đốt sau
  const S = 6, flesh = radU([[0.4, '#FFEFE0'], [0.6, '#FFC9A8'], [0.84, '#FF9767'], [1, '#F66B36']], ...t(-1, 2), 27 * s);
  for (let j = S - 1; j >= 0; j--) {
    const a = Math.max(0, j / S - 0.02), b = Math.min(1, (j + 1) / S + 0.035), m = (a + b) / 2;
    o += el(closed(all([P(a, -0.98), P(m, -1.07), P(b, -0.94), P(b, -0.4, 1.6), P(b, 0.35, 1.8), P(b, 0.96), P(m, 1.02), P(a, 0.96), P(a, 0, j ? 0 : -3.8)])), flesh);
    o += el(closed(all([P(b, -0.95), P(b, -0.4, 1.6), P(b, 0.35, 1.8), P(b, 0.9), P(b, 0.1, -1), P(b, -0.45, -2.5), P(b - 0.05, -1.02)])), '#E2431A', { opacity: 0.85 });
  }
  // ánh nước trên lưng
  const seg = [[0.03, 0.12], [0.2, 0.29], [0.37, 0.45], [0.53, 0.6], [0.7, 0.75]].map(([a, b]) => open(all([P(a, -0.56), P((a + b) / 2, -0.6), P(b, -0.56)]))).join('');
  return o + el(crescent(outline, { dir: LO, w: 1.6 * s, cut: 0.3 }), '#D8481C', { opacity: 0.3 }) + line(seg, '#FFFFFF', 2.1 * s, { opacity: 0.85 }) +
    dabs([P(0.0, 0.05), P(0.02, 0.4)].map((p) => t(...p)), '#FFFFFF', 1.6 * s, { opacity: 0.55 });
}

// ---------------------------------------------------------------- lát gan heo: mặt cắt mịn, có lỗ mạch
function liver(x, y, { rot = 0, s = 1, seed = 1 } = {}) {
  const R = rng('gan' + seed), t = at(x, y, rot, s), j = () => R.pm(1.1);
  const L = [[-25, 1], [-21, -8], [-10, -11.6], [2, -14], [14, -12.4], [23, -5.4], [25, 1.6], [17, 8], [5, 9.4], [-6, 12], [-18, 10]].map(([a, b]) => [a + j(), b + j()]);
  const P = t.all(L), d = closed(P), I = inset(P, 1.7 * s);
  const low = closed(P.map(([a, b]) => [a + 0.7, b + 1.7]));
  let o = el(low, '#3A1A10', { opacity: 0.3, transform: 'translate(1.7 2.6)' }) + el(low, '#784630') + el(d, '#A3725C') + el(closed(I), lin(['#E3BFA8', '#C4967E', '#9C6B55']));
  const pores = scatter(inset(P, 3.4 * s), 24, R, 3.2 * s);
  o += dabs(pores.slice(0, 18), '#7A4636', 0.9 * s, { opacity: 0.5 }) + dabs(pores.slice(18), '#F3DACB', 0.9 * s, { opacity: 0.6 });
  // một lỗ mạch lệch hẳn về một đầu
  const [p, q] = t((seed % 2 ? -1 : 1) * 14 + j(), 1 + j()), turn = [rot + 20];
  o += elli(p, q, 2.9 * s, 1.8 * s, '#E6C5B6', ...turn) + elli(p + 0.2, q + 0.3, 2 * s, 1.1 * s, '#7A4636', ...turn);
  o += el(crescent(I, { w: 1.8 * s, e: 0.5 * s, cut: 0.25 }), '#FFF1E6', { opacity: 0.8 });
  return o + line(open(t.all([[-11, -7.6], [-2, -9.6], [6, -9.4]])), '#FFFFFF', 1.3 * s, { opacity: 0.45 });
}

// ---------------------------------------------------------------- thịt băm hạt tơi
function mince(x, y, { rx = 30, ry = 22, rot = 0, seed = 1, n = 52 } = {}) {
  const R = rng('bam' + seed), t = at(x, y, rot);
  const base = t.all(blobPts(rx * 0.86, ry * 0.84, { seed: 'bam' + seed, n: 15, wob: 0.13, rough: 0.8 }));
  let s = body(base, { fill: '#B07C58', sh: 0.32, shC: '#4A2A08', shD: [1.8, 3] });
  const area = t.all(blobPts(rx, ry, { seed: 'bam' + seed, n: 15, wob: 0.13, rough: 0.8 }));
  const pts = scatter(area, n, R, 4.3), L = 6, per = Math.ceil(pts.length / L);
  const fills = [lin(['#F6DAC2', '#DDB395', '#B5805F']), lin(['#FFEEDF', '#EDCBB0', '#CB9A79']), lin(['#EBC4A6', '#CB9775', '#9C6646'])];
  for (let l = 0; l < L; l++) {
    let d = ''; const hi = [];
    for (const [a, b] of pts.slice(l * per, (l + 1) * per)) {
      const r = R.r(2.3, 4.5);
      d += poly(at(a, b, R.r(0, 180)).all(blobPts(r - 0.9, (r - 0.9) * R.r(0.62, 0.95), { seed: 'm' + a, n: 6, wob: 0.16, rough: 1.2 })));
      if (R.chance(0.6)) hi.push([a - r * 0.3, b - r * 0.4]);
    }
    const edge = { 'stroke-width': 1.9 };
    s += el(d, '#4A2208', { stroke: '#4A2208', ...edge, opacity: 0.36, transform: 'translate(.9 1.5)' }) + el(d, fills[l % 3], { stroke: fills[l % 3], ...edge }) + dabs(hi, '#FFF6EA', 1.1, { opacity: 0.8 });
  }
  return s;
}

// ---------------------------------------------------------------- hẹ cắt khúc, dẹt, xanh đậm
function chives(list, tone = 0) {
  const w = 3.7, cut = { 'stroke-linecap': 'butt' }, c = [['#0F5A2A', '#23913A', '#9BDD66'], ['#1F7A30', '#4DB540', '#D3F59A']][tone];
  const d = list.map(([x, y, rot, len = 28, bend = 3]) => open(at(x, y, rot).all([[-len / 2, bend * 0.5], [-len * 0.05, -bend * 0.5], [len / 2, bend * 0.5]]))).join('');
  return line(d, '#1E2A08', w, { ...cut, opacity: 0.34, transform: 'translate(1.1 2)' }) + line(d, c[0], w, cut) + line(d, c[1], w - 1, { ...cut, transform: 'translate(-.2 -.3)' }) + line(d, c[2], 0.8, { ...cut, opacity: 0.9, transform: 'translate(-.4 -.8)' });
}

// ---------------------------------------------------------------- giá: cọng trắng mập, đầu vàng, rễ mảnh
function sprouts(list) {
  let st = '', rt = ''; const hd = [];
  for (const [x, y, rot, len = 26, bend = 5] of list) {
    const t = at(x, y, rot), h = len / 2;
    st += open(t.all([[-h, bend * 0.5], [-h * 0.3, -bend * 0.5], [h * 0.4, -bend * 0.4], [h, bend * 0.3]]));
    rt += open(t.all([[-h, bend * 0.5], [-h - 3, bend * 0.9], [-h - 5.6, bend * 0.7]]));
    const p = t(h + 0.6, bend * 0.4), q = t(h + 3.2, bend * 0.4 + 2.2); hd.push([...p, q[0] - p[0], q[1] - p[1]]);
  }
  return line(st, '#4A3A10', 3.8, { opacity: 0.32, transform: 'translate(.9 1.8)' }) + line(rt, '#D8C48A', 1.2) + line(st, '#BFB077', 4) + line(st, '#F7F6E2', 3) + line(st, '#FFFFFF', 1.3, { transform: 'translate(-.4 -.5)' }) +
    dabs(hd, '#A8780F', 5) + dabs(hd, '#F9D94E', 3.9) + dabs(hd.map(([a, b]) => [a - 0.5, b - 0.8]), '#FFFBD2', 1.4);
}

// ---------------------------------------------------------------- tỏi phi vàng giòn
function garlic(pts, seed = 1, k = 1) {
  const R = rng('toi' + seed), by = ['', '', ''], hi = [];
  pts.forEach(([x, y], i) => {
    const r = k * R.r(1.3, 2.5);
    by[i % 3] += poly(at(x, y, R.r(0, 360), r).all([[-1, -0.4], [-0.1, -0.9], [0.9, -0.5], [1, 0.4], [0, 0.85], [-0.9, 0.5]].map(([a, b]) => [a * R.r(0.8, 1.2), b * R.r(0.7, 1.1)])));
    hi.push([x - r * 0.3, y - r * 0.35]);
  });
  return by.map((d, i) => el(d, '#5A2A05', { opacity: 0.42, transform: 'translate(.7 1.2)' }) + el(d, ['#F6B93C', '#DE8E22', '#FFD56A'][i], { stroke: '#A85C10', 'stroke-width': 0.45 })).join('') + dabs(hi, '#FFF6CC', 0.9, { opacity: 0.95 });
}

// đầu nét tròn khai báo một lần cho cả tranh
const shared = (parts) => `<g stroke-linecap="round" stroke-linejoin="round">${parts.flat(9).join('').replaceAll(' stroke-linecap="round" stroke-linejoin="round"', '').replaceAll(' stroke-linejoin="round"', '')}</g>`;
const ring = (r0, r1, a0, a1, n, seed) => { const R = rng(seed); return Array.from({ length: n }, (_, i) => arcPts(CX, CY, R.r(r0, r1), lerp(a0, a1, (i + 0.5) / n) + R.pm(5), 0, 2)[0]); };

export default () => {
  const inner = arcPts(CX, CY, RI, 0, 345, 24);
  const P = (r, a) => arcPts(CX, CY, r, a, a, 2)[0];
  const sweep = (r0, r1, a0, a1, n = 6) => Array.from({ length: n }, (_, i) => P(lerp(r0, r1, i / (n - 1)), lerp(a0, a1, i / (n - 1))));
  const noodles = [
    // chìm dưới nước
    hank([[P(62, 98), P(80, 84), P(82, 62), P(66, 44)], [P(66, 170), P(80, 158), P(80, 138), P(62, 118)], [P(72, 316), P(78, 340), P(80, 2), P(66, 20)]], { seed: 1, k: 4, o: 0.42 }),
    // vắt sợi chính
    hank([sweep(58, 60, 50, 190, 5), sweep(52, 66, 232, 384, 5)], { seed: 4 }),
    hank([[168, 170], [138, 152], [108, 150], [76, 166]], { seed: 8 }),
    hank([[84, 54], [96, 96], [122, 112], [150, 112], [172, 134]], { seed: 9, k: 7 }),
    hank([[58, 130], [80, 143], [102, 156], [116, 176]], { seed: 10, k: 6 }),
    hank([[68, 104], [84, 128], [112, 138], [142, 132], [178, 108]], { seed: 7, k: 7 }),
    hank([[112, 184], [116, 164], [128, 141], [172, 106]], { seed: 11, k: 6 }),
  ];
  return svg(shared([
    bowl(CX, CY, RO),
    clip(closed(inner), clearBroth() + noodles.join('')),
    oil([[60, 172, 3.4], [68, 181, 2.2], [51, 160, 1.8], [170, 180, 3.2], [181, 170, 2], [160, 189, 1.7], [199, 146, 2.8], [203, 134, 1.6], [42, 136, 2.4], [38, 118, 1.6], [104, 200, 2.2], [116, 203, 1.5], [186, 64, 2.4], [193, 76, 1.6]]),
    // hẹ lót, giá trắng nổi lên trên, rồi vài cọng hẹ bắt chéo
    chives([[68, 74, -62, 30, 4], [84, 51, -38, 36, -4], [112, 40, -8, 34, 4], [100, 62, -20, 34, 3]]),
    chives([[74, 60, -54, 32, 4], [98, 46, -24, 32, -3], [135, 46, 18, 30, 3], [116, 56, 4, 32, -4]], 1),
    sprouts([[90, 63, 132, 28, 6], [105, 51, -32, 30, 6], [125, 51, 172, 26, 6], [83, 73, -70, 20, -4], [112, 64, 20, 22, 5]]),
    chives([[94, 54, 8, 32, 5], [80, 68, -20, 24, 4]]), chives([[120, 49, -46, 26, 4]], 1),
    // chùm nhỏ ló ra sau thịt băm
    chives([[196, 112, -84, 34, -4], [190, 126, -48, 34, 3]]), sprouts([[200, 119, 82, 24, -5]]), chives([[191, 117, -66, 32, 4]], 1),
    // gan xếp quạt bên trái
    liver(66, 86, { rot: -58, s: 0.92, seed: 1 }), liver(64, 108, { rot: -30, s: 0.95, seed: 2 }), liver(71, 129, { rot: -4, s: 0.95, seed: 3 }),
    // thịt băm
    mince(160, 156, { rx: 31, ry: 24, rot: -28, seed: 2, n: 76 }),
    // trứng cút
    quailEgg(84, 167, { r: 15.5, rot: 28 }), quailEgg(114, 177, { r: 17, rot: -12, half: true, seed: 2 }),
    // đôi tôm
    prawn(161, 80, { rot: 24, s: 1.22 }), prawn(125, 98, { rot: -12, s: 1.3 }),
    garlic(scatter(arcPts(158, 154, 20, 0, 330, 10), 15, rng('g1'), 5), 1), garlic(ring(20, 40, 20, 160, 10, 'g2'), 2, 0.9), garlic(ring(77, 83, 60, 160, 9, 'g3'), 3, 0.8),
    bowlShade(CX, CY, RI, { color: '#B98A34', o: 0.24 }),
  ]), { shadow: { cx: CX, cy: CY, r: RO } });
};
