// Giao diện máy tính của trang đặt cơm: vẽ đầu trang, quầy món, phiếu cơm và biểu mẫu đặt. Phần chạy nằm ở dieu-khien.js.
// Điện thoại có giao diện riêng ở ../dien-thoai/, sửa hay thêm gì cho khách thì nhớ làm cả hai bên.
import { coChauDay } from '../chung/chau-day.js';
import { TEN_CA, chuAnhChup, maNgay } from '../chung/chu.js';
import { coTuy } from '../chung/do-uong.js';
import { NHOM, MUC_SUAT, COM, KHAY_GOI_Y, THEM_NUOC, TOI_DA_COM, TOI_DA_KHAY, SDT_CANG_TIN, LOI_NHAN, TOI, CAC_BUOI, DIA_CHI, KHEN_CHE, KIEU_GIAO, bayGio } from './du-lieu.js';
import { MON, layKho, tien, sach, hoaDau, tinhTien, vuongMon, vuongKhay, vuongPhieu, layMuc, layKhay, conChon, soLuong, vuongGoiY, dongPhieu, cacBuoiLuc, tenBuoi, ngayDu, vuongDat, chanGon, chuPhi, datTenKhay } from './kho.js';
import { anh, hinhChau, mieng, nhanGiay, veKhay } from './khay-mon.js';
import { O_ANH, veDaiNuoc, veKhaySan, batDen } from './quang-cao.js';
import { anhNuoc } from './hop-ly.js';
import { $, doc, veLai } from './manh.js';
import { DAU, capNhatDem, dem } from './bo-dem.js';
import { bayQuay, chayTien, dongVao, noiHoi, truotToi } from './chuyen-dong.js';
import { S, cauChao, chay, chuCon, chuHan, chuPhaiDoi, chuaDu, doiBuoi, doiMuc, duongLui, nutDat, nutKhiChan, tenDat, tenKhay, toiNhom, veChuaLen } from './dieu-khien.js';
import { dauTrangVao, tenGoi } from './tai-khoan.js';
import { soCho, tieuDeDon } from './don.js';
import { VIEC_XEM, quenDon, veDon } from './xem-don.js';
import { phieuXemLai, veFormDat } from './xem-dat.js';
import './xem-tai-khoan.js';

const TEN_TRANG = document.title;

// ---------- Đầu trang, chân trang ----------
/** Hai nút chọn buổi. Căng tin chỉ còn bán một buổi thì khỏi hiện. */
function veChonBuoi() {
  const o = $('chon-buoi');
  const { trang, buoi } = S;
  const cac = trang.ten === 'thuc-don' ? cacBuoiLuc() : [];
  o.hidden = cac.length < 2;
  if (o.hidden) return;
  veLai(o, cac.map((b) => `<label><input type="radio" name="chon-buoi" id="buoi-${b.ma}" value="${b.ma}"><span><b>${hoaDau(tenBuoi(b))}</b>${!b.daLen ? 'chưa lên món' : b.conSuat === 0 ? 'đã đủ suất' : `giao ${b.meGiao[0].tu} đến ${b.meGiao.at(-1).den}`}</span></label>`).join(''));
  for (const i of o.querySelectorAll('input')) i.checked = i.value === buoi.ma;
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
  if ($('han').textContent !== han) $('han').innerHTML = han.split(/(?<=\.) /).map((cau) => `<span>${sach(cau)}</span>`).join(' '); // xuống dòng giữa hai câu, không giữa câu
  $('han').hidden = !han;
  veChonBuoi();
  document.title = ten === 'thuc-don' ? TEN_TRANG : `${chu}, Khay Xanh`;
  const lui = duongLui();
  $('lui').hidden = !lui;
  if (lui) [$('lui').hash, $('lui').textContent] = lui;
  veKhungTrang();
}

function veKhungTrang() {
  $('lk-tk').hash = TOI ? '#/tai-khoan' : '#/dang-nhap';
  $('lk-tk').innerHTML = TOI ? `<span class="tk-chu" aria-hidden="true">${sach([...tenGoi()][0].toUpperCase())}</span><span class="an-chu">Tài khoản của </span><span class="tk-ten">${sach(tenGoi())}</span>` : 'Đăng nhập';
  const cho = soCho();
  $('so-don').hidden = !cho;
  $('so-don').innerHTML = `${cho}<span class="an-chu"> đơn đang chờ</span>`;
  $('loi-nhan').hidden = !LOI_NHAN;
  $('loi-nhan').firstElementChild.textContent = LOI_NHAN;
  $('noi-bo').hidden = !TOI || TOI.vaiTro === 'nguoi_dung';
  $('lk-quan-tri').hidden = TOI?.vaiTro !== 'quan_tri';
  const chot = cacBuoiLuc().sort((a, b) => a.chotDon.localeCompare(b.chotDon)).map((b) => `${b.chotDon} cho buổi ${TEN_CA[b.ca]}`).join(', ');
  $('cuoi-gio').textContent = `${chot && `Chốt đơn lúc ${chot}. `}Nhận cơm rồi mới trả tiền.`;
  $('cuoi-goi').hidden = !SDT_CANG_TIN;
  $('cuoi-goi').href = `tel:${SDT_CANG_TIN.replace(/[^\d+]/g, '')}`;
  $('cuoi-goi').textContent = `Gọi căng tin ${SDT_CANG_TIN}`;
}

// ---------- Quầy chọn món ----------
/** Một món trên quầy. Mỗi món một chậu inox đầy. Canh mới thêm chưa có hình cả chậu thì đựng bát. Bấm đâu trên chậu cũng là lấy món. */
function veChau(m, nut, phu = '', kieu = '') {
  if (kieu === 'bat' && coChauDay(m.anh)) return veChau(m, nut, phu);
  const hinh = m.bat || m.anh;
  return `<li class="chau ${kieu}"${m.id ? ` data-chau="${m.id}"` : ''}>
  <div class="chau-anh">${kieu ? `<img src="${hinh ? anh(hinh) : nhanGiay(m.ten)}" alt="" loading="lazy" decoding="async">` : hinhChau(m)}${nut}${m.anhLon ? nutXemAnh(m) : ''}</div>
  <h3>${sach(m.ten)}</h3>${phu ? `<p>${sach(phu)}</p>` : ''}</li>`;
}
/** Món nào nhân viên đã chụp ở quầy thì cho xem ảnh thật. */
const nutXemAnh = (m) => `<button type="button" class="xem-anh" data-viec="xem-anh ${m.id}" title="Xem ảnh chụp" aria-label="Xem ảnh chụp ${sach(m.ten)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.8" r="3.4"/></svg></button>`;
/** Canh chỉ lấy một loại nên là nút chọn. Bấm lại canh đang chọn là thôi lấy canh. */
const tichCanh = (m) => `<button type="button" class="tich" data-chon-canh="${m.id}" data-canh="${m.id}" aria-pressed="false" aria-label="Lấy ${sach(m.ten)}">${DAU.cong}${DAU.tich}</button><span class="dem-het" hidden>Hết</span>`;
/** Một loại nước: ảnh chụp ly thật, tên, giá. Bấm vào thẻ là mở hộp chọn đá, đường. */
const veLy = (m) => `<li class="chau ly" data-chau="${m.id}">
  <div class="chau-anh"><img${anhNuoc(m) ? '' : ' class="ve"'} src="${anhNuoc(m, true) || anh(m.anh)}" width="360" height="360" alt="" loading="lazy" decoding="async">${dem(m)}</div>
  <h3>${sach(m.ten)}</h3><p>${tien(m.gia)}</p></li>`;

function veNhom(n) {
  if (n.id === 'nuoc') return `<ul class="quay">${n.mon.map(veLy).join('')}</ul>`;
  if (n.id === 'canh') return `<ul class="quay">${veChau(COM, dem(COM), '', 'bat')}${n.mon.map((m) => veChau(m, tichCanh(m), '', 'bat')).join('')}</ul>`;
  return `<ul class="quay">${n.mon.map((m) => veChau(m, dem(m))).join('')}</ul>`;
}
const goiNhom = (n) => (n.id === 'canh' && !n.mon.length ? 'Cơm' : n.ten); // buổi không có canh thì nhóm này chỉ còn cơm
const tenNhom = (n) => `<h2 id="nhom-${n.id}" tabindex="-1">${goiNhom(n)}</h2>`;
/** Đầu mục của một nhóm. Nhóm đứng đầu nằm ngay dưới thanh nhóm món nên không viết tên thêm lần nữa, máy đọc màn hình vẫn đọc. */
const dauNhom = (n, i) => (n.id === 'nuoc' ? veDaiNuoc(`${tenNhom(n)}<p><span>Đá, đường theo ý bạn.</span> <span>Tính tiền riêng.</span></p>`) : `<div class="nhom-dau${i ? '' : ' an-chu'}">${tenNhom(n)}<p data-con="${n.id}">${n.id === 'canh' ? `Cơm tới ${TOI_DA_COM} phần${n.mon.length ? ', canh một loại' : ''}, không tính thêm tiền` : ''}</p></div>`);
/** Nhóm nào buổi này không có món thì không bày. Cơm luôn có nên nhóm cơm canh luôn còn. */
const nhomBay = () => NHOM.filter((n) => n.mon.length || n.id === 'canh');

let dauQuay = ''; // dấu của thực đơn đang bày, không tính món hết; dấu đổi thì bày lại
let matNhom = null;
let khoaNhom = 0; // vừa bấm một nhóm: trang còn đang cuộn tới đó thì đừng sáng lần lượt các nhóm đi ngang qua
/** Làm sáng nhóm đang xem trên thanh nhóm món. */
function sangNhom(id) {
  for (const b of $('nhom-lk').querySelectorAll('[data-toi]')) {
    if (b.dataset.toi === id) { b.setAttribute('aria-current', 'true'); $('nhom-lk').scrollTo({ left: b.offsetLeft - 16 }); } else b.removeAttribute('aria-current');
  }
  truotToi($('nhom-lk'), $('nhom-lk').querySelector('[aria-current]'));
}
function dungThucDon() {
  const { buoi } = S;
  veODau();
  const moi = JSON.stringify([buoi?.ma, MUC_SUAT, KHAY_GOI_Y, vuongGoiY() === 'thieu', buoi?.daLen, buoi?.daLen || cacBuoiLuc().map((b) => [b.ma, b.daLen]), TOI_DA_COM, NHOM.map((n) => n.mon.map(({ het, ...m }) => m)), Boolean(buoi)]);
  if (moi === dauQuay) return;
  dauQuay = moi;
  document.body.classList.toggle('nghi', !buoi);
  document.body.classList.toggle('chua-len', Boolean(buoi && !buoi.daLen));
  if (!buoi) {
    matNhom?.disconnect();
    veLai($('suat'), '');
    $('nhom-lk').innerHTML = '';
    $('cac-nhom').innerHTML = `<div class="rong"><p>Đơn đã đặt vẫn xem được như thường.${SDT_CANG_TIN ? ' Cần gì thì gọi căng tin.' : ''}</p><div class="don-viec"><a class="nut" href="#/don">Xem đơn của tôi</a>${SDT_CANG_TIN ? `<a class="nut nut-vien" href="tel:${sach(SDT_CANG_TIN.replace(/[^\d+]/g, ''))}">Gọi ${sach(SDT_CANG_TIN)}</a>` : ''}</div></div>`;
    return;
  }

  if (!buoi.daLen) {
    matNhom?.disconnect();
    veLai($('suat'), '');
    $('nhom-lk').innerHTML = '';
    $('cac-nhom').innerHTML = veChuaLen();
    return;
  }
  veLai($('suat'), `<div class="suat-dau"><h2 id="suat-ten"></h2><p>${NHOM.some((n) => n.id === 'canh' && n.mon.length) ? 'Cơm và canh' : 'Cơm'} chọn ở dưới, không tính thêm tiền.</p></div>
    <div class="suat-ds" role="radiogroup" aria-labelledby="suat-ten">${MUC_SUAT.map((m) => `<label class="ve"><input type="radio" name="muc" value="${m.id}"><span><b>${tien(m.gia)}</b>${[m.man && `${m.man}\u00a0món\u00a0mặn`, m.rau && `${m.rau}\u00a0rau`].filter(Boolean).join(', ')}</span></label>`).join('')}</div>${vuongGoiY() === 'thieu' ? '' : veKhaySan()}`);
  const cac = nhomBay();
  $('nhom-lk').innerHTML = cac.map((n, i) => `<button type="button" data-toi="${n.id}"${i ? '' : ' aria-current="true"'}>${goiNhom(n)}<span class="nac" data-nac="${n.id}"></span></button>`).join('') + '<button type="button" class="toi-phieu" data-viec="toi-phieu">Tới phiếu cơm</button>';
  const o = document.createElement('div');
  o.innerHTML = cac.map((n, i) => `<section class="nhom ${n.id}" data-nhom="${n.id}" aria-labelledby="nhom-${n.id}">
    ${dauNhom(n, i)}${veNhom(n)}</section>`).join('');
  batDen(o);
  $('cac-nhom').replaceChildren(o);
  bayQuay(buoi.ma);

  // Đánh dấu nhóm đang xem trên thanh nhóm món
  matNhom?.disconnect();
  const thay = new Set();
  matNhom = new IntersectionObserver((ds) => {
    for (const e of ds) thay[e.isIntersecting ? 'add' : 'delete'](e.target.dataset.nhom);
    const dang = cac.find((n) => thay.has(n.id)) ?? (o.getBoundingClientRect().top > 80 && cac[0]); // còn ở trên cả nhóm đầu thì sáng nhóm đầu
    if (dang && Date.now() > khoaNhom) sangNhom(dang.id);
  }, { rootMargin: '-80px 0px -60% 0px' });
  for (const s of $('cac-nhom').querySelectorAll('.nhom')) matNhom.observe(s);
}
$('suat').addEventListener('change', (e) => doiMuc(e.target.value));
$('nhom-lk').addEventListener('click', (e) => {
  const id = e.target.closest('[data-toi]')?.dataset.toi;
  if (!id) return;
  khoaNhom = Date.now() + 1200;
  sangNhom(id);
  toiNhom(id);
});
// Người xem tự cuộn thì thanh nhóm món lại chạy theo ngay
for (const e of ['wheel', 'touchmove']) addEventListener(e, () => { khoaNhom = 0; }, { passive: true });
// Thanh đã dính lên mép trên thì có đường kẻ, để không lẫn với món đang trôi qua phía dưới
new IntersectionObserver(([e]) => $('nhom-lk').classList.toggle('dinh', e.intersectionRatio < 1 && e.boundingClientRect.top <= 0), { threshold: [0, 1], rootMargin: '-1px 0px 0px' }).observe($('nhom-lk'));

/** Số lượng, dấu chọn, món hết và chỗ còn trống trên quầy, theo khay đang chọn. */
function veQuay() {
  const { buoi } = S;
  if (!buoi) return;
  const { khay, dang } = layKho();
  const con = conChon();
  if (buoi.daLen) {
    $('suat-ten').textContent = khay.length > 1 ? `Chọn suất cho ${khay[dang].cua.trim() || `khay ${dang + 1}`}` : 'Chọn suất cơm';
    $('suat-ten').nextElementSibling.hidden = khay.length > 1; // nhường chỗ cho tên người ăn, gõ tên dài cũng không đẩy cả quầy xuống
  }
  for (const o of $('suat').querySelectorAll('input')) o.checked = o.value === layMuc(layKhay().muc).id;
  capNhatDem($('cac-nhom'));
  for (const o of $('cac-nhom').querySelectorAll('[data-chon-canh]')) {
    const id = o.dataset.chonCanh;
    const het = Boolean(vuongMon(MON.get(id)));
    const lay = Boolean(soLuong(id));
    o.setAttribute('aria-pressed', lay);
    o.hidden = het;
    o.nextElementSibling.hidden = !het;
  }
  for (const o of $('cac-nhom').querySelectorAll('[data-chau]')) {
    o.classList.toggle('co', soLuong(o.dataset.chau) > 0);
    o.classList.toggle('het', Boolean(vuongMon(MON.get(o.dataset.chau))));
  }
  const muc = layMuc(layKhay().muc);
  for (const loai of ['man', 'rau']) {
    const nhom = document.querySelector(`[data-nhom="${loai}"]`);
    if (!nhom) continue;
    const du = buoi.daLen && !con[loai];
    nhom.classList.toggle('du', du); // đủ rồi thì dấu + mờ đi, bấm vẫn được để hiện lời mời lên suất
    nhom.querySelector('[data-con]').textContent = !buoi.daLen ? '' : con[loai] ? `Còn chọn được ${con[loai]} món` : muc[loai] ? 'Đã đủ' : 'Suất này không kèm';
    for (const o of nhom.querySelectorAll('[data-them]')) {
      const m = MON.get(o.dataset.them);
      const sl = soLuong(m.id);
      o.setAttribute('aria-label', `Thêm ${m.ten}${sl ? `, đang có ${sl}` : ''}${du ? `, suất đã đủ ${loai === 'man' ? 'món mặn' : 'rau'}` : ''}`);
    }
    $('nhom-lk').querySelector(`[data-nac="${loai}"]`).innerHTML = !buoi.daLen || !muc[loai] ? '' : `<span class="an-chu">, đã chọn </span>${muc[loai] - con[loai]}<span aria-hidden="true">/</span><span class="an-chu"> trên </span>${muc[loai]}`;
  }
  let ly = 0;
  for (const o of $('cac-nhom').querySelectorAll('.nuoc [data-them]')) {
    const m = MON.get(o.dataset.them);
    const sl = soLuong(m.id);
    ly += sl;
    o.setAttribute('aria-label', `Thêm ${m.ten}, ${tien(m.gia)}${sl ? `, đang có ${sl} ly` : ''}`);
  }
  const nacLy = $('nhom-lk').querySelector('[data-nac="nuoc"]');
  if (nacLy) nacLy.textContent = ly ? `${ly} ly` : '';

  const lay = $('suat').querySelector('[data-viec="goi-y"]');
  if (lay) {
    const het = vuongGoiY() === 'het';
    veLai($('suat').querySelector('.khay-san-hinh'), veKhay(KHAY_GOI_Y));
    lay.disabled = het;
    lay.textContent = het ? 'Hết rồi' : khay.some((k) => k.mon.length) ? 'Thêm khay này' : 'Lấy khay này';
  }
}

// ---------- Phiếu cơm và thanh dưới ----------
const dauPhieu = (chiNuoc, nut) => `<div class="phieu-dau"><h2 tabindex="-1">${chiNuoc ? 'Phiếu nước' : 'Phiếu cơm'}</h2><p class="phieu-buoi">${S.buoi ? hoaDau(ngayDu(S.buoi)) : 'Căng tin đang nghỉ'}</p>${nut}</div>`;
const chuVuong = (m) => `<span class="thieu">${vuongMon(m) === 'Hết' ? 'Vừa hết' : vuongMon(m)}</span>`;
/** Cơm luôn có một dòng trên phiếu để thêm bớt ngay tại đó. */
const dongCom = ({ com }) => `<li class="l-com"><p class="ten${com ? '' : ' khong'}">${com ? COM.ten : 'Không lấy cơm'}</p>${dem(COM)}</li>`;
const dongMon = (m) => `<li class="l-${m.loai}${vuongMon(m) ? ' het' : ''}"><p class="ten">${sach(m.ten)}${vuongMon(m) ? chuVuong(m) : ''}</p>${dem(m)}</li>`;
/** Canh đi kèm suất nhưng khách tự chọn, nên phải thấy trên phiếu là đã chọn hay chưa. */
function dongCanh({ canh }) {
  const m = MON.get(canh);
  if (m) return `<li class="${vuongMon(m) ? 'het' : ''}"><p class="ten">${sach(m.ten)}${vuongMon(m) ? chuVuong(m) : ''}</p><button type="button" class="bo-canh" data-viec="bo-mon ${canh}" aria-label="Bỏ ${sach(m.ten)}">${DAU.tru}</button></li>`;
  const con = (NHOM.find((n) => n.id === 'canh')?.mon ?? []).filter((x) => !vuongMon(x));
  if (!con.length) return '';
  return `<li><p class="ten khong">Chưa chọn canh</p><button type="button" class="lk" ${con.length > 1 ? 'data-viec="toi-canh"' : `data-canh="${con[0].id}" aria-label="Lấy ${sach(con[0].ten)}"`}>${con.length > 1 ? 'Chọn canh' : 'Lấy canh'}</button></li>`;
}
/** Một loại ly trên phiếu: bấm vào tên là mở lại hộp chọn. Nước không có gì để chọn thì không có chữ Sửa. */
function dongLy(d) {
  const m = MON.get(d.id);
  const sua = m.anhLon || coTuy(m, THEM_NUOC);
  const tin = `${anhNuoc(m) ? `<img src="${anhNuoc(m, true)}" alt="">` : ''}<span class="ly-ten">${sach(m.ten)}${vuongMon(m) ? chuVuong(m) : `${d.tuyChu ? `<span>${sach(d.tuyChu)}</span>` : ''}<span>${tien(d.gia * d.sl)}${sua ? '<u>Sửa</u>' : ''}</span>`}</span>`;
  return `<li class="ly${vuongMon(m) ? ' het' : ''}">${sua ? `<button type="button" class="ten" data-viec="sua-ly ${sach(d.ma)}" aria-label="Sửa ${sach(m.ten)}">${tin}</button>` : `<div class="ten">${tin}</div>`}${dem(m, d.sl, d.ma)}</li>`;
}
/** Hình khay trên phiếu: bấm vào món nào là bỏ món đó ra. Danh sách bên dưới có nút bớt nên bàn phím không cần tới hình này. */
function khayBamDuoc(k) {
  const thu = { man: 0, rau: 0 };
  const cho = Object.fromEntries(k.mon.map((id) => { const { loai } = MON.get(id); return [`${loai}-${thu[loai]++}`, id]; }));
  if (k.canh) cho['canh-0'] = k.canh;
  return veKhay(k).replace(/data-cho="([a-z]+-\d+)"/g, (tat, ma) => (cho[ma] ? `${tat} data-viec="bo-mon ${cho[ma]}"` : tat));
}
// Rê chuột trên khay: đúng miếng nằm dưới con trỏ mới viền đỏ, để biết bấm là bỏ món nào
let sapBo;
document.addEventListener('pointermove', (e) => {
  const o = e.target.matches('.phieu-khay [data-viec]') ? mieng(e) : undefined;
  if (o === sapBo) return;
  sapBo?.classList.remove('sap-bo');
  sapBo = o;
  if (!o) return;
  o.classList.add('sap-bo');
  e.target.title = `Bỏ ${MON.get(o.dataset.viec.split(' ')[1]).ten} ra`;
});
/** Tiền cơm và tiền nước đứng cuối danh sách, cuộn cùng món, để phần dính ở đáy phiếu chỉ còn một dòng tiền và nút. */
function chiaTien(com, nuoc) {
  if (!com.length || !nuoc.length) return '';
  const cong = (ds) => tien(ds.reduce((t, d) => t + d.gia * d.sl, 0));
  return `<dl class="phieu-chia"><div><dt>Cơm${com.length > 1 ? `, ${com.length} khay` : ''}</dt><dd>${cong(com)}</dd></div><div><dt>Nước, ${nuoc.reduce((t, d) => t + d.sl, 0)} ly</dt><dd>${cong(nuoc)}</dd></div></dl>`;
}
/** Chấm nhỏ trên thẻ khay: khay có món hết hoặc còn thiếu món. */
const chamKhay = (x) => { const chu = !x.mon.length ? '' : vuongKhay(x).length ? 'có món hết' : chuaDu(x) ? 'còn thiếu món' : ''; return chu && `<span class="an-chu">, ${chu}</span><i class="cham${vuongKhay(x).length ? ' do' : ''}" title="${hoaDau(chu)}"></i>`; };

/** Từ trang đặt quay ra sửa khay thì nút nói rõ bấm là về lại chỗ đang điền dở. */
const nutDi = () => `<a class="nut" href="#/dat">${S.suaDon ? 'Xong, về trang đặt' : 'Chọn nơi nhận'}</a>`;
/** Phiếu lúc đang chọn món: khay đang chọn, các món trong khay rồi tới nước, tiền và nút đi tiếp luôn ở dưới cùng. nutDau là nút thêm ở hàng đầu phiếu. */
function phieuChon(nutDau = '') {
  const { khay, dang } = layKho();
  const k = layKhay();
  const dong = dongPhieu();
  const com = dong.filter((d) => d.khay);
  const nuoc = dong.filter((d) => d.id);
  const coMon = k.mon.length > 0;
  const nhieu = khay.length > 1;
  const vuong = chuPhaiDoi();
  const chan = vuongDat();
  const con = conChon(k);
  const mon = [...new Set(k.mon)];
  const coKe = coMon || Boolean(k.canh) || k.com !== 1; // mới lấy canh hay đổi số phần cơm cũng phải thấy trên phiếu
  const them = !nhieu && !coMon || TOI_DA_KHAY < 2 ? '' : khay.length >= TOI_DA_KHAY ? `<p class="nhac-khay">Mỗi đơn tối đa ${TOI_DA_KHAY} khay.</p>` : coMon ? '<button type="button" class="lk them-khay" data-viec="them-khay">Thêm khay</button>' : '';
  const chiNuoc = nuoc.length > 0 && !coKe && !nhieu;
  return `${dauPhieu(chiNuoc, nutDau)}
    ${nhieu ? `<div class="khay-lk" role="group" aria-label="Chọn khay">${khay.map((x, i) => `<button type="button" data-khay="${i}"${i === dang ? ' aria-current="true"' : ''}>${khay.length > 3 ? '<span class="an-chu">Khay </span>' : ''}<span data-ten-khay="${i}"></span>${chamKhay(x)}</button>`).join('')}</div>
    <div class="ten-khay"><label><span class="an-chu">Khay này của ai?</span><input type="text" maxlength="30" autocomplete="off" placeholder="Khay này của ai?"></label><button type="button" class="lk" data-viec="bo-khay" aria-label="Bỏ khay ${dang + 1}">Bỏ khay</button></div>` : ''}
    ${chiNuoc ? '<p class="chi-nuoc">Phiếu mới có nước uống. Muốn ăn cơm thì chọn thêm món ở quầy.</p>' : `<div class="phieu-khay">${khayBamDuoc(k)}</div>
    <div class="phieu-suat"><p>${S.buoi.daLen ? `<b>Suất ${tien(layMuc(k.muc).gia)}</b> ${coMon && vuongKhay(k).length ? 'Có món phải đổi' : chuCon(k)}.` : 'Chưa có món để chọn.'}</p>${them}</div>`}
    ${coKe || nuoc.length ? `<div class="phieu-giua" tabindex="-1">${coKe && !chiNuoc ? `<ul class="phieu-mon${con.man ? '' : ' du-man'}${con.rau ? '' : ' du-rau'}">${mon.map((id) => dongMon(MON.get(id))).join('')}${dongCom(k)}${dongCanh(k)}</ul>` : ''}
    ${nuoc.length ? `${nhieu ? '<h3>Nước của cả đơn</h3>' : ''}<ul class="phieu-mon phieu-nuoc" aria-label="Nước uống">${nuoc.map(dongLy).join('')}</ul>` : ''}${chiaTien(com, nuoc)}</div>` : ''}
    ${dong.length ? `<div class="phieu-chan">${vuong || chan ? `<p class="vuong">${vuong || sach(chan)}</p>` : ''}<dl class="phieu-tien"><div class="gop"><dt>Tiền món${com.length > 1 && !nuoc.length ? `, ${com.length} khay` : ''}</dt><dd>${tien(tinhTien(dong).tienMon)}</dd></div></dl>${vuong ? '<button type="button" class="nut" data-viec="doi-mon">Bỏ ra, chọn món khác</button>' : chan ? nutKhiChan() : nutDi()}</div>` : ''}`;
}
/** Tên khay ghi vào sau khi vẽ, nên đang gõ tên thì phiếu không vẽ lại và con trỏ không nhảy. */
function dienTen(o) {
  const { khay, dang } = layKho();
  for (const t of o.querySelectorAll('[data-ten-khay]')) {
    const so = Number(t.dataset.tenKhay) + 1;
    const cua = khay[so - 1]?.cua.trim();
    t.textContent = cua || (khay.length > 3 ? so : `Khay ${so}`); // nhiều khay thì thẻ chỉ ghi số cho vừa
    t.parentElement.title = cua ?? ''; // tên dài quá một hàng thì vẫn rê vào xem được
  }
  const ten = o.querySelector('.ten-khay input');
  if (ten && ten.value !== khay[dang].cua) ten.value = khay[dang].cua;
}
document.addEventListener('input', (e) => { if (e.target.closest('.ten-khay')) datTenKhay(layKho().dang, e.target.value); });

function veToPhieu() {
  veLai($('to-khay-phieu'), phieuChon('<button type="button" class="lk to-dong" data-viec="dong-phieu">Đóng</button>'));
  dienTen($('to-khay-phieu'));
}

/** Thanh dưới ở trang chọn món, khi màn chưa đủ rộng để phiếu nằm bên phải. */
function thanhChon() {
  const { khay, dang } = layKho();
  const { man, rau } = conChon();
  const dong = dongPhieu();
  const ly = dong.filter((d) => d.id);
  const chiNuoc = ly.length === dong.length;
  const thieu = khay.findIndex((x) => x.mon.length && chuaDu(x));
  const con = [man && `${man}\u00a0mặn`, rau && `${rau}\u00a0rau`].filter(Boolean).join(', ');
  const vuong = new Set(vuongPhieu().map((v) => v.mon.id)).size;
  const chan = vuongDat();
  const m = chiNuoc && MON.get(ly[0].id);
  return `<button type="button" class="td-mo" data-viec="mo-phieu"><span class="an-chu">Xem phiếu cơm, </span>${chiNuoc ? `<img class="td-ly" src="${anhNuoc(m, true) || anh(m.anh)}" alt="">` : `<span class="td-khay">${veKhay(layKhay())}${khay.length > 1 ? `<i><span class="an-chu">Khay </span>${dang + 1}</i>` : ''}</span>`}
    <span class="td-chu"><b>${tien(tinhTien().tienMon)}</b>${vuong ? `<span class="thieu">${vuong}\u00a0món phải đổi</span>` : chan ? `<span class="thieu">${chanGon()}</span>` : chiNuoc ? `${ly.reduce((t, d) => t + d.sl, 0)} ly nước` : con ? `còn ${con}` : thieu >= 0 ? `${sach(tenKhay(thieu))} chưa đủ` : 'đủ món'}</span></button>${vuong ? '<button type="button" class="nut" data-viec="doi-mon">Đổi món</button>' : chan ? nutKhiChan() : nutDi()}`;
}
/** Thanh dưới ở trang đặt: tổng tiền và nút Đặt cơm theo suốt lúc điền biểu mẫu. */
function thanhDat() {
  const { kieu, nhan, chu } = nutDat();
  return `${nhan && `<p class="td-nhan">${nhan}</p>`}<p class="td-chu"><b>${tien(tinhTien().tong)}</b>${layKho().kieuId ? 'trả khi nhận' : 'chưa kể tiền ship'}</p>${kieu === 'doi-mon' ? `<button type="button" class="nut" data-viec="doi-mon">${chu}</button>`
    : `<button type="submit" class="nut" form="form-dat"${kieu === 'khoa' ? ' disabled' : ''}${S.dangGui ? ' aria-disabled="true"' : ''}>${chu}</button>`}`;
}
// Nút Đặt cơm trên phiếu đang thấy được thì thanh dưới lui xuống, khỏi có hai nút giống nhau
let trangThanh = '';
const matNut = new IntersectionObserver((ds) => document.body.classList.toggle('thay-nut', ds.at(-1).isIntersecting), { rootMargin: '0px 0px -24px' });

let khayVe = 0; // phiếu đang vẽ khay nào
/** Vẽ lại phiếu mà danh sách món vẫn đứng ở chỗ đang xem. Vừa thêm món thì cuộn tới món đó. */
function vePhieuChon() {
  const cu = $('phieu').querySelector('.phieu-giua');
  const y = cu?.scrollTop;
  const maCu = new Set([...(cu?.querySelectorAll('[data-dem]') ?? [])].map((o) => o.dataset.dem));
  veLai($('phieu'), phieuChon());
  const giua = $('phieu').querySelector('.phieu-giua');
  const { dang } = layKho();
  if (cu && giua && giua !== cu && dang === khayVe) {
    const cacMoi = [...giua.querySelectorAll('[data-dem]')].filter((o) => !maCu.has(o.dataset.dem));
    const [moi] = cacMoi;
    for (const o of cacMoi) dongVao(o.closest('li'));
    giua.scrollTop = moi ? Math.max(y, moi.getBoundingClientRect().bottom - giua.getBoundingClientRect().bottom + 8) : y;
  }
  khayVe = dang;
}
/** Ở đầu trang phiếu nằm thấp, màn chỉ còn một khúc. Cho css biết khúc đó cao bao nhiêu để hình khay và danh sách món co theo, không bị tiền và nút che. */
function doThay() {
  if (S.trang?.ten === 'thuc-don') $('phieu').style.setProperty('--thay', `${Math.round(innerHeight - Math.max(16, $('phieu').getBoundingClientRect().top) - 16)}px`);
}
addEventListener('scroll', doThay, { passive: true });
addEventListener('resize', doThay);
for (const o of document.querySelectorAll('.tren, .dau')) new ResizeObserver(doThay).observe(o);
// Xoay ngang máy hay kéo rộng cửa sổ thì phiếu đã đứng sẵn bên phải, tờ phiếu kéo lên thành thừa
matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches && !$('to-khay').querySelector('dialog[open]')) $('to-khay').close(); });

function vePhieu() {
  const { trang, buoi } = S;
  const co = dongPhieu().length > 0 && Boolean(buoi);
  if (trang.ten === 'dat') veLai($('phieu'), phieuXemLai()); else if (buoi) vePhieuChon(); else veLai($('phieu'), '');
  dienTen($('phieu'));
  doThay();
  if ($('to-khay').open) veToPhieu();

  matNut.disconnect();
  const nut = trang.ten === 'dat' && $('nut-dat');
  if (nut) matNut.observe(nut);
  if (!nut || trang.ten !== trangThanh) document.body.classList.toggle('thay-nut', Boolean(nut)); // vừa sang trang thì cứ coi như thấy nút, đỡ thanh nháy lên rồi lui
  trangThanh = trang.ten;
  const thanh = co && { 'thuc-don': thanhChon, dat: thanhDat }[trang.ten];
  document.body.classList.toggle('co-thanh', Boolean(thanh));
  $('thanh-duoi').hidden = !thanh;
  veLai($('thanh-duoi'), thanh ? thanh() : '');
  if (trang.ten === 'dat') chayTien('tong', '#phieu .px-chan .tong dd, #thanh-duoi .td-chu b', tinhTien().tong);
  else if (trang.ten === 'thuc-don') chayTien('mon', '.phieu-chan .gop dd, #thanh-duoi .td-chu b', tinhTien().tienMon);
  noiHoi();
}

// ---------- Căng tin ở đâu, khách nói gì ----------
/** "Sảnh nhà N01, N02, N03, sân bóng đá": tên chỉ khác chữ cuối thì khỏi nhắc lại phần đầu. */
function gonTen(ds) {
  const cum = new Map();
  for (const t of ds.map((d) => d.ten.split(',')[0].trim())) { const dau = t.slice(0, t.lastIndexOf(' ')); cum.set(dau, [...(cum.get(dau) ?? []), t]); }
  return [...cum].map(([dau, cac]) => (cac.length > 1 ? `${dau} ${cac.map((t) => t.slice(dau.length + 1)).join(', ')}` : cac[0])).join(', ');
}
const HINH_SAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z"/></svg>';
const veSao = (n) => `<span class="od-sao"><span class="an-chu">${n} sao</span>${[1, 2, 3, 4, 5].map((i) => `<i${i <= n ? ' class="co"' : ''}>${HINH_SAO}</i>`).join('')}</span>`;
function veODau() {
  const buoi = [...new Map(CAC_BUOI.map((b) => [b.ca, b])).values()].sort((a, b) => a.chotDon.localeCompare(b.chotDon));
  const noi = KIEU_GIAO.filter((k) => k.diem.length);
  const loi = (KHEN_CHE?.loi ?? []).filter((x, i, ds) => ds.findIndex((y) => y.loi === x.loi) === i).slice(0, 3); // nhiều người viết giống nhau thì đưa một
  veLai($('o-dau'), `<div class="khung">
    <div class="od-chu"><h2 id="o-dau-ten">Căng tin ở đâu</h2>${DIA_CHI ? `<p class="od-dia-chi">${sach(DIA_CHI)}</p>` : ''}
      ${SDT_CANG_TIN ? `<a class="nut nut-vien" href="tel:${sach(SDT_CANG_TIN.replace(/[^\d+]/g, ''))}">Gọi ${sach(SDT_CANG_TIN)}</a>` : ''}
      <dl>${buoi.map((b) => `<div><dt>Buổi ${TEN_CA[b.ca]}</dt><dd>Giao ${b.meGiao[0].tu} đến ${b.meGiao.at(-1).den}, đặt trước ${b.chotDon}</dd></div>`).join('')}
        ${noi.map((k) => `<div><dt>${sach(k.ten)}</dt><dd>${chuPhi(k)}<span>${sach(gonTen(k.diem))}</span></dd></div>`).join('')}</dl></div>
    <div><div class="od-anh">${[['that-nha-an', 'Bàn ăn trong căng tin'], ['that-bep', 'Bếp căng tin nhìn từ quầy lấy cơm'], ['that-quay-nuoc', 'Quầy nước Coffee Shop & Cake']].map(([ten, chu]) => `<img src="${O_ANH}/${ten}.webp" width="900" height="675" alt="${sach(chu)}" loading="lazy" decoding="async">`).join('')}</div>
    ${KHEN_CHE ? `<section class="od-khen" aria-labelledby="khen-ten"><div><h2 id="khen-ten">Khách nói gì</h2><p class="od-diem"><b>${KHEN_CHE.tb.toLocaleString('vi-VN')}</b> trên 5 sao, từ ${KHEN_CHE.so} lượt chấm trong ba tháng qua</p></div>
      ${loi.length ? `<ul>${loi.map((x) => `<li>${veSao(x.sao)}<blockquote>${sach(x.loi)}</blockquote><p>${sach(x.ten)}</p></li>`).join('')}</ul>` : ''}</section>` : ''}</div></div>`);
}

// ---------- Ảnh nhân viên chụp ở quầy ----------
let hopAnh;
function xemAnh(id, nut) {
  const m = MON.get(id);
  if (!m?.anhLon) return;
  if (!hopAnh) {
    hopAnh = document.createElement('dialog');
    hopAnh.className = 'hop-anh';
    hopAnh.setAttribute('aria-labelledby', 'hop-anh-ten');
    hopAnh.addEventListener('click', (e) => { if (e.target === hopAnh || e.target.closest('button')) hopAnh.close(); });
    document.body.append(hopAnh);
  }
  hopAnh.innerHTML = `<figure><img src="${anhNuoc(m)}" alt="Ảnh chụp ${sach(m.ten)}"><figcaption><p><b id="hop-anh-ten">${sach(m.ten)}</b>${chuAnhChup(m.anhLon, maNgay(bayGio()))}</p><button type="button" class="nut nut-vien" autofocus>Đóng</button></figcaption></figure>`;
  hopAnh.onclose = () => nut?.focus({ preventScroll: true });
  hopAnh.showModal();
}

const VIEC_MT = {
  ...VIEC_XEM,
  'xem-anh': xemAnh,
  'toi-phieu': () => ([$('phieu').querySelector('h2'), $('thanh-duoi').querySelector('button')].find((o) => o?.offsetWidth) ?? $('tieu-de')).focus(),
};
chay({ veDau, veKhung: veKhungTrang, bay: dungThucDon, veQuay, vePhieu, veToPhieu, veForm: veFormDat, veDon, quenDon, viec: VIEC_MT });
