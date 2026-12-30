// Màn Thực đơn: ô tìm, dải nhóm món bám theo cuộn, bộ lọc, danh sách một cột.
import { CATEGORIES, DISHES, findDishes, plain, escapeHTML } from '../../js/store.js';
import { hinh } from '../chung/bieu-tuong.js';
import { hangMon, oNuoc, laNuoc } from '../chung/phan-tu.js';
import { moLop } from '../chung/dieu-huong.js';
import { giamChuyenDong } from '../chung/bay.js';

const LOC = [
  { id: 'ban-chay', ten: 'Bán chạy', hop: (d) => d.tags.includes('ban-chay') },
  { id: 're', ten: 'Dưới 20.000đ', hop: (d) => d.price < 20000 },
  { id: 'chay', ten: 'Chay', hop: (d) => d.tags.includes('chay') },
  { id: 'khong-cay', ten: 'Không cay', hop: (d) => !d.tags.includes('cay') },
];
const GOI_Y = ['cơm gà', 'bánh mì', 'trà sữa', 'bún', 'mì cay', 'chè', 'gỏi cuốn'];

let goc;
let cuon;
let dai;
const dangLoc = new Set();
let dongTim = null; // hàm đóng ô tìm khi đang tìm
let khoaTheoDoi = false; // đang cuộn tới nhóm vừa chọn: tạm ngưng đổi nhóm theo cuộn

export function dung(el) {
  goc = el;
  el.innerHTML = `
    <header class="td-dau">
      <h1 class="an-chu" tabindex="-1" data-tieu-de>Thực đơn</h1>
      <div class="td-tim">
        <label class="o-tim">${hinh('tim', 22)}<span class="an-chu">Tìm món</span>
          <input type="search" id="td-o" placeholder="Tìm món, gõ không dấu" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false">
          <button type="button" class="o-tim-xoa" id="td-xoa" aria-label="Xoá chữ vừa gõ" hidden>${hinh('dong', 20)}</button>
        </label>
        <button type="button" class="td-huy" id="td-huy" hidden>Huỷ</button>
      </div>
      <nav class="td-dai" id="td-dai" aria-label="Nhóm món">
        ${CATEGORIES.map((c) => `<button type="button" data-nhom="${c.id}">${c.name}</button>`).join('')}
      </nav>
    </header>
    <div class="cuon" data-cuon>
      <div class="td-loc" role="group" aria-label="Lọc món">
        ${LOC.map((l) => `<button type="button" data-loc="${l.id}" aria-pressed="false">${l.ten}</button>`).join('')}
      </div>
      <p class="td-dem" id="td-dem" role="status" hidden></p>
      ${CATEGORIES.map((c) => `<section class="td-nhom" data-muc="${c.id}" aria-labelledby="muc-${c.id}">
        <h2 class="nhom-ten" id="muc-${c.id}">${c.name}</h2><p class="nhom-ghi">${c.note}</p>
        <ul class="${c.id === 'uong' ? 'ds-nuoc' : 'ds-mon'}">${DISHES.filter((d) => d.cat === c.id).map((d) => (laNuoc(d) ? oNuoc(d) : hangMon(d))).join('')}</ul>
      </section>`).join('')}
      <div class="td-khong" id="td-khong" hidden>
        <p>Không có món nào hợp cả các bộ lọc này.</p>
        <button type="button" class="nut-phu" id="td-bo-loc">Bỏ hết bộ lọc</button>
      </div>
    </div>
    <div class="cuon td-kq" id="td-kq" hidden></div>`;

  cuon = el.querySelector('[data-cuon]');
  dai = el.querySelector('#td-dai');
  ganCuon();
  ganLoc();
  ganTim();
  dai.addEventListener('click', (e) => {
    const nut = e.target.closest('[data-nhom]');
    if (nut) toiNhom(nut.dataset.nhom);
  });
  danhDau(CATEGORIES[0].id);
}

export function hien({ cat }, kieu) {
  if (cat && kieu !== 'lui') {
    boLoc();
    toiNhom(cat, false);
    // Mở thẳng từ liên kết: phông chữ về muộn làm danh sách dài ra, canh lại một lần
    if (kieu === 'dau') document.fonts?.ready.then(() => toiNhom(cat, false));
  }
}

/** Chạm lại vào tab đang mở: thoát tìm hoặc cuộn về đầu. */
export function veDau() {
  if (dongTim) dongTim();
  else cuon.scrollTo({ top: 0, behavior: giamChuyenDong() ? 'auto' : 'smooth' });
}

// ---------- Dải nhóm món ----------
function danhDau(id) {
  for (const n of dai.children) {
    const dung = n.dataset.nhom === id;
    if (dung === (n.getAttribute('aria-current') === 'true')) continue;
    n.setAttribute('aria-current', dung);
    if (dung) dai.scrollTo({ left: n.offsetLeft - (dai.clientWidth - n.offsetWidth) / 2, behavior: giamChuyenDong() ? 'auto' : 'smooth' });
  }
}

function toiNhom(id, muot = true) {
  const muc = cuon.querySelector(`[data-muc="${id}"]`);
  khoaTheoDoi = true;
  danhDau(id);
  const mo = muot && !giamChuyenDong();
  cuon.scrollTo({ top: muc.offsetTop - 4, behavior: mo ? 'smooth' : 'auto' });
  clearTimeout(toiNhom.hen);
  toiNhom.hen = setTimeout(() => { khoaTheoDoi = false; }, mo ? 900 : 80);
}

function ganCuon() {
  let cho = false;
  cuon.addEventListener('scroll', () => {
    if (cho || khoaTheoDoi) return;
    cho = true;
    requestAnimationFrame(() => {
      cho = false;
      const y = cuon.scrollTop + 90;
      let id = null;
      for (const m of cuon.querySelectorAll('[data-muc]:not([hidden])')) {
        if (id && m.offsetTop > y) break;
        id = m.dataset.muc;
      }
      // Cuộn hết đáy thì nhóm cuối là nhóm đang xem
      if (cuon.scrollTop + cuon.clientHeight >= cuon.scrollHeight - 4) id = [...cuon.querySelectorAll('[data-muc]:not([hidden])')].at(-1)?.dataset.muc;
      if (id) danhDau(id);
    });
  }, { passive: true });
  cuon.addEventListener('scrollend', () => { khoaTheoDoi = false; });
}

// ---------- Lọc ----------
function ganLoc() {
  goc.querySelector('.td-loc').addEventListener('click', (e) => {
    const nut = e.target.closest('[data-loc]');
    if (!nut) return;
    const { loc } = nut.dataset;
    if (!dangLoc.delete(loc)) dangLoc.add(loc);
    apLoc();
  });
  goc.querySelector('#td-bo-loc').addEventListener('click', () => {
    boLoc();
    goc.querySelector('[data-loc]').focus();
  });
}

function boLoc() {
  if (!dangLoc.size) return;
  dangLoc.clear();
  apLoc();
}

function apLoc() {
  const dieuKien = LOC.filter((l) => dangLoc.has(l.id));
  const hop = new Set(DISHES.filter((d) => dieuKien.every((l) => l.hop(d))).map((d) => d.id));
  for (const n of goc.querySelectorAll('[data-loc]')) n.setAttribute('aria-pressed', dangLoc.has(n.dataset.loc));
  // Chỉ ẩn hiện, không dựng lại, để ảnh không nháy
  for (const muc of cuon.querySelectorAll('[data-muc]')) {
    let con = 0;
    for (const li of muc.querySelectorAll('[data-the]')) {
      const thay = hop.has(li.querySelector('[data-chinh]').dataset.chinh);
      li.hidden = !thay;
      con += thay;
    }
    muc.hidden = !con;
    dai.querySelector(`[data-nhom="${muc.dataset.muc}"]`).hidden = !con;
  }
  const dem = goc.querySelector('#td-dem');
  dem.hidden = !dangLoc.size || !hop.size;
  dem.textContent = `${hop.size} món hợp`;
  goc.querySelector('#td-khong').hidden = hop.size > 0;
  goc.classList.toggle('dang-loc', dangLoc.size > 0);
  cuon.scrollTop = 0;
  const dau = cuon.querySelector('[data-muc]:not([hidden])');
  if (dau) danhDau(dau.dataset.muc);
}

// ---------- Tìm ----------
function ganTim() {
  const o = goc.querySelector('#td-o');
  const kq = goc.querySelector('#td-kq');
  const xoa = goc.querySelector('#td-xoa');
  const huy = goc.querySelector('#td-huy');

  const moTim = () => {
    if (dongTim) return;
    goc.classList.add('dang-tim');
    huy.hidden = false;
    kq.hidden = false;
    cuon.hidden = true;
    veKetQua('');
    dongTim = moLop(() => {
      dongTim = null;
      goc.classList.remove('dang-tim');
      o.value = '';
      o.blur();
      xoa.hidden = true;
      huy.hidden = true;
      kq.hidden = true;
      cuon.hidden = false;
      cuon.scrollTop = viTriCu;
    }, { giu: true });
  };
  let viTriCu = 0;
  o.addEventListener('focus', () => {
    if (!dongTim) viTriCu = cuon.scrollTop;
    moTim();
  });
  o.addEventListener('input', () => {
    xoa.hidden = !o.value;
    veKetQua(o.value);
    kq.scrollTop = 0;
  });
  o.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); dongTim?.(); }
    if (e.key === 'Enter') o.blur();
  });
  xoa.addEventListener('click', (e) => {
    e.preventDefault();
    o.value = '';
    o.dispatchEvent(new Event('input'));
    o.focus();
  });
  huy.addEventListener('click', () => dongTim?.());
  kq.addEventListener('click', (e) => {
    const goi = e.target.closest('[data-goi]');
    if (!goi) return;
    o.value = goi.dataset.goi;
    o.dispatchEvent(new Event('input'));
  });
  // Bắt đầu cuộn kết quả thì cất bàn phím
  kq.addEventListener('touchmove', () => { if (document.activeElement === o) o.blur(); }, { passive: true });

  function veKetQua(chu) {
    const sach = chu.trim();
    if (!plain(sach)) {
      kq.innerHTML = `<h2 class="khoi-ten">Nhiều bạn tìm</h2><ul class="td-goi">${GOI_Y.map((g) => `<li><button type="button" data-goi="${g}">${hinh('tim', 20)}${g}</button></li>`).join('')}</ul>`;
      return;
    }
    const mon = findDishes({ query: sach });
    kq.innerHTML = mon.length
      ? `<p class="td-dem" role="status">${mon.length} món có “${escapeHTML(sach)}”</p><ul class="ds-mon">${mon.map(hangMon).join('')}</ul>`
      : `<div class="td-khong"><p>Không thấy món nào có “${escapeHTML(sach)}”. Thử gõ ngắn hơn, hoặc chọn một gợi ý.</p></div>
         <ul class="td-goi">${GOI_Y.slice(0, 4).map((g) => `<li><button type="button" data-goi="${g}">${hinh('tim', 20)}${g}</button></li>`).join('')}</ul>`;
  }
}
