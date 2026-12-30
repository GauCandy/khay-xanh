// Đồ dùng riêng của trang Nhân viên: vẽ lại đúng phần vừa đổi, dòng báo có nút Hoàn tác, hộp ghi lý do, biểu tượng.
import { $, $$, khiGui, moHop, oNhap, xoaLoi } from '../chung/noi-bo.js';
import { sach } from '../chung/chu.js';

/** Điện thoại hay máy rộng. Ngưỡng này trùng với các @media trong nhan-vien.css và nv-bep.css. */
export const hep = matchMedia('(max-width: 699px)');

/** Nhớ một chữ nhỏ trên máy này (màn hay dùng, mục đang xem). Trình duyệt chặn lưu thì coi như chưa nhớ gì. */
export const nho = {
  doc(k) { try { return localStorage.getItem(`khay-xanh:nhan-vien:${k}`) ?? ''; } catch { return ''; } },
  ghi(k, v) { try { localStorage.setItem(`khay-xanh:nhan-vien:${k}`, v); } catch { /* không nhớ được thì thôi */ } },
};

// ---------- Vẽ lại từng phần ----------
const dung = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

function vaCon(cha, ds) {
  const cu = cha.vaCu ?? new Map();
  const moi = new Map();
  const khoa = new Set(ds.map(([k]) => k));
  for (const [k, o] of cu) if (!khoa.has(k)) o.remove();
  let truoc = null;
  for (const [k, html, con] of ds) {
    let o = cu.get(k);
    if (o?.vaHtml !== html) {
      const n = dung(html);
      n.vaHtml = html;
      if (o) o.replaceWith(n); else if (cha.vaCu) n.classList.add('vua-vao');
      o = n;
    }
    moi.set(k, o);
    const sau = truoc ? truoc.nextElementSibling : cha.firstElementChild;
    if (sau !== o) cha.insertBefore(o, sau);
    if (con) vaCon(o, con);
    truoc = o;
  }
  cha.vaCu = moi;
}
/** Cho các con của `cha` khớp với ds = [[khóa, html, con?], ...]. Con nào html vẫn như cũ thì để yên, nên không mất chỗ đang bấm hay đang mở.
 *  con: một ds nữa, vẽ vào bên trong phần tử đó. */
export function va(cha, ds) {
  const nut = cha.contains(document.activeElement) ? document.activeElement.closest('[data-viec], [data-chon]') : null;
  const bo = nut && (nut.dataset.viec ? `[data-viec="${nut.dataset.viec}"]` : '[data-chon]');
  const cho = nut ? $$(bo, cha).indexOf(nut) : -1;
  vaCon(cha, ds);
  if (nut && !nut.isConnected) {
    // Nút vừa bấm bằng bàn phím đã đi mất thì nhảy tới nút cùng việc của phiếu kế tiếp
    const cung = $$(bo, cha);
    (cung.find((x) => x.dataset.id === nut.dataset.id) ?? cung[Math.min(cho, cung.length - 1)])?.focus({ preventScroll: true });
  }
}

/** Chạy `viec` (vẽ lại) mà thứ đang nằm trên cùng màn hình vẫn đứng yên chỗ cũ. */
export function giuCho(trong, viec) {
  const moc = scrollY > 0 ? $$('[data-moc]', trong).filter((o) => getComputedStyle(o).position !== 'sticky').map((o) => [o, o.getBoundingClientRect()]).filter(([, r]) => r.bottom > 8 && r.top < innerHeight) : [];
  viec();
  const con = moc.find(([o]) => o.isConnected);
  if (!con) return;
  const lech = con[0].getBoundingClientRect().top - con[1].top;
  if (Math.abs(lech) > 1) scrollBy({ top: lech, behavior: 'instant' });
}

// ---------- Dòng báo ----------
let hen;
let dangCoNut = false; // dòng đang hiện có nút hoặc báo lỗi, tin nhẹ phải đợi
let dangVe = '';
let cho = null; // tin đang đợi, chỉ giữ tin mới nhất
/** Hộp đang mở thì khoá mọi thứ nằm ngoài nó, nên dòng báo phải dời vào trong hộp. Hộp đóng thì về chỗ cũ. */
export function doiChoNhan() {
  const o = $('.nhan-o');
  const cha = $$('dialog[open]').at(-1) ?? $('.chan-man');
  if (o && o.parentElement !== cha) cha.prepend(o);
}
/** Nút vừa bấm bằng phím đã biến mất thì chỗ đang đứng rơi về đầu trang. */
export const matCho = () => { const o = document.activeElement; return !o || o === document.body || !o.checkVisibility(); };
/** Đứng lại ở nút của đúng phiếu, đúng món vừa làm, không thấy thì về phần nội dung. */
export function dungLai(ve) {
  const hop = $$('dialog[open]').at(-1);
  const trong = hop ?? $('#than > [data-man]:not([hidden])');
  const bo = `[data-id="${CSS.escape(String(ve))}"]`;
  ($(`.nut${bo}`, trong) ?? $(bo, trong) ?? (hop ? $('button', hop) : $('#than'))).focus();
}
/**
 * Dòng báo trên thanh dưới. nut + viec: nút đi kèm, ví dụ Hoàn tác. loi: báo lỗi. nhe: tin không gấp, đợi dòng đang có nút tắt đã.
 * ve: mã phiếu hoặc món mà tin này nói tới. Tin mới về cùng một món thì thay luôn tin cũ, bấm nút bằng phím xong thì đứng lại ở đó.
 */
export function nhan(chu, { nut = '', viec = null, loi = false, nhe = false, ve = '' } = {}) {
  if (nhe && dangCoNut && !(ve && ve === dangVe)) { cho = [chu, { nut, viec, loi, nhe, ve }]; return; }
  doiChoNhan();
  const o = $('#nhan');
  o.className = `nhan ${loi ? 'nhan-loi' : ''}`;
  o.innerHTML = `<span>${sach(chu)}</span>${nut ? `<button type="button">${sach(nut)}</button>` : ''}`;
  o.hidden = false;
  dangCoNut = Boolean(nut || loi) && !nhe; // tin nhẹ sau thay được tin nhẹ trước
  dangVe = ve;
  clearTimeout(hen);
  const tat = () => { if (o.contains(document.activeElement)) hen = setTimeout(tat, 3000); else tatNhan(); }; // đang đứng ở nút thì đừng tắt
  hen = setTimeout(tat, nhe ? 10000 : nut ? 8000 : loi ? 7000 : 4000);
  if (nut) $('button', o).addEventListener('click', async (e) => { tatNhan(); await viec(); if (e.detail === 0 && matCho()) dungLai(ve); }, { once: true });
}
export function tatNhan() {
  clearTimeout(hen);
  $('#nhan').hidden = true;
  dangCoNut = false;
  if (cho) { const tin = cho; cho = null; nhan(...tin); }
}

// ---------- Hộp ghi lý do ----------
/** cac: vài lý do bấm sẵn. viec(lyDo) ném lỗi thì hộp vẫn mở và hiện lỗi. */
export function hopLyDo(tieuDe, chu, cac, nutGui, viec) {
  const d = moHop(tieuDe, `<form><p>${sach(chu)}</p><div class="ly-do" role="group" aria-label="Lý do hay gặp">${cac.map((l) => `<button type="button" data-ly>${sach(l)}</button>`).join('')}</div>
    ${oNhap('lyDo', 'Lý do', '', 'type="text" maxlength="200" autocomplete="off" enterkeyhint="done"')}
    <div class="hang-nut"><button class="nut nut-do" type="submit">${sach(nutGui)}</button><button type="button" class="nut nut-vien" data-dong>Thôi</button></div></form>`, 'hop-nho hop-day');
  const o = $('[name=lyDo]', d);
  const danh = () => { for (const b of $$('[data-ly]', d)) b.setAttribute('aria-pressed', String(b.textContent === o.value.trim())); };
  const doi = () => { danh(); xoaLoi(d); };
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-ly]'); if (b) { o.value = b.textContent; doi(); } });
  o.addEventListener('input', doi);
  danh();
  $('[data-ly]', d)?.focus();
  khiGui($('form', d), async ({ lyDo }) => { await viec(lyDo.trim()); d.close(); });
  return d;
}

// ---------- Biểu tượng ----------
const ve = (duong) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${duong}</svg>`;
export const HINH = {
  chuong: ve('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>'),
  chuongTat: ve('<path d="M8 6.5A6 6 0 0 1 18 11v4M6 10v6l-1.5 2H17M10 21h4M4 3.5l16 17"/>'),
  khac: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>',
  coc: ve('<path d="M6 5h12l-1.6 15H7.6zM6.7 10h10.6"/>'),
  dia: ve('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>'),
  dong: ve('<path d="M6 6l12 12M18 6 6 18"/>'),
  goi: ve('<path d="M5 4h4l1.6 4.4-2.3 1.7a12 12 0 0 0 5.6 5.6l1.7-2.3L20 15v4a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>'),
};
