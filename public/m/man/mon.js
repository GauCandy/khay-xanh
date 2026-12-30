// Màn chi tiết món: chọn cỡ, món thêm, ghi chú, số lượng rồi cho vào khay.
import { DISH_BY_ID, STALLS, MAX_QTY, money, count, unitPrice } from '../../js/store.js';
import { hinh } from '../chung/bieu-tuong.js';
import { anhMon, dauMon, laNuoc } from '../chung/phan-tu.js';
import { xepVaoKhay } from '../chung/xep-khay.js';
import { quayLai } from '../chung/dieu-huong.js';
import { bao, doc } from '../chung/thong-bao.js';

let goc;
let dish;
let so = 1;

export function dung(el) {
  goc = el;
  el.addEventListener('change', tinhGia);
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-lui]')) quayLai('#/thuc-don');
    const buoc = e.target.closest('[data-buoc]');
    if (buoc) doiSo(so + Number(buoc.dataset.buoc));
  });
  el.addEventListener('submit', (e) => {
    e.preventDefault();
    them();
  });
}

export function hien({ id }, kieu) {
  if (kieu === 'lui' && dish?.id === id) return; // lùi lại thì giữ nguyên lựa chọn
  dish = DISH_BY_ID.get(id);
  so = 1;
  const quay = STALLS[dish.stall];
  goc.innerHTML = `
    <button type="button" class="nut-tron nut-lui" data-lui aria-label="Quay lại">${hinh('lui')}</button>
    <form class="mon-form" novalidate>
      <div class="cuon" data-cuon>
        <div class="mon-nen${laNuoc(dish) ? ' mon-nen-nuoc' : ''}">${anhMon(dish, 360, { lop: 'mon-anh', gap: true })}</div>
        <div class="mon-chu">
          <h1 tabindex="-1" data-tieu-de>${dish.name}</h1>
          <p class="gia">${money(dish.price)}</p>
          <p class="mon-ta">${dish.desc}</p>
          ${dauMon(dish) ? `<p class="mon-dau">${dauMon(dish)}</p>` : ''}
          <dl class="mon-quay">
            <div>${hinh('quay', 22)}<dt>${quay.name}</dt><dd>${quay.place}, mở ${quay.open} đến ${quay.close}</dd></div>
            <div>${hinh('sao', 22)}<dt>${String(dish.rating).replace('.', ',')} sao</dt><dd>${count(dish.sold)} phần đã bán (số liệu mẫu)</dd></div>
          </dl>
          ${dish.sizes.length ? `<fieldset class="mon-co"><legend>${laNuoc(dish) ? 'Cỡ ly' : dish.sizes[0].id.startsWith('cap') ? 'Độ cay' : 'Cỡ phần'}</legend>
            <div class="mon-co-ds">${dish.sizes.map((s, i) => `<label><input type="radio" name="co" value="${s.id}"${i ? '' : ' checked'}><span><b>${s.name}</b><small>${s.add ? `+${money(s.add)}` : laCay(dish) ? 'Không đổi giá' : money(dish.price)}</small></span></label>`).join('')}</div></fieldset>` : ''}
          ${dish.extras.length ? `<fieldset class="mon-kem"><legend>Ăn kèm thêm</legend>
            ${dish.extras.map((x) => `<label><input type="checkbox" name="kem" value="${x.id}"><span class="o-vuong">${hinh('dau', 20)}</span><span class="mon-kem-ten">${x.name}</span><span class="mon-kem-gia">+${money(x.price)}</span></label>`).join('')}</fieldset>` : ''}
          <label class="mon-ghi"><span>Ghi chú cho quầy</span>
            <textarea name="ghi" rows="2" maxlength="120" enterkeyhint="done" placeholder="${laNuoc(dish) ? 'Ví dụ: ít đá, nửa đường' : 'Ví dụ: không hành, để riêng nước chấm'}"></textarea></label>
        </div>
      </div>
      <div class="thanh-mua mon-mua">
        <div class="chinh co" role="group" aria-label="Số lượng">
          <button type="button" class="bot" data-buoc="-1" aria-label="Bớt một phần" aria-disabled="true">${hinh('tru', 22)}</button>
          <span class="so" id="mon-so">1</span>
          <button type="button" class="cong" data-buoc="1" aria-label="Thêm một phần">${hinh('cong', 22)}</button>
        </div>
        <button type="submit" class="nut-chinh"><span>Thêm vào khay</span><span class="nut-gia" id="mon-gia"></span></button>
      </div>
    </form>`;
  goc.querySelector('.cuon').scrollTop = 0;
  tinhGia();
}

const laCay = (d) => d.sizes.some((s) => s.id.startsWith('cap'));

function luaChon() {
  const f = new FormData(goc.querySelector('form'));
  return { dishId: dish.id, sizeId: f.get('co') ?? undefined, extraIds: f.getAll('kem'), note: f.get('ghi') ?? '' };
}

function tinhGia() {
  document.getElementById('mon-gia').textContent = money(unitPrice(luaChon()) * so);
}

function doiSo(moi) {
  if (moi < 1) return;
  if (moi > MAX_QTY) {
    bao(`Mỗi món đặt tối đa ${MAX_QTY} phần.`);
    return;
  }
  so = moi;
  document.getElementById('mon-so').textContent = so;
  goc.querySelector('[data-buoc="-1"]').setAttribute('aria-disabled', so === 1);
  tinhGia();
  doc(`${so} phần, ${document.getElementById('mon-gia').textContent}`);
}

function them() {
  // Đo ảnh trước khi màn này trượt đi, để ảnh bay từ đúng chỗ đang thấy
  const khung = goc.querySelector('.mon-anh').getBoundingClientRect();
  xepVaoKhay({ ...luaChon(), qty: so }, khung);
  bao(`Đã thêm ${so > 1 ? `${so} ` : ''}${dish.name}`);
  dish = null;
  quayLai('#/thuc-don');
}
