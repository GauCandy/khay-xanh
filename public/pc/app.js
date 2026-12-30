// Khởi động bản máy tính và chuyển trang theo địa chỉ:
//   #/ thực đơn   #/mon/<id> hộp chi tiết món   #/dat đặt món   #/don, #/don/<id> đơn của tôi
import { DISH_BY_ID, PLACES, getPlace, getState, setPlace, subscribe } from '../js/store.js';
import { bt } from './bieu-tuong.js';
import { khoiDongThucDon, vaoThucDon, xoaTim } from './thuc-don.js';
import { khoiDongCot, datVaiCot } from './cot-khay.js';
import { khoiDongHop, moHop, dongHop } from './hop-mon.js';
import { khoiDongDat, vaoTrangDat } from './dat-mon.js';
import { khoiDongDon, vaoTrangDon, roiTrangDon } from './don-hang.js';
import { noi } from './viec-khay.js';

const $ = (id) => document.getElementById(id);
const TEN = document.title;
const TRANG = {
  'thuc-don': { o: $('v-thuc-don'), ten: TEN, vao: vaoThucDon },
  dat: { o: $('v-dat'), ten: 'Đặt món, Khay Xanh', vao: vaoTrangDat },
  don: { o: $('v-don'), ten: 'Đơn của tôi, Khay Xanh', vao: vaoTrangDon, roi: roiTrangDon },
};

let nen = null;            // trang đang hiện phía sau hộp chi tiết món
let duongNen = '#/';       // địa chỉ của trang đó
let hopTuTrang = false;    // hộp được mở từ trong trang (thì đóng = quay lại) hay mở thẳng từ liên kết
const viTri = {};          // vị trí cuộn của từng trang

function docDuong() {
  const [trang, id = ''] = location.hash.replace(/^#\/?/, '').split('/');
  if (trang === 'mon' && DISH_BY_ID.has(id)) return { trang, id };
  if (trang === 'dat' || trang === 'don') return { trang, id };
  return { trang: 'thuc-don', id: '' };
}

function doiNen(ten, id, laDau) {
  const cu = nen;
  if (cu && cu !== ten) {
    viTri[cu] = scrollY;
    TRANG[cu].roi?.();
  }
  nen = ten;
  document.body.dataset.trang = ten;
  for (const [k, t] of Object.entries(TRANG)) t.o.hidden = k !== ten;
  document.title = TRANG[ten].ten;
  if (cu !== ten) datVaiCot(ten === 'dat');
  TRANG[ten].vao?.(id);
  if (laDau || cu === ten) return;
  // Đang gõ ở ô tìm mà nhảy về thực đơn thì giữ con trỏ ở ô tìm.
  const dangGo = document.activeElement === $('tim');
  scrollTo(0, ten === 'thuc-don' && !dangGo ? viTri[ten] ?? 0 : 0);
  if (!dangGo) TRANG[ten].o.querySelector('h1').focus({ preventScroll: true });
}

function doiTrang(laDau = false) {
  const { trang, id } = docDuong();
  if (trang === 'mon') {
    if (!nen) doiNen('thuc-don', '', true);
    hopTuTrang = !laDau;
    document.title = `${DISH_BY_ID.get(id).name}, Khay Xanh`;
    moHop(id);
    return;
  }
  duongNen = location.hash || '#/';
  dongHop();
  if (trang === nen && trang !== 'don') { document.title = TRANG[trang].ten; return; }
  doiNen(trang, id, laDau);
}

// Người dùng tự đóng hộp: trả địa chỉ về trang phía sau.
function khiDongHop() {
  if (docDuong().trang !== 'mon') return;
  if (hopTuTrang) history.back();
  else {
    history.replaceState(null, '', duongNen);
    doiTrang();
  }
}

// ---------- Nơi nhận trên thanh đầu trang ----------
function khoiDongNoi() {
  const nut = $('nut-noi');
  const ds = $('ds-noi');
  const ve = () => {
    const { placeId } = getState();
    $('ten-noi').textContent = getPlace().name;
    ds.innerHTML = `<p>Giao tới đâu trong trường?</p><ul>${PLACES.map((p) => `
      <li><button type="button" data-noi="${p.id}"${p.id === placeId ? ' aria-current="true"' : ''}>
        <span>${p.name}<small>${p.hint}</small></span>${p.id === placeId ? bt('dau') : ''}</button></li>`).join('')}</ul>`;
  };
  ve();
  subscribe((_, { type }) => { if (type === 'setting' || type === 'sync') ve(); });
  ds.addEventListener('beforetoggle', (e) => {
    if (e.newState !== 'open') return;
    const o = nut.getBoundingClientRect();
    ds.style.left = `${o.left}px`;
    ds.style.top = `${o.bottom + 8}px`;
  });
  ds.addEventListener('toggle', (e) => {
    if (e.newState === 'open') ds.querySelector('[aria-current]')?.focus();
  });
  ds.addEventListener('click', (e) => {
    const chon = e.target.closest('[data-noi]');
    if (!chon) return;
    setPlace(chon.dataset.noi);
    ds.hidePopover();
    nut.focus();
    noi(`Giao tới ${getPlace().name}.`);
  });
}

// ---------- Khởi động ----------
history.scrollRestoration = 'manual';
khoiDongNoi();
khoiDongCot();
khoiDongThucDon({ veThucDon: () => { if (nen !== 'thuc-don') location.hash = '#/'; } });
khoiDongHop({ khiDong: khiDongHop });
khoiDongDat();
khoiDongDon();
document.querySelector('.hieu').addEventListener('click', () => { xoaTim(); scrollTo(0, 0); viTri['thuc-don'] = 0; });
document.querySelector('.bo-qua').addEventListener('click', (e) => {
  e.preventDefault();
  $('noi-dung').focus();
});
addEventListener('hashchange', () => doiTrang());
doiTrang(true);
