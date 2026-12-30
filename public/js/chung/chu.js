// Chữ, số, ngày giờ dùng chung cho mọi trang. Ngày trong hệ thống luôn là chuỗi "2026-12-28" theo giờ Việt Nam.
const so = new Intl.NumberFormat('vi-VN');
export const soGon = (n) => so.format(n);
export const tien = (n) => `${so.format(n)}đ`;
/** Làm sạch chữ người dùng nhập trước khi đưa vào innerHTML. */
export const sach = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const hoaDau = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const vn = (ms) => new Date(ms + 7 * 3600e3).toISOString();
export const maNgay = (ms) => vn(ms).slice(0, 10);
export const gio = (ms) => vn(ms).slice(11, 16);
/** "28/12 10:29" */
export const ngayGio = (ms) => { const s = vn(ms); return `${Number(s.slice(8, 10))}/${Number(s.slice(5, 7))} ${s.slice(11, 16)}`; };
export const congNgay = (ma, n) => new Date(Date.parse(`${ma}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const ngayNgan = (ma) => `${Number(ma.slice(8))}/${Number(ma.slice(5, 7))}`;
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'].map((t) => t.replace(' ', '\u00a0'));
/** Câu dưới ảnh nhân viên chụp ở quầy. Tám số đầu của tên ảnh là ngày chụp, ảnh cũ đặt tên kiểu khác thì thôi nói ngày. */
export function chuAnhChup(ten, nay) {
  const m = /^tai-len\/(20\d\d)([01]\d)([0-3]\d)[0-9a-f]{10}\./.exec(ten);
  if (!m) return 'Ảnh chụp ở quầy';
  const ngay = m.slice(1).join('-');
  return ngay === nay ? 'Ảnh chụp hôm nay' : `Ảnh chụp ngày ${ngayNgan(ngay)}`;
}
export const thu = (ma) => THU[new Date(`${ma}T00:00:00Z`).getUTCDay()];
/** "Thứ Hai 28/12" */
export const thuNgay = (ma) => `${thu(ma)} ${ngayNgan(ma)}`;

// Một ngày bán có hai buổi. Máy chủ gọi một buổi bằng mã '2026-12-28-toi'.
export const TEN_CA = { trua: 'trưa', toi: 'tối' };
export const maBuoi = ({ ngay, ca }) => `${ngay}-${ca}`;
export const docBuoi = (ma) => ({ ngay: ma.slice(0, 10), ca: ma.slice(11) });
/** "Trưa thứ Hai 28/12" */
export const buoiNgay = ({ ngay, ca }) => `${hoaDau(TEN_CA[ca])} ${thuNgay(ngay).replace('Thứ', 'thứ')}`;
/** "trưa nay", "tối mai", "trưa thứ Hai", hoặc "tối 25/12" với ngày đã qua hay còn xa. nay là mã ngày hôm nay. */
export function tenBuoi({ ngay, ca }, nay) {
  const cach = (Date.parse(ngay) - Date.parse(nay)) / 864e5;
  return `${TEN_CA[ca]} ${cach === 0 ? 'nay' : cach === 1 ? 'mai' : cach > 1 && cach < 7 ? thu(ngay).replace('Thứ', 'thứ') : ngayNgan(ngay)}`;
}

export const TRANG_THAI = {
  moi: 'Mới đặt', dang_lam: 'Đang đóng hộp', cho_giao: 'Chờ giao', dang_giao: 'Đang giao', xong: 'Đã giao', khong_nhan: 'Không nhận', huy: 'Đã huỷ',
};
export const VAI_TRO = { quan_tri: 'Quản trị', nhan_vien: 'Nhân viên', nguoi_dung: 'Người dùng' };
export const LOAI = { sinh_vien: 'Sinh viên', giao_vien: 'Giáo viên' };
export const THANH_TOAN = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };
