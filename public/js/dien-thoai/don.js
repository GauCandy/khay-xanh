// Đơn đã đặt trên điện thoại: đơn đi xa nhất đứng đầu, mở ra là thấy ngay mấy giờ có cơm, phải làm gì, gọi được người giao. Dữ liệu ở ../cang-tin/don.js.
import { CHO_KHACH, DON_TOI_DA, TOI } from '../cang-tin/du-lieu.js';
import { MON, cacBuoiLuc, hetLuot, hoaDau, ngayDu, sach, tenBuoi, tien } from '../cang-tin/kho.js';
import { maBuoi } from '../chung/chu.js';
import { anhNuoc } from '../cang-tin/hop-ly.js';
import { $, doc, veLai } from '../cang-tin/manh.js';
import { NHAN_TONG, dongHoaDon, tenTT, bangTien, cacBuoc, dangCho, dongDon, goiCangTin, layDs, layHong, layMot, monGon, nutTel, quenCham, theoDon, veCacKhay, veCham, veDung } from '../cang-tin/don.js';
import { S, buoiChot, buoiDatLai } from '../cang-tin/dieu-khien.js';

const tenBuoc = (d) => tenTT(d).replace('Đơn đã', 'Đã');
/** Đơn đi được bao xa. Đơn quầy đã xong thì cũng gấp như đơn đang mang tới: khách phải đi lấy ngay. */
const doXa = (d) => (d.kieu === 'quay' && d.trangThai === 'cho_giao' ? 3 : ['moi', 'dang_lam', 'cho_giao', 'dang_giao'].indexOf(d.trangThai));
const cacCho = () => (layDs() ?? []).filter(dangCho).sort((a, b) => doXa(b) - doXa(a) || a.ngay.localeCompare(b.ngay) || b.ca.localeCompare(a.ca) || a.id - b.id); // cùng bước thì bữa nào tới trước đứng trước
const vach = (d) => `<span class="vach" aria-hidden="true">${cacBuoc(d).map((b) => `<i${b.qua ? ' class="qua"' : ''}></i>`).join('')}</span>`;

// ---------- Đơn của tôi ----------
const HINH_SAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z"/></svg>';
const MOI_LAN = 12;
let hien = MOI_LAN;
const theCho = (d) => `<li><a class="the-cho" href="#/don/${d.id}"><span class="tc-so"><span class="an-chu">Phiếu số </span>${d.so}</span>
  <span class="tc-chu"><b>${tenBuoc(d)}</b>${hoaDau(tenBuoi(d))}, ${d.me.tu} đến ${d.me.den}<br>${sach(d.noi)}</span>
  <span class="tc-mon"><span>${sach(monGon(d))}</span><b>${tien(d.tong)}</b></span>${vach(d)}</a></li>`;
/** Một đơn cũ: bấm vào đâu cũng mở đơn, trừ nút Đặt lại. Đơn không thành thì nhạt đi, đơn huỷ thì gạch cả giá. */
function dongCu(d) {
  const xong = d.trangThai === 'xong';
  const cham = !xong ? '' : d.danhGia ? `<span class="dc-sao co">${HINH_SAO}${d.danhGia.sao}<span class="an-chu"> sao</span></span>` : `<span class="dc-sao">${HINH_SAO}${d.soKhay ? 'Chấm bữa này' : 'Chấm ly này'}</span>`;
  return `<li${xong ? '' : ' class="bo"'}><a href="#/don/${d.id}"><b>${sach(monGon(d))}</b><span class="dc-tien">${d.trangThai === 'huy' ? `<s>${tien(d.tong)}</s>` : tien(d.tong)}</span>
    <span class="dc-duoi">${hoaDau(tenBuoi(d))}${xong ? '' : `, ${tenBuoc(d).toLowerCase()}`}${cham}</span></a>
    <button type="button" data-viec="dat-lai ${d.id}"><span>Đặt lại<span class="an-chu"> ${sach(monGon(d))}</span></span></button></li>`;
}

function veDanhSach(o) {
  const ds = layDs();
  if (!ds) {
    veLai(o, layHong() ? `<div class="rong"><p>${sach(layHong())}</p><button type="button" class="nut" data-viec="tai-don">Thử lại</button></div>` : '<div class="rong"><p class="cham-hien">Đang lấy đơn của bạn.</p></div>');
    return;
  }
  if (!ds.length) { veLai(o, '<div class="rong"><p>Bạn chưa đặt đơn nào.</p><a class="nut" href="#/">Xem thực đơn</a></div>'); return; }
  const cho = cacCho();
  const cu = ds.filter((d) => !dangCho(d));
  veLai(o, `${cho.length ? `<ul class="ds-cho">${cho.map(theCho).join('')}</ul>` : ''}
    ${cu.length ? `${cho.length ? '<h2>Trước đây</h2>' : ''}<ul class="ds-cu">${cu.slice(0, hien).map(dongCu).join('')}</ul>` : ''}
    ${cu.length > hien ? '<button type="button" class="nut nut-vien" data-viec="them-don">Xem thêm đơn cũ</button>' : ''}`);
}

// ---------- Một đơn ----------
/** Bước kế tiếp, nói bằng việc sắp xảy ra. Đang mang tới rồi thì khỏi nói. */
const TIEP = (d) => ({ moi: theoDon(d, 'căng tin đóng hộp'), dang_lam: d.kieu === 'quay' ? 'mời bạn ra quầy lấy' : 'giao cho bạn ship', cho_giao: d.kieu === 'quay' ? '' : 'mang tới chỗ bạn' }[d.trangThai]);
function veTienDo(d) {
  const cac = cacBuoc(d);
  const i = cac.findIndex((b) => b.dang);
  return `<section class="md-cho">${vach(d)}<p class="md-buoc"><span class="an-chu">Bước ${i + 1} trên ${cac.length}: </span><b>${cac[i].ten}</b>${cac[i].luc && `<time>${cac[i].luc}</time>`}</p>${TIEP(d) ? `<p class="md-tiep">Tiếp theo: ${TIEP(d)}</p>` : ''}</section>`;
}
/** Mấy giờ và phải làm gì để lấy được cơm. Nơi nhận đã ghi trên phiếu ngay dưới. */
const veHen = (d) => `<section class="md-tien">${dangCho(d) ? `<p>${hoaDau(tenBuoi(d))} ${theoDon(d, d.kieu === 'quay' ? 'ra lấy cơm khoảng' : 'có cơm khoảng')} <b>${d.me.tu} đến ${d.me.den}</b></p>` : `<p>Đã nhận lúc <b>${cacBuoc(d).find((b) => b.dang).luc}</b></p>`}
    ${dangCho(d) ? `<p class="md-dan">${d.kieu === 'quay' ? 'Ra quầy, đọc' : `${d.sdt ? 'Bạn ship gọi khi tới nơi.' : 'Bạn ship không có số của bạn, đúng giờ bạn ra chỗ nhận nhé.'}<br>Đọc`} <strong>số phiếu ${d.so}</strong> để lấy ${theoDon(d, 'cơm')}.</p>` : ''}</section>`;

/** Hình ở đầu phiếu: tối đa hai khay gối nhau, đơn chỉ có nước thì ảnh ly. */
function veHinh(d) {
  const khay = veCacKhay(d);
  if (khay.length) return `<div class="px-khay${khay.length > 1 ? ' hai' : ''}">${khay.slice(0, 2).join('')}</div>`;
  const ly = [...new Set(d.dong.filter((g) => g.loai === 'nuoc').map((g) => anhNuoc(MON.get(g.mon[0]?.id), true)).filter(Boolean))].slice(0, 2);
  return ly.length ? `<div class="px-ly">${ly.map((a) => `<img src="${a}" alt="">`).join('')}</div>` : '';
}
/** Món của đơn này mà buổi b không bán hay vừa hết, để người đặt lại biết trước khi bấm. */
function khongCo(d, b) {
  if (!b.daLen) return '';
  const con = new Set(b.nhom.flatMap((n) => n.mon).filter((m) => !m.het).map((m) => m.id));
  const ten = new Set(d.dong.flatMap((g) => g.mon).filter((m) => ['man', 'rau', 'nuoc'].includes(m.loai) && !con.has(m.id)).map((m) => m.ten.charAt(0).toLowerCase() + m.ten.slice(1)));
  return ten.size ? `<p class="nhac">${hoaDau(tenBuoi(b))} không có ${sach([...ten].join(', '))}.</p>` : '';
}
/** Đặt thêm đơn y như này. Buổi đó đã đủ số đơn thì nói ra, và chỉ mời đặt khi còn buổi khác. */
function veDatLai(d, dung) {
  const den = buoiDatLai(d);
  const cua = cacBuoiLuc().find((b) => b.ma === maBuoi(d)) ?? S.buoi;
  const du = cua && cua.ma !== den?.ma && hetLuot(cua) ? `<p class="md-du">${hoaDau(tenBuoi(cua))} bạn đã đặt đủ ${DON_TOI_DA} đơn.${den ? '' : ' Bạn quay lại đặt cho buổi sau nhé.'}</p>` : '';
  if (du && !den) return `<div class="md-lai">${du}</div>`;
  const chu = du ? `Đặt đơn như này cho ${tenBuoi(den)}` : dangCho(d) ? 'Đặt thêm đơn như này' : 'Đặt lại món này';
  return `<div class="md-lai">${du}<button type="button" class="nut${dung ? '' : ' nut-vien'}" data-viec="dat-lai ${d.id}">${chu}</button>${den ? khongCo(d, den) : ''}</div>`;
}
/** Còn sửa được những gì, tới lúc nào. Hết sửa được mà đơn chưa tới tay thì chỉ chỗ hỏi. */
const veSuaHuy = (d) => (d.huyDuoc
  ? `<div class="md-huy"><p>Sửa nơi, giờ, người nhận hay huỷ được trước ${d.chotDon} ${buoiChot(d)}, nếu căng tin chưa bắt đầu làm. Muốn đổi món thì huỷ rồi đặt lại.</p><button type="button" data-viec="huy-don ${d.id}">Huỷ đơn</button></div>`
  : dangCho(d) && doXa(d) < 3 ? `<div class="md-huy">${goiCangTin('Đơn này không tự sửa hay huỷ được nữa. Cần đổi gấp')}</div>` : '');

let daVe = 0; // đơn vừa in ra lần đầu mới có hiệu ứng in phiếu
let lucVe = 0;
export const quenDon = () => { daVe = 0; quenCham(); };
function veMotDon(o, d) {
  if (daVe !== d.id) { daVe = d.id; lucVe = performance.now(); }
  const dung = d.trangThai === 'huy' || d.trangThai === 'khong_nhan';
  const giao = d.trangThai === 'dang_giao' ? d.nguoiGiao : null;
  const dong = d.dong.map((g) => (g.cua ? { ...g, tenGon: `${g.tenGon ?? g.ten} của ${g.cua}`, cua: '' } : g));
  veLai(o, `<div class="mot-don">
    ${dung ? `<section class="md-dung">${veDung(d)}</section>` : dangCho(d) ? veTienDo(d) : ''}
    ${giao ? `<section class="md-giao"><p><b>${sach(giao.ten)}</b>${theoDon(d, 'đang mang cơm tới cho bạn')}</p>${giao.sdt ? nutTel(giao.sdt, 'Gọi') : ''}</section>` : ''}
    ${dung ? '' : veHen(d)}${d.trangThai === 'xong' ? veCham(d) : ''}
    ${dongHoaDon(d)}
    <article class="phieu${dung ? ' da-huy' : ''}${d.trangThai === 'huy' ? ' khoi-tra' : ''}" aria-label="Phiếu số ${d.so}">
      <div class="px-dau"><p>${theoDon(d, 'Phiếu cơm số')}<b>${d.so}</b></p>${veHinh(d)}</div>
      <div class="px-ai"><p><b>${sach(d.noi)}</b>${hoaDau(ngayDu(d))}, ${d.me.tu} đến ${d.me.den}<br>${sach([d.ten, d.sdt].filter(Boolean).join(', '))}</p>${d.huyDuoc ? `<button type="button" data-viec="sua-noi ${d.id}">Sửa thông tin nhận</button>` : ''}</div>
      ${dongDon(dong)}
      ${d.ghiChu ? `<p class="phieu-nhan"><b>Lời nhắn</b>${sach(d.ghiChu)}</p>` : ''}
      ${bangTien(d, NHAN_TONG(d), d.soKhay > 0)}</article>
    ${veDatLai(d, dung)}
    ${veSuaHuy(d)}</div>`);
  // Phiếu in ra mất một giây. Giữa chừng có tin mới mà vẽ lại thì in tiếp từ chỗ dở, không đứt cũng không in lại từ đầu
  const da = performance.now() - lucVe;
  o.firstElementChild.classList.toggle('moi', da < 1000);
  if (da < 1000) for (const a of o.getAnimations({ subtree: true })) if (['in-phieu', 'dong-dau'].includes(a.animationName)) a.currentTime = da;
}

export function veDon(o, id) {
  if (!TOI) { veLai(o, CHO_KHACH ? '<div class="rong"><p>Đặt cơm xong thì đơn hiện ở đây. Có tài khoản thì đăng nhập để xem đơn cũ.</p><a class="nut" href="#/">Xem thực đơn</a><a class="lk" href="#/dang-nhap">Đăng nhập</a></div>' : '<div class="rong"><p>Đăng nhập để xem đơn của bạn.</p><a class="nut" href="#/dang-nhap">Đăng nhập</a></div>'); return; }
  if (!id || !layDs()) { veDanhSach(o); return; }
  const { don, loi } = layMot(id);
  if (don) veMotDon(o, don);
  else veLai(o, loi ? `<div class="rong"><p>${sach(loi)}</p><a class="nut" href="#/don">Xem mọi đơn</a></div>` : '<div class="rong"><p class="cham-hien">Đang lấy đơn của bạn.</p></div>');
}
export const VIEC_XEM = {
  'them-don': () => {
    const tu = hien;
    hien += MOI_LAN;
    veDanhSach($('v-don'));
    const moi = [...$('v-don').querySelectorAll('.ds-cu li > a')].slice(tu);
    moi[0]?.focus({ preventScroll: true }); // nút bấm đã trôi xuống dưới, đi tiếp từ đơn đầu tiên vừa hiện
    doc(`Đã hiện thêm ${moi.length} đơn.`);
  },
};
