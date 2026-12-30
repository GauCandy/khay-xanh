// Mục Hôm nay: tiền các đơn hôm nay, từng buổi, bảy ngày qua; bên phải là việc đang chờ và món được chọn nhiều. Khi trang đang hiện thì vài giây hỏi máy chủ một lần, có gì đổi mới lấy lại số.
import { $, $$, bao, goi, hetPhien, moHop } from '../chung/noi-bo.js';
import { TEN_CA, TRANG_THAI, congNgay, gio, hoaDau, maNgay, ngayNgan, sach, soGon, tenBuoi, thu, thuNgay, tien } from '../chung/chu.js';
import { CHU_GIAI_BUOI, cho, thay, vach } from './bang.js';
import { oSoDon, themHuy } from './don.js';
import { moDon } from './don-chi-tiet.js';
import { goiBuoi, luc as lucMayChu } from './khoang-ngay.js';
import { lam, thuongDau } from './muc-chung.js';
import { cacCa, chuLech, conNop } from './nop-tien.js';

const DANG_CHO = ['moi', 'dang_lam', 'cho_giao', 'dang_giao'];
const moc = (ngay, g) => Date.parse(`${ngay}T${g}:00+07:00`);

/** Đơn chậm: tới giờ giao mà chưa lên đường, hoặc hết giờ giao mà chưa tới tay khách. */
export function donCham(don, luc) {
  return don.filter((d) => DANG_CHO.includes(d.trangThai)).map((d) => {
    const qua = Math.floor((luc - moc(d.ngay, d.trangThai === 'dang_giao' ? d.me.den : d.me.tu)) / 60000);
    return { d, qua };
  }).filter((x) => x.qua > 0).sort((a, b) => b.qua - a.qua);
}
const phutChu = (n) => (n < 60 ? `${n} phút` : `${Math.floor(n / 60)} giờ${n % 60 ? ` ${n % 60} phút` : ''}`);
const lkDon = ({ ngay, ca }, trangThai) => `#/don?${sach(new URLSearchParams({ tu: ngay, den: ngay, ...(ca && { ca }), ...(trangThai && { trangThai }) }))}`;
const cong = (don, ...tt) => don.filter((d) => tt.includes(d.trangThai)).reduce((t, d) => t + d.tong, 0);

/** "khay-xanh-2026-12-26-09-12-33.db" đọc ra mốc giờ Việt Nam. */
const docLuu = (ten) => { const m = /(\d{4}-\d\d-\d\d)-(\d\d)-(\d\d)/.exec(ten); return m && { ngay: m[1], gio: `${m[2]}:${m[3]}`, luc: moc(m[1], `${m[2]}:${m[3]}`) }; };
/** Web tự sao lưu mỗi ngày, quá một ngày rưỡi chưa có bản mới là đang hỏng. */
const luuCu = (luu, luc) => !luu || luc - luu.luc > 36 * 3600e3;

// ---------- Việc cần làm ----------
function veViec({ cham, tq, cac, treo, luu, luc, tamNgung, dongHomNay, chuaLen }) {
  const nay = maNgay(luc);
  const ds = [];
  const them = (chu, phu, nut, khan = false) => ds.push(`<li${khan ? ' class="khan"' : ''}><div><p>${chu}</p>${phu ? `<p>${phu}</p>` : ''}</div>${nut}</li>`);
  const lk = (duong, chu = 'Xem') => `<a class="lk" href="${duong}">${chu}</a>`;
  if (tamNgung) them('Đang tạm ngừng nhận đơn', 'Không ai đặt được cơm trên web.', '<button type="button" class="lk" data-nhan-lai>Nhận lại</button>', true);
  else if (dongHomNay) them('Hôm nay thôi nhận đơn', 'Ngày mai web tự nhận đơn lại.', '<button type="button" class="lk" data-nhan-lai>Nhận lại</button>', true);
  for (const b of chuaLen) them(`${hoaDau(tenBuoi(b, nay))} chưa lên món`, 'Lên món rồi khách mới đặt được.', lk('/nhan-vien/#mon', 'Lên món'), b.ngay === nay);
  if (cham.length) {
    const [{ d, qua }] = cham;
    them(`${soGon(cham.length)} đơn đang chậm`, `<button type="button" class="lk" id="cham-${d.id}" data-don="${d.id}">Phiếu ${d.so}</button> ${tenBuoi(d, nay)}, trễ ${phutChu(qua)}`, lk('/nhan-vien/', 'Mở bếp'), true);
  }
  for (const b of treo) them(`${hoaDau(goiBuoi(b, nay))} còn đơn chưa chốt`, `${tien(b.choThu)} chưa rõ đã thu hay chưa.`, lk(lkDon(b)));
  if (tq.choDuyet) them(`${soGon(tq.choDuyet)} giáo viên chờ xác nhận`, '', lk('#/tai-khoan?tinhTrang=choDuyet'));
  const chua = cac.flatMap((b) => b.chua.map((n) => ({ b, ...n })));
  if (chua.length) {
    const ai = [...new Set(chua.map((x) => x.ten))];
    them(`${tien(chua.reduce((t, x) => t + conNop(x), 0))} tiền mặt chưa nộp`, sach(`${ai.slice(0, 2).join(', ')}${ai.length > 2 ? ` và ${ai.length - 2} người nữa` : ''}`), lk(chua.length === 1 ? `#/doi-soat?buoi=${chua[0].b.ma}&nguoi=${chua[0].id}` : '#/doi-soat'));
  }
  for (const [b, x] of cac.flatMap((k) => k.doi.map((n) => [k, n])).slice(0, 3)) them(`${sach(x.ten)} ${chuLech(x.lech).toLowerCase()}`, `Đơn ${goiBuoi(b, nay)} đã đổi sau lúc nhận tiền.`, lk(`#/doi-soat?buoi=${b.ma}&nguoi=${x.id}`));
  const nutLuu = '<button type="button" class="lk" data-luu>Sao lưu</button>';
  if (luuCu(luu, luc)) them('Dữ liệu chưa được sao lưu', luu ? `Bản gần nhất từ ${thuongDau(thuNgay(luu.ngay))}.` : 'Chưa có bản nào.', nutLuu);
  return `<section class="tam hn-viec"><h2>Việc cần làm</h2>${ds.length ? `<ul>${ds.join('')}</ul>` : '<p class="nhac">Không có việc nào đang chờ bạn.</p>'}
    ${luuCu(luu, luc) ? '' : `<p class="hn-luu">Đã sao lưu lúc ${luu.gio}${luu.ngay === nay ? '' : `, ${thuongDau(thuNgay(luu.ngay))}`}. ${nutLuu}</p>`}</section>`;
}

// ---------- Từng buổi ----------
/** Buổi đang ở đâu: nhận đơn, đã chốt, đang giao hay đã xong. Trả về [màu chấm, chữ, câu về giờ]. */
function tinhBuoi(b, { luc, tamNgung, dongHomNay, chuaLen }) {
  const [tu, den] = [b.meGiao.map((m) => m.tu).sort()[0], b.meGiao.map((m) => m.den).sort().at(-1)];
  const chot = moc(b.ngay, b.chotDon);
  if (luc < chot) {
    const con = b.ngay === maNgay(luc) ? `, còn ${phutChu(Math.ceil((chot - luc) / 60000))}` : '';
    return [...(tamNgung ? ['khong_nhan', 'Tạm ngừng'] : dongHomNay && b.ngay === maNgay(luc) ? ['khong_nhan', 'Thôi nhận đơn'] : chuaLen.some((x) => x.ma === b.ma) ? ['khong_nhan', 'Chưa lên món'] : b.conSuat === 0 ? ['huy', 'Đủ suất'] : ['xong', 'Đang nhận đơn']), `Chốt đơn ${b.chotDon}${con}.`];
  }
  const con = b.don.some((d) => DANG_CHO.includes(d.trangThai));
  const nhan = !con ? ['huy', b.don.length ? 'Đã xong' : 'Đã chốt'] : luc < moc(b.ngay, tu) ? ['dang_lam', 'Đang đóng hộp'] : luc < moc(b.ngay, den) ? ['dang_giao', 'Đang giao'] : ['khong_nhan', 'Quá giờ giao'];
  return [...nhan, `Giao từ ${tu} đến ${den}.`];
}
/** Đơn đã huỷ đứng riêng, mọi số khác đều không tính nó. */
const demBuoi = (b) => {
  const con = b.don.filter((d) => d.trangThai !== 'huy');
  return { con, huy: b.don.length - con.length, suat: con.reduce((t, d) => t + d.soKhay, 0), tien: con.reduce((t, d) => t + d.tong, 0) };
};
function veBuoi(b, kq) {
  const so = demBuoi(b);
  const [mau, nhan, cau] = tinhBuoi(b, kq);
  const buoc = Object.keys(TRANG_THAI).map((t) => [t, so.con.filter((d) => d.trangThai === t).length]).filter(([, n]) => n);
  const max = kq.toiDa[b.ca];
  return `<section class="tam" data-buoi="${b.ma}"><div class="tam-dau"><h2>Buổi ${TEN_CA[b.ca]}</h2><span class="tt ${mau}">${nhan}</span></div>
    ${b.don.length ? `<dl class="so-ds"><div><dt>Suất cơm</dt><dd data-so="suat">${soGon(so.suat)}${max ? ` <small>trên ${soGon(max)}</small>` : ''}</dd></div><div><dt>Đơn</dt><dd data-so="don">${soGon(so.con.length)}</dd></div><div><dt>Tiền đơn</dt><dd data-so="tien">${tien(so.tien)}</dd></div></dl>
      <div class="hn-thanh" aria-hidden="true">${buoc.map(([t, n]) => `<i class="tt ${t}" style="flex:${n}"></i>`).join('')}</div>
      <p class="hn-buoc">${buoc.map(([t, n]) => `<a class="tt ${t}" href="${lkDon(b, t)}"><span><span data-buoc="${t}">${soGon(n)}</span> ${TRANG_THAI[t].toLowerCase()}</span></a>`).join('')}${so.huy ? `<a class="hn-huy" href="${lkDon(b, 'huy')}">${themHuy(so.huy)}</a>` : ''}</p>` : '<p class="nhac">Chưa có đơn nào.</p>'}
    <p class="nhac">${cau}</p></section>`;
}

function veTien(kq) {
  const { cacBuoi, luc, sau, homNay } = kq;
  const nay = maNgay(luc);
  const { ngay } = cacBuoi[0];
  const buoi = cacBuoi.map(demBuoi);
  const tong = (k) => buoi.reduce((t, b) => t + b[k], 0);
  const don = cacBuoi.flatMap((b) => b.don);
  const [choThu, mat] = [cong(don, ...DANG_CHO), cong(don, 'khong_nhan')];
  // Khách nhận cơm mới trả tiền, nên sáng nào cũng chưa thu được bao nhiêu. Số to là tiền các đơn đã nhận, đã thu tới đâu ghi nhỏ ở dưới
  const chia = [homNay.xong ? `Đã thu <span data-so="daThu">${tien(homNay.daThu)}</span> từ ${soGon(homNay.xong)} đơn đã giao` : choThu ? 'Chưa thu đơn nào' : '', choThu && `còn chờ thu <span data-so="choThu">${tien(choThu)}</span>`, mat && `khách không nhận ${tien(mat)}`].filter(Boolean);
  return `<section class="tam hn-tien"><dl class="so-ds"><div class="to"><dt>${ngay === nay ? 'Tiền các đơn hôm nay' : `Hôm nay nghỉ. Đơn đặt trước cho ${thuongDau(thuNgay(ngay))}`}</dt><dd data-so="tien">${tien(tong('tien'))}</dd></div>
      ${oSoDon(buoi.reduce((t, b) => t + b.con.length, 0), tong('huy'))}<div><dt>Suất cơm</dt><dd data-so="suat">${soGon(tong('suat'))}</dd></div></dl>
    ${chia.length ? `<p class="hn-chia">${hoaDau(chia.join(', '))}.</p>` : ''}
    ${sau.length ? `<p class="nhac">${sau.map((b) => `${hoaDau(tenBuoi(b, nay))} đã có <a class="lk" href="${lkDon(b)}">${soGon(b.don)} đơn</a>.`).join(' ')}</p>` : ''}</section>`;
}

// ---------- Bảy ngày ----------
/** Bảy cột trên điện thoại không đủ chỗ cho "Thứ Năm", nên có thêm chữ "T5". */
const thuGon = (ngay) => { const t = new Date(`${ngay}T00:00:00Z`).getUTCDay(); return t ? `T${t + 1}` : 'CN'; };
function veTuan(tq) {
  const max = Math.max(1, ...tq.theoNgay.map((n) => n.daThu));
  const cao = (so) => (so / max) * 100;
  return `<section class="tam hn-7"><div class="tam-dau"><h2>7 ngày qua, đã thu <span data-so="daThu7">${tien(tq.daThu)}</span></h2><a class="lk" href="#/doanh-thu?tu=${tq.tu}&den=${tq.den}">Xem doanh thu</a></div>
    ${CHU_GIAI_BUOI}
    <div class="hn-tuan">${tq.theoNgay.map((n) => `<a href="${lkDon(n, 'xong')}" aria-label="${thuNgay(n.ngay)}, đã thu ${tien(n.daThu)}, trưa ${tien(n.daThu - n.daThuToi)}, tối ${tien(n.daThuToi)}"><b>${n.daThu ? `${soGon(Math.round(n.daThu / 1000))}k` : '0'}</b>
      <span class="hn-cot" style="height:${cao(n.daThu).toFixed(1)}%">${[['toi', n.daThuToi], ['trua', n.daThu - n.daThuToi]].filter(([, so]) => so).map(([ca, so]) => `<i class="${ca}" style="flex:${so}"></i>`).join('')}</span>
      <span><span class="thu" data-gon="${thuGon(n.ngay)}">${thu(n.ngay)}</span><br><small>${ngayNgan(n.ngay)}</small></span></a>`).join('')}</div></section>`;
}
let monTu = 'nay'; // giữ khoảng đang xem qua những lần tự lấy lại số
/** Đếm mọi đơn đã đặt trừ đơn huỷ, chứ không đợi giao xong, để từ sáng đã biết món nào sắp hết. */
function veMon({ tq, homNay, luc }) {
  const nut = [['nay', homNay.tu === maNgay(luc) ? 'Hôm nay' : ngayNgan(homNay.tu)], ['tuan', '7 ngày']];
  const ds = (so) => { const mon = so.monChay.filter((m) => m.loai !== 'canh').slice(0, 6); return mon.length ? vach(mon.map((m) => ({ ten: m.ten, so: m.sl, chu: `${soGon(m.sl)} phần` })), { nhan: 'Số phần của các món được chọn nhiều' }) : '<p class="nhac">Chưa có đơn nào.</p>'; };
  return `<section class="tam hn-mon"><div class="tam-dau"><h2>Món chạy</h2><div class="chon" role="radiogroup" aria-label="Đếm món trong">${nut.map(([ma, ten]) => `<label><input type="radio" id="mon-${ma}" name="mon-tu" value="${ma}"${ma === monTu ? ' checked' : ''}><span>${ten}</span></label>`).join('')}</div></div>
    ${[['nay', homNay], ['tuan', tq]].map(([ma, so]) => `<div data-mon="${ma}"${ma === monTu ? '' : ' hidden'}>${ds(so)}</div>`).join('')}</section>`;
}
/** Nghỉ hôm nay thì mai web tự mở lại, còn ngừng hẳn thì phải nhớ bấm mở. Để sẵn cách ít quên hơn. */
export const hoiNgung = () => new Promise((xong) => {
  const h = moHop('Thôi nhận đơn tới khi nào?', `<p>Khách không đặt được cơm trên web nữa. Đơn đã đặt vẫn giữ nguyên.</p><div class="hang-nut hn-ngung"><button type="button" class="nut" value="nay">Hết hôm nay, mai tự mở lại</button><button type="button" class="nut nut-vien" value="ngung">Tới khi tôi bấm mở lại</button><button type="button" class="lk" data-dong>Vẫn nhận đơn</button></div>`, 'hop-nho');
  for (const b of $$('.nut', h)) b.onclick = () => { xong(b.value); h.close(); };
  h.addEventListener('close', () => xong(''));
});

const NHIP = 5000;
const LAU = 60000; // giờ chốt và đơn trễ đổi theo phút, nên không ai đụng tới thì mỗi phút vẫn lấy lại một lần
let hen;
let hoiNgay = () => {};
// Từ cửa sổ khác quay về là thấy số mới luôn, không đợi tới nhịp sau
document.addEventListener('visibilitychange', () => hoiNgay());
addEventListener('focus', () => hoiNgay());

export async function ve(o, c) {
  clearTimeout(hen);
  if (!$('[data-hn]', o)) o.innerHTML = '<div data-hn><p class="dang-tai">Đang tải…</p></div>';
  const than = $('[data-hn]', o);
  const hoiNhip = async () => (await goi('GET', '/api/qt/nhip')).nhip;
  let kqCu = null;
  let htmlCu = '';
  const lay = async () => {
    const nhip = await hoiNhip(); // hỏi trước khi lấy số, để ai ghi thêm trong lúc đang lấy thì nhịp sau còn biết
    const layLuc = Date.now();
    const luc = await lucMayChu();
    const nay = maNgay(luc);
    const [tq, b1, { caiDat: cd }, cac, cu] = await Promise.all([
      goi('GET', `/api/qt/tong-quan?tu=${congNgay(nay, -6)}&den=${nay}`), goi('GET', '/api/nv/buoi'), goi('GET', '/api/qt/cai-dat'), cacCa(),
      goi('GET', `/api/qt/doanh-thu?tu=${congNgay(nay, -60)}&den=${congNgay(nay, -1)}`),
    ]);
    // Buổi đã tắt trong Cài đặt mà còn đơn thì vẫn phải thấy
    const cung = Object.keys(TEN_CA).filter((ca) => ca === b1.ca || cd.caBan.includes(ca) || b1.cacBuoi.some((b) => b.ngay === b1.ngay && b.ca === ca && b.don));
    const [homNay, ...cacBuoi] = await Promise.all([goi('GET', `/api/qt/tong-quan?tu=${b1.ngay}&den=${b1.ngay}`), ...cung.map((ca) => (ca === b1.ca ? b1 : goi('GET', `/api/nv/buoi?buoi=${b1.ngay}-${ca}`)))]);
    const ngayTreo = await Promise.all(cu.ky.filter((k) => k.choThu).slice(-5).map((k) => goi('GET', `/api/qt/doanh-thu?tu=${k.tu}&den=${k.tu}`))); // bảng từng ngày không tách buổi, nên hỏi riêng những ngày còn đơn dở
    return {
      nhip, layLuc, luc, tq, homNay, cac, cacBuoi, tamNgung: cd.tamNgung, dongHomNay: cd.dongNgay === nay, chuaLen: b1.cacBuoi.filter((b) => b.nhan && !b.daLen), toiDa: { trua: cd.suatToiDa, toi: cd.suatToiDaToi }, sau: b1.cacBuoi.filter((b) => b.ngay > b1.ngay && b.don), luu: docLuu(tq.saoLuu),
      treo: ngayTreo.flatMap((r) => r.theoCa.filter((k) => k.choThu).map((k) => ({ ngay: r.tu, ca: k.ca, choThu: k.choThu }))), cham: donCham(cacBuoi.flatMap((b) => b.don), luc),
    };
  };
  const veDau = (kq, them = '') => c.dau(`${thuNgay(maNgay(kq.luc))}, lúc ${gio(kq.luc)}${them}`, kq.tamNgung || kq.dongHomNay ? '<button type="button" class="nut" data-nhan-lai>Nhận đơn lại</button>' : '<button type="button" class="nut nut-vien" data-ngung>Thôi nhận đơn</button>');
  const hien = (kq) => {
    kqCu = kq;
    const dau = veDau(kq);
    const html = `<div class="hn"><div class="hn-chinh">${veTien(kq)}<div class="hn-buoi">${kq.cacBuoi.map((b) => veBuoi(b, kq)).join('')}</div>${veTuan(kq.tq)}</div>
      <div class="hn-ben">${veViec(kq)}${veMon(kq)}</div></div>`;
    if (html === htmlCu) return; // số vẫn thế thì để yên trang, người đang đọc hay đang bôi chữ không bị giật
    htmlCu = html;
    thay(than, html);
    for (const i of $$('[name=mon-tu]', than)) i.onchange = () => { monTu = i.value; for (const p of $$('[data-mon]', than)) p.hidden = p.dataset.mon !== monTu; };
    for (const b of $$('[data-don]', than)) b.addEventListener('click', () => moDon(b.dataset.don, () => { if (c.con()) c.doiTim({}); }));
    const xong = (nut, viec, chu) => lam(nut, async () => { await viec(); bao(chu); if (c.con()) c.doiTim({}); });
    const ngung = (tamNgung) => goi('PATCH', '/api/qt/cai-dat', { tamNgung });
    const nghi = (co) => goi('PUT', '/api/nv/nghi-hom-nay', { nghi: co });
    const nhanLai = async () => { if (kq.tamNgung) await ngung(false); if (kq.dongHomNay) await nghi(false); };
    for (const b of $$('[data-luu]', than)) b.onclick = () => xong(b, () => goi('POST', '/api/qt/sao-luu'), 'Đã sao lưu dữ liệu');
    for (const b of [...$$('[data-nhan-lai]', than), ...$$('[data-nhan-lai]', dau)]) b.onclick = () => xong(b, nhanLai, 'Đã nhận đơn trở lại');
    const nut = $('[data-ngung]', dau);
    if (nut) nut.onclick = async () => { const chon = await hoiNgung(); if (chon) xong(nut, () => (chon === 'nay' ? nghi(true) : ngung(true)), chon === 'nay' ? 'Hôm nay thôi nhận đơn, mai web tự mở lại' : 'Đã tạm ngừng nhận đơn'); };
  };
  await cho(than, c, lay, hien);

  let dangHoi = false;
  hoiNgay = async () => {
    if (dangHoi || !c.con()) return;
    clearTimeout(hen);
    dangHoi = true;
    try {
      if (!document.hidden && !$('dialog[open]')) {
        const conMoi = kqCu && Date.now() - kqCu.layLuc < LAU && await hoiNhip() === kqCu.nhip;
        const kq = conMoi ? { ...kqCu, luc: await lucMayChu() } : await lay();
        if (c.con()) hien(kq);
      }
    } catch (e) {
      if (!hetPhien(e) && c.con() && kqCu) veDau(kqCu, '. Đang mất kết nối, số có thể đã cũ');
    }
    dangHoi = false;
    if (c.con()) hen = setTimeout(hoiNgay, NHIP);
  };
  if (c.con()) hen = setTimeout(hoiNgay, NHIP);
}
