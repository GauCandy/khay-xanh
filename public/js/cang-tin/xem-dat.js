// Trang đặt cơm trên máy tính: biểu mẫu nơi nhận bên trái, phiếu xem lại và nút đặt bên phải. Phần chạy nằm ở dieu-khien.js, cách bày ở css/may-tinh-dat.css.
import { nhomTuy } from '../chung/do-uong.js';
import { CHO_KHACH, CO_GUI_THU, KIEU_GIAO, ME_GIAO, THEM_NUOC, TOI } from './du-lieu.js';
import { MON, cacBuoiLuc, cacDiem, chuPhi, conChon, dongPhieu, hoaDau, khachMoi, laKhach, layDiem, layKho, layKieu, luuThongTin, ngayDu, sach, tenBuoi, tien, tinhTien, vuongKhay, vuongMon } from './kho.js';
import { $, doc, hienLoi, oChon, oEmail, oNhap, veLai } from './manh.js';
import { dem } from './bo-dem.js';
import { anhNuoc } from './hop-ly.js';
import { anh, veKhay } from './khay-mon.js';
import { S, buoiChot, canDongY, chuThieu, nutDat } from './dieu-khien.js';
import { dongTien } from './don.js';

// ---------- Phiếu xem lại ----------
/** Một khay. Hình khay cũng là nút, bấm vào là về sửa đúng khay đó. */
function dongKhay(d) {
  const i = layKho().khay.indexOf(d.khay);
  const { man, rau } = conChon(d.khay);
  const mon = d.chiTiet;
  const thieu = [man && `${man}\u00a0món\u00a0mặn`, rau && `${rau}\u00a0rau`].filter(Boolean).join(', ');
  return `<li class="px-khay"><button type="button" class="px-hinh" data-khay="${i}" aria-label="Sửa ${sach(d.ten)}">${veKhay(d.khay)}<span class="lk">Sửa</span></button>
    <p class="ten">${sach(d.ten)}</p><p class="px-gia">${tien(d.gia)}</p><p class="px-mon">${sach(mon)}</p>
    ${vuongKhay(d.khay).length ? `<p class="px-thieu">${sach(chuThieu(d))}</p>` : thieu ? `<div class="px-thieu"><p>Còn thiếu ${thieu}</p><button type="button" class="nut" data-viec="chon-not ${i}">Chọn nốt</button></div>` : ''}</li>`;
}
/** Một loại ly: bấm vào tên là mở lại hộp chọn, bên phải thêm bớt số ly ngay tại chỗ. */
function dongLy(d) {
  const m = MON.get(d.id);
  const sua = m.anhLon || nhomTuy(m, THEM_NUOC).length;
  const tin = `<img src="${anhNuoc(m, true) || anh(m.anh)}" alt="" width="44" height="44"${m.anhLon ? ' class="chup"' : ''}><span><b>${sach(d.ten)}</b>${vuongMon(m) ? `<span class="thieu">${vuongMon(m)}</span>` : `${d.tuyChu ? `<span>${sach(d.tuyChu)}</span>` : ''}<span>${tien(d.gia * d.sl)}${sua ? '<u>Sửa</u>' : ''}</span>`}</span>`;
  return `<li class="px-ly">${sua ? `<button type="button" class="px-ten" data-viec="sua-ly ${sach(d.ma)}" aria-label="Sửa ${sach(d.ten)}">${tin}</button>` : `<div class="px-ten">${tin}</div>`}${dem(m, d.sl, d.ma)}</li>`;
}
/** Chữ ngắn cuối tên nơi, như N05, không đứng một mình ở hàng sau. */
const dinhCuoi = (ten) => sach(ten).replace(/ (?=\S{1,3}$)/, '\u00a0');
/** Nhận ở đâu, lúc nào: đọc lại một lượt ngay trên phiếu trước khi bấm đặt. */
function nhanO() {
  const { phong, meId } = layKho();
  const diem = layDiem();
  const me = ME_GIAO.find((m) => m.id === meId);
  const so = phong.trim();
  const noi = !diem ? '' : !diem.hoi ? diem.ten : so && `${diem.ten}, ${/^\d+$/.test(so) ? 'phòng ' : ''}${so}`;
  return `<p class="px-noi">${noi ? `<b>${dinhCuoi(noi)}</b>` : `<b class="thieu">${diem ? `${sach(diem.ten)}, chưa ghi phòng` : 'Chưa chọn nơi nhận'}</b>`}${S.buoi ? `${hoaDau(ngayDu(S.buoi))}${me ? `, khoảng ${me.tu} đến ${me.den}` : ''}` : 'Căng tin đang nghỉ'}</p>`;
}
/** Phiếu lúc điền nơi nhận: xem lại rồi đặt. Phiếu dài thì trôi theo trang, riêng tổng tiền và nút dính ở đáy màn. */
export function phieuXemLai() {
  const dong = dongPhieu();
  if (!dong.length) return `<h2 tabindex="-1">Phiếu cơm</h2><p class="phieu-trong">Khay chưa có món nào.</p><a class="nut" href="#/">Chọn món</a>`;
  const nuoc = dong.filter((d) => !d.khay);
  const khay = dong.filter((d) => d.khay);
  const ly = nuoc.reduce((t, d) => t + d.sl, 0);
  const t = tinhTien(dong);
  return `<div class="px-dau"><h2 tabindex="-1">${khay.length ? 'Phiếu cơm' : 'Phiếu nước'}</h2>${dong.length > 1 ? `<p class="px-dem">${[khay.length && `${khay.length} khay`, ly && `${ly} ly nước`].filter(Boolean).join(', ')}</p>` : ''}${nhanO()}</div>
    <ul class="px-ds${khay.length > 1 ? ' nhieu' : ''}">${khay.map(dongKhay).join('')}${nuoc.map(dongLy).join('')}</ul>
    <dl class="phieu-tien px-tien">${dongTien(t, khay.length > 0)}</dl>
    <div class="px-chan"><dl class="phieu-tien"><div class="tong"><dt>${layKho().kieuId ? `Trả khi nhận ${khay.length ? 'cơm' : 'nước'}` : 'Chưa kể tiền ship'}</dt><dd>${tien(t.tong)}</dd></div></dl>${chanDat()}</div>`;
}
function chanDat() {
  const { kieu, nhan, chu } = nutDat();
  const co = S.buoi?.daDat;
  return `${nhan ? `<p class="vuong">${nhan}</p>` : co ? `<p class="px-co">${hoaDau(tenBuoi(S.buoi))} bạn đã có ${co}\u00a0đơn. <a class="lk" href="#/don">Xem lại</a></p>` : ''}${kieu === 'doi-mon' ? `<button type="button" class="nut" data-viec="doi-mon">${chu}</button>`
    : `<button type="submit" class="nut" form="form-dat" id="nut-dat"${kieu === 'khoa' ? ' disabled' : ''}${S.dangGui ? ' aria-disabled="true"' : ''}>${chu}</button>`}`;
}

// Phiếu cao hơn màn thì phải trôi tới hết rồi mới dính lại, nên css cần biết phiếu đang cao bao nhiêu
new ResizeObserver(() => $('phieu').style.setProperty('--cao', `${$('phieu').offsetHeight}px`)).observe($('phieu'));
// Phiếu đang dính mà Shift Tab ngược lên phần đã trôi khỏi màn thì trình duyệt cuộn không tới, phải tự cuộn trang lên
$('phieu').addEventListener('focusin', ({ target: o }) => {
  const y = o.getBoundingClientRect().top;
  if (S.trang.ten === 'dat' && y < 0 && o.matches(':focus-visible')) scrollTo({ top: $('noi-dung').offsetTop + y - $('phieu').getBoundingClientRect().top - 60 });
});

// ---------- Biểu mẫu ----------
const HOI_NOI = { quay: 'Quầy nào?', sanh: 'Sảnh nào?', phong: 'Nhà nào?' };
const NHAC_NOI = { sanh: 'Bạn ship gọi khi tới nơi.', phong: 'Bạn ship gọi khi tới cửa phòng và không vào lớp đang học.' };

/** Bước hai của một câu hỏi: thụt vào, câu hỏi nhỏ và các ô nhỏ. Quên chọn thì câu báo hiện ngay cạnh câu hỏi. */
const buocHai = (ma, hoi, trong) => `<div class="b2">
    <p class="b2-hoi"><b id="ten-${ma}">${hoi}</b><span class="loi" id="loi-${ma}" data-loi="${ma}" hidden></span></p>${trong}</div>`;
const nhomO = (ma, trong) => `<div class="b2-ds" role="radiogroup" aria-labelledby="ten-${ma}">${trong}</div>`;
let dauForm = '';
/** Phiếu chỉ có nước thì câu chữ nói về nước. Phiếu trống thì cứ coi như sắp đặt cơm. */
const laCom = () => { const dong = dongPhieu(); return !dong.length || dong.some((d) => d.khay); };
function dungFormDat() {
  const cac = cacBuoiLuc();
  const moi = JSON.stringify([laCom(), CO_GUI_THU, KIEU_GIAO.map(({ diem, ...k }) => [k, diem.length > 0]), cac.map((b) => [b.ma, b.homNay, b.chotDon, b.conSuat === 0, b.daLen])]);
  if (moi === dauForm) return;
  dauForm = moi;
  $('form-dat').innerHTML = `
    <fieldset aria-describedby="loi-diem"><legend>Nhận ở đâu?</legend>
      <div class="b1">${KIEU_GIAO.filter((k) => k.diem.length).map((k) => oChon('kieuId', k.id, false, `${k.ten}<small>${chuPhi(k, laCom())}</small>`)).join('')}</div>
      ${buocHai('diem', '', `<div id="o-diem"></div>
        <div id="khoi-phong">${oNhap('phong', 'Phòng nào?', 'type="text" autocomplete="off" maxlength="60" enterkeyhint="next"')}<div class="b2-ds" id="phong-san" role="group" aria-label="Phòng hay giao tới"></div></div>
        <p class="nhac" id="nhac-noi"></p>`)}
    </fieldset>
    <fieldset aria-describedby="loi-me"><legend>Nhận lúc nào?</legend>
      ${cac.length > 1 ? `<div class="b1">${cac.map((b) => oChon('buoi', b.ma, false, `${hoaDau(ngayDu(b))}<small>${!b.daLen ? 'Chưa lên món' : b.conSuat === 0 ? 'Đã đủ suất' : `Đặt trước ${b.chotDon}${b.homNay ? '' : ` ${buoiChot(b)}`}`}</small>`, b.conSuat === 0 || !b.daLen)).join('')}</div>` : ''}
      ${buocHai('me', cac.length > 1 ? 'Khoảng mấy giờ?' : cac[0] ? `${hoaDau(tenBuoi(cac[0]))}, khoảng mấy giờ?` : 'Khoảng mấy giờ?', '<div id="o-me"></div>')}
    </fieldset>
    <fieldset><legend id="ten-nguoi"></legend>
      <p class="nhac-dn" id="nhac-dn">Đăng nhập xong là có sẵn tên và số điện thoại, khỏi gõ ở đây. Khay của bạn vẫn còn nguyên.<span><a class="lk" href="#/dang-nhap">Đăng nhập</a><a class="lk" href="#/dang-ky">Tạo tài khoản</a></span></p>
      <p class="nhac-khach" id="nhac-khach"></p>
      <div id="o-email">${oEmail(CO_GUI_THU)}</div>
      <div class="hai-cot" id="o-nguoi">
        ${oNhap('ten', 'Tên', 'type="text" autocomplete="name" maxlength="40" enterkeyhint="next"')}
        ${oNhap('sdt', 'Số điện thoại', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="16" enterkeyhint="next"')}
      </div>
      ${oNhap('ghiChu', 'Lời nhắn cho căng tin, không bắt buộc', 'type="text" autocomplete="off" maxlength="120" enterkeyhint="done"')}
    </fieldset>`;
}
export function veFormDat() {
  dungFormDat();
  const k = layKho();
  const f = $('form-dat');
  for (const i of f.querySelectorAll('[name=kieuId]')) i.checked = i.value === k.kieuId; // gán value trống cho cả nhóm thì ô cũ vẫn sáng, bấm lại không ăn
  for (const i of f.querySelectorAll('[name=buoi]')) i.checked = !canDongY() && i.value === S.buoi?.ma;
  veLai($('o-me'), nhomO('me', ME_GIAO.map((m) => oChon('meId', m.id, false, `${m.tu} đến ${m.den}`)).join('')));
  for (const i of f.querySelectorAll('[name=meId]')) i.checked = i.value === k.meId;
  for (const n of ['phong', 'email', 'ten', 'sdt', 'ghiChu']) if (f.elements[n].value !== k[n]) f.elements[n].value = k[n];
  const coCom = laCom();
  veNoi(k, coCom);
  $('ten-nguoi').textContent = !TOI ? 'Người nhận' : k.kieuId === 'quay' ? 'Ai ra lấy?' : 'Bạn ship gọi cho ai?';
  $('nhac-dn').hidden = Boolean(TOI) || CHO_KHACH;
  veNhacKhach(f, laKhach() ? ['quay', ''].includes(k.kieuId) : !TOI);
  f.elements.ghiChu.placeholder = !coCom ? 'Ví dụ: để đá riêng' : k.khay.some((x) => x.cua.trim()) && Object.keys(k.nuoc).length ? 'Ví dụ: Trà Thái của cô Lan' : 'Ví dụ: ít cơm, không hành'; // khay ghi được của ai, ly nước thì không
}

/** Khách không có tài khoản: lần đầu thì hỏi email ngay đây, lần sau nhắc hóa đơn gửi về đâu. Ra quầy lấy thì khỏi hỏi tên và số, còn nhờ ship thì có số bạn ship mới gọi được, nhưng không bắt buộc. */
function veNhacKhach(f, anO) {
  const khach = Boolean(TOI?.khach);
  $('o-nguoi').hidden = anO;
  $('o-email').hidden = !khachMoi();
  $('nhac-khach').hidden = !khach;
  veLai($('nhac-khach'), khach ? `${CO_GUI_THU ? 'Hóa đơn gửi về' : 'Email của bạn:'} <b>${sach(TOI.email)}</b> <a class="lk" href="#/tai-khoan">Đổi</a>` : '');
  const tuY = laKhach() ? ', không bắt buộc' : '';
  f.elements.ten.labels[0].textContent = `Tên${tuY}`;
  f.elements.sdt.labels[0].textContent = `Số điện thoại${tuY}`;
}
const oDiem = (d) => oChon('diemId', d.id, false, `${dinhCuoi(d.ten)}${d.vuong ? `<small>${d.vuong}</small>` : ''}`, Boolean(d.vuong));
/** Bước hai của nơi nhận: chỉ một nơi, như quầy căng tin, thì ghi luôn địa chỉ, khỏi bắt chọn. */
function veNoi({ kieuId, phong }, coCom) {
  const diem = layDiem();
  const cac = cacDiem(layKieu());
  const mot = cac.length === 1 && diem;
  $('ten-diem').textContent = mot ? hoaDau(diem.ten) : !kieuId ? '' : HOI_NOI[kieuId] ?? 'Nơi nào?';
  veLai($('o-diem'), mot ? (kieuId === 'quay' ? `<p>Tới giờ bạn ra quầy, đọc số phiếu là lấy được ${coCom ? 'cơm' : 'nước'}.</p>` : '') : nhomO('diem', cac.map(oDiem).join('')));
  for (const o of $('o-diem').querySelectorAll('input')) o.checked = o.value === diem?.id;
  $('nhac-noi').textContent = NHAC_NOI[kieuId] ?? '';
  $('khoi-phong').hidden = !diem?.hoi;
  if (!diem?.hoi) return;
  const o = $('form-dat').elements.phong;
  o.labels[0].textContent = diem.hoi;
  o.placeholder = diem.viDu ? `Ví dụ: ${diem.viDu}` : '';
  $('phong-san').hidden = !diem.phongSan?.length;
  veLai($('phong-san'), (diem.phongSan ?? []).map((p, i) => `<button type="button" id="phong-${i}" data-phong="${i}" aria-pressed="${p === phong.trim()}">${sach(hoaDau(p))}</button>`).join(''));
}

// Bấm qua lại giữa các cách nhận, các nhà để so tiền ship thì chỗ đã chọn và phòng đã gõ vẫn còn.
// Nghe hai lần: trước dieu-khien.js để nhớ, sau nó để điền lại
const noiCu = new Map(); // cách nhận -> nơi đã chọn
const phongCu = new Map(); // nơi -> phòng đã gõ
let cuaAi = 0; // những thứ đang nhớ là của tài khoản nào
$('form-dat').addEventListener('input', ({ target: o }) => {
  if (!['kieuId', 'diemId'].includes(o.name)) return;
  const { kieuId, diemId, phong, cua } = layKho();
  if (cua !== cuaAi) { noiCu.clear(); phongCu.clear(); cuaAi = cua; }
  if (diemId) { noiCu.set(kieuId, diemId); phongCu.set(diemId, phong); }
}, true);
$('form-dat').addEventListener('input', ({ target: o }) => {
  const diemId = o.name === 'kieuId' ? noiCu.get(o.value) : o.name === 'diemId' && o.value;
  if (diemId) luuThongTin({ diemId, phong: phongCu.get(diemId) ?? '' });
});

$('form-dat').addEventListener('click', ({ target }) => {
  const phong = layDiem()?.phongSan?.[target.closest('[data-phong]')?.dataset.phong];
  if (!phong) return;
  hienLoi($('form-dat'), 'phong', '');
  luuThongTin({ phong });
  doc(`Đã điền ${phong}.`);
});
