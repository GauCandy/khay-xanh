// Dữ liệu cho người kiểm thử: đủ loại tài khoản, đơn cơm, khoản chi và tiền nộp trong sáu tuần gần đây.
//   npm run mau-thu               -> chỉ thêm khi cơ sở dữ liệu chưa có đơn nào
//   npm run mau-thu -- --them-toi -> dữ liệu mẫu cũ chỉ có buổi trưa thì thêm đơn buổi tối, không đụng gì khác
//   npm run mau-thu -- --lam-lai  -> sao lưu, xóa sạch rồi tạo lại từ đầu (mất mọi đơn và tài khoản đang có)
// Mật khẩu tạo ngẫu nhiên, ghi trong du-lieu/tai-khoan-thu.txt. Thấy có người dùng thật thì lệnh này tự dừng.
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { docMa, ghepMa, nhomTuy } from '../public/js/chung/do-uong.js';
import { THU_MUC, chay, giaoDich, mot, nhieu, saoLuu } from './csdl.mjs';
import { caiDat, ghiCaiDat, quenCaiDat } from './cai-dat.mjs';
import { chuyenTrangThai, danhGia, datCom } from './don-hang.mjs';
import { CAC_CA, bayGio, congNgay, hetGiao, laNgayNghi, maBuoi, maNgay, mocGio } from './gio.mjs';
import { khoiDau } from './khoi-dau.mjs';
import { doiSoat, ghiNopTien } from './doanh-thu.mjs';
import { MON_LEN_SAN, SDT_MAU, gieoLanDau } from './mau.mjs';
import { bamMatKhau, matKhauTam } from './xac-thuc.mjs';

process.env.LOI_CO_Y = 'tat'; // dữ liệu mẫu phải đúng, lỗi cố ý chỉ nằm ở lúc dùng web
const lamLai = process.argv.includes('--lam-lai');
const TRINH_DIEN = process.env.TRINH_DIEN === '1';
const themToi = !lamLai && process.argv.includes('--them-toi');
// Dữ liệu mẫu trộn vào dữ liệu thật thì doanh thu sai hết, còn --lam-lai thì mất sạch đơn thật
const that = mot("SELECT COUNT(*) AS n FROM tai_khoan WHERE (google_id IS NOT NULL OR nguon = 'dang_ky') AND email NOT LIKE '%@khayxanh.test'").n;
if (that) {
  console.log(`Ở đây đang có ${that} tài khoản người dùng thật nên không tạo dữ liệu mẫu. Muốn thử thì đặt dữ liệu ở thư mục khác bằng biến DU_LIEU, xem README.`);
  process.exit(1);
}
if (themToi && (mot("SELECT 1 FROM don WHERE ca = 'toi' LIMIT 1") || !mot("SELECT 1 FROM tai_khoan WHERE email = 'khachmau1@khayxanh.test'"))) {
  console.log('Đã có đơn buổi tối, hoặc đây không phải dữ liệu mẫu, nên không thêm gì.');
  process.exit(0);
}
if (themToi) console.log('Đã sao lưu dữ liệu vào', await saoLuu());
if (mot('SELECT 1 FROM don LIMIT 1') && !lamLai && !themToi) {
  console.log('Đã có đơn trong cơ sở dữ liệu nên không thêm gì. Muốn xóa hết làm lại thì chạy: npm run mau-thu -- --lam-lai');
  process.exit(0);
}
if (lamLai) {
  console.log('Đã sao lưu dữ liệu cũ vào', await saoLuu());
  giaoDich(() => { for (const b of ['danh_gia', 'nop_tien', 'khoan_chi', 'don_su_kien', 'don_mon', 'don_dong', 'don', 'het_mon', 'lich_mon', 'phien', 'nhat_ky', 'cai_dat', 'mon', 'muc_suat', 'diem_giao', 'tai_khoan']) chay(`DELETE FROM ${b}`); });
  quenCaiDat();
}
await gieoLanDau();
if (!caiDat().sdtCangTin) ghiCaiDat({ sdtCangTin: SDT_MAU }); // có số thì khách mới thấy các nút gọi căng tin
// Lúc trình bày thì Chuyển khoản phải mở được mã. Số toàn 0 và tên ghi rõ là mẫu để không ai chuyển tiền thật vào đó
if (TRINH_DIEN) ghiCaiDat({ nganHang: { ma: 'VCB', soTaiKhoan: '0000000000', chuTaiKhoan: 'TAI KHOAN MAU' } });

const TK = [
  ['quantri', 'Quản trị', 'quan_tri', null, '', '', 'mọi quyền'],
  ['bep', 'Cô Hạnh', 'nhan_vien', null, '', '', 'nhân viên, đứng bếp'],
  ['ship', 'Tuấn Anh', 'nhan_vien', null, '', '', 'nhân viên, đi giao'],
  ['nhanvienmoi', 'Minh Châu', 'nhan_vien', null, '', '', 'nhân viên mới, phải đổi mật khẩu ở lần đầu'],
  ['sinhvien1@khayxanh.test', 'Nguyễn Văn An', 'nguoi_dung', 'sinh_vien', 'SV001', 'CNTT 1', 'sinh viên'],
  ['sinhvien2@khayxanh.test', 'Trần Thu Hà', 'nguoi_dung', 'sinh_vien', 'SV002', 'Kế toán 2', 'sinh viên'],
  ['giaovien1@khayxanh.test', 'Lê Minh Đức', 'nguoi_dung', 'giao_vien', 'GV001', 'Khoa Điện', 'giáo viên đã xác nhận'],
  ['giaovien2@khayxanh.test', 'Phạm Ngọc Lan', 'nguoi_dung', 'giao_vien', 'GV002', 'Khoa Cơ bản', 'giáo viên đang chờ xác nhận'],
  ['bikhoa@khayxanh.test', 'Đỗ Quang Huy', 'nguoi_dung', 'sinh_vien', 'SV099', 'Cơ khí 3', 'tài khoản bị khoá'],
];
const tep = join(THU_MUC, 'tai-khoan-thu.txt');
if (!themToi) {
  const dong = [];
  for (const [i, [email, ten, vai, loai, ma, donVi, ghiChu]] of TK.entries()) {
    const mk = matKhauTam();
    chay(`INSERT INTO tai_khoan (email, mat_khau, ten, sdt, vai_tro, loai, ma_so, don_vi, duyet, khoa, phai_doi_mk, nguon, tao_luc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'quan_tri', ?)
      ON CONFLICT (email) DO UPDATE SET mat_khau = excluded.mat_khau, phai_doi_mk = excluded.phai_doi_mk`,
    email, await bamMatKhau(mk), ten, vai === 'quan_tri' ? '' : `09000000${String(i + 10)}`, vai, loai, ma, donVi, Number(email !== 'giaovien2@khayxanh.test'), Number(email.startsWith('bikhoa')), Number(email === 'nhanvienmoi'), Date.now());
    dong.push(`${email.padEnd(28)}${mk.padEnd(22)}${ghiChu}`);
  }
  rmSync(join(THU_MUC, 'tai-khoan-dau.txt'), { force: true });
  writeFileSync(tep, `Tài khoản để kiểm thử. Chỉ đưa cho người trong nhóm.\r\n\r\n${'Đăng nhập bằng'.padEnd(28)}${'Mật khẩu'.padEnd(22)}Là ai\r\n${dong.join('\r\n')}\r\n`, { mode: 0o600 });
}

// ---------- Đơn mẫu ----------
let hat = 20261226; // cùng một hạt thì lần nào cũng ra cùng bộ đơn
// Nhân bằng Math.imul: nhân thường thì tràn số, dãy sớm lặp lại, hai đơn mẫu ra cùng một khoá gửi và lệnh này dừng giữa chừng
const ngauNhien = (n) => { hat = (hat + 0x6d2b79f5) | 0; let t = Math.imul(hat ^ (hat >>> 15), 1 | hat); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n); };
const boc = (ds) => ds[ngauNhien(ds.length)];
const tk = (email) => mot('SELECT * FROM tai_khoan WHERE email = ?', email);
// Khách phụ chỉ để số liệu có nhiều người và để các tài khoản đưa cho tester còn đủ lượt đặt. Không có mật khẩu nên không ai đăng nhập được
const PHU = [['Hoàng Gia Bảo', 'sinh_vien', 'CNTT 2'], ['Vũ Khánh Linh', 'sinh_vien', 'Du lịch 1'], ['Bùi Tiến Dũng', 'sinh_vien', 'Ô tô 4'], ['Ngô Phương Thảo', 'sinh_vien', 'Kế toán 1'], ['Đặng Thu Trang', 'giao_vien', 'Khoa Kinh tế'], ['Phan Văn Khải', 'giao_vien', 'Khoa Cơ khí']];
PHU.forEach(([ten, loai, donVi], i) => chay("INSERT INTO tai_khoan (email, ten, sdt, vai_tro, loai, ma_so, don_vi, nguon, tao_luc) VALUES (?, ?, ?, 'nguoi_dung', ?, ?, ?, 'quan_tri', ?) ON CONFLICT (email) DO NOTHING",
  `khachmau${i + 1}@khayxanh.test`, ten, `09000001${i + 10}`, loai, `${loai === 'sinh_vien' ? 'SV' : 'GV'}1${i + 10}`, donVi, Date.now()));
const khachPhu = PHU.map((_, i) => tk(`khachmau${i + 1}@khayxanh.test`));
const khach = [...['sinhvien1@khayxanh.test', 'sinhvien2@khayxanh.test', 'giaovien1@khayxanh.test'].map(tk), ...khachPhu];
const [bep, ship] = ['bep', 'ship'].map(tk);
const PHONG = { 'phong-n01': ['phòng máy, tầng 2', '102'], 'phong-n02': ['xưởng ô tô, tầng 1'], ktx: ['304', '307', '312'], 'phong-n03': ['101', '103', '105'], 'phong-n04': ['101', '106', '203'], 'phong-n05': ['cửa thư viện'], 'phong-khoa': ['phòng Đào tạo, tầng 2', 'phòng Kế toán, tầng 2'] };
const NHAN = ['', '', '', 'Ít cơm', 'Không hành', 'Cho thêm nước mắm'];
// Lời đi theo số sao và chỉ khen chê chung, vì đơn đó có món gì, ai mang tới thì tuỳ lượt bốc
const KHEN = {
  5: ['Cơm còn nóng, ngon.', 'Đóng hộp gọn, không đổ canh.', 'Ăn hết sạch, mai đặt tiếp.', 'Đúng giờ là có cơm, đỡ phải xếp hàng.', 'Đồ ăn vừa miệng, nhiều cơm.', '', ''],
  4: ['Đúng giờ.', 'Món ngon, cho thêm rau thì tốt hơn.', 'Cơm dẻo, món mặn hơi đậm một chút.', ''],
  3: ['Hơi ít rau.', 'Canh nguội mất rồi.', ''],
};

// Món đã lên cho các buổi sắp bán. Buổi cũ thì mỗi buổi bốc một ít món khác nhau, như căng tin thật
function lenMon({ ngay, ca }, ids) {
  chay('DELETE FROM lich_mon WHERE ngay = ? AND ca = ?', ngay, ca);
  for (const id of new Set(ids)) chay('INSERT INTO lich_mon (ngay, ca, mon_id) VALUES (?, ?, ?)', ngay, ca, id);
}
const bocMon = () => [['man', 7], ['rau', 3], ['canh', 1]].flatMap(([loai, n]) => { const ds = nhieu('SELECT id FROM mon WHERE loai = ? AND da_xoa = 0 AND dang_ban = 1', loai).map((m) => m.id); return Array.from({ length: n }, () => ds.splice(ngauNhien(ds.length), 1)[0]).filter(Boolean); });

/** Đặt qua đúng hàm đặt cơm của web, rồi lùi về buổi cũ nếu cần.
 *  kieu: bắt buộc nhận theo cách này và có kèm nước, giao tận phòng thì đặt hai khay. Dùng cho mấy phiếu đầu lúc trình bày, để màn giao có đủ kiểu đơn. */
function themDon(ca, ngay = '', kieu = '') {
  const kd = khoiDau(null);
  const buoi = kd.cacBuoi.find((b) => b.ca === ca);
  const toi = boc(ngay ? khach : khachPhu);
  const theo = (id) => buoi.nhom.find((n) => n.id === id).mon.filter((m) => !m.het);
  const nhieu = ngauNhien(5) === 0 || kieu === 'phong';
  const khay = Array.from({ length: nhieu ? 2 : 1 }, (_, i) => {
    const muc = boc(kd.mucSuat);
    return { muc: muc.id, cua: nhieu ? [toi.ten.split(' ').at(-1), boc(['Minh', 'Nga', 'Tú', 'Phúc'])][i] : '', mon: [...Array.from({ length: muc.man }, () => boc(theo('man')).id), ...Array.from({ length: muc.rau }, () => boc(theo('rau')).id)], canh: boc(theo('canh')).id, com: (soDon + i) % 4 === 0 ? 2 : 1 };
  });
  const nuoc = {};
  let tienNuoc = 0;
  if (ngauNhien(3) === 0 || kieu) {
    const m = boc(theo('nuoc'));
    const chon = nhomTuy(m, kd.caiDat.themNuoc).flatMap((n) => (n.kieu === 'mot' ? [boc(n.chon).id] : ngauNhien(3) === 0 ? [boc(n.chon).id] : []));
    const ma = ghepMa(m, chon, kd.caiDat.themNuoc);
    nuoc[ma] = 1;
    tienNuoc = m.gia + docMa(m, ma, kd.caiDat.themNuoc).them;
  }
  const noi = kd.noiNhan.flatMap((k) => k.diem.map((d) => ({ ...d, phi: k.phi }))).filter((d) => (d.danhCho === 'tat_ca' || d.danhCho === toi.loai) && (!kieu || d.kieu === kieu));
  const diem = boc(noi);
  const tong = khay.reduce((t, k) => t + kd.mucSuat.find((m) => m.id === k.muc).gia, 0) + tienNuoc + khay.length * diem.phi;
  const d = datCom(toi, { khoa: `mau-thu-${Date.now().toString(36)}-${++soDon}`, buoi: buoi.ma, khay, nuoc, diemId: diem.id, phong: diem.hoi ? boc(PHONG[diem.id] ?? ['102']) : '', meId: boc(buoi.meGiao).id, ten: toi.ten, sdt: toi.sdt, ghiChu: boc(NHAN), tong });
  if (ngay && ngay !== d.ngay) {
    const { so } = mot('SELECT COALESCE(MAX(so), 0) + 1 AS so FROM don WHERE ngay = ? AND ca = ?', ngay, ca);
    const luc = mocGio(ngay, GIO_MAU[ca].dat) + ngauNhien(140) * 60000;
    chay('UPDATE don SET ngay = ?, so = ?, tao_luc = ?, sua_luc = ? WHERE id = ?', ngay, so, luc, luc, d.id);
    chay('UPDATE don_su_kien SET luc = ? WHERE don_id = ?', luc, d.id);
  }
  return d.id;
}
let soDon = 0;
const GIO_MAU = {
  trua: { dat: '08:00', huy: '10:20', buoc: ['10:40', '11:05', '11:20', '11:45'] },
  toi: { dat: '13:00', huy: '15:30', buoc: ['16:10', '16:40', '17:00', '17:25'] },
};
/** Đưa đơn tới trạng thái cuối, ghi giờ cho khớp với buổi đó. */
function choXong(id, ca, ngay, cuoi) {
  const { huy, buoc: [lam, dong, di, giao] } = GIO_MAU[ca];
  const taiQuay = mot('SELECT kieu FROM don WHERE id = ?', id).kieu === 'quay';
  const buoc = [[bep, 'moi', 'dang_lam', lam], [bep, 'dang_lam', 'cho_giao', dong], ...(taiQuay ? [[ship, 'cho_giao', cuoi, giao]] : [[ship, 'cho_giao', 'dang_giao', di], [ship, 'dang_giao', cuoi, giao]])];
  for (const [ai, tu, den, gio] of cuoi === 'huy' ? [[bep, 'moi', 'huy', huy]] : buoc) {
    chuyenTrangThai(ai, id, { tu, den, thanhToan: boc(['tien_mat', 'tien_mat', 'chuyen_khoan']), lyDo: { huy: 'Khách gọi điện xin huỷ', khong_nhan: 'Gọi ba lần không nghe máy' }[den] });
    chay('UPDATE don_su_kien SET luc = ? WHERE id = (SELECT MAX(id) FROM don_su_kien WHERE don_id = ?)', mocGio(ngay, gio) + ngauNhien(12) * 60000, id);
  }
  if (cuoi === 'xong' && ngauNhien(3) > 0) {
    const sao = boc([5, 5, 5, 4, 4, 3]);
    danhGia({ id: mot('SELECT tai_khoan_id AS id FROM don WHERE id = ?', id).id }, id, { sao, loi: boc(KHEN[sao]) });
    chay('UPDATE danh_gia SET luc = ? WHERE don_id = ?', mocGio(ngay, giao) + (30 + ngauNhien(60)) * 60000, id);
  }
}

const nay = maNgay();
const quanTri = tk('quantri');
const ghiChiMau = (ngay, nhom, soTien, noiDung, gio = '14:00') => chay('INSERT INTO khoan_chi (ngay, nhom, so_tien, noi_dung, nguoi_id, tao_luc) VALUES (?, ?, ?, ?, ?, ?)', ngay, nhom, soTien, noiDung, quanTri.id, mocGio(ngay, gio));
giaoDich(() => {
  const cacCa = CAC_CA.filter((ca) => caiDat().caBan.includes(ca) && !(themToi && ca === 'trua'));
  for (let i = 42; i >= 0; i--) {
    const ngay = congNgay(nay, -i);
    if (laNgayNghi(ngay, caiDat())) continue;
    for (const ca of cacCa) {
      if (!i && bayGio() < mocGio(ngay, hetGiao(caiDat(), ca))) continue; // buổi hôm nay chưa giao xong thì để khách đặt thật
      const trua = ca === 'trua';
      const mon = bocMon();
      lenMon({ ngay, ca }, mon);
      lenMon(khoiDau(null).cacBuoi.find((b) => b.ca === ca), mon); // đơn mẫu đặt vào buổi sắp bán rồi mới lùi ngày, nên buổi đó tạm bán đúng các món này
      for (let k = (trua ? 5 + ngauNhien(6) : 3 + ngauNhien(4)) + (i ? 0 : 5); k > 0; k--) choXong(themDon(ca, ngay), ca, ngay, boc([...Array(27).fill('xong'), 'huy', 'huy', 'khong_nhan']));
      const { suat } = mot("SELECT COALESCE(SUM(so_khay), 0) AS suat FROM don WHERE ngay = ? AND ca = ? AND trang_thai <> 'huy'", ngay, ca);
      if (suat && !TRINH_DIEN) ghiChiMau(ngay, 'nguyen_lieu', suat * 19000 + ngauNhien(5) * 1000, trua ? 'Thịt, cá, rau, gạo cho buổi trưa' : 'Thịt, cá, rau mua thêm cho buổi tối', trua ? '14:00' : '18:30');
      if (!TRINH_DIEN) ghiChiMau(ngay, 'nguoi_giao', trua ? 37500 : 25000, trua ? 'Ca trưa, giao 1,5 giờ' : 'Ca tối, giao 1 giờ', trua ? '14:00' : '18:30');
      // Mục Tiền đã cất nên bản trình bày không cần khoản chi và tiền nộp. Buổi hôm trước để chưa nộp, có buổi nộp thiếu, còn lại nộp đủ
      const ma = maBuoi({ ngay, ca });
      if (i > 2 && !TRINH_DIEN) for (const n of doiSoat(new URLSearchParams({ buoi: ma })).nguoi) ghiNopTien(quanTri, n.id, { buoi: ma, daNop: n.tienMat - (i === 9 && n.tienMat >= 5000 ? 5000 : 0), ghiChu: i === 9 ? 'Thiếu tiền lẻ, mai bù' : '' });
      chay('UPDATE nop_tien SET luc = ? WHERE ngay = ? AND ca = ?', mocGio(ngay, trua ? '13:20' : '18:30'), ngay, ca);
    }
    if (i && i % 7 === 5 && !themToi && !TRINH_DIEN) ghiChiMau(ngay, 'hop_dung', 60000, '100 hộp xốp và thìa');
  }
  for (const b of khoiDau(null).cacBuoi) if (cacCa.includes(b.ca) || !b.daLen) lenMon(b, MON_LEN_SAN); // chỉ thêm buổi tối thì món nhân viên đã lên cho buổi trưa giữ nguyên
  for (const { ca } of khoiDau(null).cacBuoi) if (cacCa.includes(ca)) for (let i = 0; i < (ca === 'trua' ? 6 : 4) + (TRINH_DIEN ? 4 : 0); i++) try {
    const id = themDon(ca, '', TRINH_DIEN ? ['quay', 'phong', 'sanh'][i] : '');
    // Lúc trình bày thì để sẵn vài phiếu đã đóng hộp chờ giao, vài phiếu đang làm, cho màn nào cũng có việc
    if (TRINH_DIEN && i < 5) { chuyenTrangThai(bep, id, { tu: 'moi', den: 'dang_lam' }); if (i < 3) chuyenTrangThai(bep, id, { tu: 'dang_lam', den: 'cho_giao' }); }
  } catch { /* người này đủ số đơn cho buổi rồi */ }
});
console.log(themToi ? `Đã thêm ${mot("SELECT COUNT(*) AS n FROM don WHERE ca = 'toi'").n} đơn mẫu buổi tối.` : `Đã tạo ${TK.length} tài khoản và ${mot('SELECT COUNT(*) AS n FROM don').n} đơn mẫu. Mật khẩu nằm trong ${tep}`);
process.exit(0);
