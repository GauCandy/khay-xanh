// Kiểm tra thẻ đăng nhập (ID token) Google gửi về trình duyệt. Chỉ tin tên và email khi chữ ký đúng là của Google,
// thẻ cấp cho đúng Client ID của trang này và còn hạn. Không cần Client secret.
import { createPublicKey, verify } from 'node:crypto';

const NOI_LAY_KHOA = 'https://www.googleapis.com/oauth2/v3/certs';
const NOI_CAP = ['https://accounts.google.com', 'accounts.google.com'];
const LECH_GIO = 60; // giây, phòng khi đồng hồ máy chủ chạy lệch đôi chút

let khoa = new Map(); // kid -> khóa công khai
let hetHan = 0;
let lanTaiCuoi = 0;
let dangTai = null;

async function taiKhoa() {
  const tl = await fetch(NOI_LAY_KHOA, { signal: AbortSignal.timeout(8000) });
  if (!tl.ok) throw new Error(`Google trả về ${tl.status}`);
  const { keys } = await tl.json();
  khoa = new Map(keys.filter((k) => k.kty === 'RSA').map((k) => [k.kid, createPublicKey({ key: k, format: 'jwk' })]));
  const giay = Number(/max-age=(\d+)/.exec(tl.headers.get('cache-control') ?? '')?.[1]) || 3600;
  hetHan = Date.now() + giay * 1000;
}

async function layKhoa(kid) {
  // Google đổi khóa vài ngày một lần. Gặp mã lạ thì tải lại, nhưng nhiều nhất mỗi phút một lần.
  const canTai = Date.now() > hetHan || (!khoa.has(kid) && Date.now() - lanTaiCuoi > 60000);
  if (canTai) {
    lanTaiCuoi = Date.now();
    dangTai ??= taiKhoa().finally(() => { dangTai = null; });
  }
  if (dangTai) await dangTai;
  return khoa.get(kid);
}

const doc = (phan) => JSON.parse(Buffer.from(phan, 'base64url').toString('utf8'));

/** Trả về { id, ten, goi, email } nếu thẻ hợp lệ, null nếu không. Báo lỗi (throw) khi không hỏi được Google. */
export async function kiemTraThe(the, clientId) {
  const phan = typeof the === 'string' ? the.split('.') : [];
  if (phan.length !== 3 || !clientId) return null;
  let dau;
  let tin;
  try {
    dau = doc(phan[0]);
    tin = doc(phan[1]);
  } catch {
    return null;
  }
  if (dau?.alg !== 'RS256' || typeof dau.kid !== 'string' || !tin) return null;
  const k = await layKhoa(dau.kid);
  if (!k || !verify('RSA-SHA256', Buffer.from(`${phan[0]}.${phan[1]}`), k, Buffer.from(phan[2], 'base64url'))) return null;
  const gio = Date.now() / 1000;
  if (tin.aud !== clientId || !NOI_CAP.includes(tin.iss)) return null;
  if (!(tin.exp > gio - LECH_GIO) || !(tin.iat < gio + LECH_GIO)) return null;
  if (typeof tin.sub !== 'string' || !tin.email || tin.email_verified !== true) return null;
  const ten = tin.name || tin.email;
  return { id: tin.sub, ten, goi: tin.given_name || ten, email: tin.email };
}
