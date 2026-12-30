// Mục Tiền nộp: ai còn cầm tiền mặt của căng tin, bao nhiêu, nhận một lần cho hết các buổi. Tiền đã nhận nằm ở dưới, chọn được khoảng ngày, bấm vào từng buổi mới xem từng người và từng đơn.
import { $, $$, LoiGoi, bao, goi, hetPhien, khiGui, moHop, oNhap } from '../chung/noi-bo.js';
import { TEN_CA, THANH_TOAN, TRANG_THAI, buoiNgay, docBuoi, hoaDau, ngayGio, ngayNgan, sach, soGon, tien } from '../chung/chu.js';
import { bang, cho, nutHet, nutTaiIn, thay } from './bang.js';
import { moDon } from './don-chi-tiet.js';
import { ganKhoang, homNay, khoangGiuaCau, khoangNhanh, oKhoang } from './khoang-ngay.js';
import { hoiKy, thuongDau } from './muc-chung.js';
import { cacCa, chuLech, conNop, tinhNop } from './nop-tien.js';
import { docTien, ganTien } from './o-tien.js';

let dangXem = null; // lần vẽ mới nhất, để nhận tiền trong hộp xong thì trang ở dưới cũng đổi theo
const taiLai = () => { if (dangXem.con()) dangXem.doiTim({}); };

/** Người còn cầm tiền mặt, ai cầm nhiều nhất đứng đầu. cac là các buổi còn phải nộp của người đó, buổi mới nhất đứng trước; con là số còn phải nộp, da là số đã nộp trước đó. */
function gomNguoi(cacBuoi) {
  const nguoi = new Map();
  for (const b of cacBuoi) for (const x of b.chua) {
    const n = nguoi.get(x.id) ?? { id: x.id, ten: x.ten, so: 0, cac: [] };
    n.so += conNop(x);
    n.cac.push({ ma: b.ma, ngay: b.ngay, ca: b.ca, con: conNop(x), da: x.daNop ?? 0, phu: x.daNop === null ? '' : x.phaiNopLucDo === x.tienMat ? 'nộp thiếu' : 'đơn đổi sau khi nộp' });
    nguoi.set(x.id, n);
  }
  return [...nguoi.values()].sort((a, b) => b.so - a.so);
}
const dongBuoi = (id, b, so, { an, phu, ai } = {}) => `<li${an ? ' hidden' : ''}><button type="button" id="${id}" data-mo="${b.ma}"${ai ? ` data-ai="${ai}"` : ''}><span>${buoiNgay(b)}${phu ? ` <small>${phu}</small>` : ''}</span>${so ? `<span>${tien(so)}</span>` : ''}</button></li>`;
const nutNhan = (n, lop, chu = n.cac.length > 1 ? 'Nhận hết' : n.cac[0].da ? 'Nhận nốt' : 'Nhận tiền') => `<button type="button" class="nut ${lop}" id="het-${n.id}" data-het="${n.id}" aria-label="${chu} của ${sach(n.ten)}">${chu}</button>`;
/** Các buổi của một người. Có đúng một buổi thì số tiền đã ghi ở trên rồi. */
const cacBuoiCua = (n) => `<ul class="nt-ds">${n.cac.map((b) => dongBuoi(`xem-${b.ma}-${n.id}`, b, n.cac.length > 1 && b.con, { phu: b.phu, ai: n.id })).join('')}</ul>`;
const SO_THUA = 5;
function veNo(cac) {
  const nguoi = gomNguoi(cac);
  const to = (nhan, so) => `<dl class="so-ds"><div class="to"><dt>${nhan}</dt><dd data-so="no">${tien(so)}</dd></div></dl>`;
  const [n] = nguoi;
  const no = !n ? '<p class="tt xong nt-het">Không ai còn nợ tiền mặt</p>'
    : nguoi.length === 1 ? `<div class="nt-dau">${to(`${sach(n.ten)} chưa nộp`, n.so)}${nutNhan(n, '')}</div>${cacBuoiCua(n)}`
      : `${to('Tiền mặt chưa nộp', nguoi.reduce((t, x) => t + x.so, 0))}<div class="nt-luoi">${nguoi.map((x) => `<div><div class="nt-dau"><h3>${sach(x.ten)} <b>${tien(x.so)}</b></h3>${nutNhan(x, 'nut-vien')}</div>${cacBuoiCua(x)}</div>`).join('')}</div>`;
  const theo = (k) => cac.flatMap((b) => b[k].map((x) => ({ b, x })));
  const dong = ({ b, x }, so, phu, viec, an) => `<li data-mo="${b.ma}" data-ai="${x.id}"${an ? ' hidden' : ''}><div><button type="button" id="xem-${b.ma}-${x.id}">${sach(x.ten)}, ${thuongDau(buoiNgay(b))}</button>${phu ? `<p class="nhac">${phu}</p>` : ''}</div><span>${so}</span>${viec}</li>`;
  const [dang, thua] = [theo('dang'), theo('thua')];
  const khoi = (ten, ds, het = '') => (ds.length ? `<div><h3>${ten}</h3><ul class="nt-viec-ds">${ds.join('')}</ul>${het}</div>` : '');
  const con = khoi('Chưa giao xong', dang.map((k) => dong(k, conNop(k.x) ? tien(conNop(k.x)) : '', `Còn ${soGon(k.x.dangGiao)} đơn đang giao`, k.b.quen ? `<a class="lk" href="#/don?tu=${k.b.ngay}&den=${k.b.ngay}&ca=${k.b.ca}&trangThai=dang_giao">Chốt đơn</a>` : '')))
    + khoi('Nộp thừa', thua.map((k, i) => dong(k, chuLech(k.x.lech), k.x.phaiNopLucDo === k.x.tienMat ? sach(k.x.ghiChu) : 'Có đơn đổi sau lúc nhận tiền', `<button type="button" class="lk" id="nop-${k.b.ma}-${k.x.id}" data-sua="${k.x.id}">Sửa</button>`, i >= SO_THUA)), thua.length > SO_THUA ? nutHet(`Xem cả ${soGon(thua.length)} lần nộp thừa`) : '');
  return `<section class="tam nt-no">${no}${con && `<div class="nt-luoi nt-con">${con}</div>`}</section>`;
}
const SO_BUOI = 12;
/** Tiền đã nhận trong khoảng đang chọn. Buổi nộp lệch vẫn nằm trong này, nên các dòng cộng lại đúng bằng số ở tiêu đề. */
function veNhan(cacBuoi, tu, den, nay, loi) {
  const ds = cacBuoi.map((b) => { const da = b.nguoi.filter((x) => x.daNop !== null); return { ...b, da: da.length, so: da.reduce((t, x) => t + x.daNop, 0), lech: da.reduce((t, x) => t + x.lech, 0) }; }).filter((b) => b.da && (b.so || b.lech));
  return `<section class="tam nt-xong"><div class="tam-dau"><h2>Đã nhận <span data-so="daNhan">${tien(ds.reduce((t, b) => t + b.so, 0))}</span></h2><form class="loc" id="f-loc">${oKhoang(tu, den, nay, ['tuan-nay', 'tuan-truoc', 'thang-nay', 'thang-truoc', 'ba-thang'])}</form></div>
  ${ds.length ? `<ul class="nt-ds">${ds.map((b, i) => dongBuoi(`buoi-${b.ma}`, b, b.so, { an: i >= SO_BUOI, phu: b.lech ? chuLech(b.lech).toLowerCase() : '' })).join('')}</ul>` : `<p class="nhac">${loi ? sach(loi) : 'Chưa nhận tiền của buổi nào trong khoảng này.'}</p>`}
  ${ds.length > SO_BUOI ? nutHet(`Xem cả ${soGon(ds.length)} buổi`) : ''}</section>`;
}
/** Tờ in để đối chiếu và ký: mỗi người một dòng cho mỗi buổi có thu tiền mặt. Trên màn hình thì ẩn. */
function veIn(cacBuoi, tu, den) {
  const ds = cacBuoi.flatMap((b) => b.nguoi.filter((x) => x.tienMat || x.daNop).map((x) => ({ b, x })));
  const cong = (so) => ds.reduce((t, { x }) => t + so(x), 0);
  const con = [['Chưa nộp', cong((x) => (x.daNop === null ? x.tienMat : 0))], ['Nộp thiếu', cong((x) => (x.daNop === null ? 0 : conNop(x)))], ['Nộp thừa', cong((x) => Math.max(0, x.lech ?? 0))]].filter(([, so]) => so); // chưa tới lượt nộp khác với nộp mà thiếu
  return `<div class="dt-in nt-in"><h2>Tiền mặt người giao nộp, ${khoangGiuaCau(tu, den)}</h2>${bang({ nhan: 'Tiền mặt người giao nộp', cot: [{ ten: 'Buổi' }, { ten: 'Người giao' }, { ten: 'Phải nộp', so: true }, { ten: 'Đã nộp', so: true }, { ten: 'Tình hình' }, { ten: 'Người nhận' }],
    hang: ds.map(({ b, x }) => [`${hoaDau(TEN_CA[b.ca])} ${ngayNgan(b.ngay)}`, sach(x.ten), soGon(x.tienMat), x.daNop === null ? '' : soGon(x.daNop), x.daNop === null ? (x.dangGiao ? 'Chưa giao xong' : 'Chưa nộp') : `${chuLech(x.lech)}${x.ghiChu ? `, ${sach(x.ghiChu)}` : ''}`, sach(x.nguoiNhan)]),
    chan: ['Cộng', '', soGon(cong((x) => x.tienMat)), soGon(cong((x) => x.daNop ?? 0)), con.map(([ten, so]) => `${ten} ${tien(so)}`).join('<br>'), ''] })}</div>`;
}

export async function ve(o, c) {
  dangXem = c;
  if (!$('[data-nt]', o)) o.innerHTML = '<div data-nt><p class="dang-tai">Đang tải…</p></div>';
  const than = $('[data-nt]', o);
  const xin = c.tim.get('buoi');
  if (xin) { // mở thẳng một buổi từ mục Hôm nay. Bỏ khỏi địa chỉ ngay, đóng hộp rồi tải lại thì không bật lên nữa
    const ai = Number(c.tim.get('nguoi'));
    for (const k of ['buoi', 'nguoi']) c.tim.delete(k);
    history.replaceState(null, '', '#/doi-soat');
    moBuoi(xin, ai);
  }
  await cho(than, c, async () => {
    const nay = await homNay();
    const macDinh = khoangNhanh('thang-nay', nay);
    const [tu, den] = [c.tim.get('tu') || macDinh[0], c.tim.get('den') || macDinh[1]];
    // Khoảng dài quá mức cho phép thì báo ngay dưới ô chọn ngày, đừng để mất cả ô đó
    const [cac, { buoi, loi }] = await Promise.all([cacCa(), goi('GET', `/api/qt/doi-soat/cac-buoi?${new URLSearchParams({ tu, den })}`).catch((e) => { if (e.trangThai !== 400) throw e; return { buoi: [], loi: e.message }; })]);
    return { cac, buoi, loi, nay, tu, den };
  }, ({ cac, buoi, loi, nay, tu, den }) => {
    c.dau('', buoi.length ? nutTaiIn('doi-soat', { tu, den }) : '');
    if (!cac.length) { than.innerHTML = '<div class="tam rong"><p>Chưa có đơn nào đi giao nên chưa có tiền để nộp.</p></div>'; return; }
    thay(than, `${veNo(cac)}${veNhan(buoi, tu, den, nay, loi)}${veIn(buoi, tu, den)}`);
    ganKhoang($('#f-loc', than), (d) => c.doiTim(d));
    than.onclick = (e) => {
      const nhan = e.target.closest('[data-het]');
      if (nhan) { moNhanHet(Number(nhan.dataset.het)); return; }
      const h = e.target.closest('[data-mo]');
      if (!h || e.target.closest('a') || getSelection().toString()) return;
      const s = e.target.closest('[data-sua]');
      if (s) moNhanTien(Number(s.dataset.sua), h.dataset.mo, taiLai, true); else moBuoi(h.dataset.mo, Number(h.dataset.ai));
    };
  });
}

// ---------- Một buổi ----------
/** Đơn của một người giao, tiền mặt đứng trước: cộng các dòng tiền mặt lại đúng bằng số phải nộp. */
function veDon(x, don) {
  const loai = (d) => (d.trangThai === 'xong' ? Object.keys(THANH_TOAN).indexOf(d.thanhToan) : 2);
  const cua = don.filter((d) => d.nguoiGiao?.id === x.id && ['dang_giao', 'xong', 'khong_nhan'].includes(d.trangThai)).sort((a, b) => loai(a) - loai(b) || a.so - b.so);
  return cua.length ? `<details><summary>Xem ${soGon(cua.length)} đơn</summary><ul>${cua.map((d) => `<li><button type="button" data-don="${d.id}"><span>Phiếu ${d.so}, ${sach(d.ten)}<small>${d.trangThai === 'xong' ? THANH_TOAN[d.thanhToan] : TRANG_THAI[d.trangThai]}</small></span>${d.trangThai === 'khong_nhan' ? '<span></span>' : `<span>${tien(d.tong)}</span>`}</button></li>`).join('')}</ul></details>` : '';
}
/** phu: người đang tìm là người khác, nên nút của người này nhạt hơn cho khỏi bấm nhầm. */
function veNguoi(x, don, phu) {
  const t = tinhNop(x);
  const dong = (ten, chu, phu = '') => `<div><dt>${ten}${phu ? `<small>${phu}</small>` : ''}</dt><dd>${chu}</dd></div>`;
  const lk = `<button type="button" class="lk" data-sua="${x.id}">Sửa số đã nộp</button><button type="button" class="lk lk-do" data-bo="${x.id}">Bỏ ghi nhận</button>`;
  const nhan = (chu) => `<button type="button" class="nut${phu ? ' nut-vien' : ''}" data-nop="${x.id}">${chu} của ${sach(x.ten)}</button>`; // hộp có vài người, nút phải nói rõ tiền của ai
  const nut = x.dangGiao ? `<p class="nhac">Còn ${soGon(x.dangGiao)} đơn đang giao, giao xong mới nhận tiền được.</p>` : t === 'chua' ? nhan('Nhận tiền')
    : t === 'khong' ? '' : `${conNop(x) ? `${nhan('Nhận nốt')}</div><div class="nt-viec">` : ''}${lk}`;
  return `<section><h3>${sach(x.ten)}</h3><dl>${dong('Tiền mặt phải nộp', tien(x.tienMat))}${x.daNop === null ? '' : dong('Đã nộp', tien(x.daNop), `${sach(x.nguoiNhan)} nhận lúc ${ngayGio(x.nopLuc)}`)}
      ${t === 'lech' ? dong(chuLech(x.lech).split(' ')[0], tien(Math.abs(x.lech)), sach(x.ghiChu)) : ''}${x.chuyenKhoan ? dong('Khách chuyển khoản', tien(x.chuyenKhoan), 'Vào thẳng tài khoản căng tin') : ''}</dl>
    ${nut && `<div class="nt-viec">${nut}</div>`}${veDon(x, don)}</section>`;
}
/** ai: bấm từ tên người nào thì người đó đứng đầu hộp. */
function moBuoi(ma, ai) {
  const h = moHop('Tiền nộp', '<p class="dang-tai">Đang tải…</p>', 'hop-nho nt-hop');
  const than = $('.hop-than', h);
  const hien = async () => {
    try {
      const [r, { don }] = await Promise.all([goi('GET', `/api/qt/doi-soat?${new URLSearchParams({ buoi: ma })}`), goi('GET', `/api/nv/buoi?${new URLSearchParams({ buoi: ma })}`)]);
      const mo = Boolean($('details[open]', than));
      $('.hop-dau h2', h).textContent = buoiNgay(r);
      than.innerHTML = r.nguoi.toSorted((a, b) => (b.id === ai) - (a.id === ai)).map((x) => veNguoi(x, don, r.nguoi.some((n) => n.id === ai) && x.id !== ai)).join('') || '<p class="rong">Buổi này không có ai đi giao.</p>';
      for (const x of $$('details', than)) x.open = mo;
      than.onclick = (e) => {
        const n = e.target.closest('[data-nop], [data-sua], [data-bo], [data-don]');
        if (!n) return;
        const doi = () => { hien(); taiLai(); };
        if (n.dataset.nop) moNhanTien(Number(n.dataset.nop), ma, doi); else if (n.dataset.sua) moNhanTien(Number(n.dataset.sua), ma, doi, true); else if (n.dataset.bo) boGhi(r.nguoi.find((x) => x.id === Number(n.dataset.bo)), ma, doi); else moDon(n.dataset.don, doi);
      };
    } catch (e) {
      if (!hetPhien(e)) than.innerHTML = `<p class="rong" role="alert">${sach(e.message)}</p>`;
    }
  };
  hien();
}

/** Lấy lại số ngay lúc mở hộp: người giao có thể vừa giao thêm đơn trong khi trang này để yên. tim() trả về { id, ten, cac }, không còn gì để nhận thì null. */
async function layMoi(tim, xong) {
  try {
    const x = await tim();
    if (x) nhanTien(x, xong); else xong();
  } catch (e) { if (!hetPhien(e)) bao(e.message, 'loi'); }
}
/** Nhận tiền của một buổi: chưa nộp thì nhận cả, nộp thiếu thì chỉ ghi số đưa thêm. sua: gõ lại tổng số đã nộp vì lần trước ghi nhầm. */
const moNhanTien = (id, ma, xong, sua = false) => layMoi(async () => {
  const x = (await goi('GET', `/api/qt/doi-soat?buoi=${ma}`)).nguoi.find((n) => n.id === id);
  if (!x || (sua ? x.daNop === null : !conNop(x))) return null;
  return { id, ten: x.ten, ghiChu: x.ghiChu, ...(sua && { cu: x.daNop }), cac: [{ ma, ...docBuoi(ma), con: sua ? x.tienMat : conNop(x), da: sua ? 0 : x.daNop ?? 0 }] };
}, xong);
const moNhanHet = (id) => layMoi(async () => gomNguoi(await cacCa()).find((n) => n.id === id), taiLai);

/** Tiền đưa một cục thì trừ dần từ buổi cũ nhất, thiếu hay thừa dồn vào buổi cuối cùng còn tiền để trừ, buổi chưa tới lượt vẫn là chưa nộp. Trả về buổi mới trước. */
function chiaTien(n, cac) {
  let con = n;
  return cac.toReversed().map((b, i) => {
    const nop = i === cac.length - 1 ? con : Math.min(con, b.con);
    con -= nop;
    return { ...b, nop };
  }).filter((b) => b.nop || cac.length === 1).reverse();
}
function nhanTien({ id, ten, cu, ghiChu, cac }, xong) {
  const phai = cac.reduce((t, b) => t + b.con, 0);
  const da = cac.reduce((t, b) => t + b.da, 0);
  const mot = cac.length === 1;
  const sua = cu !== undefined;
  const d = moHop(sua ? `Sửa số ${ten} đã nộp` : `${ten} nộp tiền`, `<form><p>${mot ? buoiNgay(cac[0]) : `${soGon(cac.length)} buổi`}, ${!da ? 'phải nộp' : mot ? `đã nộp ${tien(da)}, còn thiếu` : 'còn phải nộp'} <b>${tien(phai)}</b></p>
    ${oNhap('daNop', mot && da ? 'Số tiền đưa thêm' : 'Số tiền đã nhận', soGon(cu ?? phai), 'type="text" inputmode="numeric" autocomplete="off"')}<p class="nt-so-lai" role="status"></p>
    ${oNhap('ghiChu', 'Vì sao lệch', ghiChu ?? '', 'type="text" maxlength="200" autocomplete="off" placeholder="Thiếu tiền lẻ, mai bù"')}
    <div class="hang-nut"><button type="submit" class="nut">${sua ? 'Lưu' : 'Nhận tiền'}</button><button type="button" class="nut nut-vien" data-dong>Thôi</button></div></form>`, 'hop-nho');
  const [so, chu, oChu] = ['[name=daNop]', '.nt-so-lai', '[data-o=ghiChu]'].map((s) => $(s, d));
  const soLai = () => {
    const n = docTien(so.value);
    const chia = n === null ? [] : chiaTien(n, cac);
    const lech = chia.find((b) => b.nop !== b.con);
    const sau = cac.length - chia.length;
    // Phần thiếu nằm ở nhiều buổi thì nói rõ web ghi thiếu buổi nào bao nhiêu, còn mấy buổi coi như chưa nộp
    const o = mot || !chia.length ? '' : !sau ? `, ghi vào ${thuongDau(buoiNgay(lech ?? cac[0]))}` : `. ${lech ? `${buoiNgay(lech)} thiếu ${tien(lech.con - lech.nop)}, ` : ''}${soGon(sau)} buổi sau chưa nộp`;
    chu.textContent = n === null || n === phai ? '' : `${n < phai ? 'Còn thiếu' : 'Thừa'} ${tien(Math.abs(n - phai))}${o}.`;
    oChu.hidden = !lech; // nộp đủ thì không cần giải thích
  };
  ganTien(so);
  so.addEventListener('input', soLai);
  soLai();
  so.select();
  khiGui($('form', d), async (y) => {
    const n = docTien(y.daNop);
    const chia = n === null ? [] : chiaTien(n, cac);
    if (!chia.length) throw new LoiGoi(400, { loi: 'Ghi số tiền đã nhận.', cacLoi: { daNop: 'Ghi số tiền đã nhận.' } });
    let da = 0;
    try {
      for (const b of chia) { await goi('PUT', `/api/qt/doi-soat/${id}`, { buoi: b.ma, daNop: b.da + b.nop, ghiChu: b.nop === b.con ? '' : y.ghiChu }); da++; } // buổi lệch đứng đầu, thiếu lý do thì chưa buổi nào bị ghi
    } catch (e) { if (da) xong(); throw e; }
    d.close();
    bao(sua ? `Đã sửa số ${ten} nộp thành ${tien(n)}` : `Đã nhận ${tien(n)} của ${ten}`);
    xong();
  });
}
async function boGhi(x, ma, xong) {
  if (!await hoiKy('Bỏ ghi nhận nộp tiền?', `${x.ten} sẽ trở lại là chưa nộp ${tien(x.tienMat)} của ${thuongDau(buoiNgay(docBuoi(ma)))}.`, 'Bỏ ghi nhận')) return;
  try { await goi('PUT', `/api/qt/doi-soat/${x.id}`, { buoi: ma, daNop: null }); bao(`Đã bỏ ghi nhận của ${x.ten}`); } catch (e) { bao(e.message, 'loi'); }
  xong();
}
