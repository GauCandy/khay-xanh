// Việc của quản trị: số liệu, thực đơn, nơi giao, tài khoản, cài đặt, nhật ký.
import { docTuy } from '../public/js/chung/do-uong.js';
import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { THU_MUC_ANH, banLuuMoiNhat, chay, giaoDich, khongDau, mot, nhieu } from './csdl.mjs';
import { caiDat, cungTen, ghiCaiDat, kiemCaiDat, quenCaiDat } from './cai-dat.mjs';
import { CAC_CA, TEN_CA, cacBuoiNhan, cacBuoiToi, congNgay, gioDoc, laNgay, laNgayNghi, maBuoi, maNgay, tenBuoi } from './gio.mjs';
import { TEN_TRANG_THAI, moiDon, timDon } from './don-hang.mjs';
import { loiTrangChu, taDiem, taMon, taMuc } from './khoi-dau.mjs';
import { Loi, chuanSdt, chuoi, coKhoa, loiO, soNguyen } from './loi.mjs';
import { kiemThongTin, laEmail } from './nguoi-dung.mjs';
import { loi } from './loi-co-y.mjs';
import { ghiNhatKy } from './nhat-ky.mjs';
import { bamMatKhau, dongMoiPhien, matKhauTam, taTaiKhoan } from './xac-thuc.mjs';

const SO_VIET = new Intl.NumberFormat('vi-VN'); // tạo mới cho từng số thì chậm hẳn khi xuất nhiều đơn
const tien = (n) => `${SO_VIET.format(n)}đ`;

/** Khoảng ngày lấy từ địa chỉ; mặc định 7 ngày gần nhất tới buổi xa nhất đã có đơn. */
export function docKhoang(tim, soNgay = 7) {
  const nay = maNgay();
  const tu = tim.get('tu') || congNgay(nay, 1 - soNgay);
  const den = tim.get('den') || (mot('SELECT MAX(ngay) AS n FROM don').n > nay ? mot('SELECT MAX(ngay) AS n FROM don').n : nay);
  if (!laNgay(tu) || !laNgay(den)) throw new Loi(400, 'Ngày không hợp lệ.');
  if (tu > den) throw new Loi(400, 'Ngày bắt đầu phải trước ngày kết thúc.');
  return { tu, den };
}
/** Số này đổi mỗi khi có ai ghi gì vào dữ liệu, kể cả ghi từ chương trình khác. Trang Hôm nay hỏi nó vài giây một lần, có đổi mới lấy lại cả trang. */
export const nhip = () => ({ nhip: `${mot('SELECT total_changes() AS n').n}-${mot('PRAGMA data_version').data_version}` });
const docTrang = (tim) => Math.max(1, Math.min(10000, Number.parseInt(tim.get('trang'), 10) || 1));

export function tongQuan(tim) {
  const { tu, den } = docKhoang(tim);
  const k = [tu, den];
  const chinh = mot(`SELECT COALESCE(SUM(trang_thai <> 'huy'), 0) AS don, COALESCE(SUM(CASE WHEN trang_thai <> 'huy' THEN so_khay END), 0) AS suat,
    COALESCE(SUM(CASE WHEN trang_thai = 'xong' THEN tong END), 0) AS daThu, COALESCE(SUM(CASE WHEN trang_thai = 'xong' THEN tien_ship END), 0) AS tienShip,
    COALESCE(SUM(CASE WHEN trang_thai IN ('moi', 'dang_lam', 'cho_giao', 'dang_giao') THEN tong END), 0) AS choThu,
    COALESCE(SUM(trang_thai = 'huy'), 0) AS huy, COALESCE(SUM(trang_thai = 'khong_nhan'), 0) AS khongNhan, COALESCE(SUM(trang_thai = 'xong' OR (trang_thai = 'khong_nhan' AND ${Number(loi('L06'))})), 0) AS xong
    FROM don WHERE ngay BETWEEN ? AND ?`, ...k);
  const theo = new Map(nhieu(`SELECT ngay, COUNT(*) AS don, SUM(trang_thai = 'xong') AS xong, SUM(so_khay) AS suat, SUM(CASE WHEN trang_thai = 'xong' THEN tong ELSE 0 END) AS daThu,
      SUM(ca = 'toi') AS donToi, SUM(CASE WHEN ca = 'toi' AND trang_thai = 'xong' THEN tong ELSE 0 END) AS daThuToi
    FROM don WHERE ngay BETWEEN ? AND ? AND trang_thai <> 'huy' GROUP BY ngay`, ...k).map((d) => [d.ngay, { ...d }]));
  const theoNgay = [];
  for (let n = tu; n <= den && theoNgay.length < 92; n = congNgay(n, 1)) if (theo.has(n) || !laNgayNghi(n, caiDat())) theoNgay.push(theo.get(n) ?? { ngay: n, don: 0, xong: 0, suat: 0, daThu: 0, donToi: 0, daThuToi: 0 });
  return {
    tu, den, ...chinh, theoNgay,
    monChay: nhieu(`SELECT m.ten, m.loai, SUM(m.sl) AS sl FROM don_mon m JOIN don_dong g ON g.id = m.dong_id JOIN don d ON d.id = g.don_id
      WHERE d.ngay BETWEEN ? AND ? AND d.trang_thai <> 'huy' AND m.loai <> 'com' GROUP BY m.mon_id ORDER BY sl DESC, m.ten LIMIT 10`, ...k).map((x) => ({ ...x })),
    theoLoai: nhieu(`SELECT COALESCE(t.loai, CASE t.email_khach WHEN '' THEN 'chua_khai' ELSE 'khach' END) AS loai, COUNT(*) AS don, SUM(d.so_khay) AS suat FROM don d JOIN tai_khoan t ON t.id = d.tai_khoan_id
      WHERE d.ngay BETWEEN ? AND ? AND d.trang_thai <> 'huy' GROUP BY 1 ORDER BY don DESC`, ...k).map((x) => ({ ...x })),
    theoNoi: nhieu("SELECT p.ten, COUNT(*) AS don FROM don d JOIN diem_giao p ON p.id = d.diem_id WHERE d.ngay BETWEEN ? AND ? AND d.trang_thai <> 'huy' GROUP BY p.id ORDER BY don DESC", ...k).map((x) => ({ ...x })),
    danhGia: { ...mot("SELECT COUNT(*) AS so, ROUND(AVG(g.sao), 1) AS trungBinh FROM danh_gia g JOIN don d ON d.id = g.don_id WHERE d.trang_thai = 'xong' AND d.ngay BETWEEN ? AND ?", ...k) },
    choDuyet: mot("SELECT COUNT(*) AS n FROM tai_khoan WHERE vai_tro = 'nguoi_dung' AND loai = 'giao_vien' AND duyet = 0 AND khoa = 0").n,
    saoLuu: banLuuMoiNhat(),
  };
}

const MOI_TRANG = 50;
const docLoc = (tim) => {
  const tt = tim.get('trangThai') || '';
  if (tt && !Object.hasOwn(TEN_TRANG_THAI, tt)) throw new Loi(400, 'Trạng thái không hợp lệ.');
  const ca = tim.get('ca') || '';
  if (ca && !CAC_CA.includes(ca)) throw new Loi(400, 'Buổi không hợp lệ.');
  const tra = tim.get('thanhToan') || '';
  if (tra && !['tien_mat', 'chuyen_khoan'].includes(tra)) throw new Loi(400, 'Cách trả không hợp lệ.');
  return { ...docKhoang(tim), ca, trangThai: tt, thanhToan: tra, tim: khongDau(chuoi(tim.get('tim') ?? '', 60)), tkId: Number.parseInt(tim.get('taiKhoan'), 10) || 0 };
};
export function dsDon(tim) {
  const loc = docLoc(tim);
  const lay = (trang) => ({ ...timDon({ ...loc, boQua: (trang - 1) * MOI_TRANG, lay: MOI_TRANG }), trang });
  let kq = lay(docTrang(tim));
  const soTrang = Math.max(1, Math.ceil(kq.tong / MOI_TRANG));
  if (kq.trang > soTrang) kq = lay(soTrang); // đang ở trang cuối mà đơn vừa chuyển bước hết
  return { ...kq, tu: loc.tu, den: loc.den, soTrang };
}

/** Ô bắt đầu bằng = + - @ bị Excel hiểu là công thức, nên thêm dấu nháy đơn ở trước. */
export const thanhCsv = (bang) => `\ufeff${bang.map((h) => h.map(oCsv).join(',')).join('\r\n')}\r\n`;
const oCsv = (x) => { const s = String(x ?? ''); return `"${(typeof x === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
/** Đơn đã huỷ vẫn có tên trong tệp nhưng không vào dòng Cộng, để số cuối tệp bằng số trên màn. Cột Đã thu chỉ có số ở đơn đã giao. */
export async function xuatCsv(tim) {
  const dau = ['Ngày giao', 'Buổi', 'Số phiếu', 'Đặt lúc', 'Trạng thái', 'Người nhận', 'Số điện thoại', 'Nơi nhận', 'Giờ giao', 'Món', 'Số suất', 'Tiền món', 'Tiền ship', 'Tổng', 'Đã thu', 'Người giao', 'Lời nhắn', 'Lý do'];
  const bang = [dau];
  const cong = [0, 0, 0, 0, 0];
  for await (const d of moiDon(docLoc(tim))) {
    const so = [d.soKhay, d.tienMon, d.tienShip, d.tong, d.trangThai === 'xong' ? d.tong : ''];
    if (d.trangThai !== 'huy') so.forEach((n, i) => { cong[i] += Number(n); });
    bang.push([d.ngay, TEN_CA[d.ca], d.so, gioDoc(d.taoLuc - (loi('L07') ? 7 * 3600e3 : 0)), TEN_TRANG_THAI[d.trangThai], d.ten, d.sdt, d.noi, `${d.me.tu} - ${d.me.den}`,
      d.dong.map((g) => (g.loai === 'suat' ? `${g.ten}${g.cua ? ` của ${g.cua}` : ''} ${tien(g.gia)}: ${g.chiTiet}` : `${g.sl} ${g.ten}`)).join('; '), ...so,
      d.nguoiGiao?.ten ?? '', d.ghiChu, d.lyDo]);
  }
  bang.push(['Cộng', '', '', '', 'Không tính đơn đã huỷ', '', '', '', '', '', ...cong, '', '', '']);
  return bang;
}

// ---------- Thực đơn ----------
const maTu = (ten, bang) => {
  const goc = khongDau(ten).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'moi';
  let ma = goc;
  // com-trang là mã của phần cơm có sẵn trong mọi khay
  for (let i = 2; ma === 'com-trang' || mot(`SELECT 1 FROM ${bang} WHERE id = ?`, ma); i++) ma = `${goc}-${i}`;
  return ma;
};
/** Các buổi khách đang đặt được, kèm mã món đã lên và món đã báo hết, để kho món ghi được món nào đang bán. */
const buoiDangNhan = () => cacBuoiNhan(caiDat()).map(({ ngay, ca }) => {
  const ma = (bang) => nhieu(`SELECT mon_id AS id FROM ${bang} WHERE ngay = ? AND ca = ?`, ngay, ca).map((d) => d.id);
  return { ma: maBuoi({ ngay, ca }), ngay, ca, len: ma('lich_mon'), het: ma('het_mon') };
});
export const xemThucDon = () => ({
  nay: maNgay(), cacBuoi: buoiDangNhan(),
  mon: nhieu('SELECT * FROM mon WHERE da_xoa = 0 ORDER BY loai, thu_tu, ten').map(taMon),
  mucSuat: nhieu('SELECT * FROM muc_suat ORDER BY gia').map(taMuc),
});
/** Dòng đang mang đúng tên vừa đặt. Tên để nguyên như cũ thì không xét, để món lỡ trùng từ trước vẫn sửa được phần khác. */
const trungTen = (ten, cu, ds) => (ten === cu?.ten ? undefined : ds.find((x) => x.id !== cu?.id && cungTen(x.ten, ten)));
function kiemMon(yc, cu) {
  const o = {};
  const t = { loai: cu?.loai ?? yc.loai, ten: cu?.ten, gia: cu?.gia ?? 0, anh: cu?.anh ?? '', bat: cu?.bat ?? '', bang: cu?.bang ?? 0, dang_ban: cu?.dang_ban ?? 1, thu_tu: cu?.thu_tu, mo_ta: cu?.mo_ta ?? '', tuy: cu?.tuy ?? '', anh_lon: cu?.anh_lon ?? '' };
  if (!['man', 'rau', 'canh', 'nuoc'].includes(t.loai)) o.loai = 'Chọn nhóm món.';
  if (!cu || 'ten' in yc) { t.ten = chuoi(yc.ten, 60); if (!t.ten) o.ten = 'Nhập tên món.'; }
  const trung = !o.loai && !o.ten && trungTen(t.ten, cu, nhieu('SELECT id, ten, gia, dang_ban FROM mon WHERE loai = ? AND da_xoa = 0', t.loai));
  if (trung) o.ten = t.loai === 'nuoc' ? `Đã có ${trung.ten}, giá ${tien(trung.gia)}. Sửa giá ở dòng đó.` : `Đã có ${trung.ten}${trung.dang_ban ? '' : ', đang ngừng dùng'}. Sửa món đó hoặc đặt tên khác.`;
  if ('moTa' in yc) t.mo_ta = chuoi(yc.moTa, 160);
  if ('tuy' in yc) t.tuy = t.loai === 'nuoc' ? [...new Set(docTuy(yc.tuy))].join(',') : '';
  if ('anhLon' in yc) { t.anh_lon = chuoi(yc.anhLon, 80); if (t.anh_lon && !/^(tai-len\/[a-z0-9]+\.(webp|png|jpg)|[a-z0-9-]+)$/.test(t.anh_lon)) o.anhLon = 'Tên ảnh không hợp lệ.'; }
  if (t.loai === 'nuoc') {
    if (!cu || 'gia' in yc) { t.gia = yc.gia; if (!soNguyen(yc.gia, 0, 1_000_000)) o.gia = 'Nhập giá bằng đồng, ví dụ 11000.'; else if (yc.gia > 0 && yc.gia < 1000) o.gia = `Giá tính bằng đồng. Ý bạn là ${tien(yc.gia * 1000)}?`; }
    if ('bang' in yc) t.bang = Number(Boolean(yc.bang));
  } else { t.gia = 0; t.bang = 0; }
  for (const k of ['anh', 'bat']) if (k in yc) { t[k] = chuoi(yc[k], 80); if (t[k] && !/^(tai-len\/)?[a-z0-9-]+(\.(webp|png|jpg))?$/.test(t[k])) o[k] = 'Tên hình không hợp lệ.'; }
  if ('dangBan' in yc) t.dang_ban = Number(Boolean(yc.dangBan));
  if ('thuTu' in yc) { t.thu_tu = yc.thuTu; if (!soNguyen(yc.thuTu, 0, 10000)) o.thuTu = 'Thứ tự phải là số từ 0.'; }
  if (Object.keys(o).length) throw loiO(o);
  return t;
}
export function themMon(toi, yc) {
  const t = kiemMon(yc);
  const id = maTu(t.ten, 'mon');
  t.thu_tu ??= mot('SELECT COALESCE(MAX(thu_tu), 0) + 1 AS n FROM mon').n;
  chay('INSERT INTO mon (id, loai, ten, gia, anh, bat, bang, thu_tu, dang_ban, mo_ta, tuy, anh_lon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', id, t.loai, t.ten, t.gia, t.anh, t.bat, t.bang, t.thu_tu, t.dang_ban, t.mo_ta, t.tuy, t.anh_lon);
  ghiNhatKy(toi, 'Thêm món', t.ten);
  return { mon: taMon(mot('SELECT * FROM mon WHERE id = ?', id)) };
}
const layMon = (id) => mot('SELECT * FROM mon WHERE id = ? AND da_xoa = 0', id) ?? (() => { throw new Loi(404, 'Không có món này.'); })();
export function suaMon(toi, id, yc) {
  const cu = layMon(id);
  const t = kiemMon(yc, cu);
  chay('UPDATE mon SET ten = ?, gia = ?, anh = ?, bat = ?, bang = ?, dang_ban = ?, thu_tu = ?, mo_ta = ?, tuy = ?, anh_lon = ? WHERE id = ?', t.ten, t.gia, t.anh, t.bat, t.bang, t.dang_ban, t.thu_tu, t.mo_ta, t.tuy, t.anh_lon, id);
  const doi = [t.ten !== cu.ten && `tên "${cu.ten}" thành "${t.ten}"`, t.gia !== cu.gia && `giá ${tien(cu.gia)} thành ${tien(t.gia)}`, t.dang_ban !== cu.dang_ban && (t.dang_ban ? 'bán lại' : 'ngừng bán'),
    t.tuy !== cu.tuy && 'đổi phần khách được chọn', t.anh_lon !== cu.anh_lon && (t.anh_lon ? 'đổi ảnh chụp' : 'bỏ ảnh chụp')].filter(Boolean);
  ghiNhatKy(toi, 'Sửa món', `${cu.ten}${doi.length ? `: ${doi.join(', ')}` : ''}`);
  return { mon: taMon(mot('SELECT * FROM mon WHERE id = ?', id)) };
}
/** Xóa mềm: đơn cũ vẫn giữ tên món, chỉ không còn trong thực đơn. */
export function xoaMon(toi, id) {
  const m = layMon(id);
  if (caiDat().goiY.mon.includes(id) || caiDat().goiY.canh === id) throw new Loi(409, `${m.ten} đang nằm trong khay gợi ý. Đổi khay gợi ý trước rồi xoá.`);
  if (m.loai === 'canh' && mot("SELECT COUNT(*) AS n FROM mon WHERE loai = 'canh' AND da_xoa = 0").n <= 1) throw new Loi(409, 'Phải còn ít nhất một món canh.');
  // Buổi sắp bán mà mất món mặn cuối cùng thì thành buổi chưa lên món, khách đang đặt dở bị chặn ngang, nên không cho xoá.
  // Buổi đã giao xong hay đã tắt trong Cài đặt thì bỏ qua, vì không còn chỗ nào để chọn thêm món cho nó
  const sapBan = new Set(cacBuoiToi(caiDat(), 60).map(maBuoi));
  const buoi = m.loai === 'man' && m.dang_ban && nhieu(`SELECT l.ngay, l.ca FROM lich_mon l WHERE l.mon_id = ? AND l.ngay >= ? AND NOT EXISTS (
    SELECT 1 FROM lich_mon k JOIN mon x ON x.id = k.mon_id WHERE k.ngay = l.ngay AND k.ca = l.ca AND k.mon_id <> l.mon_id AND x.loai = 'man' AND x.dang_ban = 1) ORDER BY l.ngay, l.ca DESC`, id, maNgay()).find((b) => sapBan.has(maBuoi(b)));
  if (buoi) throw new Loi(409, `Buổi ${tenBuoi(buoi)} chỉ có ${m.ten} là món mặn. Chọn thêm món cho buổi đó rồi xoá.`);
  giaoDich(() => {
    chay('UPDATE mon SET da_xoa = 1, dang_ban = 0 WHERE id = ?', id);
    chay('DELETE FROM lich_mon WHERE mon_id = ? AND ngay >= ?', id, maNgay());
    ghiNhatKy(toi, 'Xoá món', m.ten);
  });
  return {};
}
function kiemMuc(yc, cu) {
  const t = { gia: yc.gia ?? cu?.gia, man: yc.man ?? cu?.man, rau: yc.rau ?? cu?.rau, dang_ban: 'dangBan' in yc ? Number(Boolean(yc.dangBan)) : cu?.dang_ban ?? 1 };
  const o = {};
  if (!soNguyen(t.gia, 1000, 1_000_000)) o.gia = 'Nhập giá suất bằng đồng, từ 1.000đ.';
  if (!soNguyen(t.man, 0, 4)) o.man = 'Khay chỉ đủ chỗ cho 0 đến 4 phần món mặn.';
  if (!soNguyen(t.rau, 0, 2)) o.rau = 'Khay chỉ đủ chỗ cho 0 đến 2 phần rau.';
  if (!Object.keys(o).length && t.man + t.rau === 0) o.man = 'Suất phải có ít nhất một món.';
  if (Object.keys(o).length) throw loiO(o);
  return t;
}
const conMucKhac = (id) => mot('SELECT COUNT(*) AS n FROM muc_suat WHERE dang_ban = 1 AND id <> ?', id).n > 0;
export function ghiMuc(toi, id, yc) {
  const cu = id ? mot('SELECT * FROM muc_suat WHERE id = ?', id) : null;
  if (id && !cu) throw new Loi(404, 'Không có mức suất này.');
  const t = kiemMuc(yc, cu);
  if (cu && !t.dang_ban && !conMucKhac(id)) throw new Loi(409, 'Phải còn ít nhất một mức suất đang bán.');
  const { goiY } = caiDat();
  if (cu && goiY.muc === id) {
    const dem = (loai) => goiY.mon.filter((x) => mot('SELECT loai FROM mon WHERE id = ?', x)?.loai === loai).length;
    if (!t.dang_ban || dem('man') > t.man || dem('rau') > t.rau) throw new Loi(409, 'Mức suất này đang dùng cho khay gợi ý. Đổi khay gợi ý trước rồi sửa.');
  }
  const ma = id ?? maTu(`s${t.gia / 1000}`, 'muc_suat');
  chay('INSERT INTO muc_suat (id, gia, man, rau, dang_ban) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET gia = excluded.gia, man = excluded.man, rau = excluded.rau, dang_ban = excluded.dang_ban', ma, t.gia, t.man, t.rau, t.dang_ban);
  ghiNhatKy(toi, id ? 'Sửa mức suất' : 'Thêm mức suất', `${tien(t.gia)}: ${t.man} mặn, ${t.rau} rau`);
  return xemThucDon();
}
export function xoaMuc(toi, id) {
  const m = mot('SELECT * FROM muc_suat WHERE id = ?', id);
  if (!m) throw new Loi(404, 'Không có mức suất này.');
  if (!conMucKhac(id)) throw new Loi(409, 'Phải còn ít nhất một mức suất đang bán.');
  if (caiDat().goiY.muc === id) throw new Loi(409, 'Mức suất này đang dùng cho khay gợi ý. Đổi khay gợi ý trước rồi xoá.');
  chay('DELETE FROM muc_suat WHERE id = ?', id);
  ghiNhatKy(toi, 'Xoá mức suất', tien(m.gia));
  return xemThucDon();
}

/** Nhận hình món đã tách nền. Nhìn vào chính nội dung tệp chứ không tin tên hay loại tệp gửi lên. */
export async function taiAnh(toi, than) {
  const loai = than.subarray(0, 4).toString('latin1') === 'RIFF' && than.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp'
    : than.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png'
      : than.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'jpg' : '';
  if (!loai) throw new Loi(415, 'Chỉ nhận hình webp, png hoặc jpg.');
  const ten = `${maNgay().replaceAll('-', '')}${randomBytes(5).toString('hex')}.${loai}`; // tám số đầu là ngày chụp, trang khách đọc để ghi dưới ảnh
  await writeFile(join(THU_MUC_ANH, ten), than);
  ghiNhatKy(toi, 'Tải hình món', ten);
  return { anh: `tai-len/${ten}` };
}

// ---------- Nơi giao ----------
export const dsDiem = () => ({ diem: nhieu('SELECT * FROM diem_giao WHERE da_xoa = 0 ORDER BY kieu DESC, thu_tu, ten').map(taDiem) });
const conDiemKhac = (id) => { if (!mot('SELECT 1 FROM diem_giao WHERE da_xoa = 0 AND dang_dung = 1 AND id <> ? LIMIT 1', id)) throw new Loi(409, 'Phải còn ít nhất một nơi giao đang dùng, không thì không ai đặt được cơm.'); };
export function ghiDiem(toi, id, yc) {
  const cu = id ? mot('SELECT * FROM diem_giao WHERE id = ? AND da_xoa = 0', id) : null;
  if (id && !cu) throw new Loi(404, 'Không có nơi giao này.');
  const t = {
    kieu: yc.kieu ?? cu?.kieu, ten: 'ten' in yc ? chuoi(yc.ten, 60) : cu?.ten, hoi: 'hoi' in yc ? chuoi(yc.hoi, 60) : cu?.hoi ?? '', vi_du: 'viDu' in yc ? chuoi(yc.viDu, 60) : cu?.vi_du ?? '',
    danh_cho: yc.danhCho ?? cu?.danh_cho ?? 'tat_ca', thu_tu: yc.thuTu ?? cu?.thu_tu ?? mot('SELECT COALESCE(MAX(thu_tu), 0) + 1 AS n FROM diem_giao').n, dang_dung: 'dangDung' in yc ? Number(Boolean(yc.dangDung)) : cu?.dang_dung ?? 1,
  };
  const o = {};
  if (!['quay', 'sanh', 'phong'].includes(t.kieu)) o.kieu = 'Chọn tự ra quầy lấy, nhận ở sảnh hay giao tận phòng.';
  if (!t.ten) o.ten = 'Nhập tên nơi giao.';
  else if (!o.kieu) {
    const trung = trungTen(t.ten, cu?.kieu === t.kieu ? cu : null, nhieu('SELECT id, ten FROM diem_giao WHERE kieu = ? AND da_xoa = 0', t.kieu)); // sảnh và phòng trùng tên thì khách vẫn phân biệt được
    if (trung) o.ten = `Đã có ${trung.ten}. Đặt tên khác để khỏi lẫn.`;
  }
  if (!['tat_ca', 'sinh_vien', 'giao_vien'].includes(t.danh_cho)) o.danhCho = 'Chọn ai được giao tới đây.';
  if (!soNguyen(t.thu_tu, 0, 10000)) o.thuTu = 'Thứ tự phải là số từ 0.';
  if (Object.keys(o).length) throw loiO(o);
  if (t.kieu === 'phong' && !t.hoi) t.hoi = 'Phòng số mấy?';
  const phongSan = 'phongSan' in yc && Array.isArray(yc.phongSan) ? yc.phongSan.map((x) => chuoi(x, 60).replaceAll(';', ',')).filter(Boolean).slice(0, 20).join(';') : cu?.phong_san ?? '';
  t.phong_san = t.kieu === 'phong' ? phongSan : '';
  if (t.kieu !== 'phong') { t.hoi = ''; t.vi_du = ''; }
  if (cu?.dang_dung && !t.dang_dung) conDiemKhac(id);
  if (cu) chay('UPDATE diem_giao SET kieu = ?, ten = ?, hoi = ?, vi_du = ?, danh_cho = ?, thu_tu = ?, dang_dung = ?, phong_san = ? WHERE id = ?', t.kieu, t.ten, t.hoi, t.vi_du, t.danh_cho, t.thu_tu, t.dang_dung, t.phong_san, id);
  else chay('INSERT INTO diem_giao (id, kieu, ten, hoi, vi_du, danh_cho, thu_tu, dang_dung, phong_san) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', maTu(t.ten, 'diem_giao'), t.kieu, t.ten, t.hoi, t.vi_du, t.danh_cho, t.thu_tu, t.dang_dung, t.phong_san);
  ghiNhatKy(toi, cu ? 'Sửa nơi giao' : 'Thêm nơi giao', t.ten);
  return dsDiem();
}
export function xoaDiem(toi, id) {
  const d = mot('SELECT * FROM diem_giao WHERE id = ? AND da_xoa = 0', id);
  if (!d) throw new Loi(404, 'Không có nơi giao này.');
  conDiemKhac(id);
  chay('UPDATE diem_giao SET da_xoa = 1, dang_dung = 0 WHERE id = ?', id);
  ghiNhatKy(toi, 'Xoá nơi giao', d.ten);
  return dsDiem();
}

// ---------- Tài khoản ----------
export function dsTaiKhoan(tim) {
  const trang = docTrang(tim);
  const dk = ["email_khach = ''"]; // khách đặt không cần tài khoản thì xem ở mục Đơn hàng
  const so = [];
  const them = (cot, ten, cho) => { const v = tim.get(ten); if (v && cho.includes(v)) { dk.push(`${cot} = ?`); so.push(v); } };
  them('vai_tro', 'vaiTro', ['quan_tri', 'nhan_vien', 'nguoi_dung']);
  them('loai', 'loai', ['sinh_vien', 'giao_vien']);
  if (tim.get('choDuyet') === '1') dk.push("vai_tro = 'nguoi_dung' AND loai = 'giao_vien' AND duyet = 0");
  if (tim.get('khoa') === '1') dk.push('khoa = 1');
  const go = chuoi(tim.get('tim') ?? '', 60);
  const chu = (loi('L12') ? go.toLowerCase() : khongDau(go)).replace(/[%_]/g, '');
  if (chu) { dk.push('(khong_dau(ten) LIKE ? OR khong_dau(email) LIKE ? OR khong_dau(ma_so) LIKE ? OR sdt LIKE ?)'); so.push(...Array(3).fill(`%${chu}%`), `%${/^[\d\s.+()-]*\d[\d\s.+()-]*$/.test(go) ? chuanSdt(go).replace(/\D/g, '') : chu}%`); }
  const loc = dk.join(' AND ');
  const tong = mot(`SELECT COUNT(*) AS n FROM tai_khoan WHERE ${loc}`, ...so).n;
  return {
    taiKhoan: nhieu(`SELECT t.*, (SELECT COUNT(*) FROM don d WHERE d.tai_khoan_id = t.id AND d.trang_thai <> 'huy') AS so_don, (SELECT COUNT(*) FROM don d WHERE d.tai_khoan_id = t.id AND d.trang_thai = 'huy') AS so_huy, (SELECT COUNT(*) FROM don d WHERE d.tai_khoan_id = t.id AND d.trang_thai = 'khong_nhan') AS khong_nhan
      FROM tai_khoan t WHERE ${loc} ORDER BY CASE vai_tro WHEN 'quan_tri' THEN 0 WHEN 'nhan_vien' THEN 1 ELSE 2 END, id DESC LIMIT ? OFFSET ?`, ...so, MOI_TRANG, (trang - 1) * MOI_TRANG)
      .map((t) => ({ ...taTaiKhoan(t), soDon: t.so_don, soHuy: t.so_huy, khongNhan: t.khong_nhan })),
    tong, trang, soTrang: Math.max(1, Math.ceil(tong / MOI_TRANG)),
  };
}
const TEN_VAI = { quan_tri: 'Quản trị', nhan_vien: 'Nhân viên', nguoi_dung: 'Người dùng' };
export async function taoTaiKhoan(toi, yc) {
  const o = {};
  const email = chuoi(yc.email, 121).toLowerCase();
  if (!laEmail(email) && !/^[a-z0-9][a-z0-9._-]{2,39}$/.test(email)) o.email = 'Nhập email, hoặc tên đăng nhập không dấu từ 3 ký tự.';
  if (!coKhoa(TEN_VAI, yc.vaiTro)) o.vaiTro = 'Chọn quyền cho tài khoản.';
  const t = kiemThongTin({ ten: yc.ten ?? '', sdt: yc.sdt ?? '', maSo: yc.maSo ?? '', donVi: yc.donVi ?? '', ...(yc.vaiTro === 'nguoi_dung' && { loai: yc.loai }) }, o);
  if (!o.email && mot('SELECT 1 FROM tai_khoan WHERE email = ?', email)) o.email = 'Email hoặc tên đăng nhập này đã có tài khoản.';
  if (Object.keys(o).length) throw loiO(o);
  const mk = matKhauTam();
  const bam = await bamMatKhau(mk);
  const { changes, lastInsertRowid } = chay(`INSERT INTO tai_khoan (email, mat_khau, ten, sdt, vai_tro, loai, ma_so, don_vi, phai_doi_mk, nguon, tao_luc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'quan_tri', ?) ON CONFLICT (email) DO NOTHING`,
    email, bam, t.ten, t.sdt, yc.vaiTro, t.loai ?? null, t.ma_so, t.don_vi, Date.now());
  if (!changes) throw loiO({ email: 'Email hoặc tên đăng nhập này đã có tài khoản.' });
  ghiNhatKy(toi, 'Tạo tài khoản', `${email}, ${TEN_VAI[yc.vaiTro]}`);
  return { taiKhoan: taTaiKhoan(mot('SELECT * FROM tai_khoan WHERE id = ?', Number(lastInsertRowid))), matKhauTam: mk };
}
const layTk = (id) => mot('SELECT * FROM tai_khoan WHERE id = ?', id) ?? (() => { throw new Loi(404, 'Không có tài khoản này.'); })();
export function suaTaiKhoan(toi, id, yc) {
  return giaoDich(() => {
    const cu = layTk(id);
    const o = {};
    const t = kiemThongTin(Object.fromEntries(Object.entries(yc).filter(([k]) => ['ten', 'sdt', 'loai', 'maSo', 'donVi'].includes(k))), o);
    if ('vaiTro' in yc) { t.vai_tro = yc.vaiTro; if (!coKhoa(TEN_VAI, yc.vaiTro)) o.vaiTro = 'Chọn quyền cho tài khoản.'; }
    for (const [k, cot] of [['khoa', 'khoa'], ['duyet', 'duyet']]) if (k in yc) t[cot] = Number(Boolean(yc[k]));
    if (Object.keys(o).length) throw loiO(o);
    // Sinh viên không cần xác nhận; để sót "chờ xác nhận" thì người này không đặt được tới nơi dành cho sinh viên
    if (t.loai === 'sinh_vien' && t.loai !== cu.loai) t.duyet ??= 1;
    const matQuyen = (t.vai_tro && t.vai_tro !== cu.vai_tro) || (t.khoa && !cu.khoa);
    if (matQuyen && cu.id === toi.id) throw new Loi(409, 'Bạn không tự khoá hay đổi quyền của chính mình được. Nhờ một quản trị khác.');
    for (const [cot, gt] of Object.entries(t)) chay(`UPDATE tai_khoan SET ${cot} = ? WHERE id = ?`, gt, id);
    if (matQuyen) dongMoiPhien(id);
    const doi = [t.vai_tro && t.vai_tro !== cu.vai_tro && `quyền ${TEN_VAI[cu.vai_tro]} thành ${TEN_VAI[t.vai_tro]}`, 'khoa' in t && t.khoa !== cu.khoa && (t.khoa ? 'khoá' : 'mở khoá'), 'duyet' in t && t.duyet !== cu.duyet && (t.duyet ? 'xác nhận giáo viên' : 'bỏ xác nhận giáo viên')].filter(Boolean);
    ghiNhatKy(toi, 'Sửa tài khoản', `${cu.email}${doi.length ? `: ${doi.join(', ')}` : ''}`);
    return { taiKhoan: taTaiKhoan(layTk(id)) };
  });
}
export async function datLaiMatKhau(toi, id) {
  const tk = layTk(id);
  if (tk.email_khach) throw new Loi(409, 'Đây là khách đặt không cần tài khoản nên không có mật khẩu.');
  if (tk.id === toi.id) throw new Loi(409, 'Đổi mật khẩu của chính bạn ở mục Tài khoản của tôi.');
  const mk = matKhauTam();
  // Bấm hai lần liền thì chỉ lần đầu có tác dụng, để mật khẩu tạm đang hiện trên màn hình luôn là mật khẩu đúng
  if (!chay('UPDATE tai_khoan SET mat_khau = ?, phai_doi_mk = 1 WHERE id = ? AND mat_khau IS ?', await bamMatKhau(mk), id, tk.mat_khau).changes) throw new Loi(409, 'Mật khẩu của tài khoản này vừa được đổi. Tải lại trang rồi thử lại.', { ma: 'da-doi' });
  dongMoiPhien(id);
  ghiNhatKy(toi, 'Đặt lại mật khẩu', tk.email);
  return { matKhauTam: mk };
}

// ---------- Cài đặt, đánh giá, nhật ký ----------
const TEN_CAI_DAT = {
  caBan: 'buổi nhận đơn', chotDon: 'giờ chốt đơn buổi trưa', chotDonToi: 'giờ chốt đơn buổi tối', meGiao: 'khung giờ giao buổi trưa', meGiaoToi: 'khung giờ giao buổi tối', nghiTuan: 'ngày nghỉ trong tuần', nghiLe: 'ngày nghỉ lễ', phi: 'tiền ship', toiDaKhay: 'số khay mỗi đơn', toiDaCom: 'số phần cơm mỗi khay', toiDaNuoc: 'số ly nước mỗi đơn',
  suatToiDa: 'số suất buổi trưa', suatToiDaToi: 'số suất buổi tối', donToiDa: 'số đơn mỗi người', tamNgung: 'tạm ngừng nhận đơn', dongNgay: 'ngày nghỉ đột xuất', themNuoc: 'món gọi thêm cho nước', diaChi: 'địa chỉ căng tin', loiNhan: 'thông báo đầu trang', sdtCangTin: 'số điện thoại căng tin', tenMienEmail: 'tên miền email', choKhach: 'đặt không cần tài khoản',
  googleClientId: 'Google Client ID', nganHang: 'tài khoản nhận chuyển khoản', noelDen: 'ngày tắt trang trí', goiY: 'khay gợi ý',
};
/** Ghi cả giá trị cũ và mới, để sau này còn biết ai đổi gì từ bao nhiêu sang bao nhiêu. */
function ghiDoiCaiDat(toi, cu, dung) {
  const chu = (v) => (typeof v === 'boolean' ? (v ? 'bật' : 'tắt') : typeof v === 'string' ? v || 'trống' : JSON.stringify(v));
  const doi = Object.keys(dung).filter((k) => JSON.stringify(cu[k]) !== JSON.stringify(dung[k])).map((k) => `${TEN_CAI_DAT[k] ?? k}: ${chu(cu[k])} thành ${chu(dung[k])}`);
  if (doi.length) ghiNhatKy(toi, 'Sửa cài đặt', doi.join('; ').slice(0, 1000));
}
export function suaCaiDat(toi, yc) {
  const { dung, cacLoi } = kiemCaiDat(yc);
  if (Object.keys(cacLoi).length) throw loiO(cacLoi);
  try {
    giaoDich(() => { const cu = caiDat(); ghiCaiDat(dung); ghiDoiCaiDat(toi, cu, dung); });
  } finally { quenCaiDat(); }
  return { caiDat: caiDat() };
}
export function dsDanhGia(tim) {
  const trang = docTrang(tim);
  const tong = mot("SELECT COUNT(*) AS n FROM danh_gia g JOIN don d ON d.id = g.don_id WHERE d.trang_thai = 'xong'").n;
  return {
    danhGia: nhieu(`SELECT g.don_id AS donId, g.sao, g.loi, g.luc, g.an, d.so, d.ngay, d.ca, d.ten FROM danh_gia g JOIN don d ON d.id = g.don_id WHERE d.trang_thai = 'xong' ORDER BY g.luc DESC LIMIT ? OFFSET ?`, MOI_TRANG, (trang - 1) * MOI_TRANG).map((x) => ({ ...x, an: Boolean(x.an) })),
    trangChu: loiTrangChu().map((x) => x.don_id), tong, trang, soTrang: Math.max(1, Math.ceil(tong / MOI_TRANG)),
  };
}
/** Ẩn một lời khỏi trang chủ hay cho hiện lại. Sao thì vẫn tính, để không ai ẩn lời chê mà nâng được điểm. */
export function anDanhGia(toi, id, { an }) {
  const d = mot('SELECT d.so, d.ngay, d.ca FROM danh_gia g JOIN don d ON d.id = g.don_id WHERE g.don_id = ?', id);
  if (!d) throw new Loi(404, 'Không có đánh giá này.');
  if (typeof an !== 'boolean') throw new Loi(400, 'Chưa rõ ẩn hay hiện lời này.');
  chay('UPDATE danh_gia SET an = ? WHERE don_id = ?', Number(an), id);
  ghiNhatKy(toi, an ? 'Ẩn lời đánh giá' : 'Hiện lại lời đánh giá', `Phiếu số ${d.so}, buổi ${tenBuoi(d)}`);
  return { an };
}
export function dsNhatKy(tim) {
  const trang = docTrang(tim);
  const tong = mot('SELECT COUNT(*) AS n FROM nhat_ky').n;
  return { nhatKy: nhieu('SELECT id, luc, ten, viec, chi_tiet AS chiTiet FROM nhat_ky ORDER BY id DESC LIMIT ? OFFSET ?', MOI_TRANG, (trang - 1) * MOI_TRANG).map((x) => ({ ...x })), tong, trang, soTrang: Math.max(1, Math.ceil(tong / MOI_TRANG)) };
}
