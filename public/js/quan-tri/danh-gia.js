// Đánh giá: điểm trung bình, mỗi mức sao bao nhiêu lượt, và từng lời nhắn của người đặt.
import { $, $$, bao, goi, hetPhien } from '../chung/noi-bo.js';
import { buoiNgay, sach, soGon } from '../chung/chu.js';
import { cho, thay } from './bang.js';
import { moDon } from './don-chi-tiet.js';
import { ganPhanTrang, phanTrang, thuongDau } from './muc-chung.js';

const TOI_DA_TRANG = 10; // máy chủ trả 50 đánh giá mỗi lượt; lấy nhiều nhất 500 đánh giá mới nhất để tính
const MOI_TRANG = 20;
const SAO = '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="m10 1.8 2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8L6 11.8l-4.3-4 5.8-.7z"/></svg>';
const CAC_LOC = [[0, 'Tất cả'], [5, '5 sao'], [4, '4 sao'], [3, '3 sao trở xuống']]; // từ 3 sao trở xuống là lời cần để ý, tô cam
const MOT_LE = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

const veLoc = (loc) => `<div class="chon" role="radiogroup" aria-label="Số sao">${CAC_LOC.map(([k, t]) => `<label><input type="radio" id="sao-${k}" name="sao" value="${k || ''}"${k === loc ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
function veDiem(ds) {
  const dem = [5, 4, 3, 2, 1].map((sao) => [sao, ds.filter((d) => d.sao === sao).length]);
  const max = Math.max(...dem.map(([, n]) => n));
  return `<section class="tam" aria-label="Điểm"><dl class="so-ds"><div class="to"><dt>Điểm trung bình</dt><dd>${MOT_LE.format(ds.reduce((t, d) => t + d.sao, 0) / ds.length)} <small>trên 5</small></dd></div></dl>
    <ul class="dg-muc">${dem.map(([sao, n]) => `<li${n ? '' : ' class="trong"'}><span>${sao}</span>${SAO}<i><u${sao > 3 ? '' : ' class="thap"'} style="width:${((n / max) * 100).toFixed(1)}%"></u></i><span>${n ? soGon(n) : ''}</span></li>`).join('')}</ul></section>`;
}
/** Lời nhắn đứng trước, ai chỉ chấm sao thì xếp xuống dưới. Cả khối là liên kết mở phiếu. Lời đang đưa ra trang chủ thì có thêm nút ẩn. */
function veDs(ds, trangChu) {
  const nutAn = (d) => (d.an ? `<p class="dg-an">Đã ẩn khỏi trang chủ <button type="button" class="lk" id="an-${d.donId}" data-an="${d.donId}">Hiện lại</button></p>` : trangChu.has(d.donId) ? `<p class="dg-an"><button type="button" class="lk" id="an-${d.donId}" data-an="${d.donId}" data-sang="1">Ẩn khỏi trang chủ</button></p>` : '');
  const dong = (d) => `<li><a href="#/don?tu=${d.ngay}&amp;den=${d.ngay}&amp;ca=${d.ca}&amp;tim=${d.so}" data-don="${d.donId}"><span class="dg-sao${d.sao > 3 ? '' : ' thap'}" role="img" aria-label="${d.sao} sao">${d.sao}${SAO}</span>
    <span>${d.loi ? `<q>${sach(d.loi)}</q>` : ''}<small>${sach(d.ten)}, ${thuongDau(buoiNgay(d))}</small></span></a>${nutAn(d)}</li>`;
  const khong = ds.findIndex((d) => !d.loi);
  return `<ul class="dg-ds">${ds.map((d, i) => `${i === khong ? '<li class="dg-nhom">Chỉ chấm sao</li>' : ''}${dong(d)}`).join('')}</ul>`;
}

export async function ve(o, c) {
  if (!$('[data-dg]', o)) { o.innerHTML = '<div data-dg><p class="dang-tai">Đang tải…</p></div>'; c.dau('\u00a0'); }
  const than = $('[data-dg]', o);
  await cho(than, c, async () => {
    const dau = await goi('GET', '/api/qt/danh-gia');
    const them = await Promise.all(Array.from({ length: Math.min(TOI_DA_TRANG, dau.soTrang) - 1 }, (_, i) => goi('GET', `/api/qt/danh-gia?trang=${i + 2}`)));
    return { ds: [dau, ...them].flatMap((t) => t.danhGia), tong: dau.tong, trangChu: new Set(dau.trangChu) };
  }, ({ ds, tong, trangChu }) => {
    if (!ds.length) { than.innerHTML = '<div class="tam rong"><p>Chưa có đánh giá nào. Người đặt chấm sao được sau khi đơn đã giao.</p></div>'; return; }
    c.dau(tong > ds.length ? `${soGon(ds.length)} đánh giá mới nhất trong ${soGon(tong)}` : `${soGon(tong)} đánh giá`);
    const [loc, tenLoc] = CAC_LOC.find(([k]) => k === Number(c.tim.get('sao'))) ?? CAC_LOC[0];
    const hop = ds.filter((d) => !loc || d.sao === loc || (loc === 3 && d.sao < 3)).sort((a, b) => Boolean(b.loi) - Boolean(a.loi) || (loc === 3 && a.sao - b.sao));
    const soTrang = Math.max(1, Math.ceil(hop.length / MOI_TRANG));
    const trang = Math.min(soTrang, Math.max(1, Number(c.tim.get('trang')) || 1));
    thay(than, `<div class="dg">${veDiem(ds)}<div><section class="tam"><div class="tam-dau"><h2>Khách nói gì</h2>${veLoc(loc)}</div>
      ${hop.length ? veDs(hop.slice((trang - 1) * MOI_TRANG, trang * MOI_TRANG), trangChu) : `<p class="nhac">Chưa ai chấm ${tenLoc}.</p>`}</section>${phanTrang(trang, soTrang)}</div></div>`);
    ganPhanTrang(than, c);
    // Mở ngay phiếu tại chỗ; bấm chuột giữa hay mở thẻ mới thì theo liên kết sang mục Đơn hàng
    for (const a of $$('[data-don]', than)) a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      moDon(a.dataset.don, () => { if (c.con()) c.doiTim({}); });
    });
    for (const b of $$('[data-an]', than)) b.addEventListener('click', async () => {
      const an = Boolean(b.dataset.sang);
      b.disabled = true;
      try { await goi('PATCH', `/api/qt/danh-gia/${b.dataset.an}`, { an }); } catch (e) { b.disabled = false; if (!hetPhien(e)) bao(e.message, 'loi'); return; }
      bao(an ? 'Đã ẩn lời này khỏi trang chủ. Số sao vẫn tính.' : 'Lời này lại hiện ở trang chủ.');
      if (c.con()) c.doiTim({});
    });
    for (const n of $$('[name=sao]', than)) n.addEventListener('change', () => c.doiTim({ sao: n.value, trang: '' }));
  });
}
