// Hộp đổi món cho phiếu có món vừa hết: gọi khách, chạm món thay, mọi máy, tem và đơn của khách cùng đổi.
import { $, $$, moHop } from '../chung/noi-bo.js';
import { hoaDau, sach, tien } from '../chung/chu.js';
import { nhan } from './khung.js';
import { choVuong, ghiDoiMon, tt } from './kho.js';
import { goiDien, tenKhay, thuong } from './phieu.js';

const BO = '-bo';
const CON = '-con';
/** Các cách xử lý một món đã hết: món cùng loại còn bán, rồi tới khách thôi lấy hoặc bếp vẫn còn phần. */
function veMot({ g, m }, i, khay) {
  const nuoc = m.loai === 'nuoc';
  const thay = tt.mon.mon.filter((x) => x.loai === m.loai && x.ban && !x.het);
  const mon = `${m.sl > 1 ? `${m.sl} ${nuoc ? 'ly' : 'phần'} ` : ''}${thuong(m.ten)}`;
  const cua = khay.length > 1 && !nuoc ? `${tenKhay(g, khay.indexOf(g), true)} ` : '';
  const dau = hoaDau(thay.length ? `${cua}đổi ${mon} sang` : `${cua}hết ${mon}`);
  const nut = (k, chu, phu = '') => `<button type="button" data-i="${i}" data-k="${sach(k)}" aria-pressed="false">${sach(chu)}${phu ? `<small>${phu}</small>` : ''}</button>`;
  return `<section class="doi" role="group" aria-label="${sach(dau)}"><h3>${sach(dau)}</h3>${thay.length ? `<div class="doi-thay">${thay.map((x) => nut(x.id, x.ten, nuoc ? tien(x.gia) : '')).join('')}</div>` : `<p>Không còn ${nuoc ? 'loại nước' : 'món cùng loại'} nào để thay.</p>`}
    <div class="doi-khac">${nut(BO, 'Khách không lấy món thay')}${nut(CON, 'Bếp vẫn còn phần cho phiếu này')}</div></section>`;
}
const cauBao = (d, { m, k, sang }) => (k === CON ? `Phiếu số ${d.so} vẫn còn phần ${thuong(m.ten)}` : k === BO ? `Phiếu số ${d.so} bỏ ${thuong(m.ten)}` : `Phiếu số ${d.so} đổi ${thuong(m.ten)} thành ${thuong(sang)}`);

export function hopDoiMon(d) {
  const cho = choVuong(d);
  if (!cho.length) { nhan(`Phiếu số ${d.so} không còn món nào phải đổi.`); return; }
  const khay = d.dong.filter((g) => g.loai === 'suat');
  const chon = new Map(); // chỗ thứ mấy -> cách đã chạm
  const nhieu = cho.length > 1;
  const h = moHop(`Đổi món phiếu số ${d.so}`, `<div class="doi-ai"><b>${sach(d.ten)}</b>${goiDien(d)}</div>${cho.map((c, i) => veMot(c, i, khay)).join('')}
    ${nhieu ? '<div class="hang-nut"><button type="button" class="nut nut-to" data-luu disabled>Còn ${cho.length} món chưa chọn</button></div>' : ''}`, 'hop-nho hop-day hop-doi');
  $('[data-k]', h).focus({ preventScroll: true });

  const gui = async () => {
    const viec = [...chon].map(([i, k]) => ({ ...cho[i], k, sang: tt.mon.mon.find((x) => x.id === k)?.ten }));
    for (const b of $$('button', h)) b.disabled = true; // chạm liền hai món thì chỉ lấy món đầu
    try {
      const moi = await ghiDoiMon(d, viec.map(({ g, m, k }) => ({ dong: g.id, vt: m.vt, tu: m.id, viec: k === BO ? 'bo' : k === CON ? 'con' : 'doi', sang: k })));
      h.close();
      if (!moi) return;
      nhan(`${viec.length > 1 ? `Phiếu số ${d.so} đã ghi đổi ${viec.length} món` : cauBao(d, viec[0])}.${moi.tong === d.tong ? '' : ` Thu ${tien(moi.tong)}.`}`, {
        nut: 'Hoàn tác', ve: d.id,
        viec: async () => {
          try { if (await ghiDoiMon(moi, viec.map(({ g, m, k }) => ({ dong: g.id, vt: m.vt, tu: k === BO || k === CON ? m.id : k, viec: 'lui' })))) nhan(`Phiếu số ${d.so} đã về như trước khi đổi.`); } catch (e) { nhan(e.message, { loi: true }); }
        },
      });
    } catch (e) { h.close(); nhan(e.message, { loi: true }); }
  };
  h.addEventListener('click', (e) => {
    const nut = e.target.closest('[data-k], [data-luu]');
    if (!nut || nut.disabled) return;
    if ('luu' in nut.dataset) { gui(); return; }
    const { i, k } = nut.dataset;
    chon.set(Number(i), k);
    for (const b of $$(`[data-i="${i}"]`, h)) b.setAttribute('aria-pressed', String(b === nut));
    if (!nhieu) { gui(); return; }
    const con = cho.length - chon.size;
    const luu = $('[data-luu]', h);
    luu.disabled = con > 0;
    luu.textContent = con ? `Còn ${con} món chưa chọn` : 'Lưu';
  });
}
