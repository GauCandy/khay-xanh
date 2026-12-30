// Đăng nhập bằng Google (Google Identity Services). Chỉ tải mã của Google khi mở trang đăng nhập.
// Trình duyệt không tự đọc thẻ: gửi lên máy chủ để kiểm tra chữ ký của Google rồi mới nhận tên và email (may-chu/google.mjs).
import { goi } from '../chung/goi.js';
import { GOOGLE_CLIENT_ID } from './du-lieu.js';

/** Đăng nhập Google được ở đây không. Google chỉ nhận trang có https hoặc localhost, và quản trị phải điền mã trong Cài đặt. */
export const duocGoogle = () => Boolean(GOOGLE_CLIENT_ID) && (location.protocol === 'https:' || location.hostname === 'localhost');

let dangTai = null;
let khiXong = null; // { xong, hong }

function tai() {
  dangTai ??= new Promise((ok, loi) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client?hl=vi';
    s.onload = () => {
      const g = window.google?.accounts?.id;
      if (!g) { loi(new Error('Mã của Google không chạy.')); return; }
      g.initialize({ client_id: GOOGLE_CLIENT_ID, callback: ({ credential }) => gui(credential) });
      ok(g);
    };
    s.onerror = () => loi(new Error('Không tải được mã của Google.'));
    document.head.append(s);
  }).catch((e) => { dangTai = null; throw e; });
  return dangTai;
}

async function gui(the) {
  const nghe = khiXong;
  try {
    const { toi } = await goi('POST', '/api/dang-nhap/google', { the });
    nghe?.xong(toi);
  } catch (e) {
    nghe?.hong(e.message);
  }
}

/** Vẽ nút của Google vào ô. xong(toi) chạy khi đăng nhập được, hong(câu báo) khi không được. */
export async function veNutGoogle(o, xong, hong) {
  khiXong = { xong, hong };
  const g = await tai();
  o.replaceChildren();
  g.renderButton(o, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: Math.min(400, o.clientWidth || 320), locale: 'vi' });
}

export const quenGoogle = () => window.google?.accounts?.id?.disableAutoSelect();
