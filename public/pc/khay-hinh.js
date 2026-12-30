// Hình cái khay ở đầu cột phải, và đường bay của món từ chỗ bấm vào ngăn khay.
import { getState } from '../js/store.js';
import { khayHTML, nganCua } from '../js/khay.js';

const goc = document.getElementById('ck-hinh');
const giamChuyenDong = matchMedia('(prefers-reduced-motion: reduce)');
const dangBay = new Map(); // key của dòng món -> số bản sao còn đang bay tới

/** Vẽ lại khay. vuaDat: key của dòng vừa đặt xuống, để chạy hiệu ứng nảy. */
export function veKhay(vuaDat = null) {
  goc.innerHTML = khayHTML(getState().lines, { vuaDat });
  for (const key of dangBay.keys()) giauMon(key);
}

// Món chưa bay tới nơi thì ngăn vẫn để trống.
function giauMon(key) {
  const mon = goc.querySelector(`.khay-ngan[data-key="${CSS.escape(key)}"] .khay-mon`);
  if (mon) mon.style.visibility = 'hidden';
}

/** Ghi lại vị trí ảnh nguồn trước khi hộp thoại đóng hoặc danh sách đổi chỗ. */
export function chupNguon(anh) {
  if (!anh || giamChuyenDong.matches) return null;
  const o = anh.getBoundingClientRect();
  const thay = o.width > 0 && o.bottom > 0 && o.top < innerHeight && anh.naturalWidth > 0;
  return thay ? { o, src: anh.currentSrc || anh.src } : null;
}

/**
 * Cho bản sao ảnh món bay vào ngăn rồi vẽ lại khay.
 * @param {string} key     dòng món vừa thêm
 * @param {object|null} nguon  kết quả của chupNguon; null thì đặt thẳng xuống khay
 * @param {{moi: boolean, cho: number}} tuyChon  moi: món chưa có trong khay; cho: trễ (ms) khi nhiều món bay nối nhau
 */
export async function bayVao(key, nguon, { moi = true, cho = 0 } = {}) {
  if (!nguon) return veKhay(key);
  const ngan = nganCua(goc, key);
  const anhDich = ngan?.querySelector('.khay-mon img');
  const d = (anhDich ?? ngan ?? goc).getBoundingClientRect();
  if (moi && anhDich) {
    dangBay.set(key, (dangBay.get(key) ?? 0) + 1);
    giauMon(key);
  }

  const { o, src } = nguon;
  const canh = Math.min(o.width, o.height);
  const banSao = new Image();
  banSao.src = src;
  banSao.alt = '';
  banSao.className = 'mon-bay';
  banSao.style.cssText = `left:${o.left + (o.width - canh) / 2}px;top:${o.top + (o.height - canh) / 2}px;width:${canh}px;height:${canh}px`;
  document.body.append(banSao);

  const canhDich = anhDich ? d.width : canh * 0.3;
  const dx = d.left + d.width / 2 - (o.left + o.width / 2);
  const dy = d.top + d.height / 2 - (o.top + o.height / 2);
  const co = canhDich / canh;
  const cong = Math.min(90, 30 + Math.abs(dx) * 0.08); // độ vồng của đường bay
  const bay = banSao.animate([
    { transform: 'translate(0, 0) scale(1)', easing: 'cubic-bezier(.35,.1,.6,.7)' },
    { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - cong}px) scale(${(1 + co) / 2})`, offset: 0.55, easing: 'cubic-bezier(.4,.3,.6,1)' },
    { transform: `translate(${dx}px, ${dy}px) scale(${co})` },
  ], { duration: 450, delay: cho, fill: 'both' });

  try { await bay.finished; } catch { /* bị huỷ thì đặt thẳng món xuống */ }
  banSao.remove();
  const con = (dangBay.get(key) ?? 1) - 1;
  if (con > 0) dangBay.set(key, con);
  else dangBay.delete(key);
  veKhay(key);
}
