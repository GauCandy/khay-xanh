// Trái cây dĩa: dưa hấu, thơm, xoài, ổi, thanh long xếp vòng quanh chén muối ớt.
import {
  Pen, rng, at, blobPts, closed, open, poly, arcPts, scatter, inset, crescent, lerp, DEG, LIGHT,
  lin, linU, rad, radU, el, line, circ, dabs, plate, sauceBowl, chilliSlice, svg,
} from '../kit.mjs';

const CX = 120, CY = 118;
const polar = (a, r) => [CX + r * Math.cos(a * DEG), CY + r * Math.sin(a * DEG)];

/** Bao lồi, để cạnh dày của miếng cắt liền một mảng. */
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; h.pop(); }
      h.push(q);
    }
    return h.slice(0, -1);
  };
  const out = [...half(p), ...half(p.reverse())];
  return out.filter((q, i) => { const a = out[(i + 1) % out.length]; return Math.hypot(a[0] - q[0], a[1] - q[1]) > 2.6; });
}
/** Bóng + cạnh dày của miếng cắt, đổ xuống dưới-phải. Miếng lồi dùng bao lồi, miếng khía thì chồng bản dịch. */
function slab(P, side, { h = 4, sh = 0.3, k = 0.12, notched = false } = {}) {
  const mv = (v) => (v ? { transform: `translate(${(v * 0.55).toFixed(1)} ${v.toFixed(1)})` } : {});
  const d = notched ? closed(P, k) : (k ? closed : poly)(hull([...P, ...P.map(([a, b]) => [a + h * 0.55, b + h])]), k || true);
  const at0 = notched ? h : 0;
  return el(d, '#23380E', { opacity: sh * 0.5, ...mv(at0 + 4) }) + el(d, '#3A1A08', { opacity: sh, ...mv(at0 + 1.7) }) +
    (notched ? [1, 0.75, 0.5, 0.25] : [0]).map((v) => el(d, side, mv(h * v))).join('');
}
/** Đường kín gồm các đoạn cong mượt nối nhau bằng cạnh thẳng, góc cắt sắc. */
function crisp(...runs) {
  const pen = new Pen().M(...runs[0][0]);
  runs.forEach((run, i) => { if (i) pen.L(...run[0]); pen.S(run); });
  return pen.Z().d;
}

// ---------------------------------------------------------------- dưa hấu
function melon(ang, dist, { R = 70, ha = 26, seed = 1, tilt = 0 } = {}) {
  const [x, y] = polar(ang, dist), t = at(x, y, ang + tilt), Q = rng('dua' + seed);
  const ray = (k, u) => arcPts(0, 0, R * k, u * ha, 0, 2)[0];
  const rim = (k) => t.all(arcPts(0, 0, R * k, -ha, ha, 6));
  const P = [t(1.6, 0), ...rim(1)], d = crisp(rim(1), t.all([ray(0.06, 1), [1.6, 0], ray(0.06, -1)]));
  const ring = (a, b) => crisp(rim(b), rim(a).reverse());
  let s = slab(P, radU([[0, '#A30F22'], [0.84, '#C22436'], [0.87, '#D3E2AC'], [0.92, '#A9C97E'], [0.94, '#125A2A'], [1, '#0B3F1D']], x + 2, y + 4, R), { h: 5.2, k: 0 });
  let f = el(d, radU([[0, '#F7323F'], [0.34, '#F0283B'], [0.68, '#F03A4B'], [0.82, '#F9707A'], [0.88, '#FFC1B8'], [1, '#FFE9DC']], x, y, R));
  // thịt dưa óng nước: thớ hạt nhỏ sáng và tối
  const inner = t.all([[6, 0], ...arcPts(0, 0, R * 0.8, -ha + 3, ha - 3, 6)]);
  f += dabs(scatter(inner, 17, Q, 5).map(([a, b]) => [a, b, (a - x) * 0.035, (b - y) * 0.035]), '#FF8A8C', 1.1, { opacity: 0.6 });
  f += dabs(scatter(inner, 13, Q, 5.4).map(([a, b]) => [a, b, (a - x) * 0.04, (b - y) * 0.04]), '#C40F28', 1.1, { opacity: 0.38 });
  // cạnh khuất sáng của ruột
  for (const u of [-1, 1]) {
    const v = (ang + tilt + u * (ha + 90)) * DEG;
    if (Math.cos(v) * LIGHT[0] + Math.sin(v) * LIGHT[1] < 0) f += el(poly(t.all([ray(0.05, u), ray(0.87, u), ray(0.45, u * 0.88)])), '#A80A22', { opacity: 0.3 });
  }
  // cùi trắng, vỏ xanh
  f += el(ring(0.885, 0.95), '#F1F8D6') + el(ring(0.915, 0.95), '#CBE79B') + el(ring(0.94, 1.005), linU(['#4DB04A', '#23853A', '#125C29'], ...t(R, -R * 0.45), ...t(R, R * 0.45)));
  s += f + line(open(t.all(arcPts(0, 0, R * 0.98, -ha + 5, ha - 8, 5))), '#8FD66B', 1, { opacity: 0.75 });
  // cạnh thẳng quay về phía sáng thì bắt sáng
  for (const u of [-1, 1]) {
    const v = (ang + tilt + u * (ha + 90)) * DEG, lit = Math.cos(v) * LIGHT[0] + Math.sin(v) * LIGHT[1];
    if (lit > 0.15) s += line(open(t.all([0.12, 0.82].map((m) => { const p = arcPts(0, 0, R * m, u * (ha - 1), 0, 2)[0]; return [p[0], p[1] - u * 0.6]; }))), '#FFD0C8', 1.5, { opacity: 0.35 + lit * 0.5 });
  }
  // hạt đen hình giọt, đầu nhọn chĩa vào tâm
  const seeds = [[0.5, -0.42], [0.47, 0.38], [0.66, 0.02], [0.72, -0.62], [0.71, 0.63], [0.33, -0.02]];
  let bean = '', glint = [];
  for (const [k, u] of seeds) {
    const a = (u * ha + Q.pm(2)) * DEG, r = R * k + Q.pm(1.4), c = t(r * Math.cos(a), r * Math.sin(a));
    const q = at(c[0], c[1], ang + tilt + a / DEG + Q.pm(16), Q.r(0.92, 1.12));
    const drop = [[-3.7, 0], [0.9, -1.9], [3, 0], [0.9, 1.9]];
    bean += closed(q.all(drop));
    glint.push([c[0] - 0.7, c[1] - 0.8]);
  }
  return s + line(bean, '#B00D25', 2, { opacity: 0.6 }) + el(bean, '#24100F') + dabs(glint, '#C9A79B', 0.9, { opacity: 0.9 });
}

// ---------------------------------------------------------------- thơm (khóm)
function pineapple(ang, dist, { R = 52, ha = 38, seed = 1, tilt = 0 } = {}) {
  const [x, y] = polar(ang, dist), t = at(x, y, ang + tilt), Q = rng('thom' + seed);
  // mép ngoài khía chữ V do gọt mắt
  const rim = [], notch = [];
  const n = 4;
  for (let i = 0; i <= n; i++) {
    const a = lerp(-ha, ha, i / n), st = (2 * ha) / n;
    if (i) { rim.push(arcPts(0, 0, R * 0.985, a - st * 0.2, a, 2)[0]); }
    if (i < n) {
      if (i) { const p = arcPts(0, 0, R * 0.87, a, a, 2)[0]; rim.push(p); notch.push([p, a]); }
      rim.push(arcPts(0, 0, R * 0.985, a + st * 0.2, a, 2)[0], arcPts(0, 0, R * 1.03, a + st * 0.5, a, 2)[0]);
    }
  }
  const r0 = R * 0.17;
  const P = t.all([...arcPts(0, 0, r0, ha, -ha, 4), ...[0.5, 0.94].map((k) => arcPts(0, 0, R * k, -ha, ha, 2)[0]), ...rim, ...[0.94, 0.5].map((k) => arcPts(0, 0, R * k, ha, ha, 2)[0])]);
  const d = closed(P, 0.12);
  let s = slab(P, linU(['#F0AE14', '#BE7406'], x - 20, y - 20, x + 30, y + 30), { h: 5.2, notched: true });
  let f = el(d, radU([[0, '#FFF7C2'], [0.3, '#FFF0A0'], [0.36, '#FFE04A'], [0.75, '#FFD426'], [1, '#FBB90F']], x, y, R * 1.03));
  // thớ xoè từ lõi
  const dark = [], pale = [];
  for (let a = -ha + 2; a < ha; a += 4.6) {
    const b = a + Q.pm(1), c = b + 2.2, seg = (r1, r2, q) => { const [m, n] = t.all([arcPts(0, 0, R * r1, q, q, 2)[0], arcPts(0, 0, R * r2, q + Q.pm(1), q, 2)[0]]); return [m[0], m[1], n[0] - m[0], n[1] - m[1]]; };
    dark.push(seg(Q.r(0.36, 0.42), Q.r(0.7, 0.95), b)); if (c < ha - 3) pale.push(seg(Q.r(0.42, 0.5), Q.r(0.66, 0.86), c));
  }
  f += dabs(dark, '#E39A08', 0.95, { opacity: 0.6 }) + dabs(pale, '#FFF6B8', 1.1, { opacity: 0.8 });
  f += line(open(t.all(arcPts(0, 0, R * 0.355, -ha, ha, 6))), '#E9AE22', 1, { opacity: 0.55 });
  f += dabs(arcPts(0, 0, R * 0.26, -ha + 8, ha - 8, 5).map((p) => t(p[0] + Q.pm(1), p[1] + Q.pm(1))), '#EDC24A', 1.1, { opacity: 0.7 });
  s += f;
  // khe mắt thơm còn ánh nâu
  for (const [p, a] of notch) {
    const q = t.all([[p[0], p[1]], arcPts(0, 0, Math.hypot(...p) - R * 0.09, a, a, 2)[0]]);
    s += line(open(q), '#B4690A', 2, { opacity: 0.75 });
  }
  return s + el(crescent(P, { w: 1.8, e: 0.8, cut: 0.2 }), '#FFFDE6', { opacity: 0.9 });
}

// ---------------------------------------------------------------- thanh long ruột trắng
function dragon(x, y, { r = 25, seed = 1 } = {}) {
  const Q = rng('tl' + seed), t = at(x, y);
  const P = t.all(blobPts(r, r * 0.97, { seed: 'tl' + seed, wob: 0.035, n: 10 })), d = closed(P);
  let s = slab(P, lin(['#D51F6C', '#980F4C']), { h: 4.4, k: 1 / 6 });
  s += el(d, lin(['#FF5C9E', '#E8297A', '#C4155F']));
  const W = inset(P, 2.5), w = closed(W);
  s += el(w, rad([[0, '#FFFFFF'], [0.62, '#FBFAF6'], [0.84, '#EDE6E8'], [1, '#F3BFD3']], [0.45, 0.44, 0.58]));
  // hạt mè đen dày, thưa dần ở mép
  const pts = scatter(inset(P, 5), 56, Q, 4), big = [], small = [];
  pts.forEach(([a, b], i) => { const k = Q() * 180 * DEG, l = Q.r(0.3, 0.9); (i % 3 ? big : small).push([a, b, l * Math.cos(k), l * Math.sin(k)]); });
  s += dabs(big, '#231A20', 1.45) + dabs(small, '#4A3B45', 1.1);
  s += line(open(arcPts(x, y, r - 5.4, 198, 246, 5)), '#FFFFFF', 2, { opacity: 0.95 });
  return s + line(open(arcPts(x, y, r - 1.3, 172, 268, 6)), '#FFC3DB', 1.1, { opacity: 0.9 });
}

// ---------------------------------------------------------------- xoài chín
/** Miếng xoài bổ dọc: cạnh trong thẳng, lưng cong còn viền vỏ. */
function mangoSlice(x, y, { rot = 0, L = 30, H = 21, seed = 1 } = {}) {
  const t = at(x, y, rot), Q = rng('xoai' + seed);
  const shape = (k) => [[-L * k, -2], [0, -1.4], [L * k, -2], [L * 0.86 * k, H * 0.46 * k], [L * 0.45 * k, H * 0.89 * k], [-L * 0.05 * k, H * k], [-L * 0.55 * k, H * 0.82 * k], [-L * 0.9 * k, H * 0.4 * k]];
  const F = t.all(shape(0.93)), P = t.all(shape(1));
  let s = slab(P, linU(['#D98A1C', '#A95412'], ...t(L, 0), ...t(-L, 0)), { h: 4.6 }) + el(closed(P, 0.15), linU(['#EF7A2C', '#F5B52C', '#B4C63C'], ...t(-L, 0), ...t(L, 0)));
  s += el(closed(F, 0.15), linU(['#FFD650', '#FFB624', '#FF950F'], ...t(0, -2), ...t(0, H)));
  // thớ dọc cong theo lưng
  const vein = (k, a, b) => open(t.all([a, (a + b) / 2, b].map((u) => [L * u * (1 - k * 0.15), H * k * (1 - u * u * 0.8) + Q.pm(0.4)])));
  return s + line(vein(0.72, -0.62, 0.6) + vein(0.46, -0.7, 0.5) + vein(0.2, -0.4, 0.74), '#F08A08', 1.1, { opacity: 0.5 }) + line(vein(0.07, -0.76, 0.1), '#FFF6C9', 1.8, { opacity: 0.9 }) + line(vein(0.6, 0.1, 0.55), '#FFE07A', 1.4, { opacity: 0.8 });
}
/** Má xoài khía ô vuông rồi lật ra: hình ảnh dễ nhận nhất của trái xoài. */
function mangoCheek(x, y, { rot = 0, A = 31, B = 20, nu = 5, nv = 3 } = {}) {
  const t = at(x, y, rot), Q = rng('ma-xoai');
  const skin = t.all(blobPts(A + 3.6, B + 3.8, { seed: 'vo', wob: 0.03, n: 11 })), d = closed(skin);
  let s = slab(skin, linU(['#C9A81E', '#B8661A', '#8A4A12'], ...t(-A, 0), ...t(A, 0)), { h: 5, k: 1 / 6 });
  s += el(d, linU(['#A9C63C', '#F2C62E', '#F79A2B', '#E8582A'], ...t(-A - 3, -4), ...t(A + 3, 4)));
  s += el(closed(inset(skin, 2.2)), lin(['#F08A0A', '#D96A02']));
  const map = (u, v) => [A * u * Math.sqrt(1 - (v * v) / 2), B * v * Math.sqrt(1 - (u * u) / 2)];
  let top = '', edge = '', wet = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const du = 2 / nu, dv = 2 / nv, gu = du * 0.09, gv = dv * 0.075, lift = Q.pm(0.5);
    const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => map(-1 + i * du + (a ? du - gu : gu), -1 + j * dv + (b ? dv - gv : gv)));
    const q = t.all(c.map(([a, b]) => [a + lift * 0.5, b + lift * 0.4])).map(([a, b]) => [a - 0.6, b - 1.1]);
    const m = [0, 1].map((k) => q.reduce((v, p) => v + p[k], 0) / 4);
    // góc bo nhờ viền nét tròn cùng màu
    top += poly(q.map((p) => [lerp(p[0], m[0], 0.24), lerp(p[1], m[1], 0.24)]));
    // hai cạnh quay về phía sáng
    const z = q.map((p, k) => [k, p[0] + p[1]]).sort((a, b) => a[1] - b[1])[0][0], [a, b, e] = [q[(z + 3) % 4], q[z], q[(z + 1) % 4]].map((p) => [lerp(p[0], m[0], 0.2), lerp(p[1], m[1], 0.2)]);
    edge += open([[lerp(a[0], b[0], 0.35), lerp(a[1], b[1], 0.35)], b, [lerp(e[0], b[0], 0.35), lerp(e[1], b[1], 0.35)]], 0.06);
    if (Q.chance(0.6)) wet.push([m[0] + 1.2, m[1] + 1.4]);
  }
  const cube = (fill, dx, dy, o = {}) => el(top, fill, { stroke: fill, 'stroke-width': 2.6, transform: dx ? `translate(${dx} ${dy})` : '', ...o });
  s += cube('#CE6200', 1.4, 2.5) + cube('#F59A12', 0.7, 1.3) + cube(linU(['#FFD448', '#FFBE28', '#FFA616'], x - 22, y - 26, x + 22, y + 26), 0, 0);
  return s + line(edge, '#FFF3B8', 1.3, { opacity: 0.9 }) + dabs(wet, '#FF9A10', 1.4, { opacity: 0.5 });
}

// ---------------------------------------------------------------- ổi
function guava(x, y, { rot = 0, L = 29, H = 22, seed = 1 } = {}) {
  const t = at(x, y, rot), Q = rng('oi' + seed);
  // mặt cắt nằm trên, vỏ xanh cong phía +y
  const shape = (k, top = 0) => [[-L * k, -3 + top], [-L * 0.5 * k, -1.2 + top], [0, -0.4 + top], [L * 0.5 * k, -1.2 + top], [L * k, -3 + top], [L * 0.93 * k, H * 0.33 * k], [L * 0.62 * k, H * 0.76 * k], [0.8, H * k], [-L * 0.6 * k, H * 0.79 * k], [-L * 0.92 * k, H * 0.36 * k]];
  const P = t.all(shape(1)), d = closed(P, 0.15);
  let s = slab(P, lin(['#5E9A2C', '#3B7A1E']), { h: 4.4 });
  s += el(d, linU(['#A7D858', '#79BB3A', '#4E9529'], ...t(-L, 0), ...t(L, H * 0.8)));
  const F = t.all(shape(0.895, 0.5)), fd = closed(F, 0.15);
  let f = el(fd, linU([[0, '#FFFDEB'], [0.6, '#FBFADB'], [1, '#D9EBA0']], ...t(0, -2), ...t(0, H * 0.9)));
  // ruột mềm có hạt
  const core = t.all([[-L * 0.6, -1.2], [0, 0.3], [L * 0.6, -1.2], [L * 0.5, H * 0.24], [L * 0.2, H * 0.43], [-L * 0.2, H * 0.44], [-L * 0.5, H * 0.26]]);
  f += el(closed(core), '#F3E3A8') + line(closed(core), '#E2CD84', 0.9, { opacity: 0.8 });
  const grain = scatter(t.all([[-L * 0.52, -0.5], [L * 0.52, -0.5], [L * 0.38, H * 0.24], [0, H * 0.38], [-L * 0.38, H * 0.25]]), 17, Q, 3.3);
  f += dabs(grain.map(([a, b]) => [a + 0.5, b + 0.7]), '#A9843A', 2.3, { opacity: 0.5 }) + dabs(grain, '#F9E9B4', 2.1) + dabs(grain.map(([a, b]) => [a + 0.2, b + 0.2]), '#D3AC57', 1);
  s += f;
  return s + el(crescent(P, { w: 1.5, e: 0.7, cut: 0.2 }), '#F4FFD2', { opacity: 0.85 });
}

// ---------------------------------------------------------------- muối ớt
function chilliSalt(x, y, r) {
  const Q = rng('muoi-ot'), t = at(x, y);
  let s = circ(x + 3, y + 6, r + 2, '#23380E', { opacity: 0.16 }) + sauceBowl(x, y, r, { kind: 'muoi', dish: 'white', seed: 3 });
  const heap = t.all(blobPts(r * 0.62, r * 0.57, { seed: 'heap', wob: 0.08 }));
  s += el(closed(heap), '#9E2E0C', { opacity: 0.3, transform: 'translate(1 1.8)' }) + el(closed(heap), rad(['#FFC79C', '#F58B52', '#DB5A28']));
  s += dabs(scatter(heap, 34, Q, 1.7), '#C9260F', 1.3) + dabs(scatter(heap, 26, Q, 1.9), '#FFF3E4', 1.15);
  return s + chilliSlice(x + r * 0.2, y + r * 0.1, { r: 4.1, rot: 24, seed: 4 }) + chilliSlice(x - r * 0.2, y - r * 0.24, { r: 3.4, rot: -30, seed: 7 });
}

const dish = () => [
  plate(CX, CY, 104, { kind: 'green' }),
  // thơm
  pineapple(5, 29, { seed: 1, tilt: 7, R: 54 }),
  pineapple(-35, 31, { seed: 2, tilt: -3, R: 55 }),
  // dưa hấu là nhân vật chính
  melon(-150, 19, { seed: 1, R: 71 }),
  melon(-81, 20, { seed: 2, R: 71 }),
  melon(-116, 16, { seed: 3, R: 77, ha: 27 }),
  // xoài
  mangoSlice(...polar(85, 58), { rot: 266, seed: 2, L: 30, H: 20 }),
  mangoSlice(...polar(104, 57), { rot: 286, seed: 1 }),
  mangoCheek(...polar(133, 61), { rot: 137 }),
  // thanh long
  dragon(...polar(24, 67), { seed: 1, r: 24 }),
  dragon(...polar(64, 69), { seed: 3, r: 23 }),
  dragon(...polar(43, 57), { seed: 2, r: 26 }),
  // ổi
  guava(...polar(172, 72), { rot: 79, seed: 1, L: 29, H: 21 }),
  guava(...polar(170, 46), { rot: 90, seed: 2, L: 25, H: 19 }),
  chilliSalt(CX + 1, CY + 2, 20),
];

// kiểu nét chung đặt một lần ở nhóm ngoài cho file nhẹ
const CAP = ' stroke-linecap="round" stroke-linejoin="round"';
export default () => svg([`<g${CAP}>`, dish().join('').replaceAll(CAP, ''), '</g>'], { shadow: { cx: CX, cy: CY, r: 104 } });
