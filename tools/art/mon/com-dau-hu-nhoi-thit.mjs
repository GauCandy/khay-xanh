// Cơm đậu hũ nhồi thịt: ba khối đậu chiên vàng rạch bụng nhồi thịt băm nấm mèo, sốt cà chua, hành lá.
import { rng, at, blobPts, closed, open, tube, along, resample, inset, crescent, scatter, body, clip, el, line, dabs, lin, linU, lerp, svg, plate, riceMound, scallionRings } from '../kit.mjs';

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (arr) => {
    const h = [];
    for (const q of arr) {
      while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}

/** Khối đậu chiên có bề dày, bụng rạch dọc trào nhân thịt băm. */
function stuffedTofu(x, y, { rot = 0, len = 64, w = 38, deep = 9, seed = 1 } = {}) {
  const R = rng('dau' + seed), t = at(x, y, rot);
  const box = [], a = len / 2, b = w / 2, c = 5.5;
  // khối chữ nhật bo góc, cạnh hơi phồng
  for (const [k, m] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const q = [[a, b - c], [a - c * 0.3, b - c * 0.3], [a - c, b], [0, b + 0.9]];
    for (const [p, z] of k * m > 0 ? q.slice(0, 4) : [[a - c, b], [a - c * 0.3, b - c * 0.3], [a, b - c], [a + 0.7, 0]]) box.push([k * p + R.pm(0.6), m * z + R.pm(0.6)]);
  }
  const top = t.all(box);
  const all = resample(hull([...top, ...top.map(([a, b]) => [a + 0.8, b + deep])]), 18);
  const dTop = closed(top, 0.15), dAll = closed(all, 0.15);
  // hông đậu
  let s = body(all, { k: 0.15, fill: linU([[0, '#F4B94C'], [0.5, '#E0922A'], [1, '#AD5A14']], x - 12, y - 20, x + 14, y + 40), sh: 0.4, shC: '#5A1206', shD: [1.6, 2.6] });
  s += clip(dAll, dabs(scatter(all, 8, R, 6).map(([a, b]) => [a, b, R.pm(1.6), R.pm(1)]), '#7E3A0A', 1.5, { opacity: 0.4 }));
  // mặt đậu: viền cháy cạnh, giữa vàng ươm
  s += el(dTop, lin(['#F8BF48', '#EC9C2E', '#CC761A'])) + el(closed(inset(top, 2.6), 0.15), lin(['#FFEDAA', '#FFD366', '#F8B846']));
  const spots = scatter(inset(top, 1.5), 24, R, 4.4);
  s += clip(dTop,
    dabs(spots.slice(0, 8).map(([a, b]) => [a, b, R.pm(3), R.pm(2)]), '#E79A2C', 5.4, { opacity: 0.4 }) +
    dabs(spots.slice(8, 16).map(([a, b]) => [a, b, R.pm(2.2), R.pm(1.4)]), '#B4661A', 1.5, { opacity: 0.5 }) +
    dabs(spots.slice(16), '#C27420', 2.6, { opacity: 0.5 }) + dabs(spots.slice(16).map(([a, b]) => [a - 0.6, b - 0.7]), '#FFF0B8', 1.7, { opacity: 0.95 }));
  s += el(crescent(top, { w: 2, e: 0.9, cut: 0.3 }), '#FFFBE2', { opacity: 0.9 });
  // đường rạch: mép đậu non trắng
  const mid = along([[-len * 0.4, 0.6], [-len * 0.12, -0.5], [len * 0.16, 0.5], [len * 0.4, -0.2]], 8);
  const slit = t.all(tube(mid, (u) => w * 0.325 * Math.sin(Math.PI * lerp(0.1, 0.9, u)) ** 0.62 + R.pm(0.35)));
  s += line(closed(slit), '#A4570F', 2.4, { opacity: 0.55 }) + el(closed(slit), lin(['#F6E8C0', '#FFFCF0', '#FFFFFF']));
    // nhân thịt trào lên
  const mt = t.all(tube(mid.map(([a, b]) => [a * 0.95, b]), (u, i) => w * 0.255 * Math.sin(Math.PI * lerp(0.12, 0.88, u)) ** 0.55 + (i % 2 ? 0.8 : -0.5) + R.pm(0.7)));
  s += body(mt, { fill: lin(['#E3A47C', '#C07650', '#8A4629']), sh: 0.42, shC: '#5A2A10', shD: [0.9, 1.5], soft: false });
  const lumps = scatter(inset(mt, 1), 42, R, 4).map(([a, b]) => [a, b, R.pm(1.9), R.pm(1.5)]);
  const cut = (k) => lumps.filter((_, i) => i % 3 === k);
  s += dabs(lumps, '#5E2412', 4.6, { opacity: 0.5, transform: 'translate(.7 1.1)' });
  s += dabs(cut(0), '#C47A53', 4.5) + dabs(cut(1), '#D8946B', 4.4) + dabs(cut(2), '#EBB48C', 4.2);
  s += dabs(lumps.filter((_, i) => i % 3).map(([a, b, c, d]) => [a - 0.9, b - 1.1, c * 0.5, d * 0.5]), '#FFE3C8', 1.2, { opacity: 0.85 });
  // sợi nấm mèo
  const ear = scatter(inset(mt, 2.4), 8, R, 6).map(([a, b]) => { const q = R() * 6.28; return [a, b, Math.cos(q) * 3, Math.sin(q) * 2.6]; });
  s += dabs(ear, '#2B1713', 2.1) + dabs(ear.map(([a, b, c, d]) => [a - 0.3, b - 0.5, c * 0.7, d * 0.7]), '#8A6558', 0.5, { opacity: 0.9 });
  return s;
}

/** Miếng cà chua xào mềm còn vỏ. */
function tomatoChunk(x, y, { rot = 0, s = 1, seed = 1 } = {}) {
  const R = rng('ca' + seed), t = at(x, y, rot, s);
  const P = t.all([[-10, 1], [-7, -5.6], [0, -7.4], [7.4, -5], [10.4, 1], [6, 6], [-1, 7.2], [-7.6, 5.6]].map(([a, b]) => [a + R.pm(1), b + R.pm(0.9)]));
  const I = t.all([[-7.4, 1], [-4.6, -2.6], [0.6, -4], [6, -2], [7, 1.6], [2.6, 3.4], [-3.6, 3.4]].map(([a, b]) => [a + R.pm(0.7), b + R.pm(0.6)]));
  return body(P, { fill: lin(['#FF7446', '#E8341A', '#A5150A']), sh: 0.42, shC: '#5A0C04', shD: [1.2, 2.1] }) + el(closed(I), lin(['#FFA57C', '#FB6A45', '#EC4526'])) +
    dabs([[-3.4, 0.4], [0.4, -1.4], [3.6, 0.8]].map(([a, b]) => { const p = t(a, b); return [...p, 1, 0.5]; }), '#FFE08A', 1.5 * s) + el(crescent(P, { w: 1.7 * s, e: 0.9 * s, cut: 0.35 }), '#FFEDE2', { opacity: 0.9 });
}

/** Lớp sốt cà bóng sánh theo đường viền P. */
function sauce(P, { seed = 1, sh = 0.3, lumps = 16, bits = 10 } = {}) {
  const R = rng('sot' + seed), d = closed(P), I = inset(P, 3.4);
  const L = scatter(I, lumps, R, 6), B = scatter(I, bits, R, 7);
  return body(P, { fill: lin(['#FF7A3E', '#EE4420', '#C62612']), sh, shC: '#6A1404', shD: [1, 1.8], lo: '#8E1206', loW: 4, loO: 0.5 }) +
    clip(d, dabs(L.map(([a, b]) => [a + 0.8, b + 1.1, 1.6, 0.6]), '#A81A0A', 5.4, { opacity: 0.4 }) + dabs(L.map(([a, b]) => [a, b, 1.6, 0.6]), '#FF6A38', 5, { opacity: 0.85 }) + dabs(L.map(([a, b]) => [a - 0.9, b - 1.1, 1, 0.2]), '#FFC09A', 1.3, { opacity: 0.9 }) +
      dabs(B, '#FFB648', 2, { opacity: 0.85 })) +
    el(crescent(P, { w: 2, e: 1.3, cut: 0.3 }), '#FFE6D2', { opacity: 0.85 });
}

export default () => {
  const rice = at(93, 87, -41).all(blobPts(58, 38, { seed: 'com-dau', n: 18, wob: 0.045, rough: 0.5 }));
  const pool = [[72, 128], [88, 116], [106, 112], [120, 99], [133, 80], [146, 66], [163, 62], [180, 72], [193, 91], [198, 112], [195, 136], [183, 159], [165, 178], [142, 191], [116, 196], [92, 190], [73, 177], [60, 158], [60, 140]];
  const spoonA = [[91, 116], [97, 109], [106, 105], [114, 107], [116, 113], [111, 118], [109, 125], [112, 134], [117, 145], [114, 150], [109, 146], [105, 136], [101, 127], [94, 125]];
  const spoonB = [[118, 97], [122, 88], [130, 81], [138, 82], [141, 88], [137, 94], [137, 101], [143, 108], [148, 117], [145, 122], [139, 119], [134, 111], [128, 105], [121, 104]];
  return svg([
    plate(120, 118, 104, { kind: 'yellow' }),
    riceMound(0, 0, { pts: rice, seed: 'com-dau', loose: 7, density: 0.72 }),
    sauce(pool, { seed: 'ho', lumps: 18, bits: 12 }),
    stuffedTofu(164, 104, { rot: 33, seed: 3 }),
    stuffedTofu(135, 133, { rot: 49, seed: 5 }),
    stuffedTofu(98, 150, { rot: 67, seed: 8 }),
    sauce(spoonA, { seed: 'muong', sh: 0.4, lumps: 5, bits: 3 }),
    sauce(spoonB, { seed: 'vet', sh: 0.4, lumps: 5, bits: 3 }),
    tomatoChunk(103, 115, { rot: -30, s: 0.95, seed: 2 }),
    tomatoChunk(130, 92, { rot: 40, s: 0.85, seed: 7 }),
    tomatoChunk(69, 152, { rot: 66, s: 0.95, seed: 4 }),
    tomatoChunk(171, 155, { rot: -40, s: 1.1, seed: 6 }),
    scallionRings(120, 118, { pts: [[80, 124], [116, 98], [142, 74], [176, 92], [170, 118], [146, 146], [104, 168], [88, 156]], n: 14, seed: 'hanh', size: 2.9, gap: 9 }),
  ], { shadow: { r: 104 } });
};
