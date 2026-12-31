// Đăng ký, đăng nhập, thông tin tài khoản.
import { randomUUID } from 'node:crypto';
import { chay, giaoDich, mot } from './csdl.mjs';
import { caiDat } from './cai-dat.mjs';
import { kiemTraThe } from './google.mjs';
import { Loi, chuanSdt, chuoi, laSdt, loiO } from './loi.mjs';
import { loi } from './loi-co-y.mjs';
import { laThu } from './thu.mjs';
import { bamMatKhau, boDem, dongMoiPhien, dungMatKhau, gioiHan, loiMatKhau, moPhien, taTaiKhoan, traLuot } from './xac-thuc.mjs';

export const laEmail = (s) => s.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
function kiemTenMien(email) {
  const { tenMienEmail } = caiDat();
  if (tenMienEmail.length && !tenMienEmail.includes(email.split('@')[1].toLowerCase())) return `Chỉ nhận email của trường (${tenMienEmail.map((d) => `@${d}`).join(', ')}).`;
  return '';
}

/** Kiểm tra các ô thông tin cá nhân. Chỉ xét ô có gửi lên; ô lỗi ghi vào o. */
export function kiemThongTin(yc, o) {
  const ra = {};
  if ('ten' in yc) { ra.ten = chuoi(yc.ten, 40); if (!ra.ten) o.ten = 'Nhập họ tên.'; }
  if ('sdt' in yc) { ra.sdt = chuanSdt(yc.sdt); if (ra.sdt && !laSdt(ra.sdt) && !(loi('L02') && /^0\d{10}$/.test(ra.sdt))) o.sdt = 'Số điện thoại có 10 chữ số và bắt đầu bằng số 0.'; }
  if ('loai' in yc) { ra.loai = yc.loai; if (!['sinh_vien', 'giao_vien'].includes(yc.loai)) o.loai = 'Chọn bạn là sinh viên hay giáo viên.'; }
  if ('maSo' in yc) { ra.ma_so = chuoi(yc.maSo, 20).toUpperCase(); if (ra.ma_so && !/^[A-Z0-9.-]{3,20}$/.test(ra.ma_so)) o.maSo = 'Mã số chỉ gồm chữ và số, từ 3 ký tự.'; }
  if ('donVi' in yc) ra.don_vi = chuoi(yc.donVi, 60);
  return ra;
}
const vao = (c, tk) => {
  // Đang đặt với tư cách khách mà đăng nhập thì các đơn vừa đặt theo về tài khoản
  if (c.toi?.email_khach && !tk.email_khach && tk.vai_tro === 'nguoi_dung') chay('UPDATE OR IGNORE don SET tai_khoan_id = ? WHERE tai_khoan_id = ?', tk.id, c.toi.id);
  moPhien(c.req, c.res, tk); return { toi: taTaiKhoan(mot('SELECT * FROM tai_khoan WHERE id = ?', tk.id)) };
};

/** Đặt không cần tài khoản: chỉ hỏi email để gửi hóa đơn. Email này không xác minh nên không bao giờ mở ra tài khoản hay đơn của ai khác. Đang là khách thì đổi email. */
export function vaoKhach(c) {
  if (!caiDat().choKhach) throw new Loi(403, 'Căng tin đang tắt đặt cơm không cần tài khoản. Bạn đăng nhập nhé.', { ma: 'tat-khach' });
  const email = chuoi(c.than.email, 121).toLowerCase();
  const l = !laThu(email) ? 'Nhập email có dạng ten@gmail.com.' : kiemTenMien(email);
  if (l) throw loiO({ email: l });
  if (c.toi && !c.toi.email_khach) throw new Loi(409, 'Bạn đang đăng nhập rồi, đặt cơm luôn được.');
  gioiHan(`khach:${c.ip}`, 300, 10); // cả trường có thể chung một địa chỉ mạng nên để rộng
  const ten = email.split('@')[0].slice(0, 40);
  if (c.toi) {
    chay('UPDATE tai_khoan SET email_khach = ?, ten = ? WHERE id = ?', email, ten, c.toi.id);
    return { toi: taTaiKhoan(mot('SELECT * FROM tai_khoan WHERE id = ?', c.toi.id)) };
  }
  chay("DELETE FROM tai_khoan WHERE email_khach <> '' AND tao_luc < ? AND id NOT IN (SELECT tai_khoan_id FROM don) AND id NOT IN (SELECT tai_khoan_id FROM phien WHERE het_han > ?)", Date.now() - 864e5, Date.now()); // người chỉ ghé qua, không đặt gì
  const { lastInsertRowid } = chay("INSERT INTO tai_khoan (email, email_khach, ten, vai_tro, nguon, tao_luc) VALUES (?, ?, ?, 'nguoi_dung', 'dang_ky', ?)", `khach:${randomUUID()}`, email, ten, Date.now());
  c.ma = 201;
  return vao(c, mot('SELECT * FROM tai_khoan WHERE id = ?', Number(lastInsertRowid)));
}

export async function dangKy(c) {
  const yc = c.than;
  const o = {};
  const email = chuoi(yc.email, 121).toLowerCase();
  if (!laEmail(email)) o.email = 'Nhập email có dạng ten@truong.edu.vn.';
  else { const l = kiemTenMien(email); if (l) o.email = l; }
  const mk = loiMatKhau(yc.matKhau);
  if (mk) o.matKhau = mk;
  const t = kiemThongTin({ ten: '', sdt: '', maSo: '', donVi: '', loai: '', ...yc }, o);
  if (!o.maSo && !t.ma_so) o.maSo = t.loai === 'giao_vien' ? 'Nhập mã giáo viên.' : 'Nhập mã sinh viên.';
  if (yc.canSdt && !o.sdt && !t.sdt) o.sdt = 'Nhập số điện thoại, đặt cơm cần có số này.'; // trang gửi canSdt khi khách đang đặt dở
  if (Object.keys(o).length) throw loiO(o);
  if (mot('SELECT 1 FROM tai_khoan WHERE email = ?', email)) throw loiO({ email: 'Email này đã có tài khoản. Bạn đăng nhập nhé.' });
  gioiHan(`dk:${c.ip}`, 1000, 60); // cả trường có thể chung một địa chỉ mạng nên để rộng
  const bam = await bamMatKhau(yc.matKhau);
  // Hai lần đăng ký cùng email có thể đi song song trong lúc tính mật khẩu
  const { changes, lastInsertRowid } = chay(`INSERT INTO tai_khoan (email, mat_khau, ten, sdt, vai_tro, loai, ma_so, don_vi, duyet, nguon, tao_luc)
    VALUES (?, ?, ?, ?, 'nguoi_dung', ?, ?, ?, ?, 'dang_ky', ?) ON CONFLICT (email) DO NOTHING`, email, bam, t.ten, t.sdt, t.loai, t.ma_so, t.don_vi, Number(t.loai === 'sinh_vien'), Date.now());
  if (!changes) throw loiO({ email: 'Email này đã có tài khoản. Bạn đăng nhập nhé.' });
  c.ma = 201;
  return vao(c, mot('SELECT * FROM tai_khoan WHERE id = ?', Number(lastInsertRowid)));
}

export async function dangNhap(c) {
  const email = chuoi(c.than.email, 121).toLowerCase();
  if (!email || !c.than.matKhau) throw loiO({ ...(!email && { email: 'Nhập email hoặc tên đăng nhập.' }), ...(!c.than.matKhau && { matKhau: 'Nhập mật khẩu.' }) });
  gioiHan(`dn:${c.ip}`, 1000, 10); // đếm chung cả trường nên chỉ để chặn dò hàng loạt, và chỉ giữ lại lượt sai
  gioiHan(`dn:${c.ip}:${email}`, 8, 10);
  const tk = mot('SELECT * FROM tai_khoan WHERE email = ?', email);
  const dung = await dungMatKhau(c.than.matKhau, tk?.mat_khau);
  // Đọc lại, vì trong lúc tính thì tài khoản có thể vừa bị khoá hay đổi mật khẩu
  const nay = dung && mot('SELECT * FROM tai_khoan WHERE id = ?', tk.id);
  if (!nay || nay.mat_khau !== tk.mat_khau) throw new Loi(401, 'Email hoặc mật khẩu chưa đúng.', { ma: 'sai-mat-khau' });
  if (nay.khoa) throw new Loi(403, 'Tài khoản này đang bị khoá. Liên hệ căng tin để mở lại.', { ma: 'bi-khoa' });
  boDem(`dn:${c.ip}:${email}`);
  traLuot(`dn:${c.ip}`);
  return vao(c, nay);
}

export async function dangNhapGoogle(c) {
  gioiHan(`gg:${c.ip}`, 1000, 10);
  let g;
  try { g = await kiemTraThe(c.than.the, caiDat().googleClientId); } catch (e) {
    console.error('Không lấy được khóa của Google:', e.message);
    throw new Loi(503, 'Máy chủ chưa hỏi được Google. Đợi một lát rồi đăng nhập lại.');
  }
  if (!g) throw new Loi(401, 'Google không xác nhận lần đăng nhập này. Bấm nút để đăng nhập lại.');
  traLuot(`gg:${c.ip}`);
  const tk = giaoDich(() => {
    let t = mot('SELECT * FROM tai_khoan WHERE google_id = ?', g.id);
    if (t) return t;
    t = mot('SELECT * FROM tai_khoan WHERE email = ?', g.email);
    if (t) {
      // Email tự đăng ký chưa ai xác minh. Google vừa xác minh chủ thật, nên bỏ mật khẩu cũ phòng khi người khác đã đăng ký hộ.
      if (t.nguon === 'dang_ky') { chay('UPDATE tai_khoan SET mat_khau = NULL WHERE id = ?', t.id); dongMoiPhien(t.id); }
      chay("UPDATE tai_khoan SET google_id = ?, nguon = CASE nguon WHEN 'dang_ky' THEN 'google' ELSE nguon END WHERE id = ?", g.id, t.id);
    } else {
      const l = kiemTenMien(g.email);
      if (l) throw new Loi(403, l, { ma: 'sai-ten-mien' });
      chay("INSERT INTO tai_khoan (email, google_id, ten, vai_tro, nguon, tao_luc) VALUES (?, ?, ?, 'nguoi_dung', 'google', ?)", g.email.toLowerCase(), g.id, chuoi(g.ten, 40) || g.email.split('@')[0].slice(0, 40), Date.now());
    }
    return mot('SELECT * FROM tai_khoan WHERE google_id = ?', g.id);
  });
  if (tk.khoa) throw new Loi(403, 'Tài khoản này đang bị khoá. Liên hệ căng tin để mở lại.', { ma: 'bi-khoa' });
  return vao(c, tk);
}

const chanKhach = (c) => { if (c.toi.email_khach) throw new Loi(409, 'Bạn đang đặt với tư cách khách. Tạo tài khoản thì mới có hồ sơ và mật khẩu.', { ma: 'la-khach' }); };
export function suaToi(c) {
  chanKhach(c);
  const o = {};
  const t = kiemThongTin(c.than, o);
  if (c.toi.vai_tro !== 'nguoi_dung') { delete t.loai; delete o.loai; } else if (t.ma_so === '' && !o.maSo) o.maSo = (t.loai ?? c.toi.loai) === 'giao_vien' ? 'Nhập mã giáo viên.' : 'Nhập mã sinh viên.';
  if (Object.keys(o).length) throw loiO(o);
  // Tự đổi sang giáo viên thì chờ quản trị xác nhận lại
  if (t.loai && t.loai !== c.toi.loai) t.duyet = Number(t.loai === 'sinh_vien');
  for (const [cot, gt] of Object.entries(t)) chay(`UPDATE tai_khoan SET ${cot} = ? WHERE id = ?`, gt, c.toi.id);
  return { toi: taTaiKhoan(mot('SELECT * FROM tai_khoan WHERE id = ?', c.toi.id)) };
}

export async function doiMatKhau(c) {
  chanKhach(c);
  gioiHan(`mk:${c.toi.id}`, 8, 10);
  const tam = c.toi.phai_doi_mk ? 'mật khẩu tạm' : 'mật khẩu hiện tại';
  const trong = { ...(c.toi.mat_khau && !c.than.cu && { cu: `Nhập ${tam}.` }), ...(!c.than.moi && { moi: 'Nhập mật khẩu mới.' }) };
  if (Object.keys(trong).length) throw loiO(trong);
  if (c.toi.mat_khau && !await dungMatKhau(c.than.cu, c.toi.mat_khau)) throw loiO({ cu: `${tam[0].toUpperCase()}${tam.slice(1)} chưa đúng.` });
  const l = loiMatKhau(c.than.moi);
  if (l) throw loiO({ moi: l });
  if (c.than.moi === c.than.cu) throw loiO({ moi: 'Mật khẩu mới phải khác mật khẩu hiện tại.' });
  // Quản trị có thể vừa đặt lại mật khẩu trong lúc tính. Khi đó giữ mật khẩu của quản trị.
  const { changes } = chay('UPDATE tai_khoan SET mat_khau = ?, phai_doi_mk = 0 WHERE id = ? AND mat_khau IS ?', await bamMatKhau(c.than.moi), c.toi.id, c.toi.mat_khau);
  if (!changes) throw new Loi(409, 'Mật khẩu vừa được đổi ở nơi khác. Đăng nhập lại rồi thử tiếp.', { ma: 'da-doi' });
  dongMoiPhien(c.toi.id, c.req);
  return { toi: taTaiKhoan(mot('SELECT * FROM tai_khoan WHERE id = ?', c.toi.id)) };
}
