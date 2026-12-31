// Chuyển động của trang đặt cơm, máy tính và điện thoại dùng chung. Phần không cần tính toạ độ nằm ở css/chuyen-dong.css.
// Chỉ đổi transform, opacity, clip-path nên không xô bố cục. Máy đặt "giảm chuyển động" thì mọi hàm ở đây đứng yên.
// Không có gì bị giấu đi để chờ hiện: chỗ này mà hỏng thì trang vẫn dùng được như thường.
import { tien } from './kho.js';
import { $, dangHien } from './manh.js';

const itDong = matchMedia('(prefers-reduced-motion: reduce)');
const EM = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const NAY = 'cubic-bezier(0.3, 1.5, 0.5, 1)';
const DUNG = { transform: 'none', opacity: 1 };

/** Cho o chạy một lượt. ma: tên của chuyển động, bấm dồn dập thì lượt cũ cùng tên bỏ dở để chạy lượt mới. */
function chay(o, moc, { ma = '', ...tuy } = {}) {
  if (!o || itDong.matches || !o.getClientRects().length) return null;
  if (ma) for (const a of o.getAnimations()) if (a.id === ma) a.cancel();
  return o.animate(moc, { duration: 300, easing: EM, fill: 'backwards', id: ma, ...tuy });
}

// ---------- Mở trang, bày quầy ----------
/** Đầu trang chủ lúc mới mở: câu chào trồi lên, ảnh quầy trượt vào từ bên phải. */
export function moDau() {
  const len = (o, tre, y = 26) => chay(o, [{ transform: `translateY(${y}px)`, opacity: 0 }, DUNG], { duration: 520, delay: tre });
  len($('tieu-de'), 0, 34);
  len($('chon-buoi'), 110);
  len($('han'), 190);
  chay(document.querySelector('.dau-anh'), [{ transform: 'translateX(70px)', opacity: 0 }, DUNG], { duration: 780, delay: 40 });
}

/** Một chậu bưng ra đặt xuống quầy: rơi nhẹ, chạm mặt quầy rồi nảy lên một chút. mo: lúc mở trang, chậu rơi từ cao hơn và hiện dần; cuộn tới sau thì rơi thấp thôi để khỏi che tên nhóm. */
const datXuong = (o, tre, mo) => chay(o, [
  { transform: mo ? 'translateY(-38px) rotate(-2.5deg) scale(1.05)' : 'translateY(-14px) rotate(-1.5deg)', opacity: mo ? 0 : 1, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' },
  { transform: 'translateY(3px) scale(1, 0.97)', opacity: 1, offset: 0.52, easing: 'ease-out' },
  { transform: 'translateY(-6px)', opacity: 1, offset: 0.74, easing: 'ease-in' },
  DUNG,
], { duration: 560, delay: tre, easing: 'linear' });

let maBay = ''; // buổi đang bày trên quầy; thực đơn tự cập nhật trong cùng buổi thì không diễn lại
let matChau = null;
/** Bày quầy cho buổi mang mã ma: vé suất ra trước, chậu đang thấy đặt xuống lần lượt, chậu ở dưới đợi cuộn tới. */
export function bayQuay(ma) {
  matChau?.disconnect();
  const moi = ma !== maBay;
  maBay = ma;
  if (!moi || itDong.matches) return;
  $('suat').querySelectorAll('.ve').forEach((o, i) => chay(o, [{ transform: 'translateX(-34px) rotate(-3deg)', opacity: 0 }, DUNG], { duration: 460, delay: 160 + i * 80 }));
  chay($('suat').querySelector('.khay-san, .goi-y'), [{ transform: 'translateY(18px)', opacity: 0 }, DUNG], { duration: 420, delay: 420 });

  let i = 0;
  matChau = new IntersectionObserver((ds) => {
    let j = 0;
    for (const { isIntersecting, target } of ds) {
      if (!isIntersecting) continue;
      matChau.unobserve(target);
      if (target.matches('.bien')) chay(target.querySelector('img'), [{ opacity: 0.3 }, { opacity: 1, offset: 0.2 }, { opacity: 0.4, offset: 0.34 }, { opacity: 1, offset: 0.6 }, { opacity: 0.7, offset: 0.72 }, { opacity: 1 }], { duration: 700, easing: 'linear' });
      else datXuong(target, j++ * 60, false);
    }
  });
  for (const o of $('cac-nhom').querySelectorAll('.chau')) {
    const r = o.getBoundingClientRect();
    if (r.width && r.top < innerHeight) datXuong(o, 300 + Math.min(i++, 14) * 60, true); else matChau.observe(o);
  }
  const bien = document.documentElement.dataset.man === 'dt' && $('cac-nhom').querySelector('.bien'); // máy tính đã có đèn riêng ở quang-cao.js
  if (bien) matChau.observe(bien);
}

// ---------- Lấy món, bỏ món ----------
const khayHien = () => dangHien('dialog[open] .phieu-khay .khay') ?? dangHien('.phieu-khay .khay, .td-khay .khay');
/** Số trên bộ đếm của món nảy lên, ở quầy lẫn trên phiếu. */
export function naySo(...cacMa) {
  for (const ma of new Set(cacMa)) {
    const m = CSS.escape(ma);
    for (const o of document.querySelectorAll(`[data-dem="${m}"] b, [data-chau="${m}"] > .so`)) chay(o, [{ transform: 'scale(1.75)' }, { transform: 'none' }], { ma: 'so', duration: 340, easing: NAY });
  }
}
/** Vừa lấy một phần từ chậu: chậu rung vì bị xúc, khay nhún xuống lúc món rơi tới. toi: mili giây từ lúc bấm tới lúc món chạm khay. */
export function vuaLay(chau, toi) {
  chay(chau, [{ transform: 'none' }, { transform: 'translateY(4px) rotate(1.6deg)', offset: 0.2 }, { transform: 'translateY(-5px) rotate(-1.8deg)', offset: 0.5 }, { transform: 'translateY(1px) rotate(0.6deg)', offset: 0.78 }, { transform: 'none' }], { ma: 'xuc', duration: 380, easing: 'ease-out' });
  nhun(toi);
}
/** Khay nhún một cái. Chưa có khay, như phiếu chỉ có nước, thì hình ly nhún. */
export const nhun = (toi = 0) => chay(khayHien() ?? dangHien('.td-khay, .td-ly'), [{ transform: 'none' }, { transform: 'translateY(6px) scale(0.975)', offset: 0.3 }, { transform: 'translateY(-3px)', offset: 0.65 }, { transform: 'none' }], { ma: 'nhun', duration: 340, delay: Math.max(0, toi - 50), easing: 'ease-out' });

/** Các món đang nằm trong khay và chỗ của chúng, để lát nữa biết món nào vừa ra khỏi khay. */
export const chupKhay = () => (itDong.matches ? [] : [...(khayHien()?.querySelectorAll('.khay-mon') ?? [])].map((o) => ({ hinh: o.src, r: o.getBoundingClientRect() })));
/** Món vừa bỏ thì văng ra khỏi khay. truoc: khay lúc chưa bỏ, lấy từ chupKhay(). */
export function vangRa(truoc) {
  const con = chupKhay().map((x) => x.hinh);
  const mat = truoc.filter(({ hinh }) => { const i = con.indexOf(hinh); if (i >= 0) con.splice(i, 1); return i < 0; });
  for (const { hinh, r } of mat.slice(-2)) {
    const o = new Image();
    o.src = hinh;
    o.alt = '';
    o.className = 'bay';
    o.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    (document.querySelector('dialog[open]') ?? document.body).append(o); // tờ phiếu đang mở thì che hết những gì nằm ngoài nó
    o.animate([DUNG, { transform: 'translate(12px, -46px) rotate(14deg) scale(1.1)', opacity: 1, offset: 0.4, easing: 'ease-in' }, { transform: 'translate(46px, 60px) rotate(70deg) scale(0.7)', opacity: 0 }], { duration: 520, easing: 'ease-out' }).finished.finally(() => o.remove());
  }
}
/** Lấy khay làm sẵn: từng món rơi vào khay, món này sau món kia. */
export function xepKhay() {
  if (itDong.matches) return;
  const cac = [...(khayHien()?.querySelectorAll('.khay-mon') ?? [])];
  cac.forEach((o, i) => { o.style.setProperty('--tre', `${60 + i * 95}ms`); o.classList.add('vua-dat'); });
  nhun(cac.length * 95 + 160);
}
/** Dòng món vừa thêm vào phiếu trượt ra. */
export const dongVao = (li) => chay(li, [{ transform: 'translateX(-22px)', opacity: 0 }, DUNG], { duration: 340 });

// ---------- Tiền chạy số ----------
const soTien = new Map(); // tên ô tiền -> { nay: số đang hiện, khung: khung hình sắp vẽ }
/** Các ô tiền khớp bo chạy từ số cũ sang den. Gọi sau mỗi lần vẽ lại phiếu. */
export function chayTien(ten, bo, den) {
  const { nay: tu = den, khung } = soTien.get(ten) ?? {};
  cancelAnimationFrame(khung);
  const cac = [...document.querySelectorAll(bo)];
  const ghi = (so) => { for (const o of cac) o.textContent = tien(so); };
  if (!cac.length || tu === den || itDong.matches || document.hidden) {
    if (tu !== den) ghi(den);
    if (cac.length || !den) soTien.set(ten, { nay: den });
    return;
  }
  const dau = performance.now();
  const buoc = (luc) => {
    const t = Math.min(1, Math.max(0, luc - dau) / 420);
    const nay = t < 1 ? Math.round((tu + (den - tu) * (1 - (1 - t) ** 3)) / 500) * 500 : den;
    ghi(nay);
    soTien.set(ten, { nay, khung: t < 1 ? requestAnimationFrame(buoc) : 0 });
  };
  buoc(dau);
}

/** Hơi nóng trên khay chạy tiếp chứ không bắt đầu lại mỗi lần phiếu vẽ lại. */
export function noiHoi() {
  for (const o of document.querySelectorAll('.phieu-khay .khay, .td-khay .khay')) for (const a of o.getAnimations({ subtree: true })) if (a.animationName === 'boc-hoi') a.startTime = 0;
}

// ---------- Vệt sáng trượt giữa các nút ----------
const dangSang = new WeakMap(); // thanh nút -> nút đang sáng
/** Vệt nền của nút đang chọn (::before của dang) trượt từ nút cũ sang. */
export function truotToi(thanh, dang) {
  const cu = dangSang.get(thanh);
  if (cu === dang || !dang) return;
  dangSang.set(thanh, dang);
  if (!cu?.isConnected) return;
  const [a, b] = [cu.getBoundingClientRect(), dang.getBoundingClientRect()];
  if (!a.width || !b.width) return;
  chay(dang, [{ transform: `translateX(${a.left - b.left}px) scaleX(${a.width / b.width})` }, { transform: 'none' }], { duration: 340, pseudoElement: '::before' });
}

// ---------- Chuyển trang, biểu mẫu mở thêm ô ----------
const SAU = { 'thuc-don': 0, don: 2 }; // các trang còn lại nằm ở giữa
const doSau = ({ ten, so }) => (so ? 3 : SAU[ten] ?? 1);
let lucSang = 0;
/** Đi tới thì trang mới vào từ bên phải, lui về thì vào từ bên trái. */
export function sangTrang(truoc, nay) {
  lucSang = performance.now();
  const x = doSau(nay) < doSau(truoc) ? -44 : 44;
  for (const o of document.querySelectorAll('.trang:not([hidden])')) chay(o, [{ transform: `translateX(${x}px)`, opacity: 0 }, DUNG], { ma: 'trang', duration: 360 });
  chay($('tieu-de'), [{ transform: `translateX(${x / 2}px)`, opacity: 0 }, DUNG], { ma: 'trang', duration: 420 });
}

const lanLuot = (cac) => cac.forEach((o, i) => chay(o, [{ transform: 'translateY(-12px)', opacity: 0 }, DUNG], { duration: 280, delay: i * 40 }));
// Chọn xong một bước thì ô của bước kế mở ra, câu lỗi thì lắc. Vùng vừa mở không đổi chỗ, vì điện thoại đang đo nó để cuộn
new MutationObserver((ds) => {
  if (performance.now() - lucSang < 400) return; // cả trang đang trượt vào rồi
  const truocAn = new Map();
  for (const { type, target, oldValue } of ds) {
    if (type === 'attributes' && !truocAn.has(target)) truocAn.set(target, oldValue !== null);
    else if (type === 'childList' && ['o-diem', 'phong-san'].includes(target.id)) lanLuot([...new Set(target.querySelectorAll('.o-chon, button'))]);
  }
  for (const [o, an] of truocAn) {
    if (!an || o.hidden || !o.closest('form')) continue;
    if (o.matches('.loi')) chay(o, [0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 360, easing: 'ease-out' });
    else chay(o, [{ clipPath: 'inset(0 -10px 100% -10px)', opacity: 0.2 }, { clipPath: 'inset(0 -10px -14px -10px)', opacity: 1 }], { duration: 320 });
  }
}).observe($('noi-dung'), { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });
