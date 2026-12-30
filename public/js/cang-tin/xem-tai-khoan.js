// Trang tài khoản trên máy tính: thẻ thông tin bên trái, đơn gần đây và mật khẩu bên phải.
import { datTrangTaiKhoan } from './tai-khoan.js';
import { ganDay } from './xem-don.js';

const ben = ({ cachVao, nutMatKhau }) => `<div class="tk-ben"><section><h2>Đơn gần đây</h2>${ganDay()}</section>
    <section class="tk-vao"><h2>Mật khẩu và đăng xuất</h2><p>${cachVao}</p>
      <div class="don-viec"><a class="nut nut-vien" href="#/doi-mat-khau">${nutMatKhau}</a><button type="button" class="lk" data-viec="dang-xuat">Đăng xuất</button></div></section></div>`;
datTrangTaiKhoan({
  them: ganDay,
  html: (t) => `${t.nhac}<div class="tk"><section class="phieu the" aria-label="Thông tin của bạn"><h2>${t.ten}</h2>${t.vai && `<p>${t.vai}</p>`}
    ${t.tin}<button type="button" class="nut" id="nut-sua">Sửa thông tin</button></section>${ben(t)}</div>`,
  khungSua: (form) => `<div class="tk tk-rong">${form}</div>`,
});
