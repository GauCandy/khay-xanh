// Ô món. Mọi mục dùng chung một cấu trúc HTML, CSS của từng mục tự sắp lại (ô lớn, ô thường, kệ ly, dòng).
import { DISH_BY_ID, money, qtyOfDish, MAX_QTY } from '../js/store.js';
import { bt } from './bieu-tuong.js';
import { them, botMon } from './viec-khay.js';

export function dauMon(dish) {
  const d = [];
  if (dish.tags.includes('cay')) d.push(`<span class="dau-cay">${bt('cay')}Cay</span>`);
  if (dish.tags.includes('chay') && !['chay', 'uong'].includes(dish.cat)) d.push(`<span class="dau-chay">${bt('la')}Chay</span>`);
  if (dish.tags.includes('moi')) d.push('<span class="dau-moi">Mới</span>');
  return d.length ? `<p class="mon-dau">${d.join('')}</p>` : '';
}

/** Nút +, khi món đã có trong khay thì thành bộ − số +. Nút + luôn là một phần tử nên không mất focus. */
export function nutKhay(dish) {
  return `<div class="nut-khay" data-dish="${dish.id}" data-so="0">
    <button type="button" class="nk-tru" data-viec="bot" aria-label="Bớt một phần ${dish.name}" hidden>${bt('tru')}</button>
    <span class="nk-so" hidden></span>
    <button type="button" class="nk-cong" data-viec="them" aria-label="Thêm vào khay: ${dish.name}, ${money(dish.price)}">${bt('cong')}</button>
  </div>`;
}

export function theMon(dish, { ngay = false } = {}) {
  return `<article class="mon" data-id="${dish.id}">
    <div class="mon-anh"><img src="../${dish.image}" alt="" width="320" height="320" decoding="async"${ngay ? '' : ' loading="lazy"'}></div>
    <h3 class="mon-ten"><a href="#/mon/${dish.id}">${dish.name}</a></h3>
    <p class="mon-mo-ta">${dish.desc}</p>
    ${dauMon(dish)}
    <p class="mon-gia">${money(dish.price)}</p>
    ${nutKhay(dish)}
  </article>`;
}

/** Cập nhật số trên các nút trong vùng goc theo khay hiện tại. */
export function capNhatNut(goc = document) {
  for (const nut of goc.querySelectorAll('.nut-khay')) {
    const so = qtyOfDish(nut.dataset.dish);
    if (nut.dataset.so === String(so)) continue;
    const [tru, chu, cong] = nut.children;
    if (so === 0 && document.activeElement === tru) cong.focus({ preventScroll: true });
    nut.dataset.so = so;
    tru.hidden = chu.hidden = so === 0;
    chu.textContent = so;
    cong.disabled = so >= MAX_QTY;
  }
}

/** Nghe bấm + và − cho mọi ô món nằm trong goc. */
export function ngheNut(goc) {
  goc.addEventListener('click', (e) => {
    const nut = e.target.closest('.nut-khay [data-viec]');
    if (!nut) return;
    const { dish } = nut.parentElement.dataset;
    if (nut.dataset.viec === 'bot') botMon(dish);
    else if (DISH_BY_ID.has(dish)) them({ dishId: dish }, nut.closest('.mon')?.querySelector('.mon-anh img'));
  });
}
