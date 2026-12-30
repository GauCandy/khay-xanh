// Hộp chi tiết món: chọn cỡ, món thêm, ghi chú, số lượng. Địa chỉ riêng #/mon/<id>.
import { DISH_BY_ID, STALLS, MAX_QTY, money, count, unitPrice } from '../js/store.js';
import { bt } from './bieu-tuong.js';
import { dauMon } from './mon.js';
import { chupNguon } from './khay-hinh.js';
import { them } from './viec-khay.js';

const hop = document.getElementById('hop-mon');
let mon = null;
let so = 1;

const GOI_Y_GHI = { com: 'ít cơm, không hành', soi: 'không hành, nhiều rau', uong: 'ít đá, ít đường', 'banh-mi': 'không ớt, nhiều đồ chua', 'trang-mieng': 'ít đá, ít ngọt' };
const giaThem = (n) => (n ? `+${money(n)}` : '');

function noiDung(d) {
  const quay = STALLS[d.stall];
  return `
    <button type="button" class="hop-dong" data-dong aria-label="Đóng">${bt('dong')}</button>
    <div class="hop-anh"><img src="../${d.imageLon}" alt="" width="400" height="400"></div>
    <form class="hop-form" method="dialog">
      <div class="hop-cuon">
        <h2 id="hop-ten">${d.name}</h2>
        <p class="hop-mo-ta">${d.desc}</p>
        ${dauMon(d)}
        <dl class="hop-tin">
          <div><dt>Quầy</dt><dd>${quay.name}, ${quay.place}</dd></div>
          <div><dt>Giờ bán</dt><dd>${quay.open} đến ${quay.close}, ${d.cat === 'uong' ? 'pha' : 'làm'} khoảng ${d.minutes} phút</dd></div>
          <div><dt>Đánh giá</dt><dd>${String(d.rating).replace('.', ',')} trên 5, đã bán ${count(d.sold)} phần</dd></div>
        </dl>
        ${d.sizes.length ? `<fieldset class="hop-nhom"><legend>${d.cat === 'uong' ? 'Cỡ ly' : d.sizes[0].name.startsWith('Cay') ? 'Độ cay' : 'Cỡ phần'}</legend>
          <div class="hop-co">${d.sizes.map((s, i) => `<label class="chon"><input type="radio" name="co" value="${s.id}"${i ? '' : ' checked'}><span>${s.name}</span><span class="chon-gia">${giaThem(s.add)}</span></label>`).join('')}</div></fieldset>` : ''}
        ${d.extras.length ? `<fieldset class="hop-nhom"><legend>Gọi thêm</legend>
          <div class="hop-them">${d.extras.map((x) => `<label class="tich"><input type="checkbox" name="them" value="${x.id}"><i>${bt('dau')}</i><span>${x.name}</span><span class="chon-gia">${giaThem(x.price)}</span></label>`).join('')}</div></fieldset>` : ''}
        <div class="hop-nhom">
          <label for="hop-note">Ghi chú cho quầy</label>
          <textarea id="hop-note" name="note" rows="2" maxlength="120" placeholder="Ví dụ: ${GOI_Y_GHI[d.cat] ?? 'để riêng nước chấm'}"></textarea>
        </div>
      </div>
      <div class="hop-chan">
        <div class="so-luong" role="group" aria-label="Số lượng">
          <button type="button" data-so="-1" aria-label="Bớt một phần">${bt('tru')}</button>
          <output id="hop-so" aria-live="polite">1</output>
          <button type="button" data-so="1" aria-label="Thêm một phần">${bt('cong')}</button>
        </div>
        <button type="submit" class="nut-chinh"><span>Thêm vào khay</span><span id="hop-gia"></span></button>
      </div>
    </form>`;
}

function luaChon() {
  const f = new FormData(hop.querySelector('form'));
  return { dishId: mon.id, sizeId: f.get('co') ?? undefined, extraIds: f.getAll('them'), note: f.get('note') ?? '', qty: so };
}
function tinhGia() {
  hop.querySelector('#hop-gia').textContent = money(unitPrice(luaChon()) * so);
  hop.querySelector('#hop-so').textContent = so;
  hop.querySelector('[data-so="-1"]').disabled = so <= 1;
  hop.querySelector('[data-so="1"]').disabled = so >= MAX_QTY;
}

export function moHop(id) {
  if (hop.open && mon?.id === id) return;
  mon = DISH_BY_ID.get(id);
  so = 1;
  hop.dataset.cat = mon.cat;
  hop.innerHTML = noiDung(mon);
  tinhGia();
  if (!hop.open) hop.showModal();
  hop.querySelector('h2').tabIndex = -1;
  hop.querySelector('h2').focus({ preventScroll: true });
}
export function dongHop() {
  if (hop.open) hop.close();
}

/** khiDong: gọi khi người dùng tự đóng hộp, để trả địa chỉ về trang phía sau. */
export function khoiDongHop({ khiDong }) {
  hop.addEventListener('close', khiDong);
  hop.addEventListener('input', tinhGia);
  hop.addEventListener('click', (e) => {
    if (e.target === hop || e.target.closest('[data-dong]')) return hop.close();
    const nut = e.target.closest('[data-so]');
    if (nut) {
      so = Math.min(MAX_QTY, Math.max(1, so + Number(nut.dataset.so)));
      tinhGia();
    }
  });
  hop.addEventListener('submit', (e) => {
    e.preventDefault();
    const chon = luaChon();
    const nguon = chupNguon(hop.querySelector('.hop-anh img'));
    hop.close();
    them(chon, nguon);
  });
}
