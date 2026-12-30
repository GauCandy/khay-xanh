// Trang tài khoản trên điện thoại: tên ở trên, các việc xếp thành hàng cao dễ bấm, đăng xuất ở cuối.
import { SDT_CANG_TIN, TOI } from '../cang-tin/du-lieu.js';
import { sach } from '../cang-tin/kho.js';
import { layDs, soCho } from '../cang-tin/don.js';
import { datTrangTaiKhoan } from '../cang-tin/tai-khoan.js';

const hang = (den, chu, phu = '') => `<li><a href="${den}">${chu}${phu && `<span>${phu}</span>`}</a></li>`;
const soDon = () => (soCho() ? `${soCho()} đơn đang chờ` : layDs()?.length ? `${layDs().length} đơn` : '');
datTrangTaiKhoan({
  them: soDon,
  html: (t) => `${t.nhac}
    <section class="toi-the" aria-label="Thông tin của bạn"><h2>${t.ten}</h2>${t.vai && `<p>${t.vai}</p>`}${t.tin}<button type="button" class="nut nut-vien" id="nut-sua">Sửa thông tin</button></section>
    <ul class="hang">${hang('#/don', 'Đơn của tôi', soDon())}${hang('#/doi-mat-khau', t.nutMatKhau)}${SDT_CANG_TIN ? hang(`tel:${sach(SDT_CANG_TIN.replace(/[^\d+]/g, ''))}`, 'Gọi căng tin', sach(SDT_CANG_TIN)) : ''}${TOI.vaiTro === 'nguoi_dung' ? '' : hang('/nhan-vien/', 'Trang nhân viên')}${TOI.vaiTro === 'quan_tri' ? hang('/quan-tri/', 'Trang quản trị') : ''}</ul>
    <p class="nhac">${t.cachVao}</p>
    <button type="button" class="nut nut-vien" data-viec="dang-xuat">Đăng xuất</button>`,
  khungSua: (form) => form,
});
