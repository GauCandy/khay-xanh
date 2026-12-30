// Dọn dữ liệu mẫu do mau-thu.mjs tạo ra, để web chỉ còn đơn, khoản chi và khách thật.
//   npm run xoa-mau                      -> bỏ đơn, món đã lên, khoản chi, tiền nộp và khách mẫu. Tài khoản thử (bep, ship, sinhvien1...) vẫn giữ
//   npm run xoa-mau -- --ca-tai-khoan    -> bỏ luôn các tài khoản thử, khi đã có quản trị thật
// Trước khi bỏ thì chép cả cơ sở dữ liệu ra du-lieu/sao-luu/truoc-khi-xoa-mau-*.db, bản này không bao giờ tự bị dọn.
import { join } from 'node:path';
import { THU_MUC, chay, db, giaoDich, mot, nhieu } from './csdl.mjs';
import { maNgay } from './gio.mjs';
import { MON_LEN_SAN, SDT_MAU } from './mau.mjs';

const THU = "(SELECT id FROM tai_khoan WHERE email LIKE '%@khayxanh.test')";
const NHAN_VIEN_THU = "(SELECT id FROM tai_khoan WHERE email IN ('quantri', 'bep', 'ship', 'nhanvienmoi') AND google_id IS NULL)";
const DON_MAU = `(khoa_gui LIKE 'mau-thu-%' OR tai_khoan_id IN ${THU})`;
// Khoản chi ghi từ trang Quản trị luôn có khoa_gui, khoản mẫu thì không
const CHI_MAU = ['Thịt, cá, rau, gạo', 'Thịt, cá, rau, gạo cho buổi trưa', 'Thịt, cá, rau mua thêm cho buổi tối', 'Một ca giao 1,5 giờ', 'Ca trưa, giao 1,5 giờ', 'Ca tối, giao 1 giờ', '100 hộp xốp và thìa'];
const caTaiKhoan = process.argv.includes('--ca-tai-khoan');

if (caTaiKhoan && !mot(`SELECT 1 FROM tai_khoan WHERE vai_tro = 'quan_tri' AND khoa = 0 AND id NOT IN ${NHAN_VIEN_THU} AND id NOT IN ${THU} LIMIT 1`)) {
  console.log('Chưa có quản trị nào ngoài tài khoản thử, xoá hết thì không ai vào được trang Quản trị. Cấp quyền cho một tài khoản thật trước.');
  process.exit(1);
}
const luu = join(THU_MUC, 'sao-luu', `truoc-khi-xoa-mau-${Date.now()}.db`);
db.prepare('VACUUM INTO ?').run(luu);

const dem = {};
const bo = (ten, sql, ...so) => { dem[ten] = (dem[ten] ?? 0) + Number(chay(sql, ...so).changes); };
giaoDich(() => {
  const buoiMau = nhieu("SELECT DISTINCT ngay, ca FROM don WHERE khoa_gui LIKE 'mau-thu-%'");
  const daGiao = nhieu(`SELECT DISTINCT ngay || ca || nguoi_giao_id AS ma FROM don WHERE nguoi_giao_id IS NOT NULL AND ${DON_MAU}`).map((d) => d.ma);
  bo('đơn', `DELETE FROM don WHERE ${DON_MAU}`); // món, sự kiện và đánh giá của đơn đi theo
  // Món mẫu đã lên cũng bỏ, không thì khách thật đặt được món không ai nấu. Buổi có đơn thật, hay buổi sắp bán mà nhân viên đã đổi món, thì giữ
  for (const { ngay, ca } of buoiMau) {
    if (mot('SELECT 1 FROM don WHERE ngay = ? AND ca = ? LIMIT 1', ngay, ca)) continue;
    const len = nhieu('SELECT mon_id AS id FROM lich_mon WHERE ngay = ? AND ca = ?', ngay, ca).map((m) => m.id);
    if (ngay < maNgay() || len.sort().join() === [...MON_LEN_SAN].sort().join()) bo('món đã lên', 'DELETE FROM lich_mon WHERE ngay = ? AND ca = ?', ngay, ca);
  }
  bo('số gọi căng tin mẫu', "DELETE FROM cai_dat WHERE khoa = 'sdtCangTin' AND gia_tri = ?", JSON.stringify(SDT_MAU));
  bo('khoản chi', 'DELETE FROM khoan_chi WHERE khoa_gui IS NULL AND noi_dung IN (SELECT value FROM json_each(?))', JSON.stringify(CHI_MAU));
  // Chỉ bỏ lần nộp của đơn mẫu. Lần nộp thật mà đơn đã bị mở lại rồi huỷ thì phải giữ, vì trang Đối soát đang báo thừa tiền
  const nop = nhieu(`DELETE FROM nop_tien WHERE (nguoi_id IN ${NHAN_VIEN_THU} OR ngay || ca || nguoi_id IN (SELECT value FROM json_each(?)))
    AND NOT EXISTS (SELECT 1 FROM don d WHERE d.ngay = nop_tien.ngay AND d.ca = nop_tien.ca AND d.nguoi_giao_id = nop_tien.nguoi_id AND d.trang_thai IN ('xong', 'khong_nhan', 'dang_giao'))
    RETURNING ngay, da_nop AS nop, (SELECT ten FROM tai_khoan WHERE id = nguoi_id) AS ten`, JSON.stringify(daGiao));
  dem['lần nộp tiền'] = nop.length;
  for (const n of nop) for (const ngay of [n.ngay, n.ngay.split('-').reverse().join('/')]) bo('dòng nhật ký', "DELETE FROM nhat_ky WHERE viec = 'Nhận tiền nộp' AND chi_tiet LIKE ?", `${n.ten}, %${ngay}%đã nộp ${n.nop}đ`);
  const ai = `(SELECT id FROM tai_khoan WHERE email LIKE 'khachmau%@khayxanh.test'${caTaiKhoan ? ` OR id IN ${THU} OR id IN ${NHAN_VIEN_THU}` : ''})`;
  chay(`DELETE FROM phien WHERE tai_khoan_id IN ${ai}`);
  // Tài khoản đã dính vào việc thật (giao đơn thật, ghi khoản chi thật) thì khoá lại chứ không xoá, để sổ sách còn tên người
  const dinh = `(SELECT nguoi_giao_id FROM don WHERE nguoi_giao_id IS NOT NULL UNION SELECT nguoi_id FROM don_su_kien WHERE nguoi_id IS NOT NULL UNION SELECT nguoi_id FROM khoan_chi WHERE nguoi_id IS NOT NULL UNION SELECT nguoi_id FROM nop_tien UNION SELECT nguoi_nhan_id FROM nop_tien WHERE nguoi_nhan_id IS NOT NULL)`;
  bo('tài khoản khoá lại', `UPDATE tai_khoan SET khoa = 1 WHERE khoa = 0 AND id IN ${ai} AND id IN ${dinh}`);
  bo('tài khoản', `DELETE FROM tai_khoan WHERE id IN ${ai} AND id NOT IN ${dinh}`);
  if (db.prepare('PRAGMA foreign_key_check').all().length) throw new Error('Dọn xong mà liên kết giữa các bảng bị hỏng nên đã bỏ, dữ liệu vẫn y như cũ.');
});
console.log(`Đã bỏ ${Object.entries(dem).filter(([, n]) => n).map(([ten, n]) => `${n} ${ten}`).join(', ') || 'không có gì, đây không còn dữ liệu mẫu nào'}.`);
console.log(`Còn lại ${mot('SELECT COUNT(*) AS n FROM don').n} đơn thật, ${mot('SELECT COUNT(*) AS n FROM tai_khoan').n} tài khoản. Bản chép trước khi bỏ: ${luu}`);
process.exit(0);
