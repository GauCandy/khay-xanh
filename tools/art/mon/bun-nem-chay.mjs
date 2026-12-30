// Bún nem chay: mẹt tre lót lá chuối, bún rối, sáu cuốn nem khoai môn nấm mèo (hai cuốn cắt đôi), rau thơm, nước tương chanh dây.
// Lá thơm vẽ một lần rồi <use> lại, bóng khối cuốn nem dùng lại chính đường viền, nên file gọn.
import {
  svg, rng, at, blobPts, closed, open, lin, rad, clip, el, line, circ, elli, g, dabs, inset, arcPts, scatter, lerp, num, LIGHT, TAU, DEG,
  met, acrossGrad,
} from '../kit.mjs';


// ---------------------------------------------------------------- lá chuối lót
function laChuoi(x, y, rot, w, h, seed) {
  const R = rng('lc' + seed), t = at(x, y, rot), a = w / 2, b = h / 2, top = [], bot = [];
  for (let i = 0; i <= 6; i++) { const u = i / 6, k = 0.88 + 0.12 * Math.sin(Math.PI * u); top.push([lerp(-a, a, u), -b * k + R.pm(1.6)]); bot.push([lerp(a, -a, u), b * k + R.pm(1.6)]); }
  const d = closed(t.all([...top, [a + 2, 0], ...bot, [-a - 2, 0]]), 0.12);
  let v = '';
  for (let q = -a - 8; q < a; q += 8.6) for (const k of [-1, 1]) {
    const o = q + R.pm(1), p = t(o, k * 1.6), m = t(o + 7, k * b * 0.5), e = t(o + 10, k * (b + 1));
    v += `M${num(p[0])} ${num(p[1])}q${num(m[0] - p[0])} ${num(m[1] - p[1])} ${num(e[0] - p[0])} ${num(e[1] - p[1])}`;
  }
  const mid = open(t.all([[-a - 3, 0], [0, -0.8], [a + 3, 0]]));
  return el(d, '#0C3B22', { opacity: 0.3, transform: 'translate(2 3.4)' }) + el(d, lin(['#83CC4E', '#4BA43C', '#2A7A37'])) +
    clip(d, el(closed(t.all([[-a - 4, 0], [a + 4, 0], [a + 4, b + 6], [-a - 4, b + 6]]), 0), '#1B6A30', { opacity: 0.28 }) +
      line(v, '#1E6E2E', 1.2, { opacity: 0.4 }) + line(v, '#B2E878', 0.9, { opacity: 0.42, transform: 'translate(1.7 .3)' }) +
      line(mid, '#256F2E', 5.2, { opacity: 0.4 }) + line(mid, '#BDE884', 3));
}

/** Lá xà lách mép quăn, cuống ở phía trái khi rot = 0. */
function xaLach(x, y, rot, w, h, seed) {
  const R = rng('xl' + seed), t = at(x, y, rot), a = w / 2, b = h / 2, L = [], N = 24;
  for (let i = 0; i < N; i++) { const q = (i / N) * TAU, k = 1 + (Math.cos(q) < -0.7 ? 0.2 : 1) * ((i % 2 ? 0.08 : -0.06) + R.pm(0.03)); L.push([a * Math.cos(q) * k, b * Math.sin(q) * k]); }
  let v = '';
  for (const u of [-0.5, -0.15, 0.2, 0.5]) for (const k of [-1, 1]) { const z = Math.sqrt(1 - (u + 0.3) ** 2) * 0.8; v += open(t.all([[u * a, 0], [(u + 0.18) * a, k * b * z * 0.5], [(u + 0.28) * a, k * b * z]])); }
  const P = t.all(L), d = closed(P);
  return el(d, '#12300F', { opacity: 0.34, transform: 'translate(1.6 2.8)' }) + el(d, lin(['#B4E86A', '#6CC445', '#2F9440'])) + el(closed(inset(P, 4.6)), lin(['#E3FAA6', '#ABE168', '#64B848']), { opacity: 0.85 }) +
    line(v, '#3D9440', 1.6, { opacity: 0.35, transform: 'translate(.9 1.3)' }) + line(v, '#F1FFCB', 1.4, { opacity: 0.85 }) + line(open(t.all([[-a * 0.95, 0], [0, -b * 0.05], [a * 0.8, 0]])), '#F6FFDC', 3.4);
}

// ---------------------------------------------------------------- rau thơm dùng lại nhiều lần
function kyHieuLa() {
  const mk = (id, L, W, f, vein, dk, seed) => {
    const R = rng(id + seed), up = [], dn = [], N = 8, prof = (u) => Math.sin(Math.PI * u ** 0.76) ** 0.85;
    for (let i = 0; i <= N; i++) { const u = i / N, z = i % 2 ? 0.9 : -0.6, k = i && i < N ? 1 : 0; up.push([u * L + z * 0.5, (-W / 2) * prof(u) - k * z + R.pm(0.3)]); if (k) dn.unshift([u * L + z * 0.5, (W / 2) * prof(u) + z + R.pm(0.3)]); }
    let v = '';
    for (const u of [0.2, 0.42, 0.63]) for (const k of [-1, 1]) v += `M${num(u * L)} 0q${num(0.07 * L)} ${num(k * W * 0.16)} ${num(0.19 * L)} ${num(k * W * 0.37 * prof(u + 0.16))}`;
    return `<path id="${id}0" d="${closed([...up, ...dn])}"/><g id="${id}1"><use href="#${id}0" fill="${lin(f, [0, 0, 0.75, 1])}"/>${el(closed([[0, 0], [L * 0.5, 0.3], [L, 0], ...dn], 0.14), dk, { opacity: 0.3 })}` +
      line(v, vein, 0.65, { opacity: 0.6 }) + line(`M-3 .2L${num(L * 0.93)} 0`, vein, 1.1, { opacity: 0.9 }) + `</g>`;
  };
  const ngo = closed([[0, 1], [3, -2.6], [7.4, -7.4], [9.2, -5], [10.8, -7.6], [13, -4.6], [11.6, -2.6], [14.6, -3], [17, 0], [14.6, 2.8], [11.6, 2.4], [13, 4.8], [10.6, 7.6], [9.2, 5], [7.2, 7.6], [3, 2.8]], 0.13);
  return `<defs>${mk('m', 27, 17, ['#A4E35C', '#46AE42', '#1F7A36'], '#DDF8A6', '#0F4E26', 3)}${mk('p', 29, 18, ['#BE72A4', '#86407A', '#50204F'], '#EDBEDD', '#2D0B33', 5)}` +
    `<path id="n0" d="${ngo}"/><g id="n1"><use href="#n0" fill="${lin(['#A6E05A', '#55B53A', '#23803A'])}"/><path fill="none" stroke="#E2F9AC" stroke-width=".7" opacity=".75" d="M.6 0h13.6M4 0l4-4.6M4 0l4 4.6"/></g></defs>`;
}
/** Đặt một lá: m = húng/bạc hà, p = tía tô, n = ngò rí. */
function la(id, x, y, rot, s = 1) {
  const flip = -Math.sin(rot * DEG) * LIGHT[0] + Math.cos(rot * DEG) * LIGHT[1] > 0 ? -1 : 1;
  const tf = (dx, dy) => `translate(${num(x + dx)} ${num(y + dy)})rotate(${num(rot)})scale(${num(s)} ${num(s * flip)})`;
  return `<use href="#${id}0" fill="#12300F" opacity=".34" transform="${tf(1.2, 2.2)}"/><use href="#${id}1" transform="${tf(0, 0)}"/>`;
}
const chum = (id, x, y, rot, s, A) => A.map(([a, k]) => la(id, x, y, rot + a, s * k)).join('');
function ngoRi(x, y, rot, s) {
  const t = at(x, y, rot, s), st = open(t.all([[0, 0], [12, 2], [25, 0.5], [33, -2]])) + open(t.all([[12, 2], [17, -3], [20, -8]])) + open(t.all([[18, 1.6], [23, 6], [25, 10]]));
  return line(st, '#12300F', 2 * s, { opacity: 0.3, transform: 'translate(.9 1.6)' }) + line(st, '#6DB945', 1.7 * s) +
    [[20, -8, -58, 0.95], [25, 10, 52, 0.9], [27, 0, 34, 0.8], [29, -1, -32, 0.85], [33, -2, -4, 1.1]].map(([a, b, q, k]) => la('n', ...t(a, b), rot + q, s * k)).join('');
}

// ---------------------------------------------------------------- bún
function bun(x, y, rx, ry, rot, seed) {
  const R = rng('bun' + seed), t = at(x, y, rot);
  const base = closed(t.all(blobPts(rx, ry, { seed, n: 11, wob: 0.04 })));
  let s = el(base, '#0F2A12', { opacity: 0.2, transform: 'translate(3.4 5.6)' }) + el(base, '#4A3A12', { opacity: 0.28, transform: 'translate(1.6 2.6)' }) + el(base, lin(['#F6F0DD', '#E9DFC2', '#C8BA90']));
  // một đường dẫn, nhiều nét lồng nhau -> lọn năm sợi bún mảnh song song
  const lon = (pts) => {
    const d = open(t.all(pts.map(([a, b]) => [a * rx, b * ry]))), n = (c, w, o = '') => `<path stroke="${c}" stroke-width="${w}"${o} d="${d}"/>`;
    return n('#5A4A1C', 12.6, ' opacity=".3" transform="translate(.9 1.7)"') + n('#A8966A', 12.2) + n('#FFFEFA', 11.2) + n('#BBAA7C', 7.6) + n('#FFF', 6.7) + n('#BBAA7C', 3.1) + n('#FFF', 2.2);
  };
  const cung = (cx, cy, q, a0, span, asp = 0.9) => arcPts(cx, cy, q, a0, a0 + span, span > 200 ? 6 : 5, q * asp);
  let o = '';
  o += lon([[-0.8, 0.2], [-0.5, 0.04], [-0.1, 0.12], [0.24, 0.3], [0.8, 0.16]]) + lon([[0.6, -0.5], [0.34, -0.24], [0.1, 0.06], [0.1, 0.4], [-0.2, 0.8]]);
  for (const [a, sp] of [[150, 135], [20, 135], [262, 140]]) o += lon(cung(0, 0, 0.85, a, sp, 1));
  for (const [x0, y0, q, a, sp, as] of [[0, 0.02, 0.62, 30, 215, 1], [0, 0, 0.62, 215, 205, 1], [0.36, 0.3, 0.46, -95, 215, 0.9], [-0.38, -0.16, 0.48, 80, 220, 0.95], [-0.2, 0.42, 0.44, -5, 215, 0.85], [0.18, -0.4, 0.46, 150, 235, 0.8]]) o += lon(cung(x0, y0, q, a, sp, as));
  o += lon(cung(0.44, -0.12, 0.42, -150, 235, 1)) + lon(cung(0.1, 0.5, 0.4, -20, 215, 0.8)) + lon(cung(-0.42, 0.16, 0.42, 60, 235, 0.95));
  // búi cuộn tròn trên cùng
  o += lon(Array.from({ length: 11 }, (_, i) => { const u = i / 10, a = (50 + u * 560) * DEG, q = lerp(0.52, 0.09, u ** 0.9); return [-0.06 + q * Math.cos(a), -0.06 + q * 0.92 * Math.sin(a)]; }));
  return s + g(o, { fill: 'none' }) + el(base, rad([[0.45, '#FFFFFF', 0], [0.8, '#A58B45', 0.16], [1, '#6E5A1E', 0.42]], [0.38, 0.34, 0.74]));
}

// ---------------------------------------------------------------- nem
/** Mặt cắt: vỏ bánh đa nem giòn hai lớp, ruột khoai môn tím nhạt, nấm mèo, miến. */
function matCat(x, y, rot, e, b, seed) {
  const R = rng('mat' + seed), f = at(x, y, rot, e, b), pts = (q, wob, n) => f.all(blobPts(q, q, { seed: seed + 'r' + q, n, wob, rough: 0.6 }));
  const O = closed(pts(1.05, 0.03, 12)), I = pts(0.79, 0.045, 10), dI = closed(I);
  // rải đều kiểu hoa hướng dương rồi chia vai: khoai môn, miến, cà rốt, nấm mèo
  const a0 = R() * TAU, diem = R.shuffle(Array.from({ length: 19 }, (_, i) => { const q = Math.sqrt((i + 0.4) / 19) * 0.7, a = a0 + i * 2.4; return [q * Math.cos(a), q * Math.sin(a)]; }));
  const vach = (i0, i1, L0, bow) => diem.slice(i0, i1).map(([u, v]) => {
    const a = R() * TAU, L = L0 * R.r(0.85, 1.2), c = Math.cos(a) * L, z = Math.sin(a) * L, k = bow * (R.chance(0.5) ? 1 : -1), p = f(u - c, v - z), m = f(u - z * k, v + c * k), q = f(u + c, v + z);
    return `M${num(p[0])} ${num(p[1])}q${num(m[0] - p[0])} ${num(m[1] - p[1])} ${num(q[0] - p[0])} ${num(q[1] - p[1])}`;
  }).join('');
  const mon = vach(0, 7, 0.2, 0.4), mon2 = vach(7, 12, 0.18, 0.4), mien = vach(12, 14, 0.34, 1.2), cr = vach(14, 16, 0.2, 0.5), meo = vach(16, 19, 0.32, 0.75);
  const van = scatter(I, 9, R, 3).map((p) => p);
  let s = el(O, lin(['#FFDD80', '#F2A63A', '#B9620F'])) + line(O, '#7A3506', 0.8, { opacity: 0.6 });
  s += elli(x, y, e * 0.92, b * 0.92, 'none', rot, { stroke: '#FFF2BE', 'stroke-width': 0.9, opacity: 0.85 }) + elli(x, y, e * 0.86, b * 0.86, 'none', rot, { stroke: '#A9580F', 'stroke-width': 0.8, opacity: 0.7 });
  s += el(dI, rad(['#F3DFE0', '#DDBFCF', '#B089A6'], [0.42, 0.38, 0.7]));
  s += clip(dI, line(mon, '#AE82AB', 4.7) + line(mon, '#F8EDE8', 3.8) + line(meo, '#3B2018', 3.3) + line(meo, '#6E4A3C', 1.2, { transform: 'translate(-.5 -.5)' }) +
    line(mien, '#C9AC70', 2.2) + line(mien, '#FFFBE4', 1.5) + line(cr, '#D9640A', 2.7) + line(cr, '#FFA136', 1.9) + line(mon2, '#A87AA6', 4.4) + line(mon2, '#FBF1EC', 3.5) + dabs(van, '#8A4C94', 1.2, { opacity: 0.85 }) +
    line(dI, '#5E2A20', 5, { opacity: 0.3, transform: 'translate(-.6 -.8)' }));
  return s + line(dI, '#8F4A0E', 0.9, { opacity: 0.7 });
}

/** Cuốn nem rán vàng phồng rộp. cut: đầu trái cắt vát, lộ ruột. old: già lửa hơn. */
function nem(x, y, { rot = 0, len = 66, w = 25, seed = 1, cut = false, tilt = 11, old = false, seam = [-0.25, 0.42] } = {}) {
  const R = rng('nem' + seed), t = at(x, y, rot), h = len / 2, b = w / 2, L = [], N = cut ? 3 : 5, x0 = cut ? -h : -h + 5;
  for (let i = 0; i <= N; i++) L.push([lerp(x0, h - 5, i / N), -b * (0.97 + 0.06 * Math.sin((Math.PI * i) / N)) + R.pm(0.7)]);
  L.push([h - 0.6, -b * 0.64], [h + 1, R.pm(1.4)], [h - 0.6, b * 0.62]);
  for (let i = N; i >= 0; i--) L.push([lerp(x0, h - 5, i / N), b * (0.97 + 0.06 * Math.sin((Math.PI * i) / N)) + R.pm(0.7)]);
  L.push(...(cut ? [[-h - tilt * 0.7, 0]] : [[-h + 0.6, b * 0.64], [-h - 1, R.pm(1.4)], [-h + 0.6, -b * 0.62]]));
  const P = t.all(L), d = closed(P);
  const fill = acrossGrad(x, y, rot, b, old ? [[0, '#FFCB62'], [0.3, '#F0A033'], [0.68, '#C96D15'], [1, '#863C07']] : [[0, '#FFE392'], [0.32, '#FAB641'], [0.7, '#DB821C'], [1, '#9A4A0B']]);
  const mep = seam.map((k) => { const q = h * k + R.pm(2); return open(t.all([[q - 11, b * 1.05], [q - 4, b * 0.5], [q, -b * 0.25], [q + 8, -b * 1.05]])); });
  const [ax, ay] = [Math.cos(rot * DEG), Math.sin(rot * DEG)];
  const blis = scatter(inset(P, 3), Math.round(len / 3), R, 4).map(([p, q]) => { const l = R.r(0, 1.9); return [p, q, ax * l, ay * l]; });
  const big = blis.slice(0, Math.ceil(blis.length * 0.4)), sm = blis.slice(big.length);
  const chay = scatter(inset(P, 2), 4, R, 11).map(([p, q]) => [p, q, ax * 5, ay * 5]);
  let tex = line(d, '#5E2503', 8, { opacity: 0.26, transform: 'translate(-2.4 -2.9)' }) + dabs(chay, '#A34F0B', 7, { opacity: 0.18 });
  tex += elli(...t(h + 1, 0), 6.5, b * 1.05, '#8E3F05', rot, { opacity: 0.3 }) + (cut ? '' : elli(...t(-h - 1, 0), 6.5, b * 1.05, '#8E3F05', rot, { opacity: 0.22 }));
  tex += line(mep[0], '#8A3E06', 6, { opacity: 0.16, transform: 'translate(3 1)' }) + line(mep.join(''), '#7A3504', 1.2, { opacity: 0.5 }) + line(mep.join(''), '#FFF0BC', 1, { opacity: 0.6, transform: 'translate(-1.2 -.5)' });
  tex += dabs(big, '#8E4208', 3.1, { opacity: 0.32, transform: 'translate(.6 .9)' }) + dabs(big, '#FFD27A', 2.6, { opacity: 0.8 }) + dabs(sm, '#8A3E06', 1.7, { opacity: 0.3 }) + dabs(sm, '#FFE09A', 1.4, { opacity: 0.8, transform: 'translate(-.4 -.6)' });
  const g0 = cut ? -h + 4 : -h + 8, G = (u) => t(lerp(g0, h, u), -b * 0.56);
  tex += line(open([G(0), G(0.2), G(0.42)]) + open([G(0.54), G(0.62)]), '#FFFCE8', 2.5, { opacity: 0.85 });
  const s = el(d, '#0F2A12', { opacity: 0.2, transform: 'translate(3.6 5.8)' }) + el(d, '#3A1A08', { opacity: 0.42, transform: 'translate(1.6 2.8)' }) + el(d, fill) + clip(d, tex);
  return cut ? s + matCat(...t(-h, 0), rot, tilt, b, seed) : s;
}

// ---------------------------------------------------------------- chanh dây
const com = (list) => dabs(list, '#4A1D06', 6.4, { opacity: 0.35, transform: 'translate(.7 1.1)' }) + dabs(list, '#FFB01C', 6.2) + dabs(list, '#FFDA66', 4.2, { transform: 'translate(-.6 -.8)', opacity: 0.8 }) + dabs(list, '#26140D', 2.3) + dabs(list, '#A07A60', 0.7, { transform: 'translate(-.5 -.6)' });
const hat = (x, y, r, n, gap, seed) => { const R = rng('cd' + seed); return scatter(arcPts(x, y, r, 0, 330, 12), n, R, gap).map(([a, b]) => { const q = R() * TAU; return [a, b, Math.cos(q) * 1.4, Math.sin(q) * 1.4]; }); };
const ot = (x, y, r, a) => elli(x + 0.7, y + 1.1, r, r * 0.76, '#3A1404', a, { opacity: 0.4 }) + elli(x, y, r, r * 0.76, lin(['#FF6B45', '#D42A14']), a) + elli(x, y, r * 0.6, r * 0.42, '#FFC9A0', a) + dabs([[x - 0.7, y, 0, 0], [x + 0.9, y + 0.2, 0, 0]], '#FFF6D8', 0.9);
function chenTuong(x, y, r) {
  const ri = r * 0.79;
  let s = circ(x + r * 0.12, y + r * 0.2, r * 1.02, '#0F2A12', { opacity: 0.22 }) + circ(x + r * 0.05, y + r * 0.09, r, '#3A1A08', { opacity: 0.26 });
  s += circ(x, y, r, lin(['#FFFFFF', '#F7FAF3', '#D3DFCE'])) + circ(x, y, r - 1.9, 'none', { stroke: '#2F9E44', 'stroke-width': 1.4 });
  s += circ(x, y, r * 0.85, lin(['#AFC2AA', '#E3ECDE', '#FFFFFF'])) + circ(x + 0.2, y + 0.3, ri, rad([[0, '#EE9A2C'], [0.5, '#B65C17'], [1, '#5A240A']], [0.58, 0.68, 0.66]));
  s += circ(x + 0.2, y + 0.3, ri, rad([[0.72, '#3A1404', 0], [0.86, '#3A1404', 0.3], [1, '#2A0D02', 0.62]], [0.57, 0.59, 0.6])) + com(hat(x + 1, y + 1.5, ri * 0.72, 10, 6.4, 4));
  return s + ot(x - 9, y + 7, 3.6, 20) + ot(x + 7, y - 9.5, 3.2, -40) + line(open(arcPts(x, y, ri * 0.86, 198, 240, 5)), '#FFE7B8', 1.6, { opacity: 0.75 });
}
/** Nửa trái chanh dây. */
function nuaTrai(x, y, r) {
  const P = at(x, y).all(blobPts(r, r * 0.96, { seed: 'tr', n: 10, wob: 0.03 })), d = closed(P);
  return el(d, '#0F2A12', { opacity: 0.3, transform: 'translate(2 3.4)' }) + el(d, lin(['#A65A8C', '#6E2C5C', '#3C1234'])) + circ(x, y, r * 0.84, lin(['#FFF6EC', '#FBE3D6', '#E9BFB4'])) + circ(x + 0.2, y + 0.3, r * 0.66, rad(['#FFC93A', '#F59E14', '#C26406'])) +
    com(hat(x, y + 0.2, r * 0.48, 6, 4.8, 2)) + line(open(arcPts(x, y, r * 0.91, 195, 250, 4)), '#E9B4D6', 1.1, { opacity: 0.8 });
}

/** Mẹt của bộ kit, ba lớp lạt buộc (bóng, thân, sáng) dùng chung một đường dẫn. */
function metGon() {
  const s = met(120, 118, 104), ds = [...s.matchAll(/ d="(M[^"]{400,})"/g)].map((m) => m[1]);
  return ds.length === 3 ? s.replace(` d="${ds[0]}"`, ` transform="translate(1.3 1.4)" d="${ds[1]}"`).replace(` d="${ds[2]}"`, ` transform="translate(-.6 -.6)" d="${ds[1]}"`) : s;
}
/** Rút gọn file: đầu nét tròn khai ở gốc, clipPath trỏ lại đường viền đã có trong defs. */
function gon(s) {
  const co = new Map([...s.matchAll(/<path id="([^"]+)" d="([^"]+)"\/>/g)].map((m) => [m[2], m[1]]));
  return s.replace(/(<clipPath id="[^"]+">)<path d="([^"]+)"\/>/g, (m, a, d) => (co.has(d) ? `${a}<use href="#${co.get(d)}"/>` : m))
    .replace(/ stroke-linecap="round"| stroke-linejoin="round"| fill="none"/g, '').replace('viewBox=', 'fill="none" stroke-linecap="round" stroke-linejoin="round" viewBox=')
    .replace(/ d="[^"]+"/g, (m) => m.replace(/([\dzhvlqcM]) -/g, '$1-'));
}

export default () => gon(svg([
  kyHieuLa(),
  metGon(),
  laChuoi(121, 118, 52, 156, 92, 7),
  laChuoi(119, 122, -26, 160, 98, 4),
  // rau lót
  xaLach(54, 134, 124, 74, 52, 2),
  chum('m', 194, 104, -40, 1, [[-34, 0.95], [38, 1], [2, 1.1]]),
  // bún, chén nước tương, chanh dây
  bun(80, 86, 46, 41, -12, 5),
  nuaTrai(123, 43, 14.5),
  chenTuong(162, 69, 27),
  // rau thơm phía trái
  chum('p', 60, 134, 128, 1.05, [[-48, 0.95], [6, 1.1]]),
  chum('m', 54, 132, 138, 1.08, [[44, 1], [-24, 0.9], [14, 1.05]]),
  // nem nguyên
  nem(163, 113, { rot: -32, seed: 1 }),
  '<use href="#k1" transform="translate(-12 -8)rotate(-5)"/>', // cuốn nằm khuất, dùng lại cuốn dưới
  `<g id="k1">${nem(172, 160, { rot: -31, seed: 3, len: 60, seam: [0.05] })}</g>`,
  nem(149, 136, { rot: -47, seed: 4, seam: [-0.4, 0.3] }),
  // hai cuốn cắt đôi, mặt cắt quay ra ngoài
  nem(116, 131, { rot: -34, seed: 5, len: 34, w: 26, cut: true, old: true, seam: [0.3] }),
  nem(81, 166, { rot: -66, seed: 7, len: 32, w: 26, cut: true, seam: [0.2] }),
  nem(127, 159, { rot: -30, seed: 6, len: 38, w: 26, cut: true, seam: [0.1] }),
  nem(137, 185, { rot: -14, seed: 8, len: 36, w: 26, cut: true, old: true, seam: [0.35] }),
  ngoRi(84, 116, -28, 0.82),
], { shadow: { cx: 120, cy: 118, r: 104 } }));
