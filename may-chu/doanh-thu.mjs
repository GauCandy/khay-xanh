// Doanh thu, khoản chi và đối soát tiền mặt với người giao.
// Doanh thu chỉ tính đơn đã giao xong (đã thu tiền), ghi vào ngày giao chứ không phải ngày đặt.
import { chay, giaoDich, mot, nhieu } from './csdl.mjs';
import { CAC_CA, TEN_CA, bayGio, congNgay, docBuoi, gioDoc, laNgay, laNgayNghi, maBuoi, maNgay, tenBuoi } from './gio.mjs';
import { caiDat } from './cai-dat.mjs';
import { Loi, chuoi, coKhoa, loiO, soNguyen } from './loi.mjs';
import { loi } from './loi-co-y.mjs';
import { ghiNhatKy } from './nhat-ky.mjs';

export const NHOM_CHI = { nguyen_lieu: 'Nguyên liệu', hop_dung: 'Hộp và đồ dùng', nguoi_giao: 'Trả người giao', dien_nuoc: 'Điện, nước, ga', khac: 'Khác' };
const TOI_DA_NGAY = 400;

const thuHai = (ngay) => congNgay(ngay, -((new Date(`${ngay}T00:00:00Z`).getUTCDay() + (loi('L17') ? 0 : 6)) % 7));
const DAU_KY = { ngay: (n) => n, tuan: thuHai, thang: (n) => `${n.slice(0, 7)}-01` };
const cuoiThang = (n) => congNgay(`${congNgay(`${n.slice(0, 7)}-28`, 4).slice(0, 7)}-01`, -1);
const CUOI_KY = { ngay: (n) => n, tuan: (n) => congNgay(n, 6), thang: cuoiThang };
const soNgay = (tu, den) => Math.round((Date.parse(den) - Date.parse(tu)) / 864e5) + 1;

/** Khoảng ngày của báo cáo; mặc định từ đầu tháng tới hôm nay. */
function docKhoang(tim) {
  const den = tim.get('den') || maNgay();
  const tu = tim.get('tu') || `${den.slice(0, 7)}-01`;
  if (!laNgay(tu) || !laNgay(den)) throw new Loi(400, 'Ngày không hợp lệ.');
  if (tu > den) throw new Loi(400, 'Ngày bắt đầu phải trước ngày kết thúc.');
  if (soNgay(tu, den) > TOI_DA_NGAY) throw new Loi(400, `Mỗi lần xem nhiều nhất ${TOI_DA_NGAY} ngày.`);
  return { tu, den };
}

const RONG = { don: 0, suat: 0, tienSuat: 0, tienNuoc: 0, tienShip: 0, thu: 0, thuTrua: 0, thuToi: 0, tienMat: 0, chuyenKhoan: 0, choThu: 0, matThu: 0, donMat: 0, chi: 0, soBuoi: 0 };
const cong = (a, b) => Object.fromEntries(Object.keys(RONG).map((k) => [k, a[k] + (b[k] ?? 0)]));

/** Số liệu từng ngày và từng ca trong khoảng. Mọi con số khác của báo cáo đều cộng lên từ đây. */
function theoTungNgay(tu, den) {
  const ngay = new Map();
  const ca = Object.fromEntries(CAC_CA.map((c) => [c, { ...RONG }]));
  const vao = (n, c, so) => { ngay.set(n, cong(ngay.get(n) ?? RONG, so)); if (c) ca[c] = cong(ca[c], so); };
  for (const d of nhieu(`SELECT ngay, ca,
      COUNT(*) FILTER (WHERE trang_thai = 'xong') AS don, COALESCE(SUM(so_khay) FILTER (WHERE trang_thai = 'xong'), 0) AS suat,
      COALESCE(SUM(tien_ship) FILTER (WHERE trang_thai = 'xong'), 0) AS tienShip, COALESCE(SUM(tong) FILTER (WHERE trang_thai = 'xong'), 0) AS thu,
      COALESCE(SUM(tong) FILTER (WHERE trang_thai = 'xong' AND thanh_toan = 'tien_mat'), 0) AS tienMat,
      COALESCE(SUM(tong) FILTER (WHERE trang_thai = 'xong' AND thanh_toan = 'chuyen_khoan'), 0) AS chuyenKhoan,
      COALESCE(SUM(tong) FILTER (WHERE trang_thai IN ('moi', 'dang_lam', 'cho_giao', 'dang_giao')), 0) AS choThu,
      COALESCE(SUM(tong) FILTER (WHERE trang_thai = 'khong_nhan'), 0) AS matThu, COUNT(*) FILTER (WHERE trang_thai = 'khong_nhan') AS donMat
    FROM don WHERE ngay BETWEEN ? AND ? GROUP BY ngay, ca`, tu, den)) vao(d.ngay, d.ca, { ...d, [d.ca === 'toi' ? 'thuToi' : 'thuTrua']: d.thu, soBuoi: Number(d.don > 0) });
  for (const d of nhieu(`SELECT d.ngay, d.ca, COALESCE(SUM(g.gia * g.sl) FILTER (WHERE g.loai = 'suat'), 0) AS tienSuat, COALESCE(SUM(g.gia * g.sl) FILTER (WHERE g.loai = 'nuoc'), 0) AS tienNuoc
    FROM don d JOIN don_dong g ON g.don_id = d.id WHERE d.trang_thai = 'xong' AND d.ngay BETWEEN ? AND ? GROUP BY d.ngay, d.ca`, tu, den)) vao(d.ngay, d.ca, d);
  // Khoản chi ghi theo ngày, vì đi chợ một lần thường dùng cho cả hai buổi
  for (const d of nhieu('SELECT ngay, SUM(so_tien) AS chi FROM khoan_chi WHERE da_xoa = 0 AND ngay BETWEEN ? AND ? GROUP BY ngay', tu, den)) vao(d.ngay, null, d);
  return { ngay, ca };
}
const chot = (s) => ({ ...s, conLai: s.thu - s.chi, tbDon: s.don ? Math.round(s.thu / (s.don + (loi('L18') ? s.donMat : 0))) : 0 });

export function doanhThu(tim) {
  const { tu, den } = docKhoang(tim);
  const nhom = tim.get('nhom') || 'ngay';
  if (!Object.hasOwn(DAU_KY, nhom)) throw new Loi(400, 'Chỉ gộp được theo ngày, tuần hoặc tháng.');
  const { ngay, ca } = theoTungNgay(tu, den);
  const cd = caiDat();
  const ky = new Map();
  for (let n = tu; n <= den; n = congNgay(n, 1)) {
    if (nhom === 'ngay' && !ngay.has(n) && laNgayNghi(n, cd)) continue; // ngày nghỉ không có số liệu thì khỏi hiện
    const k = DAU_KY[nhom](n);
    const s = ngay.get(n) ?? RONG;
    if (!ky.has(k)) ky.set(k, { tu: k < tu ? tu : k, den: CUOI_KY[nhom](k) > den ? den : CUOI_KY[nhom](k), ...RONG });
    const cu = ky.get(k);
    Object.assign(cu, cong(cu, s));
  }
  const tong = [...ngay.values()].reduce(cong, RONG);
  const dai = soNgay(tu, den);
  const truoc = { tu: congNgay(tu, -dai), den: congNgay(tu, -1) };
  const tongTruoc = [...theoTungNgay(truoc.tu, truoc.den).ngay.values()].reduce(cong, RONG);
  const k = [tu, den];
  const XONG = "d.trang_thai = 'xong' AND d.ngay BETWEEN ? AND ?";
  const ra = {
    tu, den, nhom, tong: chot(tong), truoc: { ...truoc, ...chot(tongTruoc) },
    ky: [...ky.values()].map(chot),
    theoCa: CAC_CA.map((c) => ({ ca: c, ...chot(ca[c]) })),
    theoMuc: nhieu(`SELECT g.gia, SUM(g.sl) AS sl, SUM(g.gia * g.sl) AS tien FROM don_dong g JOIN don d ON d.id = g.don_id WHERE g.loai = 'suat' AND ${XONG} GROUP BY g.gia ORDER BY g.gia`, ...k).map((x) => ({ ...x })),
    theoNuoc: nhieu(`SELECT g.ten, SUM(g.sl) AS sl, SUM(g.gia * g.sl) AS tien FROM don_dong g JOIN don d ON d.id = g.don_id WHERE g.loai = 'nuoc' AND ${XONG} GROUP BY g.ten ORDER BY tien DESC, g.ten`, ...k).map((x) => ({ ...x })),
    theoMon: nhieu(`SELECT m.ten, m.loai, SUM(m.sl) AS sl FROM don_mon m JOIN don_dong g ON g.id = m.dong_id JOIN don d ON d.id = g.don_id WHERE m.loai IN ('man', 'rau', 'canh') AND ${XONG} GROUP BY m.mon_id ORDER BY sl DESC, m.ten`, ...k).map((x) => ({ ...x })),
    theoNoi: nhieu(`SELECT p.ten, p.kieu, COUNT(*) AS don, SUM(d.tien_ship) AS tienShip, SUM(d.tong) AS tien FROM don d JOIN diem_giao p ON p.id = d.diem_id WHERE ${XONG} GROUP BY p.id ORDER BY tien DESC, p.ten`, ...k).map((x) => ({ ...x })),
    theoKhach: nhieu(`SELECT CASE t.vai_tro WHEN 'nguoi_dung' THEN COALESCE(t.loai, 'khac') ELSE 'khac' END AS loai, COUNT(*) AS don, COUNT(DISTINCT t.id) AS nguoi, SUM(d.tong) AS tien FROM don d JOIN tai_khoan t ON t.id = d.tai_khoan_id WHERE ${XONG} GROUP BY 1 ORDER BY tien DESC`, ...k).map((x) => ({ ...x })),
    theoNhomChi: nhieu('SELECT nhom, SUM(so_tien) AS tien FROM khoan_chi WHERE da_xoa = 0 AND ngay BETWEEN ? AND ? GROUP BY nhom ORDER BY tien DESC', ...k).map((x) => ({ ...x, ten: NHOM_CHI[x.nhom] })),
  };
  return { ...ra, doiChieu: doiChieu(ra) };
}

/** Cộng lại theo nhiều đường khác nhau. Lệch ở đâu là dữ liệu hoặc cách tính có lỗi, trang quản trị phải báo ngay. */
function doiChieu(r) {
  const cot = (ds, k) => ds.reduce((t, x) => t + x[k], 0);
  const { t: tuDon } = mot("SELECT COALESCE(SUM(tien_mon + tien_ship), 0) AS t FROM don WHERE trang_thai = 'xong' AND ngay BETWEEN ? AND ?", r.tu, r.den);
  const cac = [
    ['Tiền từng đơn cộng lại', tuDon, r.tong.thu],
    ['Suất cơm + nước + ship', r.tong.tienSuat + r.tong.tienNuoc + r.tong.tienShip, r.tong.thu],
    ['Tiền mặt + chuyển khoản', r.tong.tienMat + r.tong.chuyenKhoan, r.tong.thu],
    ['Các kỳ cộng lại', cot(r.ky, 'thu'), r.tong.thu],
    ['Buổi trưa + buổi tối', cot(r.theoCa, 'thu'), r.tong.thu],
    ['Các mức suất cộng lại', cot(r.theoMuc, 'tien'), r.tong.tienSuat],
    ['Các loại nước cộng lại', cot(r.theoNuoc, 'tien'), r.tong.tienNuoc],
    ['Các nơi giao cộng lại', cot(r.theoNoi, 'tien'), r.tong.thu],
    ['Các khoản chi cộng lại', cot(r.theoNhomChi, 'tien'), r.tong.chi],
  ].map(([ten, tinh, phaiLa]) => ({ ten, tinh, phaiLa, khop: tinh === phaiLa }));
  return { khop: cac.every((x) => x.khop), cac };
}

export function doanhThuCsv(tim) {
  const r = doanhThu(tim);
  const dong = (s) => [s.don, s.suat, s.tienSuat, s.tienNuoc, s.tienShip, s.thu, s.thuTrua, s.thuToi, s.tienMat, s.chuyenKhoan, s.chi, s.conLai];
  return [['Từ ngày', 'Đến ngày', 'Số đơn', 'Số suất', 'Tiền suất cơm', 'Tiền nước', 'Tiền ship', 'Tổng thu', 'Thu buổi trưa', 'Thu buổi tối', 'Tiền mặt', 'Chuyển khoản', 'Tổng chi', 'Thu trừ chi'],
    ...r.ky.map((s) => [s.tu, s.den, ...dong(s)]), ['Cộng', '', ...dong(r.tong)]];
}

// ---------- Khoản chi ----------
const taChi = (c) => ({ id: c.id, ngay: c.ngay, nhom: c.nhom, tenNhom: NHOM_CHI[c.nhom], soTien: c.so_tien, noiDung: c.noi_dung, nguoi: c.nguoi, taoLuc: c.tao_luc });
export function dsChi(tim) {
  const { tu, den } = docKhoang(tim);
  const ds = nhieu('SELECT c.*, t.ten AS nguoi FROM khoan_chi c LEFT JOIN tai_khoan t ON t.id = c.nguoi_id WHERE c.da_xoa = 0 AND c.ngay BETWEEN ? AND ? ORDER BY c.ngay DESC, c.id DESC', tu, den).map(taChi);
  return { tu, den, nhom: NHOM_CHI, chi: ds, tong: ds.reduce((t, c) => t + c.soTien, 0) };
}
/** Bảng khoản chi để mở bằng Excel. Đang xem một nhóm thì chỉ xuất nhóm đó. */
export function chiCsv(tim) {
  const nhom = tim.get('nhom') || '';
  if (nhom && !coKhoa(NHOM_CHI, nhom)) throw new Loi(400, 'Nhóm chi không hợp lệ.');
  const ds = dsChi(tim).chi.filter((c) => !nhom || c.nhom === nhom);
  return [['Ngày', 'Nhóm', 'Chi cho việc gì', 'Số tiền', 'Người ghi', 'Ghi lúc'], ...ds.map((c) => [c.ngay, c.tenNhom, c.noiDung, c.soTien, c.nguoi ?? '', gioDoc(c.taoLuc)]), ['Cộng', '', '', ds.reduce((t, c) => t + c.soTien, 0), '', '']];
}
const layChi = (id) => mot('SELECT * FROM khoan_chi WHERE id = ? AND da_xoa = 0', id) ?? (() => { throw new Loi(404, 'Không có khoản chi này.'); })();
const keChi = (c) => `${c.ngay}, ${NHOM_CHI[c.nhom]}, ${c.so_tien}đ, ${c.noi_dung}`;
export function ghiChi(toi, id, yc) {
  const cu = id ? layChi(id) : null;
  const t = { ngay: yc.ngay ?? cu?.ngay, nhom: yc.nhom ?? cu?.nhom, soTien: yc.soTien ?? cu?.so_tien, noiDung: 'noiDung' in yc ? chuoi(yc.noiDung, 200) : cu?.noi_dung ?? '' };
  const o = {};
  if (!laNgay(t.ngay)) o.ngay = 'Chọn ngày chi.';
  else if (t.ngay > maNgay()) o.ngay = 'Ngày chi không được sau hôm nay.';
  if (!coKhoa(NHOM_CHI, t.nhom)) o.nhom = 'Chọn nhóm chi.';
  if (!soNguyen(t.soTien, 1, 1_000_000_000)) o.soTien = 'Nhập số tiền bằng đồng, lớn hơn 0.';
  if (!t.noiDung) o.noiDung = 'Viết rõ tiền chi vào việc gì.';
  if (Object.keys(o).length) throw loiO(o);
  if (cu) chay('UPDATE khoan_chi SET ngay = ?, nhom = ?, so_tien = ?, noi_dung = ? WHERE id = ?', t.ngay, t.nhom, t.soTien, t.noiDung, id);
  else if (!chay('INSERT INTO khoan_chi (ngay, nhom, so_tien, noi_dung, nguoi_id, tao_luc, khoa_gui) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (khoa_gui) DO NOTHING', t.ngay, t.nhom, t.soTien, t.noiDung, toi.id, bayGio(), chuoi(yc.khoa, 64) || null).changes) return {}; // lần gửi trước đã ghi rồi
  ghiNhatKy(toi, cu ? 'Sửa khoản chi' : 'Ghi khoản chi', `${cu ? `${keChi(cu)}; thành ` : ''}${keChi({ ...t, so_tien: t.soTien, noi_dung: t.noiDung })}`);
  return {};
}
export function xoaChi(toi, id) {
  const c = layChi(id);
  chay('UPDATE khoan_chi SET da_xoa = 1 WHERE id = ?', id);
  ghiNhatKy(toi, 'Xoá khoản chi', keChi(c));
  return {};
}

// ---------- Đối soát cuối ca ----------
/** Các buổi có tiền phải soát trong khoảng { tu, den }, không nói khoảng nào thì 30 ngày bán gần nhất. Mới nhất đứng đầu. 'toi' đứng trước 'trua' theo bảng chữ cái, đúng là buổi muộn hơn.
 *  Buổi đã nhận tiền rồi mà mọi đơn bị mở lại và huỷ thì vẫn phải thấy, vì đang thừa tiền. */
const buoiCoTien = (khoang) => nhieu("SELECT ngay, ca FROM don WHERE trang_thai IN ('dang_giao', 'xong', 'khong_nhan') AND ngay BETWEEN ?1 AND ?2 UNION SELECT ngay, ca FROM nop_tien WHERE ngay BETWEEN ?1 AND ?2 ORDER BY ngay DESC, ca LIMIT ?3",
  khoang?.tu ?? '', khoang?.den ?? '9999', khoang ? -1 : 30 * CAC_CA.length).map((b) => ({ ma: maBuoi(b), ...b }));
/** Từng người giao trong một buổi: cầm về bao nhiêu tiền mặt, đã nộp bao nhiêu, lệch bao nhiêu. phaiNopLucDo: số phải nộp lúc nhận tiền, khác tienMat là đơn đã đổi từ sau lúc đó. */
const nguoiGiao = ({ ngay, ca }) => nhieu(`SELECT t.id, t.ten, COUNT(d.id) FILTER (WHERE d.trang_thai = 'xong') AS don, COALESCE(SUM(d.so_khay) FILTER (WHERE d.trang_thai = 'xong'), 0) AS suat,
    COALESCE(SUM(d.tong) FILTER (WHERE d.trang_thai = 'xong' AND d.thanh_toan = 'tien_mat'), 0) AS tienMat,
    COALESCE(SUM(d.tong) FILTER (WHERE d.trang_thai = 'xong' AND d.thanh_toan = 'chuyen_khoan'), 0) AS chuyenKhoan,
    COUNT(d.id) FILTER (WHERE d.trang_thai = 'khong_nhan') AS khongNhan, COUNT(d.id) FILTER (WHERE d.trang_thai = 'dang_giao') AS dangGiao,
    n.da_nop AS daNop, n.phai_nop AS phaiNopLucDo, n.ghi_chu AS ghiChu, n.luc AS nopLuc, q.ten AS nguoiNhan
  FROM tai_khoan t LEFT JOIN don d ON d.nguoi_giao_id = t.id AND d.ngay = ?1 AND d.ca = ?2 LEFT JOIN nop_tien n ON n.nguoi_id = t.id AND n.ngay = ?1 AND n.ca = ?2 LEFT JOIN tai_khoan q ON q.id = n.nguoi_nhan_id
  WHERE t.id IN (SELECT nguoi_giao_id FROM don WHERE ngay = ?1 AND ca = ?2 UNION SELECT nguoi_id FROM nop_tien WHERE ngay = ?1 AND ca = ?2)
  GROUP BY t.id ORDER BY t.ten`, ngay, ca).map((x) => ({ ...x, ghiChu: x.ghiChu ?? '', lech: x.daNop === null ? null : x.daNop - x.tienMat }));
export function doiSoat(tim) {
  const cacBuoi = buoiCoTien();
  const buoi = tim.get('buoi') ? docBuoi(tim.get('buoi')) : cacBuoi[0] ?? { ngay: maNgay(), ca: caiDat().caBan[0] };
  if (!buoi) throw new Loi(400, 'Buổi không hợp lệ.');
  const nguoi = nguoiGiao(buoi);
  const tong = (k) => nguoi.reduce((t, x) => t + (x[k] ?? 0), 0);
  return { ma: maBuoi(buoi), ngay: buoi.ngay, ca: buoi.ca, cacBuoi, nguoi, tong: { tienMat: tong('tienMat'), daNop: tong('daNop'), chuyenKhoan: tong('chuyenKhoan') } };
}
/** Tình hình nộp tiền của các buổi đó trong một lần gọi. Có ngày đầu thì lấy đúng khoảng đó, dài bao nhiêu buổi cũng đủ. */
export const cacBuoiDoiSoat = (tim) => ({ buoi: buoiCoTien(tim?.get('tu') ? docKhoang(tim) : null).map((b) => ({ ...b, nguoi: nguoiGiao(b) })) });
/** Mỗi người một dòng cho mỗi buổi có thu tiền. Chưa nộp thì cột Chênh lệch là số còn thiếu, nên cả ba cột tiền đều cộng dọc được. */
export function nopTienCsv(tim) {
  const ds = buoiCoTien(docKhoang(tim)).flatMap((b) => nguoiGiao(b).filter((x) => x.don || x.dangGiao || x.daNop !== null).map((x) => ({ ...b, ...x, chenh: (x.daNop ?? 0) - x.tienMat })));
  const viec = (x) => (x.daNop === null ? (x.dangGiao ? 'Chưa giao xong' : x.tienMat ? 'Chưa nộp' : 'Không có tiền mặt') : x.chenh ? (x.chenh < 0 ? 'Nộp thiếu' : 'Nộp thừa') : 'Nộp đủ');
  const cot = (k) => ds.reduce((t, x) => t + (x[k] ?? 0), 0);
  return [['Ngày', 'Buổi', 'Người giao', 'Tiền mặt phải nộp', 'Đã nộp', 'Chênh lệch', 'Khách chuyển khoản', 'Tình hình', 'Người nhận tiền', 'Nhận lúc', 'Vì sao lệch'],
    ...ds.map((x) => [x.ngay, TEN_CA[x.ca], x.ten, x.tienMat, x.daNop ?? '', x.chenh, x.chuyenKhoan, viec(x), x.nguoiNhan ?? '', x.nopLuc ? gioDoc(x.nopLuc) : '', x.ghiChu]),
    ['Cộng', '', '', cot('tienMat'), cot('daNop'), cot('chenh'), cot('chuyenKhoan'), '', '', '', '']];
}
/** daNop là null thì bỏ ghi nhận nộp tiền. */
export function ghiNopTien(toi, nguoiId, { buoi: ma, daNop, ghiChu }) {
  const buoi = docBuoi(ma);
  if (!buoi) throw new Loi(400, 'Buổi không hợp lệ.');
  const xem = () => doiSoat(new URLSearchParams({ buoi: ma }));
  return giaoDich(() => {
    const ai = nguoiGiao(buoi).find((x) => x.id === nguoiId);
    if (!ai) throw new Loi(404, 'Người này không giao đơn nào trong buổi đó.');
    if (daNop === null) {
      chay('DELETE FROM nop_tien WHERE ngay = ? AND ca = ? AND nguoi_id = ?', buoi.ngay, buoi.ca, nguoiId);
      ghiNhatKy(toi, 'Bỏ ghi nhận nộp tiền', `${ai.ten}, buổi ${tenBuoi(buoi)}`);
      return xem();
    }
    if (!soNguyen(daNop, 0, 1_000_000_000)) throw loiO({ daNop: 'Nhập số tiền đã nhận bằng đồng, từ 0.' });
    if (ai.dangGiao) throw new Loi(409, `${ai.ten} còn ${ai.dangGiao} đơn đang giao. Chờ giao xong rồi nhận tiền.`);
    const chu = chuoi(ghiChu, 200);
    if (daNop !== ai.tienMat && !chu) throw loiO({ ghiChu: 'Số tiền lệch với số phải nộp, ghi rõ vì sao.' });
    chay(`INSERT INTO nop_tien (ngay, ca, nguoi_id, phai_nop, da_nop, ghi_chu, nguoi_nhan_id, luc) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (ngay, ca, nguoi_id) DO UPDATE SET phai_nop = excluded.phai_nop, da_nop = excluded.da_nop, ghi_chu = excluded.ghi_chu, nguoi_nhan_id = excluded.nguoi_nhan_id, luc = excluded.luc`, buoi.ngay, buoi.ca, nguoiId, ai.tienMat, daNop, chu, toi.id, bayGio());
    ghiNhatKy(toi, 'Nhận tiền nộp', `${ai.ten}, buổi ${tenBuoi(buoi)}: phải nộp ${ai.tienMat}đ, đã nộp ${daNop}đ`);
    return xem();
  });
}
