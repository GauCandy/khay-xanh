// Mọi thao tác làm đổi khay đi qua đây: thêm (kèm đường bay), bớt, bỏ món, hoàn tác.
import {
  DISH_BY_ID, addLine, setQty, removeLine, restoreLine, getState, subscribe,
  itemCount, totals, money, reorder,
} from '../js/store.js';
import { chupNguon, bayVao } from './khay-hinh.js';

const vungBao = document.getElementById('thong-bao');
let hen;
/** Đọc cho trình đọc màn hình. */
export function noi(cau) {
  clearTimeout(hen);
  vungBao.textContent = '';
  hen = setTimeout(() => { vungBao.textContent = cau; }, 60);
}
export const tenMon = (dishId) => DISH_BY_ID.get(dishId)?.name ?? '';
const tomTat = () => (itemCount() ? `Khay có ${itemCount()} phần, tổng ${money(totals().total)}.` : 'Khay đang trống.');

/** Thêm món. luaChon như addLine; anh: thẻ <img> nơi món bắt đầu bay (hoặc kết quả chupNguon). */
export function them(luaChon, anh = null, cho = 0) {
  const nguon = anh instanceof Element ? chupNguon(anh) : anh;
  const cu = new Set(getState().lines.map((l) => l.key));
  const key = addLine(luaChon);
  if (!key) return null;
  boHoanTac();
  bayVao(key, nguon, { moi: !cu.has(key), cho });
  noi(`Đã thêm ${tenMon(luaChon.dishId)}. ${tomTat()}`);
  return key;
}

/** Đổi số lượng một dòng; về 0 thì bỏ món và cho hoàn tác. */
export function doiSo(key, so) {
  if (so <= 0) return bo(key);
  setQty(key, so);
  noi(`${tenMon(getState().lines.find((l) => l.key === key)?.dishId)}: ${so} phần. ${tomTat()}`);
}

/** Bớt một phần của món ở danh sách: bớt ở dòng thêm sau cùng. */
export function botMon(dishId) {
  const dong = getState().lines.findLast((l) => l.dishId === dishId);
  if (dong) doiSo(dong.key, dong.qty - 1);
}

/** Xếp lại đơn cũ. Trả về số phần đã thêm. */
export function xepLai(orderId, timAnh) {
  const cu = new Set(getState().lines.map((l) => l.key));
  const don = getState().orders.find((o) => o.id === orderId);
  const nguon = don?.lines.map((l) => [l.key, chupNguon(timAnh?.(l))]) ?? [];
  const so = reorder(orderId);
  boHoanTac();
  nguon.forEach(([key, n], i) => bayVao(key, n, { moi: !cu.has(key), cho: i * 90 }));
  if (so) noi(`Đã xếp lại ${so} phần vào khay. ${tomTat()}`);
  return so;
}

// ---------- Bỏ món và hoàn tác ----------
let vuaBo = null;
let henBo;
const ngheBo = new Set();
export const xemHoanTac = (fn) => ngheBo.add(fn);
const baoBo = () => { for (const fn of ngheBo) fn(vuaBo); };

export function bo(key) {
  vuaBo = removeLine(key);
  if (!vuaBo) return;
  baoBo();
  giuHoanTac(false);
  noi(`Đã bỏ ${tenMon(vuaBo.line.dishId)}. Bấm Hoàn tác để lấy lại. ${tomTat()}`);
}
export function hoanTac() {
  if (!vuaBo) return null;
  const { line } = vuaBo;
  restoreLine(vuaBo);
  boHoanTac();
  noi(`Đã lấy lại ${tenMon(line.dishId)}. ${tomTat()}`);
  return line.key;
}
export function boHoanTac() {
  clearTimeout(henBo);
  if (!vuaBo) return;
  vuaBo = null;
  baoBo();
}
/** Đang trỏ hoặc đang focus vào thanh hoàn tác thì chưa ẩn. */
export function giuHoanTac(giu) {
  clearTimeout(henBo);
  if (!giu && vuaBo) henBo = setTimeout(boHoanTac, 10000);
}
subscribe((_, { type }) => { if (type === 'order' || type === 'sync') boHoanTac(); });
