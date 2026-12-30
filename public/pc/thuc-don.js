// Trang thực đơn: thanh tiền trong túi, gợi ý, nhóm món, bộ lọc, tìm kiếm.
import {
  CATEGORIES, DISHES, comboFor, daypart, findDishes, money, subscribe, escapeHTML,
} from '../js/store.js';
import { theMon, capNhatNut, ngheNut } from './mon.js';
import { them } from './viec-khay.js';

const $ = (id) => document.getElementById(id);
const trang = $('v-thuc-don');
const thanh = $('tien');
const KHONG_GIOI_HAN = 51000; // nấc cuối của thanh trượt

const LOC = [
  { id: 'ban-chay', ten: 'Bán chạy', hop: (d) => d.tags.includes('ban-chay') },
  { id: 'moi', ten: 'Món mới', hop: (d) => d.tags.includes('moi') },
  { id: 'khong-cay', ten: 'Không cay', hop: (d) => !d.tags.includes('cay') },
  { id: 'chay', ten: 'Chay', hop: (d) => d.tags.includes('chay') },
];

const dang = { tien: 35000, loc: new Set(), tim: '' };
const nganSach = () => (dang.tien >= KHONG_GIOI_HAN ? Infinity : dang.tien);
const quaLoc = (d) => LOC.every((l) => !dang.loc.has(l.id) || l.hop(d));

// ---------- Dựng khung một lần ----------
function dungKhung() {
  $('tieu-de').textContent = daypart().title;

  $('cac-muc').innerHTML = CATEGORIES.map((c, i) => `
    <section class="muc" data-cat="${c.id}" aria-labelledby="muc-${c.id}">
      <header class="muc-dau"><h2 id="muc-${c.id}" tabindex="-1">${c.name}</h2><p>${c.note}</p></header>
      <div class="luoi">${DISHES.filter((d) => d.cat === c.id).map((d) => theMon(d, { ngay: i === 0 })).join('')}</div>
    </section>`).join('')
    + `<div class="khong-co" id="loc-rong" hidden>
        <h2>Không có món nào khớp</h2>
        <p>Kéo thanh tiền lên hoặc bỏ bớt bộ lọc để thấy thêm món.</p>
        <button type="button" class="nut-phu" data-xoa-loc>Hiện tất cả món</button>
      </div>`;

  $('ray-muc').innerHTML = CATEGORIES.map((c) => `
    <li><button type="button" data-toi="${c.id}"><span>${c.name}</span><span class="ray-so"></span></button></li>`).join('');

  $('ray-loc').insertAdjacentHTML('beforeend', LOC.map((l) => `
    <button type="button" class="loc" data-loc="${l.id}" aria-pressed="false">${l.ten}</button>`).join(''));
}

// ---------- Lọc ----------
// Chỉ ẩn, hiện ô món đã dựng sẵn, nên kéo thanh tiền không làm ảnh nháy.
function apDung() {
  const tien = nganSach();
  let tong = 0;
  let anVeTien = 0;
  for (const muc of trang.querySelectorAll('.muc')) {
    const cat = muc.dataset.cat;
    const luoi = muc.querySelector('.luoi');
    const mon = DISHES.filter((d) => d.cat === cat);
    const hien = mon.filter((d) => d.price <= tien && quaLoc(d));
    anVeTien += mon.filter((d) => d.price > tien && quaLoc(d)).length;
    tong += hien.length;

    const dauBang = [...hien].sort((a, b) => b.sold - a.sold)[0]?.id;
    const co = new Set(hien.map((d) => d.id));
    for (const o of luoi.children) {
      o.hidden = !co.has(o.dataset.id);
      o.classList.toggle('dau-bang', o.dataset.id === dauBang);
    }
    // Món bán chạy nhất đứng đầu cả khi đọc bằng bàn phím, các món còn lại giữ thứ tự thực đơn.
    const thuTu = [dauBang, ...mon.map((d) => d.id).filter((id) => id !== dauBang)].filter(Boolean);
    if (thuTu[0] && luoi.firstElementChild?.dataset.id !== thuTu[0]) {
      const theo = new Map([...luoi.children].map((o) => [o.dataset.id, o]));
      luoi.append(...thuTu.map((id) => theo.get(id)));
    }
    luoi.style.setProperty('--hang', Math.max(1, hien.length - 1));
    muc.hidden = hien.length === 0;

    const nut = trang.querySelector(`[data-toi="${cat}"]`);
    nut.querySelector('.ray-so').textContent = hien.length;
    nut.disabled = hien.length === 0;
  }

  $('loc-rong').hidden = tong > 0;
  $('ds-an').hidden = anVeTien === 0 || tong === 0;
  $('ds-an').innerHTML = `Còn ${anVeTien} món giá trên ${money(dang.tien)} đang ẩn. <button type="button" class="nut-chu" data-bo-gioi-han>Hiện hết</button>`;
  veTien(tong);
  theoDoi();
}

function veTien(tong) {
  const het = dang.tien >= KHONG_GIOI_HAN;
  const phan = (dang.tien - thanh.min) / (thanh.max - thanh.min);
  thanh.value = dang.tien;
  thanh.style.setProperty('--phan', phan);
  thanh.setAttribute('aria-valuetext', het ? 'Không giới hạn' : money(dang.tien));
  $('tien-so').textContent = het ? 'Không giới hạn' : money(dang.tien);
  $('tien-so').classList.toggle('dai', het);
  veGoiY(tong, het);
}

let goiY = [];
function veGoiY(tong, het) {
  goiY = tong ? comboFor(nganSach()) : [];
  const dem = `<p class="gy-dem"><strong>${tong} món</strong> ${het ? 'trong thực đơn' : 'vừa túi'}</p>`;
  if (!goiY.length) {
    $('goi-y').innerHTML = `${dem}<p class="gy-it">${tong ? 'Chừng này đủ cho đồ uống hoặc tráng miệng, chưa đủ một bữa chính.' : 'Kéo thanh tiền lên hoặc bỏ bớt bộ lọc.'}</p>`;
    return;
  }
  const tongTien = goiY.reduce((s, d) => s + d.price, 0);
  $('goi-y').innerHTML = `${dem}
    <div class="gy-bo">
      <div class="gy-anh">${goiY.map((d) => `<img src="../${d.imageNho}" alt="" width="56" height="56" data-goi="${d.id}">`).join('')}</div>
      <p class="gy-chu">Gợi ý <a href="#/mon/${goiY[0].id}">${goiY[0].name}</a>${goiY[1] ? ` và <a href="#/mon/${goiY[1].id}">${goiY[1].name.toLowerCase()}</a>` : ''}</p>
      <p class="gy-gia">${money(tongTien)}</p>
      <button type="button" class="nut-dam" data-them-goi>${goiY.length > 1 ? 'Thêm cả hai' : 'Thêm vào khay'}</button>
    </div>`;
}

// ---------- Tìm ----------
const oTim = $('tim');
function tim(cau) {
  const moi = cau.trim();
  if (moi === dang.tim) return;
  const batDau = !dang.tim;
  dang.tim = moi;
  $('xoa-tim').hidden = !cau;
  $('ket-qua').hidden = !moi;
  $('cac-muc').hidden = !!moi;
  $('hero-tien').hidden = !!moi;
  trang.classList.toggle('dang-tim', !!moi);
  if (!moi) {
    $('tieu-de').textContent = daypart().title;
    $('ket-qua').innerHTML = '';
    apDung();
    return;
  }
  if (batDau) scrollTo(0, 0);
  $('ds-an').hidden = true;
  $('tieu-de').textContent = `“${moi}”`;
  danhDau(null);
  veKetQua();
}

function veKetQua() {
  // Đã gõ tên món thì hiện cả món vượt số tiền trong túi, chỉ nhắc một câu.
  const khop = findDishes({ query: dang.tim }).filter(quaLoc);
  const qua = khop.filter((d) => d.price > nganSach()).length;
  let html = '';
  if (khop.length) {
    html = `<h2 class="kq-dau" role="status">${khop.length} món khớp${qua ? `, có ${qua} món trên ${money(dang.tien)}` : ''}</h2>
      <div class="luoi">${khop.map((d) => theMon(d)).join('')}</div>`;
  } else {
    const boLoc = dang.loc.size > 0 && findDishes({ query: dang.tim }).length > 0;
    html = `<div class="khong-co" role="status">
      <h2>Chưa có món nào tên như vậy</h2>
      <p>${boLoc ? 'Có món khớp nhưng đang bị bộ lọc ẩn đi.' : `Không tìm thấy “${escapeHTML(dang.tim)}”. Thử gõ ngắn hơn, ví dụ “bun”, “ga”, “tra”, hoặc xem theo nhóm.`}</p>
      ${boLoc ? '<button type="button" class="nut-phu" data-xoa-loc>Bỏ bộ lọc</button>' : ''}
      <button type="button" class="nut-phu" data-xoa-tim>Xoá ô tìm kiếm</button>
      <div class="kc-nhom">${CATEGORIES.map((c) => `<button type="button" class="nut-chu" data-toi="${c.id}">${c.name}</button>`).join('')}</div>
    </div>`;
  }
  $('ket-qua').innerHTML = html;
  capNhatNut($('ket-qua'));
}

export function xoaTim() {
  oTim.value = '';
  tim('');
}

// ---------- Đi tới nhóm, đánh dấu nhóm đang xem ----------
const muot = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
let khoaToi = 0; // đang cuộn theo lệnh thì không để scrollspy nhảy qua từng mục

function toiMuc(cat) {
  if (dang.tim) xoaTim();
  const muc = trang.querySelector(`.muc[data-cat="${cat}"]`);
  if (!muc || muc.hidden) return;
  khoaToi = performance.now() + 900;
  danhDau(cat);
  muc.scrollIntoView({ behavior: muot(), block: 'start' });
  muc.querySelector('h2').focus({ preventScroll: true });
}
function danhDau(cat) {
  for (const nut of trang.querySelectorAll('[data-toi]')) {
    if (nut.dataset.toi === cat) {
      if (nut.getAttribute('aria-current') !== 'true') {
        nut.setAttribute('aria-current', 'true');
        const ray = $('ray-muc');
        if (ray.scrollWidth > ray.clientWidth) ray.scrollTo({ left: nut.offsetLeft - 60, behavior: muot() });
      }
    } else nut.removeAttribute('aria-current');
  }
}
function theoDoi() {
  if (trang.hidden || dang.tim || performance.now() < khoaToi) return;
  const moc = innerHeight * 0.38;
  const muc = [...trang.querySelectorAll('.muc:not([hidden])')];
  let chon = muc[0];
  for (const m of muc) if (m.getBoundingClientRect().top <= moc) chon = m;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && scrollY > 0) chon = muc.at(-1);
  if (chon) danhDau(chon.dataset.cat);
}

// ---------- Nối sự kiện ----------
function doiLoc(nut) {
  const { loc } = nut.dataset;
  const bat = !dang.loc.has(loc);
  if (bat) dang.loc.add(loc); else dang.loc.delete(loc);
  nut.setAttribute('aria-pressed', bat);
  apDung();
  if (dang.tim) veKetQua();
}
function xoaLoc() {
  dang.loc.clear();
  for (const n of trang.querySelectorAll('[data-loc]')) n.setAttribute('aria-pressed', 'false');
}

/** Trang vừa hiện lên: đánh dấu lại nhóm đang xem. */
export const vaoThucDon = () => requestAnimationFrame(theoDoi);

export function khoiDongThucDon({ veThucDon }) {
  dungKhung();
  thanh.value = dang.tien;
  apDung();
  capNhatNut(trang);
  ngheNut(trang);

  thanh.addEventListener('input', () => { dang.tien = Number(thanh.value); apDung(); });

  trang.addEventListener('click', (e) => {
    const nut = e.target.closest('button');
    if (!nut) return;
    if (nut.dataset.toi) toiMuc(nut.dataset.toi);
    else if (nut.dataset.loc) doiLoc(nut);
    else if ('xoaLoc' in nut.dataset) {
      xoaLoc();
      if (!dang.tim) dang.tien = KHONG_GIOI_HAN;
      apDung();
      if (dang.tim) veKetQua();
      $('tieu-de').focus({ preventScroll: true });
    } else if ('boGioiHan' in nut.dataset) {
      dang.tien = KHONG_GIOI_HAN;
      apDung();
      thanh.focus({ preventScroll: true });
    } else if ('xoaTim' in nut.dataset) {
      xoaTim();
      oTim.focus();
    } else if ('themGoi' in nut.dataset) {
      goiY.forEach((d, i) => them({ dishId: d.id }, $('goi-y').querySelector(`[data-goi="${d.id}"]`), i * 110));
    }
  });

  oTim.addEventListener('input', () => { veThucDon(); tim(oTim.value); });
  oTim.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && oTim.value) { e.preventDefault(); xoaTim(); }
  });
  $('o-tim').addEventListener('submit', (e) => { e.preventDefault(); veThucDon(); tim(oTim.value); });
  $('xoa-tim').addEventListener('click', () => { xoaTim(); oTim.focus(); });
  addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    oTim.focus();
    oTim.select();
  });

  let cho = false;
  addEventListener('scroll', () => {
    if (cho) return;
    cho = true;
    requestAnimationFrame(() => { cho = false; theoDoi(); });
  }, { passive: true });

  subscribe(() => capNhatNut(trang));
}
