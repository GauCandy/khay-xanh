// Những gì trang đặt cơm cần khi mở: giờ máy chủ, các buổi đang nhận đơn kèm thực đơn của từng buổi, nơi nhận.
import { mot, nhieu } from './csdl.mjs';
import { caiDat } from './cai-dat.mjs';
import { bayGio, cacBuoiNhan, cuaCa, maBuoi } from './gio.mjs';
import { loi } from './loi-co-y.mjs';
import { coGuiThu } from './thu.mjs';
import { taTaiKhoan } from './xac-thuc.mjs';

const TEN_NHOM = { man: 'Món mặn', rau: 'Rau', canh: 'Cơm và canh', nuoc: 'Nước uống' };
export const taMon = (m) => ({ id: m.id, loai: m.loai, ten: m.ten, gia: m.gia, anh: m.anh, bat: m.bat, bang: Boolean(m.bang), moTa: m.mo_ta, tuy: m.tuy, anhLon: m.anh_lon, dangBan: Boolean(m.dang_ban), thuTu: m.thu_tu });
export const taDiem = (d) => ({ id: d.id, kieu: d.kieu, ten: d.ten, hoi: d.hoi, viDu: d.vi_du, phongSan: d.phong_san.split(';').filter(Boolean), danhCho: d.danh_cho, dangDung: Boolean(d.dang_dung), thuTu: d.thu_tu });
export const taMuc = (m) => ({ id: m.id, gia: m.gia, man: m.man, rau: m.rau, dangBan: Boolean(m.dang_ban) });

// Món ăn bán buổi nào thì nhân viên phải lên cho buổi đó (bảng lich_mon). Nước không phải lên từng buổi: bật thì bán tới khi tắt, ví dụ lúc hết mùa.
const CO_LEN = 'EXISTS (SELECT 1 FROM lich_mon l WHERE l.mon_id = m.id AND l.ngay = ? AND l.ca = ?)';
/** Món bán trong một buổi, kèm `het` nếu bếp đã báo hết. */
export function monCuaBuoi({ ngay, ca }) {
  const het = new Set(nhieu('SELECT mon_id FROM het_mon WHERE ngay = ? AND ca = ?', ngay, ca).map((d) => d.mon_id));
  return nhieu(`SELECT m.* FROM mon m WHERE m.da_xoa = 0 AND m.dang_ban = 1 AND (m.loai = 'nuoc' OR ${CO_LEN}) ORDER BY m.thu_tu, m.ten`, ngay, ca).map((m) => ({ ...taMon(m), het: het.has(m.id) }));
}
/** Buổi có ít nhất một món mặn đã lên thì mới nhận đơn. */
export const daLenMon = ({ ngay, ca }) => Boolean(mot(`SELECT 1 FROM mon m WHERE m.loai = 'man' AND m.da_xoa = 0 AND m.dang_ban = 1 AND ${CO_LEN} LIMIT 1`, ngay, ca));
/** Mọi món ăn trong kho, để khách xem trước khi buổi chưa lên món. */
const trongKho = () => nhieu('SELECT * FROM mon WHERE da_xoa = 0 AND dang_ban = 1 ORDER BY thu_tu, ten').map((m) => ({ ...taMon(m), het: false }));

/** Số suất buổi này còn nhận được, null là không giới hạn. */
export function conSuat({ ngay, ca }) {
  const { suatToiDa } = cuaCa(caiDat(), ca);
  if (!suatToiDa) return null;
  const { da } = mot("SELECT COALESCE(SUM(so_khay), 0) AS da FROM don WHERE ngay = ? AND ca = ? AND trang_thai <> 'huy'", ngay, ca);
  return Math.max(0, suatToiDa - da);
}

const soDonCua = (id, { ngay, ca }) => mot("SELECT COUNT(*) AS n FROM don WHERE tai_khoan_id = ? AND ngay = ? AND ca = ? AND trang_thai <> 'huy'", id, ngay, ca).n;
/** Nơi nhận của đơn gần nhất, để người đặt quen khỏi chọn lại. */
function cuaToi(toi) {
  const d = toi && mot("SELECT d.diem_id, d.phong, d.me_id FROM don d JOIN diem_giao g ON g.id = d.diem_id AND g.da_xoa = 0 AND g.dang_dung = 1 WHERE d.tai_khoan_id = ? AND d.trang_thai <> 'huy' ORDER BY d.id DESC LIMIT 1", toi.id);
  return { noiGanDay: d ? { diemId: d.diem_id, phong: d.phong, meId: d.me_id } : null };
}
/** Lời dài thì trang chủ chỉ đưa phần đầu, chừng bốn dòng. Trang Quản trị vẫn có đủ. */
const gonLoi = (s) => (s.length <= 90 ? s : `${s.slice(0, 90).replace(/[\s,.;:]+\S*$/, '')}…`);
const TU_KHEN = () => bayGio() - 90 * 864e5;
/** Những lời đang đưa ra trang chủ, mới nhất trước. Mục Đánh giá của quản trị cũng hỏi ở đây để biết lời nào ẩn được. */
export const loiTrangChu = () => nhieu("SELECT g.don_id, g.sao, g.loi, g.luc, d.ten FROM danh_gia g JOIN don d ON d.id = g.don_id WHERE g.luc > ? AND g.loi <> '' AND g.an = 0 ORDER BY g.luc DESC LIMIT 20", TU_KHEN())
  .filter((x) => !/\S{20}/.test(x.loi)).slice(0, 6); // chữ dính liền dài thế là gõ bừa hoặc địa chỉ web
/** Khách chấm sao thế nào trong 90 ngày gần đây. Chỉ đưa ra tên gọi, không đưa họ hay số điện thoại. Chưa đủ 5 lượt chấm thì chưa nói. */
function khenChe() {
  const { n, tb } = mot('SELECT COUNT(*) AS n, AVG(sao) AS tb FROM danh_gia WHERE luc > ?', TU_KHEN());
  if (n < 5) return null;
  const loi = loiTrangChu();
  return { so: n, tb: Math.round(tb * 10) / 10, loi: loi.map((x) => ({ sao: x.sao, loi: gonLoi(x.loi), luc: x.luc, ten: x.ten.trim().split(/\s+/).at(-1) })) };
}

export function khoiDau(toi) {
  const cd = caiDat();
  const diem = nhieu('SELECT * FROM diem_giao WHERE da_xoa = 0 AND dang_dung = 1 ORDER BY thu_tu, ten').map(taDiem);
  return {
    luc: bayGio(),
    cacBuoi: cacBuoiNhan(cd).map((b) => {
      const { chotDon, meGiao } = cuaCa(cd, b.ca);
      const daLen = daLenMon(b);
      const mon = daLen ? monCuaBuoi(b) : trongKho();
      return { ma: maBuoi(b), ...b, daLen, chotDon, meGiao, conSuat: conSuat(b), daDat: toi ? soDonCua(toi.id, b) : 0, nhom: Object.entries(TEN_NHOM).map(([id, ten]) => ({ id, ten, mon: mon.filter((m) => m.loai === id) })) };
    }),
    caiDat: Object.fromEntries(['nghiTuan', 'nghiLe', 'toiDaKhay', 'toiDaCom', 'toiDaNuoc', 'donToiDa', 'tamNgung', 'loiNhan', 'sdtCangTin', 'diaChi', 'dongNgay', 'googleClientId', 'choKhach', 'noelDen', 'goiY', 'themNuoc'].map((k) => [k, cd[k]])),
    mucSuat: nhieu('SELECT * FROM muc_suat WHERE dang_ban = 1 ORDER BY gia').map(taMuc),
    noiNhan: [
      { id: 'quay', ten: 'Tự ra quầy lấy', phi: 0, diem: diem.filter((d) => d.kieu === 'quay') },
      { id: 'sanh', ten: 'Nhận ở sảnh', phi: cd.phi.sanh, diem: diem.filter((d) => d.kieu === 'sanh') },
      { id: 'phong', ten: 'Giao tận phòng', phi: cd.phi.phong, diem: diem.filter((d) => d.kieu === 'phong') },
    ],
    coGuiThu: coGuiThu(), // chưa điền hộp thư gửi thì trang không hứa gửi hóa đơn
    thu: Number(loi('*')), // đang ở chế độ kiểm thử, có lỗi cố ý cho tester
    toi: taTaiKhoan(toi),
    ...cuaToi(toi),
    khenChe: khenChe(),
  };
}
