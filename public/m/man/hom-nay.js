// Màn Hôm nay: giờ giải lao tới, món bán chạy theo buổi, gợi ý theo số tiền.
import {
  getState, getPlace, setPlace, PLACES, upcomingSlots, daypart, bestSellers, comboFor, reorder,
  isActive, orderStage, STAGES, CATEGORIES, DISH_BY_ID, money, escapeHTML,
} from '../../js/store.js';
import { hinh } from '../chung/bieu-tuong.js';
import { anhMon, nutMon, laNuoc, khoang, chongAnh, tenCacMon } from '../chung/phan-tu.js';
import { toChon } from '../chung/to-day.js';
import { xepVaoKhay } from '../chung/xep-khay.js';
import { bao } from '../chung/thong-bao.js';
import { di } from '../chung/dieu-huong.js';

const SO_TIEN = [15000, 20000, 25000, 30000, 40000, 50000];
const ANH_NHOM = { com: 'com-tam-suon', soi: 'pho-bo-tai', 'banh-mi': 'banh-mi-thit', chay: 'goi-cuon-chay', 'an-vat': 'ga-ran', 'trang-mieng': 'che-thai', uong: 'tra-dao' };

let goc;
let buoiDangVe = '';
let tien = 30000;
let combo = [];
const $ = (id) => document.getElementById(id);

export function dung(el) {
  goc = el;
  el.innerHTML = `<div class="cuon" data-cuon>
    <div class="hn-dau">
      <div class="hn-thanh">
        <button type="button" class="hn-noi" id="hn-noi">${hinh('noi', 22)}<span class="an-chu">Nhận tại </span><span id="hn-noi-ten"></span>${hinh('xuong', 18)}</button>
        <p class="hn-hieu">Khay Xanh</p>
      </div>
      <div id="hn-don"></div>
      <h1 class="hn-tieu" id="hn-tieu" tabindex="-1" data-tieu-de></h1>
      <p class="hn-gio" id="hn-gio"></p>
      <ul class="hn-bo" id="hn-bo" aria-label="Món bán chạy hợp buổi này"></ul>
    </div>

    <div id="hn-lai"></div>

    <section class="khoi" aria-labelledby="hn-tien-ten">
      <h2 class="khoi-ten" id="hn-tien-ten">Vừa túi tiền</h2>
      <div class="hn-tien" role="group" aria-label="Bạn muốn ăn trong bao nhiêu">
        ${SO_TIEN.map((n) => `<button type="button" data-tien="${n}" aria-pressed="${n === tien}">${money(n)}</button>`).join('')}
      </div>
      <div class="hn-combo" id="hn-combo" aria-live="polite"></div>
    </section>

    <section class="khoi" aria-labelledby="hn-nhom-ten">
      <h2 class="khoi-ten" id="hn-nhom-ten">Cả thực đơn</h2>
      <ul class="hn-nhom">
        ${CATEGORIES.map((c) => `<li><a class="nhom nhom-${c.id}" href="#/thuc-don/${c.id}"><span>${c.name}</span>${anhMon(DISH_BY_ID.get(ANH_NHOM[c.id]), 150)}</a></li>`).join('')}
      </ul>
    </section>
  </div>`;

  $('hn-noi').addEventListener('click', chonNoi);
  el.querySelector('.hn-tien').addEventListener('click', (e) => {
    const nut = e.target.closest('[data-tien]');
    if (!nut) return;
    tien = Number(nut.dataset.tien);
    veCombo();
  });
  $('hn-combo').addEventListener('click', (e) => {
    if (e.target.closest('#hn-xep')) xepCombo();
  });
  $('hn-lai').addEventListener('click', (e) => {
    const nut = e.target.closest('[data-lai]');
    if (nut) datLai(nut.dataset.lai);
  });
}

export function hien() {
  veBuoi();
  veNoi();
  veDon();
  nhip();
}

export function capNhat(_, { type }) {
  if (type === 'setting' || type === 'sync') veNoi();
  if (['order', 'received', 'sync'].includes(type)) veDon();
}

/** Gọi mỗi giây khi màn đang mở. */
export function nhip() {
  veBuoi();
  const chu = cauGioNghi();
  if ($('hn-gio').innerHTML !== chu) $('hn-gio').innerHTML = chu;
  veDonDangLam();
}

function cauGioNghi() {
  const s = upcomingSlots()[0];
  if (!s.today) return `Đặt trước cho <b>${s.time}</b> ngày mai, ${s.label.toLowerCase()}`;
  const con = s.minutesLeft - 15; // quầy cần 15 phút để nấu và mang tới
  return `${s.label} lúc ${s.time}, <b>còn ${con > 0 ? khoang(con) : 'chưa đầy 1 phút'}</b> để đặt`;
}

function veBuoi() {
  const b = daypart();
  if (b.id === buoiDangVe) return;
  buoiDangVe = b.id;
  $('hn-tieu').textContent = b.title;
  $('hn-bo').innerHTML = monHopBuoi(b.cats).map((d, i) => `<li class="the${laNuoc(d) ? ' the-nuoc' : ''}" data-the>
    ${anhMon(d, 280, { gap: i < 2 })}
    <h2><a href="#/mon/${d.id}">${d.name}</a></h2>
    <p class="gia">${money(d.price)}</p>
    ${nutMon(d, { chu: true })}
  </li>`).join('');
  veCombo();
}

/** Sáu món bán chạy, xoay vòng giữa ba nhóm hợp buổi để bộ thẻ không toàn nước uống. */
function monHopBuoi(cats) {
  const theoNhom = cats.map((c) => bestSellers(2, [c]));
  return [0, 1].flatMap((i) => theoNhom.map((ds) => ds[i])).filter(Boolean);
}

const veNoi = () => { $('hn-noi-ten').textContent = getPlace().name; };

function chonNoi() {
  toChon({
    tieuDe: 'Bạn nhận món ở đâu?',
    muc: PLACES.map((p) => ({ id: p.id, chon: p.id === getState().placeId, html: `<span class="to-chu"><b>${p.name}</b><small>${p.hint}</small></span>` })),
    khiChon: setPlace,
  });
}

// ---------- Vừa túi tiền ----------
function veCombo() {
  for (const n of goc.querySelectorAll('[data-tien]')) {
    const dung = Number(n.dataset.tien) === tien;
    n.setAttribute('aria-pressed', dung);
    // Kéo mức đang chọn vào giữa hàng để luôn thấy
    if (dung) n.parentElement.scrollLeft = n.offsetLeft - (n.parentElement.clientWidth - n.offsetWidth) / 2;
  }
  combo = comboFor(tien);
  if (!combo.length) {
    $('hn-combo').innerHTML = '<p class="hn-combo-trong">Chưa có bữa nào vừa số tiền này. Thử mức cao hơn nhé.</p>';
    return;
  }
  const tong = combo.reduce((s, d) => s + d.price, 0);
  const du = tien - tong;
  $('hn-combo').innerHTML = `
    <ul class="combo-mon">${combo.map((d) => `<li class="${laNuoc(d) ? 'la-nuoc' : ''}">${anhMon(d, 170)}<a href="#/mon/${d.id}">${d.name}</a><span>${money(d.price)}</span></li>`).join('')}</ul>
    <p class="combo-tong"><strong>${money(tong)}</strong>${du ? `<span>còn dư ${money(du)}</span>` : '<span>vừa khít</span>'}</p>
    <button type="button" class="nut-chinh" id="hn-xep">${combo.length > 1 ? 'Xếp cả hai vào khay' : 'Thêm vào khay'}</button>`;
}

function xepCombo() {
  const anh = $('hn-combo').querySelectorAll('.combo-mon img');
  combo.forEach((d, i) => xepVaoKhay({ dishId: d.id }, anh[i], i * 110));
}

// ---------- Đơn đang làm, đơn gần nhất ----------
function veDon() {
  const { orders } = getState();
  const dang = orders.find(isActive);
  $('hn-don').innerHTML = dang ? `<a class="dai-don" href="#/don/${dang.id}">
    <span class="dai-don-chu"><b id="hn-don-buoc"></b><span>${escapeHTML(getPlace(dang.placeId).name)}</span></span>
    <span class="dai-don-pin"><span>Mã nhận</span><b>${dang.pin}</b></span>${hinh('toi', 20)}</a>` : '';
  veDonDangLam();

  const cu = orders.find((o) => !isActive(o)) ?? null;
  $('hn-lai').innerHTML = cu && !dang ? `<section class="khoi hn-lai" aria-label="Đơn gần nhất">
    ${chongAnh(cu.lines)}
    <p class="hn-lai-chu"><b>Như lần trước?</b><span>${tenCacMon(cu.lines, 2)}</span></p>
    <button type="button" class="nut-phu" data-lai="${cu.id}">Đặt lại</button>
  </section>` : '';
}

function veDonDangLam() {
  const cho = $('hn-don-buoc');
  const dang = cho && getState().orders.find(isActive);
  if (!dang) return;
  const ten = STAGES[orderStage(dang)].name;
  if (cho.textContent !== ten) cho.textContent = ten;
}

/** Dùng chung với màn Đơn: xếp lại món cũ rồi mở khay. */
export function datLai(id) {
  const so = reorder(id);
  if (!so) return;
  di('#/khay');
  bao(`Đã xếp lại ${so} món vào khay`);
}
