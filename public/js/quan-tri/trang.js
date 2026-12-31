// Khung trang Quản trị: cột mục bên trái và nơi mở từng mục. Địa chỉ dạng #/don?tu=2026-12-01&trangThai=xong,
// bộ lọc nằm trong địa chỉ nên tải lại hay bấm quay lại vẫn đúng chỗ.
//
// Mỗi mục là một tệp cùng tên, export:
//   ve(o, c)  vẽ vào thẻ o, phần dưới tiêu đề. c = { toi, tim, doiTim, con, dau }: tim là URLSearchParams của mục; doiTim({ trang: 2 }) đổi bộ lọc
//             rồi vẽ lại, giá trị '' là bỏ; con() cho biết người dùng còn ở mục này không, hỏi sau mỗi lần chờ máy chủ.
//             dau(phu, nut): khung đã có sẵn tiêu đề và hàng thẻ, mục chỉ ghi dòng phụ và HTML các nút bên phải tiêu đề. Trả về chỗ chứa nút.
//   roi()     không bắt buộc. Trả về câu nhắc nếu đang sửa dở, '' nếu rời đi được.
import { $, $$, goi, hetPhien, hoi, hopTaiKhoan, vaoCua } from '../chung/noi-bo.js';
import { sach } from '../chung/chu.js';

const HINH = {
  'tong-quan': '<path d="M4 11.2 12 4l8 7.2V20h-5.2v-5.6H9.2V20H4z"/>',
  don: '<path d="M6 3.5h12v17l-3-1.9-3 1.9-3-1.9-3 1.9zM9.2 8.5h5.6M9.2 12.5h5.6"/>',
  'thuc-don': '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0zM9 8c0-1.8 1.4-1.8 1.4-3.6M13.6 8c0-1.8 1.4-1.8 1.4-3.6"/>',
  'tai-khoan': '<circle cx="9" cy="8.2" r="3.4"/><path d="M2.8 19.5c.2-3.6 2.8-5.6 6.2-5.6s6 2 6.2 5.6M15.8 5.2a3.4 3.4 0 0 1 0 6M18 14.6c2 .9 3.1 2.6 3.2 4.9"/>',
  'cai-dat': '<path d="M4 7.5h8.4M17.6 7.5H20M4 16.5h2.4M11.6 16.5H20"/><circle cx="15" cy="7.5" r="2.6"/><circle cx="9" cy="16.5" r="2.6"/>',
};
// Năm mục ở cột trái. Mục nào có nhiều trang con thì các trang đó là hàng thẻ dưới tiêu đề, riêng Cài đặt có danh sách của nó
const NHOM = [
  ['Hôm nay', [['tong-quan', 'Hôm nay']]],
  ['Đơn hàng', [['don', 'Đơn'], ['danh-gia', 'Đánh giá']]],
  ['Thực đơn', [['thuc-don', 'Thực đơn']]],
  ['Người dùng', [['tai-khoan', 'Người dùng']]],
  ['Cài đặt', [['cai-dat', 'Giờ bán và cài đặt'], ['noi-giao', 'Nơi giao'], ['nhat-ky', 'Nhật ký']]],
];
const GON = { 'Đơn hàng': 'Đơn', 'Thực đơn': 'Món' }; // năm mục phải vừa thanh dưới của điện thoại
const TEN = Object.fromEntries(NHOM.flatMap(([, ds]) => ds));
const nhomCua = (muc) => NHOM.find(([, ds]) => ds.some(([id]) => id === muc));
const hinh = (id) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${HINH[id]}</svg>`;

let toi;
let dang = { muc: '', diaChi: '', tep: null };
let luot = 0;

const doc = () => {
  const [duong, tim = ''] = location.hash.replace(/^#\/?/, '').split('?');
  return { muc: Object.hasOwn(TEN, duong) ? duong : 'tong-quan', tim: new URLSearchParams(tim) };
};

async function mo() {
  const { muc, tim } = doc();
  const nhac = dang.muc && dang.muc !== muc ? dang.tep?.roi?.() ?? '' : '';
  if (nhac) {
    const di = location.hash;
    history.replaceState(null, '', dang.diaChi);
    if (!await hoi('Bỏ phần đang sửa?', nhac, 'Bỏ và rời đi')) return;
    history.replaceState(null, '', di);
  }
  const lan = ++luot;
  const con = () => lan === luot;
  const doiMuc = dang.muc !== muc;
  dang = { muc, diaChi: location.hash || '#/tong-quan', tep: null };
  document.title = `${TEN[muc]}, Quản trị Khay Xanh`;
  if (doiMuc) for (const d of $$('dialog[open]')) d.close(); // bấm nút Quay lại của trình duyệt lúc đang mở hộp
  const [tenNhom, cac] = nhomCua(muc);
  for (const a of $$('.cot a[data-muc]')) if (a.dataset.muc === cac[0][0]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  const o = $('#muc');
  if (doiMuc) {
    $('#dau-muc').innerHTML = `<div class="dau-hang"><div><h1 tabindex="-1">${tenNhom}</h1><p data-phu></p></div><div class="dau-viec" data-viec-dau></div></div>
      ${cac.length > 1 && cac[0][0] !== 'cai-dat' ? `<nav class="the" aria-label="${tenNhom}">${cac.map(([id, t]) => `<a href="#/${id}"${id === muc ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>` : ''}`;
    o.innerHTML = '<p class="dang-tai">Đang tải…</p>';
    scrollTo(0, 0);
  }
  let coTep = false;
  try {
    const tep = await import(`./${muc}.js`);
    coTep = true;
    if (!con()) return;
    dang.tep = tep;
    await tep.ve(o, {
      toi, tim, con,
      dau(phu = '', nut = '') {
        const cho = $('[data-viec-dau]');
        $('[data-phu]').textContent = phu;
        if (cho.cu !== nut) { cho.innerHTML = nut; cho.cu = nut; }
        return cho;
      },
      doiTim(doi) {
        for (const [k, v] of Object.entries(doi)) if (v === '' || v === null || v === undefined) tim.delete(k); else tim.set(k, v);
        const moi = `#/${muc}${tim.size ? `?${tim}` : ''}`;
        if (moi === location.hash) mo(); else location.hash = moi;
      },
    });
    if (!con() || !doiMuc) return;
    $('#dau-muc h1').focus({ preventScroll: true });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) o.animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  } catch (e) {
    if (!con() || hetPhien(e)) return;
    if (!e.trangThai && e.trangThai !== 0) console.error(e);
    o.innerHTML = `<div class="rong"><p>${sach(!coTep ? 'Mục này chưa mở được. Có thể web vừa lên bản mới, hoặc mạng đang chập chờn.' : e.trangThai === undefined ? 'Mục này gặp trục trặc. Tải lại rồi thử lại.' : e.message)}</p><button type="button" class="nut" id="nut-tai-lai">Thử lại</button></div>`;
    $('#nut-tai-lai').addEventListener('click', () => {
      // Tệp hỏng thì trình duyệt nhớ luôn lần hỏng, phải tải lại cả trang. Đang mất mạng mà tải lại thì mất cả trang nên hỏi máy chủ trước
      if (e.trangThai === undefined) goi('GET', '/api/suc-khoe').then(() => location.reload(), mo); else mo();
    });
  }
}

vaoCua('quan_tri', (ai) => {
  toi = ai;
  const ten = toi.ten || toi.email;
  const nguoi = `<span class="ai-hinh" aria-hidden="true">${sach(ten.charAt(0).toUpperCase())}</span>`;
  document.body.innerHTML = `<a class="bo-qua" href="#than">Bỏ qua danh mục</a>
    <header class="cot"><a class="hieu" href="/" title="Về trang đặt cơm"><img src="/img/khay-xanh.svg" alt="" width="34" height="34">Khay Xanh</a>
      <nav aria-label="Các mục quản trị"><ul>${NHOM.map(([t, [[id]]]) => `<li><a href="#/${id}" data-muc="${id}">${hinh(id)}${GON[t] ? `<span class="ten-dai">${t}</span><span class="ten-gon">${GON[t]}</span>` : `<span>${t}</span>`}</a></li>`).join('')}</ul></nav>
      <div class="cot-cuoi"><a href="/">Trang đặt cơm</a><a href="/nhan-vien/">Trang nhân viên</a>
        <button type="button" id="nut-toi">${nguoi}<span><b>${sach(ten)}</b><small>${sach(ten === 'Quản trị' ? toi.email : 'Quản trị')}</small></span></button></div></header>
    <main id="than" tabindex="-1"><header id="dau-muc"></header><div id="muc"></div></main>`;
  $('.bo-qua').addEventListener('click', (e) => { e.preventDefault(); $('#than').focus(); });
  // Trên điện thoại cột trái thành thanh dưới, hai lối sang trang khác nằm trong hộp này
  $('#nut-toi').addEventListener('click', () => hopTaiKhoan(toi, '<p class="hop-lk"><a class="lk" href="/">Trang đặt cơm</a><a class="lk" href="/nhan-vien/">Trang nhân viên</a></p>'));
  addEventListener('hashchange', mo);
  addEventListener('beforeunload', (e) => { if (dang.tep?.roi?.()) e.preventDefault(); });
  mo();
});
