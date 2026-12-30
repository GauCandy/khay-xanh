// Mảnh ghép chung của các mục về tiền: bảng số, danh sách có vạch so sánh, chờ dữ liệu, chữ tăng giảm.
import { sach, soGon, tien } from '../chung/chu.js';

/** Vẽ lại mà không làm mất ô đang chọn bằng bàn phím. Liên kết không có mã thì tìm lại theo địa chỉ. */
export function thay(o, html) {
  const { id, href } = o.contains(document.activeElement) ? document.activeElement : {};
  o.innerHTML = html;
  const lai = id ? document.getElementById(id) : href && [...o.querySelectorAll('a')].find((a) => a.href === href);
  lai?.focus({ preventScroll: true });
}

/**
 * Lấy dữ liệu cho phần o rồi gọi ve(dữ liệu). Trong lúc chờ, số cũ mờ đi chứ không biến mất; lỗi thì báo ngay tại chỗ, bộ lọc vẫn còn.
 * Hết phiên hoặc lỗi lập trình thì ném tiếp cho khung trang lo.
 */
export async function cho(o, c, lay, ve) {
  o.setAttribute('aria-busy', 'true');
  let kq;
  try {
    kq = await lay();
  } catch (e) {
    if (!c.con()) return;
    if (e.trangThai === undefined || e.trangThai === 401 || e.ma === 'phai-doi-mat-khau') throw e;
    o.removeAttribute('aria-busy');
    o.innerHTML = `<div class="tam rong" role="alert"><p>${sach(e.message)}</p><button type="button" class="nut" data-thu-lai>Thử lại</button></div>`;
    o.querySelector('[data-thu-lai]').addEventListener('click', () => c.doiTim({}));
    return;
  }
  if (!c.con()) return;
  o.removeAttribute('aria-busy');
  ve(kq);
}

/** Cắt danh sách sau dem dòng. Chỉ dư một hai dòng thì hiện luôn, khỏi bắt bấm. */
const catO = (ds, dem) => (dem && ds.length > dem + 2 ? dem : ds.length);
export const nutHet = (chu) => `<button type="button" class="lk tc-het" data-hien-het>${chu}</button>`;

/**
 * Bảng có dạng riêng cho điện thoại: mỗi dòng thành một khối, ô nào cũng kèm tên cột. role giữ cho trình đọc màn hình vẫn hiểu là bảng.
 * cot: [{ ten, so (căn phải), lop }]. hang: mỗi dòng là mảng HTML, có thể kèm .thuocTinh cho thẻ tr; dòng là chuỗi thì thành tiêu đề của các dòng sau nó.
 * dem: chỉ hiện ngần ấy dòng đầu, các dòng sau nằm sau nút ghi chữ het. Có dòng cộng (chan) thì nút nằm trên dòng đó, để không ai tưởng mấy dòng đang thấy cộng ra số ấy.
 */
export function bang({ lop = '', nhan, cot, hang, chan, dem = 0, het = '' }) {
  const lopCot = (x) => { const l = [x.so && 'so', x.lop].filter(Boolean).join(' '); return l && ` class="${l}"`; };
  const cat = catO(hang, dem);
  const an = (i) => (i >= cat ? ' hidden' : '');
  const dong = (h, i) => (typeof h === 'string' ? `<tr role="row" class="nhom"${an(i)}><th role="rowheader" scope="colgroup" colspan="${cot.length}">${h}</th></tr>` : `<tr role="row"${h.thuocTinh ? ` ${h.thuocTinh}` : ''}${an(i)}>${h.map((x, j) => (j ? `<td role="cell"${lopCot(cot[j])} data-nhan="${cot[j].ten}">${x}</td>` : `<th scope="row" role="rowheader"${lopCot(cot[j])}>${x}</th>`)).join('')}</tr>`);
  const nut = cat < hang.length ? nutHet(het) : '';
  return `<table class="tc-bang ${lop}" role="table"><caption class="an-chu">${nhan}</caption>
    <thead role="rowgroup"><tr role="row">${cot.map((x) => `<th scope="col" role="columnheader"${lopCot(x)}>${x.ten}</th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${hang.map(dong).join('')}${nut && chan ? `<tr role="row" class="tc-con"><td role="cell" colspan="${cot.length}">${nut}</td></tr>` : ''}</tbody>${chan ? `<tfoot role="rowgroup">${dong(chan, -1)}</tfoot>` : ''}</table>${chan ? '' : nut}`;
}

/** Hai nút tải và in, đứng cùng một chỗ ở cả ba mục Tiền. */
export const nutTaiIn = (tep, tim) => `<a class="nut nut-vien" href="/api/qt/${tep}.csv?${sach(new URLSearchParams(tim))}" download>Tải Excel</a><button type="button" class="nut nut-vien" data-in>In</button>`;

const PT = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
export const phanTram = (n, tong) => (tong ? `${PT.format((n / tong) * 100)}%` : '0%');

export const CHU_GIAI_BUOI = '<p class="tc-chu-giai"><span><i class="trua"></i>Buổi trưa</span><span><i class="toi"></i>Buổi tối</span></p>';

/**
 * Danh sách xếp hạng: tên, vạch dài theo số, rồi số. ds: [{ ten, phu, so, toi, chu, href, dang }]; toi là phần của buổi tối trong so thì vạch chia hai màu, chu là chữ hiện thay cho số,
 * href biến tên thành liên kết, dang là dòng đang chọn. tong có thì kèm phần trăm. dem: chỉ hiện ngần ấy dòng đầu, các dòng sau nằm sau nút ghi "Xem cả 20 món" (loai là "món").
 */
export function vach(ds, { tong = 0, nhan, dem = 0, loai = 'dòng' }) {
  if (!ds.length) return '<p class="nhac">Chưa có gì trong khoảng này.</p>';
  const max = Math.max(...ds.map((x) => x.so), 1);
  const cat = catO(ds, dem);
  return `<table class="tc-vach"><caption class="an-chu">${nhan}</caption><tbody>${ds.map((x, i) => `<tr${i >= cat ? ' hidden' : ''}><th scope="row">${x.href ? `<a href="${sach(x.href)}"${x.dang ? ' aria-current="true"' : ''}>${sach(x.ten)}</a>` : sach(x.ten)}${x.phu ? ` <span>${sach(x.phu)}</span>` : ''}</th>
    <td class="v" aria-hidden="true">${x.so > 0 ? `<i style="width:${((x.so / max) * 100).toFixed(2)}%"${x.toi === undefined ? '></i>' : ` class="hai">${[['trua', x.so - x.toi], ['toi', x.toi]].map(([ca, so]) => (so > 0 ? `<b class="${ca}" style="flex-grow:${so}"></b>` : '')).join('')}</i>`}` : ''}</td><td class="so">${x.chu ?? tien(x.so)}</td>${tong ? `<td class="so pt">${phanTram(x.so, tong)}</td>` : ''}</tr>`).join('')}</tbody></table>${cat < ds.length ? nutHet(`Xem cả ${soGon(ds.length)} ${loai}`) : ''}`;
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-in]')) print();
  const b = e.target.closest('[data-hien-het]');
  if (!b) return;
  for (const h of (b.closest('table') ?? b.previousElementSibling).querySelectorAll('tr[hidden], li[hidden]')) h.hidden = false;
  (b.closest('tr') ?? b).remove();
});
