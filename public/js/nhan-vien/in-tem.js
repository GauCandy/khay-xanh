// Tem dán hộp, khổ 80 x 50 mm, mỗi hộp một tem. Cỡ giấy khai trong @page của nhan-vien.css.
import { $, $$ } from '../chung/noi-bo.js';
import { hoaDau, ngayNgan, sach, TEN_CA, tien } from '../chung/chu.js';
import { khongLay, monKhay, noiCua, thuong } from './phieu.js';

const keMon = (g) => hoaDau([...monKhay(g).map((m) => `${m.sl > 1 ? `${m.sl} phần ` : ''}${thuong(m.ten)}`), ...khongLay(g).map((ten) => `không lấy ${ten}`)].join(', '));
/** Mỗi hộp: của ai, có món gì. Nước ghi trên tem đầu; đơn nhiều hộp thì nói rõ là của cả đơn, kẻo tưởng riêng người có tên trên tem đó. */
function hopCua(d) {
  const khay = d.dong.filter((g) => g.loai === 'suat');
  const nuoc = d.dong.filter((g) => g.loai === 'nuoc').map((g) => `${g.sl} ${thuong(g.ten)}`).join(', ');
  if (!khay.length) return [{ mon: `Chỉ có nước: ${nuoc}` }];
  return khay.map((g, i) => ({ cua: g.cua, mon: keMon(g), kem: i || !nuoc ? '' : `${khay.length > 1 ? 'Nước của cả đơn' : 'Kèm nước'}: ${nuoc}` }));
}

/** Tóm tắt mọi chữ trên tem của một phiếu. Lưu lúc in, sau này khác đi tức là tem đã dán không còn đúng. */
export function dauTem(d) {
  let h = 5381;
  for (const c of JSON.stringify([d.me.tu, d.me.den, noiCua(d), d.ten, d.ghiChu, d.tong, hopCua(d)])) h = (Math.imul(h, 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

const temCua = (d) => hopCua(d).map(({ cua, mon, kem }, i, hop) => `<section class="tem">
    <div class="tem-dau"><b class="tem-so">${d.so}</b>${hop.length > 1 ? `<b class="tem-hop">Hộp ${i + 1}/${hop.length}</b>` : ''}<span>${d.me.tu} đến ${d.me.den}<br>${TEN_CA[d.ca]} ${ngayNgan(d.ngay)}</span></div>
    <p class="tem-noi">${sach(noiCua(d))}</p><p class="tem-ten">${cua ? `Hộp của ${sach(cua)}${cua === d.ten ? '' : `, ${sach(d.ten)} đặt`}` : sach(d.ten)}</p>
    ${d.ghiChu ? `<p class="tem-nhan">${sach(d.ghiChu)}</p>` : ''}<p class="tem-mon">${sach(mon)}${kem ? `<br>${sach(kem)}` : ''}</p>
    <p class="tem-tien"><b>Thu ${tien(d.tong)}</b>${hop.length > 1 ? '<span>cho cả đơn</span>' : ''}</p></section>`);

/** Tên món để to nhất có thể, chỉ hạ cỡ chữ ở tem nào thật sự chật. */
const CO_CHU = [11, 10, 9, 8.5, 8, 7.25];
function chinhCo(tem) {
  const [mon, thu] = [$('.tem-mon', tem), $('.tem-tien', tem)];
  for (const co of CO_CHU) {
    tem.style.setProperty('--mon', `${co}pt`);
    tem.classList.toggle('tem-chat', co < 8.5);
    if (mon.offsetTop + mon.offsetHeight <= thu.offsetTop) return;
  }
}

export function inTem(ds) {
  let o = $('#in-tem');
  if (!o) { o = document.createElement('div'); o.id = 'in-tem'; document.body.append(o); }
  o.innerHTML = [...ds].sort((a, b) => a.so - b.so).flatMap(temCua).join('');
  o.className = 'dang-do';
  $$('.tem', o).forEach(chinhCo);
  o.className = '';
  print();
}
