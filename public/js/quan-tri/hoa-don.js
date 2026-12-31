// Khách không cần tài khoản và hộp thư gửi hóa đơn, một phần của Cài đặt.
// Mật khẩu hộp thư chỉ gửi lên một chiều: máy chủ không bao giờ trả lại, nên ô mật khẩu luôn trống và để trống là giữ cái cũ.
import { $, bao, goi, khiGui, oNhap } from '../chung/noi-bo.js';
import { sach, soGon } from '../chung/chu.js';
import { cho } from './bang.js';
import { congTac, lam } from './muc-chung.js';

let f = null; // biểu mẫu hộp thư đang mở
export const roi = () => (f?.isConnected && (f.elements.matKhau.value || f.elements.email.value.trim() !== f.dataset.cu) ? 'Hộp thư gửi hóa đơn chưa được lưu.' : '');

const NUT_THU = '<button type="button" class="nut nut-vien" data-thu>Gửi thư thử</button>';
const trangThai = (t) => (!t.bat ? '<span class="tt huy">Chưa bật</span>' : t.loi ? '<span class="tt khong_nhan">Đang lỗi</span>' : '<span class="tt xong">Đang gửi</span>');
const cauTinh = (t) => (!t.bat ? 'Chưa điền hộp thư thì khách vẫn đặt được và xem phiếu trên web, chỉ không có thư gửi về.'
  : t.loi ? `${sach(t.loi)}${t.cho ? ` Còn ${soGon(t.cho)} hóa đơn đang chờ gửi.` : ''}` : t.cho ? `Còn ${soGon(t.cho)} hóa đơn đang chờ gửi.` : 'Hóa đơn nào cũng đã gửi.');

export const mo = (o, c) => cho(o, c, () => Promise.all([goi('GET', '/api/qt/gui-thu'), goi('GET', '/api/qt/cai-dat')]), ([dau, { caiDat: cd }]) => {
  let t = dau;
  o.innerHTML = `<div class="cd-hai"><section class="tam"><div class="tam-dau"><h2>Hộp thư gửi hóa đơn</h2><span data-tt></span></div><p class="nhac" data-tinh role="status"></p>
      ${t.tuBien ? `<p>Đang gửi bằng <b>${sach(t.email)}</b>, lấy theo biến môi trường SMTP_USER trên máy chủ nên không sửa ở đây.</p><div class="hang-nut">${NUT_THU}</div>`
    : `<form autocomplete="off">${oNhap('email', 'Địa chỉ Gmail', t.email, 'type="email" inputmode="email" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="120" placeholder="cangtin@gmail.com"')}
        ${oNhap('matKhau', 'Mật khẩu ứng dụng', '', 'type="password" autocomplete="new-password" maxlength="200"', 'Không phải mật khẩu Gmail. Vào <a class="lk" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">trang mật khẩu ứng dụng của Google</a>, tạo một cái tên Khay Xanh rồi dán 16 chữ vào đây. Hộp thư phải bật xác minh hai bước trước.')}
        <div class="hang-nut"><button type="submit" class="nut">Lưu</button>${NUT_THU}</div></form>`}</section>
    <section class="tam"><div class="tam-dau"><h2>Chế độ khách</h2>${congTac('choKhach', cd.choKhach, 'Cho đặt không cần tài khoản', 'Đang cho', 'Đang tắt')}</div>
      <p class="nhac">Khách chỉ nhập email là chọn món và đặt được. Tắt đi thì ai cũng phải đăng nhập mới đặt cơm được.</p></section></div>`;
  f = $('form', o);
  const ve = () => {
    $('[data-tt]', o).innerHTML = trangThai(t);
    $('[data-tinh]', o).innerHTML = cauTinh(t);
    $('[data-thu]', o).hidden = !t.bat;
    if (!f) return;
    f.dataset.cu = t.email;
    f.elements.email.value = t.email;
    f.elements.matKhau.value = '';
    f.elements.matKhau.placeholder = t.bat ? 'Đã lưu, để trống là giữ nguyên' : '';
  };
  ve();
  if (f) khiGui(f, async (d) => {
    t = await goi('PUT', '/api/qt/gui-thu', d);
    ve();
    bao(t.bat ? 'Đã lưu hộp thư. Bấm Gửi thư thử để biết chắc là chạy.' : 'Đã tắt gửi hóa đơn qua email.');
  });
  $('[data-thu]', o).onclick = (e) => lam(e.currentTarget, async () => {
    try { bao(`Đã gửi thư thử về ${(await goi('POST', '/api/qt/gui-thu/thu', {})).den}.`); } finally {
      const nay = await goi('GET', '/api/qt/gui-thu').catch(() => null);
      if (nay && c.con()) { t = nay; $('[data-tt]', o).innerHTML = trangThai(t); $('[data-tinh]', o).innerHTML = cauTinh(t); }
    }
  });
  o.querySelector('[name=choKhach]').addEventListener('change', async (e) => {
    const i = e.target;
    const duoc = await lam(i, async () => {
      cd.choKhach = (await goi('PATCH', '/api/qt/cai-dat', { choKhach: i.checked })).caiDat.choKhach;
      bao(cd.choKhach ? 'Khách đặt được mà không cần tài khoản.' : 'Từ giờ phải đăng nhập mới đặt cơm được.');
    });
    if (!duoc) i.checked = cd.choKhach;
    i.focus({ preventScroll: true });
  });
});
