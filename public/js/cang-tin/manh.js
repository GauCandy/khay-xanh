// Những mảnh giao diện dùng chung của trang đặt cơm: dòng báo, hộp hỏi lại, ô nhập và lỗi từng ô.
import '../chung/bam-dup.js';
import { LoiGoi } from '../chung/goi.js';
import { sach } from '../chung/chu.js';

export const $ = (id) => document.getElementById(id);

/** Câu cho máy đọc màn hình. Hộp nào đang mở thì chỉ những gì nằm trong hộp đó mới được đọc. */
export const doc = (chu) => { ([...document.querySelectorAll('dialog[open] > .an-chu[role=status]')].at(-1) ?? $('doc-len')).textContent = chu; };

/** Bộ chọn để tìm lại đúng nút này sau khi vùng chứa nó được vẽ lại. */
export const khoaCua = (o) => ['data-them', 'data-bot', 'data-khay', 'data-viec', 'id'].filter((k) => o.hasAttribute(k)).map((k) => `[${k}="${CSS.escape(o.getAttribute(k))}"]`)[0] ?? '';
export const dangHien = (bo) => [...document.querySelectorAll(bo)].find((x) => x.offsetWidth);

// ---------- Dòng báo ----------
let henTat;
let conBao = 0; // còn hiện bao lâu, tính bằng mili giây
let moiBao = false; // vừa báo xong: phím Tab đầu tiên tới thẳng nút trên dòng báo, các lần sau đi như thường
let dungTu = null; // chỗ đang đứng trước khi bước vào dòng báo
const tatSau = () => { clearTimeout(henTat); if (!document.hidden) henTat = setTimeout(tatBao, conBao); }; // đang xem thẻ khác thì chờ quay lại mới tính giờ
document.addEventListener('visibilitychange', () => { if (!$('bao').hidden) tatSau(); });

/** Dòng báo ngắn. nut là { ten, viec } nếu có việc làm được ngay. */
export function bao(chu, nut) {
  const o = $('bao');
  if (o.contains(document.activeElement)) veChoCu();
  doiChoBao();
  o.innerHTML = `<span>${sach(chu)}</span>${nut ? `<button type="button" tabindex="-1" data-viec="${sach(nut.viec)}">${sach(nut.ten)}</button>` : ''}`;
  o.hidden = false;
  moiBao = Boolean(nut);
  doc(nut ? `${chu} Có nút ${nut.ten}.` : chu);
  conBao = nut || chu.length > 70 ? 9000 : 4500;
  tatSau();
}
export function tatBao() {
  const o = $('bao');
  clearTimeout(henTat);
  if (o.contains(document.activeElement)) veChoCu();
  o.hidden = true;
}
/** Tờ phiếu đang mở thì che hết những gì nằm ngoài nó, nên dòng báo phải theo vào trong. Đóng tờ phiếu thì theo ra. */
export function doiChoBao() {
  const cho = $('to-khay').open ? $('to-khay') : document.body;
  if ($('bao').parentElement !== cho) cho.append($('bao'));
}
/** Từ nút trên dòng báo về lại chỗ vừa đứng. Chỗ đó đã vẽ lại thì tìm nút cùng tên. */
function veChoCu() {
  const { o, khoa } = dungTu ?? {};
  dungTu = null;
  ((o?.isConnected && o.offsetWidth ? o : khoa && dangHien(khoa)) || $('tieu-de')).focus({ preventScroll: true });
}
const nutBao = () => {
  const nut = $('bao').querySelector('button');
  return nut?.offsetWidth && (nut.closest('dialog') || !document.querySelector('dialog[open]')) ? nut : null;
};
// Dòng báo nằm cuối trang, bấm Tab mấy chục lần mới tới. Nên Tab là vào thẳng nút, Tab nữa thì đi tiếp từ chỗ cũ, Shift Tab hay Escape thì về chỗ cũ.
// Nút mang tabindex -1: chỗ cũ mà đứng ngay trước dòng báo thì đi tiếp lại rơi vào chính nút này, kẹt mãi
document.addEventListener('keydown', (e) => {
  const nut = nutBao();
  if (!nut || !['Tab', 'Escape'].includes(e.key)) return;
  if (document.activeElement === nut) {
    if (e.key === 'Escape') { e.preventDefault(); tatBao(); return; }
    if (e.shiftKey) e.preventDefault();
    veChoCu();
  } else if (e.key === 'Tab' && !e.shiftKey && moiBao && !document.activeElement.matches('textarea, input:not([type=radio], [type=checkbox])')) { e.preventDefault(); nut.focus(); } // đang gõ dở thì để Tab sang ô kế
});
{
  const o = $('bao');
  // Đang đứng ở nút hay đang rê chuột trên dòng báo thì chưa tắt
  o.addEventListener('focusin', ({ relatedTarget: tu }) => { moiBao = false; clearTimeout(henTat); if (!o.contains(tu)) dungTu = tu && tu !== document.body ? { o: tu, khoa: khoaCua(tu) } : null; });
  o.addEventListener('pointerenter', () => clearTimeout(henTat));
  for (const roi of ['focusout', 'pointerleave']) o.addEventListener(roi, () => { if (!o.hidden) tatSau(); });
}
let choBao = null;
/** Báo sau khi chuyển trang xong, vì chuyển trang thì dòng báo cũ bị tắt. */
export const baoSauKhiChuyen = (...tin) => { choBao = tin; };
export function daChuyen() {
  tatBao();
  doc(''); // câu lỗi của trang trước không được nằm lại cho máy đọc màn hình
  if (choBao) bao(...choBao);
  choBao = null;
}

let choCuon = false;
/** Về trang chủ và đứng ngay ở chỗ chọn món thay vì ở đầu trang. */
export function moQuay() { choCuon = true; location.hash = '#/'; }
export const canCuonQuay = () => { const c = choCuon; choCuon = false; return c; };

/** Vẽ lại một vùng mà không làm mất chỗ đang chọn bằng bàn phím. */
export function veLai(o, html) {
  if (o.cu === html && o.childNodes.length) return; // không đổi gì thì để yên, đỡ nháy hình và mất chữ đang bôi
  const dang = o.contains(document.activeElement) ? document.activeElement : null;
  const khoa = dang ? [khoaCua(dang)] : [];
  if (dang?.dataset.bot) khoa.push(`[data-them="${CSS.escape(dang.dataset.bot)}"]`); // dòng cơm về 0 vẫn còn đó thì đứng lại ở nút thêm
  if (dang?.dataset.bot) { // bớt món về 0 thì dòng đó mất: sang nút bớt của dòng kế, hết dòng dưới thì lên dòng trên
    const cac = [...o.querySelectorAll('[data-bot]')];
    const i = cac.indexOf(dang);
    khoa.push(...[...cac.slice(i + 1), ...cac.slice(0, i).reverse()].map(khoaCua));
  }
  o.innerHTML = html;
  o.cu = html;
  if (dang) (khoa.filter(Boolean).map((k) => o.querySelector(`${k}:not([hidden])`)).find(Boolean) ?? o.querySelector('[tabindex], button, a'))?.focus({ preventScroll: true });
}

/** Hỏi trước khi làm. Trả về true nếu bấm đồng ý, false nếu bấm nút kia, null nếu chỉ đóng hộp.
 *  nguyHiem: việc khó lấy lại, nút đồng ý màu đỏ. Không thì nút nên bấm là nutThoi, hay nutDongY nếu có nenDongY. */
export function hoi(tieuDe, chu, nutDongY, nutThoi, { nguyHiem = true, nenDongY = false } = {}) {
  return new Promise((xong) => {
    const d = document.createElement('dialog');
    d.className = 'hop';
    d.setAttribute('aria-labelledby', 'hop-ten');
    d.setAttribute('aria-describedby', 'hop-chu');
    const thoi = `<button type="button" class="nut${nguyHiem || nenDongY ? ' nut-vien' : ''}" data-tl="0"${nenDongY ? '' : ' autofocus'}>${sach(nutThoi)}</button>`;
    const dongY = `<button type="button" class="nut${nguyHiem ? ' nut-do' : nenDongY ? '' : ' nut-vien'}" data-tl="1"${nenDongY ? ' autofocus' : ''}>${sach(nutDongY)}</button>`;
    d.innerHTML = `<div class="hop-trong"><h2 id="hop-ten">${sach(tieuDe)}</h2><p id="hop-chu">${sach(chu)}</p><div class="hop-nut">${nenDongY ? dongY + thoi : thoi + dongY}</div></div>`;
    let y = null;
    d.addEventListener('click', (e) => {
      const nut = e.target.closest('[data-tl]');
      if (nut) y = nut.dataset.tl === '1';
      if (nut || e.target === d) d.close(); // khoảng đệm nằm trong .hop-trong, nên bấm trúng d là bấm ra ngoài hộp
    });
    d.addEventListener('close', () => { d.remove(); xong(y); });
    document.body.append(d);
    d.showModal();
  });
}

// ---------- Biểu mẫu ----------
export const oChon = (ten, giaTri, chon, trong, khoa = false) => `<label class="o-chon"><input type="radio" name="${ten}" value="${sach(giaTri)}"${chon ? ' checked' : ''}${khoa ? ' disabled' : ''}><span>${trong}</span></label>`;
let soO = 0;
/** ten trùng tên trường máy chủ trả về trong cacLoi. Mã id tự đánh số vì hai biểu mẫu trên cùng trang có thể có ô trùng tên. */
const khungO = (ten, nhan, nhac, veO) => {
  const id = `o${++soO}`;
  return `<div class="o-nhap"><label for="${id}">${nhan}</label>${veO(`id="${id}" name="${ten}" aria-describedby="${nhac ? `${id}-nhac ` : ''}${id}-loi"`, id)}${
    nhac ? `<p class="nhac" id="${id}-nhac">${nhac}</p>` : ''}<p class="loi" id="${id}-loi" data-loi="${ten}" hidden></p></div>`;
};
export const oNhap = (ten, nhan, thuocTinh, giaTri = '', nhac = '') => khungO(ten, nhan, nhac, (tt) => `<input ${tt} value="${sach(giaTri)}" ${thuocTinh}>`);
/** Ô email của khách đặt không cần tài khoản, kèm lối đăng nhập cho ai đã có. */
export const oEmail = (coThu) => `${oNhap('email', coThu ? 'Email để nhận hóa đơn' : 'Email của bạn', 'type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" enterkeyhint="done" placeholder="ten@gmail.com"', '', coThu ? '' : 'Căng tin chưa gửi được hóa đơn qua email, đặt xong bạn chụp lại phiếu nhé.')}
  <p class="nhac co-tk">Có tài khoản rồi? <a class="lk" href="#/dang-nhap">Đăng nhập</a></p>`;
/** Ô viết được vài dòng. */
export const oNhapDai = (ten, nhan, thuocTinh, giaTri = '') => khungO(ten, nhan, '', (tt) => `<textarea ${tt} ${thuocTinh}>${sach(giaTri)}</textarea>`);
/** Ô mật khẩu có nút hiện chữ. */
export const oMatKhau = (ten, nhan, thuocTinh, nhac = '') => khungO(ten, nhan, nhac, (tt, id) => `<div class="mk"><input ${tt} type="password" ${thuocTinh}><button type="button" class="lk" data-hien-mk="${id}" aria-pressed="false" aria-label="Hiện mật khẩu">Hiện</button></div>`);
document.addEventListener('click', (e) => {
  const nut = e.target.closest('[data-hien-mk]');
  if (!nut) return;
  const o = $(nut.dataset.hienMk);
  const hien = o.type === 'password';
  o.type = hien ? 'text' : 'password';
  nut.textContent = hien ? 'Ẩn' : 'Hiện';
  nut.setAttribute('aria-pressed', hien);
});

/** Ghi lỗi dưới một ô của biểu mẫu f. chu trống là xóa lỗi. Trả về false nếu biểu mẫu không có ô đó. */
export function hienLoi(f, ten, chu) {
  const p = f.querySelector(`[data-loi="${CSS.escape(ten)}"]`);
  if (!p) return false;
  p.textContent = chu;
  p.hidden = !chu;
  // Nơi nhận và giờ nhận là nhóm nút chọn, ô mang tên diemId, meId
  for (const o of f.querySelectorAll(`[name="${CSS.escape(ten)}"], [name="${CSS.escape(ten)}Id"]`)) if (chu) o.setAttribute('aria-invalid', 'true'); else o.removeAttribute('aria-invalid');
  return true;
}
/** Đưa con trỏ tới ô lỗi đầu tiên theo thứ tự trên trang. */
export function toiOLoi(f) {
  const p = f.querySelector('.loi:not([hidden])');
  if (!p) return;
  const o = p.closest('.o-nhap, fieldset') ?? p.parentElement;
  const vao = o.querySelector('[aria-invalid]:not([disabled])') ?? o.querySelector('input:not([disabled]), textarea');
  vao?.focus({ preventScroll: true });
  o.scrollIntoView({ block: 'center' });
  doc(p.textContent);
}
/**
 * Gắn việc gửi cho biểu mẫu: khóa nút trong lúc gửi, lỗi từng ô hiện đúng chỗ, lỗi chung hiện ở ô .loi-chung trên nút.
 * viec(duLieu) nhận các ô đã đổi thành đối tượng.
 */
export function khiGui(f, viec) {
  f.noValidate = true;
  const nut = f.querySelector('[type=submit]');
  const chung = f.querySelector('.loi-chung');
  f.addEventListener('input', (e) => { if (e.target.name) hienLoi(f, e.target.name, ''); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (nut.disabled) return;
    for (const p of f.querySelectorAll('.loi')) { p.hidden = true; p.textContent = ''; }
    for (const i of f.querySelectorAll('[aria-invalid]')) i.removeAttribute('aria-invalid');
    nut.disabled = true;
    nut.setAttribute('aria-busy', 'true');
    let loi;
    try { await viec(Object.fromEntries(new FormData(f))); } catch (x) { loi = x; }
    nut.disabled = false;
    nut.removeAttribute('aria-busy');
    if (!loi) return;
    if (!(loi instanceof LoiGoi)) console.error(loi);
    let sot = '';
    for (const [ten, chu] of Object.entries(loi.cacLoi ?? {})) if (!hienLoi(f, ten, chu)) sot ||= chu;
    if (sot || !Object.keys(loi.cacLoi ?? {}).length) {
      chung.textContent = sot || (loi instanceof LoiGoi ? loi.message : 'Trang gặp trục trặc. Tải lại rồi thử lại nhé.');
      chung.hidden = false;
      nut.focus({ preventScroll: true });
      doc(chung.textContent);
    } else toiOLoi(f);
  });
}
/** Dòng lỗi chung và nút gửi ở cuối biểu mẫu. */
export const nutGui = (chu, them = '') => `<p class="loi loi-chung" hidden></p><div class="don-viec"><button type="submit" class="nut">${chu}</button>${them}</div>`;
