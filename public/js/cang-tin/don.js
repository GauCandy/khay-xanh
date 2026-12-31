// Đơn đã đặt: lấy từ máy chủ, tự cập nhật khi còn đơn đang chờ, sửa nơi nhận, huỷ, chấm sao. Đặt lại món thì động tới phiếu nên nằm ở dieu-khien.js. Cách bày trên máy tính ở xem-don.js, trên điện thoại ở ../dien-thoai/don.js.
import { goi } from '../chung/goi.js';
import { gio, maNgay, ngayGio } from '../chung/chu.js';
import { CO_GUI_THU, SDT_CANG_TIN, THU, TOI, bayGio, datToi, hen, taiLai } from './du-lieu.js';
import { veKhay } from './khay-mon.js';
import { MON, hoaDau, sach, tien } from './kho.js';
import { $, bao, doc, hoi } from './manh.js';
import { moSuaNoi } from './sua-noi.js';
import { xuLyPhien } from './tai-khoan.js';

export const BUOC = [['moi', 'Đã đặt'], ['dang_lam', 'Căng tin đang đóng hộp'], ['cho_giao', 'Đã xong, chờ bạn ship'], ['dang_giao', 'Đang mang tới chỗ bạn'], ['xong', 'Đã nhận cơm']];
/** Tự ra quầy lấy thì không có bước đang mang tới. */
const BUOC_QUAY = [['moi', 'Đã đặt'], ['dang_lam', 'Căng tin đang đóng hộp'], ['cho_giao', 'Xong rồi, mời bạn ra quầy lấy'], ['xong', 'Đã nhận cơm']];
const buocCua = (d) => (d.kieu === 'quay' ? BUOC_QUAY : BUOC);
/** Đơn chỉ có nước thì câu chữ nói về nước, không nói cơm. */
export const theoDon = (d, chu) => (d.soKhay ? chu : chu.replace('đóng hộp', 'pha nước').replace(/cơm/g, 'nước'));
/** Tên trạng thái của một đơn, nói theo cách nhận của đơn đó. */
export const tenTT = (d) => theoDon(d, buocCua(d).find(([ma]) => ma === d.trangThai)?.[1] ?? (d.kieu === 'quay' && d.trangThai === 'khong_nhan' ? 'Chưa ra lấy cơm' : TEN[d.trangThai]));
export const TEN = { ...Object.fromEntries(BUOC), huy: 'Đơn đã huỷ', khong_nhan: 'Không giao được' };
const KHACH_HUY = 'Khách tự huỷ'; // lý do máy chủ ghi khi chính người đặt huỷ
export const dangCho = (d) => ['moi', 'dang_lam', 'cho_giao', 'dang_giao'].includes(d.trangThai);

// ---------- Lấy đơn ----------
let ds = null; // null là chưa lấy được lần nào
let cua = null; // danh sách đang giữ là của tài khoản nào
let hong = ''; // câu báo khi chưa lấy được
/** Các đơn, null là chưa lấy được lần nào. */
export const layDs = () => ds;
export const layHong = () => hong;
const le = new Map(); // đơn cũ không nằm trong 100 đơn gần nhất
const nghe = new Set();
export const khiDonDoi = (f) => nghe.add(f);
const baoDoi = () => { for (const f of nghe) f(); };

const vuaHuy = new Set();
export const soCho = () => (ds ?? []).filter((d) => dangCho(d) || (THU && vuaHuy.has(d.id))).length;
/** Đơn này theo bản mới nhất đang giữ, null nếu chưa có. */
export const tim = (id) => ds?.find((d) => d.id === id) ?? le.get(id) ?? null;
let lanNhan = 0; // tăng mỗi lần nhận đơn, để danh sách tải dở từ trước không ghi đè lên đơn mới hơn
/** Vừa đặt, sửa, huỷ hay chấm xong: máy chủ trả về cả đơn nên khỏi tải lại. */
export function nhanDon(don) {
  lanNhan++;
  le.delete(don.id);
  ds = ds?.some((d) => d.id === don.id) ? ds.map((d) => (d.id === don.id ? don : d)) : [don, ...(ds ?? [])];
  baoDoi();
  henTiep();
}

const chuBuoc = (d) => `Phiếu số ${d.so}: ${tenTT(d).toLowerCase()}.`;

let dangTai = null;
/** Lấy danh sách đơn. Đơn nào vừa chuyển bước thì báo cho người đặt biết. */
export function taiDon() {
  dangTai ??= (async () => {
    const ai = TOI && !TOI.phaiDoiMatKhau ? TOI.id : null; // còn mật khẩu tạm thì máy chủ chưa cho xem đơn
    if (ai !== cua) { ds = null; le.clear(); cua = ai; hong = ''; }
    if (!ai) { baoDoi(); return; }
    try {
      let don;
      let lan;
      do { lan = lanNhan; ({ don } = await hen(goi('GET', '/api/don'))); } while (lan !== lanNhan && (TOI?.id ?? null) === ai);
      if ((TOI?.id ?? null) !== ai) return;
      const cu = ds;
      ds = don;
      hong = '';
      const doi = cu && don.find((d) => { const t = cu.find((x) => x.id === d.id); return t && t.trangThai !== d.trangThai; });
      if (doi) {
        const chu = chuBuoc(doi);
        if (location.hash === `#/don/${doi.id}`) doc(chu); else bao(chu, { ten: 'Xem đơn', viec: `xem-don ${doi.id}` }); // đang mở đúng đơn thì trang tự đổi rồi
      }
    } catch (e) {
      if ((TOI?.id ?? null) !== ai) return; // lỗi của tài khoản vừa rời đi, không đụng tới người đang đăng nhập
      if (e.trangThai === 401) { ds = null; if (/^#\/(don|tai-khoan|bo-sung|doi-mat-khau)/.test(location.hash)) xuLyPhien(e); else datToi(null); return; }
      if (!ds) hong = e.message;
    }
    baoDoi();
  })().finally(() => {
    dangTai = null;
    if (TOI && !TOI.phaiDoiMatKhau && TOI.id !== cua && !hong) { cua = TOI.id; ds = null; taiDon(); } else henTiep(); // vừa đổi tài khoản trong lúc đang tải
  });
  return dangTai;
}

// Còn đơn đang chờ thì hỏi lại mười giây một lần, đơn của buổi khác thì thưa hơn. Tab ẩn thì nghỉ, mở lại thì hỏi ngay.
let henLai;
function henTiep() {
  clearTimeout(henLai);
  henXemDon();
  const cho = (ds ?? []).filter(dangCho);
  if (document.hidden || !cho.length) return;
  const gan = location.hash.startsWith('#/don') || cho.some((d) => d.ngay <= maNgay(bayGio()));
  henLai = setTimeout(taiDon, gan ? 10000 : 60000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) henTiep(); else if (TOI) taiDon(); });

// Đang mở trang của một đơn chưa xong thì hỏi riêng đơn đó ba giây một lần, để bếp vừa bấm là thấy đổi bước. Cả danh sách nặng hơn nhiều nên vẫn theo nhịp trên.
// Tab ẩn thì hỏi thưa chứ không nghỉ, cho tên thẻ tự đổi: người đang làm việc ở thẻ khác biết lúc nào cơm xong mà ra lấy.
let henXem;
/** Người giao bấm nhầm Đã giao thì gỡ được trong hai phút, nên đơn vừa chốt vẫn hỏi thêm một lúc. */
const conDoi = (d) => dangCho(d) || (d.trangThai !== 'huy' && bayGio() - d.suaLuc < 150000);
function henXemDon() {
  clearTimeout(henXem);
  const id = Number(/^#\/don\/(\d+)$/.exec(location.hash)?.[1]);
  const xem = () => { const d = id && TOI ? tim(id) : null; return d && conDoi(d) ? d : null; };
  if (!xem()) return;
  henXem = setTimeout(async () => {
    const lan = lanNhan;
    try {
      const { don } = await hen(goi('GET', `/api/don/${id}`));
      const cu = xem();
      if (cu && lan === lanNhan && JSON.stringify(don) !== JSON.stringify(cu)) { nhanDon(don); if (don.trangThai !== cu.trangThai) doc(chuBuoc(don)); }
    } catch { /* mất mạng hay hết phiên thì lần lấy danh sách kế tiếp lo */ }
    henXemDon();
  }, document.hidden ? 30000 : 3000);
}

// ---------- Mảnh ----------
/** Tiền món và tiền ship. khay: đơn có suất cơm nào không. */
export const dongTien = (t, khay = true) => `<div><dt>Tiền món</dt><dd>${tien(t.tienMon)}</dd></div>
    ${t.tienShip ? `<div><dt>Tiền ship<small>${khay ? `${t.suat} suất, ${tien(t.phi)} một suất` : 'Chỉ có nước, tính như một suất'}</small></dt><dd>${tien(t.tienShip)}</dd></div>` : ''}`;
/** Cả bảng tiền. nhan là chữ trên dòng tổng. */
export const bangTien = (t, nhan, khay = true) => `<dl class="phieu-tien">${dongTien(t, khay)}
    <div class="tong"><dt>${nhan}</dt><dd>${tien(t.tong)}</dd></div></dl>`;
/** Dòng nhỏ dưới tên ly: pha thế nào, và ly này thay cho loại nào đã hết. */
export const phuLy = (g) => { const { goc } = g.mon?.[0] ?? {}; return hoaDau([g.tuyChu, goc && `thay ${goc.charAt(0).toLowerCase()}${goc.slice(1)}`].filter(Boolean).join(', ')); };
/** them(d) trả về HTML ghi chú riêng dưới một dòng. */
export const dongDon = (dong, them = () => '') => `<ul class="phieu-mon phieu-don">${dong.map((d) => `<li><p class="ten">${d.chiTiet ? '' : `${d.sl} `}${sach(d.tenGon ?? d.ten)}${d.chiTiet || phuLy(d) ? `<span>${sach(d.chiTiet || phuLy(d))}</span>` : ''}${them(d)}</p><span>${tien(d.gia * d.sl)}</span></li>`).join('')}</ul>`;
export const nutTel = (so, chu, lop = 'nut') => `<a class="${lop}" href="tel:${sach(so.replace(/[^\d+]/g, ''))}">${chu}</a>`;
/** Căng tin chưa để số thì mời ra quầy, đừng bảo gọi mà không có số nào để gọi. */
export const goiCangTin = (khi) => `<p class="nhac">${khi} thì ${SDT_CANG_TIN ? `gọi căng tin ${nutTel(SDT_CANG_TIN, sach(SDT_CANG_TIN), 'lk')}` : 'ra quầy hỏi căng tin'}.</p>`;
/** Khách không có tài khoản: hóa đơn đã gửi chưa, gửi về đâu. */
export const dongHoaDon = (d) => (!d.email || d.trangThai === 'huy' ? '' : `<p class="nhac hoa-don">${d.daGuiThu ? `Hóa đơn đã gửi về <b>${sach(d.email)}</b>. Chưa thấy thì xem trong mục Thư rác.` : CO_GUI_THU ? `Hóa đơn đang gửi về <b>${sach(d.email)}</b>.` : 'Căng tin chưa gửi được hóa đơn qua email. Bạn chụp lại phiếu này nhé.'}</p>`);
/** Khách sửa mà không kịp: nói vì sao, rồi chỉ chỗ hỏi. */
export const baoHetSua = (viSao) => bao(`${viSao} Cần đổi gấp thì ${SDT_CANG_TIN ? 'gọi' : 'ra quầy hỏi'} căng tin.`, SDT_CANG_TIN ? { ten: 'Gọi', viec: 'goi-cang-tin' } : undefined);

/** "Trứng cút kho, chả cá rán, 1 nước cam". Từ hai khay trở lên thì chỉ đếm: "4 suất cơm, 3 ly nước". */
export const monGon = (d) => {
  if (d.soKhay > 1) { const ly = d.dong.reduce((t, g) => t + (g.loai === 'nuoc' ? g.sl : 0), 0); return `${d.soKhay} suất cơm${ly ? `, ${ly} ly nước` : ''}`; }
  const ta = (sl, ten) => `${sl ? `${sl}\u00a0` : ''}${ten.charAt(0).toLowerCase()}${ten.slice(1)}`;
  const ten = d.dong.flatMap((g) => (g.loai === 'nuoc' ? [ta(g.sl, g.tenGon ?? g.ten)] : g.mon.filter((m) => ['man', 'rau'].includes(m.loai)).map((m) => ta(m.sl > 1 && m.sl, m.ten))));
  return hoaDau(ten.join(', '));
};
// ---------- Một đơn ----------
/** Chữ trên dòng tổng tiền của một đơn. */
export const NHAN_TONG = (d) => ({ xong: 'Đã trả tiền', huy: 'Không phải trả', khong_nhan: 'Không phải trả' }[d.trangThai] ?? theoDon(d, 'Trả khi nhận cơm'));

/** Bước thứ mấy, đếm từ 0, và giờ tới từng bước đã qua. Đơn sang ngày khác thì ghi cả ngày. */
export function cacBuoc(d) {
  const buoc = buocCua(d);
  const toi = buoc.findIndex(([ma]) => ma === d.trangThai);
  const luc = (ma) => { const s = ma === 'moi' ? d.suKien.find((x) => x.trangThai === ma) : d.suKien.findLast((x) => x.trangThai === ma); return s && (maNgay(s.luc) === d.ngay ? gio(s.luc) : ngayGio(s.luc)); };
  return buoc.map(([ma, ten], i) => ({ ma, ten: theoDon(d, ten), qua: i <= toi, dang: i === toi, luc: (i <= toi && luc(ma)) || '' }));
}

/** Đơn bị huỷ hay giao không được: vì sao. */
export function veDung(d) {
  const [cuoi] = d.suKien.slice(-1);
  const luc = cuoi ? `<p class="nhac">Lúc ${ngayGio(cuoi.luc)}.</p>` : '';
  if (d.trangThai === 'huy') {
    if (d.lyDo === KHACH_HUY) return `<p class="don-tin">Bạn đã huỷ đơn này, không phải trả tiền.</p>${luc}`;
    return `<p class="don-tin">Căng tin đã huỷ đơn này, bạn không phải trả tiền.</p><p class="don-ly"><b>Lý do</b>${sach(d.lyDo)}</p>${luc}${goiCangTin('Cần hỏi thêm')}`;
  }
  const vi = d.kieu === 'quay' ? 'Căng tin để phần cơm cho bạn, tới hết giờ mà bạn chưa ra lấy.' : `${d.nguoiGiao ? sach(d.nguoiGiao.ten) : 'Bạn ship'} mang cơm tới mà không gặp được bạn.`;
  return `<p class="don-tin">${theoDon(d, vi)} Bạn không phải trả tiền đơn này.</p><p class="don-ly"><b>${d.kieu === 'quay' ? 'Căng tin ghi lại' : 'Ghi lại lúc giao'}</b>${sach(d.lyDo)}</p>${luc}${goiCangTin('Nếu có nhầm lẫn')}`;
}

// ---------- Chấm sao ----------
const SAO = ['Tệ', 'Chưa ổn', 'Tạm được', 'Ngon', 'Rất ngon'];
const HINH_SAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z"/></svg>';
let suaCham = 0; // id đơn đang mở lại để sửa đánh giá
export const quenCham = () => { suaCham = 0; };
export function veCham(d) {
  const g = d.danhGia;
  if (g && suaCham !== d.id) {
    return `<section class="cham"><h2>Bạn đã chấm bữa này</h2>
      <p class="sao-xem"><span class="an-chu">${g.sao} trên 5 sao, </span>${SAO.map((_, i) => `<i${i < g.sao ? ' class="co"' : ''}>${HINH_SAO}</i>`).join('')}<b>${SAO[g.sao - 1]}</b></p>
      ${g.loi ? `<blockquote>${sach(g.loi)}</blockquote>` : ''}<button type="button" class="lk" data-viec="sua-cham ${d.id}">Sửa đánh giá</button></section>`;
  }
  return `<form class="cham" id="form-cham" data-id="${d.id}" novalidate><fieldset aria-describedby="loi-sao"><legend>${d.soKhay ? 'Bữa này' : 'Nước hôm nay'} thế nào?</legend>
      <div class="sao">${SAO.map((chu, i) => `<label title="${chu}"><input type="radio" name="sao" value="${i + 1}"${g?.sao === i + 1 ? ' checked' : ''} aria-label="${i + 1} sao, ${chu.toLowerCase()}">${HINH_SAO}</label>`).join('')}<b id="sao-chu">${g ? SAO[g.sao - 1] : ''}</b></div>
      <p class="loi" id="loi-sao" hidden></p></fieldset>
    <div class="o-nhap"><label for="cham-loi">Nhắn vài lời cho căng tin, không bắt buộc</label><textarea id="cham-loi" name="loi" rows="3" maxlength="300">${sach(g?.loi ?? '')}</textarea></div>
    <div class="don-viec"><button type="submit" class="nut">${g ? 'Lưu đánh giá' : 'Gửi đánh giá'}</button>${g ? `<button type="button" class="lk" data-viec="sua-cham 0">Thôi</button>` : ''}</div></form>`;
}
document.addEventListener('change', (e) => { if (e.target.name === 'sao') { $('sao-chu').textContent = SAO[e.target.value - 1]; $('loi-sao').hidden = true; } });
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'form-cham') return;
  e.preventDefault();
  const f = e.target;
  const nut = f.querySelector('[type=submit]');
  const loi = (chu) => { $('loi-sao').textContent = chu; $('loi-sao').hidden = false; doc(chu); };
  if (!f.elements.sao.value) { loi('Chọn từ 1 đến 5 sao.'); f.elements.sao[0].focus(); return; }
  nut.disabled = true;
  try {
    const { don } = await hen(goi('POST', `/api/don/${f.dataset.id}/danh-gia`, { sao: Number(f.elements.sao.value), loi: f.elements.loi.value }));
    suaCham = 0;
    nhanDon(don);
    bao('Cảm ơn bạn, căng tin đã nhận được.');
    $('v-don').querySelector('.cham button')?.focus({ preventScroll: true });
  } catch (x) {
    nut.disabled = false;
    if (!xuLyPhien(x)) loi(x.message);
  }
});

/** Hình các khay của đơn. Món không còn trong thực đơn thì không có hình nên bỏ qua. */
export function veCacKhay(d) {
  return d.dong.filter((g) => g.loai === 'suat').map((g) => ({
    mon: g.mon.filter((m) => ['man', 'rau'].includes(m.loai) && MON.has(m.id)).flatMap((m) => Array(m.sl).fill(m.id)), canh: g.mon.find((m) => m.loai === 'canh' && MON.has(m.id))?.id ?? '', com: g.mon.find((m) => m.loai === 'com')?.sl ?? 0,
  })).filter((k) => k.mon.length).map(veKhay);
}

const khongThay = new Set();
let dangTim = 0;
async function timMot(id) {
  if (dangTim === id) return;
  dangTim = id;
  try { le.set(id, (await hen(goi('GET', `/api/don/${id}`))).don); } catch (e) {
    if (!xuLyPhien(e)) { if (e.trangThai === 404) khongThay.add(id); else hong = e.message; }
  }
  dangTim = 0;
  baoDoi();
}

/** Đơn đang hỏi: { don } nếu có, { cho } nếu còn đang hỏi máy chủ, { loi } nếu không tìm ra. */
export function layMot(id) {
  const don = tim(id);
  if (don) return { don };
  if (khongThay.has(id) || hong) return { loi: khongThay.has(id) ? 'Không tìm thấy đơn này trong tài khoản của bạn.' : hong };
  timMot(id);
  return { cho: true };
}

/** Tên lớn ở đầu trang. vuaDat: id đơn vừa đặt xong. */
export function tieuDeDon(id, vuaDat) {
  const d = id && TOI ? tim(id) : null;
  if (!d) return 'Đơn của tôi';
  return id === vuaDat && d.trangThai === 'moi' ? 'Đã đặt xong' : tenTT(d);
}

// ---------- Việc trên trang đơn ----------
/** Sửa nơi nhận của một đơn còn huỷ được. doi là những ô đổi, trong { diemId, phong, meId, ten, sdt, ghiChu, tong }; ô nào không có thì giữ như cũ. */
export async function suaDon(d, doi) {
  const { don } = await hen(goi('PATCH', `/api/don/${d.id}`, { diemId: d.diemId, phong: d.phong, meId: d.me.id, ten: d.ten, sdt: d.sdt, ghiChu: d.ghiChu, tong: d.tong, ...doi }), 20000);
  nhanDon(don);
  return don;
}

export const VIEC_DON = {
  'tai-don': () => { hong = ''; baoDoi(); taiDon(); },
  'xem-don': (id) => { location.hash = `#/don/${id}`; },
  'goi-cang-tin': () => { location.href = `tel:${SDT_CANG_TIN.replace(/[^\d+]/g, '')}`; },
  'sua-cham': (id) => { suaCham = Number(id); baoDoi(); ($('form-cham')?.querySelector('input:checked') ?? $('v-don').querySelector('.cham button'))?.focus(); },
  'sua-noi': (id) => { const d = tim(Number(id)); if (d) moSuaNoi(d); },
  'huy-don': async (id, nut) => {
    const d = tim(Number(id));
    const dongY = await hoi(`Huỷ phiếu số ${d.so}?`, `Căng tin sẽ không làm đơn ${tien(d.tong)} này và bạn không phải ${THU ? 'trã' : 'trả'} tiền. Đổi ý thì đặt đơn mới.`, 'Huỷ đơn', 'Giữ đơn');
    if (!dongY) return;
    if (nut) nut.disabled = true;
    try {
      vuaHuy.add(Number(id));
      nhanDon((await hen(goi('POST', `/api/don/${id}/huy`))).don);
      taiLai(true); // số đơn đã đặt và số suất còn lại của buổi vừa đổi
      bao(`Đã huỷ phiếu số ${d.so}.`);
      $('tieu-de').focus({ preventScroll: true });
    } catch (e) {
      if (nut) nut.disabled = false;
      if (xuLyPhien(e)) return;
      bao(e.message);
      taiDon();
    }
  },
};
