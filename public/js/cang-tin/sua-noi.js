// Hộp sửa nơi nhận của một đơn đang chờ: đổi cách nhận, chỗ, giờ, người nhận, lời nhắn mà không phải huỷ rồi đặt lại.
// Máy tính và điện thoại dùng chung, bố cục từng bên ở css/sua-noi.css. Luật tính tiền ship ở may-chu/don-hang.mjs, hàm suaNoiNhan.
import { maBuoi } from '../chung/chu.js';
import { CAC_BUOI, KIEU_GIAO, TOI, khiTai, taiLai } from './du-lieu.js';
import { MON, cacDiem, chonNoi, chuPhi, hoaDau, kiemNoi, layKho, sach, tenBuoi, tien } from './kho.js';
import { $, bao, dangHien, doc, hienLoi, hoi, oNhap, oNhapDai, toiOLoi } from './manh.js';
import { buoiChot } from './dieu-khien.js';
import { baoHetSua, khiDonDoi, monGon, suaDon, taiDon, tim, veCacKhay } from './don.js';
import { DAU } from './bo-dem.js';
import { anhNuoc } from './hop-ly.js';
import { xuLyPhien } from './tai-khoan.js';

const O_CHU = ['ten', 'sdt', 'ghiChu'];
const gon = (s) => s.replace(/\s+/g, ' ').trim();
const o = (ten, giaTri, trong, khoa = false) => `<label><input type="radio" name="${ten}" value="${sach(giaTri)}"${khoa ? ' disabled' : ''}><span>${trong}</span></label>`;
/** Chỉ bày cách nhận mà người này có ít nhất một chỗ xem được. */
const cacKieu = () => KIEU_GIAO.filter((k) => cacDiem(k).length);

let hop = null;
let dang = null; // đơn đang sửa: { id, cu: các ô lúc mở, phong: { mã nơi: tên phòng đã gõ }, ep: tổng tiền máy chủ vừa báo lại, gui: đang gửi }

function dung() {
  hop = document.createElement('dialog');
  hop.className = 'sn';
  hop.setAttribute('aria-labelledby', 'sn-ten');
  document.body.append(hop);
  hop.addEventListener('cancel', (e) => { e.preventDefault(); thoi(); });
  let nhanNgoai = false; // phần trong phủ kín hộp nên bấm trúng hop là bấm ra ngoài; phải nhấn và thả đều ở ngoài, để bôi chữ quá tay không đóng hộp
  hop.addEventListener('pointerdown', (e) => { nhanNgoai = e.target === hop; });
  hop.addEventListener('click', (e) => {
    if (e.target.closest('.sn-dong, [data-thoi]') || (e.target === hop && nhanNgoai)) { thoi(); return; }
    const goiY = e.target.closest('[data-phong]');
    if (!goiY) return;
    form().elements.phong.value = goiY.dataset.phong;
    hienLoi(form(), 'phong', '');
    capNhat();
  });
  hop.addEventListener('input', ({ target: x }) => {
    if (x.name === 'kieuId') { veNoi(); hienLoi(form(), 'diem', ''); }
    if (x.name === 'diemId') { vePhong(); hienLoi(form(), 'diem', ''); }
    hienLoi(form(), x.name === 'meId' ? 'me' : x.name, '');
    dang.ep = null;
    capNhat();
    const moRa = { kieuId: '.sn-noi', diemId: '.sn-phong' }[x.name]; // câu hỏi kế tiếp vừa mở ra ở dưới
    if (moRa) hop.querySelector(moRa).scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  // Điện thoại: phím Xong chỉ hạ bàn phím, để người sửa kịp xem tổng tiền mới rồi mới bấm lưu
  hop.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.target.matches('input:not([type=radio])') && matchMedia('(pointer: coarse)').matches) { e.preventDefault(); e.target.blur(); } });
  hop.addEventListener('submit', (e) => { e.preventDefault(); luu(); });
  hop.addEventListener('close', () => {
    const { id } = dang;
    dang = null;
    (dangHien(`[data-viec="sua-noi ${id}"]`) ?? $('tieu-de')).focus({ preventScroll: true }); // đơn vừa vẽ lại nên nút cũ không còn
  });
  // Đang mở hộp mà căng tin bắt đầu làm đơn, hay giá ship vừa đổi
  khiDonDoi(() => {
    if (!dang || dang.gui) return;
    capNhat();
    if (tim(dang.id)?.huyDuoc === false) loiChung('Căng tin vừa bắt đầu làm đơn này nên không sửa được nữa.');
  });
  khiTai(() => { if (dang) capNhat(); });
  // Bàn phím điện thoại mở ra làm màn thấp lại: giữ ô đang gõ ở giữa phần còn thấy
  addEventListener('resize', () => { const o = document.activeElement; if (hop.contains(o) && o.matches('textarea, input:not([type=radio])')) o.scrollIntoView({ block: 'center' }); });
}
const form = () => hop.querySelector('form');
const daChon = (ten) => hop.querySelector(`[name=${ten}]:checked`)?.value ?? '';
const chon = (ten, giaTri) => { for (const i of hop.querySelectorAll(`[name=${ten}]`)) i.checked = i.value === giaTri && !i.disabled; };
const kieuDang = () => KIEU_GIAO.find((k) => k.id === daChon('kieuId'));
const diemDang = () => { const k = kieuDang(); return k && cacDiem(k).find((d) => d.id === daChon('diemId') && !d.vuong); };
/** Cùng cách nhận thì giữ phí lúc đặt, đổi cách nhận thì theo phí bây giờ. */
const phiCua = (d, kieu) => (kieu.id === d.kieu ? d.phi : kieu.phi);

/** Hình các khay của đơn, đơn chỉ có nước thì ảnh ly. */
const hinhDon = (d) => veCacKhay(d).slice(0, 4).join('') || [...new Set(d.dong.map((g) => anhNuoc(MON.get(g.mon[0]?.id), true)).filter(Boolean))].slice(0, 2).map((a) => `<img src="${a}" alt="">`).join('');
/** Mở hộp cho đơn d. */
export function moSuaNoi(d) {
  if (!d.huyDuoc) { baoHetSua('Đơn này không sửa được nữa.'); return; }
  if (!hop) dung();
  dang = { id: d.id, phong: { [d.diemId]: d.phong }, ep: null, gui: false };
  const gioNhan = CAC_BUOI.find((b) => b.ma === maBuoi(d))?.meGiao ?? [d.me];
  hop.innerHTML = `<form class="sn-trong" novalidate>
    <div class="sn-dau"><h2 id="sn-ten" tabindex="-1">Sửa thông tin nhận</h2><p>Phiếu ${d.so}, ${tenBuoi(d)}. Sửa được trước ${d.chotDon}${buoiChot(d).endsWith('nay') ? '' : ` ${buoiChot(d)}`}.</p></div>
    <div class="sn-than">
      <fieldset><legend>Nhận ở đâu?</legend><div class="sn-o sn-kieu">${cacKieu().map((k) => o('kieuId', k.id, `<b>${sach(k.ten)}</b><i></i>`)).join('')}</div></fieldset>
      <fieldset class="sn-noi" aria-describedby="sn-loi-diem"><legend></legend><p class="loi" id="sn-loi-diem" data-loi="diem" hidden></p><div class="sn-o sn-diem"></div><div class="sn-phong"></div></fieldset>
      <fieldset aria-describedby="sn-loi-me"><legend>Nhận lúc nào?</legend><p class="loi" id="sn-loi-me" data-loi="me" hidden></p><div class="sn-o sn-gio">${gioNhan.map((m) => o('meId', m.id, `${m.tu} đến ${m.den}`)).join('')}</div></fieldset>
      <fieldset><legend class="sn-goi-ai"></legend><div class="sn-hai">${oNhap('ten', 'Tên', 'type="text" autocomplete="name" maxlength="40" enterkeyhint="next"', d.ten)}
        ${oNhap('sdt', TOI?.khach ? 'Số điện thoại, không bắt buộc' : 'Số điện thoại', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="16" enterkeyhint="done"', d.sdt)}</div>
        ${oNhapDai('ghiChu', 'Lời nhắn cho căng tin, không bắt buộc', 'rows="2" maxlength="120" placeholder="Ví dụ: ít cơm, không hành"', d.ghiChu)}</fieldset>
    </div>
    <div class="sn-tien">
      <div class="sn-phieu" aria-hidden="true"><p>Phiếu số<b>${d.so}</b></p><p>${sach(monGon(d))}</p><div class="sn-hinh">${hinhDon(d)}</div></div>
      <dl><div><dt>Tiền món</dt><dd>${tien(d.tienMon)}</dd></div><div><dt>Tiền ship</dt><dd class="sn-ship"></dd></div>
        <div class="tong"><dt>Trả khi nhận</dt><dd class="sn-tong"></dd></div></dl>
      <p class="sn-lech"></p>
      <p class="loi loi-chung" hidden></p>
      <button type="submit" class="nut"></button><button type="button" class="lk" data-thoi>Thôi</button>
    </div></form>
    <button type="button" class="sn-dong" aria-label="Đóng">${DAU.cong}</button><div class="an-chu" role="status"></div>`;
  chon('kieuId', d.kieu);
  chon('meId', d.me.id);
  veNoi();
  dang.cu = JSON.stringify(cacO());
  capNhat();
  hop.showModal();
  hop.querySelector('.sn-than').scrollTop = 0;
  hop.querySelector('h2').focus();
}

/** Các chỗ của cách nhận đang chọn. Đúng cách nhận cũ thì chọn sẵn chỗ cũ, cách mới mà chỉ có một chỗ thì chọn hộ. */
function veNoi() {
  const kieu = kieuDang();
  const cac = kieu ? cacDiem(kieu) : [];
  const duoc = cac.filter((d) => !d.vuong);
  hop.querySelector('.sn-noi legend').textContent = { quay: 'Quầy nào?', sanh: 'Sảnh nào?', phong: 'Nhà nào?' }[kieu?.id] ?? 'Chỗ nào?';
  hop.querySelector('.sn-diem').innerHTML = cac.map((d) => { const [ten, ...phu] = d.ten.split(', '); return o('diemId', d.id, `${sach(ten)}${phu.length || d.vuong ? `<small><span class="an-chu">, </span>${sach(d.vuong || phu.join(', '))}</small>` : ''}`, Boolean(d.vuong)); }).join('');
  hop.querySelector('.sn-goi-ai').textContent = kieu?.id === 'quay' ? 'Ai ra quầy lấy?' : 'Bạn ship gọi cho ai?';
  const nay = tim(dang.id);
  chon('diemId', kieu?.id === nay?.kieu ? nay.diemId : duoc.length === 1 ? duoc[0].id : '');
  vePhong();
}
/** Ô phòng, kèm vài tên phòng chạm là điền. Đi đi lại lại giữa các nhà thì tên phòng đã gõ vẫn còn. */
function vePhong() {
  const d = diemDang();
  const khoi = hop.querySelector('.sn-phong');
  khoi.innerHTML = !d?.hoi ? '' : `${oNhap('phong', sach(d.hoi), `type="text" autocomplete="off" maxlength="60" enterkeyhint="done"${d.viDu ? ` placeholder="Ví dụ: ${sach(d.viDu)}"` : ''}`, dang.phong[d.id] ?? '')}
    ${d.phongSan.length ? `<div class="sn-goi" role="group" aria-label="Điền nhanh tên phòng">${d.phongSan.map((p) => `<button type="button" data-phong="${sach(p)}">${sach(hoaDau(p))}</button>`).join('')}</div>` : ''}`;
}

/** Những gì đang điền, gọn như máy chủ sẽ ghi. */
function cacO() {
  const e = form().elements;
  return { kieuId: daChon('kieuId'), diemId: daChon('diemId'), phong: gon(e.phong?.value ?? ''), meId: daChon('meId'), ...Object.fromEntries(O_CHU.map((k) => [k, gon(e[k].value)])) };
}
const coDoi = () => JSON.stringify(cacO()) !== dang.cu;
/** Tổng tiền theo cách nhận đang chọn. */
function tinhTong(d) {
  const kieu = kieuDang();
  return dang.ep ?? d.tienMon + d.suat * (kieu ? phiCua(d, kieu) : d.phi);
}

/** Tiền và nút theo những gì đang chọn. */
function capNhat() {
  const d = tim(dang.id);
  if (!d) return;
  const phong = form().elements.phong;
  if (phong) { dang.phong[diemDang().id] = phong.value; for (const n of hop.querySelectorAll('[data-phong]')) n.setAttribute('aria-pressed', gon(phong.value) === n.dataset.phong); }
  for (const k of cacKieu()) {
    const cho = hop.querySelector(`[name=kieuId][value="${k.id}"] + span i`);
    if (cho) cho.textContent = chuPhi({ phi: phiCua(d, k) }, d.soKhay > 0); // ghi theo suất như trang đặt, cả đơn bao nhiêu thì phiếu vàng đã ghi
  }
  const tong = tinhTong(d);
  const lech = tong - d.tong;
  hop.querySelector('.sn-ship').textContent = tong > d.tienMon ? tien(tong - d.tienMon) : 'Không có';
  hop.querySelector('.sn-tong').textContent = tien(tong);
  const chu = lech ? `${lech > 0 ? 'Thêm' : 'Bớt'} ${tien(Math.abs(lech))} so với trước.` : '';
  const oLech = hop.querySelector('.sn-lech');
  if (oLech.textContent !== chu) { oLech.textContent = chu; doc(`Trả khi nhận ${tien(tong)}. ${chu}`); }
  const nut = form().querySelector('[type=submit]');
  nut.textContent = dang.gui ? 'Đang lưu' : dang.ep ? `Đồng ý, lưu ${tien(tong)}` : 'Lưu thay đổi';
  nut.disabled = !d.huyDuoc;
  if (dang.gui) nut.setAttribute('aria-disabled', 'true'); else nut.removeAttribute('aria-disabled');
}
const loiChung = (chu) => { const p = hop.querySelector('.loi-chung'); p.textContent = chu; p.hidden = !chu; if (chu) doc(chu); };

async function thoi() {
  if (!dang || dang.gui || (coDoi() && !(await hoi('Bỏ những gì vừa sửa?', 'Đơn sẽ giữ nguyên như cũ.', 'Bỏ thay đổi', 'Sửa tiếp')))) return;
  hop.close();
}

async function luu() {
  if (!dang || dang.gui) return;
  const f = form();
  const d = tim(dang.id);
  if (!coDoi()) { hop.close(); return; }
  loiChung('');
  const { kieuId, ...moi } = cacO();
  const loi = kiemNoi({ kieuId, diem: diemDang(), ...moi });
  if (!moi.meId) loi.me = 'Chọn giờ nhận cơm.';
  for (const ten of ['diem', 'phong', 'me', 'ten', 'sdt']) hienLoi(f, ten, loi[ten] ?? '');
  if (Object.keys(loi).length) { toiOLoi(f); return; }

  dang.gui = true;
  hop.querySelector('.sn-than').inert = true;
  capNhat();
  try {
    const don = await suaDon(d, { ...moi, tong: tinhTong(d) });
    if (layKho().diemId === d.diemId) chonNoi({ diemId: don.diemId, phong: don.phong, meId: don.me.id }); // lần đặt sau đừng điền lại chỗ vừa đổi đi
    hop.close();
    bao(`Đã sửa phiếu số ${don.so}: ${don.noi}, ${don.me.tu} đến ${don.me.den}.`);
  } catch (e) { await loiKhiLuu(e, f); } finally {
    if (dang) {
      dang.gui = false;
      hop.querySelector('.sn-than').inert = false;
      capNhat();
      if (f.querySelector('.loi:not([hidden], .loi-chung)')) toiOLoi(f); else f.querySelector('[type=submit]').focus();
    }
  }
}
async function loiKhiLuu(e, f) {
  if (e.trangThai === undefined) { console.error(e); loiChung('Trang gặp trục trặc. Tải lại rồi thử lại nhé.'); return; }
  if (xuLyPhien(e)) { hop.close(); return; }
  if (e.ma === 'khong-sua-duoc') { hop.close(); baoHetSua(e.message); taiDon(); return; }
  if (e.trangThai === 404) { hop.close(); bao(e.message); taiDon(); return; }
  if (e.ma === 'doi-gia') {
    await Promise.all([taiLai(true), taiDon()]);
    dang.ep = e.than.tong;
    loiChung(`Tiền ship vừa đổi, tổng giờ là ${tien(e.than.tong)}. Đồng ý thì bấm nút lần nữa.`);
    return;
  }
  if (e.ma === 'doi-noi') { await taiLai(true); veNoi(); chon('diemId', ''); vePhong(); } // bày lại các chỗ còn nhận và để khách tự chọn, rồi mới ghi lỗi cạnh đó
  const sot = Object.entries(e.cacLoi ?? {}).filter(([ten, chu]) => !hienLoi(f, ten, chu));
  if (sot.length || !Object.keys(e.cacLoi ?? {}).length) loiChung(sot[0]?.[1] ?? e.message);
}
