// Mục Doanh thu, bày theo lớp: tổng thu, chi, thu trừ chi, tiền mặt và chuyển khoản, biểu đồ; trưa so với tối; phân tích, mỗi lần xem một thẻ; bảng từng kỳ, bấm vào kỳ để đi sâu xuống ngày rồi xuống từng đơn.
// Doanh thu tính theo ngày giao và chỉ gồm đơn đã giao xong. Mọi con số lấy từ máy chủ, trang chỉ cộng lại để đối chiếu. Bản in thì mở hết các lớp ra giấy.
import { $, $$, goi, moHop } from '../chung/noi-bo.js';
import { LOAI, TEN_CA, THANH_TOAN, congNgay, hoaDau, ngayNgan, sach, soGon, thu as tenThu, thuNgay, tien } from '../chung/chu.js';
import { CHU_GIAI_BUOI, bang, cho, nutTaiIn, phanTram, thay, vach } from './bang.js';
import { bieuDo } from './bieu-do.js';
import { ganKhoang, homNay, khoangGiuaCau, khoangNhanh, kySoSanh, oKhoang, tenKhoang } from './khoang-ngay.js';

const NHOM = { ngay: 'Ngày', tuan: 'Tuần', thang: 'Tháng' };
const tenKy = (k, nhom) => (nhom === 'ngay' ? thuNgay(k.tu) : nhom === 'tuan' ? `${ngayNgan(k.tu)} đến ${ngayNgan(k.den)}` : `Tháng ${Number(k.tu.slice(5, 7))}/${k.tu.slice(0, 4)}`);
const nhanKy = (k, nhom) => (nhom === 'thang' ? `T${Number(k.tu.slice(5, 7))}` : ngayNgan(k.tu));
const coSo = (k) => k.don > 0 || k.chi > 0;
/** Những cách gộp ra từ hai kỳ có số trở lên. Còn đúng một kỳ thì hình và bảng chỉ lặp lại con số ở trên nên không bày ra. */
function cachGop(ngay) {
  const co = ngay.filter(coSo).map((k) => k.tu);
  const dauKy = { ngay: (n) => n, tuan: (n) => congNgay(n, -((new Date(`${n}T00:00:00Z`).getUTCDay() + 6) % 7)), thang: (n) => n.slice(0, 7) };
  return co.length ? Object.keys(NHOM).filter((k) => dauKy[k](co[0]) !== dauKy[k](co.at(-1))) : [];
}
const lkDon = (r, ve, them = { trangThai: 'xong' }) => `#/don?${new URLSearchParams({ tu: r.tu, den: r.den, ...them, ve })}`;
/** Bấm vào tuần hay tháng thì mở các ngày trong đó, bấm vào ngày thì mở các đơn đã giao của ngày đó. ve là chỗ để quay lại. */
const lkKy = (k, nhom, ve) => (nhom === 'ngay' ? lkDon(k, ve) : `#/doanh-thu?${new URLSearchParams({ tu: k.tu, den: k.den, nhom: 'ngay', ve })}`);

const tenVe = (ve) => { const t = new URLSearchParams(ve); const [tu, den] = [t.get('tu'), t.get('den')]; return /^\d{4}-\d\d-\d\d$/.test(tu) && /^\d{4}-\d\d-\d\d$/.test(den) ? khoangGiuaCau(tu, den) : 'trang trước'; };
const veLoc = (tu, den, nay, ve) => `${ve ? `<p class="dt-ve"><a class="lk" href="#/doanh-thu?${sach(ve)}">Quay lại ${sach(tenVe(ve))}</a></p>` : ''}<form class="loc" id="f-loc">${oKhoang(tu, den, nay)}</form>`;

const veLech = (cac) => `<section class="tam dt-lech" role="alert"><h2>Số liệu đang lệch</h2><p>Cộng bằng nhiều cách ra số không giống nhau. Đừng dùng số ở trang này để báo cáo, chụp lại màn hình và gửi cho người phụ trách web.</p>
  <ul>${cac.filter((x) => !x.khop).map((x) => `<li>${sach(x.ten)} ra ${tien(x.tinh)}, đáng lẽ là ${tien(x.phaiLa)}</li>`).join('')}</ul></section>`;

// ---------- Tổng ----------
/** Bỏ số năm nay cho gọn: "1/11 tới 28/11", còn năm khác thì vẫn ghi. */
const boNam = (chu, nay) => chu.replaceAll(`/${nay.slice(0, 4)}`, '');
/**
 * Đem hai kỳ ra so cho công bằng. k là kỳ đang xem, bỏ ngày hôm nay vì còn đang bán; s là kỳ trước.
 * So bằng tiền thu trung bình một ngày bán, vì hai kỳ ít khi bán đúng ngần ấy ngày như nhau.
 * du: kỳ kia bán quá ít ngày thì con số phần trăm nào cũng là may rủi, chỉ nói số ngày. deu: bán bằng ngày nhau, so tổng với tổng cũng được.
 */
function haiKy(k, s, dangBan) {
  const ngay = [k, s].map((x) => x.ky.filter((n) => n.don).length);
  const tb = [k, s].map((x, i) => (ngay[i] ? Math.round(x.tong.thu / ngay[i]) : 0));
  return { k, s, ngay, tb, dangBan, du: Math.min(...ngay) > 0 && Math.min(...ngay) >= Math.max(...ngay) * 0.6, deu: ngay[0] === ngay[1] };
}
/** Tên kỳ trước khi nằm giữa câu. Đang xem dở tháng này, tuần này thì gọi là cùng kỳ, đỡ phải đọc hai ngày đầu cuối. */
function tenTruoc({ k, s }, nay) {
  const ten = boNam(khoangGiuaCau(s.tu, s.den), nay);
  if (!/^\d/.test(ten)) return ten;
  if (k.tu.endsWith('-01') && s.tu.endsWith('-01') && s.tu.slice(0, 7) === s.den.slice(0, 7)) return `cùng kỳ tháng ${boNam(`${Number(s.tu.slice(5, 7))}/${s.tu.slice(0, 4)}`, nay)}`;
  if (k.tu === khoangNhanh('tuan-nay', nay)[0]) return 'cùng kỳ tuần trước';
  return k.tu === khoangNhanh('tuan-truoc', nay)[0] && k.den === khoangNhanh('tuan-truoc', nay)[1] ? 'tuần trước đó' : ten;
}
function veSoTruoc(hai, nay) {
  const { k, s, ngay, tb, dangBan, du } = hai;
  const ten = tenTruoc(hai, nay);
  const cau = (chu, soDuoc = ngay[1]) => `<p class="dt-ss"><span>${chu}.</span>${soDuoc ? '<button type="button" class="lk" id="nut-so">So sánh</button>' : ''}</p>`;
  if (dangBan) return ngay[1] ? cau(`Hôm nay còn đang bán. ${hoaDau(ten)} cả ngày thu ${tien(tb[1])}`, false) : '';
  /** Chữ đứng đầu câu hay giữa câu thì viet là hoaDau hoặc để nguyên. */
  const hon = (viet) => {
    const lech = Math.round((Math.abs(tb[0] - tb[1]) / tb[1]) * 100);
    if (!lech) return `${viet('ngang')} ${ten}`;
    if (tb[0] >= tb[1] * 2) return `<b class="tang">${viet('gấp')} ${soGon(Math.round((tb[0] / tb[1]) * 10) / 10)} lần</b> ${ten}`;
    return `<b class="${tb[0] > tb[1] ? 'tang' : 'giam'}">${viet(tb[0] > tb[1] ? 'tăng' : 'giảm')} ${lech}%</b> so với ${ten}`;
  };
  if (k.tu === k.den) return du ? cau(hon(hoaDau)) : '';
  if (!ngay[0]) return '';
  const them = du ? `, ${hon((chu) => chu)}` : ngay[1] ? `. ${hoaDau(ten.replace(/^(?=\d)/, 'từ '))} chỉ bán ${soGon(ngay[1])} ngày nên chưa so được` : '';
  return cau(`Mỗi ngày bán thu ${tien(tb[0])}${them}`);
}
/** Tiền mặt nằm trong két, chuyển khoản nằm ở ngân hàng: bấm vào là ra đúng các đơn đó để dò. */
const veTra = (r, day) => `<ul class="dt-tra">${[['tien_mat', 'tienMat'], ['chuyen_khoan', 'chuyenKhoan']].map(([ma, k]) => `<li><a href="${sach(lkDon(r, day, { thanhToan: ma }))}"><span>${THANH_TOAN[ma]}</span><b data-so="${k}">${tien(r.tong[k])}</b><small>${phanTram(r.tong[k], r.tong.thu)}</small></a></li>`).join('')}</ul>`;
const veGop = (gop, nhom) => (gop.length > 1 ? `<div class="chon" role="radiogroup" aria-label="Gộp theo">${gop.map((k) => `<label><input type="radio" id="gop-${k}" name="nhom" value="${k}"${k === nhom ? ' checked' : ''}><span>${NHOM[k]}</span></label>`).join('')}</div>` : '');
function veTong(r, soSanh, nay, gop, day) {
  const t = r.tong;
  const so = (ten, k) => `<div><dt>${ten}</dt><dd data-so="${k}">${tien(t[k])}</dd></div>`;
  return `<section class="tam"><dl class="so-ds"><div class="to"><dt>Tổng thu</dt><dd data-so="thu">${tien(t.thu)}</dd></div>
      ${t.chi ? so('Tổng chi', 'chi') + so('Thu trừ chi', 'conLai') : ''}</dl>
    ${veSoTruoc(soSanh, nay)}${t.thu ? veTra(r, day) : ''}
    ${gop.length ? `<div class="dt-hinh">${veGop(gop, r.nhom)}<div data-do></div></div>` : ''}</section>`;
}
function veKhac({ tong: t }) {
  const ds = (...hang) => { const co = hang.filter(([, , n]) => n); return co.length ? `<dl>${co.map(([ten, k, n]) => `<div><dt>${ten}</dt><dd data-so="${k}">${tien(n)}</dd></div>`).join('')}</dl>` : ''; };
  const ngoai = ds(['Đang chờ thu', 'choThu', t.choThu], [`${soGon(t.donMat)} đơn khách không nhận`, 'matThu', t.matThu]);
  return `<section class="tam dt-khac"><h2>${t.don ? `Đã bán <span data-so="don">${soGon(t.don)}</span> đơn, <span data-so="suat">${soGon(t.suat)}</span> suất` : 'Chưa giao xong đơn nào'}</h2>${ds(['Thu mỗi đơn', 'tbDon', t.tbDon])}
    ${ngoai && `<h3>Chưa tính vào tổng thu</h3>${ngoai}`}</section>`;
}

// ---------- So sánh ----------
/** Bảng so sánh nhỏ, trên điện thoại vẫn là bảng để nhìn ngang mà so. hang: [tên, số thứ nhất, số thứ hai, ...] */
const bangSo = (nhan, cot, hang) => `<table class="dt-bang-so">${nhan && `<caption>${nhan}</caption>`}<thead><tr><td></td>${cot.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead>
  <tbody>${hang.map(([ten, ...so]) => `<tr><th scope="row">${ten}</th>${so.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const chenh = (a, b) => (a === b ? 'bằng' : b > 0 ? `${a > b ? 'tăng' : 'giảm'} ${Math.round((Math.abs(a - b) / b) * 100)}%` : '');
/** Số kỳ này, dưới nó là phần chênh so với kỳ trước. Hai kỳ bán khác số ngày thì chỉ những dòng tính theo một ngày, một đơn mới có phần chênh. */
function soKyTruoc({ k: r, s, ngay, tb, dangBan, du, deu }, nay, nhan = '') {
  const [a, b] = [{ ...r.tong, ngay: ngay[0], tbNgay: tb[0] }, { ...s.tong, ngay: ngay[1], tbNgay: tb[1] }];
  const co = (k) => !dangBan && du && k !== 'ngay' && (deu || k.startsWith('tb'));
  return bangSo(nhan, [r, s].map((x) => boNam(tenKhoang(x.tu, x.den), nay)), [['Ngày đã bán', 'ngay'], ['Thu mỗi ngày bán', 'tbNgay'], ['Thu mỗi đơn', 'tbDon'], ['Tổng thu', 'thu'], ['Tổng chi', 'chi'], ['Thu trừ chi', 'conLai'], ['Đơn đã giao', 'don'], ['Số suất', 'suat']]
    .filter(([, k]) => (a[k] || b[k]) && (r.tu !== r.den || !k.toLowerCase().endsWith('ngay'))).map(([ten, k]) => [ten, `${soGon(a[k])}<small>${co(k) ? chenh(a[k], b[k]) : ''}</small>`, soGon(b[k])]));
}
const CA = Object.keys(TEN_CA);
/** Khoảng này hoặc khoảng đem so có bán cả hai buổi thì mới tách, căng tin chỉ bán một buổi thì khỏi. */
const coHaiBuoi = (r, s) => CA.every((ca) => [r, s].some((x) => x.theoCa.find((k) => k.ca === ca).don));
function soHaiBuoi(r, soSanh, nay, nhan = '') {
  const moi = (viet) => r.theoCa.map((k) => viet(k));
  const tb = (x, ca) => { const k = x.theoCa.find((y) => y.ca === ca); return k.soBuoi ? Math.round(k.thu / k.soBuoi) : 0; };
  return bangSo(nhan, CA.map((ca) => `Buổi ${TEN_CA[ca]}`), [['Thu', ...moi((k) => soGon(k.thu))], ['Trong tổng thu', ...moi((k) => phanTram(k.thu, r.tong.thu))],
    ['Đơn đã giao', ...moi((k) => soGon(k.don))], ['Số suất', ...moi((k) => soGon(k.suat))], ['Buổi đã bán', ...moi((k) => soGon(k.soBuoi))], ['Thu mỗi buổi', ...moi((k) => soGon(tb(r, k.ca)))], ...(soSanh.du && !soSanh.dangBan ? [[`So với ${tenTruoc(soSanh, nay)}`, ...moi((k) => chenh(tb(soSanh.k, k.ca), tb(soSanh.s, k.ca)))]] : []), ['Thu mỗi đơn', ...moi((k) => soGon(k.tbDon))]]);
}
const veHaiBuoi = (r, day) => `<section class="tam" id="hai-buoi"><div class="tam-dau"><h2>Trưa và tối</h2><button type="button" class="lk" id="nut-hai">So sánh</button></div>
  <div class="dt-thanh" aria-hidden="true">${r.theoCa.filter((k) => k.thu).map((k) => `<i class="${k.ca}" style="flex-grow:${k.thu}"></i>`).join('')}</div>
  <ul class="dt-ca">${r.theoCa.map((k) => `<li><a href="${sach(lkDon(r, day, { ca: k.ca, trangThai: 'xong' }))}"><i class="${k.ca}"></i>Buổi ${TEN_CA[k.ca]}<b data-so="${k.ca}">${tien(k.thu)}</b><span>${phanTram(k.thu, r.tong.thu)}</span></a></li>`).join('')}</ul></section>`;

// ---------- Phân tích ----------
/** Trung bình một ngày của từng thứ trong tuần. ngay chỉ gồm những ngày đã bán xong. */
function theoThu(ngay, haiBuoi) {
  const gom = new Map();
  for (const k of ngay) { const t = new Date(`${k.tu}T00:00:00Z`).getUTCDay(); const g = gom.get(t) ?? { ten: tenThu(k.tu), ngay: 0, thu: 0, toi: 0 }; g.ngay++; g.thu += k.thu; g.toi += k.thuToi; gom.set(t, g); }
  return [...gom].sort(([a], [b]) => (a + 6) % 7 - (b + 6) % 7).map(([, g]) => ({ ten: g.ten, phu: `${soGon(g.ngay)} ngày`, so: Math.round(g.thu / g.ngay), ...(haiBuoi && { toi: g.toi / g.ngay }) }));
}
/** Ngày thu nhiều nhất và ít nhất, trong những ngày đã bán xong. */
function caoThap(ngay, day) {
  const ds = ngay.toSorted((a, b) => b.thu - a.thu);
  const mot = (ten, k) => `<p>${ten} <a class="lk" href="${sach(lkKy(k, 'ngay', day))}">${thuNgay(k.tu)}</a>, ${tien(k.thu)}</p>`;
  return `<div class="dt-cao-thap">${mot('Cao nhất', ds[0])}${mot('Thấp nhất', ds.at(-1))}</div>`;
}
let dangThe = 'mon'; // giữ thẻ đang xem khi đổi khoảng ngày
function vePhanTich(r, ngay, day, haiBuoi, nay) {
  const t = r.tong;
  // Hôm nay còn đang bán, tính vào thì ngày nào cũng thành ngày thấp nhất và kéo trung bình của thứ đó xuống
  const daBan = ngay.filter((k) => k.don && k.tu < nay);
  const the = [
    ['mon', 'Món', r.theoMon.length, () => { // suất nào cũng có canh, để chung thì canh luôn đứng đầu và các món khác lép hết
      const mon = (canh) => r.theoMon.filter((x) => (x.loai === 'canh') === canh).map((x) => ({ ten: x.ten, so: x.sl, chu: `${soGon(x.sl)} phần` }));
      return `${vach(mon(false), { nhan: 'Số phần của từng món mặn, món rau', dem: 8, loai: 'món' })}${mon(true).length ? `<h3>Canh</h3>${vach(mon(true), { nhan: 'Số phần của từng loại canh' })}` : ''}`;
    }],
    ['nguon', 'Nguồn thu', t.thu, () => `<h3>Bán được gì</h3>${vach([...r.theoMuc.map((x) => ({ ten: `Suất ${tien(x.gia)}`, phu: `${soGon(x.sl)} suất`, so: x.tien })), { ten: 'Nước uống', phu: `${soGon(r.theoNuoc.reduce((c, x) => c + x.sl, 0))} ly`, so: t.tienNuoc }, { ten: 'Tiền ship', so: t.tienShip }].filter((x) => x.so), { tong: t.thu, nhan: 'Tiền thu theo nguồn' })}
      ${r.theoNuoc.length ? `<h3>Từng loại nước</h3>${vach(r.theoNuoc.map((x) => ({ ten: x.ten, phu: `${soGon(x.sl)} ly`, so: x.tien })), { nhan: 'Tiền nước theo loại', dem: 4, loai: 'loại nước' })}` : ''}`],
    ['noi', 'Nơi nhận', r.theoNoi.length, () => vach(r.theoNoi.map((x) => ({ ten: x.ten, phu: `${soGon(x.don)} đơn${x.kieu === 'quay' ? ', khách tự ra lấy' : ''}`, so: x.tien })), { tong: t.thu, nhan: 'Tiền thu theo nơi nhận', dem: 8, loai: 'nơi nhận' })],
    ['khach', 'Người đặt', r.theoKhach.length, () => vach(r.theoKhach.map((x) => ({ ten: LOAI[x.loai] ?? 'Nhân viên và người chưa khai', phu: `${soGon(x.nguoi)} người, ${soGon(x.don)} đơn`, so: x.tien })), { tong: t.thu, nhan: 'Tiền thu theo loại người đặt' })],
    ['thu', 'Thứ trong tuần', daBan.length > 1, () => `<p class="nhac">Thu trung bình một ngày${ngay.some((k) => k.don && k.tu >= nay) ? ', chưa tính hôm nay vì còn đang bán' : ''}</p>${haiBuoi ? CHU_GIAI_BUOI : ''}${vach(theoThu(daBan, haiBuoi), { nhan: 'Tiền thu trung bình một ngày theo thứ' })}${caoThap(daBan, day)}`],
  ].filter(([, , co]) => co);
  const dang = the.some(([id]) => id === dangThe) ? dangThe : the[0]?.[0];
  // Chi theo nhóm đã có trang Khoản chi, ở đây chỉ in ra giấy cho đủ báo cáo
  const chi = t.chi ? `<div class="dt-in" data-ten="Chi tiêu">${vach(r.theoNhomChi.map((x) => ({ ten: x.ten, so: x.tien })), { tong: t.chi, nhan: 'Tiền chi theo nhóm' })}</div>` : '';
  return `<section class="tam dt-pt${dang ? '' : ' dt-in'}" aria-label="Phân tích">${dang ? `<div class="the" role="tablist" aria-label="Phân tích theo">${the.map(([id, ten]) => `<button type="button" role="tab" id="the-${id}" aria-controls="pt-${id}" aria-selected="${id === dang}"${id === dang ? '' : ' tabindex="-1"'}>${ten}</button>`).join('')}</div>` : ''}
    ${the.map(([id, ten, , trong]) => `<div role="tabpanel" id="pt-${id}" aria-labelledby="the-${id}" data-ten="${ten}"${id === dang ? '' : ' hidden'}>${trong()}</div>`).join('')}${chi}</section>`;
}
function ganThe(o) {
  const the = $$('[role=tab]', o);
  /** Đưa thẻ đang xem vào giữa hàng để hai bên còn ló ra thẻ khác. Tự tính vì scrollIntoView kéo theo cả trang. */
  const vaoGiua = (x) => { const [h, k] = [x.parentElement, x.getBoundingClientRect()]; h.scrollLeft += k.left + k.width / 2 - h.getBoundingClientRect().left - h.clientWidth / 2; };
  const chon = (x) => {
    dangThe = x.id.slice(4);
    for (const y of the) { y.setAttribute('aria-selected', String(y === x)); y.tabIndex = y === x ? 0 : -1; $(`#pt-${y.id.slice(4)}`, o).hidden = y !== x; }
    vaoGiua(x);
  };
  the.forEach((x, i) => {
    x.onclick = () => chon(x);
    x.onkeydown = (e) => { const b = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (b) { const y = the[(i + b + the.length) % the.length]; chon(y); y.focus(); } };
    if (x.ariaSelected === 'true') vaoGiua(x);
  });
}

// ---------- Bảng từng kỳ ----------
const COT = [['Đơn', 'don'], ['Số suất', 'suat', 'phu'], ['Tiền cơm', 'tienSuat', 'phu'], ['Tiền nước', 'tienNuoc', 'phu'], ['Tiền ship', 'tienShip', 'phu'], ['Tiền mặt', 'tienMat', 'phu'], ['Chuyển khoản', 'chuyenKhoan', 'phu'],
  ['Thu trưa', 'thuTrua', 'phu'], ['Thu tối', 'thuToi', 'phu'], ['Thu', 'thu'], ['Chi', 'chi'], ['Thu trừ chi', 'conLai']];
let duCot = false;
const SO_DONG = 8;
function veBang(r, day, haiBuoi) {
  const bo = [...(haiBuoi ? [] : ['thuTrua', 'thuToi']), ...(r.tong.chi ? [] : ['chi', 'conLai'])];
  const cot = COT.filter(([, k]) => !bo.includes(k));
  const dong = (ten, k) => [ten, ...cot.map(([, ma]) => (k[ma] ? soGon(k[ma]) : ''))];
  const ds = r.ky.filter(coSo).reverse();
  const goi = NHOM[r.nhom].toLowerCase();
  const ten = (k) => (r.nhom === 'ngay' ? `<span>${tenThu(k.tu)} </span>${ngayNgan(k.tu)}` : tenKy(k, r.nhom)); // bảng đủ cột trên màn vừa thì bỏ tên thứ cho mỗi ngày vừa một hàng
  return `<section class="tam dt-ky${duCot ? ' du' : ''}" id="bang-ky"><div class="tam-dau"><h2>Từng ${goi}</h2><button type="button" class="lk" id="nut-du" aria-pressed="${duCot}">${duCot ? 'Xem gọn' : 'Xem đủ cột'}</button></div>${bang({ lop: 'ky', nhan: `Thu và chi từng ${goi}`, cot: [{ ten: NHOM[r.nhom] }, ...cot.map(([ten, ma, lop]) => ({ ten, so: true, lop: `c-${ma}${lop ? ` ${lop}` : ''}` }))],
    hang: ds.map((k) => { const lk = sach(lkKy(k, r.nhom, day)); const h = dong(`<a href="${lk}">${ten(k)}</a>`, k); h.thuocTinh = `data-mo="${lk}"`; return h; }), chan: dong(`Cộng cả ${soGon(ds.length)} ${goi}`, r.tong), dem: SO_DONG, het: `Xem cả ${soGon(ds.length)} ${goi}` })}</section>`;
}

export async function ve(o, c) {
  const nay = await homNay();
  if (!c.con()) return;
  const macDinh = khoangNhanh(Number(nay.slice(8)) <= 10 ? '30-ngay' : 'thang-nay', nay); // đầu tháng thì tháng này chưa có gì để xem
  const [tu, den] = [c.tim.get('tu') || macDinh[0], c.tim.get('den') || macDinh[1]];
  if (!$('[data-dt]', o)) o.innerHTML = '<div data-loc></div><div data-dt><p class="dang-tai">Đang tải…</p></div>';
  thay($('[data-loc]', o), veLoc(tu, den, nay, c.tim.get('ve')));
  ganKhoang($('#f-loc', o), (d) => c.doiTim({ ...d, ve: '' }));
  const than = $('[data-dt]', o);
  const dau = (nut) => c.dau('', nut);
  if (!$('.dt', than)) dau(''); // đang có số cũ thì để yên hai nút trong lúc chờ số mới

  const hoi = (a, b, n) => goi('GET', `/api/qt/doanh-thu?${new URLSearchParams({ tu: a, den: b, nhom: n })}`);
  await cho(than, c, async () => {
    const ngay = await hoi(tu, den, 'ngay'); // hỏi riêng trước, khoảng ngày sai thì có câu báo đúng của nó
    const gop = cachGop(ngay.ky);
    // Khoảng dài thì gộp sẵn cho cột khỏi mảnh như sợi chỉ, muốn xem từng ngày vẫn bấm được
    const nhom = [c.tim.get('nhom'), ngay.ky.filter(coSo).length > 62 ? 'thang' : 'ngay'].find((n) => gop.includes(n)) ?? 'ngay';
    const homQua = congNgay(nay, -1);
    const het = den < nay ? den : homQua < tu ? den : homQua;
    const [s, k, r] = await Promise.all([hoi(...kySoSanh(tu, het), 'ngay'), het === den ? ngay : hoi(tu, het, 'ngay'), nhom === 'ngay' ? ngay : hoi(tu, den, nhom)]);
    return { r, soSanh: haiKy(k, s, het >= nay), ngay: ngay.ky, gop };
  }, ({ r, soSanh, ngay, gop }) => {
    const { nhom } = r;
    r.ky = r.ky.slice(Math.max(0, r.ky.findIndex(coSo)), r.ky.findLastIndex(coSo) + 1); // hai đầu chưa bán ngày nào thì vẽ ra chỉ toàn số 0
    const lech = r.doiChieu.khop ? '' : veLech(r.doiChieu.cac);
    if (!r.tong.don && !r.tong.chi) {
      dau('');
      const [tuTruoc, denTruoc] = khoangNhanh('thang-truoc', nay);
      than.innerHTML = `${lech}<div class="tam rong"><p>${tu === den ? 'Ngày' : 'Khoảng'} này chưa có đơn nào giao xong${r.tong.choThu ? `, đang chờ thu ${tien(r.tong.choThu)}` : ''}.</p>${r.tong.choThu ? `<a class="nut nut-vien" href="${sach(`#/don?${new URLSearchParams({ tu, den })}`)}">Xem các đơn</a>` : ''}
        ${tu === khoangNhanh('thang-nay', nay)[0] ? `<a class="nut nut-vien" href="#/doanh-thu?tu=${tuTruoc}&den=${denTruoc}">Xem tháng trước</a>` : ''}</div>`;
      return;
    }
    dau(nutTaiIn('doanh-thu', { tu: r.tu, den: r.den, nhom }));
    const haiBuoi = coHaiBuoi(r, soSanh.s);
    const nhieu = gop.length > 0;
    const day = new URLSearchParams({ tu, den, nhom, ...(c.tim.get('ve') && { ve: c.tim.get('ve') }) }).toString();
    const phanTich = vePhanTich(r, ngay, day, haiBuoi, nay);
    thay(than, `<h2 class="dt-in">Doanh thu ${khoangGiuaCau(tu, den)}</h2>${lech}
      <div class="dt"><div class="dt-chinh">${veTong(r, soSanh, nay, gop, day)}${nhieu ? '' : phanTich}</div><div class="dt-ben">${haiBuoi && r.tong.thu ? veHaiBuoi(r, day) : ''}${veKhac(r)}</div></div>
      <div class="dt-in dt-in-so">${soSanh.ngay[1] ? soKyTruoc(soSanh, nay, 'So với kỳ trước') : ''}${haiBuoi ? soHaiBuoi(r, soSanh, nay, 'Buổi trưa và buổi tối') : ''}</div>
      ${nhieu ? `<div class="dt-doi">${phanTich}${veBang(r, day, haiBuoi)}</div>` : ''}`);
    if (nhieu) {
      for (const x of $$('[name=nhom]', than)) x.onchange = () => c.doiTim({ tu, den, nhom: x.value });
      bieuDo($('[data-do]', than), r.ky.map((k) => ({ ten: tenKy(k, nhom), nhan: nhanKy(k, nhom), thu: k.thu, thuTrua: k.thuTrua, thuToi: k.thuToi, chi: k.chi, don: k.don, href: lkKy(k, nhom, day), tenLk: nhom === 'ngay' ? 'Xem các đơn' : 'Xem từng ngày' })), `Biểu đồ thu và chi từng ${NHOM[nhom].toLowerCase()}, ${tenKhoang(tu, den)}`, haiBuoi);
      const ky = $('#bang-ky', than);
      $('#nut-du', ky).onclick = (e) => {
        duCot = ky.classList.toggle('du');
        e.target.setAttribute('aria-pressed', String(duCot));
        e.target.textContent = duCot ? 'Xem gọn' : 'Xem đủ cột';
      };
      $('.ky', ky).onclick = (e) => { const h = e.target.closest('[data-mo]'); if (h && !e.target.closest('a') && !getSelection().toString()) location.hash = h.dataset.mo; };
    }
    ganThe(than);
    const mo = (id, ten, trong) => { const n = $(id, than); if (n) n.onclick = () => moHop(ten, trong()); };
    mo('#nut-so', `So với ${tenTruoc(soSanh, nay)}`, () => soKyTruoc(soSanh, nay) + (soSanh.k.den < den ? '<p class="nhac">Chưa tính hôm nay vì còn đang bán.</p>' : ''));
    mo('#nut-hai', 'Buổi trưa và buổi tối', () => soHaiBuoi(r, soSanh, nay));
  });
  if ($('[data-thu-lai]', than)) dau('');
}
