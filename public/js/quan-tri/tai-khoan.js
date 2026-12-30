// Người dùng: tìm, lọc, xác nhận giáo viên, tạo mới, đổi quyền, khoá, đặt lại mật khẩu.
import { $, bao, goi, hienLoi, hoi, hopTaiKhoan, khiGui, moHop, oNhap } from '../chung/noi-bo.js';
import { LOAI, VAI_TRO, ngayGio, sach, soGon } from '../chung/chu.js';
import { bang, cho, thay } from './bang.js';
import { themHuy } from './don.js';
import { chep, ganPhanTrang, ganTim, hangChon, hoiKy, lam, oHangChon, phanTrang, veLai } from './muc-chung.js';

const NHOM = { '': 'Tất cả', sinh_vien: 'Sinh viên', giao_vien: 'Giáo viên', nhan_vien: 'Nhân viên', quan_tri: 'Quản trị' };
const TINH_TRANG = { '': 'Mọi tình trạng', choDuyet: 'Chờ xác nhận', khoa: 'Bị khoá' };
const QUYEN = { nguoi_dung: 'Người dùng', nhan_vien: 'Nhân viên', quan_tri: 'Quản trị' };
const LA_VAI = {
  nguoi_dung: 'Sinh viên hoặc giáo viên, chỉ đặt cơm cho mình.',
  nhan_vien: 'Xem đơn của buổi, đóng hộp, giao cơm, báo hết món.',
  quan_tri: 'Làm được mọi việc, kể cả xem tiền và khoá người khác.',
};
const taLoai = (t) => (t.vaiTro !== 'nguoi_dung' ? VAI_TRO[t.vaiTro] : LOAI[t.loai] ?? 'Chưa khai');
const choDuyet = (t) => t.vaiTro === 'nguoi_dung' && t.loai === 'giao_vien' && !t.duyet;
const maLop = (t) => sach([t.maSo, t.donVi].filter(Boolean).join(', '));

const hang = (t) => Object.assign([
  `<div class="nd-ai"><button type="button" class="nd-ten" data-mo="${t.id}">${sach(t.ten)}</button><span class="m-phu">${sach(t.email)}</span></div>`,
  `${taLoai(t)}${t.khoa ? '<span class="nd-tt tt khong_nhan">Bị khoá</span>' : choDuyet(t) ? '<span class="nd-tt tt moi">Chờ xác nhận</span>' : ''}`,
  t.soDon ? `${soGon(t.soDon)}<span class="nd-dv"> đơn</span>` : '',
], { thuocTinh: `data-id="${t.id}"` });
const COT = [{ ten: 'Tên' }, { ten: 'Vai trò' }, { ten: 'Số đơn', so: true }];

const dongCho = (t, cau = '') => `<li><div><p><button type="button" class="nd-ten" data-mo="${t.id}">${sach(t.ten)}</button>${cau}</p><p>${t.khoa ? 'Đang bị khoá. ' : ''}${maLop(t) || sach(t.email)}</p></div><button type="button" class="nut nut-vien" data-duyet="${t.id}" aria-label="Xác nhận ${sach(t.ten)} là giáo viên">Xác nhận</button></li>`;
const veCho = (dong) => `<section class="tam hn-viec nd-cho" aria-label="Giáo viên chờ xác nhận"><ul>${dong}</ul></section>`;
/** Một hai người thì xác nhận ngay tại đây, đông hơn thì gộp một dòng để danh sách bên dưới không bị đẩy đi xa. */
const dauCho = (ds, so) => (so < 3 ? ds.map((t) => dongCho(t, ' chờ xác nhận là giáo viên')).join('') : `<li><div><p>${soGon(so)} giáo viên chờ xác nhận</p><p>${sach(ds.slice(0, 3).map((t) => t.ten).join(', '))}${so > 3 ? ` và ${soGon(so - 3)} người nữa` : ''}</p></div><button type="button" class="nut nut-vien" data-xem-cho>Xem</button></li>`);

let cx; // ngữ cảnh của lần vẽ mới nhất, vì hàng lọc được giữ lại qua nhiều lần vẽ
let vuaVe = 0;
/** Hàng lọc chỉ dựng một lần, các lần sau chỉnh ô cho khớp địa chỉ. Còn đang gõ dở thì để yên ô tìm. */
function dungKhung(o, loc) {
  if (!$('.nd', o)) {
    o.innerHTML = `<div class="m nd"><form class="loc" role="search"><input id="o-tim" name="tim" type="search" value="${sach(loc.tim)}" placeholder="Tên, email, mã số, số điện thoại" aria-label="Tìm người dùng" maxlength="60" autocomplete="off" enterkeyhint="search">
      ${hangChon('nhom', 'Loại người dùng', loc.nhom, NHOM)}<select id="loc-tinh-trang" name="tinhTrang" class="loc-cuoi" aria-label="Tình trạng">${Object.entries(TINH_TRANG).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></form>
      <div data-than><p class="dang-tai">Đang tải…</p></div></div>`;
    const f = $('.loc', o);
    f.addEventListener('submit', (e) => { e.preventDefault(); f.elements.tim.blur(); });
    f.addEventListener('change', (e) => { if (e.target.name !== 'tim') cx.doiTim({ [e.target.name]: e.target.value, trang: '' }); });
    ganTim(f.elements.tim, () => cx, (dang) => $('[data-than]', o).setAttribute('aria-busy', String(dang)));
  }
  const { tim, nhom, tinhTrang } = $('.loc', o).elements;
  if (tim.value.trim() !== loc.tim && tim.value.trim() === (tim.dataset.cu ?? '')) tim.value = loc.tim;
  tim.dataset.cu = loc.tim;
  for (const r of nhom) r.checked = r.value === loc.nhom; // gán thẳng nhom.value = '' thì trình duyệt bỏ qua
  tinhTrang.value = loc.tinhTrang;
  return $('[data-than]', o);
}

export async function ve(o, c) {
  cx = c;
  const lay = (k, cac) => (Object.hasOwn(cac, c.tim.get(k) ?? '') ? c.tim.get(k) ?? '' : '');
  const loc = { nhom: lay('nhom', NHOM), tinhTrang: lay('tinhTrang', TINH_TRANG), tim: c.tim.get('tim') ?? '' };
  const trang = c.tim.get('trang') ?? '1';
  const coLoc = Object.values(loc).some(Boolean);
  const hoiMay = new URLSearchParams({ trang, tim: loc.tim, ...(LOAI[loc.nhom] ? { vaiTro: 'nguoi_dung', loai: loc.nhom } : { vaiTro: loc.nhom }), ...(loc.tinhTrang && { [loc.tinhTrang]: '1' }) });
  const than = dungKhung(o, loc);
  await cho(than, c, () => Promise.all([goi('GET', `/api/qt/tai-khoan?${hoiMay}`), goi('GET', '/api/qt/tai-khoan?choDuyet=1')]), ([kq, duyet]) => veDs(o, c, than, { loc, coLoc, trang, kq, duyet }));
}
function veDs(o, c, than, { loc, coLoc, trang, kq, duyet }) {
  vuaVe = performance.now();
  const dangCho = coLoc || trang !== '1' ? [] : duyet.taiKhoan.filter((t) => !t.khoa);
  const soCho = dangCho.length + Math.max(0, duyet.tong - duyet.taiKhoan.length);
  const dau = c.dau(`${soGon(kq.tong)} người${coLoc ? ' khớp' : ''}`, '<button type="button" class="nut" data-tao>Tạo tài khoản</button>');
  const trong = loc.tinhTrang === 'choDuyet' && !loc.tim && !loc.nhom ? 'Không có giáo viên nào đang chờ xác nhận.' : `Không có ai khớp.${loc.tim ? ' Thử gõ ít chữ hơn.' : ''}`;
  thay(than, `${dangCho.length ? veCho(dauCho(dangCho, soCho)) : ''}${!kq.taiKhoan.length ? `<div class="tam rong"><p>${trong}</p><button type="button" class="lk" data-bo-loc>Xem mọi người</button></div>`
    : loc.tinhTrang === 'choDuyet' ? veCho(kq.taiKhoan.map((t) => dongCho(t)).join(''))
      : `<div class="tam">${bang({ lop: 'nd-bang', nhan: 'Danh sách người dùng', cot: COT, hang: kq.taiKhoan.map(hang) })}</div>`}${phanTrang(kq.trang, kq.soTrang)}`);
  ganPhanTrang(than, c);
  if ($('#o-tim', o).value.trim() !== loc.tim) than.setAttribute('aria-busy', 'true'); // còn đang gõ tiếp, sắp lọc lại lần nữa

  const lai = (chon) => veLai(ve, o, c, chon);
  const tim = (id) => [...kq.taiKhoan, ...duyet.taiKhoan].find((t) => t.id === Number(id));
  $('[data-tao]', dau).onclick = () => hopTao(lai);
  than.onclick = async (e) => {
    // Danh sách đang đổi, hoặc vừa đổi ngay dưới con trỏ, thì cú bấm này nhắm vào dòng cũ. Bỏ qua còn hơn mở nhầm người, vì chỗ này khoá được tài khoản
    if (than.getAttribute('aria-busy') === 'true' || performance.now() - vuaVe < 300) return;
    const n = e.target.closest('button');
    if (n?.dataset.mo) hopTk(tim(n.dataset.mo), c, lai);
    else if (n?.hasAttribute('data-bo-loc')) c.doiTim({ nhom: '', tinhTrang: '', tim: '', trang: '' });
    else if (n?.hasAttribute('data-xem-cho')) c.doiTim({ tinhTrang: 'choDuyet', trang: '' });
    else if (n?.dataset.duyet) { const t = tim(n.dataset.duyet); if (await lam(n, () => goi('PATCH', `/api/qt/tai-khoan/${t.id}`, { duyet: true }))) { await lai('#o-tim'); bao(`Đã xác nhận ${t.ten} là giáo viên.`); } }
    else if (!n && !String(getSelection())) { const h = e.target.closest('tr[data-id]'); if (h) hopTk(tim(h.dataset.id), c, lai); }
  };
}

// ---------- Xem và sửa một người ----------
const oNguoi = (t) => `<div class="m-doi m-xep">${oNhap('ten', 'Họ tên', t.ten ?? '', 'type="text" maxlength="40" autocomplete="off"')}${oNhap('sdt', 'Số điện thoại', t.sdt ?? '', 'type="tel" maxlength="20" autocomplete="off"')}</div>
  <div data-nguoi-dung>${oHangChon('loai', 'Sinh viên hay giáo viên', t.loai, LOAI)}
    <div class="m-doi m-xep">${oNhap('maSo', 'Mã số', t.maSo ?? '', 'type="text" maxlength="20" autocomplete="off"')}${oNhap('donVi', 'Lớp hoặc khoa', t.donVi ?? '', 'type="text" maxlength="60" autocomplete="off"')}</div></div>`;
const oQuyen = (v) => oHangChon('vaiTro', 'Quyền', v, QUYEN, `<p class="nhac"><span data-la-vai>${LA_VAI[v]}</span> <button type="button" class="lk" data-quyen>Xem các quyền</button></p>`);
/** Đổi quyền thì đổi luôn câu giải thích bên dưới. */
const ganQuyen = (o) => {
  $('[data-quyen]', o).addEventListener('click', hopQuyen);
  o.addEventListener('change', (e) => { if (e.target.name === 'vaiTro') $('[data-la-vai]', o).textContent = LA_VAI[e.target.value]; });
};
/** Nhân viên, quản trị thì không có loại; chưa khai loại thì để người đó tự khai lúc đặt cơm. */
const gonNguoi = (x) => { if (!x.loai || (x.vaiTro && x.vaiTro !== 'nguoi_dung')) delete x.loai; return x; };

function hopTk(t, c, lai) {
  const laToi = t.id === c.toi.id;
  const tin = [
    ['Email', sach(t.email)], ['Điện thoại', sach(t.sdt)], t.vaiTro === 'nguoi_dung' ? [LOAI[t.loai] ?? 'Người dùng', t.loai ? maLop(t) : 'chưa khai sinh viên hay giáo viên'] : [],
    ['Đã đặt', t.soDon && `<a class="lk" href="#/don?taiKhoan=${t.id}&amp;tu=2020-01-01">${soGon(t.soDon)} đơn</a>${t.soHuy ? `, ${themHuy(t.soHuy)}` : ''}${t.khongNhan ? `, ${soGon(t.khongNhan)} lần không nhận cơm` : ''}`],
    ['Vào web', `${t.vaoLuc ? `lần cuối ${ngayGio(t.vaoLuc)}` : 'chưa lần nào'}${t.coGoogle ? ', bằng Google' : ''}`],
    ['Tình trạng', [t.khoa && '<span class="tt khong_nhan">Bị khoá</span>', t.phaiDoiMatKhau && 'Chưa đổi mật khẩu tạm'].filter(Boolean).join(', ')],
  ].filter(([, v]) => v);
  const h = moHop(t.ten, `<div data-xem>${choDuyet(t) ? '<div class="nd-duyet"><p>Khai là giáo viên, đang chờ xác nhận.</p><button type="button" class="nut" data-duyet>Xác nhận</button></div>' : ''}
      <dl class="nd-tin">${tin.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><button type="button" class="lk" data-sua>Sửa thông tin</button>
      ${laToi ? '' : `<form class="nd-quyen" data-quyen-moi>${oQuyen(t.vaiTro)}<button type="submit" class="nut" hidden>Đổi quyền</button></form>`}
      <div class="nd-nguy">${laToi ? '<button type="button" class="lk" data-mk-toi>Đổi mật khẩu</button>' : `<button type="button" class="lk" data-mk>Đặt lại mật khẩu</button>${t.vaiTro === 'nguoi_dung' && t.loai === 'giao_vien' && t.duyet ? '<button type="button" class="lk" data-bo-duyet>Bỏ xác nhận giáo viên</button>' : ''}<button type="button" class="lk${t.khoa ? '' : ' lk-do'} m-cuoi" data-khoa>${t.khoa ? 'Mở khoá' : 'Khoá tài khoản'}</button>`}</div></div>
    <form data-thong-tin hidden>${oNguoi(t)}<div class="hang-nut"><button type="submit" class="nut">Lưu</button><button type="button" class="nut nut-vien" data-thoi>Thôi</button></div></form>`);
  const f = $('[data-thong-tin]', h);
  const dangSua = (bat) => { f.hidden = !bat; $('[data-xem]', h).hidden = bat; };
  $('[data-nguoi-dung]', f).hidden = t.vaiTro !== 'nguoi_dung';
  $('[data-sua]', h).addEventListener('click', () => { dangSua(true); f.elements.ten.focus(); });
  $('[data-thoi]', f).addEventListener('click', () => { f.reset(); dangSua(false); $('[data-sua]', h).focus(); });
  const xong = async (chu) => { h.close(); await lai(`[data-mo="${t.id}"]`); bao(chu); };
  const sua = (doi) => goi('PATCH', `/api/qt/tai-khoan/${t.id}`, doi);
  h.addEventListener('click', (e) => { if (e.target.closest('a[href^="#/"]')) h.close(); });
  khiGui(f, async (x) => {
    if (t.vaiTro !== 'nguoi_dung') delete x.loai;
    gonNguoi(x);
    if (x.loai === 'sinh_vien' && !t.duyet) x.duyet = true; // giáo viên khai nhầm thì thôi chờ xác nhận
    await sua(x);
    await xong(`Đã lưu ${x.ten.trim()}.`);
  });
  const q = $('[data-quyen-moi]', h);
  if (q) {
    ganQuyen(q);
    q.addEventListener('change', () => { $('[type=submit]', q).hidden = q.elements.vaiTro.value === t.vaiTro; });
    khiGui(q, async ({ vaiTro }) => {
      if (!await hoi(`Đổi quyền thành ${VAI_TRO[vaiTro].toLowerCase()}?`, `${{ quan_tri: `${t.ten} sẽ xem được tiền, sửa được giá và khoá được tài khoản khác, kể cả tài khoản của bạn.`, nhan_vien: `${t.ten} sẽ thấy tên, số điện thoại và nơi nhận của mọi người đặt cơm.`, nguoi_dung: `${t.ten} sẽ không vào được trang ${t.vaiTro === 'quan_tri' ? 'Quản trị và trang Nhân viên' : 'Nhân viên'} nữa.` }[vaiTro]} Các máy đang đăng nhập tài khoản này bị đăng xuất ngay.`, 'Đổi quyền')) return;
      await sua({ vaiTro });
      await xong(`${t.ten} giờ là ${VAI_TRO[vaiTro].toLowerCase()}.`);
    });
  }
  $('[data-duyet]', h)?.addEventListener('click', async (e) => { if (await lam(e.currentTarget, () => sua({ duyet: true }))) await xong(`Đã xác nhận ${t.ten} là giáo viên.`); });
  $('[data-bo-duyet]', h)?.addEventListener('click', async (e) => {
    const nut = e.currentTarget;
    if (!await hoi('Bỏ xác nhận giáo viên?', `${t.ten} vẫn đặt cơm được nhưng không nhận ở nơi dành riêng cho giáo viên được nữa.`, 'Bỏ xác nhận')) return;
    if (await lam(nut, () => sua({ duyet: false }))) await xong(`Đã bỏ xác nhận giáo viên của ${t.ten}.`);
  });
  $('[data-khoa]', h)?.addEventListener('click', async (e) => {
    const nut = e.currentTarget;
    if (!t.khoa && !await hoiKy(`Khoá ${t.ten}?`, 'Người này bị đăng xuất ngay ở mọi máy và không vào lại được cho tới khi bạn mở khoá. Đơn đã đặt vẫn còn, muốn bỏ thì huỷ trong mục Đơn hàng.', 'Khoá tài khoản')) return;
    if (await lam(nut, () => sua({ khoa: !t.khoa }))) await xong(t.khoa ? `Đã mở khoá ${t.ten}.` : `Đã khoá ${t.ten}.`);
  });
  $('[data-mk-toi]', h)?.addEventListener('click', () => { h.close(); hopTaiKhoan(c.toi); });
  $('[data-mk]', h)?.addEventListener('click', async (e) => {
    const nut = e.currentTarget;
    if (!await hoi('Đặt lại mật khẩu?', `Mật khẩu cũ của ${t.ten} hết dùng được và mọi máy đang đăng nhập bị đăng xuất. Bạn nhận một mật khẩu tạm để đưa lại cho người này.`, 'Đặt lại mật khẩu')) return;
    let mk = '';
    if (!await lam(nut, async () => { ({ matKhauTam: mk } = await goi('POST', `/api/qt/tai-khoan/${t.id}/mat-khau`)); })) return;
    h.close();
    hopMatKhau(t, mk);
    lai(`[data-mo="${t.id}"]`).catch((e2) => hienLoi(null, e2));
  });
}

function hopTao(lai) {
  const h = moHop('Tạo tài khoản', `<form>${oQuyen('nhan_vien')}${oNhap('email', 'Email hoặc tên đăng nhập', '', 'type="text" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="bep2"')}${oNguoi({ loai: 'sinh_vien' })}
    <div class="hang-nut"><button type="submit" class="nut">Tạo tài khoản</button><button type="button" class="nut nut-vien" data-dong>Thôi</button></div></form>`);
  const f = $('form', h);
  ganQuyen(f);
  const an = () => { $('[data-nguoi-dung]', f).hidden = f.elements.vaiTro.value !== 'nguoi_dung'; };
  an();
  f.addEventListener('change', an);
  khiGui(f, async (x) => {
    if (x.vaiTro === 'quan_tri' && !await hoi('Tạo thêm một quản trị?', 'Người này sẽ xem được tiền, sửa được giá và khoá được tài khoản khác, kể cả tài khoản của bạn.', 'Tạo quản trị')) return;
    const { taiKhoan, matKhauTam } = await goi('POST', '/api/qt/tai-khoan', gonNguoi(x));
    h.close();
    hopMatKhau(taiKhoan, matKhauTam);
    lai(`[data-mo="${taiKhoan.id}"]`).catch((e) => hienLoi(null, e));
  });
}

/** Mật khẩu tạm chỉ hiện một lần, nên hộp này không đóng khi lỡ bấm ra ngoài hay bấm Esc. */
function hopMatKhau(t, mk) {
  const vao = `${location.origin}${{ quan_tri: '/quan-tri/', nhan_vien: '/nhan-vien/', nguoi_dung: '/' }[t.vaiTro]}`;
  const h = moHop('Mật khẩu tạm', `<p>Đưa cho ${sach(t.ten)} để vào web bằng <b>${sach(t.email)}</b>. Mật khẩu chỉ hiện một lần này.</p><output class="nd-mk">${sach(mk)}</output>
    <div class="hang-nut"><button type="button" class="nut" data-chep>Chép mật khẩu</button><button type="button" class="nut nut-vien" data-chep-het>Chép cả hướng dẫn</button></div>
    <button type="button" class="lk" data-dong>Đã lưu, đóng lại</button>`, 'hop-nho');
  $('.hop-dau [data-dong]', h).remove();
  h.addEventListener('click', (e) => { if (e.target === h) e.stopImmediatePropagation(); }, true);
  h.addEventListener('cancel', (e) => e.preventDefault());
  // Trình duyệt vẫn cho đóng khi bấm Esc hai lần liền, nên chưa bấm nút đóng thì mở lại
  let daLuu = false;
  $('[data-dong]', h).addEventListener('click', () => { daLuu = true; });
  h.addEventListener('close', () => { if (!daLuu) { document.body.append(h); h.showModal(); } });
  const lay = async (chu, xong) => bao(await chep(chu) ? xong : 'Máy không cho chép tự động. Bôi đen mật khẩu rồi chép tay.', '');
  $('[data-chep]', h).addEventListener('click', () => lay(mk, 'Đã chép mật khẩu.'));
  $('[data-chep-het]', h).addEventListener('click', () => lay(`Tài khoản Khay Xanh của ${t.ten}\nMở: ${vao}\nĐăng nhập bằng: ${t.email}\nMật khẩu tạm: ${mk}\nLần đầu vào web sẽ phải đặt mật khẩu mới.`, 'Đã chép, dán vào tin nhắn để gửi.'));
}

// ---------- Quyền nào làm được gì ----------
const VIEC = {
  'Người dùng': ['Đặt cơm, xem và huỷ đơn của mình', 'Nhận cơm ở nơi dành riêng cho giáo viên, khi đã được xác nhận'],
  'Nhân viên làm thêm': ['Xem đơn của buổi, đóng hộp, giao cơm, thu tiền', 'Báo hết món'],
  'Quản trị làm thêm': ['Mở lại đơn đã giao xong', 'Xem doanh thu, ghi khoản chi, nhận tiền nộp', 'Sửa thực đơn, giá, nơi giao, cài đặt', 'Tạo và khoá tài khoản, đổi quyền'],
};
const hopQuyen = () => moHop('Quyền nào làm được gì', Object.entries(VIEC).map(([ten, cac]) => `<section class="nd-cac-viec"><h3>${ten}</h3><ul>${cac.map((v) => `<li>${v}</li>`).join('')}</ul></section>`).join(''), 'hop-nho');
