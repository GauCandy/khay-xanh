// Chụp ảnh món thay ảnh cũ: mở máy ảnh, thu nhỏ ngay trên máy, xem trước rồi mới gửi lên.
import { $, goi, hetPhien, LoiGoi, moHop } from '../chung/noi-bo.js';
import { sach } from '../chung/chu.js';
import { nhan, tatNhan } from './khung.js';
import { doiAnh, tt } from './kho.js';
import { thuong } from './phieu.js';

const CANH_DAI = 1200;
const CHAT = 0.82;
const NANG_NHAT = 40 * 1024 * 1024; // hơn nữa thì điện thoại yếu dễ treo khi mở
const MAY_ANH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1.5-2.2h5.4l1.5 2.2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.8" r="3.3"/></svg>';
const camUng = matchMedia('(pointer: coarse)');

const tuTai = (ten) => ten.startsWith('tai-len/');
const duongAnh = (ten, nho = '') => (tuTai(ten) ? `/anh-mon/${sach(ten.slice(8))}` : `/img/nuoc/${sach(ten)}${nho}.webp`);
/** Ảnh nhỏ của món, '' nếu chưa có ảnh. */
export const hinhNho = (m) => (m.anhLon ? `<img src="${duongAnh(m.anhLon, '-nho')}" alt="" loading="lazy" decoding="async">` : '');
/** Nút máy ảnh của một món. Có ảnh rồi thì nút là tấm ảnh nhỏ. */
export const nutAnh = (m) => `<button type="button" class="lm-anh${m.anhLon ? ' co' : ''}" data-viec="anh" data-id="${sach(m.id)}" aria-label="${m.anhLon ? 'Đổi ảnh' : 'Chụp ảnh'} ${sach(m.ten)}" title="${m.anhLon ? 'Đổi ảnh' : 'Chụp ảnh'}">${hinhNho(m)}<i>${MAY_ANH}</i></button>`;

/** Điện thoại mở thẳng máy ảnh, máy tính mở hộp chọn tệp. Trình duyệt chỉ cho mở khi gọi ngay trong lúc bấm nút. */
function layTep(khiCo) {
  $('#lm-tep')?.remove();
  const o = Object.assign(document.createElement('input'), { type: 'file', id: 'lm-tep', accept: 'image/*', hidden: true });
  o.setAttribute('capture', 'environment');
  o.addEventListener('change', () => { const [tep] = o.files; o.remove(); if (tep) khiCo(tep); });
  ($('dialog[open]') ?? document.body).append(o); // Safari không báo gì nếu ô nằm ngoài trang
  o.click();
}

const loiAnh = (chu) => new LoiGoi(-1, { loi: chu });
/** Thu cạnh dài còn 1200px. Vẽ qua thẻ img thì trình duyệt tự xoay ảnh theo hướng cầm máy. */
async function thuNho(tep) {
  if (tep.size > NANG_NHAT) throw loiAnh('Ảnh nặng quá 40 MB nên không mở được. Chọn ảnh khác nhẹ hơn.');
  const goc = new Image();
  goc.src = URL.createObjectURL(tep);
  try {
    try { await goc.decode(); } catch { throw loiAnh('Tệp này không phải ảnh, hoặc máy không mở được. Chọn ảnh khác.'); }
    const k = Math.min(1, CANH_DAI / Math.max(goc.naturalWidth, goc.naturalHeight));
    const khung = Object.assign(document.createElement('canvas'), { width: Math.round(goc.naturalWidth * k), height: Math.round(goc.naturalHeight * k) });
    const but = khung.getContext('2d');
    but.fillStyle = '#fff'; // ảnh trong suốt lưu thành jpg thì nền hoá đen
    but.fillRect(0, 0, khung.width, khung.height);
    but.imageSmoothingQuality = 'high';
    but.drawImage(goc, 0, 0, khung.width, khung.height);
    const xuat = (kieu) => new Promise((xong) => { khung.toBlob(xong, kieu, CHAT); });
    let gon = await xuat('image/webp');
    if (gon?.type !== 'image/webp') gon = await xuat('image/jpeg'); // Safari chưa ghi được webp
    if (!gon) throw loiAnh('Máy hết bộ nhớ nên chưa thu nhỏ được ảnh. Đóng bớt ứng dụng rồi thử lại.');
    return gon;
  } finally { URL.revokeObjectURL(goc.src); }
}
/** Mạng yếu thì ảnh gửi lâu, nhưng quá 45 giây coi như hỏng để người dùng bấm lại. */
async function guiAnh(tep) {
  let hen;
  const cham = new Promise((_, hong) => { hen = setTimeout(() => hong(new LoiGoi(0, { loi: '' })), 45000); });
  try { return (await Promise.race([goi('POST', '/api/nv/anh-mon', tep), cham])).anh; } finally { clearTimeout(hen); }
}
const chuLoi = (e) => {
  if (e.trangThai === undefined) { console.error(e); return 'Có trục trặc trên trang. Tải lại rồi thử lại.'; }
  if (e.trangThai === 0) return 'Chưa lưu được vì mạng yếu hoặc mất mạng. Ảnh vẫn còn đây, có mạng thì bấm Lưu ảnh lần nữa.';
  return e.trangThai === 413 ? 'Ảnh nặng quá 3 MB nên chưa lưu được. Chụp lại hoặc chọn ảnh nhẹ hơn.' : e.message;
};

const coHoanTac = (chu, viec) => nhan(chu, { nut: 'Hoàn tác', viec: () => viec().catch((e) => { if (!hetPhien(e)) nhan(chuLoi(e), { loi: true }); }) });

/** Bấm nút máy ảnh: chưa có ảnh thì chụp luôn, có rồi thì cho xem ảnh đang dùng trước. */
export function anhMon(m) {
  if (m.anhLon) { hopAnh(m); return; }
  layTep(async (tep) => { tatNhan(); try { hopAnh(m, await thuNho(tep)); } catch (e) { nhan(chuLoi(e), { loi: true }); } });
}

function hopAnh(m, vuaChup = null) {
  const d = moHop(`Ảnh ${thuong(m.ten)}`, `<div class="lm-xem"><img alt="Ảnh ${sach(m.ten)}"></div><p class="nhac"></p><p class="loi" role="alert" hidden></p>
    <div class="hang-nut"><button type="button" class="nut" data-luu></button><button type="button" class="nut nut-vien" data-chup></button><button type="button" class="nut nut-vien" data-bo></button></div><input type="checkbox" hidden>`, 'hop-nho hop-day lm-hop-anh');
  const [hinh, nhac, loi, luu, chup, bo, giu] = ['img', '.nhac', '.loi', '[data-luu]', '[data-chup]', '[data-bo]', '[type=checkbox]'].map((x) => $(x, d));
  let moi = null; // ảnh vừa chụp, chưa lưu
  let ten = '';   // tên ảnh khi đã gửi lên được, để lần lưu lại không phải gửi nữa
  const baoLoi = (chu) => { loi.textContent = chu; loi.hidden = !chu; };
  function datChu() {
    luu.textContent = 'Lưu ảnh';
    chup.textContent = !camUng.matches ? 'Chọn ảnh khác' : moi ? 'Chụp lại' : 'Chụp ảnh mới';
    bo.textContent = 'Bỏ ảnh';
  }
  function ve(tep) {
    if (moi) URL.revokeObjectURL(hinh.src);
    [moi, ten] = [tep, ''];
    hinh.src = moi ? URL.createObjectURL(moi) : duongAnh(m.anhLon);
    giu.checked = Boolean(moi); // hộp coi như đang điền dở, lỡ chạm ra ngoài không mất ảnh vừa chụp
    nhac.textContent = moi ? 'Ảnh rõ món rồi thì lưu.' : m.loai === 'nuoc' ? 'Khách đang thấy ảnh này.' : 'Ảnh đang dùng.';
    luu.hidden = !moi;
    chup.classList.toggle('nut-vien', Boolean(moi));
    bo.hidden = !moi && !tuTai(m.anhLon);
    baoLoi('');
    datChu();
  }
  /** Khoá cả hàng nút trong lúc gửi. */
  async function lam(nut, chu, viec) {
    for (const b of [luu, chup, bo]) b.disabled = true;
    nut.textContent = chu;
    baoLoi('');
    try { await viec(); } catch (e) { if (!hetPhien(e)) baoLoi(chuLoi(e)); } finally {
      for (const b of [luu, chup, bo]) b.disabled = false;
      datChu();
    }
  }
  luu.addEventListener('click', () => lam(luu, 'Đang lưu…', async () => {
    ten ||= await guiAnh(moi);
    await doiAnh(m.id, ten);
    d.close();
    coHoanTac(`Đã lưu ảnh ${thuong(m.ten)}.`, () => doiAnh(m.id, tuTai(m.anhLon) ? m.anhLon : ''));
  }));
  chup.addEventListener('click', () => layTep(async (tep) => { await lam(chup, 'Đang mở ảnh…', async () => ve(await thuNho(tep))); (moi ? luu : chup).focus(); }));
  bo.addEventListener('click', () => {
    if (moi) { if (m.anhLon) ve(null); else d.close(); return; }
    lam(bo, 'Đang bỏ…', async () => {
      await doiAnh(m.id, '');
      d.close();
      coHoanTac(tt.mon.mon.find((x) => x.id === m.id)?.anhLon ? `Đã dùng lại ảnh có sẵn của ${thuong(m.ten)}.` : `Đã bỏ ảnh ${thuong(m.ten)}.`, () => doiAnh(m.id, m.anhLon));
    });
  });
  d.addEventListener('close', () => { if (moi) URL.revokeObjectURL(hinh.src); });
  ve(vuaChup);
  (moi ? luu : chup).focus();
}
