// Bộ đếm − 2 + của một món, dùng ở quầy, bảng phấn và phiếu cơm.
import { TOI_DA_COM } from './du-lieu.js';
import { conChon, giaLy, monCua, sach, soLuong, tien, vuongMon } from './kho.js';
import { $ } from './manh.js';

export const DAU = {
  cong: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  tru: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  tich: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};
/** Suất đã đủ loại món này: nút + mờ đi nhưng vẫn bấm được, để mời lên suất hay thêm khay. */
const daDu = (m) => (m.loai === 'com' ? soLuong(m.id) >= TOI_DA_COM : ['man', 'rau'].includes(m.loai) && conChon()[m.loai] <= 0);
/** Nhãn nút + cho máy đọc màn hình: "Thêm Trứng cút kho, đang có 1", "Thêm Trà Thái, 11.000đ", "Thêm Gà rán, suất đã đủ món mặn" */
const nhanThem = (m, ma, sl) => [`Thêm ${m.ten}`, m.loai === 'nuoc' && tien(giaLy(ma)), sl > 0 && `đang có ${sl}`, daDu(m) && (m.loai === 'com' ? 'nhiều nhất rồi' : `suất đã đủ ${m.loai === 'man' ? 'món mặn' : 'rau'}`)].filter(Boolean).join(', ');
/** Món hết thì chỉ bớt được, không thêm được. ma là mã ly nước có tuỳ chọn, khi đếm riêng từng loại ly trên phiếu. */
export const dem = (m, sl = soLuong(m.id), ma = m.id) => { const v = vuongMon(m); return `<div class="dem${sl ? ' co' : ''}${v ? ' het' : ''}${daDu(m) ? ' du' : ''}" data-dem="${ma}">
  <button type="button" data-bot="${ma}" aria-label="Bớt ${sach(m.ten)}"${sl ? '' : ' hidden'}>${DAU.tru}</button>
  <b${sl ? '' : ' hidden'}>${sl}</b>
  <button type="button" data-them="${ma}" aria-label="${sach(nhanThem(m, ma, sl))}"${v ? ' hidden' : ''}>${DAU.cong}</button><span class="dem-het"${v ? '' : ' hidden'}>Hết</span></div>`; };

/** Sửa số trên mọi bộ đếm trong vùng o mà không vẽ lại, để bấm liên tục không mất vị trí. */
export function capNhatDem(vung) {
  for (const o of vung.querySelectorAll('[data-dem]')) {
    const m = monCua(o.dataset.dem);
    const sl = soLuong(o.dataset.dem);
    const het = Boolean(vuongMon(m));
    const bot = o.querySelector('[data-bot]');
    const them = o.querySelector('[data-them]');
    const so = o.querySelector('b');
    if ((!sl && document.activeElement === bot) || (het && document.activeElement === them)) (het ? $('tieu-de') : them).focus({ preventScroll: true });
    o.classList.toggle('co', sl > 0);
    o.classList.toggle('het', het);
    o.classList.toggle('du', daDu(m));
    them.setAttribute('aria-label', nhanThem(m, o.dataset.dem, sl));
    bot.hidden = so.hidden = !sl;
    so.textContent = sl;
    them.hidden = het;
    o.querySelector('.dem-het').hidden = !het;
  }
}
