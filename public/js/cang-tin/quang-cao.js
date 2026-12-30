// Quảng cáo và trang trí ở trang chọn món: cây thông, cành đào, khay làm sẵn, biển quán.
// Ảnh nằm trong img/quang-cao/, cách làm từng ảnh ở tools/anh-cang-tin.py.
import { KHAY_GOI_Y, NOEL_DEN } from './du-lieu.js';
import { layMuc, maNgay, sach, tien } from './kho.js';

export const O_ANH = new URL('../../img/quang-cao', import.meta.url).pathname; // cùng mã bản với tệp này, nên đổi ảnh là người xem thấy ngay

const TET_DEN = '2027-02-21'; // hết ngày này thì tự tắt trang trí Tết. Mùng 1 Tết Đinh Mùi là 6/2/2027
const NOEL_SAN = '2027-01-03'; // dùng khi ở trang Quản trị để trống ngày tắt trang trí Giáng sinh

/** Đang mùa Giáng sinh. Có giá trị đúng sau khi trangTri() chạy, vì ngày tắt lấy từ máy chủ. */
export let NOEL = false;
/** Sau Giáng sinh tới hết Tết. */
export let TET = false;
/** Chữ "Merry Christmas" chỉ để tới hết 27/12. Từ hôm sau còn cây thông, không còn lời chúc. */
let CHUC_NOEL = false;

/** Xem thử bằng cách thêm vào địa chỉ: ?noel=1, ?tet=1, còn ?noel=0&tet=0 là ngày thường. */
function xemMua() {
  const thu = new URLSearchParams(location.search);
  const homNay = maNgay(new Date());
  const bat = (ten, khac, dung) => ({ 1: true, 0: false }[thu.get(ten)] ?? (thu.get(khac) !== '1' && dung));
  NOEL = bat('noel', 'tet', homNay <= NOEL_DEN);
  CHUC_NOEL = NOEL && homNay.slice(5) >= '11-15' && homNay.slice(5) <= '12-27';
  TET = !NOEL && bat('tet', 'noel', homNay > (NOEL_DEN || NOEL_SAN) && homNay <= TET_DEN);
}

/** Biển hộp đèn của quán, treo trên vách lam ngay trên bảng phấn. */
const BIEN = `<div class="bien"><img src="${O_ANH}/bien-quan.webp" width="1252" height="198" alt="Coffee Shop &amp; Cake" loading="lazy"></div>`;

/** Đầu mục nhóm nước: tấm bảng phấn ghi tên nhóm, bên cạnh là biển quán treo trên vách lam. dau là HTML của tên nhóm. */
export const veDaiNuoc = (dau) => `<div class="dai-nuoc"><div class="dai-bang">${dau}${NOEL ? `<span class="dai-ve" aria-hidden="true">${
  CHUC_NOEL ? `<span class="dai-chuc"><img src="${O_ANH}/chu-merry.webp" alt="" loading="lazy"><img src="${O_ANH}/chu-christmas.webp" alt="" loading="lazy"></span>` : ''}<img src="${O_ANH}/cay-phan.webp" width="262" height="370" alt="" loading="lazy"></span>` : ''}</div>${BIEN}</div>`;

let daBat = false; // đèn chỉ bật một lần, thực đơn vẽ lại thì thôi
/** Cuộn tới thì biển quán bật đèn. */
export function batDen(o) {
  const mat = new IntersectionObserver((ds) => {
    for (const { isIntersecting, target } of ds) {
      if (!isIntersecting) continue;
      target.classList.replace('cho', 'bat');
      daBat = true;
      mat.unobserve(target);
    }
  }, { threshold: 0.4 });
  const bien = o.querySelector('.bien');
  if (!bien || daBat) return;
  bien.classList.add('cho');
  mat.observe(bien);
}

/** Dải khay làm sẵn dưới các mức suất: người vội bấm một cái là có cả khay. Chữ trên nút do ung-dung.js ghi, theo phiếu đang có gì. */
export const veKhaySan = () => `<aside class="khay-san" aria-label="Khay làm sẵn"><div class="khay-san-hinh"></div>
    <p><b>${sach(KHAY_GOI_Y.ten).split(', ').map((t) => t.replaceAll(' ', '\u00a0')).join(', ')}</b><span>Khay làm sẵn, suất ${tien(layMuc(KHAY_GOI_Y.muc).gia)}</span></p>
    <button type="button" class="nut nut-vien" data-viec="goi-y">Lấy khay này</button></aside>`;

// Đèn trên cây thông: vị trí ngang, dọc theo phần trăm của ảnh cây.
const DEN = [[43, 31], [35, 33], [51, 31], [58, 20], [28, 47], [49, 58], [71, 57], [68, 74], [75, 74], [65, 45], [80, 57], [28, 71], [62, 71]];

/** Cây thông hoặc cành đào cạnh quầy ở đầu trang. Chỉ tải ảnh khi đúng mùa. */
export function trangTri() {
  xemMua();
  document.body.classList.toggle('noel', NOEL);
  document.body.classList.toggle('tet', TET);
  if (!NOEL && !TET) return;
  document.querySelector('.dau').insertAdjacentHTML('beforeend', NOEL
    ? `<div class="cay-thong" hidden><img src="${O_ANH}/cay-thong.webp" width="728" height="1408" alt="Cây thông Noel ở sảnh căng tin">${
      DEN.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--i:${i % 3}"></i>`).join('')}</div>`
    : `<div class="canh-dao" hidden><img src="${O_ANH}/dao-tet.webp" width="554" height="780" alt="Cành đào ở sảnh căng tin"></div>`);
  // Có ảnh rồi mới hiện, để đèn không nhấp nháy trên chỗ trống
  const cay = document.querySelector('.cay-thong, .canh-dao');
  cay.querySelector('img').addEventListener('load', () => { cay.hidden = false; }, { once: true });
}
