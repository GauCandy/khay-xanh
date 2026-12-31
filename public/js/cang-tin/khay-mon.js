// Khay inox xếp các món người dùng đã chọn, và món bay từ quầy vào khay.
// Hình món, khay, chậu đều dựng bằng tools/mon-3d, nền trong suốt, cùng một góc nhìn nên đặt chồng lên nhau là khớp.
import { CHAU_DAY, chauDay, O_QUAY } from '../chung/chau-day.js';
import { COM } from './du-lieu.js';
import { MON, sach, vuongMon } from './kho.js';

const O_IMG = new URL('../../img', import.meta.url).pathname; // cùng mã bản với tệp này, nên thay hình là người xem thấy ngay
const COC_PHAN = `${O_IMG}/quang-cao/coc-phan.svg`; // nước chưa có hình
/** ten là tên hình có sẵn trong img/phan, hoặc 'tai-len/...' nếu quản trị tải lên. */
export const anh = (ten) => {
  if (!ten) return COC_PHAN;
  if (ten.startsWith('tai-len/')) return `/anh-mon/${sach(ten.slice(8))}`;
  return `${O_IMG}/phan/${sach(ten)}${/\.\w+$/.test(ten) ? '' : '.webp'}`;
};
/** Món mặn, rau, canh chưa có hình: tấm nhãn giấy ghi hai chữ đầu của tên. */
export const nhanGiay = (ten) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" viewBox="0 0 120 90"><ellipse cx="60" cy="45" rx="54" ry="39" fill="#fffaf0" stroke="#d8c48a"/><g fill="#0b3d20" font-family="Segoe UI, Roboto, sans-serif" font-size="21" font-weight="600" text-anchor="middle">${
  ten.split(' ').slice(0, 2).map((chu, i, ds) => `<text x="60" y="${ds.length > 1 ? 40 + i * 24 : 52}">${sach(chu)}</text>`).join('')}</g></svg>`)}`;

// Khung hình của khay.webp là 29 x 19 cm; NGHIENG là góc ngả của máy ảnh, đáy ngăn sâu 1,7 cm.
const [RONG, CAO, NGHIENG] = [29, 19, (34 * Math.PI) / 180];
const dv = (y, z) => y * Math.cos(NGHIENG) + z * Math.sin(NGHIENG);
/** Kiểu đặt hình: món nằm ở điểm (x, y) dưới đáy khay, khung hình món rộng w cm, ngắm cao hơn đáy h cm, z là độ cao đặt món. */
function cho(x, y, w, h = 0, z = -1.7) {
  const doc = 50 - ((dv(y, z + h) - dv(0, -0.6)) / CAO) * 100;
  return `left:${(50 + (x / RONG) * 100).toFixed(2)}%;top:${doc.toFixed(2)}%;width:${((w / RONG) * 100).toFixed(2)}%`;
}
const phan = (x, y, k) => cho(x, y, 9.6 * k, 0.9 * k); // một phần món, thu nhỏ k lần

// Chỗ của từng phần. Hai phần chung một ngăn thì nằm gối nhau, phần trước lùi về sau.
const NGAN = {
  man: [[phan(7.85, -4.1, 1.08), phan(6.22, -2.7, 0.8)], [phan(-8.75, 5.55, 0.9), phan(-10.0, 6.3, 0.72)], [phan(9.38, -5.1, 0.8)], [phan(-7.4, 4.8, 0.7)]],
  rau: [[phan(0.45, 5.55, 0.9), phan(-0.8, 6.3, 0.72)], [phan(1.75, 4.8, 0.7)]],
};
const COM_CANH = { com: [cho(-5.5, -3.7, 15, 0.94), cho(-5.5, -3.4, 13, 0.94, 0)], canh: cho(9.2, 5.2, 8, 0, -0.4) }; // phần cơm thứ hai xới chồng lên phần đầu

/** Cơm ở ngăn lớn, canh ở ngăn tròn, rau một ngăn, món mặn hai ngăn. Phần thứ ba, thứ tư nằm chung ngăn với phần trước. */
export function veKhay({ mon, com = 1, canh }) {
  const hinh = (ten, ma, kieu, m) => `<img class="khay-mon${m && vuongMon(m) ? ' het' : ''}" data-cho="${ma}" src="${ten || !m ? anh(ten) : nhanGiay(m.ten)}" alt="" style="${kieu}">`;
  const cac = (loai, moiNgan) => {
    const ds = mon.map((id) => MON.get(id)).filter((m) => m.loai === loai);
    return ds.slice(0, NGAN[loai].length).map((m, i) => hinh(m.anh, `${loai}-${i}`, NGAN[loai][i][ds.length > i + moiNgan ? 1 : 0], m));
  };
  return `<div class="khay" aria-hidden="true"><img src="${anh('khay')}" width="900" height="590" alt="">${[
    ...cac('man', 2), ...cac('rau', 1), ...COM_CANH.com.slice(0, com).map((kieu, i) => hinh(COM.anh, `com-${i}`, kieu)), canh ? hinh(MON.get(canh).anh, 'canh-0', COM_CANH.canh, MON.get(canh)) : '',
  ].join('')}</div>`;
}

const oDo = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
/** Miếng nằm đúng dưới điểm bấm. Hai món chung một ngăn thì khung hình chồng lên nhau, mà phần trong suốt của món trên vẫn ăn cú bấm.
 *  Bấm vào khe hở giữa các miếng thì tính cho món có tâm gần nhất. */
export function mieng({ clientX: x, clientY: y }) {
  const ds = document.elementsFromPoint(x, y).filter((o) => o.matches('.khay-mon[data-viec]')).map((o) => ({ o, r: o.getBoundingClientRect() }));
  const trung = ds.find(({ o, r }) => {
    if (!o.naturalWidth) return false;
    oDo.clearRect(0, 0, 1, 1);
    oDo.drawImage(o, r.left - x, r.top - y, r.width, r.height);
    return oDo.getImageData(0, 0, 1, 1).data[3] > 60;
  });
  const xa = ({ r }) => Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
  return (trung ?? ds.sort((a, b) => xa(a) - xa(b))[0])?.o;
}

// ---------- Từ chậu ở quầy sang khay ----------
/** Hình một phần ăn rộng mấy cm, theo khung hình trong tools/mon-3d/dung.py. */
const rongPhan = (ten) => (ten === 'com-trang' ? 15 : ten.startsWith('canh-') ? 8 : ten === 'trung-ran' ? 11.2 : 9.6);
/** Hình trong chậu ở quầy: đầy ắp món, chưa có hình gì thì tấm nhãn giấy. */
export const hinhChau = (m) => (m.anh ? chauDay(m.anh, anh(m.anh)) : `<img src="${nhanGiay(m.ten)}" alt="">`);
/** Tải sẵn hình các miếng lẻ lúc máy rảnh, để lần bấm đầu tiên món nhảy ngay. */
export const taiSanMieng = () => (window.requestIdleCallback ?? setTimeout)(() => { for (const [ten, { le }] of Object.entries(CHAU_DAY)) if (le) new Image().src = `${O_QUAY}/le/${ten}.webp`; });

const giua = (a, b, t) => a + (b - a) * t;
const NHAY = 460; // mili giây một miếng nhảy từ chậu sang khay
const CACH = 65; // miếng sau nhảy trễ hơn miếng trước

/** Từng miếng nhảy khỏi chậu, rơi đúng chỗ trong khay rồi phần ăn hiện ra. Cỡ miếng tính theo cm thật nên khớp với cả chậu lẫn khay. Trả về lúc miếng cuối chạm khay, tính bằng mili giây. */
function nhay(chau, dich, ten) {
  const { k, le, so = 1 } = CHAU_DAY[ten];
  const a = chau.getBoundingClientRect();
  const b = dich.getBoundingClientRect();
  if (!a.width || !b.width) return 0;
  const rong = le ?? rongPhan(ten);
  const tu = (a.width / (12 * k)) * rong; // cỡ miếng lúc còn trong chậu
  const toi = (b.width / rongPhan(ten)) * rong; // cỡ miếng khi nằm trong khay
  const thanh = dich.closest('.thanh-duoi'); // lần bấm đầu tiên thanh dưới còn đang trượt lên: trừ phần nó chưa tới nơi
  const lech = thanh ? thanh.getBoundingClientRect().top - thanh.offsetTop : 0;
  const cho = Array.from({ length: so }, (_, i) => {
    const g = (i / so) * Math.PI * 2 + 0.7;
    const xa = so > 1 ? 1 : 0;
    const x0 = a.left + a.width * (0.46 + 0.17 * Math.cos(g) * xa);
    const y0 = a.top + a.height * (0.46 + 0.15 * Math.sin(g) * xa);
    const x1 = b.left + b.width * (0.5 + 0.2 * Math.cos(g) * xa);
    const y1 = b.top - lech + b.height * (0.5 + 0.17 * Math.sin(g) * xa);
    const hinh = new Image();
    hinh.src = le ? `${O_QUAY}/le/${ten}.webp` : anh(ten);
    hinh.alt = '';
    hinh.className = 'bay';
    hinh.style.cssText = `left:${x0 - tu / 2}px;top:${y0 - tu / 2}px;width:${tu}px;height:${tu}px`;
    document.body.append(hinh);
    const vong = 40 + 50 * Math.random(); // nhảy cao thấp khác nhau
    const xoay = (Math.random() - 0.5) * 160;
    // Đường cong: đi ngang đều, đi dọc theo vòng cung. Chia nhỏ để máy vẽ mượt
    const moc = Array.from({ length: 13 }, (__, j) => {
      const t = j / 12;
      return { transform: `translate(${giua(0, x1 - x0, t)}px, ${giua(0, y1 - y0, t) - vong * 4 * t * (1 - t)}px) rotate(${(le ? xoay : 0) * t}deg) scale(${giua(1, toi / tu, t) * (1 + 0.25 * Math.sin(Math.PI * t))})` };
    });
    return hinh.animate(moc, { duration: NHAY, delay: i * CACH, easing: 'cubic-bezier(.35,.1,.6,1)', fill: 'both' }).finished.then(() => hinh);
  });
  dich.style.setProperty('--tre', `${NHAY + (so - 1) * CACH - 60}ms`);
  dich.classList.add('vua-dat');
  Promise.allSettled(cho).then((ds) => setTimeout(() => { for (const { value } of ds) value?.remove(); for (const x of ds) if (x.status === 'rejected') document.querySelectorAll('.bay').forEach((h) => h.remove()); }, 140));
  return NHAY + (so - 1) * CACH;
}

/** Món từ quầy vào đúng chỗ của nó trong khay. m là món vừa lấy; không lấy từ chậu đầy thì cả hình bay sang, chỗ bấm không có hình thì cốc phấn bay thay. Trả về lúc món tới nơi, tính bằng mili giây. */
export function bay(hinhGoc, dich, m) {
  if (!hinhGoc || !dich || matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  if (hinhGoc.matches('.day') && dich.matches('.khay-mon')) return nhay(hinhGoc, dich, m.anh);
  const a = hinhGoc.getBoundingClientRect();
  const b = dich.getBoundingClientRect();
  if (!a.width || !b.width) return 0;
  const hinh = new Image();
  hinh.src = hinhGoc.currentSrc || hinhGoc.src || COC_PHAN;
  hinh.alt = '';
  hinh.className = 'bay';
  hinh.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
  document.body.append(hinh);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  // Lần bấm đầu tiên thanh dưới còn đang trượt lên: trừ phần nó chưa tới nơi
  const thanh = dich.closest('.thanh-duoi');
  const lech = thanh ? thanh.getBoundingClientRect().top - thanh.offsetTop : 0;
  const dy = b.top - lech + b.height / 2 - (a.top + a.height / 2);
  // Nước không có chỗ trong khay: nhỏ hẳn lại rồi mờ đi
  const nuoc = !dich.matches('.khay-mon');
  const nho = Math.min(1, nuoc ? 0.6 * Math.min(b.width / a.width, b.height / a.height) : b.width / a.width);
  dich.style.removeProperty('--tre');
  dich.classList.add('vua-dat'); // món trong khay hiện ra lúc hình bay tới nơi
  hinh.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.35 - 60}px) scale(${(1 + nho) / 2})`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${nho})`, opacity: nuoc ? 0 : 1 },
  ], { duration: 520, easing: 'ease-in-out' }).finished.finally(() => hinh.remove());
  return 520;
}
