// Điều hướng theo hash. Mỗi mục lịch sử mang số thứ tự i để biết đang đi tới hay lùi.
// Tờ đáy và ô tìm món cũng là một mục lịch sử, nên nút Back của máy đóng chúng trước.
import { DISH_BY_ID, CATEGORIES, getOrder } from '../../js/store.js';

let viTri = 0;
let duongCu = '';
let khiDoi = () => {};
let saukhiLui = null;
const lop = []; // các lớp đang mở: { i, dong }

/** Đọc địa chỉ thành tên màn. Địa chỉ sai trả về { chuyen } để đưa người dùng về chỗ gần nhất. */
export function docTuyen(hash = location.hash) {
  let phan = [];
  try {
    phan = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  } catch { /* địa chỉ hỏng: coi như trang đầu */ }
  const [dau, id] = phan;
  switch (dau) {
    case undefined: return { man: 'hom-nay' };
    case 'thuc-don': return { man: 'thuc-don', cat: CATEGORIES.some((c) => c.id === id) ? id : null };
    case 'mon': return DISH_BY_ID.has(id) ? { man: 'mon', id } : { chuyen: '#/thuc-don' };
    case 'khay': return { man: 'khay' };
    case 'dat': return { man: 'dat' };
    case 'don':
      if (!id) return { man: 'don' };
      return getOrder(id) ? { man: 'chi-tiet-don', id } : { chuyen: '#/don' };
    default: return { chuyen: '#/' };
  }
}

function bao(kieu) {
  duongCu = location.hash;
  const tuyen = docTuyen();
  if (tuyen.chuyen) return thay(tuyen.chuyen);
  return khiDoi(tuyen, kieu);
}

export function batDau(fn) {
  khiDoi = fn;
  viTri = history.state?.i ?? 0;
  if (history.state?.i == null) history.replaceState({ i: viTri }, '');
  addEventListener('popstate', () => {
    let kieu = 'toi';
    if (history.state?.i == null) {
      // Đổi bằng liên kết #/... : mục mới chưa có số thứ tự
      viTri += 1;
      history.replaceState({ i: viTri }, '');
      dongLop((l) => !l.giu);
    } else {
      if (history.state.i < viTri) kieu = 'lui';
      viTri = history.state.i;
      dongLop((l) => l.i > viTri);
    }
    if (saukhiLui) {
      const viec = saukhiLui;
      saukhiLui = null;
      viec();
      return;
    }
    if (location.hash !== duongCu) bao(kieu);
  });
  bao('dau');
}

export function di(hash) {
  if (hash === location.hash) return;
  viTri += 1;
  history.pushState({ i: viTri }, '', hash);
  dongLop((l) => !l.giu);
  bao('toi');
}

export function thay(hash, kieu = 'thay') {
  history.replaceState({ i: viTri }, '', hash);
  bao(kieu);
}

/** Nút lùi trong ứng dụng: lùi đúng một bước, hoặc về màn cha nếu mở thẳng từ liên kết. */
export function quayLai(manCha) {
  if (viTri > 0) history.back();
  else thay(manCha, 'lui');
}

/** Đặt món xong: bỏ màn đặt món khỏi lịch sử, để lùi từ đơn mới sẽ về danh sách đơn. */
export function vaoDonMoi(id) {
  const xong = () => {
    history.replaceState({ i: viTri }, '', '#/don');
    di(`#/don/${id}`);
  };
  if (viTri > 0) {
    saukhiLui = xong;
    history.back();
  } else xong();
}

/**
 * Mở một lớp phủ gắn với lịch sử. dong() chỉ lo phần hình.
 * giu: lớp vẫn còn khi đi sâu hơn (ô tìm món), để lùi lại thấy đúng kết quả cũ.
 */
export function moLop(dong, { giu = false } = {}) {
  viTri += 1;
  history.pushState({ i: viTri }, '');
  const l = { i: viTri, dong, giu };
  lop.push(l);
  return () => { if (lop.includes(l)) history.back(); };
}

function dongLop(dieuKien) {
  for (let k = lop.length - 1; k >= 0; k -= 1) {
    if (dieuKien(lop[k])) lop.splice(k, 1)[0].dong();
  }
}
