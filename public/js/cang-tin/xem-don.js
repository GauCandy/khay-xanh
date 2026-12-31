// Đơn đã đặt trên máy tính: danh sách, và một đơn với phiếu bên trái, tiến độ và các nút bên phải. Dữ liệu, việc huỷ, chấm sao ở don.js, cách bày ở css/may-tinh-dat.css.
import { maBuoi } from '../chung/chu.js';
import { CAC_BUOI, CHO_KHACH, TOI } from './du-lieu.js';
import { MON, hetLuot, hoaDau, ngayDu, sach, tenBuoi, tien } from './kho.js';
import { $, doc, veLai } from './manh.js';
import { NHAN_TONG, dongHoaDon, tenTT, theoDon, bangTien, cacBuoc, dangCho, goiCangTin, layDs, layHong, layMot, monGon, nutTel, phuLy, quenCham, veCham, veDung } from './don.js';
import { anhNuoc } from './hop-ly.js';
import { anh, veKhay } from './khay-mon.js';
import { buoiChot } from './dieu-khien.js';

// ---------- Danh sách ----------
const MOI_LAN = 15;
let hien = MOI_LAN;
const tenGon = (d) => tenTT(d).replace('Đơn đã', 'đã').toLowerCase();
const nhat = (d) => (['huy', 'khong_nhan'].includes(d.trangThai) ? ' class="bo"' : '');
const oDon = (d) => `<a href="#/don/${d.id}">
  <span class="dd-so"><span class="an-chu">Phiếu số </span>${d.so}</span>
  <span><span class="dd-noi">${sach(d.noi)}</span><span class="dd-tt">${hoaDau(tenBuoi(d))}, ${tenGon(d)}</span></span>
  <span class="dd-mon">${sach(monGon(d))}</span>
  <span class="dd-tien">${tien(d.tong)}</span></a>`;
/** Đơn cũ: bấm vào hàng là xem, bên phải có lối đặt lại và chấm bữa chưa chấm. */
const dongCu = (d) => `<li${nhat(d)}>${oDon(d)}<div class="dd-viec">${d.trangThai === 'xong' && !d.danhGia ? `<a class="lk" href="#/don/${d.id}">${d.soKhay ? 'Chấm bữa này' : 'Chấm ly này'}</a>` : ''}<button type="button" class="nut nut-vien" data-viec="dat-lai ${d.id}" aria-label="Đặt lại phiếu số ${d.so} ${tenBuoi(d)}">Đặt lại</button></div></li>`;
const vach = (d) => `<span class="ve-vach" aria-hidden="true">${cacBuoc(d).map((b) => `<i${b.qua ? ' class="qua"' : ''}></i>`).join('')}</span>`;
/** Đơn đang chờ là tấm vé nằm ngang: cuống vé ghi số phiếu, thân vé ghi cơm tới đâu rồi. Món, giá và chữ Xem đơn thẳng cột với danh sách đơn cũ. */
const veCho = (d) => `<li><a class="ve-don" href="#/don/${d.id}">
  <span class="ve-so">Phiếu số<b>${d.so}</b></span>
  <span class="ve-tin"><b>${tenTT(d)}</b>${vach(d)}<span>${hoaDau(tenBuoi(d))}, ${d.me.tu} đến ${d.me.den}</span><span>${sach(d.noi)}</span></span>
  <span class="ve-mon">${sach(monGon(d))}</span><b class="ve-gia">${tien(d.tong)}</b><span class="ve-xem" aria-hidden="true">Xem đơn</span></a></li>`;

/** Ba đơn mới nhất cho trang tài khoản. */
export function ganDay() {
  const ds = layDs();
  const hong = layHong();
  if (!ds) return `<p class="nhac">${hong ? sach(hong) : 'Đang lấy đơn của bạn.'}</p>`;
  if (!ds.length) return '<p class="nhac">Bạn chưa đặt đơn nào.</p><div class="don-viec"><a class="nut" href="#/">Xem thực đơn</a></div>';
  return `<ul class="ds-don">${ds.slice(0, 3).map((d) => `<li${nhat(d)}>${oDon(d)}</li>`).join('')}</ul>${ds.length > 3 ? `<a class="lk" href="#/don">Xem cả ${ds.length} đơn</a>` : ''}`;
}

const conBuoc = (d) => cacBuoc(d).filter((b) => !b.qua).length;
/** Đơn sắp tới tay nhất đứng đầu. Cùng một bước thì bữa nào tới trước đứng trước. */
const ganToi = (a, b) => conBuoc(a) - conBuoc(b) || a.ngay.localeCompare(b.ngay) || a.me.tu.localeCompare(b.me.tu) || a.id - b.id;
function veDanhSach(o) {
  const ds = layDs();
  const hong = layHong();
  if (!ds) {
    veLai(o, hong ? `<div class="rong"><p>${sach(hong)}</p><button type="button" class="nut" data-viec="tai-don">Thử lại</button></div>` : '<div class="rong"><p class="cham-hien">Đang lấy đơn của bạn.</p></div>');
    return;
  }
  if (!ds.length) { veLai(o, '<div class="rong"><p>Bạn chưa đặt đơn nào.</p><a class="nut" href="#/">Xem thực đơn</a></div>'); return; }
  const cho = ds.filter(dangCho).sort(ganToi);
  const cu = ds.filter((d) => !dangCho(d));
  veLai(o, `${cho.length ? `<h2 class="ds-ten">Đang chờ</h2><ul class="ds-ve">${cho.map(veCho).join('')}</ul>` : ''}
    ${cu.length ? `${cho.length ? '<h2 class="ds-ten">Trước đây</h2>' : ''}<ul class="ds-cu">${cu.slice(0, hien).map(dongCu).join('')}</ul>` : ''}
    ${cu.length > hien ? '<button type="button" class="nut nut-vien ds-them" data-viec="them-don">Xem thêm đơn cũ</button>' : ''}`);
}

// ---------- Một đơn ----------
/** Hình khay của một suất đã đặt. Có món nay không còn bán thì thôi, vẽ thiếu món còn dễ hiểu nhầm hơn. */
function hinhKhay({ mon }) {
  const an = mon.filter((m) => m.loai !== 'com');
  if (!an.length || an.some((m) => !MON.has(m.id))) return '';
  return veKhay({ mon: an.filter((m) => m.loai !== 'canh').flatMap((m) => Array(m.sl).fill(m.id)), canh: an.find((m) => m.loai === 'canh')?.id ?? '', com: mon.find((m) => m.loai === 'com')?.sl ?? 0 });
}
function dongPhieuXong(g) {
  const gia = `<p class="px-gia">${tien(g.gia * g.sl)}</p>`;
  if (g.loai === 'suat') {
    const hinh = hinhKhay(g);
    return `<li class="px-khay${hinh ? '' : ' khong-hinh'}">${hinh && `<div class="px-hinh">${hinh}</div>`}<p class="ten">${sach(g.ten)}${g.cua ? ` của ${sach(g.cua)}` : ''}</p>${gia}<p class="px-mon">${sach(g.chiTiet)}</p></li>`;
  }
  const m = MON.get(g.mon[0]?.id);
  return `<li class="px-ly"><div class="px-ten"><img src="${anhNuoc(m, true) || anh(m?.anh)}" alt="" width="44" height="44"${m?.anhLon ? ' class="chup"' : ''}><span><b>${g.sl} ${sach(g.tenGon)}</b>${phuLy(g) ? `<span>${sach(phuLy(g))}</span>` : ''}</span></div>${gia}</li>`;
}
const veBuoc = (d) => `<ol class="buoc">${cacBuoc(d).map((b) => `<li${b.qua ? ` class="qua"${b.dang ? ' aria-current="step"' : ''}` : ''}><span>${b.ten}</span>${b.luc && `<time>${b.luc}</time>`}</li>`).join('')}</ol>`;
/** Đơn còn đang chờ: tới lúc đó người đặt phải làm gì. */
function lamGi(d) {
  const lay = `đọc số phiếu <b>${d.so}</b> để lấy cơm.`;
  if (d.kieu !== 'quay') return theoDon(d, `${d.sdt ? `Bạn ship sẽ gọi số ${sach(d.sdt)} khi tới nơi.` : `Khoảng ${d.me.tu} đến ${d.me.den} bạn ra chỗ nhận nhé, bạn ship không có số của bạn để gọi.`} Bạn ${lay}`);
  return theoDon(d, d.trangThai === 'cho_giao' ? `Ra quầy, ${lay}` : `Khoảng ${d.me.tu} đến ${d.me.den} bạn ra quầy, ${lay}`);
}

/** Sửa, huỷ được tới lúc nào, hay vì sao không còn được nữa. */
function hanSua(d) {
  if (d.huyDuoc) return `<p class="nhac">Sửa hay huỷ được trước ${d.chotDon} ${buoiChot(d)}, miễn là căng tin chưa bắt đầu làm.</p>`;
  if (!dangCho(d) || d.trangThai === 'dang_giao') return '';
  return `<p class="nhac">${d.trangThai === 'moi' ? 'Đã quá giờ chốt đơn' : 'Căng tin đã bắt đầu làm'} nên không sửa hay huỷ được nữa.</p>${goiCangTin('Cần đổi gấp')}`;
}
/** Bạn đã đặt đủ số đơn cho đúng buổi của đơn này: mời đặt thêm nữa cũng không được. */
const duLuot = (d) => { const b = CAC_BUOI.find((x) => x.ma === maBuoi(d)); return Boolean(b) && hetLuot(b); };
const soDep = (so) => so.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');

let daVe = 0; // đơn vừa in ra lần đầu mới có hiệu ứng in phiếu
let lucVe = 0;
export const quenDon = () => { daVe = 0; quenCham(); };
function veMotDon(o, d) {
  if (daVe !== d.id) { daVe = d.id; lucVe = performance.now(); }
  const dung = d.trangThai === 'huy' || d.trangThai === 'khong_nhan';
  const cho = dangCho(d);
  const giao = d.trangThai === 'dang_giao' ? d.nguoiGiao : null;
  const ten = theoDon(d, 'Phiếu cơm số');
  veLai(o, `<div class="don-hai">
    <article class="phieu phieu-xong${dung ? ' da-huy' : ''}" aria-label="${ten} ${d.so}">
      <div class="px-hang"><div><h2>${ten}</h2><p class="phieu-so">${d.so}</p></div>
        <p class="phieu-noi">${sach(d.noi).replace(/ (?=\S{1,3}$)/, '\u00a0')}<span>${hoaDau(ngayDu(d))}</span><span>Khoảng ${d.me.tu} đến ${d.me.den}</span><span>${sach(d.ten)}</span>${d.sdt && `<span>${sach(d.sdt)}</span>`}</p></div>
      <ul class="px-ds">${d.dong.map(dongPhieuXong).join('')}</ul>
      ${d.ghiChu ? `<p class="phieu-nhan">Lời nhắn: ${sach(d.ghiChu)}</p>` : ''}
      ${bangTien(d, NHAN_TONG(d), d.soKhay > 0)}
    </article>
    <div class="don-ben">
      ${dung ? `<div class="don-truoc">${veDung(d)}</div>` : d.trangThai === 'xong' ? `<div class="don-truoc">${veCham(d)}</div>` : ''}
      ${giao ? `<div class="nguoi-giao"><p><b>${sach(giao.ten)}</b>${theoDon(d, 'đang mang cơm tới cho bạn.')}</p>${giao.sdt ? nutTel(giao.sdt, `Gọi ${sach(soDep(giao.sdt))}`) : ''}</div>` : ''}
      ${cho ? `<p class="don-tin">${lamGi(d)}</p>` : ''}${dongHoaDon(d)}
      ${dung ? '' : veBuoc(d)}
      <div class="don-viec">${d.huyDuoc ? `<button type="button" class="nut nut-vien" data-viec="sua-noi ${d.id}">Sửa thông tin nhận</button>` : ''}
        ${cho && duLuot(d) ? '' : `<button type="button" class="nut${cho || (d.trangThai === 'xong' && !d.danhGia) ? ' nut-vien' : ''}" data-viec="dat-lai ${d.id}">${cho ? 'Đặt thêm đơn như này' : 'Đặt lại món này'}</button>`}
        ${d.huyDuoc ? `<button type="button" class="lk lk-huy" data-viec="huy-don ${d.id}">Huỷ đơn</button>` : ''}</div>
      ${hanSua(d)}
    </div></div>`);
  // Phiếu in ra mất một giây. Giữa chừng có tin mới mà vẽ lại thì in tiếp từ chỗ dở, không đứt cũng không in lại từ đầu
  const da = performance.now() - lucVe;
  o.firstElementChild.classList.toggle('moi', da < 1000);
  if (da < 1000) for (const a of o.getAnimations({ subtree: true })) if (['in-phieu', 'dong-dau'].includes(a.animationName)) a.currentTime = da;
}

export function veDon(o, id) {
  if (!TOI) {
    veLai(o, CHO_KHACH ? '<div class="rong"><p>Đặt cơm xong thì đơn hiện ở đây. Có tài khoản thì đăng nhập để xem đơn cũ.</p><a class="nut" href="#/">Xem thực đơn</a><a class="lk" href="#/dang-nhap">Đăng nhập</a></div>' : '<div class="rong"><p>Đăng nhập để xem đơn của bạn.</p><a class="nut" href="#/dang-nhap">Đăng nhập</a></div>');
    return;
  }
  if (!id || !layDs()) { veDanhSach(o); return; }
  const { don, loi } = layMot(id);
  if (don) veMotDon(o, don);
  else veLai(o, loi ? `<div class="rong"><p>${sach(loi)}</p><a class="nut" href="#/don">Xem mọi đơn</a></div>` : '<div class="rong"><p class="cham-hien">Đang lấy đơn của bạn.</p></div>');
}
/** Các nút chỉ có ở trang này. */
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
