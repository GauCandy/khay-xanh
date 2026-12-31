// Giao diện điện thoại của trang đặt cơm. Khay của người đặt luôn nằm ở đáy màn, chạm vào chậu là món nhảy xuống khay.
// Phần chạy (luật chọn món, giờ chốt, gửi đơn) nằm ở ../cang-tin/dieu-khien.js, dùng chung với bản máy tính. Ở đây chỉ vẽ.
import { coChauDay } from '../chung/chau-day.js';
import { TEN_CA, chuAnhChup, maNgay, ngayNgan } from '../chung/chu.js';
import { NHOM, MUC_SUAT, COM, KHAY_GOI_Y, KIEU_GIAO, KHEN_CHE, DIA_CHI, THEM_NUOC, TOI_DA_COM, TOI_DA_KHAY, SDT_CANG_TIN, LOI_NHAN, TOI, bayGio } from '../cang-tin/du-lieu.js';
import { MON, layKho, tien, sach, hoaDau, tinhTien, vuongMon, vuongKhay, vuongPhieu, layMuc, layKhay, conChon, soLuong, khayThieu, khayTrong, datTenKhay, chanGon, chuPhi, vuongGoiY, daChon, dongPhieu, cacDiem, cacBuoiLuc, tenBuoi, tenKemAi, ngayDu, vuongDat } from '../cang-tin/kho.js';
import { anh, hinhChau, veKhay } from '../cang-tin/khay-mon.js';
import { anhNuoc } from '../cang-tin/hop-ly.js';
import { $, doc, tatBao, veLai } from '../cang-tin/manh.js';
import { coTuy } from '../chung/do-uong.js';
import { DAU, dem } from '../cang-tin/bo-dem.js';
import { bayQuay, chayTien, noiHoi, truotToi } from '../cang-tin/chuyen-dong.js';
import { S, cauChao, chay, chuHan, chuPhaiDoi, doiBuoi, doiMuc, duongLui, nutDat, nutKhiChan, tenDat, toiNhom, veChuaLen } from '../cang-tin/dieu-khien.js';
import { dauTrangVao, tenGoi } from '../cang-tin/tai-khoan.js';
import { dangCho, layDs, soCho, tenTT, tieuDeDon } from '../cang-tin/don.js';
import { VIEC_XEM, quenDon, veDon } from './don.js';
import { VIEC_DAT, dongNhan, moForm, moLoi, veForm, veXemLai } from './dat.js';
import './toi.js';

const TEN_TRANG = document.title;
const O_ANH = new URL('../../img/quang-cao', import.meta.url).pathname;
const itDong = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const telCangTin = () => `tel:${sach(SDT_CANG_TIN.replace(/[^\d+]/g, ''))}`;

// ---------- Đầu trang ----------
function veChonBuoi() {
  const o = $('chon-buoi');
  const cac = S.trang.ten === 'thuc-don' ? cacBuoiLuc() : [];
  o.hidden = cac.length < 2;
  if (o.hidden) return;
  veLai(o, cac.map((b) => `<label><input type="radio" name="chon-buoi" id="buoi-${b.ma}" value="${b.ma}"><span><b>${hoaDau(tenBuoi(b))}</b>${!b.daLen ? 'chưa lên món' : b.conSuat === 0 ? 'đã đủ suất' : `${b.meGiao[0].tu} đến ${b.meGiao.at(-1).den}`}</span></label>`).join(''));
  for (const i of o.querySelectorAll('input')) i.checked = i.value === S.buoi.ma;
  truotToi(o, o.querySelector('input:checked + span'));
}
$('chon-buoi').addEventListener('change', (e) => { doiBuoi(e.target.value); doc(`Đang chọn món cho ${ngayDu(S.buoi)}.`); });

function veDau() {
  const { ten, so } = S.trang;
  let han = '';
  let chu;
  if (ten === 'thuc-don') {
    chu = S.buoi ? cauChao() : 'Căng tin đang nghỉ';
    han = chuHan();
  } else if (ten === 'dat') {
    chu = tenDat();
    han = chuHan();
  } else if (ten === 'don') chu = tieuDeDon(so, S.vuaDat);
  else [chu, han] = dauTrangVao(ten);

  if ($('tieu-de').textContent !== chu) $('tieu-de').textContent = chu;
  if ($('han').textContent !== han) $('han').textContent = han;
  $('han').hidden = !han;
  veChonBuoi();
  document.title = ten === 'thuc-don' ? TEN_TRANG : `${chu}, Khay Xanh`;
  const lui = duongLui();
  $('lui').hidden = !lui;
  if (lui) [$('lui').hash, $('lui').lastElementChild.textContent] = lui;
  veKhung();
}

function veKhung() {
  $('lk-tk').hash = TOI ? '#/tai-khoan' : '#/dang-nhap';
  $('lk-tk').classList.toggle('co', Boolean(TOI));
  $('lk-tk').innerHTML = TOI ? `<span aria-hidden="true">${sach([...tenGoi()][0].toUpperCase())}</span><span class="an-chu">Tài khoản của ${sach(tenGoi())}</span>` : 'Đăng nhập';
  const cho = soCho();
  $('so-don').hidden = !cho;
  $('so-don').innerHTML = `${cho}<span class="an-chu"> đơn đang chờ</span>`;
  $('noi-bo').hidden = !TOI || TOI.vaiTro === 'nguoi_dung' || S.trang.ten !== 'thuc-don';
  $('lk-quan-tri').hidden = TOI?.vaiTro !== 'quan_tri';
  $('loi-nhan').hidden = !LOI_NHAN || S.trang.ten !== 'thuc-don';
  $('loi-nhan').textContent = LOI_NHAN;
  veLai($('dang-cho'), dangChoGan());
  veODau();
}

/** Một dòng nhắc đơn đang chờ. Cùng bữa thì đơn đi xa nhất đứng trước, vì đó là đơn sắp phải ra nhận. */
function dangChoGan() {
  if (S.trang.ten !== 'thuc-don') return '';
  const BUOC = ['moi', 'dang_lam', 'cho_giao', 'dang_giao'];
  const cho = (layDs() ?? []).filter(dangCho).sort((a, b) => a.ngay.localeCompare(b.ngay) || b.ca.localeCompare(a.ca) || BUOC.indexOf(b.trangThai) - BUOC.indexOf(a.trangThai) || a.id - b.id);
  if (!cho.length) return '';
  const toi = cho.find((d) => d.trangThai === 'dang_giao') ?? cho.find((d) => d.kieu === 'quay' && d.trangThai === 'cho_giao');
  const d = toi ?? cho[0];
  const [dam, phu] = !toi && cho.length > 1 ? [`Bạn có ${cho.length} đơn đang chờ`, tenBuoi(d)]
    : d.trangThai === 'dang_giao' ? [`Phiếu ${d.so} đang mang tới`, sach(d.noi)]
    : toi ? [`Phiếu ${d.so} xong rồi`, 'mời bạn ra quầy lấy'] : [`Phiếu ${d.so}`, `${tenTT(d).toLowerCase()}, ${tenBuoi(d)}`];
  return `<a class="sap-toi${toi ? ' gap' : ''}" href="#/don${!toi && cho.length > 1 ? '' : `/${d.id}`}"><b>${dam}</b><span>${phu}</span></a>`;
}

// ---------- Cuối trang: căng tin ở đâu, giao tới đâu, khách nói gì ----------
/** "Sảnh nhà N01, N02, N03, Sân bóng đá": những tên chỉ khác nhau chữ cuối thì gộp lại. Phần sau dấu phẩy là chỉ dẫn, để dành cho lúc đặt. */
function gopTen(ds) {
  const nhom = new Map();
  for (const d of ds) {
    const chu = tenKemAi(d).split(' ');
    const dau = chu.slice(0, -1).join('\u00a0');
    nhom.set(dau, [...(nhom.get(dau) ?? []), chu.at(-1)]);
  }
  return [...nhom].map(([dau, cuoi]) => `${dau}${dau && '\u00a0'}${cuoi.join(', ')}`).join(', ');
}
const SAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z"/></svg>';
const veSao = (n) => `<span class="hang-sao" role="img" aria-label="${n} trên 5 sao">${[1, 2, 3, 4, 5].map((i) => SAO.replace('<svg', `<svg${i <= Math.round(n) ? ' class="co"' : ''}`)).join('')}</span>`;
function veODau() {
  const o = $('o-dau');
  o.hidden = S.trang.ten !== 'thuc-don';
  if (o.hidden) return;
  const theoCa = Object.values(Object.fromEntries(cacBuoiLuc().filter((b) => b.meGiao.length).map((b) => [b.ca, b]).reverse())).sort((a, b) => a.chotDon.localeCompare(b.chotDon));
  const dong = [
    ...theoCa.map((b) => [`Buổi ${TEN_CA[b.ca]}`, `Đặt trước ${b.chotDon}<br>Nhận từ ${b.meGiao[0].tu} đến ${b.meGiao.at(-1).den}`]),
    ...KIEU_GIAO.map((k) => { const ds = cacDiem(k); return ds.length && [sach(k.ten), `${sach(gopTen(ds))}<b>${chuPhi(k)}</b>`]; }).filter(Boolean),
    ['Trả tiền', 'Nhận cơm rồi mới trả'],
  ];
  // Mỗi câu chỉ nêu một lần, lời mới nhất đứng trước
  const loi = KHEN_CHE ? [...new Map(KHEN_CHE.loi.toReversed().map((x) => [x.loi, x])).values()].sort((a, b) => b.luc - a.luc).slice(0, 4) : [];
  veLai(o, `<img class="od-anh" src="${O_ANH}/dt-nha-an.webp" width="1000" height="500" alt="Nhà ăn căng tin giờ trưa, sinh viên đang ngồi ăn" loading="lazy" decoding="async">
    <div class="od-trong"><h2>Căng tin ở đâu</h2>${DIA_CHI ? `<p class="od-cho">${sach(DIA_CHI)}</p>` : ''}
    ${SDT_CANG_TIN ? `<a class="nut nut-vien" href="${telCangTin()}">Gọi căng tin ${sach(SDT_CANG_TIN)}</a>` : ''}
    <dl>${dong.map(([ten, chu]) => `<div><dt>${ten}</dt><dd>${chu}</dd></div>`).join('')}</dl></div>
    ${loi.length ? `<div class="od-khen"><h2>Khách nói gì</h2><p class="od-diem"><b>${KHEN_CHE.tb.toFixed(1).replace('.', ',')}</b>${veSao(KHEN_CHE.tb)}<span>${KHEN_CHE.so} lượt chấm</span></p>
      <ul>${loi.map((x) => `<li><q>${sach(x.loi)}</q><p>${sach(x.ten)}, ${ngayNgan(maNgay(x.luc))}${veSao(x.sao)}</p></li>`).join('')}</ul></div>` : ''}`);
}

// ---------- Quầy: chạm vào chậu là lấy một phần ----------
const MAY_ANH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3.5l1.6-2.4h5.8L16.5 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.3"/></svg>';
/** Món nào nhân viên đã chụp thì có nút máy ảnh ở góc chậu. */
function veChau(m) {
  const hinh = m.anh && !coChauDay(m.anh) && m.bat ? `<img class="bat" src="${anh(m.bat)}" alt="" loading="lazy" decoding="async">` : hinhChau(m);
  return `<li class="chau l-${m.loai}" data-chau="${m.id}">
    <button type="button" class="lay" ${m.loai === 'canh' ? 'data-canh' : 'data-them'}="${m.id}"><span class="chau-anh">${hinh}<i class="cong">${DAU.cong}</i></span>
      <span class="ten">${sach(m.ten)}</span></button>
    <b class="so" aria-hidden="true" hidden></b><span class="het-chu" hidden>Hết</span>
    ${m.loai === 'canh' ? '' : `<button type="button" class="bot" data-bot="${m.id}" aria-label="Bớt ${sach(m.ten)}" hidden>${DAU.tru}</button>`}
    ${m.anhLon ? `<button type="button" class="xem-anh" data-viec="xem-anh ${m.id}" aria-label="Xem ảnh chụp ${sach(m.ten)}">${MAY_ANH}</button>` : ''}</li>`;
}
/** Nước: ảnh chụp ly, cả thẻ là một nút mở hộp chọn. Bớt ly thì làm trên phiếu, vì mỗi ly pha một kiểu. */
const veLy = (m) => `<li class="chau ly" data-chau="${m.id}"><button type="button" class="lay" data-them="${m.id}"><span class="chau-anh"><img${anhNuoc(m) ? '' : ' class="ve"'} src="${anhNuoc(m, true) || anh(m.anh)}" alt="" loading="lazy" decoding="async"><i class="cong">${DAU.cong}</i></span>
    <span class="ten">${sach(m.ten)}</span><span class="phu">${tien(m.gia)}</span></button><b class="so" aria-hidden="true" hidden></b><span class="het-chu" hidden>Hết</span></li>`;

function veNhom(n) {
  if (n.id === 'nuoc') return `<ul class="ds-ly">${n.mon.map(veLy).join('')}</ul>`;
  return `<ul class="quay">${n.id === 'canh' ? veChau(COM) : ''}${n.mon.map(veChau).join('')}</ul>`;
}
/** Dải thấp đầu mục nước, có biển hộp đèn thật của quầy. */
const BIEN = `<div class="bien"><img src="${O_ANH}/bien-quan.webp" width="1252" height="198" alt="Coffee Shop &amp; Cake" loading="lazy"></div>`;
/** Khay làm sẵn: cả hàng là một nút, một chạm là có cả khay. */
const veGoiY = () => `<button type="button" class="goi-y" data-viec="goi-y"><span class="goi-y-khay">${veKhay(KHAY_GOI_Y)}</span>
  <span class="goi-y-chu"><b>Khay làm sẵn ${tien(layMuc(KHAY_GOI_Y.muc).gia)}</b> <span></span></span><span class="goi-y-lay"></span></button>`;

const coCanh = () => NHOM.some((n) => n.id === 'canh' && n.mon.length);
const TEN_NGAN = { nuoc: 'Nước' }; // bốn ô phải vừa bề ngang điện thoại
const nhomBay = () => NHOM.filter((n) => n.mon.length || n.id === 'canh');
let dauQuay = ''; // dấu của thực đơn đang bày, không tính món hết; dấu đổi thì bày lại
function bay() {
  const { buoi } = S;
  const moi = JSON.stringify([buoi?.ma, MUC_SUAT, KHAY_GOI_Y, vuongGoiY() === 'thieu', buoi?.daLen, buoi?.daLen || cacBuoiLuc().map((b) => [b.ma, b.daLen]), NHOM.map((n) => n.mon.map(({ het, ...m }) => m)), Boolean(buoi)]);
  if (moi === dauQuay) return;
  dauQuay = moi;
  document.body.classList.toggle('nghi', !buoi);
  document.body.classList.toggle('chua-len', Boolean(buoi && !buoi.daLen));
  if (!buoi) {
    veLai($('suat'), '');
    $('nhom-lk').innerHTML = '';
    $('cac-nhom').innerHTML = `<div class="rong"><p>Đơn đã đặt vẫn xem được như thường.${SDT_CANG_TIN ? ' Cần gì thì gọi căng tin.' : ''}</p><a class="nut" href="#/don">Xem đơn của tôi</a>${SDT_CANG_TIN ? `<a class="nut nut-vien" href="${telCangTin()}">Gọi ${sach(SDT_CANG_TIN)}</a>` : ''}</div>`;
    return;
  }
  if (!buoi.daLen) {
    veLai($('suat'), '');
    $('nhom-lk').innerHTML = '';
    $('cac-nhom').innerHTML = veChuaLen();
    return;
  }
  veLai($('suat'), `<div class="suat-ds" style="--cot:${MUC_SUAT.length === 4 ? 2 : Math.min(3, MUC_SUAT.length)}" role="radiogroup" aria-label="Chọn suất cơm">${MUC_SUAT.map((m) => `<label class="ve"><input type="radio" name="muc" value="${m.id}"><span><b>${tien(m.gia)}</b>${[m.man && `${m.man}\u00a0mặn`, m.rau && `${m.rau}\u00a0rau`].filter(Boolean).join(', ')}</span></label>`).join('')}</div>
    <p class="suat-nhac">${coCanh() ? 'Cơm, canh' : 'Cơm'} chọn ở dưới, không thêm tiền.</p>${vuongGoiY() === 'thieu' ? '' : veGoiY()}`);
  const cac = nhomBay();
  $('nhom-lk').innerHTML = cac.map((n, i) => `<button type="button" data-toi="${n.id}"${i ? '' : ' aria-current="true"'}>${n.id === 'canh' ? (coCanh() ? 'Cơm canh' : 'Cơm') : TEN_NGAN[n.id] ?? n.ten}<span class="nac" data-nac="${n.id}"></span></button>`).join('');
  const o = document.createElement('div');
  o.innerHTML = cac.map((n) => `<section class="nhom ${n.id}" data-nhom="${n.id}" aria-labelledby="nhom-${n.id}">${n.id === 'nuoc' ? BIEN : ''}<h2 id="nhom-${n.id}" tabindex="-1">${n.id === 'canh' && !coCanh() ? 'Cơm' : n.ten}</h2>${veNhom(n)}</section>`).join('');
  $('cac-nhom').replaceChildren(o);
  bayQuay(buoi.ma);
  khoaMuc = false;
  xemMuc();
}
$('suat').addEventListener('change', (e) => doiMuc(e.target.value));

// ---------- Mục đang xem trên thanh dính ----------
let khoaMuc = false; // vừa bấm một mục: giữ gạch chân ở đúng mục đó tới khi người xem tự cuộn
const danhDauMuc = (id) => {
  for (const b of $('nhom-lk').children) if (b.dataset.toi === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  truotToi($('nhom-lk'), $('nhom-lk').querySelector('[aria-current]'));
};
function xemMuc() {
  if (khoaMuc || !$('nhom-lk').offsetWidth) return;
  const vach = $('nhom-lk').getBoundingClientRect().bottom + 60;
  const cac = [...$('cac-nhom').querySelectorAll('.nhom')];
  if (!cac.length) return;
  danhDauMuc((cac.findLast((o) => o.getBoundingClientRect().top <= vach) ?? cac[0]).dataset.nhom);
}
let choXem = 0;
addEventListener('scroll', () => { choXem ||= requestAnimationFrame(() => { choXem = 0; xemMuc(); }); }, { passive: true });
for (const viec of ['pointerdown', 'wheel', 'keydown']) addEventListener(viec, () => { khoaMuc = false; }, { passive: true, capture: true });
$('nhom-lk').addEventListener('click', (e) => {
  const id = e.target.closest('[data-toi]')?.dataset.toi;
  if (!id) return;
  khoaMuc = true;
  danhDauMuc(id);
  toiNhom(id);
});

/** Cạnh tên nhóm: suất này được mấy món, đã lấy mấy. Nước thì đã lấy mấy ly. */
function veNac() {
  const muc = layMuc(layKhay().muc);
  const con = conChon();
  const nuoc = soLyNuoc();
  for (const o of $('nhom-lk').querySelectorAll('[data-nac]')) {
    const { nac: id } = o.dataset;
    if (id === 'canh') continue; // cơm canh lấy hay không tuỳ khách, không có số phải đủ
    const [tong, lay] = id === 'nuoc' ? [0, nuoc] : [muc[id], muc[id] - con[id]];
    o.classList.toggle('co', lay > 0);
    veLai(o, id === 'nuoc' ? (lay ? `${lay}<span class="an-chu"> ly</span>` : '') : `<span aria-hidden="true">${lay}/${tong}</span><span class="an-chu">, đã lấy ${lay} trên ${tong}</span>`);
  }
}

function veQuay() {
  const { buoi } = S;
  if (!buoi) return;
  const con = conChon();
  for (const o of $('suat').querySelectorAll('input')) o.checked = o.value === layMuc(layKhay().muc).id;
  for (const o of $('cac-nhom').querySelectorAll('[data-chau]')) {
    const m = MON.get(o.dataset.chau);
    const sl = soLuong(m.id);
    const het = Boolean(vuongMon(m));
    const lay = o.querySelector('.lay');
    const bot = o.querySelector('.bot');
    if (bot && !sl && document.activeElement === bot) lay.focus({ preventScroll: true });
    o.classList.toggle('co', sl > 0);
    o.classList.toggle('het', het);
    o.classList.toggle('du', m.loai === 'com' ? sl >= TOI_DA_COM : con[m.loai] <= 0); // suất đã đủ loại này: dấu + mờ đi, vẫn bấm được để mời lên suất
    o.querySelector('.so').hidden = !sl;
    o.querySelector('.so').innerHTML = m.loai === 'canh' ? DAU.tich : m.loai === 'nuoc' ? `${sl}\u00a0ly` : sl;
    o.querySelector('.het-chu').hidden = !het;
    if (bot) bot.hidden = !sl;
    lay.disabled = (het && !(m.loai === 'canh' && sl)) || !buoi.daLen;
    if (m.loai === 'canh') lay.setAttribute('aria-pressed', sl > 0);
    lay.setAttribute('aria-label', `${m.loai !== 'canh' && sl ? 'Lấy thêm' : 'Lấy'} ${m.ten}${m.loai === 'nuoc' ? `, ${tien(m.gia)}` : ''}${het ? ', đã hết' : m.loai !== 'canh' && sl ? `, đang có ${sl}` : ''}`);
  }
  veNac();
  const lay = $('suat').querySelector('.goi-y');
  if (!lay) return;
  lay.disabled = vuongGoiY() === 'het';
  lay.querySelector('b + span').textContent = coKhay() && !lay.disabled ? `Lấy thêm, thành khay ${layKho().khay.filter((k) => k.mon.length).length + 1}` : KHAY_GOI_Y.ten; // cũng cao một dòng, để quầy không xê dịch lúc lấy món đầu tiên
  lay.querySelector('.goi-y-lay').innerHTML = lay.disabled ? 'Hết' : DAU.cong;
}

// ---------- Đi tiếp từ phiếu: dùng ở thanh đáy và trong tờ phiếu ----------
const coKhay = () => layKho().khay.some((k) => k.mon.length);
const soLyNuoc = () => Object.values(layKho().nuoc).reduce((t, n) => t + n, 0);
const chuCon = ({ man, rau }) => [man && `${man}\u00a0mặn`, rau && `${rau}\u00a0rau`].filter(Boolean).join(', ');
/** [nút chính, đường phụ]. Khay còn thiếu món thì mời chọn nốt trước, vì suất vẫn tính đủ tiền; ai muốn đi tiếp thì có đường phụ. */
function nutTiep() {
  if (vuongPhieu().length) return ['<button type="button" class="nut" data-viec="doi-mon">Đổi món</button>', ''];
  if (vuongDat()) return [nutKhiChan(), ''];
  const { khay, dang } = layKho();
  const thieu = khayThieu();
  const [trong] = khayTrong();
  const phu = `<a class="lk" href="#/dat">${S.suaDon ? 'Về trang đặt' : 'Chọn nơi nhận'}</a>`;
  if (khayTrong().includes(dang)) return [`<button type="button" class="nut" data-viec="chon-not ${dang}">Chọn món khay ${dang + 1}</button>`, phu]; // khay đang mở nói trước, xong mới nhắc khay khác
  const k = thieu.find((x) => x.i === dang) ?? (S.suaDon ? null : thieu[0] ?? (trong >= 0 && { i: trong }));
  if (!k) return [`<a class="nut" href="#/dat">${S.suaDon ? 'Xong, về trang đặt' : 'Chọn nơi nhận'}</a>`, ''];
  return [`<button type="button" class="nut" data-viec="chon-not ${k.i}">Chọn nốt ${khay.length > 1 ? `khay ${k.i + 1}` : chuCon(k)}</button>`, phu];
}

// ---------- Khay ở đáy màn ----------
function veDay() {
  const o = $('thanh-duoi');
  const { trang, buoi } = S;
  const { khay, dang } = layKho();
  const dong = dongPhieu();
  const co = dong.length > 0;
  o.hidden = !buoi || !(trang.ten === 'thuc-don' ? buoi.daLen || co : trang.ten === 'dat' && co);
  document.body.classList.toggle('co-day', !o.hidden);
  if (o.hidden) return;
  if (trang.ten === 'dat') {
    o.dataset.kieu = 'dat';
    const { kieu, nhan, chu } = nutDat();
    const { tong, tienShip } = tinhTien();
    veLai(o, `${nhan && `<p class="vuong">${nhan}</p>`}${kieu === 'dat' ? dongNhan() : ''}<p class="td-tong">${layKho().kieuId ? `Trả khi nhận ${coKhay() ? 'cơm' : 'nước'}` : 'Tiền món'}<b>${tien(tong)}</b>${tienShip ? `<small>gồm ${tien(tienShip)} ship</small>` : ''}</p>${kieu === 'doi-mon' ? `<button type="button" class="nut" data-viec="doi-mon">${chu}</button>`
      : `<button type="submit" class="nut" form="form-dat" id="nut-dat"${kieu === 'khoa' ? ' disabled' : ''}${S.dangGui ? ' aria-disabled="true"' : ''}>${chu}</button>`}`);
    return;
  }
  o.dataset.kieu = co ? 'thuc-don' : 'rong';
  if (!co) {
    const { man, rau } = conChon();
    veLai(o, `<button type="button" class="td-mo" data-viec="mo-phieu"><span class="td-khay">${veKhay(layKhay())}</span><span class="td-moi"><b>${layKhay().canh ? 'Khay mới có canh' : 'Khay còn trống'}</b>Chọn ${[man && `${man} món mặn`, rau && `${rau} rau`].filter(Boolean).join(', ')}</span></button>`);
    return;
  }
  const ly = soLyNuoc();
  const vuong = new Set(vuongPhieu().map((v) => v.mon.id)).size;
  const chan = vuongDat();
  const [chinh, phu] = nutTiep();
  const chu = vuong ? `${vuong}\u00a0món phải đổi` : chan ? chanGon() : '';
  const hinh = coKhay() ? `<span class="td-khay">${veKhay(layKhay())}${khay.length > 1 ? `<i><span class="an-chu">Khay </span>${dang + 1}</i>` : ''}</span>`
    : `<span class="td-khay td-ly">${[...new Set(dong.map((d) => d.id))].slice(0, 2).map((id) => `<img src="${anhNuoc(MON.get(id), true) || anh(MON.get(id).anh)}" alt="">`).join('')}</span>`;
  const cua = layKhay().cua.trim();
  veLai(o, `${S.suaDon && khay.length > 1 ? `<p class="td-sua">Đang sửa khay ${dang + 1}${cua && ` của ${sach(cua)}`}</p>` : ''}<button type="button" class="td-mo" data-viec="mo-phieu"><span class="an-chu">Xem phiếu</span>${hinh}</button>
    <div class="td-ben"><p class="td-chu"><b>${tien(tinhTien().tienMon)}</b>${chu ? `<span class="thieu">${chu}</span>` : phu || `<span>${ly ? `${coKhay() ? 'kèm ' : ''}${ly}\u00a0ly\u00a0nước` : 'đủ món rồi'}</span>`}</p>${chinh}</div>`);
}
// Bề cao thanh đáy và thanh tiền trong tờ phiếu đổi theo nội dung. Dòng báo, phần đệm cuối trang và điểm dừng khi cuộn đều đo theo đây
const doChan = () => $('to-khay').style.setProperty('--chan', `${$('to-khay').querySelector('.to-chan')?.offsetHeight ?? 0}px`);
{
  const doLai = () => {
    document.documentElement.style.setProperty('--day', `${$('thanh-duoi').offsetHeight}px`);
    doChan();
  };
  const mat = new ResizeObserver(doLai);
  for (const o of [$('thanh-duoi'), $('to-khay')]) mat.observe(o, { box: 'border-box' });
  addEventListener('resize', doLai);
}
// Vừa lấy món ở sát đáy: thanh đáy cao lên hay dòng báo hiện ra không được che mất món đang bấm
document.addEventListener('click', (e) => {
  if (e.target.closest?.('.phieu-mon') && !$('bao').hidden) { // trong tờ phiếu, dòng vừa bấm có thể đã vẽ lại nên tính theo chỗ ngón tay
    const du = e.clientY + 30 - $('bao').getBoundingClientRect().top;
    if (du > 0) $('to-khay').scrollBy({ top: du, behavior: itDong() ? 'auto' : 'smooth' });
    return;
  }
  const o = e.target.closest?.('[data-chau]');
  if (!o || $('thanh-duoi').hidden) return;
  const tren = $('thanh-duoi').getBoundingClientRect().top - ($('bao').hidden ? 0 : $('bao').offsetHeight);
  const du = o.getBoundingClientRect().bottom + 8 - tren;
  if (du > 0) scrollBy({ top: du, behavior: itDong() ? 'auto' : 'smooth' });
});

// Khách tự cuộn đi thì cất lời mời lên suất, thêm khay: trả chỗ cho món nằm dưới nó
for (const viec of ['touchmove', 'wheel']) addEventListener(viec, () => { if (!$('to-khay').open && $('bao').querySelector('[data-viec^=len-muc], [data-viec^=doi-phan], [data-viec=them-khay]')) tatBao(); }, { passive: true });

// ---------- Ảnh nhân viên chụp ở quầy ----------
function xemAnh(id) {
  const m = MON.get(id);
  const d = document.createElement('dialog');
  d.className = 'hop hop-anh';
  d.setAttribute('aria-labelledby', 'hop-anh-ten');
  d.innerHTML = `<img src="${anhNuoc(m)}" alt="Ảnh chụp ${sach(m.ten)}"><button type="button" class="to-dong" aria-label="Đóng ảnh">${DAU.cong}</button>
    <div class="hop-trong"><h2 id="hop-anh-ten">${sach(m.ten)}</h2><p>${chuAnhChup(m.anhLon, maNgay(bayGio()))}.</p>${vuongMon(m) || !S.buoi?.daLen || (m.loai === 'canh' && soLuong(id)) ? '' : '<button type="button" class="nut" data-lay>Lấy món này</button>'}</div>`;
  d.addEventListener('click', (e) => {
    const lay = e.target.closest('[data-lay]');
    if (!lay && e.target !== d && !e.target.closest('.to-dong')) return;
    d.close();
    if (lay) document.querySelector(`[data-chau="${CSS.escape(id)}"] .lay`)?.click(); // bấm hộ chậu ngoài quầy, để món vẫn nhảy từ chậu sang khay
  });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

// ---------- Tờ phiếu kéo lên từ khay ----------
const chuVuong = (m) => `<span class="thieu">${vuongMon(m) === 'Hết' ? 'Vừa hết' : vuongMon(m)}</span>`;
const dongMon = (m, phu = '') => `<li${vuongMon(m) ? ' class="het"' : ''}><p class="ten">${sach(m.ten)}${vuongMon(m) ? chuVuong(m) : phu && `<span>${phu}</span>`}</p>${dem(m)}</li>`;
/** Một loại ly trên phiếu: chạm vào tên là mở lại hộp chọn. */
const dongLy = (d) => { const m = MON.get(d.id); const sua = m.anhLon || coTuy(m, THEM_NUOC) ? ' <u>Sửa</u>' : ''; return `<li class="ly${vuongMon(m) ? ' het' : ''}"><button type="button" class="ten" data-viec="sua-ly ${sach(d.ma)}" aria-label="Sửa ${sach(m.ten)}">${anhNuoc(m) ? `<img src="${anhNuoc(m, true)}" alt="">` : ''}<span class="ly-ten">${sach(m.ten)}${vuongMon(m) ? chuVuong(m) : `<span>${d.tuyChu ? `${sach(d.tuyChu)}, ` : ''}${tien(d.gia * d.sl)}${sua}</span>`}</span></button>${dem(m, d.sl, d.ma)}</li>`; };
/** Khay trong tờ phiếu: chạm món nào là bỏ món đó. Danh sách bên dưới có nút bớt cho bàn phím và máy đọc màn hình. */
function khayBam(k) {
  const theo = (loai) => k.mon.filter((id) => MON.get(id).loai === loai);
  const ma = { man: theo('man'), rau: theo('rau'), canh: [k.canh] };
  return veKhay(k).replace(/data-cho="(man|rau|canh)-(\d)"/g, (cu, loai, i) => `${cu} data-viec="bo-mon ${ma[loai][i]}"`);
}
function dongCanh(k) {
  const co = MON.get(k.canh);
  if (co && vuongMon(co)) return `<li class="het"><p class="ten">${sach(co.ten)}${chuVuong(co)}</p></li>`;
  if (co) return `<li><p class="ten">${sach(co.ten)}</p><button type="button" class="doi-canh" data-canh="${co.id}">Bỏ canh</button></li>`;
  const con = (NHOM.find((n) => n.id === 'canh')?.mon ?? []).filter((m) => !m.het);
  return con.length ? `<li><p class="ten">Chưa chọn canh<span>không tính thêm tiền</span></p><button type="button" class="doi-canh" ${con.length > 1 ? 'data-viec="toi-canh">Chọn canh' : `data-canh="${con[0].id}">Lấy canh`}</button></li>` : '';
}
/** Cơm luôn có một dòng trong tờ phiếu để thêm bớt ngay tại đó. */
const dongCom = ({ com }) => `<li><p class="ten">${com ? COM.ten : 'Không lấy cơm'}<span>không tính thêm tiền</span></p>${dem(COM)}</li>`;
function veToPhieu() {
  const { khay, dang } = layKho();
  const k = layKhay();
  const nuoc = dongPhieu().filter((d) => d.id);
  const chiNuoc = nuoc.length > 0 && !khay.some(daChon);
  const nhieu = khay.length > 1;
  const vuong = chuPhaiDoi();
  const chan = vuongDat();
  const con = chuCon(conChon());
  const [chinh, phu] = nutTiep();
  const thieu = new Set(khayThieu().map((x) => x.i));
  const dsNuoc = nuoc.length ? `<ul class="phieu-mon phieu-nuoc">${nuoc.map(dongLy).join('')}</ul>` : '';
  const chuKhay = (x, i) => (x.mon.length && vuongKhay(x).length ? '<span class="an-chu">, có món hết</span><i class="cham-do" aria-hidden="true"></i>' : thieu.has(i) || !x.mon.length ? '<span class="an-chu">, còn thiếu món</span><i class="cham-do thieu-mon" aria-hidden="true"></i>' : '');
  const oKhay = `${nhieu ? `<div class="khay-lk" role="group" aria-label="Chọn khay">${khay.map((x, i) => `<button type="button" data-khay="${i}"${i === dang ? ' aria-current="true"' : ''}>Khay ${i + 1}${chuKhay(x, i)}<small data-ten="${i}"></small></button>`).join('')}</div>` : ''}
    <div class="phieu-khay">${khayBam(k)}</div>
    <p class="phieu-suat"><b>Suất ${tien(layMuc(k.muc).gia)}</b>${k.mon.length && vuongKhay(k).length ? 'có món phải đổi' : con ? `còn ${con}` : 'đủ món rồi'}${k.mon.length ? '<span>Chạm món trong khay để bỏ ra.</span>' : ''}</p>
    ${nhieu ? '<div class="ten-khay"><label for="ten-khay">Khay này của ai?</label><input id="ten-khay" type="text" maxlength="30" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Tên người ăn"></div>' : ''}
    <ul class="phieu-mon">${[...new Set(k.mon)].map((id) => dongMon(MON.get(id))).join('')}${dongCom(k)}${dongCanh(k)}</ul>
    ${k.mon.length ? '' : '<p class="nhac">Khay này chưa có món.</p><div class="to-viec"><button type="button" data-viec="dong-phieu">Chọn món</button></div>'}
    ${dsNuoc}
    ${k.mon.length && khay.length < TOI_DA_KHAY ? '<div class="to-viec"><button type="button" data-viec="them-khay">Thêm khay nữa</button></div>' : ''}
    ${nhieu ? '<button type="button" class="bo-khay" data-viec="bo-khay"></button>' : ''}`;
  veLai($('to-khay-phieu'), `<div class="to-dau"><i></i><h2 tabindex="-1">${chiNuoc ? 'Phiếu nước' : 'Phiếu cơm'}</h2><p>${S.buoi ? hoaDau(ngayDu(S.buoi)) : 'Căng tin đang nghỉ'}</p><button type="button" class="to-dong" data-viec="dong-phieu" aria-label="Đóng phiếu">${DAU.cong}</button></div>
    ${chiNuoc ? `${dsNuoc}<div class="to-viec"><button type="button" data-viec="dong-phieu">Lấy thêm cơm</button></div>` : oKhay}
    ${dongPhieu().length ? `<div class="to-chan">${vuong || chan ? `<p class="vuong">${vuong || sach(chan)}</p>` : ''}<p class="td-tong">Tiền món<b>${tien(tinhTien().tienMon)}</b></p>${chinh}${phu}</div>` : ''}`);
  // Tên khay điền sau khi vẽ: gõ tới đâu nhãn khay đổi tới đó mà ô đang gõ không bị vẽ lại
  for (const o of $('to-khay-phieu').querySelectorAll('[data-ten]')) o.textContent = khay[o.dataset.ten].cua.trim();
  if (nhieu) $('to-khay-phieu').querySelector('.bo-khay').textContent = `Bỏ khay ${k.cua.trim() ? `của ${k.cua.trim()}` : dang + 1}`;
  doChan();
  const o = $('ten-khay');
  if (o && (o.dataset.khay !== `${dang}` || document.activeElement !== o)) { o.value = k.cua; o.dataset.khay = dang; }
}
$('to-khay').addEventListener('input', (e) => { if (e.target.id === 'ten-khay') datTenKhay(layKho().dang, e.target.value); });
$('to-khay').addEventListener('keydown', (e) => { if (e.target.id === 'ten-khay' && e.key === 'Enter' && !e.isComposing) e.target.blur(); });

// Nắm đầu tờ phiếu kéo xuống là đóng
{
  const to = $('to-khay');
  let dau = null;
  const keo = (e) => Math.max(0, e.changedTouches[0].clientY - dau);
  to.addEventListener('touchstart', (e) => { dau = e.target.closest('.to-dau') && !e.target.closest('button') ? e.touches[0].clientY : null; if (dau !== null) $('bao').hidden = true; }, { passive: true });
  to.addEventListener('touchmove', (e) => { if (dau === null) return; e.preventDefault(); to.style.transition = 'none'; to.style.translate = `0 ${keo(e)}px`; }, { passive: false });
  const tha = (e) => { if (dau === null) return; to.style.transition = ''; if (keo(e) > 90) to.close(); to.style.translate = ''; dau = null; };
  to.addEventListener('touchend', tha);
  to.addEventListener('touchcancel', tha);
}

function vePhieu() {
  veDay();
  if ($('to-khay').open) veToPhieu();
  if (S.trang.ten === 'dat') chayTien('tong', '#thanh-duoi .td-tong b', tinhTien().tong);
  else if (S.trang.ten === 'thuc-don') chayTien('mon', '#thanh-duoi .td-chu b, #to-khay .td-tong b', tinhTien().tienMon);
  noiHoi();
  if (S.trang.ten !== 'dat') return;
  veXemLai();
}

chay({
  veDau, veKhung, bay, veQuay, vePhieu, veToPhieu, veForm, moForm, moLoi, veDon, quenDon,
  viec: { ...VIEC_XEM, ...VIEC_DAT, 'xem-anh': xemAnh },
});
