// Biểu đồ thu và chi theo kỳ, vẽ bằng SVG. Cột thu chồng hai phần: buổi trưa ở dưới, buổi tối ở trên. Đủ chỗ thì cột chi đứng cạnh, nhiều kỳ quá thì chi thành đường.
// Rê chuột hoặc dùng phím mũi tên để xem số từng kỳ, chạm hoặc bấm thì ô số đứng yên và có liên kết mở kỳ đó.
import { sach, soGon, tien } from '../chung/chu.js';

const MAU = { trua: '#13652d', toi: '#3a78b8', chi: '#c08030' }; // ba màu này người mù màu vẫn phân biệt được, đổi thì phải đo lại
const LE = { tren: 14, phai: 6, duoi: 30, trai: 46 };
/** "473k", "1,25tr" cho trục và đầu cột. */
const gon = (v) => (v >= 1e6 ? `${soGon(Math.round(v / 1e4) / 100)}tr` : v ? `${soGon(Math.round(v / 1e3))}k` : '0');

/** Mốc chia trục tròn số: 1, 2, 2,5 hoặc 5 nhân lũy thừa của 10. */
function mocTruc(max) {
  const tho = max / 4;
  const bac = 10 ** Math.floor(Math.log10(tho));
  const buoc = [1, 2, 2.5, 5, 10].map((x) => x * bac).find((x) => x >= tho);
  return Array.from({ length: Math.ceil(max / buoc) + 1 }, (_, i) => i * buoc);
}

/** ds: [{ ten, nhan (dưới trục), thu, thuTrua, thuToi, chi, don, href, tenLk }]. haiBuoi: false khi căng tin chỉ bán một buổi, cột thu khỏi chia. */
export function bieuDo(o, ds, moTa, haiBuoi) {
  const max = Math.max(...ds.map((d) => Math.max(d.thu, d.chi)));
  const moc = mocTruc(max);
  const oMau = (m) => `<i style="background:${m}"></i>`;
  o.innerHTML = `<p class="tc-chu-giai">${haiBuoi ? `<span>${oMau(MAU.trua)}Thu buổi trưa</span><span>${oMau(MAU.toi)}Thu buổi tối</span>` : `<span>${oMau(MAU.trua)}Thu</span>`}<span>${oMau(MAU.chi)}Chi</span></p>
    <div class="do-ve" tabindex="0" role="group" aria-label="${sach(moTa)}" aria-describedby="do-cach"><div data-svg></div><div class="do-so" hidden></div></div>
    <p class="an-chu" id="do-cach">Dùng phím mũi tên trái, phải để xem số từng kỳ, Enter để mở kỳ đang xem.</p><p class="an-chu" aria-live="polite" data-doc></p>`;
  const [khung, cho, so, doc] = ['.do-ve', '[data-svg]', '.do-so', '[data-doc]'].map((x) => o.querySelector(x));
  let rong = 0;
  let o1 = 0; // bề rộng dành cho một kỳ
  let dang = -1;
  let ghim = false;

  const tam = (i) => LE.trai + o1 * (i + 0.5);
  const duCho = () => o1 >= 13; // đủ chỗ cho cột chi đứng cạnh cột thu
  function ve(cao = rong < 560 ? 220 : 320) {
    const day = cao - LE.duoi;
    o1 = (rong - LE.trai - LE.phai) / ds.length;
    const cot = duCho();
    // Ít kỳ thì cột rộng ra và ghi luôn số trên đầu cột, khỏi phải rê chuột
    const rongCot = cot ? Math.min(ds.length <= 6 ? 56 : ds.length <= 12 ? 40 : 24, o1 * 0.5 - 2) : Math.max(1, o1 - 1);
    const rongChi = Math.max(3, rongCot * 0.35); // chi mảnh hơn để mắt nhìn vào thu trước
    const dau1 = (i) => tam(i) - (rongCot + rongChi + 2) / 2; // mép trái của cụm hai cột
    const chuSo = ds.length <= 6 && rongCot >= 34;
    const tren = chuSo ? LE.tren + 14 : LE.tren;
    const y = (v) => day - (v / moc.at(-1)) * (day - tren);
    const nhan = Math.max(1, Math.ceil((ds.reduce((m, d) => Math.max(m, d.nhan.length), 0) * 7.6 + 12) / o1));
    /** Một khúc cột từ y1 lên y2; khúc trên cùng bo hai góc trên. */
    const khuc = (x, y1, y2, m, dau, rong1 = rongCot) => {
      const h = y1 - y2;
      const r = dau ? Math.min(4, h, rong1 / 2) : 0;
      return h > 0 ? `<path fill="${m}" d="M${x.toFixed(1)} ${y1.toFixed(1)}v${(r - h).toFixed(1)}q0 ${-r} ${r} ${-r}h${(rong1 - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}v${(h - r).toFixed(1)}z"/>` : '';
    };
    const cotThu = (x, d) => {
      if (!haiBuoi || !d.thuToi || !d.thuTrua) return khuc(x, day, y(d.thu), haiBuoi && d.thuToi ? MAU.toi : MAU.trua, true);
      const giua = y(d.thuTrua);
      return khuc(x, day, giua, MAU.trua, false) + khuc(x, giua - Math.min(2, (giua - y(d.thu)) / 2), y(d.thu), MAU.toi, true); // hở hai điểm ảnh cho hai buổi tách nhau
    };
    const soDau = (x, v) => (chuSo && v ? `<text class="dau" x="${x.toFixed(1)}" y="${(y(v) - 6).toFixed(1)}" text-anchor="middle">${gon(v)}</text>` : '');
    const duongChi = ds.map((d, i) => `${tam(i).toFixed(1)},${y(d.chi).toFixed(1)}`).join(' ');
    cho.innerHTML = `<svg viewBox="0 0 ${rong} ${cao}" width="${rong}" height="${cao}" aria-hidden="true">
      ${moc.map((v) => `<path stroke="${v ? '#edf0eb' : '#cbd4c9'}" d="M${LE.trai} ${Math.round(y(v)) + 0.5}H${rong - LE.phai}"/><text x="${LE.trai - 8}" y="${y(v) + 4.5}" text-anchor="end">${gon(v)}</text>`).join('')}
      <rect data-chon y="${tren - 6}" height="${day - tren + 6}" width="${o1.toFixed(1)}" fill="#0f5a28" fill-opacity="${cot ? 0.09 : 0.2}" visibility="hidden"/>
      ${ds.map((d, i) => (cot ? cotThu(dau1(i), d) + khuc(dau1(i) + rongCot + 2, day, y(d.chi), MAU.chi, true, rongChi) + soDau(dau1(i) + rongCot / 2, d.thu) : cotThu(tam(i) - rongCot / 2, d))).join('')}
      ${cot ? '' : `<polyline fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" points="${duongChi}"/><polyline fill="none" stroke="${MAU.chi}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${duongChi}"/><circle data-cham r="4.5" fill="${MAU.chi}" stroke="#fff" stroke-width="2" visibility="hidden"/>`}
      ${ds.map((d, i) => { const nua = d.nhan.length * 3.8; return i % nhan ? '' : `<text x="${Math.max(nua, Math.min(rong - nua, tam(i))).toFixed(1)}" y="${cao - 9}" text-anchor="middle">${sach(d.nhan)}</text>`; }).join('')}</svg>`;
    khung.dataset.y = JSON.stringify([day, day - tren]);
    if (dang >= 0) hien(dang, ghim);
  }

  function hien(i, giu = false) {
    dang = i;
    ghim = giu;
    const d = ds[i];
    const chon = cho.querySelector('[data-chon]');
    chon.setAttribute('x', (tam(i) - o1 / 2).toFixed(1));
    chon.setAttribute('visibility', 'visible');
    const cham = cho.querySelector('[data-cham]');
    if (cham) {
      const [day, caoVe] = JSON.parse(khung.dataset.y);
      cham.setAttribute('cx', tam(i).toFixed(1));
      cham.setAttribute('cy', (day - (d.chi / moc.at(-1)) * caoVe).toFixed(1));
      cham.setAttribute('visibility', 'visible');
    }
    const dong = (ten, chu, mau, lop = '') => `<div${lop && ` class="${lop}"`}><dt>${mau ? oMau(mau) : ''}${ten}</dt><dd>${chu}</dd></div>`;
    so.innerHTML = `<p>${sach(d.ten)}</p><dl>${haiBuoi ? dong('Thu buổi trưa', tien(d.thuTrua), MAU.trua) + dong('Thu buổi tối', tien(d.thuToi), MAU.toi) + dong('Cả hai buổi', tien(d.thu), '', 'cong') : dong('Thu', tien(d.thu), MAU.trua)}
      ${dong('Chi', tien(d.chi), MAU.chi)}${dong('Thu trừ chi', tien(d.thu - d.chi))}${dong('Số đơn', soGon(d.don))}</dl>${giu && d.href ? `<a class="lk" href="${sach(d.href)}">${sach(d.tenLk)}</a>` : ''}`;
    so.hidden = false;
    so.classList.toggle('ghim', giu);
    const w = so.offsetWidth;
    const canh = Math.max(o1 / 2, 10) + 6;
    const phai = tam(i) + canh;
    so.style.left = `${Math.max(0, Math.min(rong - w, phai + w <= rong ? phai : tam(i) - canh - w))}px`;
  }
  function an() {
    dang = -1;
    ghim = false;
    so.hidden = true;
    for (const x of cho.querySelectorAll('[data-chon], [data-cham]')) x.setAttribute('visibility', 'hidden');
  }
  const tai = (e) => { const i = Math.floor((e.clientX - khung.getBoundingClientRect().left - LE.trai) / o1); return i >= 0 && i < ds.length ? i : -1; };

  khung.addEventListener('pointermove', (e) => {
    if (ghim || e.pointerType === 'touch') return;
    const i = tai(e);
    if (i < 0) an(); else if (i !== dang) hien(i);
  });
  khung.addEventListener('pointerleave', (e) => { if (!ghim && e.pointerType !== 'touch') an(); });
  khung.addEventListener('click', (e) => {
    if (e.target.closest('.do-so')) return;
    const i = tai(e);
    if (i < 0 || (ghim && i === dang)) an(); else hien(i, true);
  });
  khung.addEventListener('keydown', (e) => {
    if (e.target !== khung) { if (e.key === 'Escape') { an(); khung.focus(); } return; }
    const buoc = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (buoc) {
      e.preventDefault();
      hien(dang < 0 ? (buoc > 0 ? 0 : ds.length - 1) : Math.max(0, Math.min(ds.length - 1, dang + buoc)), true);
      const d = ds[dang];
      doc.textContent = `${d.ten}: thu ${tien(d.thu)}${haiBuoi ? `, trưa ${tien(d.thuTrua)}, tối ${tien(d.thuToi)}` : ''}, chi ${tien(d.chi)}, ${soGon(d.don)} đơn`;
    } else if (e.key === 'Enter' && dang >= 0) so.querySelector('a')?.click();
    else if (e.key === 'Escape') an();
  });

  rong = khung.clientWidth;
  if (rong) ve();
  // Bề rộng 0 là lúc trang đang ẩn, bỏ qua để giữ hình cũ
  new ResizeObserver(([x]) => { const r = Math.floor(x.contentRect.width); if (r && r !== rong) { rong = r; ve(); } }).observe(khung);
  // Tờ A4 hẹp hơn màn hình: vẽ lại đúng cỡ giấy rồi trả về như cũ, chữ mới không bị thu nhỏ theo hình
  const khiIn = (e) => {
    if (!khung.isConnected) { removeEventListener('beforeprint', khiIn); removeEventListener('afterprint', khiIn); return; }
    const cu = rong;
    an();
    if (e.type === 'beforeprint') { rong = 716; ve(120); rong = cu; } else ve();
  };
  addEventListener('beforeprint', khiIn);
  addEventListener('afterprint', khiIn);
}
