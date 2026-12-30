/** Lỗi do người dùng nhập sai hay làm việc không được phép. `loi` là câu hiện cho người dùng, `ma` để trang xử lý riêng. */
export class Loi extends Error {
  constructor(trangThai, loi, them = {}) {
    super(loi);
    this.trangThai = trangThai;
    this.than = { loi, ...them };
  }
}

/** Gom lỗi từng ô: { ten: 'Nhập tên.' } */
export const loiO = (cacLoi) => new Loi(400, Object.values(cacLoi)[0], { ma: 'sai-o', cacLoi });

const VO_HINH = /[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069]/g; // gồm ký tự đảo chiều chữ, dùng để giả tên trên phiếu
/** Chữ người dùng nhập, đã gọn khoảng trắng. Máy Apple gửi dấu tiếng Việt tách rời nên gộp lại cho cùng một kiểu. */
export const chuoi = (x, toiDa) => (typeof x === 'string' ? x.normalize('NFC').replace(VO_HINH, '').replace(/[\p{Cc}\s]+/gu, ' ').trim().slice(0, toiDa) : '');
export const chuanSdt = (s) => chuoi(s, 30).replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0');
export const laSdt = (s) => /^0\d{9}$/.test(s);
export const soNguyen = (x, tu, den) => Number.isInteger(x) && x >= tu && x <= den;
/** k là chữ và là một khóa của bảng. ['quan_tri'] đổi sang chữ cũng ra "quan_tri" nên phải xét kiểu. */
export const coKhoa = (bang, k) => typeof k === 'string' && Object.hasOwn(bang, k);
