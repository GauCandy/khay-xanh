// Trang Nhân viên: khung, ba màn Bếp, Giao cơm, Lên món, tự cập nhật và mọi nút bấm.
// Địa chỉ dạng #bep, #giao, #mon; đang xem buổi khác buổi đang làm thì có thêm mã buổi: #bep/2026-12-28-toi.
import { $, $$, hienLoi, hopTaiKhoan, vaoCua } from '../chung/noi-bo.js';
import { congNgay, docBuoi, gio, hoaDau, maNgay, ngayNgan, sach, TEN_CA, thuNgay } from '../chung/chu.js';
import * as bep from './bep.js';
import * as giao from './giao.js';
import * as mon from './mon.js';
import { hopDoiMon } from './doi-mon.js';
import { dauTem, inTem } from './in-tem.js';
import { doiChoNhan, dungLai, giuCho, hep, HINH, hopLyDo, matCho, nhan, nho, va } from './khung.js';
import { chuyenMot, chuyenNhieu, cuaToi, don, ghiTem, luc, monVuong, nghe, tai, truoc, tt } from './kho.js';
import { dsSo, goiBuoi, hopPhieu, thuong } from './phieu.js';
import { chuaChonTieng, coTieng, doiTieng, tinh } from './tieng.js';

const MAN = { bep: ['Bếp', bep], giao: ['Giao cơm', giao], mon: ['Lên món', mon] };
const MOI = 3000; // cứ 3 giây hỏi máy chủ một lần
const MOI_AN = 30000; // tab bị tab khác che thì hỏi thưa hơn, vẫn đủ để đổi số trên tiêu đề và kêu khi có phiếu mới
const cuon = {};  // chỗ đang đọc của từng màn

// ---------- Khung ----------
const khung = (toi) => `<a class="bo-qua" href="#than"></a><header class="dau"><div class="dau-trong">
    <a class="hieu" href="/" title="Về trang đặt cơm" aria-label="Khay Xanh, về trang đặt cơm"><img src="/img/khay-xanh-sang.svg" alt="" width="36" height="36"><span>Khay Xanh</span></a>
    <nav class="man-lk" aria-label="Màn làm việc">${Object.entries(MAN).map(([k, [ten]]) => `<a href="#${k}" data-man="${k}">${ten}<b hidden></b></a>`).join('')}</nav>
    <div class="buoi" role="group" aria-label="Buổi đang xem"><select id="ngay" aria-label="Ngày"></select>
      <div class="ca-lk">${Object.entries(TEN_CA).map(([ca, ten]) => `<a data-ca="${ca}">${hoaDau(ten)}<b hidden></b></a>`).join('')}</div></div>
    <button type="button" class="dau-nut" id="nut-tieng" data-viec="tieng"></button>
    ${toi.vaiTro === 'quan_tri' ? '<a class="dau-nut" href="/quan-tri/">Trang Quản trị</a>' : ''}
    <button type="button" class="dau-nut dau-ten" data-viec="tai-khoan" aria-label="Tài khoản ${sach(toi.ten)}"><i aria-hidden="true">${sach(toi.goi.charAt(0).toUpperCase())}</i><span>${sach(toi.ten)}</span></button>
  </div></header>
  <div id="bao-tren" role="status"></div>
  <main id="than" tabindex="-1">${Object.entries(MAN).map(([k, [ten, tep]]) => `<div data-man="${k}" hidden><h1 class="an-chu">${ten}</h1>${tep.KHUNG}</div>`).join('')}<p class="cap-nhat" id="cap-nhat"></p></main>
  <div class="chan-man"><div class="nhan-o" role="status"><div class="nhan" id="nhan" hidden></div></div><div class="thanh-chon" id="thanh-chon" role="region" aria-label="Phiếu đang chọn" hidden></div></div>`;

const oMan = () => $(`#than > [data-man="${tt.man}"]`);
const diaChi = (man = tt.man, ma = tt.ma) => `#${man}${ma ? `/${ma}` : ''}`;
/** Địa chỉ của buổi đang làm không ghi mã, để tới giờ thì trang tự sang buổi kế tiếp. */
const toiBuoi = (ma, man = tt.man) => diaChi(man, ma === tt.buoi.buoiLam ? '' : ma);

// Mở lại trang thì vào đúng màn hay dùng: bếp vào Bếp, bạn giao cơm vào Giao cơm
// Một máy có khi hai người dùng chung nên nhớ riêng cho từng tài khoản
const oNho = () => `man-${tt.toi.id}`;
const manTruoc = () => { const m = nho.doc(oNho()); return Object.hasOwn(MAN, m) ? m : 'bep'; };

function docDiaChi(moiMo = false) {
  const [man, ma = ''] = location.hash.slice(1).split('/');
  const cu = `${tt.man}/${tt.ma}`;
  cuon[tt.man] = scrollY;
  tt.man = Object.hasOwn(MAN, man) ? man : moiMo ? manTruoc() : tt.man;
  nho.ghi(oNho(), tt.man);
  tt.ma = /^\d{4}-\d\d-\d\d-(trua|toi)$/.test(ma) ? ma : '';
  return cu !== `${tt.man}/${tt.ma}`;
}

// ---------- Vẽ ----------
/** Số phiếu đang đợi ở mỗi màn, của buổi mang mã ma. Nút màn và nút Trưa, Tối cùng lấy số ở đây nên không bao giờ cãi nhau. */
function demViec(ma) {
  const { buoi } = tt;
  if (ma === buoi.ma) {
    const dem = (f) => buoi.don.filter(f).length;
    return { bep: dem((d) => ['moi', 'dang_lam'].includes(d.trangThai)), giao: dem((d) => d.trangThai === 'cho_giao' || (d.trangThai === 'dang_giao' && cuaToi(d))), mon: 0 };
  }
  const b = buoi.cacBuoi.find((x) => x.ma === ma);
  return { bep: b.conBep, giao: b.choGiao + b.toiMang, mon: 0 };
}
function veDau() {
  const { buoi } = tt;
  const so = demViec(buoi.ma);
  for (const a of $$('.man-lk a')) {
    const k = a.dataset.man;
    a.href = diaChi(k);
    if (k === tt.man) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    const b = $('b', a);
    b.hidden = !so[k];
    b.textContent = so[k] || '';
  }
  document.title = `${so[tt.man] ? `(${so[tt.man]}) ` : ''}${MAN[tt.man][0]} ${goiBuoi(buoi)}, Khay Xanh`;
  veBuoi();
  $('.bo-qua').textContent = tt.man === 'bep' ? 'Tới phiếu đầu tiên' : 'Tới phần chính';

  const tren = [];
  if (tt.mat) tren.push(['mat', `<p class="dai dai-mat">${tt.duocLuc ? `Mất kết nối. Đang xem dữ liệu lúc ${gio(tt.duocLuc + tt.lech)}, trang tự nối lại.` : 'Chưa nối được máy chủ. Trang tự thử lại.'}</p>`]);
  if (buoi.ma !== buoi.buoiLam) tren.push(['ngay', `<p class="dai">Bạn đang xem ${goiBuoi(buoi)}. <a href="${diaChi(tt.man, '')}">Về ${goiBuoi(buoi.buoiLam)}</a></p>`]);
  const nghi = mon.daiNghi();
  if (nghi) tren.push(['nghi', nghi]);
  if (tt.man === 'bep' && buoi.ma === buoi.buoiLam && !tt.mat && chuaChonTieng()) tren.push(['tieng', `<p class="dai dai-tieng"><span>Đang tắt tiếng báo phiếu mới</span><button type="button" class="nut" data-viec="bat-tieng">Bật</button><button type="button" class="dau-nut" data-viec="thoi-tieng" aria-label="Cứ để tắt, đừng nhắc nữa">${HINH.dong}</button></p>`]);
  const chua = buoi.cacBuoi.filter((b) => b.nhan && !b.daLen);
  if (chua.length && tt.man !== 'mon') tren.push(['len', `<p class="dai dai-len">Chưa lên món cho ${chua.map((b) => goiBuoi(b)).join(' và ')}, khách chưa đặt được. <a href="${toiBuoi(chua[0].ma, 'mon')}">Lên món</a></p>`]);
  // Phiếu mình còn mang thì nhắc riêng, vì chưa bấm Đã giao là chưa nộp được tiền
  const sot = buoi.cacBuoi.filter((b) => b.conDo && truoc(b.ma, buoi.buoiLam) && b.ma !== buoi.ma);
  const cuaMinh = (b) => tt.caCu.get(b.ma)?.dangGiao.don;
  for (const b of sot.filter(cuaMinh)) tren.push([`sot-${b.ma}`, `<p class="dai">Bạn còn ${cuaMinh(b)} phiếu ${goiBuoi(b)} chưa bấm Đã giao. <a href="${diaChi('giao', b.ma)}">Mở ${goiBuoi(b)}</a></p>`]);
  const khac = sot.filter((b) => !cuaMinh(b));
  if (khac.length) tren.push(['do', `<p class="dai">Chưa giao xong: ${khac.map((b) => `<a href="${diaChi(tt.man === 'giao' ? 'giao' : 'bep', b.ma)}">${b.conDo} phiếu ${goiBuoi(b)}</a>`).join(', ')}</p>`]);
  va($('#bao-tren'), tren);
  // Mất mạng thì các dải báo dính ở mép trên, dòng giờ giao và bảng món phải dính thấp xuống đúng ngần ấy
  $('#than').style.setProperty('--tren', `${tt.mat ? $('#bao-tren').offsetHeight : 0}px`);
  $('#cap-nhat').textContent = `Cập nhật lúc ${gio(tt.duocLuc + tt.lech)}`;
}
/** "T5 31/12": điện thoại chỉ có một hàng cho cả ngày, buổi, chuông và tài khoản. */
const ngayRatNgan = (n) => `${thuNgay(n).startsWith('Chủ') ? 'CN' : `T${new Date(`${n}T00:00:00Z`).getUTCDay() + 1}`} ${ngayNgan(n)}`;
/** Ô chọn ngày và hai nút Trưa, Tối của ngày đó. Số trên nút đếm cùng kiểu với màn đang mở. */
function veBuoi() {
  const { buoi } = tt;
  const muon = tt.ma || buoi.buoiLam; // vừa bấm sang buổi khác, mạng chậm thì nút đổi ngay còn phiếu của buổi cũ mờ đi
  const { ngay } = docBuoi(muon);
  $('#than').classList.toggle('dang-doi', muon !== buoi.ma);
  const chon = $('#ngay');
  const nay = maNgay(luc());
  const duoi = (n) => (hep.matches ? '' : ` ${ngayNgan(n)}`);
  const tenNgay = (n) => (n === nay ? `Hôm nay${duoi(n)}` : n === congNgay(nay, 1) ? `Ngày mai${duoi(n)}` : hep.matches ? ngayRatNgan(n) : thuNgay(n));
  const html = [...new Set(buoi.cacBuoi.map((b) => b.ngay))].map((n) => `<option value="${n}">${tenNgay(n)}</option>`).join('');
  if (chon.vaHtml !== html && document.activeElement !== chon) { chon.innerHTML = html; chon.vaHtml = html; }
  if (document.activeElement !== chon) chon.value = ngay;
  for (const a of $$('.ca-lk a')) {
    const b = buoi.cacBuoi.find((x) => x.ngay === ngay && x.ca === a.dataset.ca);
    a.hidden = !b; // ngày đó căng tin không bán buổi này
    if (!b) continue;
    a.href = toiBuoi(b.ma);
    if (b.ma === muon) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    const so = $('b', a);
    const cho = demViec(b.ma)[tt.man];
    so.hidden = !cho;
    so.textContent = cho || '';
    a.setAttribute('aria-label', `${hoaDau(TEN_CA[b.ca])}${cho ? `, ${cho} phiếu ${tt.man === 'giao' ? 'chưa giao' : 'bếp chưa xong'}` : ''}`);
  }
}
function ve() {
  for (const o of $$('#than > [data-man]')) o.hidden = o.dataset.man !== tt.man;
  if (!tt.buoi) {
    va($('#bao-tren'), tt.mat ? [['mat', '<p class="dai dai-mat">Chưa nối được máy chủ. Trang tự thử lại.</p>']] : []);
    return;
  }
  giuCho($('#than'), () => { veDau(); MAN[tt.man][1].ve(oMan()); });
  if (tt.man !== 'bep') bep.veChon($('#than > [data-man="bep"]'));
  mon.veHopCho();
  veSang();
}
// Phiếu vừa tới sáng viền vài giây, để người đứng xa liếc lên là biết phiếu nào mới
const vuaToi = new Map(); // id phiếu -> hẹn giờ tắt
const oPhieu = (id) => $$(`[data-phieu="${id}"], [data-id="${id}"]`, oMan()).map((o) => o.closest('.ph, .mang, li')).find(Boolean);
function veSang() {
  const nay = [...vuaToi.keys()].map(oPhieu).filter(Boolean);
  for (const o of $$('.vua-toi')) if (!nay.includes(o)) o.classList.remove('vua-toi');
  for (const o of nay) o.classList.add('vua-toi');
}
function sang(ids) {
  for (const id of ids) {
    clearTimeout(vuaToi.get(id));
    vuaToi.set(id, setTimeout(() => { vuaToi.delete(id); veSang(); }, 8000));
  }
  veSang();
}
/** Cuộn tới phiếu. Đang ở Lên món hay mục Nấu thì sang chỗ có phiếu trước đã. */
function xemPhieu(id) {
  const toi = () => {
    if (tt.man === 'bep') bep.doiMuc('dong');
    ve();
    const o = oPhieu(id);
    if (!o) return;
    o.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    sang([id]);
  };
  if (tt.man !== 'mon') { toi(); return; }
  addEventListener('hashchange', toi, { once: true });
  location.hash = diaChi('bep');
}
function veTieng() {
  const o = $('#nut-tieng');
  o.innerHTML = coTieng() ? HINH.chuong : HINH.chuongTat;
  o.setAttribute('aria-pressed', String(coTieng()));
  o.setAttribute('aria-label', 'Kêu khi có phiếu mới');
  o.title = coTieng() ? 'Đang kêu khi có phiếu mới' : 'Đang tắt tiếng';
}

function batTieng(bat) {
  doiTieng(bat);
  veTieng();
  ve();
  nhan(bat ? 'Có phiếu mới là máy kêu.' : 'Đã tắt tiếng.');
}
const cuonMuc = {}; // chỗ đang đọc của mục Nấu và mục Đóng hộp

// ---------- Tự cập nhật ----------
let hen;
let lucGoi = 0;
let dangTai = false;
async function taiLai() {
  if (dangTai && Date.now() - lucGoi < 16000) return;
  clearTimeout(hen);
  dangTai = true;
  lucGoi = Date.now();
  try { await tai(); } finally {
    dangTai = false;
    clearTimeout(hen);
    hen = setTimeout(taiLai, document.visibilityState === 'hidden' ? MOI_AN : tt.mat ? 4000 : MOI);
  }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') taiLai(); });
addEventListener('online', taiLai);
addEventListener('offline', () => { tt.mat = true; ve(); });

function khiCoMoi({ moi = [], sanSang = [], cu = [], roi = '' }) {
  ve();
  // Tem in rồi mà khách sửa nơi nhận hay huỷ thì phải nói ngay, không thì hộp dán tem cũ vẫn đi giao
  const lech = cu.filter((a) => a.tem && a.trangThai !== 'huy' && a.tem === dauTem(a)).map((a) => don(a.id)).filter((d) => d && (d.trangThai === 'huy' || d.tem !== dauTem(d)));
  const [bo] = lech.filter((d) => d.trangThai === 'huy');
  if (bo) nhan(`Phiếu số ${bo.so} vừa huỷ, bỏ tem đã in.`, { loi: true });
  else if (lech.length) nhan(`${hoaDau(dsSo(lech))} vừa sửa, in lại tem nhé.`, { loi: true, nut: 'Xem phiếu', ve: lech[0].id, viec: () => xemPhieu(lech[0].id) });
  if (roi) nhan(`Trang vừa sang ${goiBuoi(tt.buoi)}.`, { nut: `Xem ${goiBuoi(roi)}`, viec: () => { location.hash = diaChi(tt.man, roi); } });
  const ds = tt.man === 'giao' ? sanSang : moi;
  if (!ds.length) return;
  nhan(`${tt.man === 'giao' ? 'Thêm phiếu chờ giao' : 'Phiếu mới'}: ${ds.length > 6 ? `${ds.length} phiếu` : `số ${ds.map((d) => d.so).join(', ')}`}.`, { nhe: true, nut: 'Xem phiếu', ve: ds[0].id, viec: () => xemPhieu(ds[0].id) });
  sang(ds.map((d) => d.id));
  tinh();
}

// ---------- Việc của từng nút ----------
const LUI = { dang_lam: 'moi', cho_giao: 'dang_lam', dang_giao: 'cho_giao' };
const DA = { dang_lam: 'Đang đóng', cho_giao: 'Đã đóng xong', dang_giao: 'Đã nhận giao' };
const baoLoi = (e) => { if (e.trangThai === undefined) { hienLoi(null, e); return; } nhan(e.message, { loi: true }); };

/** Chuyển rồi báo kèm nút Hoàn tác. them: câu nói thêm sau dòng báo. */
async function chuyen(ds, den, them = '') {
  if (!ds.length) return;
  const daBiet = new Set(ds.filter((d) => monVuong(d).length).map((d) => d.id));
  const { xong, hong } = ds.length === 1 ? { xong: [await chuyenMot(ds[0], den)].filter(Boolean), hong: [] } : await chuyenNhieu(ds, den);
  const sot = hong.length ? ` ${hoaDau(dsSo(hong.map((h) => don(h.id)).filter(Boolean)))} đã có người khác bấm trước.` : '';
  if (!xong.length) { if (sot) nhan(hong.length === 1 ? hong[0].loi : sot.trim(), { loi: true }); return; }
  // Máy khác vừa báo hết mà máy này chưa kịp biết: hộp có khi đủ món rồi nên không chặn, chỉ nhắc xem lại
  const vuaHet = den === 'dang_giao' ? [] : xong.filter((d) => d.het.length && !daBiet.has(d.id));
  const nhac = vuaHet.length ? `${hoaDau(dsSo(vuaHet))} có ${[...new Set(vuaHet.flatMap((d) => d.het))].map(thuong).join(', ')} vừa hết, xem lại hộp.` : '';
  nhan(nhac || `${DA[den]} ${dsSo(xong)}.${sot}${them}`, { nut: 'Hoàn tác', loi: Boolean(nhac), ve: xong[0].id, viec: () => lui(xong) });
}
async function lui(ds) {
  try {
    const { xong, hong } = await chuyenNhieu(ds, LUI[ds[0].trangThai]);
    if (hong.length) nhan(hong.length === 1 ? hong[0].loi : `${hoaDau(dsSo(hong.map((h) => don(h.id)).filter(Boolean)))} đã sang bước khác nên không hoàn tác được.`, { loi: true });
    else if (xong.length) nhan(`Đã trả lại ${dsSo(xong)}.`);
  } catch (e) { baoLoi(e); }
}

const VIEC = {
  'tai-khoan'() {
    hopTaiKhoan(tt.toi, `<p class="hop-lk"><a class="lk" href="/">Trang đặt cơm</a>${tt.toi.vaiTro === 'quan_tri' ? '<a class="lk" href="/quan-tri/">Trang Quản trị</a>' : ''}</p>`);
  },
  tieng() { batTieng(!coTieng()); },
  'bat-tieng': () => batTieng(true),
  'thoi-tieng'() { doiTieng(false); ve(); nhan('Bấm hình chuông ở đầu trang khi cần bật tiếng.'); },
  'muc-bep'(nut) {
    if (nut.dataset.muc === bep.mucBep()) return;
    cuonMuc[bep.mucBep()] = scrollY;
    bep.doiMuc(nut.dataset.muc);
    ve();
    scrollTo({ top: cuonMuc[nut.dataset.muc] ?? 0, behavior: 'instant' });
  },
  'chuyen-nau'(nut) { bep.doiChuyen(nut.dataset.k); ve(); },
  'doi-mon': (nut, d) => { if (d) hopDoiMon(d); },
  'chi-tiet': (nut, d) => { if (d) hopPhieu(d); },
  buoc: (nut, d) => chuyen([d], d.trangThai === 'moi' ? 'dang_lam' : 'cho_giao'),
  // Hộp chi tiết có thể mở đã lâu: gửi đúng bước ghi trên hộp, phiếu đã đi tiếp thì máy chủ báo chứ không lùi nhầm
  lui: async (nut, d) => { nut.closest('dialog').close(); await lui([{ ...d, trangThai: nut.dataset.tu }]); },
  huy(nut, d) {
    nut.closest('dialog')?.close();
    hopLyDo(`Huỷ phiếu số ${d.so} ${goiBuoi(d)}`, `${d.ten}, ${d.sdt}. Huỷ rồi không lấy lại được, người đặt sẽ thấy lý do này.`,
      ['Khách gọi xin huỷ', 'Hết món, khách không đổi món khác', 'Khách đặt trùng'], 'Huỷ đơn', async (lyDo) => {
        if (await chuyenMot(don(d.id) ?? d, 'huy', { lyDo })) nhan(`Đã huỷ phiếu số ${d.so}.`);
      });
  },
  'chon-het'(nut) {
    const ids = nut.dataset.ids.split(' ').map(Number);
    const bo = ids.every((i) => tt.chon.has(i));
    for (const i of ids) if (bo) tt.chon.delete(i); else tt.chon.add(i);
    ve();
  },
  'bo-chon'(nut, d, phim) {
    const cuoi = [...tt.chon].at(-1);
    tt.chon.clear();
    ve();
    $(`[data-chon="${cuoi}"]`)?.focus({ preventScroll: !phim });
  },
  async nhieu(nut) {
    const { tu } = nut.dataset;
    const chon = [...tt.chon].map(don).filter((d) => d?.trangThai === tu);
    const vuong = chon.filter((d) => monVuong(d).length); // còn phải gọi khách thì chưa đóng được, giữ lại phần chọn
    const ds = chon.filter((d) => !vuong.includes(d));
    const sot = vuong.length ? `${hoaDau(dsSo(vuong))} có món đã hết, gọi khách trước đã.` : '';
    if (!ds.length) { nhan(sot, { loi: true }); return; }
    await chuyen(ds, tu === 'moi' ? 'dang_lam' : 'cho_giao', sot && ` ${sot}`);
    for (const d of ds) tt.chon.delete(d.id);
    ve();
  },
  'in-mot': (nut, d) => { nut.closest('dialog')?.close(); return inVaNho([d]); },
  async 'in-nhieu'() {
    const ds = [...tt.chon].map(don).filter(Boolean);
    const chua = ds.filter((d) => d.tem !== dauTem(d));
    const k = !chua.length || chua.length === ds.length ? 'het' : await mon.hoiChon('In tem', `<p>${hoaDau(dsSo(ds.filter((d) => !chua.includes(d))))} đã in tem rồi.</p>`, [['chua', `In ${chua.length} phiếu chưa in`], ['het', `In lại cả ${ds.length} phiếu`]]);
    if (k) await inVaNho(k === 'chua' ? chua : ds);
  },
  nhan: (nut) => chuyen(nut.dataset.ids.split(' ').map(don).filter((d) => d?.trangThai === 'cho_giao'), 'dang_giao'),
  ...giao.VIEC,
  ...mon.VIEC,
};
async function inVaNho(ds) { inTem(ds); await ghiTem(ds.map((d) => ({ id: d.id, dau: dauTem(d) }))); }
const DOI_CHO = new Set(['buoc', 'nhieu', 'nhan', 'de-lai']); // bấm xong phiếu dồn chỗ, chạm liền hai cái dễ trúng nhầm phiếu kế bên
let khoaToi = 0;

async function bam(e) {
  const nut = e.target.closest('[data-viec]');
  if (!nut || nut.getAttribute('aria-busy')) return;
  const { viec, id } = nut.dataset;
  if (DOI_CHO.has(viec) && e.timeStamp < khoaToi) return;
  const phim = e.detail === 0; // bấm bằng Enter hay phím cách
  const cua = id || [...tt.chon].at(-1);
  nut.setAttribute('aria-busy', 'true'); // không dùng disabled: nút đang chọn bằng bàn phím sẽ bị mất chỗ
  try { await VIEC[viec](nut, id && don(id), phim); } catch (loi) { baoLoi(loi); } finally {
    nut.removeAttribute('aria-busy');
    if (phim && matCho()) dungLai(cua);
    if (DOI_CHO.has(viec)) khoaToi = performance.now() + 350;
  }
}

vaoCua('nhan_vien', (toi) => {
  tt.toi = toi;
  document.body.innerHTML = khung(toi);
  docDiaChi(true);
  veTieng();
  hep.addEventListener('change', ve);
  ve();
  nghe(khiCoMoi);
  taiLai();
  document.addEventListener('click', bam);
  $('.bo-qua').addEventListener('click', (e) => { e.preventDefault(); ($$('.ph input', oMan()).find((o) => o.checkVisibility()) ?? $('#than')).focus(); });
  // Phiếu mở hộp có thể đã rời màn, đóng hộp thì đưa bàn phím về hộp còn mở bên dưới hoặc phần nội dung thay vì về đầu trang
  document.addEventListener('close', () => { doiChoNhan(); if (document.activeElement === document.body) ($('dialog[open] [data-viec]') ?? $('#than')).focus({ preventScroll: true }); }, true);
  // Bấm lại màn đang mở thì về đầu trang, như các ứng dụng trên điện thoại
  document.addEventListener('click', (e) => { if (e.target.closest('.man-lk [aria-current]')) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'nau-du') { bep.doiDu(e.target.value); e.target.blur(); ve(); } else if (e.target.id === 'ngay') {
      const cac = tt.buoi.cacBuoi.filter((b) => b.ngay === e.target.value);
      e.target.blur();
      // Về hôm nay thì vào buổi đang làm, ngày khác thì giữ nguyên đang xem trưa hay tối
      const b = cac.find((x) => x.ma === tt.buoi.buoiLam) ?? cac.find((x) => x.ca === tt.buoi.ca) ?? cac[0];
      location.hash = toiBuoi(b.ma);
    } else if (e.target.dataset.chon) {
      const id = Number(e.target.dataset.chon);
      if (e.target.checked) tt.chon.add(id); else tt.chon.delete(id);
      ve();
    }
  });
  addEventListener('hashchange', () => {
    const maCu = tt.ma;
    if (!docDiaChi()) return;
    if (maCu !== tt.ma) tt.chon.clear();
    if (tt.buoi) ve();
    scrollTo({ top: maCu === tt.ma ? cuon[tt.man] ?? 0 : 0, behavior: 'instant' });
    dangTai = false;
    taiLai();
  });
  setInterval(() => { if (tt.buoi && document.visibilityState === 'visible') ve(); }, 30000); // giờ còn lại vẫn chạy khi mất mạng
});
