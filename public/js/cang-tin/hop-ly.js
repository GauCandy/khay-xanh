// Hộp chọn một ly nước: ảnh ly nằm một bên, bên kia chọn đá, độ ngọt, món thêm và số ly. Máy tính và điện thoại dùng chung, bố cục từng bên ở css/hop-ly.css.
import { TOI_DA_NUOC, THEM_NUOC } from './du-lieu.js';
import { docMa, ghepMa, nhomTuy } from '../chung/do-uong.js';
import { MON, conLy, sach, soLy, themLy, tien, vuongMon } from './kho.js';
import { anh, bay } from './khay-mon.js';
import { $, bao, dangHien, doc } from './manh.js';
import { naySo, nhun } from './chuyen-dong.js';
import { DAU } from './bo-dem.js';

const O_NUOC = new URL('../../img/nuoc', import.meta.url).pathname;
/** Ảnh chụp thật của ly nước. nho: ảnh vuông cho dòng món. Trống nếu món chưa có ảnh chụp. */
export function anhNuoc(m, nho = false) {
  if (!m?.anhLon) return '';
  return m.anhLon.startsWith('tai-len/') ? anh(m.anhLon) : `${O_NUOC}/${sach(m.anhLon)}${nho ? '-nho' : ''}.webp`;
}

let hop;
function dung() {
  hop = document.createElement('dialog');
  hop.className = 'hly';
  hop.setAttribute('aria-labelledby', 'hly-ten');
  hop.innerHTML = `<div class="hly-anh"></div>
    <form class="hly-tin" method="dialog">
      <div class="hly-dau"><h2 id="hly-ten" tabindex="-1"></h2><p class="hly-gia"></p><p class="hly-ta"></p></div>
      <div class="hly-chon"></div>
      <div class="hly-chan"><div class="hly-sl" role="group" aria-label="Số ly">
          <button type="button" data-sl="-1" aria-label="Bớt một ly">${DAU.tru}</button><output aria-live="polite">1</output><button type="button" data-sl="1" aria-label="Thêm một ly">${DAU.cong}</button></div>
        <button type="submit" class="hly-them"><span></span><b></b></button></div>
    </form>
    <button type="button" class="hly-dong" aria-label="Đóng">${DAU.cong}</button>`;
  document.body.append(hop);
}

let dongLuc = -1e9;
/** Mở hộp cho món m. ma: mã ly đang sửa trên phiếu, không có thì thêm ly mới. khiBo() chạy khi khách bớt ly đang sửa về 0. Trả về false nếu loại nước này không có gì để chọn. */
export function moHopLy(m, { ma = '', tu, khiBo } = {}) {
  const nhom = nhomTuy(m, THEM_NUOC);
  if (!nhom.length && !m.anhLon) return false;
  if (performance.now() - dongLuc < 350) return true; // bấm đúp nút Thêm: lần hai rơi trúng món nằm dưới hộp
  if (!ma && !conLy()) { bao(`Mỗi đơn tối đa ${TOI_DA_NUOC} ly nước.`); return true; }
  if (!hop) dung();
  const lay = (bo) => hop.querySelector(bo);
  const f = lay('form');
  const san = docMa(m, ma || m.id, THEM_NUOC)?.chon ?? new Set();
  const toiDa = conLy() + (ma ? soLy(ma) : 0);
  const itNhat = ma ? 0 : 1; // đang sửa ly có trên phiếu thì bớt về 0 là bỏ ly đó
  let sl = ma ? soLy(ma) : 1;
  let maSau = ma; // mã của ly này sau khi sửa, để về đúng dòng trên phiếu

  const hinh = anhNuoc(m);
  lay('.hly-anh').className = `hly-anh${hinh ? '' : ' ve'}`;
  lay('.hly-anh').innerHTML = `<img src="${hinh || anh(m.anh)}" alt="">`;
  lay('#hly-ten').textContent = m.ten;
  lay('.hly-gia').textContent = tien(m.gia);
  lay('.hly-ta').textContent = m.moTa ?? '';
  lay('.hly-chon').hidden = !nhom.length;
  lay('.hly-chon').innerHTML = nhom.map((n) => `<fieldset><legend>${n.ten}</legend><div class="hly-o ${n.id}" style="--cot:${n.kieu === 'nhieu' ? 2 : Math.min(4, n.chon.length)}">${n.chon.map((c) => `<label><input type="${n.kieu === 'mot' ? 'radio' : 'checkbox'}" name="${n.id}" value="${sach(c.id)}"${san.has(c.id) ? ' checked' : ''}><span>${sach(c.ten)}${c.gia ? `<small>+${tien(c.gia)}</small>` : ''}</span></label>`).join('')}</div></fieldset>`).join('');

  const maMoi = () => ghepMa(m, [...f.querySelectorAll('input:checked')].map((i) => i.value), THEM_NUOC);
  const veSo = () => {
    lay('output').value = sl;
    const cu = ma ? soLy(ma) : 0; // sửa một dòng có nhiều ly là đổi cả dòng, nên nói rõ mấy ly
    lay('.hly-them span').innerHTML = !sl ? (cu > 1 ? `Bỏ cả ${cu} ly` : 'Bỏ ly này') : ma ? `Lưu<i> ${sl > 1 ? `cả ${sl} ly` : 'ly này'}</i>` : 'Thêm<i> vào phiếu</i>'; // máy rất hẹp thì giấu phần sau để giá nằm cùng hàng
    lay('.hly-them').classList.toggle('bo', !sl);
    lay('.hly-them b').textContent = !sl ? '' : tien((m.gia + docMa(m, maMoi(), THEM_NUOC).them) * sl);
    const [bot, them] = f.querySelectorAll('[data-sl]');
    const dang = document.activeElement;
    bot.disabled = sl <= itNhat;
    them.disabled = sl >= toiDa;
    if (dang === bot && bot.disabled) them.focus(); else if (dang === them && them.disabled) bot.focus();
  };
  f.onchange = veSo;
  f.onclick = (e) => { const n = e.target.closest('[data-sl]'); if (n) { sl = Math.min(toiDa, Math.max(itNhat, sl + Number(n.dataset.sl))); veSo(); } };
  f.onsubmit = () => {
    if (!sl) { khiBo(); return; }
    const moi = maMoi();
    const nay = MON.get(m.id); // mở hộp một lúc thì thực đơn có thể đã tải lại, món vừa hết hay thôi bán
    if (!nay || vuongMon(nay)) { bao(`${m.ten} vừa hết, bạn chọn món khác nhé.`); return; }
    if (!themLy(moi, sl, ma)) { bao(`Mỗi đơn tối đa ${TOI_DA_NUOC} ly nước.`); return; }
    maSau = moi;
    const { chu } = docMa(m, moi, THEM_NUOC);
    const ten = `${m.ten}${chu ? `, ${chu.charAt(0).toLowerCase()}${chu.slice(1)}` : ''}`;
    if (ma) { doc(`Đã sửa thành ${sl} ${ten}.`); return; }
    bao(`Đã thêm ${sl} ${ten}.`);
    nhun(bay(lay('.hly-anh img'), dangHien(`.td-khay, .td-ly, .phieu-nuoc [data-viec="sua-ly ${CSS.escape(moi)}"] img, .phieu-nuoc .ly`), m)); // ly bay từ hộp về phiếu
    naySo(moi, m.id);
  };
  lay('.hly-dong').onclick = () => hop.close();
  // Bấm ra ngoài hộp là đóng, nhưng phải nhấn và thả đều ở ngoài
  const ngoai = (e) => { const r = hop.getBoundingClientRect(); return e.target === hop && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let nhanNgoai = false;
  hop.onpointerdown = (e) => { nhanNgoai = ngoai(e); };
  hop.onclick = (e) => { if (nhanNgoai && ngoai(e)) hop.close(); };
  hop.onclose = () => {
    dongLuc = performance.now();
    const cho = ma ? dangHien(`[data-viec="sua-ly ${CSS.escape(maSau)}"]`) : tu?.isConnected && (tu.matches('button') ? tu : [...tu.querySelectorAll('[data-them]:not([hidden]), button:not([hidden])')][0]);
    if (cho) cho.focus({ preventScroll: true });
  };
  veSo();
  const to = $('to-khay');
  (to.open ? to : document.body).append(hop);
  hop.showModal();
  lay('.hly-chon').scrollTop = 0;
  lay('#hly-ten').focus();
  return true;
}
