// Ô nhập tiền: gõ 150000 thì hiện 150.000, gõ 150k cũng hiểu là 150.000.
import { soGon } from '../chung/chu.js';

export const docTien = (chu) => { const s = String(chu ?? '').replace(/\D/g, ''); return s ? Number(s) : null; };
export function ganTien(i) {
  i.addEventListener('input', () => {
    const nghin = /\d\s*k\s*$/i.test(i.value);
    const sau = i.value.slice(i.selectionStart ?? i.value.length).replace(/\D/g, '').length; // giữ con trỏ đúng chỗ khi sửa giữa số
    const n = docTien(i.value.replace(/\D/g, '').slice(0, nghin ? 7 : 10));
    i.value = n === null ? '' : soGon(nghin ? n * 1000 : n);
    let cho = i.value.length;
    for (let con = sau; con > 0 && cho > 0; cho--) if (/\d/.test(i.value[cho - 1])) con--;
    i.setSelectionRange(cho, cho);
  });
}
