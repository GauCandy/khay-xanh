// Mảnh giao diện dùng lại ở nhiều màn: ảnh món, hàng món, nút thêm.
import { DISH_BY_ID, money, qtyOfDish } from '../../js/store.js';
import { hinh } from './bieu-tuong.js';

export const laNuoc = (dish) => dish.cat === 'uong';

/** co: bề ngang hiển thị (px), quyết định dùng ảnh cỡ nào. */
const nguonAnh = (dish, co) => (co <= 100 ? dish.imageNho : co <= 300 ? dish.image : dish.imageLon);
export const anhMon = (dish, co, { lop = '', gap = false } = {}) => `<img class="${lop}" src="../${nguonAnh(dish, co)}" alt="" width="${co}" height="${co}"${gap ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async" draggable="false">`;

/** Rút mô tả còn vài ý đầu, cắt theo dấu phẩy để câu không bị đứt giữa chừng. */
export function moTaNgan(desc, toiDa = 34) {
  const y = desc.replace(/\.$/, '').split(/[,.]\s/);
  let kq = y[0];
  for (const them of y.slice(1)) {
    if (kq.length + them.length + 2 > toiDa) break;
    kq += `, ${them}`;
  }
  return kq;
}

/** Dấu cay, chay đặt cạnh tên món. */
export function dauMon(dish) {
  const kq = [];
  if (dish.tags.includes('chay')) kq.push(`<span class="dau dau-chay">${hinh('la', 16)}Chay</span>`);
  if (dish.tags.includes('cay')) kq.push(`<span class="dau dau-cay">${hinh('ot', 16)}Cay</span>`);
  return kq.join('');
}

/**
 * Nút thêm, tự nở thành bộ đếm khi món đã có trong khay.
 * Nút + luôn là một phần tử duy nhất nên bấm liên tục không mất vị trí con trỏ.
 */
export function nutMon(dish, { chu = false } = {}) {
  const so = qtyOfDish(dish.id);
  return `<div class="chinh${chu ? ' chinh-chu' : ''}${so ? ' co' : ''}" data-chinh="${dish.id}">
    <button type="button" class="bot" data-bot="${dish.id}" aria-label="Bớt một phần ${dish.name}">${hinh('tru', 22)}</button>
    <span class="so" aria-hidden="true">${so}</span>
    <button type="button" class="cong" data-them="${dish.id}" aria-label="Thêm ${dish.name} vào khay">${hinh('cong', 22)}${chu ? '<span class="cong-chu">Thêm</span>' : ''}</button>
  </div>`;
}

export function capNhatNutMon() {
  for (const el of document.querySelectorAll('[data-chinh]')) {
    const so = qtyOfDish(el.dataset.chinh);
    // Nút bớt sắp ẩn mà đang giữ con trỏ thì chuyển con trỏ sang nút thêm
    if (!so && el.querySelector('.bot') === document.activeElement) el.querySelector('.cong').focus({ preventScroll: true });
    el.classList.toggle('co', so > 0);
    el.querySelector('.so').textContent = so;
  }
}

/** Hàng món trong thực đơn và kết quả tìm. */
export const hangMon = (dish) => `<li class="hang-mon" data-the>
  <div class="hang-anh">${anhMon(dish, 96)}</div>
  <div class="hang-chu">
    <h3><a href="#/mon/${dish.id}">${dish.name}</a></h3>
    <p class="hang-ta">${moTaNgan(dish.desc)}</p>
    <div class="hang-duoi"><p class="gia">${money(dish.price)}</p>${dauMon(dish)}</div>
  </div>
  ${nutMon(dish)}
</li>`;

/** Ô đồ uống: ly đứng cao nên xếp hai cột. */
export const oNuoc = (dish) => `<li class="o-nuoc" data-the>
  <div class="o-nuoc-anh">${anhMon(dish, 150)}</div>
  <h3><a href="#/mon/${dish.id}">${dish.name}</a></h3>
  <p class="gia">${money(dish.price)}</p>
  ${nutMon(dish)}
</li>`;

/** Chồng ảnh nhỏ của một đơn. */
export const chongAnh = (lines, toiDa = 3) => `<span class="chong">${lines.slice(0, toiDa).map((l) => {
  const dish = DISH_BY_ID.get(l.dishId);
  return dish ? `<span>${anhMon(dish, 48)}</span>` : '';
}).join('')}</span>`;

/** "Phở bò tái, Trà đá và 2 món nữa" */
export function tenCacMon(lines, toiDa = 2) {
  const ten = lines.map((l) => {
    const n = DISH_BY_ID.get(l.dishId)?.name ?? 'Món đã ngừng bán';
    return l.qty > 1 ? `${l.qty} ${n}` : n;
  });
  if (ten.length <= toiDa) return ten.join(', ');
  return `${ten.slice(0, toiDa).join(', ')} và ${ten.length - toiDa} món nữa`;
}

export const gioPhut = (ms) => new Date(ms).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
export function ngayGio(ms) {
  const d = new Date(ms);
  const homNay = d.toDateString() === new Date().toDateString();
  return homNay ? `Hôm nay lúc ${gioPhut(ms)}` : `${d.getDate()}/${d.getMonth() + 1} lúc ${gioPhut(ms)}`;
}

/** 95 -> "1 giờ 35 phút" */
export function khoang(phut) {
  const h = Math.floor(phut / 60);
  const m = phut % 60;
  return [h && `${h} giờ`, (m || !h) && `${m} phút`].filter(Boolean).join(' ');
}
