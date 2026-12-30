// Màn Khay: khay inox lớn, từng dòng món, vuốt trái để bỏ.
import { getState, totals, itemCount, linePrice, lineOptions, money, escapeHTML, DISH_BY_ID, DELIVERY_FEE, FREE_DELIVERY_FROM } from '../../js/store.js';
import { xepKhay } from '../../js/khay.js';
import { hinh } from '../chung/bieu-tuong.js';
import { anhMon } from '../chung/phan-tu.js';
import { veKhay, maDong, dongTheoMa, tangDong, giamDong, boDong } from '../chung/xep-khay.js';
import { giamChuyenDong } from '../chung/bay.js';

const RONG_NUT = 104; // chỗ lộ ra của nút Bỏ khi vuốt

let goc;
let ds;
const $ = (id) => document.getElementById(id);

export function dung(el) {
  goc = el;
  el.innerHTML = `<div class="cuon" data-cuon>
      <div class="kh-dau">
        <div class="kh-ten"><h1 tabindex="-1" data-tieu-de>Khay của bạn</h1><p id="kh-dem"></p></div>
        <div class="kh-khay" id="kh-khay"></div>
        <p class="kh-du" id="kh-du" hidden></p>
        <div class="kh-phi" id="kh-phi"><p id="kh-phi-chu"></p><span class="kh-thanh"><i id="kh-phi-muc"></i></span></div>
        <div class="kh-trong" id="kh-trong"><p>Chọn món nào, món đó sẽ nằm vào một ngăn ở đây.</p><a class="nut-chinh" href="#/thuc-don">Xem thực đơn</a></div>
      </div>
      <ul class="kh-ds" id="kh-ds" aria-label="Món trong khay"></ul>
      <p class="kh-meo" id="kh-meo">Vuốt một món sang trái để bỏ khỏi khay.</p>
    </div>
    <div class="thanh-mua" id="kh-mua"><p class="mua-tong"><strong id="kh-tong"></strong><span id="kh-giao"></span></p><a class="nut-chinh" href="#/dat">Tiếp tục</a></div>`;
  ds = $('kh-ds');
  ganNut();
  ganVuot();
  veHet();
}

export function hien(_, kieu) {
  if (kieu !== 'lui') goc.querySelector('.cuon').scrollTop = 0;
  dongVuot();
}

export function capNhat(_, { type, key }) {
  if (type === 'setting') return;
  if (type === 'qty') capNhatDong(key);
  else if (type === 'remove') goDong(key);
  else veDanhSach();
  veTong(['add', 'restore'].includes(type) ? key : null);
}

// ---------- Vẽ ----------
function veHet() {
  veDanhSach();
  veTong();
}

function dongHTML(line) {
  const d = DISH_BY_ID.get(line.dishId);
  const chon = lineOptions(line);
  return `<li class="dong" data-dong="${maDong(line.key)}">
    <button type="button" class="dong-bo" tabindex="-1" aria-hidden="true" data-bo-dong>${hinh('rac', 22)}Bỏ món</button>
    <div class="dong-truoc">
      <div class="hang-anh">${anhMon(d, 76)}</div>
      <div class="hang-chu">
        <h2>${d.name}</h2>
        ${chon ? `<p class="dong-chon">${chon}</p>` : ''}
        ${line.note ? `<p class="dong-ghi">${escapeHTML(line.note)}</p>` : ''}
        <p class="gia">${money(linePrice(line))}</p>
      </div>
      <div class="chinh chinh-nhat co" role="group" aria-label="Số lượng ${d.name}">
        <button type="button" class="bot" data-dong-bot></button>
        <span class="so">${line.qty}</span>
        <button type="button" class="cong" data-dong-cong aria-label="Thêm một phần ${d.name}">${hinh('cong', 22)}</button>
      </div>
    </div>
  </li>`;
}

function veDanhSach() {
  ds.innerHTML = getState().lines.map(dongHTML).join('');
  for (const li of ds.children) veNutBot(li, dongTheoMa(li.dataset.dong));
}

/** Còn một phần thì nút trừ thành nút bỏ món. */
function veNutBot(li, line) {
  const nut = li.querySelector('[data-dong-bot]');
  const ten = DISH_BY_ID.get(line.dishId).name;
  const cuoi = line.qty === 1;
  nut.innerHTML = hinh(cuoi ? 'rac' : 'tru', 22);
  nut.setAttribute('aria-label', cuoi ? `Bỏ ${ten} khỏi khay` : `Bớt một phần ${ten}`);
}

function capNhatDong(key) {
  const li = ds.querySelector(`[data-dong="${maDong(key)}"]:not(.dang-bo)`);
  const line = getState().lines.find((l) => l.key === key);
  if (!li || !line) return;
  li.querySelector('.so').textContent = line.qty;
  li.querySelector('.gia').textContent = money(linePrice(line));
  veNutBot(li, line);
}

function goDong(key) {
  const li = ds.querySelector(`[data-dong="${maDong(key)}"]:not(.dang-bo)`);
  if (!li) return;
  li.classList.add('dang-bo');
  if (li.contains(document.activeElement)) {
    const ke = li.nextElementSibling ?? li.previousElementSibling;
    (ke?.querySelector('[data-dong-bot]') ?? goc.querySelector('h1')).focus({ preventScroll: true });
  }
  if (giamChuyenDong() || !goc.classList.contains('hien')) {
    li.remove();
    return;
  }
  const thu = li.animate([{ height: `${li.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 220, easing: 'ease-out' });
  thu.finished.then(() => li.remove(), () => li.remove());
}

function veTong(vuaDat = null) {
  const { lines } = getState();
  const t = totals(lines);
  const co = lines.length > 0;
  goc.classList.toggle('trong', !co);
  $('kh-khay').innerHTML = veKhay(lines, { vuaDat });
  $('kh-dem').textContent = co ? `${itemCount(lines)} món` : 'Đang trống';
  $('kh-trong').hidden = co;
  $('kh-phi').hidden = !co;
  $('kh-meo').hidden = !co;
  $('kh-mua').hidden = !co;
  const { du } = xepKhay(lines);
  $('kh-du').hidden = !du;
  $('kh-du').textContent = `Khay chỉ có 5 ngăn, còn ${du} phần nữa để hộp riêng.`;
  if (!co) return;
  $('kh-phi-chu').innerHTML = t.toFreeDelivery
    ? `<span>Thêm <b>${money(t.toFreeDelivery)}</b> nữa là miễn phí giao</span>`
    : `${hinh('dau')}<b>Khay này được miễn phí giao</b>`;
  $('kh-phi-muc').parentElement.hidden = !t.toFreeDelivery;
  $('kh-phi-muc').style.width = `${Math.min(100, (t.subtotal / FREE_DELIVERY_FROM) * 100)}%`;
  $('kh-tong').textContent = money(t.subtotal);
  $('kh-giao').textContent = t.delivery ? `chưa gồm ${money(DELIVERY_FEE)} phí giao` : 'miễn phí giao';
}

// ---------- Nút trong dòng ----------
function ganNut() {
  ds.addEventListener('click', (e) => {
    const li = e.target.closest('[data-dong]');
    const line = li && dongTheoMa(li.dataset.dong);
    if (!line) return;
    if (e.target.closest('[data-dong-cong]')) tangDong(line);
    else if (e.target.closest('[data-dong-bot]')) {
      if (line.qty === 1) boDong(line, traLaiTieuDiem);
      else giamDong(line);
    } else if (e.target.closest('[data-bo-dong]')) boDong(line, traLaiTieuDiem);
    else if (li.classList.contains('mo')) dongVuot();
  });
}
const traLaiTieuDiem = (line) => ds.querySelector(`[data-dong="${maDong(line.key)}"]:not(.dang-bo) [data-dong-cong]`)?.focus({ preventScroll: true });

// ---------- Vuốt ----------
function dongVuot(tru = null) {
  for (const li of ds.querySelectorAll('.mo')) {
    if (li === tru) continue;
    li.classList.remove('mo');
    li.querySelector('.dong-truoc').style.transform = '';
  }
}

function ganVuot() {
  let v = null; // { li, x, y, goc, ngang, dx }
  ds.addEventListener('pointerdown', (e) => {
    const truoc = e.target.closest('.dong-truoc');
    if (!truoc || e.button) return;
    const li = truoc.parentElement;
    v = { li, truoc, x: e.clientX, y: e.clientY, goc: li.classList.contains('mo') ? -RONG_NUT : 0, ngang: null, dx: 0 };
  });
  ds.addEventListener('pointermove', (e) => {
    if (!v) return;
    const dx = e.clientX - v.x;
    const dy = e.clientY - v.y;
    if (v.ngang === null && Math.hypot(dx, dy) > 8) {
      v.ngang = Math.abs(dx) > Math.abs(dy);
      if (v.ngang) {
        v.truoc.setPointerCapture(e.pointerId);
        v.truoc.classList.add('dang-keo');
        dongVuot(v.li);
      }
    }
    if (!v.ngang) return;
    v.dx = Math.min(0, v.goc + dx);
    v.truoc.style.transform = `translateX(${v.dx}px)`;
  });
  const tha = (e) => {
    if (!v) return;
    const { li, truoc, ngang, dx } = v;
    v = null;
    if (!ngang) return;
    truoc.classList.remove('dang-keo');
    chanCham = performance.now();
    if (e.type === 'pointerup' && -dx > li.offsetWidth * 0.62) {
      const line = dongTheoMa(li.dataset.dong);
      if (line) boDong(line, traLaiTieuDiem);
      return;
    }
    const mo = -dx > RONG_NUT * 0.45;
    li.classList.toggle('mo', mo);
    truoc.style.transform = mo ? `translateX(${-RONG_NUT}px)` : '';
  };
  let chanCham = -1000;
  ds.addEventListener('pointerup', tha);
  ds.addEventListener('pointercancel', tha);
  // Nhả tay sau khi vuốt không được tính là một lần chạm
  ds.addEventListener('click', (e) => {
    if (performance.now() - chanCham < 60) e.stopPropagation();
  }, true);
}
