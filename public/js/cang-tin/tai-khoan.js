// Đăng nhập, đăng ký, bổ sung hồ sơ, đổi mật khẩu và phần chung của trang tài khoản. Cách bày trang tài khoản ở xem-tai-khoan.js (máy tính) và ../dien-thoai/toi.js.
import { goi } from '../chung/goi.js';
import { LOAI, VAI_TRO, sach } from '../chung/chu.js';
import { CHO_KHACH, CO_GUI_THU, KIEU_GIAO, SDT_CANG_TIN, TOI, datToi, hen, taiLai } from './du-lieu.js';
import { dienTheo, dongPhieu, donPhieu, layKho, luuThongTin, quenNguoi } from './kho.js';
import { layDs, nutTel, suaDon } from './don.js';
import { duocGoogle, quenGoogle, veNutGoogle } from './google.js';
import { $, bao, baoSauKhiChuyen, doc, hienLoi, hoi, khiGui, nutGui, oChon, oMatKhau, oNhap } from './manh.js';

/** Các trang vẽ trong tệp này. */
export const TRANG_VAO = ['dang-nhap', 'dang-ky', 'bo-sung', 'doi-mat-khau', 'tai-khoan'];
const gui = (...x) => hen(goi(...x), 20000);
/** Gọi khách bằng tên, còn tài khoản làm việc như "Quản trị", "Cô Hạnh" thì gọi cả cụm. */
export const tenGoi = (t = TOI) => (t.khach ? 'Khách' : t.vaiTro === 'nguoi_dung' && t.goi ? t.goi : t.ten || t.email);

// ---------- Đăng nhập xong thì về đâu ----------
const O_SAU = 'khay-xanh:ve-sau';
let sau = '';
export function nhoSau(duong) {
  sau = duong;
  try { sessionStorage.setItem(O_SAU, duong); } catch { /* bị chặn lưu thì chỉ nhớ trong lần mở này */ }
}
export function laySau() {
  if (!sau) try { sau = sessionStorage.getItem(O_SAU) ?? ''; } catch { /* như trên */ }
  return /^#\/(dat|don)(\/\d+)?$/.test(sau) ? sau : '#/';
}
/** Trang phải qua trước khi dùng tiếp, hoặc '' nếu không vướng gì. */
export const canQua = () => (TOI?.phaiDoiMatKhau ? '#/doi-mat-khau' : TOI?.vaiTro === 'nguoi_dung' && !TOI.loai && !TOI.khach ? '#/bo-sung' : '');
function diTiep() {
  const den = canQua() || laySau();
  if (den === laySau()) nhoSau('');
  if (location.hash === den) dispatchEvent(new HashChangeEvent('hashchange'));
  else location.replace(den);
}
async function vaoXong(toi) {
  daGo = {};
  datToi(toi);
  await taiLai(true); // nơi nhận lần trước và số đơn đã đặt của người này
  dienTheo(toi);
  if (!canQua()) baoSauKhiChuyen(toi.khach ? `Bạn chọn món được rồi. ${CO_GUI_THU ? 'Hóa đơn sẽ gửi về' : 'Email của bạn:'} ${toi.email}.` : `Chào ${tenGoi()}, bạn đã đăng nhập.`);
  diTiep();
}

/** Lỗi do phiên hay hồ sơ: đưa tới trang cần thiết rồi quay lại sau. Trả về true nếu đã lo xong. */
export function xuLyPhien(e, veDau = location.hash) {
  const den = e.trangThai === 401 ? '#/dang-nhap' : { 'phai-doi-mat-khau': '#/doi-mat-khau', 'thieu-ho-so': '#/bo-sung' }[e.ma];
  if (!den) return false;
  nhoSau(veDau);
  if (e.trangThai === 401) datToi(null);
  baoSauKhiChuyen(e.trangThai === 401 ? 'Phiên đăng nhập đã hết. Đăng nhập lại để làm tiếp, khay của bạn vẫn còn.' : e.message);
  location.hash = den;
  return true;
}

// ---------- Ô dùng chung ----------
const MA_SO = { sinh_vien: ['Mã sinh viên', 'Lớp', 'Ví dụ: CNTT 1'], giao_vien: ['Mã giáo viên', 'Khoa hoặc phòng ban', 'Ví dụ: Khoa Điện'] };
const KHONG_BUOC = ', không bắt buộc';
/** "quầy căng tin, tầng 1 nhà N05" */
const tenQuay = () => { const ten = KIEU_GIAO.find((k) => k.id === 'quay')?.diem[0]?.ten ?? 'quầy căng tin'; return ten.charAt(0).toLowerCase() + ten.slice(1); };
/** Nơi chỉ giao cho thầy cô, để nói rõ tài khoản giáo viên được thêm gì. */
const noiThayCo = () => KIEU_GIAO.flatMap((k) => k.diem).filter((d) => d.danhCho === 'giao_vien').map((d) => d.ten).join(', ');
const chuCho = () => `Trong lúc chờ, bạn vẫn đặt cơm được${noiThayCo() ? `, chỉ chưa giao tới ${sach(noiThayCo())}` : ''}.`;

const oLoai = (loai) => `<fieldset class="o-loai"><legend>Bạn là</legend>
  <div class="chon chon-doi">${Object.entries(LOAI).map(([id, ten]) => oChon('loai', id, id === loai, ten)).join('')}</div>
  <p class="loi" data-loi="loai" hidden></p><p class="nhac" id="nhac-loai" hidden></p></fieldset>`;
const oMa = (loai, t = {}) => oNhap('maSo', MA_SO[loai][0], 'type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20"', t.maSo);
const oMaSo = (loai, t = {}) => `<div class="hai-cot">${oMa(loai, t)}
  ${oNhap('donVi', MA_SO[loai][1] + KHONG_BUOC, `type="text" autocomplete="off" maxlength="60" placeholder="${MA_SO[loai][2]}"`, t.donVi)}</div>`;
/** Đổi nhãn mã số và lớp theo loại đang chọn. */
function theoLoai(f) {
  const dat = () => {
    const loai = f.elements.loai.value || 'sinh_vien';
    f.elements.maSo.labels[0].textContent = MA_SO[loai][0];
    const { donVi } = f.elements; // lúc đăng ký chưa hỏi lớp, điền sau ở trang tài khoản
    if (donVi) { donVi.labels[0].textContent = MA_SO[loai][1] + KHONG_BUOC; donVi.placeholder = MA_SO[loai][2]; }
    const nhac = f.querySelector('#nhac-loai');
    nhac.hidden = loai !== 'giao_vien' || (TOI?.loai === 'giao_vien' && TOI.duyet);
    nhac.textContent = nhac.hidden ? '' : `Căng tin sẽ xác nhận tài khoản giáo viên. ${chuCho()}`;
  };
  for (const o of f.elements.loai) o.addEventListener('change', () => { dat(); hienLoi(f, 'maSo', ''); });
  dat();
}

// ---------- Google ----------
/** Không dùng được Google ở đây thì ẩn cả cụm, khách không cần biết vì sao. */
const oGoogle = () => (!duocGoogle() ? '' : `<div class="vao-google"><div class="nut-google" id="nut-google"><p class="nhac">Đang tải nút đăng nhập Google</p></div>
  <p class="loi" id="loi-google" hidden></p></div><p class="hoac"><span>hoặc dùng mật khẩu</span></p>`);
async function dungGoogle() {
  const o = $('nut-google');
  if (!o) return;
  const loi = $('loi-google');
  const hong = (chu) => { loi.textContent = chu; loi.hidden = false; doc(chu); };
  try {
    await hen(veNutGoogle(o, vaoXong, hong), 12000);
    loi.hidden = true;
  } catch {
    for (const x of document.querySelectorAll('.vao-google, .hoac, .quen-google')) x.remove(); // không tải được thì còn đường email ngay dưới
  }
}

/** Đặt không cần tài khoản: chỉ một ô email, đứng trên cùng vì là cách nhanh nhất. Đang là khách rồi mà mở trang này tức là muốn đăng nhập, nên thôi mời. */
const oKhach = () => (!CHO_KHACH || TOI ? '' : `<section class="vao-khach" aria-labelledby="vao-khach-ten"><h2 id="vao-khach-ten">Đặt không cần tài khoản</h2>
  <form id="f-khach">${oNhap('email', CO_GUI_THU ? 'Email để nhận hóa đơn' : 'Email của bạn', 'type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" enterkeyhint="go" placeholder="ten@gmail.com"')}${nutGui('Tiếp tục')}</form></section>
  <p class="hoac"><span>hoặc đăng nhập</span></p>`);
const ganKhach = () => { if ($('f-khach')) khiGui($('f-khach'), async (d) => vaoXong((await gui('POST', '/api/khach', d)).toi)); };

// ---------- Từng trang ----------
let daGo = {}; // các ô đã gõ, trừ mật khẩu: qua lại giữa Đăng nhập và Đăng ký thì khỏi gõ lại
function giuChu(f) {
  for (const [ten, chu] of Object.entries(daGo)) if (f.elements[ten]) f.elements[ten].value = chu;
  f.addEventListener('input', ({ target: o }) => { if (o.name !== 'matKhau') daGo[o.name] = o.value; });
}

function khungVao(o, trong) {
  o.innerHTML = `<div class="vao-form">${trong}</div>`;
  return o.querySelector('form:not(#f-khach)');
}

const VE = {
  'dang-nhap': (o) => {
    const f = khungVao(o, `${oKhach()}${oGoogle()}<form>
      ${oNhap('email', 'Email hoặc tên đăng nhập', 'type="text" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="120" enterkeyhint="next"')}
      ${oMatKhau('matKhau', 'Mật khẩu', 'autocomplete="current-password" maxlength="200" enterkeyhint="go"')}
      ${nutGui('Đăng nhập')}</form>
      <p class="nhac">Quên mật khẩu? ${SDT_CANG_TIN ? `Gọi căng tin ${nutTel(SDT_CANG_TIN, sach(SDT_CANG_TIN), 'lk')}` : `Ra ${sach(tenQuay())},`} nhờ đặt lại.${duocGoogle() ? '<span class="quen-google"> Hoặc đăng nhập bằng Google cùng email đó.</span>' : ''}</p>
      <div class="vao-doi"><p>Chưa có tài khoản?</p><a class="nut nut-vien" href="#/dang-ky">Tạo tài khoản</a></div>`);
    giuChu(f);
    khiGui(f, async (d) => vaoXong((await gui('POST', '/api/dang-nhap', d)).toi));
    ganKhach();
    dungGoogle();
  },

  'dang-ky': (o) => {
    const k = layKho();
    const canSdt = laySau() === '#/dat'; // đang đặt dở thì hỏi số luôn, đừng để quay lại bấm Đặt cơm mới báo thiếu
    const nhacSdt = !canSdt ? 'Để trống cũng được, lúc đặt cơm sẽ hỏi.' : k.kieuId === 'quay' ? 'Căng tin gọi số này khi cần.' : 'Bạn ship gọi số này khi mang cơm tới.';
    const f = khungVao(o, `<form>${oLoai('sinh_vien')}
      ${oNhap('ten', 'Họ tên', 'type="text" autocomplete="name" maxlength="40"', k.ten)}
      ${oMa('sinh_vien')}
      ${oNhap('sdt', `Số điện thoại${canSdt ? '' : KHONG_BUOC}`, 'type="tel" inputmode="tel" autocomplete="tel" maxlength="16"', k.sdt, nhacSdt)}
      ${oNhap('email', 'Email', 'type="email" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="120"')}
      ${oMatKhau('matKhau', 'Mật khẩu', 'autocomplete="new-password" maxlength="200"', 'Ít nhất 8 ký tự.')}
      ${nutGui('Tạo tài khoản')}</form>
      <div class="vao-doi"><p>Đã có tài khoản${duocGoogle() ? ' hoặc muốn dùng Google' : ''}?</p><a class="nut nut-vien" href="#/dang-nhap">Đăng nhập</a></div>`);
    giuChu(f);
    theoLoai(f);
    khiGui(f, async (d) => vaoXong((await gui('POST', '/api/dang-ky', { ...d, canSdt })).toi));
  },

  'bo-sung': (o) => {
    const f = khungVao(o, `<form>${oLoai('sinh_vien')}${oMaSo('sinh_vien', TOI)}${nutGui('Lưu', '<button type="button" class="lk" id="nut-de-sau">Để sau</button>')}</form>`);
    theoLoai(f);
    $('nut-de-sau').addEventListener('click', () => { const den = laySau(); nhoSau(''); location.replace(den); });
    khiGui(f, async (d) => {
      try { datToi((await gui('PATCH', '/api/toi', d)).toi); } catch (e) { if (!xuLyPhien(e, laySau())) throw e; return; }
      baoSauKhiChuyen('Đã lưu. Giờ bạn đặt cơm được rồi.');
      diTiep();
    });
  },

  'doi-mat-khau': (o) => {
    const { phaiDoiMatKhau: phai, coMatKhau: co } = TOI;
    const f = khungVao(o, `<form>
      <input type="text" name="email" value="${sach(TOI.email)}" autocomplete="username" hidden>
      ${co ? oMatKhau('cu', phai ? 'Mật khẩu tạm' : 'Mật khẩu hiện tại', 'autocomplete="current-password" maxlength="200"') : ''}
      ${oMatKhau('moi', 'Mật khẩu mới', 'autocomplete="new-password" maxlength="200"', 'Ít nhất 8 ký tự. Các máy khác đang đăng nhập sẽ bị đăng xuất.')}
      ${nutGui('Lưu mật khẩu', phai ? '<button type="button" class="lk" data-viec="dang-xuat">Đăng xuất</button>' : '')}</form>`);
    khiGui(f, async ({ cu, moi }) => {
      try { datToi((await gui('POST', '/api/toi/mat-khau', { cu, moi })).toi); } catch (e) { if (!xuLyPhien(e, laySau())) throw e; return; }
      baoSauKhiChuyen(co ? 'Đã đổi mật khẩu.' : 'Đã đặt mật khẩu. Lần sau bạn đăng nhập bằng email cũng được.');
      if (phai) diTiep(); else location.replace('#/tai-khoan');
    });
  },

  'tai-khoan': (o) => veTaiKhoan(o, false),
};

let man = null; // cách bày của giao diện đang mở: { html({...}) cả trang, có nút id nut-sua; khungSua(form) lúc đang sửa; them() phần lấy từ đơn }
export const datTrangTaiKhoan = (m) => { man = m; };
let dangHien = ''; // thông tin và đơn đang hiện ở trang tài khoản
const dauHien = () => JSON.stringify(TOI) + man.them();
/** Quản trị vừa xác nhận tài khoản này, hay đơn vừa đổi: đang xem thì hiện bản mới, đang sửa dở thì để yên. */
export const capNhatTaiKhoan = (o) => { if (TOI && !o.querySelector('form') && dangHien !== dauHien()) veTaiKhoan(o, false); };

/** Câu nhắc đứng đầu trang tài khoản, trống nếu không có gì phải nhắc. */
function nhacTaiKhoan(t) {
  if (t.vaiTro !== 'nguoi_dung') return '';
  if (!t.loai) return `<div class="tk-nhac"><p><b>Còn một bước nữa mới đặt cơm được.</b> Cho căng tin biết bạn là sinh viên hay giáo viên.</p><a class="nut" href="#/bo-sung">Điền ngay</a></div>`;
  if (t.loai === 'giao_vien' && !t.duyet) return `<div class="tk-nhac"><p><b>Căng tin đang xác nhận tài khoản giáo viên của bạn.</b> ${chuCho()}</p></div>`;
  return '';
}

/** Khách không có tài khoản: đổi email nhận hóa đơn, hoặc tạo tài khoản để lần sau khỏi nhập lại. */
function veTrangKhach(o) {
  const f = khungVao(o, `<form>${oNhap('email', CO_GUI_THU ? 'Email nhận hóa đơn' : 'Email của bạn', 'type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" enterkeyhint="done"', TOI.email, CO_GUI_THU ? '' : 'Căng tin chưa bật gửi hóa đơn qua email. Đặt xong bạn chụp lại phiếu nhé.')}${nutGui('Lưu email')}</form>
    <div class="vao-doi"><p>Có tài khoản thì lần sau web nhớ tên, số điện thoại và đơn đã đặt. Đơn bạn vừa đặt cũng theo về tài khoản.</p><a class="nut nut-vien" href="#/dang-nhap">Đăng nhập</a><a class="nut nut-vien" href="#/dang-ky">Tạo tài khoản</a></div>
    <div class="vao-doi"><a class="lk" href="#/don">Xem đơn đã đặt</a><button type="button" class="lk" data-viec="dang-xuat">Thoát chế độ khách</button></div>`);
  khiGui(f, async (d) => {
    const cu = TOI.ten;
    datToi((await gui('POST', '/api/khach', d)).toi);
    if (layKho().ten === cu) luuThongTin({ ten: TOI.ten });
    bao(CO_GUI_THU ? `Đơn sau sẽ gửi hóa đơn về ${TOI.email}.` : 'Đã lưu email.');
  });
}
function veTaiKhoan(o, sua) {
  const t = TOI;
  dangHien = dauHien();
  if (t.khach) { veTrangKhach(o); return; }
  const khach = t.vaiTro === 'nguoi_dung';
  const vai = khach ? LOAI[t.loai] ?? 'Chưa rõ sinh viên hay giáo viên' : VAI_TRO[t.vaiTro];
  const nhan = MA_SO[t.loai ?? 'sinh_vien'];
  if (!sua) {
    const dong = [...(khach && t.loai ? [[nhan[0], t.maSo], [nhan[1], t.donVi]] : []), ['Số điện thoại', t.sdt], [t.email.includes('@') ? 'Email' : 'Tên đăng nhập', t.email]];
    o.innerHTML = man.html({
      ten: sach(t.ten), vai: vai === t.ten ? '' : vai, nhac: nhacTaiKhoan(t),
      tin: `<dl class="tk-tin">${dong.map(([ten, chu]) => `<div><dt>${ten}</dt><dd>${chu ? sach(chu) : '<span class="trong">Chưa có</span>'}</dd></div>`).join('')}</dl>`,
      cachVao: t.coGoogle ? `Bạn đăng nhập bằng Google${t.coMatKhau ? ' hoặc bằng email và mật khẩu' : ', chưa đặt mật khẩu riêng'}.` : `Bạn đăng nhập bằng ${t.email.includes('@') ? 'email' : 'tên đăng nhập'} và mật khẩu.`,
      nutMatKhau: t.coMatKhau ? 'Đổi mật khẩu' : 'Đặt mật khẩu',
    });
    $('nut-sua').addEventListener('click', () => veTaiKhoan(o, true));
    return;
  }
  o.innerHTML = man.khungSua(`<section class="tk-sua" aria-label="Sửa thông tin"><form>${khach ? oLoai(t.loai ?? 'sinh_vien') : ''}
      ${oNhap('ten', 'Họ tên', 'type="text" autocomplete="name" maxlength="40"', t.ten)}
      ${khach ? oMaSo(t.loai ?? 'sinh_vien', t) : ''}
      ${oNhap('sdt', `Số điện thoại${KHONG_BUOC}`, 'type="tel" inputmode="tel" autocomplete="tel" maxlength="16"', t.sdt)}
      ${nutGui('Lưu thông tin', '<button type="button" class="lk" id="nut-thoi-sua">Thôi</button>')}</form></section>`);
  const f = o.querySelector('form');
  if (khach) theoLoai(f);
  $('nut-thoi-sua').addEventListener('click', () => veTaiKhoan(o, false));
  f.elements.ten.focus({ preventScroll: true });
  khiGui(f, async (d) => {
    const cu = TOI;
    try { datToi((await gui('PATCH', '/api/toi', d)).toi); } catch (e) { if (!xuLyPhien(e)) throw e; return; }
    // Phiếu đang điền dở mà vẫn theo tên, số cũ của tài khoản thì đổi theo
    const k = layKho();
    luuThongTin(Object.fromEntries(['ten', 'sdt'].filter((x) => k[x] === cu[x]).map((x) => [x, TOI[x]])));
    veTaiKhoan(o, false);
    bao('Đã lưu thông tin.');
    $('nut-sua').focus({ preventScroll: true });
    await doiSoDonCho(cu.sdt, TOI.sdt);
  });
}

/** Vừa đổi số điện thoại mà còn đơn đang chờ mang số cũ: bạn ship sẽ gọi nhầm, nên hỏi có đổi luôn không. Đơn đặt hộ người khác, ghi số khác, thì để yên. */
async function doiSoDonCho(cu, moi) {
  if (!moi || moi === cu) return;
  const cho = (layDs() ?? []).filter((d) => d.huyDuoc && d.sdt === cu).sort((a, b) => a.id - b.id);
  if (!cho.length) return;
  const phieu = `Phiếu số ${cho.map((d) => d.so).join(', ').replace(/, (?=\d+$)/, ' và ')}`;
  if (!(await hoi('Dùng số mới cho đơn đang chờ?', `${phieu} vẫn ghi số ${cu}. Đổi sang ${moi} để căng tin gọi đúng số khi mang cơm tới.`, 'Dùng số mới', 'Giữ số cũ', { nguyHiem: false, nenDongY: true }))) return;
  const hong = [];
  for (const d of cho) {
    try { await suaDon(d, { sdt: moi }); } catch (e) { if (xuLyPhien(e)) return; hong.push(`Phiếu số ${d.so} chưa đổi được. ${Object.values(e.cacLoi ?? {})[0] ?? e.message}`); }
  }
  bao(hong.join(' ') || `${phieu} giờ ghi số ${moi}.`);
  if (document.activeElement === document.body) $('nut-sua')?.focus({ preventScroll: true }); // đơn đổi nên trang vừa vẽ lại
}

/** Tên lớn và dòng dưới ở đầu trang. */
export function dauTrangVao(ten) {
  const conNguyen = !dongPhieu().length ? '' : laySau() === '#/dat' ? 'Khay cơm và những gì bạn đã điền vẫn còn nguyên.' : 'Khay cơm bạn đang chọn vẫn còn nguyên.';
  if (ten === 'dang-nhap') return ['Đăng nhập', conNguyen];
  if (ten === 'dang-ky') return ['Tạo tài khoản', conNguyen];
  if (ten === 'bo-sung') return [`Chào ${tenGoi()}`, 'Cho căng tin biết bạn là sinh viên hay giáo viên, chỉ hỏi một lần này.'];
  if (ten === 'doi-mat-khau') return [TOI.coMatKhau ? 'Đổi mật khẩu' : 'Đặt mật khẩu', TOI.phaiDoiMatKhau ? 'Bạn đang dùng mật khẩu tạm. Đặt mật khẩu riêng rồi dùng tiếp.' : TOI.coMatKhau ? '' : 'Để lần sau đăng nhập được bằng email, không cần Google.'];
  return TOI?.khach ? ['Khách', 'Bạn đang đặt cơm không cần tài khoản.'] : ['Tài khoản', ''];
}

export const veTrangVao = (ten, o) => { VE[ten](o); };

export async function dangXuat() {
  const laKhach = TOI?.khach;
  if (TOI?.khach && layDs()?.length) { if (!(await hoi('Thoát chế độ khách?', 'Máy này sẽ không xem lại hay huỷ được các đơn bạn đã đặt nữa.', 'Thoát', 'Ở lại'))) return; } else if (dongPhieu().length && !(await hoi('Đăng xuất nhé?', 'Món bạn đang chọn dở sẽ bị bỏ, để người dùng máy sau không thấy.', 'Đăng xuất', 'Ở lại'))) return;
  try { await gui('POST', '/api/dang-xuat'); } catch (e) { bao(e.message); return; }
  quenGoogle();
  datToi(null);
  quenNguoi();
  donPhieu(); // máy dùng chung thì người sau không thấy khay của người trước
  baoSauKhiChuyen(laKhach ? 'Đã thoát chế độ khách.' : 'Đã đăng xuất.');
  if (location.hash === '#/') dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = '#/';
}
