// Hộp xem một phiếu cơm: ai, ở đâu, mấy giờ, món gì. Tổng tiền và các nút dính ở chân hộp. Mốc giờ và người đặt nằm trong phần Lịch sử đơn.
// Mở được từ mục Hôm nay, Đơn hàng, Đánh giá và Tiền nộp.
import { $, $$, bao, goi, hetPhien, hienLoi, khiGui, moHop, oNhap } from '../chung/noi-bo.js';
import { LOAI, THANH_TOAN, TRANG_THAI, buoiNgay, gio, maNgay, ngayGio, sach, soGon, tien } from '../chung/chu.js';
import { thuongDau } from './muc-chung.js';

/** Từ mỗi bước đi được đâu. 'nut' là bước kế tiếp, 'do' là bước khó lấy lại. */
const BUOC = {
  moi: [['dang_lam', 'Bắt đầu đóng hộp', 'nut'], ['huy', 'Huỷ đơn', 'do']],
  dang_lam: [['cho_giao', 'Đã đóng xong', 'nut'], ['moi', 'Trả về mới đặt'], ['huy', 'Huỷ đơn', 'do']],
  cho_giao: [['dang_giao', 'Mang đi giao', 'nut'], ['dang_lam', 'Đóng hộp lại'], ['huy', 'Huỷ đơn', 'do']],
  dang_giao: [['xong', 'Đã giao xong', 'nut'], ['cho_giao', 'Trả về chờ giao'], ['khong_nhan', 'Khách không nhận', 'do']],
  xong: [['dang_giao', 'Mở lại đơn']],
  khong_nhan: [['dang_giao', 'Mở lại đơn']],
  huy: [],
};
/** Khách tự ra quầy lấy thì đưa cơm, thu tiền luôn, không qua bước mang đi. */
const BUOC_QUAY = { ...BUOC, cho_giao: [['xong', 'Đưa cơm cho khách', 'nut'], ['dang_lam', 'Đóng hộp lại'], ['khong_nhan', 'Khách không lấy', 'do'], ['huy', 'Huỷ đơn', 'do']], xong: [['cho_giao', 'Mở lại đơn']], khong_nhan: [['cho_giao', 'Mở lại đơn']] };
const buocCua = (d) => (d.kieu === 'quay' ? BUOC_QUAY : BUOC)[d.trangThai];
/** Bước cần hỏi thêm trước khi gửi: câu nói rõ hậu quả, phần nhập, các nút gửi. */
const nutGui = (chu, lop = '', them = '') => `<button type="submit" class="nut ${lop}"${them}>${chu}</button>`;
const oLyDo = (nhan) => oNhap('lyDo', nhan, '', 'type="text" maxlength="200" autocomplete="off"');
const HOI = {
  huy: () => ['Huỷ rồi không mở lại được. Người đặt sẽ thấy lý do này.', oLyDo('Vì sao huỷ'), nutGui('Huỷ đơn', 'nut-do')],
  khong_nhan: () => ['Đơn này sẽ không tính vào tổng thu.', oLyDo('Vì sao khách không nhận'), nutGui('Ghi không nhận', 'nut-do')],
  xong: () => ['Khách trả bằng gì?', '', Object.entries(THANH_TOAN).map(([k, t]) => nutGui(`Thu ${t.toLowerCase()}`, 'nut-vien', ` name="thanhToan" value="${k}"`)).join('')], // bấm cách nào là ghi luôn cách đó
  moLai: (d) => [d.trangThai === 'xong'
    ? `Đơn về lại ${d.kieu === 'quay' ? 'Chờ giao' : 'Đang giao'} và tạm ra khỏi tổng thu.${d.thanhToan === 'tien_mat' ? ` Nếu ${d.nguoiGiao?.ten ?? 'người giao'} đã nộp tiền buổi đó thì mục Tiền nộp sẽ báo lệch.` : ''}`
    : `Đơn về lại ${d.kieu === 'quay' ? 'Chờ giao' : 'Đang giao'} để ghi cho đúng.`, '', nutGui('Mở lại đơn')],
  nhanGiao: () => ['Tên bạn sẽ được ghi là người giao. Nhân viên giao thì để họ tự bấm nhận ở trang Nhân viên.', '', nutGui('Tôi mang đi')],
};

const veTien = (d) => `<dl class="phieu-tien">${d.dong.map((g) => `<div><dt>${g.loai === 'suat' ? `${sach(g.ten)}${g.cua ? ` của ${sach(g.cua)}` : ''}` : `${soGon(g.sl)} ${sach(g.ten)}`}${g.chiTiet ? `<small>${sach(g.chiTiet)}</small>` : ''}</dt><dd>${tien(g.gia * g.sl)}</dd></div>`).join('')}
  ${d.tienShip ? `<div><dt>Tiền ship${d.suat > 1 ? `, ${soGon(d.suat)} suất` : ''}</dt><dd>${tien(d.tienShip)}</dd></div>` : ''}</dl>`;

const veMoc = (d) => `<ol class="phieu-moc">${d.suKien.map((s, i) => `<li><time>${maNgay(s.luc) === d.ngay ? gio(s.luc) : ngayGio(s.luc)}</time><span>${i && ['xong', 'khong_nhan'].includes(d.suKien[i - 1].trangThai) ? `Mở lại, ${thuongDau(TRANG_THAI[s.trangThai])}` : TRANG_THAI[s.trangThai]}${i && s.nguoi ? `, ${sach(s.nguoi)}` : ''}${s.ghiChu && s.ghiChu !== d.lyDo ? `<br>${sach(s.ghiChu)}` : ''}</span></li>`).join('')}</ol>`;
const hang = (ten, chu) => (chu ? `<div><dt>${ten}</dt><dd>${chu}</dd></div>` : '');
function veThem(d) {
  const tk = d.taiKhoan;
  return `<details class="phieu-them"><summary>Lịch sử đơn</summary>${veMoc(d)}
    <dl class="phieu-mo">${hang('Người giao', d.nguoiGiao && sach(d.nguoiGiao.ten))}
      ${hang('Người đặt', `${sach(tk.ten)}${tk.loai ? `, ${LOAI[tk.loai].toLowerCase()}` : ''}${tk.maSo ? ` ${sach(tk.maSo)}` : ''}<br>${sach(tk.email)}<br><a class="lk" href="#/don?taiKhoan=${tk.id}&tu=2020-01-01">Xem các đơn của người này</a>`)}</dl></details>`;
}
/** Bước kế tiếp là nút lớn, các bước còn lại là hàng chữ dưới nó. Đơn đã xong thì chỉ còn một việc nên thành nút viền. */
function veNut(cac) {
  const nut = ([den, chu], lop) => `<button type="button" class="${lop}" data-den="${den}">${chu}</button>`;
  const chinh = cac.find(([, , kieu]) => kieu === 'nut');
  if (!chinh) return cac.map((k) => nut(k, 'nut nut-vien')).join('');
  return `${nut(chinh, 'nut')}<div class="phieu-khac">${cac.filter((k) => k !== chinh).map((k) => nut(k, k[2] === 'do' ? 'lk lk-do' : 'lk')).join('')}</div>`;
}

const veDon = (d) => `<div class="phieu-ai"><h3>${sach(d.ten)}</h3><span class="tt ${d.trangThai}">${TRANG_THAI[d.trangThai]}</span></div>
    <p><a class="lk" href="tel:${sach(d.sdt)}">${sach(d.sdt)}</a></p>
    <p>${sach(d.noi)}, ${d.me.tu} đến ${d.me.den}</p>
    ${d.ghiChu || d.lyDo || d.danhGia ? `<p class="phieu-nhan">${[d.ghiChu && `Khách nhắn: ${sach(d.ghiChu)}`, d.lyDo && `Lý do: ${sach(d.lyDo)}`, d.danhGia && `Khách chấm ${d.danhGia.sao} sao${d.danhGia.loi ? `: ${sach(d.danhGia.loi)}` : ''}`].filter(Boolean).join('<br>')}</p>` : ''}
    ${veTien(d)}${veThem(d)}
    <div class="phieu-chan"><p class="phieu-tong"><span>${d.thanhToan ? `Đã thu ${THANH_TOAN[d.thanhToan].toLowerCase()}` : 'Tổng'}</span><b>${tien(d.tong)}</b></p><div class="phieu-buoc">${veNut(buocCua(d))}</div></div>`;

/** Mở phiếu. khiDoi() chạy khi đóng hộp nếu trong lúc mở đã có thay đổi. */
export async function moDon(id, khiDoi) {
  const h = moHop('Phiếu cơm', '<p class="dang-tai">Đang tải…</p>', 'phieu-hop');
  const than = $('.hop-than', h);
  than.insertAdjacentHTML('beforebegin', '<p class="an-chu" role="status"></p>');
  let doi = false;
  let don;
  let luc = 0;
  const vuaVe = () => performance.now() - luc < 350; // nút mới hiện đúng chỗ nút cũ, bấm đúp không được thành bấm luôn bước sau
  h.addEventListener('close', () => { if (doi) khiDoi?.(); });
  h.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (a.hash !== location.hash) doi = false; // trang sắp mở tự lấy số mới. Gọi khiDoi lúc này thì nó đè địa chỉ cũ lên địa chỉ vừa bấm
    h.close();
  });

  const hien = (d) => {
    don = d;
    luc = performance.now();
    $('#hop-ten', h).textContent = `Phiếu số ${d.so}, ${thuongDau(buoiNgay(d))}`;
    than.innerHTML = veDon(d);
    for (const b of $$('[data-den]', than)) b.addEventListener('click', () => { if (!vuaVe()) chon(b); });
    const them = $('.phieu-them', than);
    them.addEventListener('toggle', () => { if (them.open) them.scrollIntoView({ block: 'nearest' }); });
  };
  const chuyen = async (den, them = {}) => {
    try {
      const { don: d } = await goi('POST', `/api/nv/don/${id}/trang-thai`, { tu: don.trangThai, den, ...them });
      doi = true;
      hien(d);
      $('[role=status]', h).textContent = TRANG_THAI[d.trangThai]; // trạng thái trong hộp đã đổi trước mắt, dòng này chỉ cho trình đọc màn hình
      ($('.phieu-buoc button', than) ?? $('[data-dong]', h)).focus({ preventScroll: true });
    } catch (e) {
      if (hetPhien(e)) return;
      if (e.ma !== 'da-doi') throw e;
      doi = true;
      hien(e.than.don); // người khác vừa bấm trước: hiện đúng bước đang có rồi mới báo
      bao(e.message, 'loi');
    }
  };
  function chon(b) {
    const den = b.dataset.den;
    const kieu = don.trangThai === 'cho_giao' && den === 'dang_giao' ? 'nhanGiao' : ['xong', 'khong_nhan'].includes(don.trangThai) ? 'moLai' : den;
    if (!HOI[kieu]) {
      b.disabled = true;
      chuyen(den).catch((e) => { b.disabled = false; hienLoi(null, e); });
      return;
    }
    const [chu, nhap, nut] = HOI[kieu](don);
    const o = $('.phieu-buoc', than);
    luc = performance.now();
    o.innerHTML = `<form><p>${sach(chu)}</p>${nhap}<div class="hang-nut">${nut}<button type="button" class="lk" data-thoi>Thôi</button></div></form>`;
    $('form', o).addEventListener('submit', (e) => { if (vuaVe()) { e.preventDefault(); e.stopImmediatePropagation(); } });
    khiGui($('form', o), (x, bam) => chuyen(den, { ...x, ...(bam?.name && { [bam.name]: bam.value }) }));
    $('[data-thoi]', o).addEventListener('click', () => {
      hien(don);
      $(`[data-den="${den}"]`, than).focus();
    });
    ($('input', o) ?? $('[type=submit]', o)).focus({ preventScroll: true });
    h.scrollTop = h.scrollHeight;
  }

  try { hien((await goi('GET', `/api/qt/don/${id}`)).don); } catch (e) {
    if (hetPhien(e)) return;
    than.innerHTML = `<div class="rong" role="alert"><p>${sach(e.message)}</p></div>`;
  }
}
