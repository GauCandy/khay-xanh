// Khay ở thanh dưới và việc đưa món vào khay (kèm hiệu ứng bay).
import { addLine, getState, subscribe, setQty, removeLine, restoreLine, totals, itemCount, money, DISH_BY_ID, MAX_QTY } from '../../js/store.js';
import { khayHTML, xepKhay } from '../../js/khay.js';
import { hinh } from './bieu-tuong.js';
import { bay, giamChuyenDong } from './bay.js';
import { bao, doc } from './thong-bao.js';

// Khoá của một dòng có cả ghi chú người dùng gõ. Không đưa thẳng vào HTML:
// đổi sang mã ngắn d0, d1... rồi tra ngược khi cần.
const maTheoKhoa = new Map();
const khoaTheoMa = new Map();
export function maDong(key) {
  if (!maTheoKhoa.has(key)) {
    const ma = `d${maTheoKhoa.size}`;
    maTheoKhoa.set(key, ma);
    khoaTheoMa.set(ma, key);
  }
  return maTheoKhoa.get(key);
}
export const dongTheoMa = (ma) => getState().lines.find((l) => l.key === khoaTheoMa.get(ma)) ?? null;

/** Vẽ khay với mã dòng an toàn. */
export const veKhay = (lines, { vuaDat = null, ...tuyChon } = {}) => khayHTML(
  lines.map((l) => ({ ...l, key: maDong(l.key) })),
  { ...tuyChon, vuaDat: vuaDat && maDong(vuaDat) },
);

// ---------- Thanh dưới ----------
const MUC = [
  { man: 'hom-nay', href: '#/', ten: 'Hôm nay' },
  { man: 'thuc-don', href: '#/thuc-don', ten: 'Thực đơn' },
  { man: 'khay', href: '#/khay', ten: 'Khay' },
  { man: 'don', href: '#/don', ten: 'Đơn của tôi' },
];
const dangBay = new Set(); // khoá các dòng mới đang trên đường tới khay
let hoanVe = false; // món sắp bay tới: chờ tới nơi mới vẽ lại khay nhỏ

export function dungThanhTab() {
  document.getElementById('thanh-tab').innerHTML = MUC.map((m) => (m.man === 'khay'
    ? `<a class="tab tab-khay" data-tab="khay" href="${m.href}"><span class="tab-khay-hinh" id="khay-nho"></span><span class="tab-ten" id="khay-tien">Khay</span></a>`
    : `<a class="tab" data-tab="${m.man}" href="${m.href}">${hinh(m.man)}<span class="tab-ten">${m.ten}</span></a>`)).join('');
  veKhayNho();
  subscribe((_, { type, key }) => {
    if (!hoanVe) veKhayNho(type === 'restore' ? key : null);
  });
}

let tienKhay = '';
/** Nhãn của tab Khay: số tiền đang có. Ở màn Khay thì tổng tiền đã nằm ngay phía trên nên ghi lại "Khay". */
export function veTenTab() {
  document.getElementById('khay-tien').textContent = (document.getElementById('may').dataset.man !== 'khay' && tienKhay) || 'Khay';
}

function veKhayNho(vuaDat = null) {
  const lines = getState().lines.filter((l) => !dangBay.has(l.key));
  document.getElementById('khay-nho').innerHTML = veKhay(lines, { gon: true, vuaDat });
  const { subtotal } = totals(lines);
  tienKhay = lines.length ? money(subtotal) : '';
  veTenTab();
  const nut = document.querySelector('.tab-khay');
  nut.classList.toggle('co-mon', lines.length > 0);
  nut.setAttribute('aria-label', lines.length ? `Khay, ${itemCount(lines)} món, ${money(subtotal)}` : 'Khay, đang trống');
}

/** Ngăn của khay nhỏ mà dòng này sẽ rơi vào. */
function nganDich(key) {
  const goc = document.getElementById('khay-nho');
  const { ngan } = xepKhay(getState().lines);
  const ten = [...ngan].find(([, o]) => o.line.key === key)?.[0];
  return goc.querySelector(ten ? `[data-ngan="${ten}"]` : '.khay');
}

// ---------- Đưa món vào khay ----------
/**
 * Thêm một lựa chọn vào khay. tu: ảnh đang hiện hoặc khung ảnh đã đo trước, để ảnh bay từ đó.
 * Trả về lời hứa hoàn tất khi món đã nằm trong khay.
 */
export async function xepVaoKhay(chon, tu = null, tre = 0) {
  const dish = DISH_BY_ID.get(chon.dishId);
  const khung = tu instanceof Element ? tu.getBoundingClientRect() : tu;
  const coBay = khung && khung.width > 0 && !giamChuyenDong();
  const truoc = new Set(getState().lines.map((l) => l.key));
  hoanVe = coBay;
  const key = addLine(chon);
  hoanVe = false;
  if (!key) return null;
  doc(`Đã thêm ${dish.name} vào khay. Khay có ${itemCount()} món, ${money(totals().subtotal)}.`);
  if (coBay) {
    if (!truoc.has(key)) dangBay.add(key);
    // Dùng lại đúng ảnh đang hiện để không phải chờ tải lúc bay.
    const src = tu instanceof Element ? tu.currentSrc || tu.src : `../${dish.imageLon}`;
    await bay(src, khung, nganDich(key).getBoundingClientRect(), tre);
    dangBay.delete(key);
  }
  veKhayNho(key);
  return key;
}

/** Dòng thêm gần nhất của một món (món có thể có nhiều dòng do khác cỡ, khác món kèm). */
const dongCuoi = (dishId) => getState().lines.findLast((l) => l.dishId === dishId);

/** Nút + trên thẻ món: chưa có thì thêm phần mặc định, có rồi thì tăng số. */
export function themNhanh(dishId, anh) {
  const dong = dongCuoi(dishId);
  if (dong) tangDong(dong);
  else xepVaoKhay({ dishId }, anh);
}
export function botNhanh(dishId) {
  const dong = dongCuoi(dishId);
  if (dong) giamDong(dong);
}

export function tangDong(dong) {
  if (dong.qty >= MAX_QTY) {
    bao(`Mỗi món đặt tối đa ${MAX_QTY} phần.`);
    return;
  }
  setQty(dong.key, dong.qty + 1);
  docSoLuong(dong, dong.qty + 1);
}
export function giamDong(dong) {
  if (dong.qty <= 1) {
    boDong(dong);
    return;
  }
  setQty(dong.key, dong.qty - 1);
  docSoLuong(dong, dong.qty - 1);
}
const docSoLuong = (dong, so) => doc(`${DISH_BY_ID.get(dong.dishId).name}: ${so} phần. Khay ${money(totals().subtotal)}.`);

/** Bỏ một dòng và cho hoàn tác. */
export function boDong(dong, khiHoanTac) {
  const daBo = removeLine(dong.key);
  if (!daBo) return;
  bao(`Đã bỏ ${DISH_BY_ID.get(dong.dishId).name}`, {
    nut: 'Hoàn tác',
    khiBam() {
      restoreLine(daBo);
      khiHoanTac?.(daBo.line);
    },
  });
}
