// Thông báo ngắn nổi trên thanh dưới, và vùng đọc riêng cho trình đọc màn hình.
import { escapeHTML } from '../../js/store.js';

let hen;

/** bao('Đã bỏ Phở bò tái', { nut: 'Hoàn tác', khiBam }) */
export function bao(chu, { nut = '', khiBam = null, giay = nut ? 6 : 2.6 } = {}) {
  const cho = document.getElementById('bao');
  clearTimeout(hen);
  cho.innerHTML = `<div class="bao-hop"><p>${escapeHTML(chu)}</p>${nut ? `<button type="button">${escapeHTML(nut)}</button>` : ''}</div>`;
  cho.querySelector('button')?.addEventListener('click', () => {
    anBao();
    khiBam?.();
  });
  const henTat = () => {
    // Đang đặt con trỏ ở nút Hoàn tác thì chờ thêm
    if (cho.contains(document.activeElement)) hen = setTimeout(henTat, 2000);
    else anBao();
  };
  hen = setTimeout(henTat, giay * 1000);
}

export function anBao() {
  clearTimeout(hen);
  document.getElementById('bao').innerHTML = '';
}

export function doc(chu) {
  const cho = document.getElementById('doc');
  cho.textContent = '';
  requestAnimationFrame(() => { cho.textContent = chu; });
}
