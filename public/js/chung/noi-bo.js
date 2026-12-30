// Khung chung của trang Nhân viên và trang Quản trị: chặn cửa bằng đăng nhập, đầu trang, báo ngắn, hộp hỏi, lỗi từng ô.
import './bam-dup.js';
import { goi, LoiGoi } from './goi.js';
import { sach, VAI_TRO } from './chu.js';

export { goi, LoiGoi };
export const $ = (bo, trong = document) => trong.querySelector(bo);
export const $$ = (bo, trong = document) => [...trong.querySelectorAll(bo)];

// ---------- Báo ngắn ----------
let hen;
/** Dòng báo ở chân màn hình, đang mở hộp thì ở đầu màn hình, tự ẩn sau vài giây. kieu: '' hoặc 'loi'. */
export function bao(chu, kieu = '') {
  let o = $('#bao-ngan');
  if (!o) { o = document.createElement('div'); o.id = 'bao-ngan'; o.className = 'bao-ngan'; o.setAttribute('role', 'status'); }
  (document.querySelector('dialog[open]') ?? document.body).append(o); // hộp hỏi đang mở thì che mất những gì nằm ngoài nó
  o.className = `bao-ngan ${kieu}`;
  o.textContent = chu;
  o.hidden = false;
  clearTimeout(hen);
  hen = setTimeout(() => { o.hidden = true; }, kieu === 'loi' ? 7000 : 3500);
}

// ---------- Biểu mẫu ----------
/** Một ô nhập có nhãn và chỗ hiện lỗi. ten phải trùng tên trường máy chủ trả về trong cacLoi. */
export const oNhap = (ten, nhan, giaTri = '', thuocTinh = 'type="text"', nhac = '') => `<div class="o" data-o="${ten}"><label for="o-${ten}">${nhan}</label>
  <input id="o-${ten}" name="${ten}" value="${sach(giaTri)}" ${thuocTinh} aria-describedby="loi-${ten}">${nhac ? `<p class="nhac">${nhac}</p>` : ''}<p class="loi" id="loi-${ten}" hidden></p></div>`;
export const oChon = (ten, nhan, giaTri, cac, nhac = '') => `<div class="o" data-o="${ten}"><label for="o-${ten}">${nhan}</label>
  <select id="o-${ten}" name="${ten}" aria-describedby="loi-${ten}">${Object.entries(cac).map(([v, t]) => `<option value="${v}"${v === String(giaTri ?? '') ? ' selected' : ''}>${sach(t)}</option>`).join('')}</select>${nhac ? `<p class="nhac">${nhac}</p>` : ''}<p class="loi" id="loi-${ten}" hidden></p></div>`;

export function xoaLoi(f) {
  for (const p of $$('.loi', f)) { p.hidden = true; p.textContent = ''; }
  for (const i of $$('[aria-invalid]', f)) i.removeAttribute('aria-invalid');
}
/** Hiện lỗi máy chủ trả về vào đúng ô; ô nào không có trong biểu mẫu thì báo ở chân màn hình. */
export function hienLoi(f, e) {
  if (!(e instanceof LoiGoi)) { console.error(e); bao('Có trục trặc trên trang. Tải lại rồi thử lại.', 'loi'); return; }
  let dau = null;
  let sot = '';
  for (const [ten, chu] of Object.entries(e.cacLoi)) {
    const p = f && $(`[id="loi-${CSS.escape(ten)}"]`, f);
    if (!p || p.parentElement.closest('[hidden]')) { sot ||= chu; continue; } // ô đang ẩn thì ghi vào đó không ai thấy
    p.textContent = chu;
    p.hidden = false;
    const o = $(`[name="${CSS.escape(ten)}"]`, f);
    o?.setAttribute('aria-invalid', 'true');
    dau ??= o;
  }
  dau?.focus();
  if (!dau || sot) bao(sot || e.message, 'loi');
}
/** Gắn việc gửi cho một biểu mẫu: khóa nút trong lúc gửi, tự hiện lỗi. viec(duLieu) nhận FormData đã đổi thành đối tượng. */
export function khiGui(f, viec) {
  f.noValidate = true;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nut = e.submitter ?? $('[type=submit]', f);
    if (nut?.disabled) return;
    xoaLoi(f);
    if (nut) nut.disabled = true;
    try { await viec(Object.fromEntries(new FormData(f)), e.submitter); } catch (loi) { hienLoi(f, loi); } finally { if (nut) nut.disabled = false; }
  });
}

// ---------- Hộp ----------
/** Mở hộp có tiêu đề và nội dung HTML. Trả về thẻ dialog; đóng bằng .close(). Bấm Esc, dấu X hay ra ngoài đều đóng. */
export function moHop(tieuDe, trong, lop = '') {
  const d = document.createElement('dialog');
  d.className = `hop ${lop}`;
  d.setAttribute('aria-labelledby', 'hop-ten');
  d.innerHTML = `<div class="hop-dau"><h2 id="hop-ten">${sach(tieuDe)}</h2><button type="button" class="hop-dong" data-dong aria-label="Đóng cửa sổ"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="hop-than">${trong}</div>`;
  let tuNgoai = false; // bôi chữ trong ô rồi thả chuột ngoài hộp thì không phải bấm ra ngoài
  const dangDien = () => $$('input, textarea', d).some((i) => (['checkbox', 'radio'].includes(i.type) ? i.checked !== i.defaultChecked : i.value !== i.defaultValue)); // lỡ tay bấm ra ngoài không được làm mất chữ
  d.addEventListener('pointerdown', (e) => { tuNgoai = e.target === d; });
  d.addEventListener('click', (e) => { if ((e.target === d && tuNgoai && !dangDien()) || e.target.closest('[data-dong]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.ariaLabelledByElements = [$('h2', d)]; // hộp hỏi mở chồng lên hộp khác thì hai hộp trùng mã hop-ten, nên chỉ thẳng vào tiêu đề của nó
  d.showModal();
  return d;
}
/** Hỏi trước khi làm việc khó lấy lại. Trả về true nếu bấm đồng ý. */
export const hoi = (tieuDe, chu, nutDongY) => new Promise((xong) => {
  const d = moHop(tieuDe, `<p>${sach(chu)}</p><div class="hang-nut"><button type="button" class="nut" data-dong-y>${sach(nutDongY)}</button><button type="button" class="nut nut-vien" data-dong>Thôi</button></div>`, 'hop-nho');
  // Trả lời ngay khi bấm: sự kiện close chờ tới lần vẽ sau, thẻ trình duyệt đang ẩn thì việc vừa đồng ý bị treo
  $('[data-dong-y]', d).addEventListener('click', () => { xong(true); d.close(); });
  d.addEventListener('close', () => xong(false));
});

// ---------- Cửa vào ----------
const veDangNhap = (canVai) => `<main class="cua"><form class="cua-form" id="f-vao">
  <a class="cua-hieu" href="/" title="Về trang đặt cơm"><img src="/img/khay-xanh.svg" alt="" width="40" height="40">Khay Xanh</a>
  <h1>${canVai === 'quan_tri' ? 'Quản trị' : 'Nhân viên'}</h1>
  ${oNhap('email', 'Tên đăng nhập hoặc email', '', 'type="text" autocomplete="username" autocapitalize="none" spellcheck="false" autofocus')}
  ${oNhap('matKhau', 'Mật khẩu', '', 'type="password" autocomplete="current-password"')}
  <button class="nut" type="submit">Đăng nhập</button><a class="lk" href="/">Về trang đặt cơm</a></form></main>`;
const veDoiMk = `<main class="cua"><form class="cua-form" id="f-mk"><a class="cua-hieu" href="/" title="Về trang đặt cơm"><img src="/img/khay-xanh.svg" alt="" width="40" height="40">Khay Xanh</a>
  <h1>Đặt mật khẩu mới</h1><p>Bạn đang dùng mật khẩu tạm. Đặt mật khẩu riêng rồi mới vào làm việc được.</p>
  ${oNhap('cu', 'Mật khẩu tạm', '', 'type="password" autocomplete="current-password" autofocus')}
  ${oNhap('moi', 'Mật khẩu mới, ít nhất 8 ký tự', '', 'type="password" autocomplete="new-password"')}
  <button class="nut" type="submit">Lưu mật khẩu</button></form></main>`;

/**
 * Chặn cửa rồi mới dựng trang. canVai: 'nhan_vien' (quản trị cũng vào được) hoặc 'quan_tri'. dung(toi) chạy khi đã đủ quyền.
 * Trang gọi vào đây một lần lúc mở. Phiên hết hạn giữa chừng thì gọi hetPhien().
 */
export async function vaoCua(canVai, dung) {
  let toi;
  try { ({ toi } = await goi('GET', '/api/toi')); } catch (e) {
    document.body.innerHTML = `<main class="cua"><div class="cua-form"><h1>Chưa mở được trang</h1><p>${sach(e.message)}</p><button class="nut" type="button" id="nut-lai">Thử lại</button></div></main>`;
    $('#nut-lai').addEventListener('click', () => location.reload());
    return;
  }
  if (!toi) {
    document.body.innerHTML = veDangNhap(canVai);
    khiGui($('#f-vao'), async (d) => {
      try { await goi('POST', '/api/dang-nhap', d); } catch (e) {
        // Sai mật khẩu, bị khoá hay thử quá nhiều lần đều ghi ngay dưới ô mật khẩu, chỗ người ta đang nhìn
        if (e.trangThai && !Object.keys(e.cacLoi).length) e.cacLoi = { matKhau: e.trangThai === 401 ? 'Tên đăng nhập hoặc mật khẩu chưa đúng.' : e.message };
        throw e;
      }
      location.reload();
    });
    return;
  }
  if (toi.phaiDoiMatKhau) {
    document.body.innerHTML = veDoiMk;
    khiGui($('#f-mk'), async (d) => { await goi('POST', '/api/toi/mat-khau', d); location.reload(); });
    return;
  }
  if (toi.vaiTro !== 'quan_tri' && toi.vaiTro !== canVai) {
    document.body.innerHTML = `<main class="cua"><div class="cua-form"><h1>Không vào được</h1><p>Tài khoản ${sach(toi.email)} là ${VAI_TRO[toi.vaiTro].toLowerCase()}, trang này dành cho ${VAI_TRO[canVai].toLowerCase()}.</p>
      <div class="hang-nut"><a class="nut" href="${toi.vaiTro === 'nhan_vien' ? '/nhan-vien/' : '/'}">${toi.vaiTro === 'nhan_vien' ? 'Tới trang Nhân viên' : 'Về trang đặt cơm'}</a><button type="button" class="nut nut-vien" data-dang-xuat>Đổi tài khoản</button></div></div></main>`;
    return;
  }
  dung(toi);
}
/** Gọi khi một lệnh trả về 401 hoặc 403 phai-doi-mat-khau: tải lại để hiện cửa đăng nhập. */
export const hetPhien = (e) => { if (e instanceof LoiGoi && (e.trangThai === 401 || e.ma === 'phai-doi-mat-khau')) { location.reload(); return true; } return false; };

document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-dang-xuat]')) return;
  try { await goi('POST', '/api/dang-xuat'); } catch { /* vẫn tải lại, còn phiên thì trang sẽ hiện tiếp */ }
  location.reload();
});

/** Hộp thông tin tài khoản đang dùng, có đổi mật khẩu. them: liên kết riêng của từng trang. */
export function hopTaiKhoan(toi, them = '') {
  const d = moHop('Tài khoản của tôi', `<div class="tk-dau"><p><b>${sach(toi.ten)}</b><br>${sach(toi.email)}, ${VAI_TRO[toi.vaiTro].toLowerCase()}</p>
    <button class="nut nut-vien" type="button" data-dang-xuat>Đăng xuất</button></div>${them}
    <form id="f-doi-mk"><h3>Đổi mật khẩu</h3>${oNhap('cu', 'Mật khẩu hiện tại', '', 'type="password" autocomplete="current-password"')}${oNhap('moi', 'Mật khẩu mới, ít nhất 8 ký tự', '', 'type="password" autocomplete="new-password"')}
    <div class="hang-nut"><button class="nut" type="submit">Lưu mật khẩu</button></div></form>`, 'hop-nho');
  khiGui($('#f-doi-mk', d), async (x) => { await goi('POST', '/api/toi/mat-khau', x); d.close(); bao('Đã đổi mật khẩu. Các máy khác đã bị đăng xuất.'); });
}
