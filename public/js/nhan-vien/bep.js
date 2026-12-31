// Màn Bếp: bảng món phải nấu theo từng chuyến giao và các phiếu kẹp dưới thanh gỗ.
// Điện thoại không đủ chỗ cho cả hai nên tách thành hai mục Nấu và Đóng hộp, máy rộng thì bảng nằm bên trái phiếu.
import { $, $$ } from '../chung/noi-bo.js';
import { gio, hoaDau, maNgay, sach, soGon, TRANG_THAI } from '../chung/chu.js';
import { hep, HINH, nho, va } from './khung.js';
import { dauTem } from './in-tem.js';
import { chuaXong, don, luc, monHet, monVuong, truoc, tt } from './kho.js';
import { conLau, demKhay, goiBuoi, khongLay, khungGio, lienHe, monKhay, noiCua, tenKhay, theoGio, thuong } from './phieu.js';

const DU = [0, 5, 10, 15];
export const KHUNG = `<div class="bep">
  <div class="bep-muc" role="group" aria-label="Việc trong bếp"><button type="button" data-viec="muc-bep" data-muc="nau">Nấu</button><button type="button" data-viec="muc-bep" data-muc="dong">Đóng hộp</button></div>
  <section class="bang" aria-label="Món phải nấu"><h2>Món phải nấu</h2>
    <div class="bang-me" id="bang-me" role="group" aria-label="Nấu cho chuyến nào"></div>
    <div class="bang-dau"><p id="bang-tong"></p><label id="o-du">Nấu dư <select id="nau-du">${DU.map((n) => `<option value="${n}">${n}%</option>`).join('')}</select></label></div>
    <table id="bang-mon"><thead><tr><th scope="col">Còn làm</th><th scope="col">Món</th><th scope="col" class="b-ca">Cả buổi</th><td></td></tr></thead><tbody></tbody></table></section>
  <div class="kep-ds">
    <div class="kep" id="kep"></div>
    <details class="da-dong" id="da-dong"><summary></summary><ul class="hang-ds"></ul></details>
  </div></div>`;

// ---------- Đang xem gì ----------
const CA_BUOI = 'ca-buoi';
let muc = nho.doc('bep') === 'dong' ? 'dong' : 'nau';
let chuyen = '';   // chuyến người dùng tự chọn, '' là để trang tự theo chuyến gần nhất còn phiếu
let cuaBuoi = '';  // chuyến đã chọn chỉ có nghĩa trong buổi này
export const mucBep = () => muc;
export function doiMuc(moi) { muc = moi; nho.ghi('bep', muc); }
export function doiChuyen(k) { chuyen = k; }
/** Phần nấu dư đi theo buổi: tải lại trang vẫn còn, sang buổi sau thì về 0. */
export const doiDu = (n) => nho.ghi('nau-du', `${tt.buoi.ma} ${n}`);
const docDu = () => { const [ma, n] = nho.doc('nau-du').split(' '); return ma === tt.buoi.ma && DU.includes(Number(n)) ? Number(n) : 0; };

// ---------- Bảng món ----------
const NHOM = [['man', 'Món mặn'], ['rau', 'Rau'], ['canh', 'Canh và cơm'], ['nuoc', 'Nước']];
const nhomCua = (loai) => (loai === 'com' ? 'canh' : loai);

/** Cộng món của các phiếu. con là phần còn phải làm, pha là số ly theo từng kiểu pha. */
function gomMon(ds) {
  const gom = new Map();
  for (const d of ds) for (const g of d.dong) for (const m of g.mon) {
    if (!gom.has(m.id)) gom.set(m.id, { id: m.id, ten: m.ten, loai: m.loai, con: 0, dat: 0, pha: new Map() });
    const x = gom.get(m.id);
    x.dat += m.sl;
    if (!chuaXong(d)) continue;
    x.con += m.sl;
    if (m.loai === 'nuoc') x.pha.set(g.tuyChu, (x.pha.get(g.tuyChu) ?? 0) + m.sl);
  }
  return [...gom.values()];
}
const vePha = ({ pha }) => (pha.size > 1 || [...pha.keys()].some(Boolean)
  ? `<ul class="b-pha">${[...pha].sort(([a, x], [b, y]) => !a - !b || y - x || a.localeCompare(b, 'vi')).map(([chu, n]) => `<li>${pha.size > 1 ? `<b>${n}</b> ` : ''}${chu ? sach(thuong(chu)) : 'pha như thường'}</li>`).join('')}</ul>` : '');

/** Món đã hết thì không còn gì để nấu nên không ghi số phần, chỉ còn số phiếu phải gọi khách. */
function veHang(m, { du, xem, caBuoi, kho, het, goi, daQua }) {
  const o = kho.get(m.id);
  const so = m.loai === 'nuoc' ? m.con : Math.ceil(m.con * (100 + du) / 100);
  const phu = het.has(m.id)
    ? goi.get(m.id) ? `<button type="button" class="b-cho" data-viec="don-cho" data-id="${sach(m.id)}" data-k="${caBuoi ? '' : xem}" aria-label="${sach(m.ten)} đã hết, ${goi.get(m.id)} phiếu phải gọi khách">${goi.get(m.id)} phiếu phải gọi</button>` : `<small class="b-da-het">Đã báo hết</small>`
    : `${so > m.con ? `<small>khách đặt ${soGon(m.con)}</small>` : ''}${vePha(m)}`;
  const nut = o?.ban && !daQua ? `<button type="button" data-viec="het" data-id="${sach(m.id)}" aria-label="${o.het ? 'Bán lại' : 'Báo hết'} ${sach(m.ten)}">${o.het ? 'Bán lại' : 'Báo hết'}</button>` : '';
  return `<tr class="${het.has(m.id) ? 'b-het' : m.con ? '' : 'het-viec'}"><td class="b-so">${het.has(m.id) ? '' : soGon(so)}</td><th scope="row"><span>${sach(m.ten)}</span>${phu}</th><td class="b-ca">${caBuoi && !het.has(m.id) ? soGon(m.ca) : ''}</td><td class="b-viec">${nut}</td></tr>`;
}

function veBang(o, lam, het) {
  const { buoi } = tt;
  if (cuaBuoi !== buoi.ma) { cuaBuoi = buoi.ma; chuyen = ''; }
  const cac = khungGio(buoi);
  const gan = theoGio(lam)[0]?.k; // chuyến gần nhất còn phiếu chưa xong
  const xem = chuyen === CA_BUOI || cac.some((g) => g.k === chuyen) ? chuyen : cac.length > 1 && gan ? gan : CA_BUOI;
  const caBuoi = xem === CA_BUOI;
  const ds = buoi.don.filter((d) => d.trangThai !== 'huy' && (caBuoi || `${d.me.tu}-${d.me.den}` === xem));
  const conLai = ds.filter(chuaXong);
  const du = docDu();

  const nut = $('#bang-me', o);
  nut.hidden = cac.length < 2;
  va(nut, [...cac.map((g) => [g.k, g.tu, `Chuyến ${g.tu} đến ${g.den}`]), [CA_BUOI, 'Cả buổi', 'Cả buổi']].map(([k, chu, nhan]) => [k, `<button type="button" data-viec="chuyen-nau" data-k="${k}" aria-label="${nhan}" aria-pressed="${k === xem}">${chu}</button>`]));

  const [con, ca] = [demKhay(conLai), demKhay(ds)];
  const coc = conLai.reduce((t, d) => t + d.dong.reduce((s, g) => s + (g.loai === 'nuoc' ? g.sl : 0), 0), 0);
  const [doi] = caBuoi ? [''] : conLau(cac.find((g) => g.k === xem));
  const viec = [con && `${soGon(con)} khay`, !con && coc && `${soGon(coc)} ly nước`].filter(Boolean).join('');
  const ten = caBuoi ? hoaDau(goiBuoi(buoi)) : 'Chuyến này';
  $('#bang-tong', o).innerHTML = viec ? `<b>${viec}</b><span>${doi || 'phải làm'}</span>` : ds.length ? `${ten} đã đóng xong${ca ? ` ${soGon(ca)} khay` : ''}.` : `${ten} chưa có phiếu nào.`;

  const oDu = $('#nau-du', o);
  $('#o-du', o).hidden = !conLai.some((d) => d.soKhay);
  if (document.activeElement !== oDu) oDu.value = du;
  oDu.classList.toggle('dang-du', du > 0);

  const kho = new Map(tt.mon?.ma === buoi.ma ? tt.mon.mon.map((m) => [m.id, m]) : []);
  // Cột Cả buổi lấy đúng số máy chủ đếm
  const caMon = new Map(buoi.tongMon.map((m) => [m.id, m.sl]));
  const gom = gomMon(ds);
  // Đổi món cho mọi phiếu xong thì món hết không còn trong phiếu nào, vẫn giữ một hàng để có chỗ bấm Bán lại
  for (const m of kho.values()) if (m.ban && m.het && !gom.some((x) => x.id === m.id)) gom.push({ id: m.id, ten: m.ten, loai: m.loai, con: 0, dat: 0, pha: new Map() });
  const mon = gom.map((m) => ({ ...m, ca: caMon.get(m.id) ?? m.dat })).sort((a, b) => het.has(a.id) - het.has(b.id) || !a.con - !b.con || b.dat - a.dat || a.ten.localeCompare(b.ten, 'vi'));
  const goi = new Map(); // món đã hết -> số phiếu của chuyến đang xem còn phải gọi khách
  for (const m of conLai.flatMap((d) => monVuong(d, het))) goi.set(m.id, (goi.get(m.id) ?? 0) + 1);
  const phu = { du, xem, caBuoi, kho, het, goi, daQua: truoc(buoi.ma, buoi.buoiLam) };
  const bang = $('#bang-mon', o);
  bang.hidden = !mon.length;
  bang.classList.toggle('ca-buoi', caBuoi);
  bang.classList.toggle('xong-het', !conLai.length);
  va($('tbody', bang), NHOM.flatMap(([loai, chu]) => {
    const nhom = mon.filter((m) => nhomCua(m.loai) === loai);
    return nhom.length ? [[`n-${loai}`, `<tr class="b-nhom"><th colspan="4" scope="colgroup">${chu}</th></tr>`], ...nhom.map((m) => [m.id, veHang(m, phu)])] : [];
  }));
}

// ---------- Phiếu ----------
const BUOC = { moi: ['Đóng hộp', 'nut nut-vien'], dang_lam: ['Đã đóng xong', 'nut'] };

/** Một dòng món trên phiếu. Món đã báo hết thì gạch đi để người đứng bếp biết phiếu này phải gọi khách. */
const veMon = (m, het, phu = '') => `<li class="${m.loai} ${het.has(m.id) && !m.du ? 'het' : ''}">${m.sl > 1 || m.loai === 'nuoc' ? `<b>${m.sl}</b>` : ''}<span>${sach(m.ten)}${phu ? `<i>${sach(phu)}</i>` : ''}${m.goc ? `<i class="thay">thay ${sach(thuong(m.goc))}</i>` : ''}</span></li>`;
function veKhay(g, i, nhieu, het) {
  const ten = tenKhay(g, i, nhieu);
  const [man, kem] = [monKhay(g).filter((m) => m.loai === 'man'), monKhay(g).filter((m) => m.loai !== 'man')];
  return `<div class="khay-ph">${ten ? `<h4>${sach(ten)}</h4>` : ''}<ul>${man.map((m) => veMon(m, het)).join('')}</ul><ul>${kem.map((m) => veMon(m, het)).join('')}${khongLay(g).map((ten) => `<li class="khong">Không lấy ${sach(ten)}</li>`).join('')}</ul></div>`;
}
const beRong = (khay) => (khay > 2 ? 'rong-het' : khay === 2 ? 'rong-doi' : '');
const kemTen = (ds) => ds.map((m) => sach(thuong(m.ten))).join(', ');

function vePhieu(d, het) {
  const khay = d.dong.filter((g) => g.loai === 'suat');
  const nuoc = d.dong.filter((g) => g.loai === 'nuoc');
  const [chu, lop] = BUOC[d.trangThai];
  const vuong = monVuong(d, het);
  const dangLam = d.trangThai === 'dang_lam'; // đang đóng dở thì hộp có khi đã có món đó rồi, nên vẫn đóng xong được
  const doi = `<button type="button" class="nut nut-vien" data-viec="doi-mon" data-id="${d.id}" aria-label="Đổi món phiếu số ${d.so}">Đổi món</button>`;
  const buoc = `<button type="button" class="${lop}" data-viec="buoc" data-id="${d.id}" aria-label="${chu} phiếu số ${d.so}">${chu}</button>`;
  const viec = !vuong.length ? buoc : dangLam ? buoc + doi : `<a class="nut nut-hoi" href="${d.sdt ? 'tel' : 'mailto'}:${sach(lienHe(d))}" aria-label="${d.sdt ? 'Gọi' : 'Gửi email cho'} khách ${sach(d.ten)}, ${sach(lienHe(d))}">${d.sdt ? `${HINH.goi}Gọi khách` : 'Gửi email'}</a>${doi}`;
  return `<article class="ph ${beRong(khay.length)} ${vuong.length ? 'vuong' : ''} ${dangLam ? 'dang-lam' : ''}" data-moc data-phieu="${d.id}" aria-label="Phiếu số ${d.so}, ${sach(noiCua(d))}, ${TRANG_THAI[d.trangThai].toLowerCase()}"><div class="giay">
    <label class="ph-dau"><span class="ph-so">${d.so}</span><span class="ph-noi">${sach(noiCua(d))}${!d.tem ? '' : d.tem === dauTem(d) ? '<small>Đã in tem</small>' : '<small class="lech">Phiếu đã đổi, in lại tem</small>'}</span><input type="checkbox" data-chon="${d.id}" data-id="${d.id}" aria-label="Chọn phiếu số ${d.so}"></label>
    ${vuong.length ? `<p class="ph-can">Hết ${kemTen(vuong)}${dangLam ? '. Trong hộp chưa có thì' : ','} ${d.sdt ? 'gọi' : 'gửi email cho'} ${sach(d.ten)}<span class="chi-rong"> ${sach(lienHe(d))}</span></p>` : ''}
    ${d.ghiChu ? `<p class="ph-nhan"><span class="an-chu">Lời nhắn: </span>${sach(d.ghiChu)}</p>` : ''}
    <div class="ph-mon ${khay.length > 1 ? 'nhieu' : ''}">${khay.map((g, i) => veKhay(g, i, khay.length > 1, het)).join('')}${nuoc.length ? `<div class="ph-nuoc">${khay.length ? '<h4>Nước</h4>' : ''}<ul>${nuoc.map((g) => veMon({ ...g.mon[0], ten: g.tenGon, sl: g.sl }, het, g.tuyChu)).join('')}</ul></div>` : ''}</div>
    <div class="ph-nut">${viec}<button type="button" class="nut-tron" data-viec="chi-tiet" data-id="${d.id}" aria-label="Chi tiết, in tem hoặc huỷ phiếu số ${d.so}" title="Chi tiết, in tem, huỷ đơn">${HINH.khac}</button></div>
  </div></article>`;
}

/** Dòng giờ giao, dính ở mép trên khi cuộn để lúc nào cũng biết đang xếp phiếu của chuyến nào. */
function veGio(g, het) {
  const { chon } = tt;
  const [chu, gap] = conLau(g);
  const ds = g.ds.filter((d) => !monVuong(d, het).length); // phiếu còn phải gọi khách thì chưa đóng được
  const du = ds.every((d) => chon.has(d.id));
  return `<div class="gio-kep"><h2>${g.tu}<span class="chi-rong"> đến ${g.den}</span></h2><p>${g.ds.length} phiếu${chu ? `, <span class="${gap ? 'gap' : ''}">${thuong(chu)}</span>` : ''}</p>
    ${ds.length ? `<button type="button" class="lk" data-viec="chon-het" data-id="${g.k}" data-ids="${ds.map((d) => d.id).join(' ')}" aria-label="${du ? 'Bỏ chọn' : 'Chọn hết'} phiếu giao lúc ${g.tu}">${du ? 'Bỏ chọn' : 'Chọn hết'}</button>` : ''}</div>`;
}

export function ve(o) {
  const { buoi } = tt;
  const het = monHet();
  const lam = buoi.don.filter(chuaXong);
  const xong = buoi.don.filter((d) => !chuaXong(d));

  $('.bep', o).dataset.muc = muc;
  for (const n of $$('.bep-muc button', o)) n.setAttribute('aria-pressed', String(n.dataset.muc === muc));
  veBang(o, lam, het);

  // Bấm Đóng hộp thì phiếu vẫn ở nguyên chỗ, nên chỉ xếp theo số. Phiếu dính món hết lên trước, đổi món xong cũng không tụt xuống
  const dinhHet = (d) => d.dong.some((g) => g.bo?.some((m) => m.loai !== 'com') || g.mon.some((m) => m.goc || het.has(m.id)));
  const ds = [];
  for (const g of theoGio(lam)) {
    ds.push([`gio-${g.k}`, veGio(g, het)]);
    ds.push([`luoi-${g.k}`, '<div class="luoi"></div>', g.ds.sort((a, b) => dinhHet(b) - dinhHet(a) || a.so - b.so).map((d) => [d.id, vePhieu(d, het)])]);
  }
  if (!lam.length) {
    const daQua = truoc(buoi.ma, buoi.buoiLam);
    const chu = daQua ? '' : buoi.ngay === maNgay(luc()) && gio(luc()) >= buoi.chotDon ? `Đã qua giờ chốt ${sach(buoi.chotDon)}, đơn đặt từ giờ tính sang buổi sau.` : 'Khách đặt cơm thì phiếu tự hiện ở đây.';
    ds.push(['rong', `<div class="rong"><h2>${xong.some((d) => d.trangThai !== 'huy') ? 'Đã đóng xong hết phiếu của buổi này' : `${daQua ? 'Buổi này không' : 'Chưa'} có phiếu nào phải làm`}</h2>${chu && `<p>${chu}</p>`}</div>`]);
  }
  va($('#kep', o), ds);
  veChon(o);

  // Phiếu đã qua bếp
  const hop = $('#da-dong', o);
  hop.hidden = !xong.length;
  $('summary', hop).textContent = `Phiếu đã đóng xong hoặc đã huỷ (${xong.length})`;
  va($('ul', hop), xong.map((d) => [d.id, `<li><button type="button" class="ca-hang" data-viec="chi-tiet" data-id="${d.id}"><span class="so">${d.so}</span><span class="hang-chu"><b>${sach(noiCua(d))}</b>${sach(d.ten)}${d.tem && d.trangThai === 'huy' ? '<i>Bỏ tem đã in</i>' : ''}</span><span class="tt ${d.trangThai}">${TRANG_THAI[d.trangThai]}</span></button></li>`]));
}

/** Chỉ cập nhật ô chọn và thanh việc cho các phiếu đang chọn. */
export function veChon(o) {
  const { chon } = tt;
  for (const i of $$('[data-chon]', o)) {
    i.checked = chon.has(Number(i.dataset.chon));
    i.closest('.ph').classList.toggle('dang-chon', i.checked);
  }
  const ds = [...chon].map(don).filter(Boolean);
  const dem = (t) => ds.filter((d) => d.trangThai === t).length;
  const thanh = $('#thanh-chon');
  thanh.hidden = !ds.length || tt.man !== 'bep' || (hep.matches && muc === 'nau');
  document.body.classList.toggle('co-chon', !thanh.hidden);
  if (thanh.hidden) return;
  const [moi, lam] = [dem('moi'), dem('dang_lam')];
  va(thanh, [
    ['so', `<p>${ds.length} phiếu</p>`],
    ...(moi ? [['moi', `<button type="button" class="nut" data-viec="nhieu" data-tu="moi">Đóng hộp${lam ? ` ${moi}<span>phiếu</span>` : ''}</button>`]] : []),
    ...(lam ? [['lam', `<button type="button" class="nut" data-viec="nhieu" data-tu="dang_lam">Đã đóng xong${moi ? ` ${lam}<span>phiếu</span>` : ''}</button>`]] : []),
    ['tem', '<button type="button" class="nut nut-vien" data-viec="in-nhieu">In tem</button>'],
    ['bo', '<button type="button" class="nut-chu" data-viec="bo-chon">Bỏ chọn</button>'],
  ]);
}
