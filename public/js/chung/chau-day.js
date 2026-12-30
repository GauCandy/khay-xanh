// Chậu inox đầy món ở quầy, dùng chung cho trang đặt cơm và trang Quản trị.
export const O_QUAY = new URL('../../img/quay', import.meta.url).pathname;
// Món có hình cả chậu trong img/quay (dựng bằng tools/mon-3d/quay.py). k: chậu thật to gấp mấy lần khung 12 x 10 cm, trùng với số trong tệp dựng.
// Món mặn còn có hình một miếng trong img/quay/le: le là khung hình miếng đó rộng mấy cm, so là mấy miếng nhảy sang khay mỗi lần lấy. Rau và canh thì cả phần sang một lượt.
export const CHAU_DAY = {
  'trung-cut-kho': { k: 1.5, le: 4, so: 5 },
  'cha-ca': { k: 2.1, le: 7.6, so: 3 },
  'xuc-xich': { k: 1.15, le: 2.9, so: 7 },
  'thit-kho': { k: 1.7, le: 4.4, so: 4 },
  'ga-ran-khay': { k: 2, le: 8.4, so: 2 },
  'trung-ran': { k: 2.2, le: 8.6, so: 3 },
  'nem-ran': { k: 1.6, le: 4.8, so: 4 },
  'suon-nuong': { k: 2.1, le: 9, so: 1 },
  'ca-kho': { k: 2.2, le: 8.4, so: 1 },
  'tom-rim': { k: 1.45, le: 4.4, so: 5 },
  'dau-nhoi': { k: 1.9, le: 5.6, so: 2 },
  'dau-ran': { k: 1.7, le: 5, so: 4 },
  'rau-muong': { k: 1.5 }, 'bap-cai': { k: 1.5 }, 'gia-do': { k: 1.5 },
  'ngo-xao': { k: 1.5 }, 'dau-co-ve': { k: 1.5 }, 'dua-gop': { k: 1.5 },
  'canh-trung': { k: 1.7 }, 'canh-bap-cai': { k: 1.7 }, 'com-trang': { k: 2 },
};
export const coChauDay = (ten) => Object.hasOwn(CHAU_DAY, ten);

// Món tự tải hình lên chỉ có hình một phần: bày vài phần gối lên nhau cho đầy chậu. Mỗi dòng: trái, trên (phần trăm), xoay (độ)
const CHO_PHAN = [[31, 33, -12], [68, 31, 158], [50, 41, 40], [30, 57, 200], [70, 56, -24], [49, 63, 8]];
/** ten là tên hình của món, duong là đường dẫn hình một phần. */
export const chauDay = (ten, duong) => (coChauDay(ten) ? `<img class="day" src="${O_QUAY}/${ten}.webp" width="760" height="633" alt="" loading="lazy" decoding="async">`
  : `<span class="xep">${CHO_PHAN.map(([x, y, g]) => `<img src="${duong}" alt="" loading="lazy" style="left:${x}%;top:${y}%;rotate:${g}deg">`).join('')}</span>`);
