// Giờ giấc luôn tính theo giờ Việt Nam, dù máy chủ đặt ở múi giờ nào.
// GIO_GIA=2026-12-28T10:29 node server.mjs  -> chạy thử như đang là giờ đó (chỉ để kiểm thử).
import { loi } from './loi-co-y.mjs';

const LECH_VN = 7 * 3600e3;
/** Bán thật thì bỏ qua giờ giả, vì biến này hay còn sót trong cửa sổ lệnh sau khi kiểm thử. */
export const GIO_GIA = process.argv.includes('--ban-that') ? '' : process.env.GIO_GIA ?? '';
const lechGia = GIO_GIA ? Date.parse(`${GIO_GIA}+07:00`) - Date.now() : 0;
if (Number.isNaN(lechGia)) throw new Error('GIO_GIA phải có dạng 2026-12-28T10:29');

export const bayGio = () => Date.now() + lechGia;
const vn = (ms) => new Date(ms + LECH_VN).toISOString();
export const maNgay = (ms = bayGio()) => vn(ms).slice(0, 10);
/** "28/12/2026 10:29" */
export const gioDoc = (ms) => { const s = vn(ms); return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}`; };
const dau = (ma) => Date.parse(`${ma}T00:00:00Z`);
export const congNgay = (ma, n) => new Date(dau(ma) + n * 864e5).toISOString().slice(0, 10);
/** Chỉ nhận năm 2000 tới 2099: quá năm 9999 thì cộng ngày không ra chuỗi 10 ký tự nữa, vòng lặp theo ngày chạy mãi. */
export const laNgay = (s) => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(dau(s)) && congNgay(s, 0) === s;
export const laGio = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const phut = (gio) => { const [h, m] = gio.split(':').map(Number); return h * 60 + m; };
/** Mốc thời gian của một giờ trong ngày, ví dụ giờ chốt đơn của một buổi. */
export const mocGio = (ma, gio) => dau(ma) - LECH_VN + phut(gio) * 60000;

export const laNgayNghi = (ma, { nghiTuan, nghiLe }) => nghiTuan.includes(new Date(dau(ma)).getUTCDay()) || nghiLe.includes(ma);

// ---------- Buổi ----------
// Mỗi ngày bán có hai buổi. Một buổi là { ngay: '2026-12-28', ca: 'trua' | 'toi' }, viết gọn thành mã '2026-12-28-toi'.
export const CAC_CA = ['trua', 'toi'];
export const TEN_CA = { trua: 'trưa', toi: 'tối' };
/** Giờ chốt, khung giờ giao và số suất của một ca. Trong Cài đặt, khóa của buổi tối có đuôi Toi. */
export const cuaCa = (cd, ca) => (ca === 'toi' ? { chotDon: cd.chotDonToi, meGiao: cd.meGiaoToi, suatToiDa: cd.suatToiDaToi } : { chotDon: cd.chotDon, meGiao: cd.meGiao, suatToiDa: cd.suatToiDa });
export const maBuoi = ({ ngay, ca }) => `${ngay}-${ca}`;
/** Đọc mã buổi, sai dạng hay ngày không có thật thì trả về null. */
export function docBuoi(s) {
  const [, ngay, ca] = /^(.{10})-(trua|toi)$/.exec(typeof s === 'string' ? s : '') ?? [];
  return laNgay(ngay) ? { ngay, ca } : null;
}
export const cungBuoi = (a, b) => a.ngay === b.ngay && a.ca === b.ca;
/** Buổi nào tới trước đứng trước. */
export const soBuoi = (a, b) => (a.ngay === b.ngay ? CAC_CA.indexOf(a.ca) - CAC_CA.indexOf(b.ca) : a.ngay < b.ngay ? -1 : 1);
/** "trưa 28/12/2026" */
export const tenBuoi = ({ ngay, ca }) => `${TEN_CA[ca]} ${ngay.split('-').reverse().join('/')}`;

/** Các buổi khách đặt được lúc này, buổi gần nhất đứng đầu: mỗi ca đang bán một buổi. Rỗng nếu hai tháng tới đều nghỉ. */
export function cacBuoiNhan(cd, luc = bayGio()) {
  const nay = maNgay(luc);
  const nghi = laNgayNghi(nay, cd) || cd.dongNgay === nay; // nghỉ đột xuất thì thôi nhận đơn hôm nay, đơn đã nhận vẫn làm
  const ra = [];
  for (const ca of CAC_CA.filter((c) => cd.caBan.includes(c))) {
    const con = mocGio(nay, cuaCa(cd, ca).chotDon) - luc;
    if (!nghi && con > 0) { ra.push({ ngay: nay, ca, homNay: true, conPhut: Math.ceil(con / 60000), vuaHetGio: false }); continue; }
    for (let i = 1; i <= 60; i++) {
      const ngay = congNgay(nay, i);
      if (laNgayNghi(ngay, loi('L15') ? { ...cd, nghiLe: [] } : cd)) continue;
      ra.push({ ngay, ca, homNay: false, conPhut: 0, vuaHetGio: !nghi });
      break;
    }
  }
  return ra.sort(soBuoi);
}

/** Các buổi của vài ngày bán sắp tới. Buổi hôm nay đã giao xong thì thôi. */
export function cacBuoiToi(cd, soNgay = 5, luc = bayGio()) {
  const ra = [];
  for (let i = 0, so = 0, nay = maNgay(luc); i <= 60 && so < soNgay; i++) {
    const ngay = congNgay(nay, i);
    if (laNgayNghi(ngay, cd)) continue;
    const cac = CAC_CA.filter((ca) => cd.caBan.includes(ca) && luc < mocGio(ngay, hetGiao(cd, ca))).map((ca) => ({ ngay, ca }));
    if (cac.length) so++;
    ra.push(...cac);
  }
  return ra;
}
/** Giờ kết thúc khung giao cuối cùng của một ca. */
export const hetGiao = (cd, ca) => cuaCa(cd, ca).meGiao.map((m) => m.den).sort().at(-1);
