// Đồ dùng chung của các mục: công tắc, nhóm chọn, ô số, ô giờ, chuyển trang, hỏi trước khi xoá. Kiểu dáng ở đầu css/quan-tri-muc.css.
import { $, $$, hetPhien, hienLoi, hoi } from '../chung/noi-bo.js';
import { sach, soGon, tien } from '../chung/chu.js';

/** Công tắc bật tắt. nhan là tên đọc cho trình đọc màn hình, co/khong là chữ hiện cạnh công tắc. */
export const congTac = (ten, bat, nhan, co, khong = co, them = '') => `<label class="m-gat"><input type="checkbox" name="${ten}" aria-label="${sach(nhan)}"${bat ? ' checked' : ''} ${them}><span data-co="${sach(co)}" data-khong="${sach(khong)}">${sach(bat ? co : khong)}</span></label>`;
export const doiCongTac = (i, bat) => { i.checked = bat; const s = i.nextElementSibling; s.textContent = bat ? s.dataset.co : s.dataset.khong; };

/** Vài lựa chọn ngắn đứng liền một hàng. cac: { giaTri: tên } */
export const hangChon = (ten, nhan, giaTri, cac) => `<div class="chon" role="radiogroup" aria-label="${nhan}">${Object.entries(cac).map(([v, t]) => `<label><input type="radio" name="${ten}" value="${v}"${v === String(giaTri ?? '') ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
/** Hàng chọn nằm trong biểu mẫu, có nhãn ở trên và chỗ hiện lỗi. */
export const oHangChon = (ten, nhan, giaTri, cac, them = '') => `<div class="o" data-o="${ten}"><p class="m-nhan">${nhan}</p>${hangChon(ten, nhan, giaTri, cac)}${them}<p class="loi" id="loi-${ten}" hidden></p></div>`;

// ---------- Số tiền và số đếm ----------
/** "11.000đ" -> 11000. Không đọc được thì trả về '' để máy chủ báo lỗi đúng ô. */
export const docSo = (s) => { const x = String(s ?? '').replace(/[.,\sđ]/gi, ''); return /^\d{1,9}$/.test(x) ? Number(x) : ''; };
export const oSo = (ten, nhan, giaTri, donVi = '', nhac = '', them = '') => `<div class="o" data-o="${ten}"><label for="o-${ten}">${nhan}</label>
  <span class="m-so"><input id="o-${ten}" name="${ten}" value="${giaTri === '' ? '' : soGon(giaTri)}" type="text" inputmode="numeric" autocomplete="off" data-so aria-describedby="loi-${ten}" ${them}>${donVi ? `<span>${donVi}</span>` : ''}</span>${nhac ? `<p class="nhac">${nhac}</p>` : ''}<p class="loi" id="loi-${ten}" hidden></p></div>`;
/** Gõ 4 mà ý là 4.000đ: ghi ngay dưới ô, kèm nút sửa giúp. Trả về true nếu giá đang thiếu số không. sua() chạy sau khi bấm nút đó. */
export function thieuKhong(i, sua) {
  const gia = docSo(i.value);
  if (!(gia > 0 && gia < 1000)) return false;
  const loi = document.getElementById(i.getAttribute('aria-describedby'));
  loi.innerHTML = `Giá tính bằng đồng, ${tien(gia)} thì ít quá. <button type="button" class="lk">Sửa thành ${tien(gia * 1000)}</button>`;
  loi.hidden = false;
  i.setAttribute('aria-invalid', 'true');
  $('button', loi).onclick = () => { i.value = soGon(gia * 1000); loi.hidden = true; i.removeAttribute('aria-invalid'); i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); sua?.(); };
  return true;
}
/** Gõ dư hay thiếu một số 0 thì giá nhảy vọt mà nhìn lướt không thấy. Đổi từ ba lần trở lên thì hỏi lại. Trả về true nếu cứ thế mà lưu. */
export const hoiGia = async (ten, cu, moi) => !cu || moi === '' || moi === cu || (moi < cu * 3 && moi * 3 > cu) || hoi('Giá này đúng không?', `${ten} đang ${tien(cu)}, đổi thành ${tien(moi)}.`, 'Đúng, đổi giá');
/** Món mới chưa có giá cũ để so nên so với giá cao nhất trong cac. */
export const hoiGiaMoi = async (ten, cac, moi) => { const cao = Math.max(0, ...cac); return !cao || moi === '' || moi < cao * 3 || hoi('Giá này đúng không?', `${ten} ${tien(moi)}, trong khi giá cao nhất đang có là ${tien(cao)}.`, 'Đúng, thêm vào'); };
/** Thôi không lưu giá đó thì đưa con trỏ về ô, bôi sẵn số để gõ lại. */
export const goLai = (i) => { i.focus(); i.select(); };
/** Ô số sửa thẳng trên trang (giá nước, tiền ship) mà chưa bấm lưu. */
export const soChuaLuu = (khung) => $$(`${khung} input[data-so]`).filter((i) => docSo(i.value) !== docSo(i.defaultValue));
/** "1030", "10h30", "9:30" -> "10:30", "09:30". Dùng ô chữ thay cho ô giờ của trình duyệt vì ô đó hiện SA, CH hay AM, PM tùy máy. */
export const docGio = (s) => { const m = /^(\d{1,2})\s*[:hg.]?\s*(\d{2})?$/i.exec(String(s ?? '').trim()); return m ? `${m[1].padStart(2, '0')}:${m[2] ?? '00'}` : String(s ?? '').trim(); };
document.addEventListener('input', (e) => { // gõ lại thì bỏ câu báo sai của lần trước
  if (!e.target.matches?.('input[data-so][aria-invalid]')) return;
  e.target.removeAttribute('aria-invalid');
  document.getElementById(e.target.getAttribute('aria-describedby')).hidden = true;
});
document.addEventListener('focusout', (e) => {
  if (e.target.matches?.('input[data-so]')) { const n = docSo(e.target.value); if (n !== '') e.target.value = soGon(n); }
  if (e.target.matches?.('input[data-gio]') && e.target.value) e.target.value = docGio(e.target.value);
});

// ---------- Danh sách ----------
export const phanTrang = (trang, soTrang) => (soTrang < 2 ? '' : `<nav class="m-trang" aria-label="Chuyển trang"><button type="button" class="nut nut-vien" data-trang="${trang - 1}"${trang <= 1 ? ' disabled' : ''}>Trang trước</button>
  <span>Trang ${soGon(trang)} trên ${soGon(soTrang)}</span><button type="button" class="nut nut-vien" data-trang="${trang + 1}"${trang >= soTrang ? ' disabled' : ''}>Trang sau</button></nav>`);
let vuaSang = false; // sang trang thì nút vừa bấm bị vẽ lại, nên đưa con trỏ về đầu mục để đọc tiếp từ đó
export function ganPhanTrang(o, c) {
  if (vuaSang) { vuaSang = false; $('#than h1').focus({ preventScroll: true }); }
  for (const n of $$('[data-trang]', o)) n.addEventListener('click', () => { vuaSang = true; c.doiTim({ trang: Number(n.dataset.trang) > 1 ? n.dataset.trang : '' }); scrollTo(0, 0); });
}

/**
 * Ô tìm lọc luôn khi vừa ngừng gõ. layC() trả về ngữ cảnh c của lần vẽ mới nhất, vì ô này được giữ lại qua nhiều lần vẽ.
 * dangGo(true) chạy ngay lúc chữ vừa đổi, để danh sách cũ mờ đi và không ai bấm nhầm dòng sắp mất; dangGo(false) khi chữ lại như cũ.
 * Gõ tiếp thì thay địa chỉ đang có, để nút Quay lại không phải lùi qua từng chữ.
 */
export function ganTim(i, layC, dangGo) {
  let hen;
  const cu = () => layC().tim.get('tim') ?? '';
  i.addEventListener('input', () => {
    clearTimeout(hen);
    dangGo(i.value.trim() !== cu());
    hen = setTimeout(() => {
      const chu = i.value.trim();
      if (!i.isConnected || chu === cu()) return;
      const { tim, doiTim } = layC();
      if (!chu || !cu()) { doiTim({ tim: chu, trang: '', ve: '' }); return; }
      tim.set('tim', chu);
      for (const k of ['trang', 've']) tim.delete(k);
      history.replaceState(null, '', `${location.hash.split('?')[0]}?${tim}`);
      doiTim({});
    }, 350);
  });
}

// ---------- Làm việc ----------
/** Chạy một việc gọi máy chủ từ một nút: khóa nút trong lúc chờ, có lỗi thì báo. Trả về true nếu xong. */
export async function lam(nut, viec) {
  if (nut?.disabled) return false;
  if (nut) nut.disabled = true;
  try { await viec(); return true; } catch (e) { if (!hetPhien(e)) hienLoi(null, e); return false; } finally { if (nut) nut.disabled = false; }
}
/** Như hoi() nhưng nút đồng ý màu đỏ, dành cho xoá, khoá và những việc không lấy lại được. */
export function hoiKy(...cau) {
  const tl = hoi(...cau);
  $$('dialog [data-dong-y]').at(-1).classList.add('nut-do');
  return tl;
}
/** Hộp đang sửa dở mà bấm dấu X, nút Thôi hay phím Esc thì hỏi trước, chưa sửa gì thì đóng luôn. Gắn khi hộp đã điền xong. Trả về hàm cho biết đã sửa gì chưa. */
export function giuHop(d, chu, rieng) {
  const doc = () => JSON.stringify([...new FormData($('form', d))]);
  const luc = doc();
  const daSua = rieng ?? (() => doc() !== luc);
  const chan = async (e) => {
    if (!daSua()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (await hoi('Bỏ phần đang sửa?', chu, 'Bỏ và đóng')) d.close();
  };
  d.addEventListener('click', (e) => { if (e.target.closest('[data-dong]')) chan(e); else if (e.target === d && daSua()) e.stopImmediatePropagation(); }, true); // bấm ra ngoài thì để yên, vì hay là lỡ tay
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') chan(e); });
  d.addEventListener('cancel', (e) => { if (e.target === d) chan(e); }); // nút Quay lại của điện thoại; ô chọn tệp cũng bắn ra sự kiện này
  return daSua;
}
/** Vẽ lại mục rồi đưa con trỏ về chỗ vừa bấm. Số đang sửa dở trên trang thì giữ nguyên. */
export async function veLai(ve, o, c, cho) {
  const dang = soChuaLuu('#than').map((i) => [i.name, i.value]);
  await ve(o, c);
  for (const [ten, so] of dang) { const i = $(`[name="${CSS.escape(ten)}"]`, o); if (i) { i.value = so; i.dispatchEvent(new Event('input', { bubbles: true })); } }
  if (cho) $(cho, o)?.focus({ preventScroll: true });
}

/** Chép chữ vào bộ nhớ tạm. Trang mở qua http thì trình duyệt không cho dùng clipboard nên phải chép theo cách cũ. */
export async function chep(chu) {
  try { await navigator.clipboard.writeText(chu); return true; } catch { /* dùng cách cũ ở dưới */ }
  const t = document.createElement('textarea');
  t.value = chu;
  t.className = 'an-chu';
  ($$('dialog[open]').at(-1) ?? document.body).append(t);
  t.select();
  const duoc = document.execCommand('copy');
  t.remove();
  return duoc;
}

/** "Thứ Hai 28/12" -> "thứ Hai 28/12", để đứng giữa câu. */
export const thuongDau = (s) => s.charAt(0).toLowerCase() + s.slice(1);
