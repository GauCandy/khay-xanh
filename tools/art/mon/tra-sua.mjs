// Trà sữa trân châu: ly nhựa trong nắp cầu, ống hút xanh to, trà sữa nâu ấm, đá, trân châu đen dày dưới đáy.
import { svg, rng, el, line, circ, elli, g, lin, linU, rad, clip, closed, tube, along, lerp, num } from '../kit.mjs';

const CX = 120;
const RIM = 87, FLOOR = 210, BASE = 219;      // miệng ly, đáy trong, đáy ngoài
const SURF = 102;                              // mặt trà
const hw = (y) => lerp(57, 41.5, (y - RIM) / (BASE - RIM));   // nửa bề rộng ngoài của ly
const hi = (y) => hw(y) - 2.2;                   // nửa bề rộng lòng ly
const K = 0.16;                                // độ dẹt của mọi elip ngang
const n = num;

/** Nửa elip phía trước (vòng xuống) hoặc phía sau, đi từ trái sang phải. */
const arc = (y, rx, ry = rx * K, front = true) => `M${n(CX - rx)} ${n(y)}A${n(rx)} ${n(ry)} 0 0 ${front ? 0 : 1} ${n(CX + rx)} ${n(y)}`;
/** Thân ly giữa hai cao độ, đáy cong theo elip. */
const wall = (y0, y1, f, topFront = false) => {
  const a = f(y0), b = f(y1);
  return `M${n(CX - a)} ${n(y0)}A${n(a)} ${n(a * K)} 0 0 ${topFront ? 0 : 1} ${n(CX + a)} ${n(y0)}L${n(CX + b)} ${n(y1)}A${n(b)} ${n(b * K)} 0 0 1 ${n(CX - b)} ${n(y1)}z`;
};
/** Đa giác bo góc. */
function rpoly(pts, r = 3) {
  const m = pts.length; let d = '';
  for (let i = 0; i < m; i++) {
    const p = pts[i], a = pts[(i - 1 + m) % m], b = pts[(i + 1) % m];
    const to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(r / l, 0.45); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; };
    const s = to(a), e = to(b);
    d += `${i ? 'L' : 'M'}${n(s[0])} ${n(s[1])}Q${n(p[0])} ${n(p[1])} ${n(e[0])} ${n(e[1])}`;
  }
  return d + 'z';
}

/** Viên đá ba mặt: x,y là đỉnh chung của ba mặt; sunk = chìm trong trà. */
function ice(x, y, s, rot, sunk = false) {
  const a = (rot * Math.PI) / 180;
  const v = (deg, k = 1) => [Math.cos(a + (deg * Math.PI) / 180) * s * k, Math.sin(a + (deg * Math.PI) / 180) * s * k * 0.94];
  const L = v(205), R = v(-28), D = v(88, 1.02), c = [x, y];
  const add = (...vs) => vs.reduce((p, q) => [p[0] + q[0], p[1] + q[1]]);
  const top = [c, add(c, L), add(c, L, R), add(c, R)];
  const left = [c, add(c, L), add(c, L, D), add(c, D)];
  const right = [c, add(c, R), add(c, R, D), add(c, D)];
  const hull = [add(c, L), add(c, L, R), add(c, R), add(c, R, D), add(c, D), add(c, L, D)];
  const mid = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  const pt = (p) => p.map(n).join(' ');
  return g(
    el(rpoly(hull, 4.5), sunk ? '#F7D9AE' : '#F6EBD9', { opacity: sunk ? 0.5 : 0.7 }) +
    el(rpoly(left, 3), '#FFFFFF', { opacity: sunk ? 0.22 : 0.45 }) +
    el(rpoly(right, 3), sunk ? '#B5702F' : '#D3A774', { opacity: sunk ? 0.22 : 0.38 }) +
    el(rpoly(top, 3), '#FFFFFF', { opacity: sunk ? 0.5 : 0.9 }) +
    line(`M${pt(mid(c, left[1], 0.86))}L${pt(c)}L${pt(mid(c, right[1], 0.86))}M${pt(c)}L${pt(mid(c, left[3], 0.84))}`, '#fff', 1.3, { opacity: sunk ? 0.6 : 0.95 }) +
    line(`M${mid(left[1], left[2], 0.22).map((q, i) => n(q + (i ? 1.5 : 3))).join(' ')}L${mid(left[1], left[2], 0.68).map((q, i) => n(q + (i ? 0.5 : 3))).join(' ')}`, '#fff', 1.8, { opacity: sunk ? 0.45 : 0.75 }),
  );
}

/** Một viên trân châu bóng; dim > 0 là viên nằm sâu, bị trà nhuộm. */
function pearl(x, y, r, R, dim = 0) {
  const ry = r * R.r(0.92, 1), rot = R.pm(25);
  const fill = dim ? rad(['#7A4A2C', '#4F2A18', '#38190D']) : rad([[0, '#7C4A32'], [0.32, '#402015'], [0.72, '#1F0D09'], [1, '#120605']], [0.35, 0.3, 0.78]);
  let s = '';
  if (!dim) s += circ(x + 0.7, y + 1.3, r + 0.7, '#4A220C', { opacity: 0.4 });
  s += elli(x, y, r, ry, fill, rot);
  if (dim) return s + elli(x - r * 0.32, y - r * 0.38, r * 0.26, r * 0.17, '#F3CFA0', -35, { opacity: 0.45 });
  // ánh hổ phách hắt lại ở mép dưới phải
  const a0 = 0.15, a1 = 1.35, q = r - 1.5;
  s += line(`M${n(x + q * Math.cos(a0))} ${n(y + q * Math.sin(a0))}A${n(q)} ${n(q)} 0 0 1 ${n(x + q * Math.cos(a1))} ${n(y + q * Math.sin(a1))}`, '#C67A3E', 1.4, { opacity: 0.7 });
  s += elli(x - r * 0.33, y - r * 0.4, r * 0.34, r * 0.21, '#FFF6E8', -36, { opacity: 0.95 });
  s += circ(x - r * 0.62, y + r * 0.02, r * 0.09, '#FFE9CF', { opacity: 0.7 });
  return s;
}

/** Giọt nước đọng trên thành ly. */
const drop = (x, y, r) =>
  elli(x + 0.5, y + 0.9, r, r * 1.18, '#5A3210', 0, { opacity: 0.22 }) +
  elli(x, y, r, r * 1.18, lin([[0, '#FFFFFF', 0.35], [1, '#FFFFFF', 0.8]])) +
  circ(x - r * 0.3, y - r * 0.45, r * 0.3, '#fff');

export default () => {
  const R = rng('tra-sua-7');
  const out = [];

  // ---------------------------------------------------------------- bóng dưới chân ly
  const soft = (o) => rad([[0, '#0C3B22', o], [0.5, '#0C3B22', o * 0.75], [1, '#0C3B22', 0]], [0.5, 0.5, 0.5]);
  out.push(elli(CX + 7, 219.5, 66, 11, soft(0.36)) + elli(CX + 2, 220.5, 49, 7.6, soft(0.5)));

  // ---------------------------------------------------------------- lớp sau: lòng ly + nắp cầu
  const DT = 45;   // mép lỗ trên nắp
  const side = (k, w, e) => `M${n(CX + k * (w - e))} ${RIM - 4}C${n(CX + k * (w + 1 - e))} ${DT + 17 + e} ${n(CX + k * (41 - e * 0.6))} ${DT + 2.5 + e} ${CX + k * 17} ${n(DT + e * 0.9)}`;
  const domeD = `${side(-1, 56, 0)}L${CX + 17} ${DT}C${CX + 41} ${DT + 2.5} ${CX + 57} ${DT + 17} ${CX + 56} ${RIM - 4}A56 9 0 0 1 ${CX - 56} ${RIM - 4}z`;
  out.push(el(wall(RIM, BASE - 2, hw), '#EAF6EE', { opacity: 0.5 }));
  out.push(el(domeD, linU([[0, '#CFE8D8', 0.75], [0.16, '#EAF6EE', 0.4], [0.6, '#EAF6EE', 0.28], [1, '#B9DCC7', 0.75]], 64, 0, 176, 0)));
  out.push(line(arc(RIM, 55, 8.6, false), '#FFFFFF', 1.6, { opacity: 0.75 }));
  out.push(elli(CX, DT, 17, 3.6, '#CDE6D6', 0, { opacity: 0.85 }));
  out.push(line(arc(DT, 17, 3.6, false), '#fff', 1.3, { opacity: 0.9 }));

  // ---------------------------------------------------------------- trà sữa
  const teaD = wall(SURF, FLOOR, hi);
  const milk = (pts, w, o, c = '#FFF1DA') => el(closed(tube(along(pts, 16), (t) => w * Math.sin(Math.PI * (0.2 + t * 0.79)) ** 0.9)), linU([[0, c, o * 1.5], [0.45, c, o], [1, c, 0]], 0, SURF, 0, 166));
  let tea = '';
  tea += el(teaD, linU([[0, '#F8D29C'], [0.22, '#EDB679'], [0.5, '#DD9A56'], [0.72, '#B96F33'], [1, '#7A3F19']], 0, SURF, 0, FLOOR + 4));
  // sữa loang trong hồng trà
  tea += milk([[73, 106], [81, 121], [76, 136], [86, 149], [82, 162]], 6.5, 0.42);
  tea += milk([[107, 108], [113, 124], [104, 139], [112, 155]], 7, 0.36);
  tea += milk([[157, 106], [148, 122], [158, 137], [149, 152], [154, 164]], 6.5, 0.38);
  tea += milk([[131, 108], [127, 127], [136, 143], [130, 158]], 4, 0.34);
  tea += milk([[96, 118], [93, 134], [99, 149]], 2.6, 0.24, '#B96A26');
  tea += milk([[140, 122], [144, 138], [139, 153]], 2.8, 0.22, '#B96A26');

  // ống hút chìm trong trà, mờ dần
  const strawX = (y) => 121.5 - (y - 45) * 0.17;  // tâm ống theo cao độ
  const SW = 6;
  const strawD = (y0, y1) => `M${n(strawX(y0) - SW)} ${n(y0)}L${n(strawX(y1) - SW)} ${n(y1)}L${n(strawX(y1) + SW)} ${n(y1)}L${n(strawX(y0) + SW)} ${n(y0)}z`;
  tea += el(strawD(SURF, 165), linU([[0, '#3C9A42', 0.6], [0.5, '#6E9A3C', 0.28], [1, '#8C8C3A', 0]], 0, SURF, 0, 165));

  // đá chìm
  tea += ice(88, 126, 15, 14, true) + ice(143, 127, 16, -12, true);

  // trân châu: hàng sâu trước, rồi hàng sát thành ly
  const back = [], front = [];
  for (let row = 0; row < 4; row++) {
    const y = 203 - row * 11, w = hi(y) - 8.5, m = row % 2 ? 4 : 5;
    for (let i = 0; i < m; i++) back.push([CX - w + (2 * w * (i + (row % 2 ? 0.35 : 0))) / (m - 1 + (row % 2 ? 0.7 : 0)) + R.pm(1.5), y - 5 + R.pm(1.8), R.r(7.8, 8.8)]);
  }
  for (let row = 0; row < 3; row++) {
    const m = row % 2 ? 4 : 5, y = 205 - row * 12.6, w = hi(y) - 8.4;
    for (let i = 0; i < m; i++) {
      const t = m === 5 ? i / 4 : (i + 0.5) / 4, u = t * 2 - 1;
      front.push([CX + u * w + R.pm(1.3), y + (1 - u * u) * 4.6 + R.pm(1.6) - 2, R.r(8.5, 9.6)]);
    }
  }
  // vài viên nổi lên trên cho lớp trân châu có nhịp
  front.push([88.5, 168.5, 8.8], [147, 167, 9.2], [111, 169.5, 8.4]);
  tea += el(`M64 180Q82 164 98 171T128 168T176 174V225H64z`, linU([[0, '#6B3817', 0], [0.35, '#6B3817', 0.55], [1, '#4A220D', 0.85]], 0, 160, 0, 205));
  for (const [x, y, r] of back) tea += pearl(x, y, r, R, 1);
  front.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r] of front) tea += pearl(x, y, r, R);
  tea += pearl(129.5, 160.5, 8, R, 1);

  // khối trụ: hai mép tối dần, dải khúc xạ sáng gần mép phải
  tea += el(teaD, linU([[0, '#8E4310', 0.42], [0.1, '#8E4310', 0.1], [0.24, '#FFEFCF', 0.12], [0.5, '#FFEFCF', 0], [0.74, '#7A370A', 0.07], [0.93, '#7A370A', 0.32], [1, '#7A370A', 0.48]], 65, 0, 175, 0));
  out.push(clip(teaD, tea));

  // mặt trà + bọt
  const sr = hi(SURF);
  out.push(elli(CX, SURF, sr, sr * K, linU([[0, '#FFEFD2'], [0.5, '#F8DDB3'], [1, '#E9BF88']], 74, 0, 168, 0)));
  out.push(line(arc(SURF, sr - 0.9, (sr - 0.9) * K), '#FFF9EC', 1.7, { opacity: 0.95 }));
  out.push(line(arc(SURF + 2.2, sr - 0.6, (sr - 0.6) * K), '#B9793F', 1.4, { opacity: 0.3 }));
  const foam = [];
  for (let i = 0; i < 24; i++) { const a = R.r(0.12, Math.PI - 0.12), k = R.r(0.84, 0.95); foam.push([CX + Math.cos(a) * sr * k, SURF + Math.sin(a) * sr * K * k, R.r(0.7, 1.7)]); }
  out.push(foam.map(([x, y, r]) => circ(x, y, r, '#FFFBF1', { opacity: 0.85 })).join(''));

  // ---------------------------------------------------------------- ống hút (phần trên mặt trà)
  const TOP = 17;
  const sg = (a) => linU(a, strawX(60) - SW, 60, strawX(60) + SW, 60 + 2);
  const strawFill = sg([[0, '#2FA24B'], [0.22, '#7BD67C'], [0.42, '#48B95C'], [0.75, '#1F8E41'], [1, '#126B31']]);
  // đá nổi phía sau ống
  out.push(ice(145, 91, 17, -9) + ice(120, 86.5, 13, 18));
  out.push(elli(strawX(SURF), SURF + 0.8, SW + 3, 2.4, '#A8682F', 0, { opacity: 0.35 }));
  out.push(el(`M${n(strawX(TOP) - SW)} ${TOP}L${n(strawX(SURF) - SW)} ${SURF}A${SW} 1.6 0 0 0 ${n(strawX(SURF) + SW)} ${SURF}L${n(strawX(TOP) + SW)} ${TOP}z`, strawFill));
  out.push(line(`M${n(strawX(23) - 2.6)} 23L${n(strawX(100) - 2.6)} 100`, '#E4FBDD', 2, { opacity: 0.75 }));
  // bóng nắp đổ lên ống, chỗ ống chui qua lỗ
  out.push(el(strawD(DT + 1, DT + 8), linU([[0, '#0B4D24', 0.5], [1, '#0B4D24', 0]], 0, DT + 1, 0, DT + 8)));
  // miệng ống
  out.push(elli(strawX(TOP), TOP, SW, 2.1, '#8FE08C', 0) + elli(strawX(TOP) + 0.2, TOP + 0.25, SW - 1.4, 1.25, '#0F5C2B', 0));
  // đá nổi phía trước ống
  out.push(ice(89, 92, 17.5, 11));
  out.push(elli(89, 106, 14, 2.3, '#FFF6E3', 0, { opacity: 0.45 }));

  // ---------------------------------------------------------------- lớp trước: đáy dày
  const b0 = hw(FLOOR), b1 = hw(BASE) - 0.8, f0 = hi(FLOOR);
  const baseD = `M${n(CX - b0)} ${FLOOR}L${n(CX - f0)} ${FLOOR}A${n(f0)} ${n(f0 * K)} 0 0 0 ${n(CX + f0)} ${FLOOR}L${n(CX + b0)} ${FLOOR}L${n(CX + b1 + 0.6)} ${BASE - 2.5}Q${n(CX + b1)} ${BASE} ${n(CX + b1 - 3)} ${BASE + 0.8}Q${CX} ${BASE + 7.6} ${n(CX - b1 + 3)} ${BASE + 0.8}Q${n(CX - b1)} ${BASE} ${n(CX - b1 - 0.6)} ${BASE - 2.5}z`;
  out.push(el(baseD, linU([[0, '#BFE0CC'], [0.14, '#F4FBF6'], [0.4, '#E6C08C'], [0.62, '#F6DDB4'], [0.86, '#D3E8DA'], [1, '#8FBFA3']], 77, 0, 163, 0), { opacity: 0.94 }));
  out.push(line(arc(FLOOR + 3.6, f0 - 1.5, (f0 - 1.5) * K + 0.6), '#FFFFFF', 1.8, { opacity: 0.85 }));
  out.push(line(arc(FLOOR + 6.6, f0 - 5, (f0 - 5) * K + 0.8), '#7FAF92', 1.1, { opacity: 0.5 }));

  // thành ly
  const wl = (side, y0, y1, dx) => `M${n(CX + side * (hw(y0) - dx))} ${y0}L${n(CX + side * (hw(y1) - dx))} ${y1}`;
  out.push(line(wl(-1, RIM, BASE - 3, 1.2), '#F7FDF9', 2.6, { opacity: 0.85 }) + line(wl(1, RIM, BASE - 3, 1.2), '#E6F4EB', 2.6, { opacity: 0.8 }));
  out.push(line(wl(-1, RIM, BASE - 3, 0), '#8DBFA2', 0.9, { opacity: 0.65 }) + line(wl(1, RIM, BASE - 3, 0), '#6FA88A', 1, { opacity: 0.75 }));

  // vệt sáng dài bên trái, thuôn hai đầu; vệt mảnh bên phải
  out.push(el(closed(tube(along([[73.5, 112], [77, 142], [80.4, 171], [82.6, 190]], 8), (t) => 0.3 + 2.4 * Math.sin(Math.PI * (0.04 + t * 0.94)) ** 0.6)), '#fff', { opacity: 0.7 }));
  out.push(line('M163.4 118L156.8 176', '#fff', 1.8, { opacity: 0.38 }));

  // giọt nước đọng
  for (const [x, y, r] of [[96.5, 147, 1.9], [90, 178, 1.6], [103.5, 119, 1.6], [128, 119.5, 2.1], [167, 132, 1.7], [121, 141, 1.5], [157, 187, 1.8], [138.5, 152, 1.6], [109.5, 156, 1.4]]) out.push(drop(x, y, r));

  // ---------------------------------------------------------------- vành nắp + nắp cầu phía trước
  const lr = 59.5, ly = K * lr, y0 = RIM - 4, y1 = RIM + 2.6;
  out.push(line(arc(y1 + 1.8, 56, 56 * K + 0.4), '#3C6B4C', 2, { opacity: 0.2 }));
  const bandD = `M${n(CX - lr)} ${n(y0)}A${n(lr)} ${n(ly)} 0 0 0 ${n(CX + lr)} ${n(y0)}L${n(CX + lr - 0.8)} ${n(y1)}A${n(lr - 0.8)} ${n(ly)} 0 0 1 ${n(CX - lr + 0.8)} ${n(y1)}z`;
  out.push(el(bandD, linU([[0, '#B5DAC4', 0.95], [0.1, '#FFFFFF', 0.95], [0.3, '#E4F3EA', 0.5], [0.6, '#F4FBF6', 0.46], [0.85, '#D3EADC', 0.85], [1, '#8CBFA2', 0.95]], CX - lr, 0, CX + lr, 0)));
  out.push(line(arc(y0, lr - 0.4, ly), '#FFFFFF', 1.7, { opacity: 0.9 }));
  out.push(line(arc(y1, lr - 1, ly), '#86B99C', 0.9, { opacity: 0.6 }));
  out.push(line(arc(y0, lr - 0.4, ly, false), '#FFFFFF', 1.1, { opacity: 0.55 }));

  // vỏ nắp cầu: viền, mảng sáng
  out.push(line(side(-1, 56, 0), '#86B99C', 1.1, { opacity: 0.6 }) + line(side(1, 56, 0), '#6FA88A', 1.2, { opacity: 0.7 }));
  out.push(line(side(-1, 56, 1.7), '#FFFFFF', 1.8, { opacity: 0.85 }) + line(side(1, 56, 1.8), '#FFFFFF', 1.5, { opacity: 0.6 }));
  out.push(el(`M71.5 76C72 65 80.5 56.5 93 52.8C96 52 97 54.4 94.4 55.7C84.5 60.3 78.4 66.5 77.6 76C77.3 79.4 71.4 79.4 71.5 76z`, '#fff', { opacity: 0.72 }));
  out.push(line('M100 51.4L103 50.8', '#fff', 2.6, { opacity: 0.7 }));
  out.push(line('M167 77C166 68.5 160.5 61.5 152.5 57.3', '#fff', 2, { opacity: 0.45 }));
  out.push(line(arc(DT, 17, 3.6), '#FFFFFF', 1.8, { opacity: 0.95 }) + line(arc(DT + 1.5, 17.2, 3.7), '#86B99C', 0.8, { opacity: 0.5 }));
  for (const [x, y, r] of [[150, 69, 1.4], [142.5, 60, 1.1], [98.5, 65, 1.2]]) out.push(drop(x, y, r));

  return svg(out);
};
