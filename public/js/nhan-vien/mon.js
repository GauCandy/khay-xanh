// Màn Lên món: bấm vào chậu thì món lên quầy cho buổi đang xem, hết giữa chừng thì báo hết. Nước bật một lần là bán tới khi tắt.
// Ở đây còn có chụp ảnh món (anh-mon.js) và nghỉ nhận đơn đột xuất trong ngày.
import { $, $$, goi, hetPhien, hienLoi, moHop } from '../chung/noi-bo.js';
import { chauDay } from '../chung/chau-day.js';
import { hoaDau, maNgay, sach, tien } from '../chung/chu.js';
import { anhMon, hinhNho, nutAnh } from './anh-mon.js';
import { HINH, nhan, va } from './khung.js';
import { baoHet, chepMon, chuaXong, lenMon, luc, monHet, tai, truoc, tt } from './kho.js';
import { goiBuoi, goiDien, noiCua, thuong } from './phieu.js';

export const KHUNG = '<div class="lm" id="mon-ds"></div>';
const NHOM = { man: 'Món mặn', rau: 'Rau', canh: 'Canh' };
const NHAY = { man: 'Mặn', rau: 'Rau', canh: 'Canh', nuoc: 'Nước' };
const duongHinh = (m) => (m.anh.startsWith('tai-len/') ? `/anh-mon/${sach(m.anh.slice(8))}` : `/img/phan/${sach(m.anh)}.webp?v=1`);
const TICH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const CONG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const baoLoi = (e) => { if (hetPhien(e)) return; if (e.trangThai === undefined) hienLoi(null, e); else nhan(e.message, { loi: true }); };

/** Phiếu bếp chưa đóng xong có món này, trừ phiếu bếp đã giữ sẵn phần. k: chỉ lấy phiếu của chuyến "11:15-11:45". */
const phieuCho = (id, k = '') => tt.buoi.don.filter((d) => chuaXong(d) && (!k || `${d.me.tu}-${d.me.den}` === k) && d.dong.some((g) => g.mon.some((x) => x.id === id && !x.du)));
/** Món của buổi đang xem. Số phiếu chờ đếm ở đây để vừa đổi món cho một phiếu là số giảm ngay. */
const dsMon = () => tt.mon.mon.map((m) => ({ ...m, donCho: phieuCho(m.id).length }));

// ---------- Vẽ ----------
/** Còn phiếu chờ thì luôn bấm xem được, kể cả khi món đã cất: khách vẫn đang đợi món đó. */
const nutCho = (m) => (m.donCho ? `<button type="button" class="lm-phieu" data-viec="don-cho" data-id="${sach(m.id)}" aria-label="${m.donCho} phiếu chờ ${sach(m.ten)}"><span>${m.donCho} phiếu chờ</span></button>` : '');
const nutHet = (m) => {
  const chu = m.het ? 'Bán lại' : m.loai === 'nuoc' ? 'Hết buổi này' : 'Báo hết';
  return `<button type="button" class="nut lm-nut${m.het ? '' : ' nut-vien'}" data-viec="het" data-id="${sach(m.id)}" aria-label="${chu} ${sach(m.ten)}">${chu}</button>`;
};
/** Một món ăn: bấm vào chậu để lên quầy hoặc cất đi. */
const veMon = (m, daQua) => `<div class="lm-mon${m.ban ? ' ban' : ''}${m.het ? ' het' : ''}" data-moc>
  <button type="button" class="lm-chau" data-viec="len" data-id="${sach(m.id)}" aria-pressed="${m.ban}" aria-label="${sach(m.ten)}${m.het ? ', đã hết' : ''}"${daQua ? ' disabled' : ` title="${m.ban ? 'Bấm để cất món' : 'Bấm để lên món'}"`}>${m.anh ? chauDay(m.anh, duongHinh(m)) : `<span class="lm-trong">${HINH.dia}</span>`}
    ${m.het ? '<span class="lm-het">Đã hết</span>' : ''}${daQua ? '' : `<i>${m.ban ? TICH : CONG}</i>`}</button>
  <div class="lm-ten"><b>${sach(m.ten)}</b>${nutCho(m)}</div>
  ${m.ban && !daQua ? `<div class="lm-viec">${nutHet(m)}${nutAnh(m)}</div>` : ''}</div>`;
/** Một loại nước. Công tắc là bán hay nghỉ lâu dài, nút bên phải chỉ cho riêng buổi này nên nằm tách hẳn hai đầu. */
const veNuoc = (m, daQua) => `<div class="lm-nuoc${m.ban ? ' ban' : ''}${m.het ? ' het' : ''}" data-moc>
  ${daQua ? '' : `<button type="button" class="lm-gat" role="switch" aria-checked="${m.ban}" aria-label="Đang bán ${sach(m.ten)}" data-viec="len" data-id="${sach(m.id)}"><i></i><span aria-hidden="true">${m.ban ? 'Đang bán' : 'Nghỉ bán'}</span></button>`}
  <div class="lm-coc">${m.ban && !daQua ? nutAnh(m) : hinhNho(m)}${m.het ? '<span class="lm-het">Hết</span>' : ''}</div>
  <div class="lm-ten"><b>${sach(m.ten)}</b><small>${m.ban ? tien(m.gia) : 'Khách không thấy món này'}</small>${nutCho(m)}</div>${m.ban && !daQua ? nutHet(m) : ''}</div>`;

/** "5 món mặn, 3 rau, 1 canh" */
const demMon = (mon) => Object.entries(NHOM).map(([l, ten]) => [mon.filter((m) => m.loai === l && m.ban).length, ten.toLowerCase()]).filter(([n]) => n).map(([n, ten]) => `${n} ${ten}`).join(', ');

/** Món đang bán đứng trước. Chỉ xếp lúc mở buổi rồi giữ nguyên: bấm món nào mà món đó chạy đi thì tay kế tiếp trúng nhầm món khác. */
let thuTu = { ma: '', cho: new Map() };
function xep({ ma, mon }) {
  if (thuTu.ma !== ma) thuTu = { ma, cho: new Map([...mon].sort((a, b) => b.ban - a.ban).map((m, i) => [m.id, i])) };
  const cho = (m) => thuTu.cho.get(m.id) ?? mon.length;
  return [...mon].sort((a, b) => cho(a) - cho(b));
}
addEventListener('hashchange', () => { if (!location.hash.startsWith('#mon')) thuTu.ma = ''; }); // rời màn này rồi quay lại thì xếp lại

const diaChi = (ma) => `#mon${ma === tt.buoi.buoiLam ? '' : `/${ma}`}`;
function cauDau(kq, daQua) {
  const co = demMon(kq.mon);
  if (daQua) return co ? `Đã bán ${co}.` : 'Buổi này không lên món nào.';
  if (!kq.daLen) return `${co ? `Đã lên ${co}, chưa có món mặn nào` : 'Chưa lên món nào'} nên khách chưa đặt được. Bấm vào chậu những món có buổi đó.`;
  const nhanDon = tt.buoi.cacBuoi.some((b) => b.ma === kq.ma && b.nhan);
  const con = kq.mon.filter((m) => !m.het);
  const het = kq.mon.filter((m) => m.ban && m.het && m.loai !== 'nuoc').length;
  if (nhanDon && hetMan(kq)) return 'Món mặn nào cũng đã báo hết nên khách không chọn được suất cơm.';
  return `${het ? `Còn bán ${demMon(con)}, ${het} món đã hết.` : `Đã lên ${co}.`} ${nhanDon ? 'Khách đang đặt được.' : kq.ngay === homNay() && dangNghi() ? 'Khách không đặt được vì hôm nay nghỉ nhận đơn.' : 'Buổi này đã chốt đơn.'}`;
}
const hetMan = (kq) => !kq.mon.some((m) => m.loai === 'man' && m.ban && !m.het);
function veDau(kq, daQua) {
  const { cacBuoi } = tt.buoi;
  const daCo = kq.mon.some((m) => m.ban && m.loai !== 'nuoc');
  const thieu = cacBuoi.filter((b) => b.nhan && !b.daLen && b.ma !== kq.ma);
  const nghiDuoc = kq.ngay === homNay() && cacBuoi.some((b) => b.nhan && b.ngay === homNay());
  return `<div class="lm-dau" data-moc><div><h2>Quầy ${goiBuoi(kq.ma)}</h2><p${daQua || (kq.daLen && !hetMan(kq)) ? '' : ' class="lm-chua"'}>${cauDau(kq, daQua)}</p>
      ${thieu.length ? `<p class="lm-chua">${hoaDau(thieu.map((b) => goiBuoi(b)).join(' và '))} chưa lên món. <a class="lk" href="${diaChi(thieu[0].ma)}">Sang ${goiBuoi(thieu[0])}</a></p>` : ''}</div>
    ${daQua ? '' : `<div class="lm-dau-viec">${kq.mau ? `<button type="button" class="${daCo ? 'lk' : 'nut'}" data-viec="chep-mon">Lấy như ${goiBuoi(kq.mau)}${daCo ? '' : `, ${kq.mau.so} món`}</button>` : ''}
      ${nghiDuoc ? '<button type="button" class="lk" data-viec="nghi">Nghỉ nhận đơn hôm nay</button>' : ''}</div>`}</div>`;
}

export function ve(o) {
  const kq = tt.mon?.ma === tt.buoi.ma ? tt.mon : null;
  if (!kq) { va($('#mon-ds', o), [['cho', '<p class="rong">Đang tải…</p>']]); return; }
  const daQua = truoc(kq.ma, tt.buoi.buoiLam); // buổi đã bán xong thì chỉ để xem lại
  const mon = xep({ ma: kq.ma, mon: dsMon() }).filter((m) => !daQua || m.donCho || (m.ban && m.loai !== 'nuoc'));
  const nhom = Object.entries(NHAY).map(([l, ten]) => [l, ten, mon.filter((m) => m.loai === l)]).filter(([, , ds]) => ds.length);
  va($('#mon-ds', o), [
    ['dau', veDau(kq, daQua)],
    ['nhay', `<nav class="lm-nhay" aria-label="Nhóm món"><b>${hoaDau(goiBuoi(kq.ma))}</b>${nhom.map(([l, ten]) => `<button type="button" data-viec="toi-nhom" data-nhom="${l}">${ten}</button>`).join('')}</nav>`],
    ...nhom.flatMap(([l, , ds]) => (l === 'nuoc'
      ? [['t-nuoc', `<div class="lm-nhom" id="lm-nuoc" tabindex="-1" data-moc><h3>Nước uống</h3>${daQua ? '' : '<p>Hết trong buổi thì bấm <b>Hết buổi này</b>, buổi sau tự bán lại. Muốn nghỉ bán lâu dài thì gạt tắt công tắc <b>Đang bán</b>.</p>'}</div>`],
        ['g-nuoc', '<div class="lm-luoi-nuoc"></div>', ds.map((m) => [m.id, veNuoc(m, daQua)])]]
      : [[`t-${l}`, `<div class="lm-nhom" id="lm-${l}" tabindex="-1" data-moc><h3>${NHOM[l]}</h3></div>`],
        [`g-${l}`, '<div class="lm-luoi"></div>', ds.map((m) => [m.id, veMon(m, daQua)])]])),
  ]);
  danhNhom();
}

/** Hàng nhảy nhanh sáng ở nhóm đang đọc. */
function danhNhom() {
  const nut = $$('.lm-nhay button');
  const qua = nut.filter((b) => ($(`#lm-${b.dataset.nhom}`)?.getBoundingClientRect().top ?? 1e6) < 110);
  const dang = qua.at(-1) ?? nut[0];
  for (const b of nut) if (b === dang) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
}
let henCuon = 0;
addEventListener('scroll', () => { if (tt.man === 'mon' && !henCuon) henCuon = requestAnimationFrame(() => { henCuon = 0; danhNhom(); }); }, { passive: true });

// ---------- Nghỉ nhận đơn hôm nay ----------
const homNay = () => maNgay(luc());
let ngayNghi = '';  // ngày nhân viên bấm nghỉ đột xuất, máy chủ giữ
let lucXem = 0;
let lanNghi = 0;
const dangNghi = () => ngayNghi === homNay();
async function xemNghi() {
  const lan = ++lanNghi;
  lucXem = Date.now();
  try {
    const { caiDat } = await goi('GET', '/api/khoi-dau');
    if (lan !== lanNghi || caiDat.dongNgay === ngayNghi) return;
    ngayNghi = caiDat.dongNgay;
    tai();
  } catch { /* mất mạng thì trang đã có dải báo, lần sau xem lại */ }
}
async function datNghi(nghi) {
  lanNghi++; // lời hỏi đang đi thì đã cũ
  ngayNghi = (await goi('PUT', '/api/nv/nghi-hom-nay', { nghi })).dongNgay;
  lucXem = Date.now();
  await tai();
}
/** Dải ở đầu cả ba màn: lỡ nghỉ nhầm mà không ai thấy thì cả ngày không có khách. */
export function daiNghi() {
  if (Date.now() - lucXem > 60000) xemNghi();
  return dangNghi() ? '<p class="dai lm-nghi">Hôm nay nghỉ nhận đơn, mai tự mở lại. <button type="button" class="nut" data-viec="mo-lai">Mở lại</button></p>' : '';
}

// ---------- Hộp ----------
/** Hộp hỏi có nhiều cách trả lời. cac: [[khoá, chữ trên nút], ...], cái đầu là nút chính. Trả về khoá đã bấm, '' là thôi. */
export const hoiChon = (tieuDe, html, cac) => new Promise((xong) => {
  const { ma } = tt.buoi;
  const d = moHop(tieuDe, `${html}<div class="hang-nut">${cac.map(([k, chu], i) => `<button type="button" class="nut${i ? ' nut-vien' : ''}" data-k="${k}">${chu}</button>`).join('')}<button type="button" class="nut nut-vien" data-dong>Thôi</button></div>`, 'hop-nho hop-day');
  $('[data-k]', d).focus();
  d.addEventListener('click', (e) => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (k) { xong(tt.buoi.ma === ma ? k : ''); d.close(); } // hộp mở lâu, trang đã tự sang buổi sau thì thôi
  });
  d.addEventListener('close', () => xong(''));
});
let hopCho = null; // hộp danh sách phiếu chờ một món
/** Ai đã đặt món này mà bếp chưa đóng hộp xong. Món đã hết thì gọi rồi đổi món ngay tại đây, đổi xong phiếu nào thì phiếu đó rời danh sách. k: chỉ xem một chuyến giao. */
function hopDonCho(id, k = '') {
  const { ten } = layMon(id) ?? phieuCho(id).flatMap((d) => d.dong).flatMap((g) => g.mon).find((m) => m.id === id);
  hopCho = { id, k, o: moHop(`${k ? `Phiếu chuyến ${k.slice(0, 5)}` : `Phiếu ${goiBuoi(tt.buoi)}`} có ${thuong(ten)}`, '<ul class="hang-ds lm-cho"></ul>', 'hop-day') };
  veHopCho();
}
/** Hộp đang mở thì theo dữ liệu mới, kể cả khi máy khác vừa gọi xong một khách. */
export function veHopCho() {
  if (!hopCho?.o.isConnected) return;
  const { id, k, o } = hopCho;
  const het = monHet().has(id);
  const ds = phieuCho(id, k);
  va($('ul', o), ds.length ? ds.map((d) => [d.id, `<li><span class="so">${d.so}</span><span class="hang-chu"><b>${sach(d.ten)}</b>${sach(noiCua(d))}</span><span class="lm-cho-nut">${goiDien(d)}${het ? `<button type="button" class="nut" data-viec="doi-mon" data-id="${d.id}" aria-label="Đổi món phiếu số ${d.so}">Đổi món</button>` : ''}</span></li>`]) : [['het', `<li>${het ? 'Không còn phiếu nào phải gọi vì món này.' : 'Không còn phiếu nào chờ món này.'}</li>`]]);
}

// ---------- Việc của từng nút ----------
const layMon = (id) => dsMon().find((x) => x.id === id);
const conCho = (m) => (m.donCho ? ` Cả buổi ${m.donCho} phiếu ${monHet().has(m.id) ? 'phải gọi' : 'bếp vẫn làm'}.` : '');
/** Đang xem buổi khác thì câu báo nói rõ buổi nào, vì hai quầy trông giống hệt nhau. */
const oBuoi = () => (tt.buoi.ma === tt.buoi.buoiLam ? '' : ` cho ${goiBuoi(tt.buoi.ma)}`);
/** Trả từng món về như cũ, ở đúng buổi lúc bấm vì người dùng có thể đã sang buổi khác. cac: [[món, { ban, het }], ...] */
async function hoanTac(buoi, cac, chu) {
  try {
    await Promise.all(cac.map(async ([m, ve]) => { for (const [viec, giaTri] of Object.entries(ve)) await goi('PUT', `/api/nv/mon/${encodeURIComponent(m.id)}/${viec}`, { buoi, [viec]: giaTri }); }));
    nhan(chu);
  } catch (e) { baoLoi(e); } finally { tai(); }
}
const nhuCu = (m) => [m, { ban: true, ...(m.het && { het: true }) }]; // cất rồi đưa lên lại là mất dấu báo hết nên phải ghi lại

async function het(m) {
  const { ma } = tt.buoi;
  await baoHet(m.id, true);
  nhan(`Đã báo hết ${thuong(m.ten)}${oBuoi()}.${conCho(m)}`, { nut: 'Hoàn tác', ve: m.id, viec: () => hoanTac(ma, [[m, { het: false }]], `Đã bán lại ${thuong(m.ten)}.`) });
}
async function cat(m) {
  const { ma } = tt.buoi;
  await lenMon(m.id, false);
  nhan(`${m.loai === 'nuoc' ? 'Đã nghỉ bán ' : 'Đã cất '}${thuong(m.ten)}${m.loai === 'nuoc' ? '' : oBuoi()}.${conCho(m)}`, { nut: 'Hoàn tác', ve: m.id, viec: () => hoanTac(ma, [nhuCu(m)], `Đã trả lại ${thuong(m.ten)}.`) });
}

export const VIEC = {
  'don-cho': (nut) => hopDonCho(nut.dataset.id, nut.dataset.k),
  anh: (nut) => anhMon(layMon(nut.dataset.id)),
  'toi-nhom'(nut) {
    const o = $(`#lm-${nut.dataset.nhom}`);
    o.focus({ preventScroll: true });
    o.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  },
  async het(nut) {
    const m = layMon(nut.dataset.id);
    if (!m.het) { await het(m); return; }
    await baoHet(m.id, false);
    nhan(`Đã bán lại ${thuong(m.ten)}${oBuoi()}.`);
  },
  async len(nut) {
    const m = layMon(nut.dataset.id);
    const nuoc = m.loai === 'nuoc';
    if (!m.ban) { await lenMon(m.id, true); nhan(nuoc ? `Đã bán lại ${thuong(m.ten)}.` : `Đã lên ${thuong(m.ten)}${oBuoi()}.`, { nhe: true, ve: m.id }); return; }
    if (m.donCho) {
      const chon = m.het
        ? await hoiChon(`${nuoc ? 'Nghỉ bán' : 'Cất'} ${thuong(m.ten)}?`, `<p>Còn ${m.donCho} phiếu phải gọi khách. ${nuoc ? 'Nghỉ bán' : 'Cất'} rồi bếp vẫn được nhắc gọi những phiếu đó.</p>`, [['cat', nuoc ? 'Nghỉ bán hẳn' : 'Cất hẳn']])
        : await hoiChon(`${hoaDau(m.ten)} còn ${m.donCho}\u00a0phiếu\u00a0chờ`, `<p><b>${nuoc ? 'Hết buổi này hay nghỉ bán hẳn?' : 'Báo hết hay cất hẳn?'}</b> ${nuoc ? 'Hết buổi này' : 'Báo hết'} thì bếp phải gọi khách của những phiếu này. ${nuoc ? 'Nghỉ bán' : 'Cất'} hẳn thì khách mới thôi đặt được, còn phiếu đã có bếp vẫn làm như thường.</p>`, [['het', nuoc ? 'Hết buổi này' : 'Báo hết'], ['cat', nuoc ? 'Nghỉ bán hẳn' : 'Cất hẳn']]);
      if (chon === 'het') await het(m);
      if (chon !== 'cat') return;
    }
    await cat(m);
  },
  async 'chep-mon'() {
    const { mau } = tt.mon;
    const mon = dsMon();
    const { ma } = tt.buoi;
    const cu = await goi('GET', `/api/nv/mon?buoi=${mau.ma}`);
    const coCu = new Set(cu.mon.filter((m) => m.ban).map((m) => m.id));
    const an = mon.filter((m) => m.loai !== 'nuoc');
    const them = an.filter((m) => !m.ban && coCu.has(m.id));
    const bo = an.filter((m) => m.ban && !coCu.has(m.id)).sort((a, b) => b.donCho - a.donCho);
    if (!them.length && !bo.length) { nhan(`Quầy đang có đúng các món của ${goiBuoi(mau)}.`); return; }
    if (an.some((m) => m.ban)) {
      const cot = (ten, ds) => (ds.length ? `<div><h3>${ten} ${ds.length} món</h3><ul>${ds.map((m) => `<li>${sach(m.ten)}${m.ban && m.donCho ? ` <span class="lm-con">còn ${m.donCho} phiếu chờ</span>` : ''}</li>`).join('')}</ul></div>` : '');
      const vuong = bo.some((m) => m.donCho);
      if (!await hoiChon(`Lấy như ${goiBuoi(mau)}?`, `<p>Quầy ${goiBuoi(ma)} sẽ đổi như sau.${vuong ? ' Món còn phiếu chờ mà bị cất thì phải gọi khách.' : ''}</p><div class="lm-doi">${cot('Thêm', them)}${cot('Cất', bo)}</div>`, [['lay', 'Lấy món']])) return;
    }
    thuTu.ma = '';
    await chepMon(mau.ma);
    nhan(`Đã lấy món như ${goiBuoi(mau)}.`, { nut: 'Hoàn tác', viec: () => { thuTu.ma = ''; hoanTac(ma, [...them.map((m) => [m, { ban: false }]), ...bo.map(nhuCu)], `Quầy ${goiBuoi(ma)} đã về như cũ.`); } });
  },
  async nghi() {
    const cac = tt.buoi.cacBuoi.filter((b) => b.ngay === homNay());
    const con = cac.reduce((t, b) => t + b.conDo, 0);
    if (!await hoiChon('Nghỉ nhận đơn hôm nay?', `<p>Khách sẽ không đặt được ${cac.filter((b) => b.nhan).map((b) => goiBuoi(b)).join(' và ')} nữa. Mai tự mở lại.</p>${con ? `<p class="lm-con-lam"><b>${con} phiếu đã nhận vẫn phải làm và giao.</b></p>` : ''}`, [['nghi', 'Nghỉ hôm nay']])) return;
    await datNghi(true);
    nhan('Đã nghỉ nhận đơn hôm nay.', { nut: 'Hoàn tác', viec: () => datNghi(false).catch(baoLoi) });
  },
  async 'mo-lai'() { await datNghi(false); nhan('Đã mở lại, khách đặt được rồi.'); },
};
