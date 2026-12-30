// Tờ trượt từ đáy: có tay nắm, kéo xuống để đóng, chạm nền, Escape và nút Back đều đóng.
import { moLop } from './dieu-huong.js';
import { giamChuyenDong } from './bay.js';
import { hinh } from './bieu-tuong.js';

const TOC_DO = 280;
const EM = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/**
 * @param {string} tieuDe
 * @param {string} than     HTML đã an toàn
 * @param {(to: Element, dong: Function) => void} gan   gắn sự kiện cho nội dung
 * @param {string} tieuDiem bộ chọn phần tử nhận con trỏ khi mở
 */
export function moTo({ tieuDe, than, gan, tieuDiem = '[aria-pressed="true"]' }) {
  const cho = document.getElementById('cho-to');
  const nguoiMo = document.activeElement;
  const vo = document.createElement('div');
  vo.className = 'to-vo';
  vo.innerHTML = `<div class="to-nen"></div>
    <section class="to" role="dialog" aria-modal="true" aria-labelledby="to-ten">
      <div class="to-dau"><span class="to-tay"></span><h2 id="to-ten" tabindex="-1">${tieuDe}</h2>
        <button type="button" class="nut-tron to-dong" aria-label="Đóng">${hinh('dong', 22)}</button></div>
      <div class="to-than">${than}</div>
    </section>`;
  cho.replaceChildren(vo);
  const to = vo.querySelector('.to');
  const nen = vo.querySelector('.to-nen');
  const thanTo = vo.querySelector('.to-than');

  // Khoá phần còn lại của ứng dụng trong lúc tờ mở
  const daKhoa = [...document.getElementById('may').children].filter((el) => el !== cho && !el.inert && !el.matches('.bao, .an-chu'));
  daKhoa.forEach((el) => { el.inert = true; });

  const chuyen = (el, tu, den) => (giamChuyenDong() ? null : el.animate([tu, den], { duration: TOC_DO, easing: EM, fill: 'both' }));
  chuyen(nen, { opacity: 0 }, { opacity: 1 });
  chuyen(to, { transform: 'translateY(100%)' }, { transform: 'none' });

  let keo = 0;
  const dong = moLop(() => {
    daKhoa.forEach((el) => { el.inert = false; });
    vo.classList.add('dang-dong');
    chuyen(nen, { opacity: getComputedStyle(nen).opacity }, { opacity: 0 });
    const ra = chuyen(to, { transform: `translateY(${keo}px)` }, { transform: 'translateY(100%)' });
    const don = () => vo.remove();
    if (ra) {
      ra.finished.then(don, don);
      setTimeout(don, TOC_DO + 150);
    } else don();
    if (nguoiMo?.isConnected) nguoiMo.focus({ preventScroll: true });
  });

  nen.addEventListener('click', dong);
  vo.querySelector('.to-dong').addEventListener('click', dong);
  to.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      dong();
    }
    if (e.key !== 'Tab') return;
    const ds = [...to.querySelectorAll('button, input, a[href], textarea')].filter((el) => !el.disabled && el.offsetParent);
    const dau = ds[0];
    const cuoi = ds.at(-1);
    if (e.shiftKey && (document.activeElement === dau || document.activeElement.id === 'to-ten')) { e.preventDefault(); cuoi.focus(); }
    else if (!e.shiftKey && document.activeElement === cuoi) { e.preventDefault(); dau.focus(); }
  });

  // Nội dung ngắn thì kéo ở đâu cũng được; nội dung dài thì chỉ kéo ở phần đầu tờ để còn cuộn.
  const ngan = () => thanTo.scrollHeight <= thanTo.clientHeight + 1;
  thanTo.classList.toggle('khong-cuon', ngan());
  let batDauY = null;
  let luc = 0;
  let daKeo = false;
  to.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('input, .to-dong')) return;
    if (!e.target.closest('.to-dau') && !ngan()) return;
    batDauY = e.clientY;
    luc = e.timeStamp;
    daKeo = false;
    keo = 0;
  });
  to.addEventListener('pointermove', (e) => {
    if (batDauY == null) return;
    const y = e.clientY - batDauY;
    if (!daKeo && Math.abs(y) > 6) {
      daKeo = true;
      to.setPointerCapture(e.pointerId);
      to.getAnimations().forEach((a) => a.cancel());
      nen.getAnimations().forEach((a) => a.cancel());
    }
    if (!daKeo) return;
    keo = Math.max(0, y);
    to.style.transform = `translateY(${keo}px)`;
    nen.style.opacity = String(Math.max(0, 1 - keo / to.offsetHeight));
  });
  const tha = (e) => {
    if (batDauY == null) return;
    const nhanh = keo / Math.max(1, e.timeStamp - luc) > 0.6;
    batDauY = null;
    if (!daKeo) return;
    if (e.type === 'pointerup' && keo > 40 && (nhanh || keo > to.offsetHeight * 0.3)) {
      dong();
      return;
    }
    chuyen(to, { transform: `translateY(${keo}px)` }, { transform: 'none' });
    to.style.transform = '';
    nen.style.opacity = '';
    keo = 0;
  };
  to.addEventListener('pointerup', tha);
  to.addEventListener('pointercancel', tha);
  // Vừa kéo xong thì không tính là chạm vào dòng bên dưới ngón tay
  to.addEventListener('click', (e) => {
    if (!daKeo) return;
    daKeo = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  gan?.(to, dong);
  (to.querySelector(tieuDiem) ?? to.querySelector('#to-ten')).focus({ preventScroll: true });
  return dong;
}

/** Tờ chọn một mục: chạm là chọn và đóng luôn. muc: { id, html, chon } */
export function toChon({ tieuDe, muc, dau = '', cuoi = '', khiChon }) {
  return moTo({
    tieuDe,
    than: `${dau}<ul class="to-ds">${muc.map((m) => (m.nhom
      ? `<li class="to-nhom">${m.nhom}</li>`
      : `<li><button type="button" class="to-muc" data-chon="${m.id}" aria-pressed="${m.chon}">${m.html}<span class="to-dau-chon">${hinh('dau', 22)}</span></button></li>`)).join('')}</ul>${cuoi}`,
    gan(to, dong) {
      to.addEventListener('click', (e) => {
        const nut = e.target.closest('[data-chon]');
        if (!nut) return;
        khiChon(nut.dataset.chon);
        dong();
      });
    },
  });
}
