// Trạng thái dùng chung: khay, nơi nhận, đơn hàng. Lưu trong localStorage nên
// chuyển qua lại giữa bản máy tính và bản điện thoại không mất khay.
import {
  DISHES, DISH_BY_ID, STALLS, PLACES, SLOTS, PROMOS, PAYMENTS,
  DELIVERY_FEE, FREE_DELIVERY_FROM,
} from './menu.js';

const KEY = 'khay-xanh:v1';
const MAX_QTY = 20;
const listeners = new Set();

const EMPTY = { lines: [], placeId: 'thu-vien', slotId: 'ngay', contact: { name: '', phone: '' }, paymentId: 'tien-mat', orders: [] };

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || typeof saved !== 'object') return structuredClone(EMPTY);
    const state = { ...structuredClone(EMPTY), ...saved };
    state.lines = (Array.isArray(saved.lines) ? saved.lines : []).filter((l) => l && DISH_BY_ID.has(l.dishId) && l.qty > 0);
    state.orders = (Array.isArray(saved.orders) ? saved.orders : []).filter((o) => o && Array.isArray(o.lines));
    if (!PLACES.some((p) => p.id === state.placeId)) state.placeId = EMPTY.placeId;
    if (!PAYMENTS.some((p) => p.id === state.paymentId)) state.paymentId = EMPTY.paymentId;
    if (state.slotId !== 'ngay' && !SLOTS.some((s) => s.id === state.slotId)) state.slotId = 'ngay';
    state.contact = { ...EMPTY.contact, ...saved.contact };
    return state;
  } catch {
    return structuredClone(EMPTY);
  }
}

let state = load();

function commit(change, detail = {}) {
  state = { ...state, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // hết chỗ lưu hoặc trình duyệt chặn: vẫn chạy được trong phiên này
  }
  for (const fn of listeners) fn(state, detail);
}

addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  state = load();
  for (const fn of listeners) fn(state, { type: 'sync' });
});

export const getState = () => state;
/** fn(state, detail). detail.type: 'add' | 'qty' | 'remove' | 'restore' | 'clear' | 'order' | 'received' | 'setting' | 'sync' */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---------- Định dạng ----------
const nf = new Intl.NumberFormat('vi-VN');
export const money = (n) => `${nf.format(n)}đ`;
export const count = (n) => nf.format(n);
export const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Khay ----------
/** Một lựa chọn món: { dishId, sizeId, extraIds, note }. Cùng lựa chọn thì gộp một dòng. */
function lineKey({ dishId, sizeId, extraIds, note }) {
  return [dishId, sizeId ?? '', [...extraIds].sort().join('+'), note.trim().toLowerCase()].join('|');
}

export function unitPrice({ dishId, sizeId, extraIds = [] }) {
  const dish = DISH_BY_ID.get(dishId);
  if (!dish) return 0;
  const size = dish.sizes.find((s) => s.id === sizeId);
  const extras = dish.extras.filter((e) => extraIds.includes(e.id));
  return dish.price + (size?.add ?? 0) + extras.reduce((sum, e) => sum + e.price, 0);
}
export const linePrice = (line) => unitPrice(line) * line.qty;

/** Mô tả lựa chọn để hiện dưới tên món, ví dụ "Phần lớn, thêm Trứng ốp la". */
export function lineOptions(line) {
  const dish = DISH_BY_ID.get(line.dishId);
  if (!dish) return '';
  const parts = [];
  const size = dish.sizes.find((s) => s.id === line.sizeId);
  if (size) parts.push(size.name);
  const extras = dish.extras.filter((e) => line.extraIds.includes(e.id)).map((e) => e.name.replace(/^Thêm /, '').toLowerCase());
  if (extras.length) parts.push(`thêm ${extras.join(', ')}`);
  return parts.join(', ');
}

/** Thêm món vào khay, trả về key của dòng. */
export function addLine({ dishId, sizeId, extraIds = [], note = '', qty = 1 }) {
  const dish = DISH_BY_ID.get(dishId);
  if (!dish) return null;
  const line = { dishId, sizeId: sizeId ?? dish.sizes[0]?.id ?? null, extraIds: [...extraIds], note: note.trim() };
  line.key = lineKey(line);
  const found = state.lines.find((l) => l.key === line.key);
  const lines = found
    ? state.lines.map((l) => (l === found ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l))
    : [...state.lines, { ...line, qty: Math.min(MAX_QTY, qty) }];
  commit({ lines }, { type: 'add', key: line.key, dishId });
  return line.key;
}

export function setQty(key, qty) {
  if (qty <= 0) return removeLine(key);
  commit({ lines: state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l)) }, { type: 'qty', key });
  return null;
}

/** Xoá dòng, trả về { line, index } để hoàn tác bằng restoreLine. */
export function removeLine(key) {
  const index = state.lines.findIndex((l) => l.key === key);
  if (index < 0) return null;
  const line = state.lines[index];
  commit({ lines: state.lines.filter((l) => l.key !== key) }, { type: 'remove', key });
  return { line, index };
}

export function restoreLine({ line, index }) {
  if (state.lines.some((l) => l.key === line.key)) return;
  const lines = [...state.lines];
  lines.splice(Math.min(index, lines.length), 0, line);
  commit({ lines }, { type: 'restore', key: line.key });
}

export const clearLines = () => commit({ lines: [] }, { type: 'clear' });
export const itemCount = (lines = state.lines) => lines.reduce((n, l) => n + l.qty, 0);
export const qtyOfDish = (dishId) => state.lines.filter((l) => l.dishId === dishId).reduce((n, l) => n + l.qty, 0);

// ---------- Tính tiền ----------
/** promoError: null | 'unknown' | 'min' */
export function totals(lines = state.lines, promoCode = '') {
  const subtotal = lines.reduce((sum, l) => sum + linePrice(l), 0);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const code = promoCode.trim().toUpperCase();
  const promo = code ? PROMOS[code] : null;
  let discount = 0;
  let promoError = null;
  if (code && !promo) promoError = 'unknown';
  else if (promo && subtotal < promo.min) promoError = 'min';
  else if (promo) discount = Math.min(promo.off, subtotal);
  return {
    subtotal, delivery, discount, promo, promoError,
    total: subtotal + delivery - discount,
    toFreeDelivery: Math.max(0, FREE_DELIVERY_FROM - subtotal),
  };
}

// ---------- Nơi nhận, giờ nhận ----------
export const getPlace = (id = state.placeId) => PLACES.find((p) => p.id === id) ?? PLACES[0];
export const setPlace = (placeId) => commit({ placeId }, { type: 'setting' });
export const setSlot = (slotId) => commit({ slotId }, { type: 'setting' });
export const setPayment = (paymentId) => commit({ paymentId }, { type: 'setting' });
export const setContact = (contact) => commit({ contact: { ...state.contact, ...contact } }, { type: 'setting' });

const minutesOf = (time) => time.split(':').reduce((h, m) => h * 60 + Number(m), 0);
const nowMinutes = (now) => now.getHours() * 60 + now.getMinutes();

/** Giờ nhận còn đặt được, sắp theo giờ gần nhất; giờ đã qua chuyển sang ngày mai. Cần đặt trước 15 phút. */
export function upcomingSlots(now = new Date()) {
  const current = nowMinutes(now);
  const withDay = SLOTS.map((s) => {
    const left = minutesOf(s.time) - current;
    const today = left >= 15;
    return { ...s, today, day: today ? 'Hôm nay' : 'Ngày mai', minutesLeft: today ? left : left + 1440 };
  });
  return withDay.sort((a, b) => a.minutesLeft - b.minutesLeft);
}

/** Thời gian giao ngay (phút) theo món lâu nhất trong khay cộng quãng đường. */
export function etaMinutes(lines = state.lines) {
  const cook = Math.max(5, ...lines.map((l) => DISH_BY_ID.get(l.dishId)?.minutes ?? 0));
  return { from: cook + 5, to: cook + 10 };
}

export function slotLabel(slotId = state.slotId, lines = state.lines, now = new Date()) {
  if (slotId === 'ngay') {
    const { from, to } = etaMinutes(lines);
    return `Giao ngay, khoảng ${from} đến ${to} phút`;
  }
  const slot = upcomingSlots(now).find((s) => s.id === slotId);
  return slot ? `${slot.time} ${slot.day.toLowerCase()}, ${slot.label.toLowerCase()}` : '';
}

/** Buổi trong ngày và nhóm món hợp buổi đó. */
export function daypart(now = new Date()) {
  const h = now.getHours();
  if (h >= 5 && h < 10) return { id: 'sang', title: 'Sáng nay ăn gì?', cats: ['banh-mi', 'soi', 'uong'] };
  if (h >= 10 && h < 14) return { id: 'trua', title: 'Trưa nay ăn gì?', cats: ['com', 'soi', 'chay'] };
  if (h >= 14 && h < 17) return { id: 'chieu', title: 'Chiều nay ăn gì?', cats: ['an-vat', 'uong', 'trang-mieng'] };
  return { id: 'toi', title: 'Tối nay ăn gì?', cats: ['soi', 'com', 'an-vat'] };
}

// ---------- Tìm và lọc ----------
export const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
/** " bun bo hue": mỗi từ có dấu cách phía trước, để "bo" khớp đầu từ chứ không khớp giữa từ. */
const words = (s) => ` ${plain(s).replace(/[^a-z0-9]+/g, ' ').trim()}`;
const INDEX = DISHES.map((d) => ({ dish: d, name: words(d.name), all: words(`${d.name} ${d.desc}`), stall: words(STALLS[d.stall].name) }));

/** Lọc món. query không cần gõ dấu; budget: giá tối đa; tag; cat. Khớp tên xếp trước khớp mô tả. */
export function findDishes({ query = '', budget = Infinity, tag = null, cat = null } = {}) {
  const q = words(query);
  const parts = q.split(' ').filter(Boolean).map((w) => ` ${w}`);
  return INDEX
    .filter(({ dish, all, stall }) => dish.price <= budget && (!tag || dish.tags.includes(tag)) && (!cat || dish.cat === cat) 
      && (parts.every((w) => all.includes(w)) || (q.length > 3 && stall.includes(q))))
    .map((x) => ({ dish: x.dish, score: parts.length && parts.every((w) => x.name.includes(w)) ? 1 : 0 }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.dish);
}

export const bestSellers = (n = 6, cats = null) => DISHES
  .filter((d) => !cats || cats.includes(d.cat))
  .sort((a, b) => b.sold - a.sold)
  .slice(0, n);

/** Gợi ý một bữa (món chính + nước hoặc tráng miệng) vừa số tiền, ưu tiên món bán chạy hợp buổi. */
export function comboFor(budget, now = new Date()) {
  const { cats } = daypart(now);
  const mains = DISHES.filter((d) => ['com', 'soi', 'banh-mi', 'chay', 'an-vat'].includes(d.cat) && d.price <= budget);
  if (!mains.length) return [];
  const main = mains.sort((a, b) => (cats.includes(b.cat) - cats.includes(a.cat)) || b.price - a.price || b.sold - a.sold);
  for (const m of main) {
    const side = DISHES.filter((d) => ['uong', 'trang-mieng'].includes(d.cat) && d.price <= budget - m.price).sort((a, b) => b.price - a.price || b.sold - a.sold)[0];
    if (side) return [m, side];
  }
  return [main[0]];
}

// ---------- Đơn hàng ----------
export const STAGES = [
  { id: 'nhan', name: 'Quầy đã nhận đơn', at: 0 },
  { id: 'nau', name: 'Đang nấu', at: 12 },
  { id: 'giao', name: 'Đang mang tới', at: 32 },
  { id: 'toi', name: 'Đã tới điểm nhận', at: 55 },
];

/** Bản demo: trạng thái tự chuyển theo số giây từ lúc đặt. Trả về chỉ số trong STAGES. */
export function orderStage(order, now = Date.now()) {
  if (order.receivedAt) return STAGES.length - 1;
  const seconds = (now - order.createdAt) / 1000;
  return STAGES.reduce((i, s, k) => (seconds >= s.at ? k : i), 0);
}
export const isActive = (order) => !order.receivedAt;

/** Trả về { errors } nếu thiếu thông tin, ngược lại { order }. */
export function placeOrder({ name, phone, note = '', promoCode = '' }) {
  const errors = {};
  const cleanPhone = phone.replace(/[\s.-]/g, '');
  if (!name.trim()) errors.name = 'Nhập tên để người giao gọi đúng bạn.';
  if (!cleanPhone) errors.phone = 'Nhập số điện thoại để người giao liên lạc.';
  else if (!/^(0|\+84)\d{9}$/.test(cleanPhone)) errors.phone = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.';
  if (!state.lines.length) errors.lines = 'Khay đang trống. Chọn ít nhất một món.';
  if (Object.keys(errors).length) return { errors };

  const sum = totals(state.lines, promoCode);
  const createdAt = Date.now();
  const order = {
    id: `KX${String(createdAt).slice(-6)}`,
    pin: String(1000 + (createdAt % 9000)),
    createdAt,
    receivedAt: null,
    lines: state.lines,
    placeId: state.placeId,
    slotText: slotLabel(),
    paymentId: state.paymentId,
    contact: { name: name.trim(), phone: cleanPhone },
    note: note.trim(),
    subtotal: sum.subtotal, delivery: sum.delivery, discount: sum.discount, total: sum.total,
  };
  commit({ orders: [order, ...state.orders], lines: [], contact: order.contact, slotId: 'ngay' }, { type: 'order', id: order.id });
  return { order };
}

export const getOrder = (id) => state.orders.find((o) => o.id === id) ?? null;
export const markReceived = (id) => commit(
  { orders: state.orders.map((o) => (o.id === id ? { ...o, receivedAt: Date.now() } : o)) },
  { type: 'received', id },
);

/** Xếp lại món của đơn cũ vào khay. Trả về số món đã thêm. */
export function reorder(id) {
  const order = getOrder(id);
  if (!order) return 0;
  let added = 0;
  for (const line of order.lines) if (addLine(line)) added += line.qty;
  return added;
}

export { DISHES, DISH_BY_ID, STALLS, PLACES, SLOTS, PROMOS, PAYMENTS, DELIVERY_FEE, FREE_DELIVERY_FROM, MAX_QTY };
export { CATEGORIES } from './menu.js';
