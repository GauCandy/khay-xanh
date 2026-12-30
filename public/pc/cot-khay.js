// Cột khay bên phải: hình khay, các dòng món, mã giảm giá, tổng tiền, nút Đặt món.
import {
  DISH_BY_ID, PROMOS, bestSellers, daypart, escapeHTML, getState, itemCount, lineOptions, linePrice,
  money, subscribe, totals, MAX_QTY,
} from '../js/store.js';
import { xepKhay } from '../js/khay.js';
import { bt } from './bieu-tuong.js';
import { veKhay } from './khay-hinh.js';
import { theMon, capNhatNut, ngheNut } from './mon.js';
import { doiSo, bo, hoanTac, xemHoanTac, giuHoanTac, tenMon } from './viec-khay.js';

const $ = (id) => document.getElementById(id);
const cot = $('cot-khay');
const ds = $('ck-dong');
let trangDat = false; // đang ở trang đặt món thì cột này là phần tóm tắt đơn
let ma = '';          // mã giảm giá đang áp
export const maGiam = () => (totals(getState().lines, ma).promoError ? '' : ma);

// ---------- Dòng món ----------
function taoDong(l) {
  const ten = tenMon(l.dishId);
  const li = document.createElement('li');
  li.className = 'dong';
  li.dataset.key = l.key;
  li.innerHTML = `
    <a class="dong-ten" href="#/mon/${l.dishId}">${ten}</a>
    <p class="dong-gia"></p>
    <p class="dong-chon">${[lineOptions(l), l.note ? `“${escapeHTML(l.note)}”` : ''].filter(Boolean).join('. ')}</p>
    <div class="dong-so">
      <button type="button" class="dong-bo" data-viec="bo" aria-label="Bỏ ${ten} khỏi khay" title="Bỏ món">${bt('thung')}</button>
      <button type="button" data-viec="bot" aria-label="Bớt một phần ${ten}">${bt('tru')}</button>
      <span></span>
      <button type="button" data-viec="tang" aria-label="Thêm một phần ${ten}">${bt('cong')}</button>
    </div>`;
  return li;
}

// Chỉ sửa đúng dòng thay đổi để giữ focus và vị trí cuộn trong danh sách.
function veDong(lines) {
  const co = new Map([...ds.children].map((li) => [li.dataset.key, li]));
  lines.forEach((l, i) => {
    const li = co.get(l.key) ?? taoDong(l);
    co.delete(l.key);
    li.querySelector('.dong-gia').textContent = money(linePrice(l));
    li.querySelector('.dong-so span').textContent = l.qty;
    li.querySelector('[data-viec="tang"]').disabled = l.qty >= MAX_QTY;
    if (ds.children[i] !== li) ds.insertBefore(li, ds.children[i] ?? null);
  });
  for (const li of co.values()) li.remove();
  ds.hidden = lines.length === 0;
}

// ---------- Khay trống ----------
function veTrong(lines) {
  const o = $('ck-trong');
  o.hidden = lines.length > 0;
  if (lines.length || o.childElementCount) return;
  o.innerHTML = `
    <p class="ct-chu"><strong>Khay đang trống.</strong> Bấm dấu + ở món bạn thích, món sẽ nằm vào khay này.</p>
    <p class="ct-nhan">Hợp lúc này</p>
    <div class="ct-ds">${bestSellers(4, daypart().cats).map((d) => theMon(d, { ngay: true })).join('')}</div>`;
}

// ---------- Tổng tiền và nút đặt ----------
function dungChan() {
  $('ck-chan').innerHTML = `
    <div class="hoan" id="ck-hoan" hidden><p></p><button type="button">Hoàn tác</button></div>
    <form class="ma" id="ck-ma" novalidate>
      <label for="ma">Mã giảm giá</label>
      <div class="ma-hang">
        <input id="ma" name="ma" autocomplete="off" spellcheck="false" maxlength="20" aria-describedby="ma-bao">
        <button type="submit" class="nut-phu">Dùng mã</button>
      </div>
      <p class="ma-bao" id="ma-bao" role="status"></p>
      <div class="ma-goi" id="ma-goi">${Object.entries(PROMOS).map(([m, p]) => `<button type="button" data-ma="${m}" title="${p.note}"><span class="nut-chu">${m}</span> giảm ${money(p.off)}</button>`).join('')}</div>
    </form>
    <p class="mien" id="ck-mien"></p>
    <dl class="tong" id="ck-tong"></dl>
    <div id="ck-nut"></div>`;
}

const dongTong = (nhan, so, lop = '') => `<div class="${lop}"><dt>${nhan}</dt><dd>${so}</dd></div>`;

function veChan(lines) {
  const co = lines.length > 0;
  const t = totals(lines, trangDat ? ma : '');
  $('ck-ma').hidden = !trangDat || !co;
  $('ck-mien').hidden = !co || t.toFreeDelivery === 0;
  $('ck-mien').textContent = `Thêm ${money(t.toFreeDelivery)} nữa là được miễn phí giao.`;
  $('ck-tong').hidden = !co;
  $('ck-tong').innerHTML = dongTong('Tiền món', money(t.subtotal))
    + dongTong('Phí giao', t.delivery ? money(t.delivery) : 'Miễn phí')
    + (t.discount ? dongTong(`Mã ${escapeHTML(ma)}`, `−${money(t.discount)}`) : '')
    + dongTong('Tổng cộng', money(t.total), 'tong-lon');
  veMa(t);

  // Ở trang đặt món nút này gửi biểu mẫu, ở trang khác nó mở trang đặt món.
  const kieu = !co ? '' : trangDat ? 'gui' : 'mo';
  const o = $('ck-nut');
  if (o.dataset.kieu === kieu) return;
  o.dataset.kieu = kieu;
  o.innerHTML = kieu === 'gui' ? '<button type="submit" form="form-dat" class="nut-chinh">Đặt món</button>'
    : kieu === 'mo' ? '<a class="nut-chinh" href="#/dat">Đặt món</a>' : '';
}

function veMa(t = totals(getState().lines, ma)) {
  const bao = $('ma-bao');
  const loi = t.promoError;
  $('ma').setAttribute('aria-invalid', loi ? 'true' : 'false');
  bao.classList.toggle('bao-loi', !!loi);
  $('ma-goi').hidden = !!t.discount;
  if (loi === 'unknown') bao.innerHTML = `${bt('loi')}<span>Không có mã “${escapeHTML(ma)}”. Thử một mã bên dưới.</span>`;
  else if (loi === 'min') bao.innerHTML = `${bt('loi')}<span>Mã này cho đơn từ ${money(t.promo.min)}. Thêm ${money(t.promo.min - t.subtotal)} nữa là dùng được.</span>`;
  else if (t.discount) bao.innerHTML = `<span>Đã áp mã, giảm ${money(t.discount)}.</span> <button type="button" class="nut-chu" data-bo-ma>Bỏ mã</button>`;
  else bao.textContent = '';
}
function dungMa(moi) {
  ma = moi.trim().toUpperCase();
  $('ma').value = ma;
  veChan(getState().lines);
}

function veHoan(vuaBo) {
  const o = $('ck-hoan');
  const dangO = o.contains(document.activeElement);
  o.hidden = !vuaBo;
  if (vuaBo) o.querySelector('p').textContent = `Đã bỏ ${tenMon(vuaBo.line.dishId)}.`;
  else if (dangO) $('ten-khay').focus({ preventScroll: true });
}

// ---------- Vẽ và nối sự kiện ----------
function ve(_, { type, key } = {}) {
  const { lines } = getState();
  const n = itemCount(lines);
  $('ck-so').textContent = n ? `${n} phần` : '';
  if (type === 'order') { ma = ''; $('ma').value = ''; }
  const { du } = xepKhay(lines);
  $('ck-du').hidden = du === 0;
  $('ck-du').textContent = `Khay đã đầy 5 ngăn, còn ${du} phần để riêng bên ngoài.`;
  cot.classList.toggle('trong', !lines.length);
  veDong(lines);
  veTrong(lines);
  veChan(lines);
  capNhatNut(cot);
  if (type === 'add' || type === 'restore') {
    const li = ds.querySelector(`[data-key="${CSS.escape(key)}"]`);
    // Chỉ cuộn trong danh sách, không đụng tới vị trí cuộn của trang.
    if (li) ds.scrollTop = Math.max(li.offsetTop + li.offsetHeight - ds.clientHeight, Math.min(ds.scrollTop, li.offsetTop));
  }
}

/** Đổi vai của cột: tóm tắt đơn (trang đặt món) hay khay thường. */
export function datVaiCot(laTrangDat) {
  trangDat = laTrangDat;
  cot.classList.toggle('dang-dat', trangDat);
  ve();
}

export function khoiDongCot() {
  dungChan();
  veKhay();
  ve();
  // 'add' do đường bay lo phần hình khay (xem viec-khay.js), nhưng vẫn vẽ ngay để có ngăn đích.
  subscribe((s, d) => { if (d.type !== 'setting') { veKhay(d.type === 'restore' ? d.key : null); ve(s, d); } });

  ds.addEventListener('click', (e) => {
    const nut = e.target.closest('[data-viec]');
    if (!nut) return;
    const { key } = nut.closest('.dong').dataset;
    const dong = getState().lines.find((l) => l.key === key);
    if (!dong) return;
    if (nut.dataset.viec === 'tang') doiSo(key, dong.qty + 1);
    else if (nut.dataset.viec === 'bot' && dong.qty > 1) doiSo(key, dong.qty - 1);
    else {
      bo(key);
      $('ck-hoan').querySelector('button').focus({ preventScroll: true });
    }
  });
  ngheNut($('ck-trong'));

  const hoan = $('ck-hoan');
  xemHoanTac(veHoan);
  hoan.querySelector('button').addEventListener('click', () => {
    const key = hoanTac();
    if (key) ds.querySelector(`[data-key="${CSS.escape(key)}"] .dong-ten`)?.focus({ preventScroll: true });
  });
  for (const [ten, giu] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) {
    hoan.addEventListener(ten, () => giuHoanTac(giu));
  }

  $('ck-ma').addEventListener('submit', (e) => {
    e.preventDefault();
    dungMa($('ma').value);
    if (totals(getState().lines, ma).promoError) $('ma').focus();
  });
  $('ck-ma').addEventListener('click', (e) => {
    const goi = e.target.closest('[data-ma]');
    if (goi) { dungMa(goi.dataset.ma); $('ma').focus(); }
    else if (e.target.closest('[data-bo-ma]')) { dungMa(''); $('ma').focus(); }
  });
}
