// Mảnh ghép chung của các mục: bảng số, danh sách có vạch so sánh, chờ dữ liệu, chữ tăng giảm.
import { sach } from '../chung/chu.js';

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

/**
 * Bảng có dạng riêng cho điện thoại: mỗi dòng thành một khối, ô nào cũng kèm tên cột. role giữ cho trình đọc màn hình vẫn hiểu là bảng.
 * cot: [{ ten, so (căn phải), lop }]. hang: mỗi dòng là mảng HTML, có thể kèm .thuocTinh cho thẻ tr; dòng là chuỗi thì thành tiêu đề của các dòng sau nó.
 */
export function bang({ lop = '', nhan, cot, hang }) {
  const lopCot = (x) => { const l = [x.so && 'so', x.lop].filter(Boolean).join(' '); return l && ` class="${l}"`; };
  const dong = (h) => (typeof h === 'string' ? `<tr role="row" class="nhom"><th role="rowheader" scope="colgroup" colspan="${cot.length}">${h}</th></tr>` : `<tr role="row"${h.thuocTinh ? ` ${h.thuocTinh}` : ''}>${h.map((x, j) => (j ? `<td role="cell"${lopCot(cot[j])} data-nhan="${cot[j].ten}">${x}</td>` : `<th scope="row" role="rowheader"${lopCot(cot[j])}>${x}</th>`)).join('')}</tr>`);
  return `<table class="tc-bang ${lop}" role="table"><caption class="an-chu">${nhan}</caption>
    <thead role="rowgroup"><tr role="row">${cot.map((x) => `<th scope="col" role="columnheader"${lopCot(x)}>${x.ten}</th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${hang.map(dong).join('')}</tbody></table>`;
}

/** Danh sách xếp hạng: tên, vạch dài theo số, rồi chữ ghi số. ds: [{ ten, so, chu }]. */
export function vach(ds, { nhan }) {
  const max = Math.max(...ds.map((x) => x.so), 1);
  return `<table class="tc-vach"><caption class="an-chu">${nhan}</caption><tbody>${ds.map((x) => `<tr><th scope="row">${sach(x.ten)}</th>
    <td class="v" aria-hidden="true">${x.so > 0 ? `<i style="width:${((x.so / max) * 100).toFixed(2)}%"></i>` : ''}</td><td class="so">${x.chu}</td></tr>`).join('')}</tbody></table>`;
}
