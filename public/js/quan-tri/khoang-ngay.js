// Ngày tháng của trang Quản trị: hôm nay theo giờ máy chủ, ô ngày viết kiểu Việt, nút chọn khoảng, và cách gọi tên một khoảng.
import { $, $$, goi } from '../chung/noi-bo.js';
import { buoiNgay, congNgay, maNgay, ngayNgan, sach, tenBuoi, thuNgay } from '../chung/chu.js';

let lech = null;
/** Lấy theo đồng hồ máy chủ, vì máy của người xem có thể sai giờ. */
export async function luc() {
  lech ??= (await goi('GET', '/api/khoi-dau')).luc - Date.now();
  return Date.now() + lech;
}
export const homNay = async () => maNgay(await luc());

// ---------- Ô ngày ----------
// Ô ngày của trình duyệt hiện tháng trước ngày khi máy để tiếng Anh, nên dùng ô chữ, còn lịch của trình duyệt chỉ để bấm chọn.
const LA_NGAY = /^20\d\d-\d\d-\d\d$/;
/** "2026-12-28" -> "28/12/2026" */
export const vietNgay = (ma) => (LA_NGAY.test(ma ?? '') ? ma.split('-').reverse().join('/') : '');
/** Ngày không có thật thì trả về ''. */
const ghepNgay = (d, m, y) => { const ma = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`; return LA_NGAY.test(ma) && !Number.isNaN(Date.parse(ma)) && congNgay(ma, 0) === ma ? ma : ''; };
/** "28/12/2026", "28/12", "28-12-26", "28122026" -> "2026-12-28". Thiếu năm thì lấy năm gần nhất mà ngày đó chưa vượt quá tran. */
function hieuNgay(chu, tran) {
  const s = chu.trim();
  const [d, m, y = ''] = /^\d{4}$|^\d{6}$|^\d{8}$/.test(s) ? [s.slice(0, 2), s.slice(2, 4), s.slice(4)] : s.split(/[^\d]+/).filter(Boolean);
  if (!d || !m || d.length > 2 || m.length > 2 || ![0, 2, 4].includes(y.length)) return '';
  if (y) return ghepNgay(d, m, y.padStart(4, '20'));
  const nam = Number(tran.slice(0, 4));
  return [nam, nam - 1, nam - 2, nam - 3, nam - 4].map((n) => ghepNgay(d, m, String(n))).find((n) => n && n <= tran) ?? ''; // lùi tới bốn năm vì có ngày 29/2
}
const tran = (i) => i.max || i.dataset.toi || congNgay(maNgay(Date.now() + (lech ?? 0)), 183);

const ICH = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M3 5.5h14v11H3zM3 9h14M6.5 3v3.5M13.5 3v3.5"/></svg>';
/** Ô ngày trần, cho chỗ đã có nhãn riêng. */
export const oLich = (id, ten, nhan, giaTri, them = '') => `<span class="o-ngay"><input type="text" id="${id}" name="${ten}" value="${vietNgay(giaTri)}" data-o-ngay inputmode="numeric" maxlength="10" autocomplete="off" placeholder="ngày/tháng/năm" ${them}><input type="date" class="o-ngay-lich" tabindex="-1" aria-hidden="true"><button type="button" data-mo-lich aria-label="Mở lịch, ${sach(nhan.charAt(0).toLowerCase() + nhan.slice(1))}">${ICH}</button></span>`;
/** Một ô ngày có nhãn và chỗ hiện lỗi như oNhap. giaTri là mã ngày hoặc ''; them là thuộc tính viết thêm cho ô chữ, ví dụ min="2026-12-01" max="2026-12-28". */
export const oNgay = (ten, nhan, giaTri = '', them = '') => `<div class="o" data-o="${ten}"><label for="o-${ten}">${nhan}</label>${oLich(`o-${ten}`, ten, nhan, giaTri, `aria-describedby="loi-${ten}" ${them}`)}<p class="loi" id="loi-${ten}" hidden></p></div>`;
/** o là ô chữ, hoặc phần tử có ô đó bên trong. Trả về "2026-12-28", chưa ghi hay ghi sai thì ''. */
export function docONgay(o) {
  const i = o?.matches('[data-o-ngay]') ? o : o && $('[data-o-ngay]', o);
  return i ? hieuNgay(i.value, tran(i)) : '';
}

document.addEventListener('input', (e) => {
  const i = e.target;
  if (i.matches?.('.o-ngay-lich')) {
    const chu = $('[data-o-ngay]', i.parentElement);
    if (!i.value) return;
    chu.value = vietNgay(i.value);
    for (const t of ['input', 'change']) chu.dispatchEvent(new Event(t, { bubbles: true }));
    chu.focus();
  } else if (i.matches?.('[data-o-ngay]') && e.inputType === 'insertText' && i.selectionStart === i.value.length) {
    // Bàn phím số của điện thoại không có dấu gạch chéo nên tự thêm sau ngày và sau tháng
    i.value = i.value.replace(/\/{2,}/g, '/').replace(/^(\d\d)(\d*)$/, '$1/$2').replace(/^(\d{1,2}\/\d\d)(\d*)$/, '$1/$2');
  }
});
document.addEventListener('focusout', (e) => { if (e.target.matches?.('[data-o-ngay]')) e.target.value = vietNgay(docONgay(e.target)) || e.target.value; });
document.addEventListener('click', (e) => {
  const nut = e.target.closest?.('[data-mo-lich]');
  if (!nut) return;
  const [chu, lich] = ['[data-o-ngay]', '.o-ngay-lich'].map((x) => $(x, nut.parentElement));
  lich.min = chu.min;
  lich.max = chu.max;
  lich.value = docONgay(chu);
  try { lich.showPicker(); } catch { lich.focus(); }
});

// ---------- Khoảng ngày ----------
const soNgay = (tu, den) => Math.round((Date.parse(den) - Date.parse(tu)) / 864e5) + 1;
const dauThang = (n) => `${n.slice(0, 7)}-01`;
const cuoiThang = (n) => congNgay(dauThang(congNgay(dauThang(n), 31)), -1);
const dauTuan = (n) => congNgay(n, -((new Date(`${n}T00:00:00Z`).getUTCDay() + 6) % 7));

const NHANH = {
  'hom-nay': ['Hôm nay', (n) => [n, n]],
  'tuan-nay': ['Tuần này', (n) => [dauTuan(n), n]],
  'tuan-truoc': ['Tuần trước', (n) => [congNgay(dauTuan(n), -7), congNgay(dauTuan(n), -1)]],
  'thang-nay': ['Tháng này', (n) => [dauThang(n), n]],
  'thang-truoc': ['Tháng trước', (n) => { const c = congNgay(dauThang(n), -1); return [dauThang(c), c]; }],
  '30-ngay': ['30 ngày qua', (n) => [congNgay(n, -29), n]],
  'ba-thang': ['Ba tháng gần đây', (n) => [dauThang(congNgay(dauThang(n), -32)), n]], // đủ dài để gộp theo tháng mà so các tháng với nhau
};
export const khoangNhanh = (ma, nay) => NHANH[ma][1](nay);

/** "Thứ Hai 28/12/2026", "Tháng 12/2026", "1/12 tới 26/12/2026" */
export function tenKhoang(tu, den) {
  const nam = (n) => n.slice(0, 4);
  if (tu === den) return `${thuNgay(tu)}/${nam(tu)}`;
  if (tu === dauThang(tu) && den === cuoiThang(tu)) return `Tháng ${Number(tu.slice(5, 7))}/${nam(tu)}`;
  return `${ngayNgan(tu)}${nam(tu) === nam(den) ? '' : `/${nam(tu)}`} đến ${ngayNgan(den)}/${nam(den)}`;
}
/** Tên khoảng khi nằm giữa câu: "tháng 12/2026", "thứ Hai 28/12/2026". */
export const khoangGiuaCau = (tu, den) => tenKhoang(tu, den).replace(/^T(?=h[áứ])/, 't');
/** Tên một buổi khi nằm giữa câu: "trưa nay", còn ngày khác thì nói đủ "tối thứ Sáu 25/12". */
export const goiBuoi = (b, nay) => (b.ngay === nay ? tenBuoi(b, nay) : buoiNgay(b).replace(/^T/, 't'));

/**
 * Khoảng dùng để so sánh. Căng tin bán theo thứ trong tuần nên bảy ngày trở lại thì so với đúng những thứ đó của tuần trước,
 * từ đầu tháng thì so với cùng những ngày ấy của tháng trước, còn lại so với ngần ấy ngày liền trước.
 */
export function kySoSanh(tu, den) {
  const dai = soNgay(tu, den);
  if (dai <= 7) return [congNgay(tu, -7), congNgay(den, -7)];
  if (tu === dauThang(tu) && dauThang(tu) === dauThang(den)) {
    const [dau, cuoi] = [dauThang(congNgay(tu, -1)), congNgay(tu, -1)];
    const cung = congNgay(dau, dai - 1);
    return [dau, den === cuoiThang(den) || cung > cuoi ? cuoi : cung];
  }
  return [congNgay(tu, -dai), congNgay(tu, -1)];
}

let vuaBam = ''; // thứ Hai thì Hôm nay và Tuần này là một khoảng, chỉ nút vừa bấm sáng lên
const XUONG = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>';
/** Một nút ghi khoảng đang xem, bấm mới mở các khoảng chọn nhanh và hai ô ngày. Đặt trong một form. toi: gõ thiếu năm thì lấy năm gần nhất không quá ngày này. */
export function oKhoang(tu, den, nay, cac = Object.keys(NHANH), toi = nay) {
  const khop = cac.filter((ma) => { const [t, d] = khoangNhanh(ma, nay); return t === tu && d === den; });
  const dang = khop.includes(vuaBam) ? vuaBam : khop[0];
  const gon = (t, d) => (t === d ? ngayNgan(t) : `${ngayNgan(t)} đến ${ngayNgan(d)}`);
  return `<details class="khoang"><summary id="khoang-mo">${ICH}${dang ? `<b>${NHANH[dang][0]}</b><span>${gon(tu, den)}</span>` : `<b>${tenKhoang(tu, den)}</b>`}${XUONG}</summary>
  <div class="khoang-hop"><div class="khoang-nhanh" role="group" aria-label="Chọn nhanh khoảng ngày">${cac.map((ma) => {
    const [t, d] = khoangNhanh(ma, nay);
    return `<button type="button" id="nhanh-${ma}" data-ma="${ma}" data-tu="${t}" data-den="${d}" aria-pressed="${ma === dang}">${NHANH[ma][0]}<span>${gon(t, d)}</span></button>`;
  }).join('')}</div>
  <div class="khoang-tay"><label for="loc-tu">Từ ngày</label>${oLich('loc-tu', 'tu', 'Từ ngày', tu, `data-toi="${toi}"`)}
    <label for="loc-den">Tới ngày</label>${oLich('loc-den', 'den', 'Tới ngày', den, `data-toi="${toi}"`)}<button type="submit" class="nut" id="loc-xem">Xem khoảng này</button></div></div></details>`;
}
// Bấm ra ngoài hay bấm Esc thì đóng
document.addEventListener('pointerdown', (e) => { for (const k of $$('.khoang[open]')) if (!k.contains(e.target)) k.open = false; });
document.addEventListener('keydown', (e) => { const k = e.key === 'Escape' && $('.khoang[open]'); if (k) { k.open = false; $('summary', k).focus(); } });

/** doi({ tu, den, ...các ô khác trong form }) chạy khi bấm nút nhanh hoặc bấm Xem. */
export function ganKhoang(f, doi) {
  const [tu, den] = [$('#loc-tu', f), $('#loc-den', f)];
  const gui = (them = {}) => doi({ ...Object.fromEntries(new FormData(f)), tu: docONgay(tu), den: docONgay(den), ...them });
  for (const b of $$('.khoang-nhanh button', f)) b.addEventListener('click', () => { vuaBam = b.dataset.ma; gui({ tu: b.dataset.tu, den: b.dataset.den }); });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    for (const i of [tu, den]) i.setCustomValidity(docONgay(i) ? '' : 'Ghi ngày, tháng, năm, ví dụ 28/12/2026.');
    if (tu.validity.valid && den.validity.valid && docONgay(tu) > docONgay(den)) den.setCustomValidity('Ngày kết thúc phải từ ngày bắt đầu trở đi.');
    if (!tu.validity.valid || !den.validity.valid) $('.khoang', f).open = true; // ô sai đang nằm trong phần gập lại
    if (!f.reportValidity()) return;
    vuaBam = '';
    gui();
  });
  f.addEventListener('input', () => { for (const i of [tu, den]) i.setCustomValidity(''); });
}
