// Trang đặt cơm trên điện thoại: xem lại phiếu, chọn nơi nhận, người nhận. Tổng tiền và nút đặt nằm ở thanh đáy, xem trang.js.
import { coTuy } from '../chung/do-uong.js';
import { CHO_KHACH, CO_GUI_THU, KIEU_GIAO, ME_GIAO, THEM_NUOC, TOI } from '../cang-tin/du-lieu.js';
import { MON, cacBuoiLuc, cacDiem, chonKieu, chuPhi, conChon, datTenKhay, dongPhieu, hoaDau, khachMoi, laKhach, layDiem, layKho, layKieu, luuThongTin, ngayDu, sach, tenBuoi, tenKemAi, tien, tinhTien, vuongKhay } from '../cang-tin/kho.js';
import { anh, veKhay } from '../cang-tin/khay-mon.js';
import { anhNuoc } from '../cang-tin/hop-ly.js';
import { $, doc, hienLoi, oChon, oEmail, oNhap, oNhapDai, veLai } from '../cang-tin/manh.js';
import { S, buoiChot, canDongY, chuThieu } from '../cang-tin/dieu-khien.js';
import { bangTien } from '../cang-tin/don.js';

const coKhay = () => layKho().khay.some((k) => k.mon.length);
const cheGi = () => (coKhay() ? 'cơm' : 'nước'); // phiếu chỉ có nước thì nói về nước

// ---------- Phiếu xem lại ----------
/** Khay còn thiếu món: nói rõ còn mấy phần chưa lấy, kèm nút đi lấy nốt. Món vừa hết thì nút đổi món đã nằm ở thanh đáy. */
function veThieu(d, i) {
  const { man, rau } = conChon(d.khay);
  if (vuongKhay(d.khay).length) return `<p class="xl-thieu">${sach(chuThieu(d))}</p>`;
  return man + rau ? `<p class="xl-thieu"><span>Còn ${[man && `${man} món mặn`, rau && `${rau} rau`].filter(Boolean).join(', ')} chưa lấy</span><button type="button" data-viec="chon-not ${i}">Chọn nốt<span class="an-chu"> khay ${i + 1}</span></button></p>` : '';
}
/** Tên khay gõ ngay trên phiếu khi đặt hộ nhiều người. Chữ đã gõ điền vào sau khi vẽ, để vẽ lại không làm mất chỗ đang gõ. */
const oCua = (i) => `<input class="xl-cua" id="khay-cua-${i}" data-cua="${i}" type="text" maxlength="30" autocomplete="off" enterkeyhint="done" placeholder="Ghi tên người ăn" aria-label="Khay ${i + 1} của ai">`;
function dongKhay(d, nhieu) {
  const i = layKho().khay.indexOf(d.khay);
  return `<li class="xl-khay">${veKhay(d.khay)}<b class="xl-ten">${nhieu ? `Khay ${i + 1}` : sach(d.ten)}</b><span class="xl-gia">${tien(d.gia)}</span>
    <p class="xl-mon">${sach(d.chiTiet)}</p>
    <div class="xl-sua">${nhieu ? oCua(i) : ''}<button type="button" class="lk" data-khay="${i}">Sửa món<span class="an-chu"> khay ${i + 1}</span></button></div>${veThieu(d, i)}</li>`;
}
function dongLy(d) {
  const m = MON.get(d.id);
  const thieu = chuThieu(d);
  const chup = anhNuoc(m, true);
  const sua = `Sửa<span class="an-chu"> ${sach(d.ten)}</span>`;
  return `<li class="xl-ly"><img${chup ? ' class="chup"' : ''} src="${chup || anh(m.anh)}" alt=""><b class="xl-ten">${d.sl} ${sach(d.ten)}</b><span class="xl-gia">${tien(d.gia * d.sl)}</span>
    <p class="xl-mon">${thieu ? `<span class="thieu">${sach(thieu)}</span>` : sach(d.tuyChu)}</p>${thieu ? '' : m.anhLon || coTuy(m, THEM_NUOC) ? `<button type="button" class="lk" data-viec="sua-ly ${sach(d.ma)}">${sua}</button>` : `<a class="lk" href="#/">${sua}</a>`}</li>`;
}
/** Chưa có món thì vẫn cho biết căng tin giao tới đâu và ship bao nhiêu. */
const veChuaCoMon = () => `<div class="rong"><p>Khay chưa có món nào.</p><a class="nut" href="#/">Chọn món</a></div>
  <section class="cac-noi"><h2>Nhận được ở đâu?</h2><dl>${KIEU_GIAO.filter((k) => k.diem.length).map((k) => `<div><dt>${sach(k.ten)}<span>${chuPhi(k)}</span></dt><dd>${cacDiem(k).map((d) => sach(k.diem.length > 1 ? tenKemAi(d) : d.ten)).join(', ')}</dd></div>`).join('')}</dl></section>`;

export function veXemLai() {
  const dong = dongPhieu();
  const khay = dong.filter((d) => d.khay).length;
  const co = S.buoi?.daDat;
  veLai($('xem-lai'), dong.length ? `${co ? `<p class="xl-co">${hoaDau(tenBuoi(S.buoi))} bạn đã có ${co}\u00a0đơn. <a class="lk" href="#/don">Xem lại</a></p>` : ''}<ul class="xl">${dong.map((d) => (d.khay ? dongKhay(d, khay > 1) : dongLy(d))).join('')}</ul>` : veChuaCoMon());
  for (const o of $('xem-lai').querySelectorAll('[data-cua]')) if (o !== document.activeElement) o.value = layKho().khay[o.dataset.cua].cua;
  $('form-dat').hidden = !dong.length;
  const t = tinhTien(dong);
  veLai($('tinh-tien'), t.tienShip ? bangTien(t, `Trả khi nhận ${cheGi()}`, khay > 0) : ''); // không có tiền ship thì tổng ở thanh đáy đã nói hết
}
$('xem-lai').addEventListener('input', ({ target: o }) => { if (o.dataset.cua) datTenKhay(Number(o.dataset.cua), o.value); });
$('xem-lai').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.cua) e.target.blur(); }); // gõ xong thì bàn phím hạ xuống

// ---------- Nơi nhận ----------
const HOI_NOI = { quay: 'Quầy nào?', sanh: 'Sảnh nào?', phong: 'Nhà nào?' };
/** Lời dặn của từng cách nhận, đứng ngay dưới câu hỏi để đọc trước khi chọn. */
const DAN = {
  quay: () => `${hoaDau(cheGi())} xong thì trang này báo. Bạn ra quầy, đọc số phiếu.`,
  sanh: () => 'Bạn ship gọi khi tới nơi.',
  phong: () => `Bạn ship không vào lớp đang học.${KIEU_GIAO.some((k) => k.id === 'sanh' && k.diem.length) ? ' Đang có tiết thì chọn <button type="button" class="lk" data-viec="sang-sanh">nhận ở sảnh</button>.' : ''}`,
};

// Bấm qua lại giữa các cách nhận, các nhà thì chỗ đã chọn và phòng đã gõ vẫn còn. Nghe cả trước lẫn sau dieu-khien.js: trước để nhớ, sau để điền lại
const noiCu = new Map(); // cách nhận -> nơi đã chọn
const phongCu = new Map(); // nơi -> phòng đã gõ
let cuaAi = 0; // những chỗ đang nhớ là của tài khoản nào: máy dùng chung thì người sau không thấy của người trước
function nhoCho() {
  const { kieuId, diemId, phong, cua } = layKho();
  if (cua !== cuaAi) { noiCu.clear(); phongCu.clear(); cuaAi = cua; }
  if (diemId) { noiCu.set(kieuId, diemId); phongCu.set(diemId, phong); }
}
const veCho = (diemId) => { if (diemId) luuThongTin({ diemId, phong: phongCu.get(diemId) ?? '' }); };
$('form-dat').addEventListener('input', ({ target: o }) => { if (['kieuId', 'diemId'].includes(o.name)) nhoCho(); }, true);
$('form-dat').addEventListener('input', ({ target: o }) => {
  if (o.name === 'kieuId') { veCho(noiCu.get(o.value)); duaLen($('khoi-diem')); }
  else if (o.name === 'diemId') { veCho(o.value); duaLen($('khoi-phong')); }
});
// Phím Xong trên bàn phím điện thoại chỉ hạ bàn phím xuống. Để mặc thì nó gửi luôn biểu mẫu: vừa gõ xong số phòng đã thành đơn, chưa kịp xem lại
$('form-dat').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.target.matches('input:not([type=radio])')) { e.preventDefault(); e.target.blur(); } });
const cuon = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
/** Chọn xong một bước thì câu hỏi kế tiếp mở ra ở dưới: đưa từ khối đó tới hết chỗ nhận lên khỏi thanh đáy, mà không đẩy câu hỏi khỏi mép trên. */
function duaLen(khoi) {
  if (khoi.hidden) return;
  const cuoi = $('khoi-phong').hidden ? $('khoi-diem') : $('khoi-phong');
  const du = cuoi.getBoundingClientRect().bottom + 14 - $('thanh-duoi').getBoundingClientRect().top;
  if (du > 0) scrollBy({ top: Math.min(du, khoi.getBoundingClientRect().top - 12), behavior: cuon() });
}

/** Dòng đọc lại ngay trên nút đặt: nhận ở đâu, lúc nào. Hai thứ này hay được điền sẵn theo lần trước mà lại nằm khuất bên dưới. Chạm vào là tới chỗ đổi. */
export function dongNhan() {
  const { kieuId, phong, meId } = layKho();
  const diem = layDiem();
  const so = phong.trim();
  const ten = diem?.ten.split(', ')[0];
  const thieu = !diem ? { sanh: 'Chọn sảnh', phong: 'Chọn nhà' }[kieuId] ?? 'Chọn nơi nhận' : diem.hoi && !so ? `${ten}, chưa ghi phòng` : '';
  const noi = thieu || (diem.hoi ? `${ten}, ${/^\d+$/.test(so) ? 'phòng ' : ''}${so}` : ten);
  const me = ME_GIAO.find((m) => m.id === meId);
  return `<p class="td-nhan"><button type="button"${thieu ? ' class="thieu"' : ''} data-viec="toi-noi"><span class="an-chu">Nơi nhận: </span><span>${sach(noi)}</span></button>${me ? `<button type="button" data-viec="toi-gio"><span class="an-chu">Giờ nhận: </span><span>${me.tu} đến ${me.den}</span></button>` : ''}</p>`;
}
function toiMuc(ten, khoi) {
  const f = $('form-dat');
  const o = f.querySelector(`[name=${ten}]:checked`) ?? f.querySelector(`[name=${ten}]`);
  o.focus({ preventScroll: true });
  (khoi || o.closest('fieldset')).scrollIntoView({ block: 'start', behavior: cuon() });
}

/** "Ký túc xá, tầng 3 nhà N02": tên ở trên, chỗ ở dòng nhỏ. Nơi chưa chọn được thì dòng nhỏ nói vì sao. */
function tenNoi(d) {
  const [ten, ...cho] = d.ten.split(', ');
  const phu = d.vuong || cho.join(', ');
  return `<b>${sach(ten).replace(/ (?=\S{1,3}$)/, '\u00a0')}</b>${phu && `<small>${sach(phu)}</small>`}`;
}
function veNoiNhan(f) {
  const kieu = layKieu();
  const diem = layDiem();
  const cac = cacDiem(kieu);
  const motNoi = cac.length === 1 && diem; // như quầy căng tin: khỏi phải hỏi, chỉ ghi chỗ
  for (const o of f.querySelectorAll('[name=kieuId]')) o.checked = o.value === kieu.id;
  $('hoi-noi').textContent = HOI_NOI[kieu.id] ?? 'Chỗ nào?';
  $('hoi-noi').hidden = Boolean(motNoi) || !kieu.id;
  $('khoi-diem').classList.toggle('mot-noi', Boolean(motNoi));
  veLai($('o-diem'), motNoi ? `<p><b>${sach(motNoi.ten)}</b></p>` : cac.map((d) => oChon('diemId', d.id, false, tenNoi(d), Boolean(d.vuong))).join(''));
  for (const o of $('o-diem').querySelectorAll('input')) o.checked = o.value === diem?.id;
  veLai($('dan-noi'), DAN[kieu.id]?.() ?? '');
  $('khoi-phong').hidden = !diem?.hoi;
  if (!diem?.hoi) return;
  const o = f.elements.phong;
  o.labels[0].textContent = diem.hoi;
  o.placeholder = diem.viDu ? `Ví dụ: ${diem.viDu}` : '';
  $('phong-san').hidden = !diem.phongSan.length;
  veLai($('phong-san'), diem.phongSan.map((p, i) => `<button type="button" data-viec="dien-phong ${i}" aria-pressed="${p === o.value.trim()}">${sach(hoaDau(p))}</button>`).join(''));
}

// ---------- Biểu mẫu ----------
let dauForm = '';
let moNguoi = false; // đang mở ô tên và số điện thoại; có sẵn cả hai rồi thì chỉ hiện một dòng cho gọn
function dungForm() {
  const cac = cacBuoiLuc();
  const moi = JSON.stringify([coKhay(), CO_GUI_THU, KIEU_GIAO.map(({ diem, ...k }) => [k, diem.length > 0]), cac.map((b) => [b.ma, b.homNay, b.chotDon, b.conSuat === 0, b.daLen])]);
  if (moi === dauForm) return;
  dauForm = moi;
  $('form-dat').innerHTML = `
    <fieldset aria-describedby="loi-diem"><legend>Nhận ở đâu?</legend>
      <div class="cach">${KIEU_GIAO.filter((k) => k.diem.length).map((k) => oChon('kieuId', k.id, false, `<b>${sach(k.ten)}</b><small>${chuPhi(k, coKhay())}</small>`)).join('')}</div>
      <div id="khoi-diem"><p class="hoi-noi" id="hoi-noi"></p><p class="loi" id="loi-diem" data-loi="diem" hidden></p>
        <p class="nhac" id="dan-noi"></p>
        <div class="ds-diem" id="o-diem" role="group" aria-labelledby="hoi-noi"></div></div>
      <div id="khoi-phong">${oNhap('phong', 'Phòng số mấy?', 'type="text" autocomplete="off" maxlength="60" enterkeyhint="done"').replace('</label>', '</label><div class="phong-san" id="phong-san" role="group" aria-label="Phòng hay giao tới"></div>')}</div></fieldset>
    <fieldset aria-describedby="loi-me"><legend>Nhận lúc nào?</legend>
      ${cac.length > 1 ? `<div class="hai-buoi">${cac.map((b) => oChon('buoi', b.ma, false, `<b>${hoaDau(ngayDu(b))}</b><small>${!b.daLen ? 'chưa lên món' : b.conSuat === 0 ? 'đã đủ suất' : `đặt trước ${b.chotDon}${b.homNay ? '' : ` ${buoiChot(b)}`}`}</small>`, b.conSuat === 0 || !b.daLen)).join('')}</div>` : ''}
      <div class="ds-me" id="o-me"></div>
      <p class="loi" id="loi-me" data-loi="me" hidden></p></fieldset>
    <fieldset id="khoi-nguoi"><legend id="hoi-nguoi"></legend>
      <p class="nhac-khach" id="nhac-khach"></p>
      <div id="o-email">${oEmail(CO_GUI_THU)}</div>
      <div class="nguoi" id="nguoi-gon"><p></p><button type="button" class="lk" data-viec="sua-nguoi">Sửa<span class="an-chu"> tên và số điện thoại</span></button></div>
      <div id="nguoi-o">${oNhap('ten', 'Tên', 'type="text" autocomplete="name" maxlength="40" enterkeyhint="next"')}
        ${oNhap('sdt', 'Số điện thoại', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="16" enterkeyhint="done"')}</div></fieldset>
    <fieldset>${oNhapDai('ghiChu', 'Lời nhắn cho căng tin <small>không bắt buộc</small>', `rows="2" maxlength="120" autocomplete="off"`)}</fieldset>
    <p class="chua-vao" id="chua-vao">Đăng nhập xong là có sẵn tên và số điện thoại. Khay và nơi nhận vẫn còn nguyên.<span><a class="lk" href="#/dang-nhap">Đăng nhập</a><a class="lk" href="#/dang-ky">Tạo tài khoản</a></span></p>`;
}
export function veForm() {
  dungForm();
  const k = layKho();
  const f = $('form-dat');
  for (const i of f.querySelectorAll('[name=buoi]')) i.checked = !canDongY() && i.value === S.buoi?.ma;
  veLai($('o-me'), ME_GIAO.map((m) => oChon('meId', m.id, false, `<b>${m.tu}</b> đến ${m.den}`)).join(''));
  for (const i of f.querySelectorAll('[name=meId]')) i.checked = i.value === k.meId;
  for (const n of ['phong', 'email', 'ten', 'sdt', 'ghiChu']) if (f.elements[n].value !== k[n]) f.elements[n].value = k[n];
  veNoiNhan(f);
  f.elements.ghiChu.placeholder = !coKhay() ? 'Ví dụ: để đá riêng' : k.khay.some((x) => x.cua.trim()) && Object.keys(k.nuoc).length ? 'Ví dụ: Trà Thái của cô Lan' : 'Ví dụ: ít cơm, không hành'; // khay ghi được của ai, ly nước thì không
  // Căng tin bắt đăng nhập mới cho đặt thì khỏi hỏi tên và số điện thoại, vì đăng ký lại phải gõ lần nữa
  $('khoi-nguoi').hidden = !TOI && !CHO_KHACH;
  $('chua-vao').hidden = Boolean(TOI) || CHO_KHACH;
  $('hoi-nguoi').textContent = khachMoi() ? 'Người nhận' : { quay: 'Ai ra quầy lấy?', '': `Ai nhận ${cheGi()}?` }[k.kieuId] ?? 'Bạn ship gọi cho ai?';
  // Khách không có tài khoản: lần đầu hỏi email ngay đây. Ra quầy lấy thì khỏi hỏi tên và số, nhờ ship thì có số bạn ship mới gọi được, nhưng không bắt buộc
  const khach = Boolean(TOI?.khach);
  const khoiHoi = laKhach() && ['quay', ''].includes(k.kieuId);
  $('o-email').hidden = !khachMoi();
  $('nhac-khach').hidden = !khach;
  veLai($('nhac-khach'), khach ? `${CO_GUI_THU ? 'Hóa đơn gửi về' : 'Email của bạn:'} <b>${sach(TOI.email)}</b> <a class="lk" href="#/tai-khoan">Đổi</a>` : '');
  const tuY = laKhach() ? ' <small>không bắt buộc</small>' : '';
  f.elements.ten.labels[0].innerHTML = `Tên${tuY}`;
  f.elements.sdt.labels[0].innerHTML = `Số điện thoại${tuY}`;
  $('nguoi-gon').hidden = moNguoi || khoiHoi;
  $('nguoi-o').hidden = !moNguoi || khoiHoi;
  $('nguoi-gon').firstElementChild.innerHTML = `<b>${sach(k.ten)}</b>${sach(k.sdt)}`;
}
export const moForm = () => { const { ten, sdt } = layKho(); moNguoi = !TOI || !ten || !sdt; };
export const moLoi = (f) => { if (f.querySelector('#nguoi-o .loi:not([hidden])')) { moNguoi = true; veForm(); } };
export const VIEC_DAT = {
  'toi-noi': () => { const d = layDiem(); toiMuc('kieuId', !d ? layKho().kieuId && $('khoi-diem') : d.hoi && !layKho().phong.trim() && $('khoi-phong')); },
  'toi-gio': () => toiMuc('meId'),
  'sua-nguoi': () => { moNguoi = true; veForm(); $('form-dat').elements.ten.focus(); },
  'dien-phong': (i) => { const phong = layDiem().phongSan[i]; luuThongTin({ phong }); hienLoi($('form-dat'), 'phong', ''); doc(`Đã điền ${phong}.`); },
  'sang-sanh': () => {
    const f = $('form-dat');
    nhoCho();
    chonKieu('sanh');
    veCho(noiCu.get('sanh'));
    for (const o of ['diem', 'phong']) hienLoi(f, o, '');
    f.querySelector('[name=kieuId]:checked').focus({ preventScroll: true });
    duaLen($('khoi-diem'));
    doc('Đã chuyển sang nhận ở sảnh.');
  },
};
