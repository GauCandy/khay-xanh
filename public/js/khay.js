// Vẽ khay inox 5 ngăn từ các dòng món trong khay.
import { DISH_BY_ID } from './menu.js';

const NGAN = ['nho-1', 'nho-2', 'tron', 'lon', 'vua'];

// Mỗi loại món ưu tiên một ngăn, giống cách cô căn tin xếp khay.
const UU_TIEN = {
  chinh: ['lon', 'vua', 'nho-1', 'nho-2', 'tron'],
  nuoc: ['tron', 'nho-2', 'nho-1', 'vua', 'lon'],
  phu: ['nho-1', 'nho-2', 'vua', 'tron', 'lon'],
};
const LOAI = { com: 'chinh', soi: 'chinh', chay: 'chinh', 'banh-mi': 'chinh', uong: 'nuoc' };

/** Xếp dòng món vào ngăn theo thứ tự thêm, món cũ không bị đổi chỗ khi thêm món mới. */
export function xepKhay(lines) {
  const trong = new Set(NGAN);
  const ngan = new Map();
  let du = 0;
  for (const line of lines) {
    const dish = DISH_BY_ID.get(line.dishId);
    if (!dish) continue;
    const cho = UU_TIEN[LOAI[dish.cat] ?? 'phu'].find((n) => trong.has(n));
    if (!cho) {
      du += line.qty;
      continue;
    }
    trong.delete(cho);
    ngan.set(cho, { line, dish });
  }
  return { ngan, du };
}

/**
 * Trả về HTML của khay. Bọc trong phần tử có chiều rộng cụ thể.
 * @param {Array} lines   dòng món trong khay
 * @param {object} opts   gon: bản thu nhỏ; vuaDat: key của dòng vừa thêm (chạy hiệu ứng đặt món)
 */
export function khayHTML(lines, { gon = false, vuaDat = null } = {}) {
  const { ngan, du } = xepKhay(lines);
  const o = NGAN.map((ten) => {
    const mon = ngan.get(ten);
    if (!mon) return `<div class="khay-ngan" data-ngan="${ten}"></div>`;
    const so = mon.line.qty > 1 ? `<span class="khay-so">${mon.line.qty}</span>` : '';
    return `<div class="khay-ngan" data-ngan="${ten}" data-key="${mon.line.key}">
      <div class="khay-mon${mon.line.key === vuaDat ? ' vua-dat' : ''}"><img src="../${gon ? mon.dish.imageNho : mon.dish.image}" alt="" decoding="async"></div>${so}</div>`;
  }).join('');
  return `<div class="khay-khung"><div class="khay${gon ? ' gon' : ''}" aria-hidden="true" data-du="${du}">${o}</div></div>`;
}

/** Ngăn mà món này sẽ rơi vào, dùng làm đích cho hiệu ứng bay. */
export function nganCua(root, key) {
  return root?.querySelector(`.khay-ngan[data-key="${CSS.escape(key)}"]`) ?? root?.querySelector('.khay') ?? null;
}
