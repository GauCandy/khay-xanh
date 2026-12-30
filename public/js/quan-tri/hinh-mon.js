// Hình món: xem trước trên chậu, chọn hình có sẵn, tải hình mới, và khay xem trước của Khay gợi ý.
import { $, $$, goi, hienLoi } from '../chung/noi-bo.js';
import { chauDay, coChauDay } from '../chung/chau-day.js';
import { sach } from '../chung/chu.js';

export const duongHinh = (ten) => (ten.startsWith('tai-len/') ? `/anh-mon/${ten.slice(8)}` : `/img/phan/${ten}.webp`);

/** Ảnh chụp thật của món: ảnh có sẵn nằm trong public/img/nuoc, ảnh tải lên thì như hình món. nho là ảnh vuông cho danh sách. */
export const duongAnh = (ten, nho = false) => (ten.startsWith('tai-len/') ? duongHinh(ten) : `/img/nuoc/${ten}${nho ? '-nho' : ''}.webp`);

// Hình có sẵn trong public/img/phan, xếp theo nhóm món
const CO_SAN = {
  man: { 'trung-cut-kho': 'Trứng cút kho', 'cha-ca': 'Chả cá', 'xuc-xich': 'Xúc xích', 'thit-kho': 'Thịt kho', 'ga-ran-khay': 'Gà rán', 'trung-ran': 'Trứng rán', 'nem-ran': 'Nem rán', 'suon-nuong': 'Sườn nướng', 'ca-kho': 'Cá kho', 'tom-rim': 'Tôm rim', 'dau-nhoi': 'Đậu nhồi thịt', 'dau-ran': 'Đậu rán' },
  rau: { 'rau-muong': 'Rau muống', 'bap-cai': 'Bắp cải', 'dau-co-ve': 'Đậu cô ve', 'gia-do': 'Giá đỗ', 'ngo-xao': 'Ngô xào', 'dua-gop': 'Dưa góp' },
  canh: { 'canh-trung': 'Canh trứng cà chua', 'canh-bap-cai': 'Canh bắp cải' },
  bat: { 'bat-canh-trung': 'Bát canh trứng cà chua', 'bat-canh-bap-cai': 'Bát canh bắp cải' },
  nuoc: { 'tra-da': 'Trà đá', 'sua-dau-nanh': 'Sữa đậu nành', 'nuoc-cam': 'Nước cam' },
};
const nhacHinh = (kho) => (kho === 'bat' ? 'Không bắt buộc. Không có thì quầy dùng luôn hình ở trên.' : `Nên tải hình một ${kho === 'nuoc' ? 'ly nước' : 'phần ăn'}, đã tách nền.`);
// Khung hình chuẩn của từng loại, để hình tải lên nằm khớp như hình có sẵn
const KHUNG = { man: [640, 560], rau: [640, 560], canh: [640, 560], bat: [640, 587], nuoc: [640, 780] };

/** Món như người đặt thấy ở quầy: mỗi món một chậu đầy. Canh chưa có hình cả chậu thì đựng bát. */
export function veChau(m) {
  if (m.anh && (coChauDay(m.anh) || ['man', 'rau'].includes(m.loai))) return `<span class="td-chau">${chauDay(m.anh, sach(duongHinh(m.anh)))}</span>`;
  const ten = m.loai === 'canh' ? m.bat || m.anh : m.anh;
  return `<span class="td-chau${m.loai === 'canh' && ten ? ' bat' : ''}">${ten ? `<img src="${sach(duongHinh(ten))}" alt="" loading="lazy" decoding="async">` : 'Chưa có hình'}</span>`;
}

/** Chỗ chọn một hình, ô đầu tiên để tải hình lên. o là tên trường gửi máy chủ ('anh' hoặc 'bat'), kho là nhóm hình có sẵn. */
export function oHinh(o, kho, dang, nhan = '') {
  const san = CO_SAN[kho];
  const cac = [...(dang && !san[dang] ? [[dang, 'Hình đang dùng']] : []), ...Object.entries(san), ['', 'Không có hình']];
  return `<fieldset class="td-hinh" data-o="${o}" data-kho="${kho}"><legend${nhan ? '' : ' class="an-chu"'}>${nhan || 'Hình'}</legend>
    <p class="nhac" data-tai role="status">${nhacHinh(kho)}</p><p class="loi" id="loi-${o}" hidden></p>
    <div class="td-hinh-ds"><label class="td-tai"><input type="file" title="Tải hình lên" accept="image/webp,image/png,image/jpeg"><span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.5v-11M7.5 9 12 4.5 16.5 9M4.5 15.5v4h15v-4"/></svg>Tải hình lên</span></label>${cac.map(([v, t]) => oMotHinh(o, v, t, v === dang)).join('')}</div></fieldset>`;
}
const oMotHinh = (o, v, t, chon) => `<label title="${sach(t)}"><input type="radio" name="${o}" value="${sach(v)}"${chon ? ' checked' : ''}><span>${v ? `<img src="${sach(duongHinh(v))}" alt="${sach(t)}" loading="lazy">` : 'Không có hình'}</span></label>`;

// ---------- Ảnh chụp thật ----------
export const MAY_ANH = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h4l1.6-2.6h5.8L16.5 8h4v11h-17z"/><circle cx="12" cy="13" r="3.4"/></svg>';
/** Khung ảnh chụp, cả khung là chỗ bấm để tải ảnh. Tên ảnh nằm trong ô ẩn anhLon; để kiểu text thì hộp mới biết là đang sửa dở. */
export const oAnhChup = (anh, nhan) => `<div class="td-chup" data-chup><p class="m-nhan">${nhan}</p><input type="text" name="anhLon" value="${sach(anh)}" hidden>
  <label class="td-chup-o"><input type="file" accept="image/*" aria-describedby="loi-anhLon"><img alt="" hidden><span>${MAY_ANH}<b></b></span></label>
  <button type="button" class="lk" data-bo-anh>Bỏ ảnh</button><p class="loi" id="loi-anhLon" hidden></p></div>`;
/** Ảnh điện thoại nặng 4 tới 8 MB mà máy chủ nhận tối đa 3 MB, nên thu nhỏ ngay trên máy này trước khi gửi. */
async function gonAnh(tep) {
  let goc;
  try { goc = await createImageBitmap(tep); } catch { throw new Error('khong-doc'); }
  const k = Math.min(1, 1280 / Math.max(goc.width, goc.height));
  const but = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(goc.width * k)), height: Math.max(1, Math.round(goc.height * k)) });
  const ve = but.getContext('2d');
  ve.imageSmoothingQuality = 'high';
  ve.drawImage(goc, 0, 0, but.width, but.height);
  const ra = (loai) => new Promise((xong) => { but.toBlob(xong, loai, 0.84); });
  const webp = await ra('image/webp');
  return webp?.type === 'image/webp' ? webp : ra('image/jpeg'); // Safari cũ không ghi được webp, nó đưa ra png rất nặng
}
export function ganAnhChup(f) {
  const cho = $('[data-chup]', f);
  const ten = $('[name=anhLon]', cho);
  const loi = $('.loi', cho);
  const khung = $('.td-chup-o', cho);
  const [tep, hinh, chu] = [$('[type=file]', khung), $('img', khung), $('b', khung)];
  const ve = () => {
    hinh.hidden = !ten.value;
    if (ten.value) hinh.src = duongAnh(ten.value); else hinh.removeAttribute('src');
    chu.textContent = ten.value ? 'Đổi ảnh' : 'Thêm ảnh chụp';
    khung.classList.toggle('co', Boolean(ten.value));
    $('[data-bo-anh]', cho).hidden = !ten.value;
  };
  ve();
  tep.addEventListener('change', async () => {
    const [moi] = tep.files;
    tep.value = '';
    if (!moi) return;
    loi.hidden = true;
    khung.classList.add('dang');
    chu.textContent = 'Đang tải ảnh lên…';
    try { ten.value = (await goi('POST', '/api/qt/anh-mon', await gonAnh(moi))).anh; } catch (e) {
      loi.textContent = e.message === 'khong-doc' ? 'Tệp này không mở được. Dùng ảnh jpg, png hoặc webp.' : e.message;
      loi.hidden = false;
    }
    khung.classList.remove('dang');
    ve();
    ten.dispatchEvent(new Event('input', { bubbles: true }));
  });
  $('[data-bo-anh]', cho).addEventListener('click', () => { ten.value = ''; ve(); ten.dispatchEvent(new Event('input', { bubbles: true })); tep.focus(); });
}

/** Cắt phần trong suốt thừa rồi đặt món vào giữa khung chuẩn. Trả về { tep, conNen }. */
async function chuanHinh(tep, kho) {
  let goc;
  try { goc = await createImageBitmap(tep); } catch { throw new Error('khong-doc'); }
  const k = Math.min(1, 900 / Math.max(goc.width, goc.height));
  const [r, c] = [Math.max(1, Math.round(goc.width * k)), Math.max(1, Math.round(goc.height * k))];
  const but = Object.assign(document.createElement('canvas'), { width: r, height: c }).getContext('2d', { willReadFrequently: true });
  but.drawImage(goc, 0, 0, r, c);
  const { data } = but.getImageData(0, 0, r, c);
  const mo = (x, y) => data[(y * r + x) * 4 + 3];
  let [x1, y1, x2, y2] = [r, c, -1, -1];
  for (let y = 0; y < c; y++) for (let x = 0; x < r; x++) if (mo(x, y) > 12) { x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
  if (x2 < 0) throw new Error('trong');
  const conNen = [[0, 0], [r - 1, 0], [0, c - 1], [r - 1, c - 1]].filter(([x, y]) => mo(x, y) > 200).length >= 3;
  const [kr, kc] = KHUNG[kho];
  const [w, h] = [x2 - x1 + 1, y2 - y1 + 1];
  const ti = Math.min((kr * 0.94) / w, (kc * 0.94) / h);
  const khung = Object.assign(document.createElement('canvas'), { width: kr, height: kc });
  const ve = khung.getContext('2d');
  ve.imageSmoothingQuality = 'high';
  ve.drawImage(but.canvas, x1, y1, w, h, (kr - w * ti) / 2, (kc - h * ti) / 2, w * ti, h * ti);
  return { tep: await new Promise((xong) => { khung.toBlob(xong, 'image/webp', 0.9); }), conNen };
}

/** Gắn việc tải hình cho các ô hình trong hộp f. doi() chạy mỗi khi hình được chọn đổi. */
export function ganHinh(f, doi) {
  for (const cho of $$('.td-hinh', f)) {
    const { o, kho } = cho.dataset;
    $('input[type=file]', cho).addEventListener('change', async (e) => {
      const tep = e.target.files[0];
      e.target.value = '';
      if (!tep) return;
      const bao = $('[data-tai]', cho);
      const loi = $(`[id="loi-${o}"]`, cho);
      const nut = e.target.closest('label');
      loi.hidden = true;
      bao.textContent = 'Đang tải hình lên…';
      nut.classList.add('dang');
      try {
        const { tep: gon, conNen } = await chuanHinh(tep, kho);
        const { anh } = await goi('POST', '/api/qt/anh-mon', gon);
        nut.insertAdjacentHTML('afterend', oMotHinh(o, anh, 'Hình vừa tải lên', true));
        $('[type=radio]', cho).checked = true;
        bao.textContent = conNen ? 'Hình còn nền nên món hiện trong ô vuông. Nên tách nền rồi tải lại.' : 'Đã tải hình lên.';
        doi();
      } catch (e2) {
        const chu = { 'khong-doc': 'Tệp này không mở được. Dùng hình webp, png hoặc jpg.', trong: 'Hình này trong suốt hết, không thấy món nào. Chọn hình khác.' }[e2.message];
        bao.textContent = nhacHinh(kho);
        if (chu || e2.trangThai) { loi.textContent = chu ?? e2.message; loi.hidden = false; } else hienLoi(null, e2);
      } finally { nut.classList.remove('dang'); }
    });
  }
  f.addEventListener('change', (e) => { if (e.target.type !== 'file') doi(); });
}

// ---------- Khay xem trước ----------
// Chỗ đặt món trong khay giống cang-tin/khay-mon.js. Khung hình của khay.webp là 29 x 19 cm, máy ảnh ngả 34 độ, đáy ngăn sâu 1,7 cm.
const [RONG, CAO, NGHIENG] = [29, 19, (34 * Math.PI) / 180];
const dv = (y, z) => y * Math.cos(NGHIENG) + z * Math.sin(NGHIENG);
const cho = (x, y, w, h = 0, z = -1.7) => `left:${(50 + (x / RONG) * 100).toFixed(2)}%;top:${(50 - ((dv(y, z + h) - dv(0, -0.6)) / CAO) * 100).toFixed(2)}%;width:${((w / RONG) * 100).toFixed(2)}%`;
const phan = (x, y, k) => cho(x, y, 9.6 * k, 0.9 * k);
const NGAN = {
  man: [[phan(7.85, -4.1, 1.08), phan(6.22, -2.7, 0.8)], [phan(-8.75, 5.55, 0.9), phan(-10.0, 6.3, 0.72)], [phan(9.38, -5.1, 0.8)], [phan(-7.4, 4.8, 0.7)]],
  rau: [[phan(0.45, 5.55, 0.9), phan(-0.8, 6.3, 0.72)], [phan(1.75, 4.8, 0.7)]],
};
/** man, rau là mảng món, canh là một món hoặc không có. Món chưa có hình thì bỏ trống chỗ đó. */
export function veKhay({ man, rau, canh }) {
  const hinh = (ten, kieu) => (ten ? `<img src="${sach(duongHinh(ten))}" alt="" style="${kieu}">` : '');
  const cac = (loai, ds, moiNgan) => ds.map((m, i) => hinh(m.anh, NGAN[loai][i][ds.length > i + moiNgan ? 1 : 0]));
  return `<div class="m-khay" aria-hidden="true"><img src="/img/phan/khay.webp" width="1000" height="655" alt="">${[...cac('man', man, 2), ...cac('rau', rau, 1), hinh('com-trang', cho(-5.5, -3.7, 15, 0.94)), canh ? hinh(canh.anh, cho(9.2, 5.2, 8, 0, -0.4)) : ''].join('')}</div>`;
}
