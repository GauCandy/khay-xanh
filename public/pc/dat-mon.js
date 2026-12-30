// Trang đặt món: nơi nhận, giờ nhận, người nhận, cách trả tiền. Tóm tắt và nút gửi nằm ở cột khay.
import {
  PLACES, PAYMENTS, escapeHTML, etaMinutes, getState, placeOrder, setContact, setPayment, setPlace, setSlot,
  subscribe, upcomingSlots,
} from '../js/store.js';
import { bt } from './bieu-tuong.js';
import { maGiam } from './cot-khay.js';

const trang = document.getElementById('v-dat');
const than = document.getElementById('dat-than');
let ghiChu = '';

const oChon = (nhom, x, dangChon, ruot) => `
  <label class="chon"><input type="radio" name="${nhom}" value="${x.id}"${x.id === dangChon ? ' checked' : ''}>${ruot}</label>`;
const khoangGiao = () => { const { from, to } = etaMinutes(); return `Khoảng ${from} đến ${to} phút`; };

function ve() {
  const s = getState();
  if (!s.lines.length) {
    than.innerHTML = `<div class="khong-co">
      <h2>Khay đang trống</h2><p>Chọn ít nhất một món rồi quay lại đây để đặt.</p>
      <a class="nut-phu" href="#/">Xem thực đơn</a></div>`;
    return;
  }
  than.innerHTML = `
  <form id="form-dat" class="fd" novalidate>
    <fieldset class="fd-nhom"><legend>Nhận món ở đâu?</legend>
      <div class="fd-noi">${PLACES.map((p) => oChon('noi', p, s.placeId, `<span>${p.name}</span><small>${p.hint}</small>`)).join('')}</div>
    </fieldset>
    <fieldset class="fd-nhom"><legend>Nhận lúc nào?</legend>
      <div class="fd-gio">
        ${oChon('gio', { id: 'ngay' }, s.slotId, `<span class="gio">Giao ngay</span><small id="fd-ngay">${khoangGiao()}</small>`)}
        ${upcomingSlots().map((g) => oChon('gio', g, s.slotId, `<span class="gio">${g.time}</span><small>${g.label}<br>${g.day}</small>`)).join('')}
      </div>
    </fieldset>
    <fieldset class="fd-nhom"><legend>Ai nhận món?</legend>
      <div class="fd-nguoi">
        ${oChu('ten', 'Tên của bạn', s.contact.name, 'autocomplete="name" maxlength="60"')}
        ${oChu('sdt', 'Số điện thoại', s.contact.phone, 'type="tel" autocomplete="tel" inputmode="tel" maxlength="16" placeholder="0901 234 567"')}
      </div>
    </fieldset>
    <fieldset class="fd-nhom"><legend>Trả tiền bằng gì?</legend>
      <div class="fd-tra">${PAYMENTS.map((p) => oChon('tra', p, s.paymentId, `<span>${p.name}</span><small>${p.hint}</small>`)).join('')}</div>
    </fieldset>
    <div class="fd-nhom">
      <label class="fd-nhan" for="fd-ghi">Dặn người giao <small>(không bắt buộc)</small></label>
      <textarea id="fd-ghi" name="ghi" rows="2" maxlength="160" placeholder="Ví dụ: mình đứng cạnh máy bán nước">${escapeHTML(ghiChu)}</textarea>
    </div>
    <p class="fd-demo">Bản demo: bấm Đặt món sẽ tạo đơn thử trên máy bạn, không gửi đi đâu và không trừ tiền.</p>
  </form>`;
}
function oChu(id, nhan, giaTri, thuocTinh) {
  return `<div class="o-chu"><label for="fd-${id}">${nhan}</label>
    <input id="fd-${id}" name="${id}" value="${escapeHTML(giaTri)}" ${thuocTinh} aria-describedby="loi-${id}">
    <p class="bao-loi" id="loi-${id}" hidden></p></div>`;
}

function datLoi(id, cau) {
  const o = than.querySelector(`#fd-${id}`);
  const p = than.querySelector(`#loi-${id}`);
  o.setAttribute('aria-invalid', cau ? 'true' : 'false');
  p.hidden = !cau;
  p.innerHTML = cau ? `${bt('loi')}<span>${cau}</span>` : '';
}

function gui(form) {
  const f = new FormData(form);
  const { errors, order } = placeOrder({ name: f.get('ten'), phone: f.get('sdt'), note: f.get('ghi'), promoCode: maGiam() });
  if (errors) {
    datLoi('ten', errors.name);
    datLoi('sdt', errors.phone);
    than.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }
  ghiChu = '';
  // Thay địa chỉ để bấm Quay lại không rơi vào biểu mẫu đã gửi.
  location.replace(`#/don/${order.id}`);
}

export const vaoTrangDat = ve;

export function khoiDongDat() {
  than.addEventListener('submit', (e) => { e.preventDefault(); gui(e.target); });
  than.addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (name === 'noi') setPlace(value);
    else if (name === 'gio') setSlot(value);
    else if (name === 'tra') setPayment(value);
    else if (name === 'ten') setContact({ name: value.trim() });
    else if (name === 'sdt') setContact({ phone: value.trim() });
  });
  than.addEventListener('input', (e) => {
    const { name, value } = e.target;
    if (name === 'ghi') ghiChu = value;
    // Đang sửa ô báo lỗi thì bỏ câu báo lỗi cũ.
    if ((name === 'ten' || name === 'sdt') && e.target.getAttribute('aria-invalid') === 'true') datLoi(name, '');
  });

  subscribe((s, { type }) => {
    if (trang.hidden) return;
    const coForm = !!than.querySelector('form');
    if (type !== 'order' && coForm !== s.lines.length > 0) return ve();
    if (!coForm) return;
    than.querySelector('#fd-ngay').textContent = khoangGiao();
    const noi = than.querySelector(`[name="noi"][value="${s.placeId}"]`);
    if (noi) noi.checked = true; // nơi nhận có thể đổi từ thanh đầu trang
  });
}
