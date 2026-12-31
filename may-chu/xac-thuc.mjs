// Mật khẩu, phiên đăng nhập, quyền và chặn thử mật khẩu liên tục.
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { chay, mot } from './csdl.mjs';
import { Loi } from './loi.mjs';

const tinhBam = promisify(scrypt);
// Tính mật khẩu dùng chung bốn luồng phụ với việc đọc tệp. Chỉ cho hai lượt cùng lúc, còn lại xếp hàng,
// để sát giờ chốt nhiều người đăng nhập một lượt thì người khác vẫn mở được trang.
let dangBam = 0;
const hangBam = [];
async function bamCham(...so) {
  if (dangBam >= 2) await new Promise((toiLuot) => { hangBam.push(toiLuot); });
  else dangBam++;
  try { return await tinhBam(...so); } finally { const ke = hangBam.shift(); if (ke) ke(); else dangBam--; }
}
const THAM_SO = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function bamMatKhau(mk) {
  const muoi = randomBytes(16);
  return `${muoi.toString('base64url')}.${(await bamCham(mk.normalize('NFC'), muoi, 32, THAM_SO)).toString('base64url')}`;
}
const MAU_RONG = await bamMatKhau(randomBytes(12).toString('hex'));
/** Tài khoản không có thì vẫn tính một lần, để không đoán được email nào đã đăng ký qua thời gian trả lời. */
export async function dungMatKhau(mk, luu) {
  const [muoi, bam] = (luu || MAU_RONG).split('.').map((x) => Buffer.from(x, 'base64url'));
  const thu = await bamCham((typeof mk === 'string' ? mk : '').normalize('NFC'), muoi, 32, THAM_SO);
  return timingSafeEqual(thu, bam) && Boolean(luu);
}
export function loiMatKhau(mk) {
  if (typeof mk !== 'string' || mk.length < 8) return 'Mật khẩu cần ít nhất 8 ký tự.';
  if (mk.length > 200) return 'Mật khẩu dài quá 200 ký tự.';
  return '';
}
const CHU = 'abcdefghjkmnpqrstuvwxyz23456789';
/** Mật khẩu tạm dễ đọc cho nhân viên, dạng "kx-7hf2-mq9d-wz4e". */
export const matKhauTam = () => `kx-${Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => CHU[randomInt(CHU.length)]).join('')).join('-')}`;

// ---------- Phiên ----------
const COOKIE = 'kx_phien';
const HAN = { nguoi_dung: 30 * 864e5, nhan_vien: 14 * 3600e3, quan_tri: 14 * 3600e3 };
const bam = (ma) => createHash('sha256').update(ma).digest('hex');
const docMa = (req) => /(?:^|;\s*)kx_phien=([\w-]{43})(?:;|$)/.exec(req.headers.cookie ?? '')?.[1];
const quaHttps = (req) => req.headers['x-forwarded-proto'] === 'https' || Boolean(req.socket.encrypted);
const datCookie = (req, res, giaTri, giay) => res.setHeader('Set-Cookie', `${COOKIE}=${giaTri}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${giay}${quaHttps(req) ? '; Secure' : ''}`);

export function moPhien(req, res, tk) {
  const ma = randomBytes(32).toString('base64url');
  const han = HAN[tk.vai_tro];
  chay('DELETE FROM phien WHERE het_han < ?', Date.now());
  chay('INSERT INTO phien (ma_bam, tai_khoan_id, tao_luc, het_han) VALUES (?, ?, ?, ?)', bam(ma), tk.id, Date.now(), Date.now() + han);
  chay('UPDATE tai_khoan SET vao_luc = ? WHERE id = ?', Date.now(), tk.id);
  datCookie(req, res, ma, han / 1000);
}
export function dongPhien(req, res) {
  const ma = docMa(req);
  if (ma) chay('DELETE FROM phien WHERE ma_bam = ?', bam(ma));
  datCookie(req, res, '', 0);
}
/** Đăng xuất tài khoản này ở mọi máy, trừ phiên đang dùng nếu có. */
export const dongMoiPhien = (id, req) => chay('DELETE FROM phien WHERE tai_khoan_id = ? AND ma_bam <> ?', id, req && docMa(req) ? bam(docMa(req)) : '');
export function aiDangGoi(req) {
  const ma = docMa(req);
  return ma ? mot('SELECT t.* FROM phien p JOIN tai_khoan t ON t.id = p.tai_khoan_id WHERE p.ma_bam = ? AND p.het_han > ? AND t.khoa = 0', bam(ma), Date.now()) ?? null : null;
}

/** Tài khoản như trang web được thấy. Không bao giờ kèm mật khẩu hay mã Google. */
export const taTaiKhoan = (t) => t && {
  id: t.id, email: t.email_khach || t.email, khach: Boolean(t.email_khach), ten: t.ten, goi: t.ten.split(' ').at(-1), sdt: t.sdt, vaiTro: t.vai_tro, loai: t.loai, maSo: t.ma_so, donVi: t.don_vi,
  duyet: Boolean(t.duyet), khoa: Boolean(t.khoa), phaiDoiMatKhau: Boolean(t.phai_doi_mk), coMatKhau: Boolean(t.mat_khau), coGoogle: Boolean(t.google_id), taoLuc: t.tao_luc, vaoLuc: t.vao_luc,
};

// ---------- Chặn thử liên tục ----------
const luot = new Map(); // khóa -> { dem, het }
setInterval(() => { for (const [k, v] of luot) if (v.het < Date.now()) luot.delete(k); }, 60000).unref();
/** Quá `toiDa` lượt trong `phut` phút thì báo lỗi 429. */
export function gioiHan(khoa, toiDa, phutCho) {
  const v = luot.get(khoa);
  if (!v || v.het < Date.now()) { luot.set(khoa, { dem: 1, het: Date.now() + phutCho * 60000 }); return; }
  if (++v.dem > toiDa) throw new Loi(429, `Bạn thử hơi nhiều lần. Đợi ${Math.max(1, Math.ceil((v.het - Date.now()) / 60000))} phút rồi thử lại.`, { ma: 'qua-nhieu' });
}
export const boDem = (khoa) => luot.delete(khoa);
/** Lượt vừa rồi là làm đúng, trả lại cho bộ đếm chung. */
export const traLuot = (khoa) => { const v = luot.get(khoa); if (v) v.dem--; };

// ---------- Quyền ----------
export function kiemQuyen(toi, can) {
  if (!can) return;
  if (!toi) throw new Loi(401, 'Bạn cần đăng nhập trước.', { ma: 'chua-dang-nhap' });
  const duoc = can === 'toi' || toi.vai_tro === 'quan_tri' || (can === 'nhan_vien' && toi.vai_tro === 'nhan_vien');
  if (!duoc) throw new Loi(403, 'Tài khoản của bạn không có quyền làm việc này.', { ma: 'khong-quyen' });
}
