// Màn Đặt món: mỗi mục là một dòng, chạm để mở tờ chọn từ đáy.
import {
  getState, getPlace, setPlace, setSlot, setPayment, setContact, PLACES, PAYMENTS, PROMOS,
  upcomingSlots, slotLabel, etaMinutes, totals, itemCount, money, placeOrder, escapeHTML,
} from '../../js/store.js';
import { hinh } from '../chung/bieu-tuong.js';
import { khoang } from '../chung/phan-tu.js';
import { moTo, toChon } from '../chung/to-day.js';
import { veKhay } from '../chung/xep-khay.js';
import { quayLai, vaoDonMoi, thay } from '../chung/dieu-huong.js';
import { bao, doc } from '../chung/thong-bao.js';

let goc;
let ma = ''; // mã giảm giá đang dùng
let dangDat = false;
const $ = (id) => document.getElementById(id);

const hang = (id, bt, ten) => `<button type="button" class="hang" id="dat-${id}">${hinh(bt)}<span class="hang-noi"><span class="hang-ten">${ten}</span><span class="hang-gt" id="dat-${id}-gt"></span></span>${hinh('toi', 20)}</button>`;
const oNhap = (id, bt, ten, thuocTinh) => `<div class="hang hang-nhap"><label for="dat-${id}">${hinh(bt)}<span class="hang-ten">${ten}</span></label>
  <input id="dat-${id}" name="${id}" ${thuocTinh} aria-describedby="dat-${id}-loi"><p class="loi" id="dat-${id}-loi" hidden></p></div>`;

export function dung(el) {
  goc = el;
  el.innerHTML = `
    <header class="dau-man">
      <button type="button" class="nut-tron" data-lui aria-label="Quay lại khay">${hinh('lui')}</button>
      <h1 tabindex="-1" data-tieu-de>Đặt món</h1>
      <span class="dau-khay" id="dat-khay"></span>
    </header>
    <form class="dat-form" id="dat-form" novalidate>
      <div class="cuon" data-cuon>
        <div class="nhom-hang">${hang('noi', 'noi', 'Nơi nhận')}${hang('gio', 'gio', 'Giờ nhận')}</div>
        <div class="nhom-hang">
          ${oNhap('name', 'nguoi', 'Tên của bạn', 'type="text" autocomplete="name" enterkeyhint="next" maxlength="40" placeholder="Để người giao gọi đúng bạn"')}
          ${oNhap('phone', 'dien-thoai', 'Số điện thoại', 'type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="done" maxlength="16" placeholder="10 chữ số"')}
        </div>
        <div class="nhom-hang">${hang('tra', 'vi', 'Thanh toán')}${hang('ma', 'ma', 'Mã giảm giá')}</div>
        <dl class="bang-gia" id="dat-gia"></dl>
        <p class="luu-y">Đây là bản demo: không có đơn nào được gửi đi và không ai thu tiền của bạn.</p>
      </div>
      <div class="thanh-mua"><p class="mua-tong"><strong id="dat-tong"></strong><span id="dat-dem"></span></p><button type="submit" class="nut-chinh">Đặt món</button></div>
    </form>`;

  el.querySelector('[data-lui]').addEventListener('click', () => quayLai('#/khay'));
  $('dat-noi').addEventListener('click', chonNoi);
  $('dat-gio').addEventListener('click', chonGio);
  $('dat-tra').addEventListener('click', chonTra);
  $('dat-ma').addEventListener('click', nhapMa);
  for (const id of ['name', 'phone']) {
    const o = $(`dat-${id}`);
    o.addEventListener('input', () => hienLoi(id, ''));
    o.addEventListener('change', () => setContact({ [id]: o.value.trim() }));
  }
  $('dat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    datMon();
  });
}

export function hien(_, kieu) {
  if (!getState().lines.length) {
    // Khay trống thì chưa có gì để đặt
    queueMicrotask(() => thay('#/khay'));
    return;
  }
  dangDat = false;
  if (kieu !== 'lui') goc.querySelector('.cuon').scrollTop = 0;
  const { contact } = getState();
  $('dat-name').value = contact.name;
  $('dat-phone').value = contact.phone;
  hienLoi('name', '');
  hienLoi('phone', '');
  ve();
}

export function capNhat(_, { type }) {
  if (type !== 'order' && !dangDat) ve();
}

/** Giờ giao đổi theo phút hiện tại. */
export function nhip() {
  const chu = slotLabel();
  if ($('dat-gio-gt').textContent !== chu) $('dat-gio-gt').textContent = chu;
}

function ve() {
  const { lines, paymentId } = getState();
  const noi = getPlace();
  const tra = PAYMENTS.find((p) => p.id === paymentId);
  $('dat-noi-gt').innerHTML = `${noi.name}<small>${noi.hint}</small>`;
  $('dat-gio-gt').textContent = slotLabel();
  $('dat-tra-gt').innerHTML = `${tra.name}<small>${tra.hint}</small>`;
  $('dat-khay').innerHTML = veKhay(lines, { gon: true });

  const t = totals(lines, ma);
  $('dat-ma-gt').innerHTML = !ma ? '<span class="mo">Chưa dùng mã</span>'
    : t.promoError ? `${ma}<small class="loi">${loiMa(ma, t)}</small>` : `${ma}<small>${t.promo.note}</small>`;
  $('dat-gia').innerHTML = `
    <div><dt>Tiền món</dt><dd>${money(t.subtotal)}</dd></div>
    <div><dt>Phí giao</dt><dd>${t.delivery ? money(t.delivery) : 'Miễn phí'}</dd></div>
    ${t.discount ? `<div class="giam"><dt>Mã ${ma}</dt><dd>-${money(t.discount)}</dd></div>` : ''}
    <div class="tong"><dt>Tổng</dt><dd>${money(t.total)}</dd></div>`;
  $('dat-tong').textContent = money(t.total);
  $('dat-dem').textContent = `${itemCount(lines)} món`;
}

// ---------- Các tờ chọn ----------
const haiDong = (tren, duoi) => `<span class="to-chu"><b>${tren}</b><small>${duoi}</small></span>`;

function chonNoi() {
  toChon({
    tieuDe: 'Bạn nhận món ở đâu?',
    muc: PLACES.map((p) => ({ id: p.id, chon: p.id === getState().placeId, html: haiDong(p.name, p.hint) })),
    khiChon: setPlace,
  });
}

function chonGio() {
  const dang = getState().slotId;
  const { from, to } = etaMinutes();
  const muc = [{ id: 'ngay', chon: dang === 'ngay', html: haiDong('Giao ngay', `Khoảng ${from} đến ${to} phút`) }];
  let ngay = '';
  upcomingSlots().forEach((s, i) => {
    if (s.day !== ngay) muc.push({ nhom: s.day });
    ngay = s.day;
    const con = s.minutesLeft - 15;
    const phu = i === 0 && s.today ? `<small>Còn ${con > 0 ? khoang(con) : 'chưa đầy 1 phút'} để đặt</small>` : '';
    muc.push({ id: s.id, chon: dang === s.id, html: `<span class="to-gio">${s.time}</span><span class="to-chu"><b>${s.label}</b>${phu}</span>` });
  });
  toChon({ tieuDe: 'Nhận lúc nào?', muc, khiChon: setSlot });
}

function chonTra() {
  toChon({
    tieuDe: 'Trả bằng gì?',
    muc: PAYMENTS.map((p) => ({ id: p.id, chon: p.id === getState().paymentId, html: haiDong(p.name, p.hint) })),
    khiChon: setPayment,
  });
}

function loiMa(maThu, t) {
  if (t.promoError === 'unknown') return `Không có mã ${escapeHTML(maThu)}. Kiểm tra lại chữ, hoặc chọn một mã bên dưới.`;
  return `Mã ${escapeHTML(maThu)} cần tiền món từ ${money(t.promo.min)}, bạn còn thiếu ${money(t.promo.min - t.subtotal)}.`;
}

function nhapMa() {
  moTo({
    tieuDe: 'Mã giảm giá',
    tieuDiem: ma ? '[aria-pressed="true"]' : '#ma-o',
    than: `<form class="ma-form" id="ma-form" novalidate>
        <label for="ma-o">Nhập mã</label>
        <div class="ma-hang"><input id="ma-o" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" maxlength="20" value="${escapeHTML(ma)}" aria-describedby="ma-loi">
        <button type="submit" class="nut-chinh">Áp dụng</button></div>
        <p class="loi" id="ma-loi" role="alert" hidden></p>
      </form>
      <ul class="to-ds">${Object.entries(PROMOS).map(([m, p]) => `<li><button type="button" class="to-muc" data-ma="${m}" aria-pressed="${m === ma}">${haiDong(m, p.note)}<span class="to-dau-chon">${hinh('dau', 22)}</span></button></li>`).join('')}</ul>
      ${ma ? '<button type="button" class="nut-chu" id="ma-bo">Không dùng mã nữa</button>' : ''}`,
    gan(to, dong) {
      const o = to.querySelector('#ma-o');
      const loi = to.querySelector('#ma-loi');
      const thu = (chu) => {
        const m = chu.trim().toUpperCase();
        const t = totals(getState().lines, m);
        if (!m || t.promoError) {
          loi.textContent = '';
          loi.innerHTML = m ? loiMa(m, t) : 'Gõ mã vào ô trên, hoặc chọn một mã bên dưới.';
          loi.hidden = false;
          o.setAttribute('aria-invalid', 'true');
          o.value = m;
          o.focus();
          return;
        }
        ma = m;
        ve();
        dong();
        doc(`Đã dùng mã ${m}, giảm ${money(t.discount)}.`);
      };
      o.addEventListener('input', () => {
        loi.hidden = true;
        o.removeAttribute('aria-invalid');
      });
      to.querySelector('#ma-form').addEventListener('submit', (e) => {
        e.preventDefault();
        thu(o.value);
      });
      to.addEventListener('click', (e) => {
        const nut = e.target.closest('[data-ma]');
        if (nut) thu(nut.dataset.ma);
        if (e.target.closest('#ma-bo')) {
          ma = '';
          ve();
          dong();
        }
      });
    },
  });
}

// ---------- Đặt ----------
function hienLoi(id, chu) {
  const o = $(`dat-${id}`);
  const p = $(`dat-${id}-loi`);
  p.hidden = !chu;
  p.textContent = chu;
  if (chu) o.setAttribute('aria-invalid', 'true');
  else o.removeAttribute('aria-invalid');
}

function datMon() {
  if (dangDat) return;
  const t = totals(getState().lines, ma);
  dangDat = true;
  const kq = placeOrder({ name: $('dat-name').value, phone: $('dat-phone').value, promoCode: t.promoError ? '' : ma });
  if (kq.errors) {
    dangDat = false;
    hienLoi('name', kq.errors.name ?? '');
    hienLoi('phone', kq.errors.phone ?? '');
    const sai = kq.errors.name ? 'name' : kq.errors.phone ? 'phone' : null;
    if (sai) {
      const o = $(`dat-${sai}`);
      o.focus({ preventScroll: true });
      o.closest('.hang').scrollIntoView({ block: 'center' });
      doc(kq.errors[sai]);
    } else if (kq.errors.lines) bao(kq.errors.lines);
    return;
  }
  ma = '';
  document.activeElement?.blur();
  vaoDonMoi(kq.order.id);
}
