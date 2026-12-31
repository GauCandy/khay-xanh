// Những gì cả ba màn cùng cần biết về một phiếu: gom theo khung giờ, tách nơi nhận, chữ của khay, hộp chi tiết.
import { moHop } from '../chung/noi-bo.js';
import { docBuoi, gio, hoaDau, maNgay, ngayGio, sach, soGon, tenBuoi, tien, TRANG_THAI } from '../chung/chu.js';
import { HINH } from './khung.js';
import { luc, tt } from './kho.js';

/** Tên món nằm giữa câu: "Trà Thái" thành "trà Thái". */
export const thuong = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export const phut = (g) => Number(g.slice(0, 2)) * 60 + Number(g.slice(3));
export const demKhay = (ds) => ds.reduce((t, d) => t + d.soKhay, 0);
export const demTien = (ds) => ds.reduce((t, d) => t + d.tong, 0);
/** "trưa nay", "tối 25/12". b là mã buổi, hoặc một đơn. Hai buổi trong ngày có phiếu trùng số nên nhắc tới buổi khác là phải gọi tên này. */
export const goiBuoi = (b) => tenBuoi(typeof b === 'string' ? docBuoi(b) : b, maNgay(luc()));
/** "3 khay, 2 ly nước" */
export const sucChua = (d) => {
  const coc = d.dong.reduce((t, g) => t + (g.loai === 'nuoc' ? g.sl : 0), 0);
  return [d.soKhay && `${d.soKhay} khay`, coc && `${coc} ly nước`].filter(Boolean).join(', ');
};
export const dsSo = (ds) => (ds.length > 6 ? `${ds.length} phiếu` : `phiếu số\u00a0${ds.map((d) => d.so).sort((a, b) => a - b).join(', ')}`);

/** "KTX khu 1, phòng 304" thành ['KTX khu 1', 'Phòng 304'], để phòng được viết to. */
export function tachNoi(d) {
  if (!d.phong || !d.noi.endsWith(d.phong)) return [d.noi, ''];
  const dau = d.noi.slice(0, -d.phong.length);
  const [, noi, phong] = /^(.*?),\s*(phòng\s*)?$/i.exec(dau) ?? [null, dau, ''];
  return [noi, hoaDau(`${phong ? 'phòng ' : ''}${d.phong}`)];
}

/** Khách tự ra quầy lấy thì nơi nhận là cái quầy ngay trước mặt, đọc tên quầy không giúp gì. */
export const noiCua = (d) => (d.kieu === 'quay' ? 'Khách ra quầy lấy' : d.noi);
/** Chữ trên đầu một khay: "Khay của Minh", đơn nhiều khay chưa ghi tên thì "Khay 2", đơn một khay thì để trống. */
export const tenKhay = (g, i, nhieu) => (g.cua ? `Khay của ${g.cua}` : nhieu ? `Khay ${i + 1}` : '');

/** [{ tu, den, ds }] theo giờ giao, chỉ gồm khung nào có phiếu. */
export function theoGio(ds) {
  const gom = new Map();
  for (const d of ds) {
    const k = `${d.me.tu}-${d.me.den}`;
    if (!gom.has(k)) gom.set(k, { k, tu: d.me.tu, den: d.me.den, ds: [] });
    gom.get(k).ds.push(d);
  }
  return [...gom.values()].sort(xepGio);
}
const xepGio = (a, b) => phut(a.tu) - phut(b.tu) || phut(a.den) - phut(b.den);
/** Mọi khung giờ giao của buổi, có phiếu hay chưa, kể cả khung quản trị vừa đổi giờ mà đơn cũ còn giữ. */
export const khungGio = (buoi) => [...new Map([...buoi.meGiao, ...buoi.don.filter((d) => d.trangThai !== 'huy').map((d) => d.me)].map(({ tu, den }) => [`${tu}-${den}`, { k: `${tu}-${den}`, tu, den }])).values()].sort(xepGio);
/** Còn bao lâu tới giờ giao. Trả về [chữ, có gấp không]; không phải hôm nay thì ['', false]. */
export function conLau({ tu, den }) {
  const nay = luc();
  if (tt.buoi.ngay !== maNgay(nay)) return ['', false];
  const p = phut(gio(nay));
  const con = phut(tu) - p;
  if (p >= phut(den)) return ['Đã quá giờ giao', true];
  if (con <= 0) return ['Đang trong giờ giao', true];
  return [`Còn ${con >= 60 ? `${Math.floor(con / 60)} giờ ` : ''}${con % 60 || con < 60 ? `${con % 60} phút` : ''}`.trim(), con <= 20];
}
export const dauGio = (g, phai) => {
  const [chu, gap] = conLau(g);
  return `<div class="gio" data-moc><h2>${g.tu} đến ${g.den}</h2>${chu ? `<p class="${gap ? 'gap' : ''}">${chu}</p>` : ''}<p class="gio-phai">${phai}</p></div>`;
};

/** Món của một khay, món mặn trước vì đó là thứ người đứng bếp tìm. Một phần cơm là như thường nên không ghi, chỉ ghi khi khách lấy nhiều hơn. */
export function monKhay(g) {
  const lay = (loai) => g.mon.filter((m) => m.loai === loai);
  return [...lay('man'), ...lay('com').filter((m) => m.sl > 1), ...lay('rau'), ...lay('canh')];
}
/** Tên những thứ khay này không có: khách không chọn canh, không lấy cơm, hoặc món vừa hết mà khách thôi lấy. */
export const khongLay = (g) => { const bo = g.bo ?? []; return [...([...g.mon, ...bo].some((m) => m.loai === 'canh') ? [] : ['canh']), ...bo.map((m) => thuong(m.ten))]; };

/** Trên máy bàn không gọi được từ trình duyệt nên nút ghi luôn số để bấm điện thoại. */
/** Khách không có tài khoản có khi không để lại số, lúc đó chỉ còn cách gửi email. */
export const lienHe = (d) => d.sdt || d.email || '';
export const goiDien = (d) => (!d.sdt ? (d.email ? `<a class="nut nut-vien nut-goi" href="mailto:${sach(d.email)}" aria-label="Gửi email cho ${sach(d.ten)}">Email</a>` : '') : `<a class="nut nut-vien nut-goi" href="tel:${sach(d.sdt)}" aria-label="Gọi ${sach(d.ten)}, ${sach(d.sdt)}">${HINH.goi}<span class="chi-hep">Gọi</span><span class="chi-rong">${sach(d.sdt)}</span></a>`);

const dong = (ten, giaTri) => `<div><dt>${ten}</dt><dd>${giaTri}</dd></div>`;
/** Hộp chi tiết. Nút bấm trong hộp mang data-viec nên trang.js xử lý như mọi nút khác. */
export function hopPhieu(d) {
  const nut = [
    ['moi', 'dang_lam', 'cho_giao'].includes(d.trangThai) && `<button type="button" class="nut" data-viec="in-mot" data-id="${d.id}">In tem</button>`,
    d.trangThai === 'dang_lam' && `<button type="button" class="nut nut-vien" data-viec="lui" data-tu="dang_lam" data-id="${d.id}">Trả về chưa làm</button>`,
    d.trangThai === 'cho_giao' && `<button type="button" class="nut nut-vien" data-viec="lui" data-tu="cho_giao" data-id="${d.id}">Đóng hộp lại</button>`,
    ['moi', 'dang_lam', 'cho_giao'].includes(d.trangThai) && `<button type="button" class="nut nut-vien nut-huy" data-viec="huy" data-id="${d.id}">Huỷ đơn</button>`,
  ].filter(Boolean).join('');
  return moHop(`Phiếu số ${d.so} ${goiBuoi(d)}`, `<p><span class="tt ${d.trangThai}">${TRANG_THAI[d.trangThai]}</span>${d.lyDo ? ` ${sach(d.lyDo)}` : ''}</p>
    <dl class="ct">
      ${dong('Giao lúc', `${d.me.tu} đến ${d.me.den}`)}${dong('Nơi nhận', sach(noiCua(d)))}${dong('Người nhận', sach(d.ten))}
      ${d.sdt ? dong('Điện thoại', `<a class="lk" href="tel:${sach(d.sdt)}">${sach(d.sdt)}</a>`) : ''}${d.email ? dong('Email', `<a class="lk" href="mailto:${sach(d.email)}">${sach(d.email)}</a>`) : ''}
      ${d.ghiChu ? dong('Lời nhắn', `<b>${sach(d.ghiChu)}</b>`) : ''}
      ${d.nguoiGiao ? dong('Người giao', sach(d.nguoiGiao.ten)) : ''}
      ${dong('Đặt lúc', ngayGio(d.taoLuc))}
    </dl>
    <ul class="ct-mon">${d.dong.map((g) => `<li><span><b>${sach(g.cua ? `${g.ten}, ${g.cua}` : g.ten)}</b>${g.chiTiet ? `<br>${sach(g.chiTiet)}` : ` ${g.sl} ly`}</span><span>${tien(g.gia * g.sl)}</span></li>`).join('')}
      ${d.tienShip ? `<li><span>Tiền ship ${soGon(d.suat)} suất</span><span>${tien(d.tienShip)}</span></li>` : ''}<li class="ct-tong"><span>Tổng</span><span>${tien(d.tong)}</span></li></ul>
    ${nut ? `<div class="hang-nut">${nut}</div>` : ''}`, 'hop-day');
}
