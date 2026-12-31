// Thực đơn: kho món của căng tin và các mức suất. Hôm nào bán món gì là do nhân viên lên ở màn Lên món (/nhan-vien/#mon).
import { $, $$, bao, goi, hetPhien, hoi, khiGui, moHop, oChon, oNhap } from '../chung/noi-bo.js';
import { coChauDay } from '../chung/chau-day.js';
import { hoaDau, sach, soGon, tenBuoi, tien } from '../chung/chu.js';
import { TUY, docTuy, nhomTuy } from '../chung/do-uong.js';
import { MAY_ANH, duongAnh, duongHinh, ganAnhChup, ganHinh, oAnhChup, oHinh, veChau, veKhay } from './hinh-mon.js';
import { congTac, docSo, doiCongTac, giuHop, goLai, hoiGia, hoiGiaMoi, hoiKy, lam, oSo, soChuaLuu, thieuKhong, thuongDau, veLai } from './muc-chung.js';

const PHAN = { mon: 'Kho món', suat: 'Suất và giá' };
const NHOM = { man: ['Mặn', 'Thêm món mặn'], rau: ['Rau', 'Thêm món rau'], canh: ['Canh', 'Thêm canh'], nuoc: ['Nước', 'Thêm nước'] };
let vuaThem = ''; // món vừa thêm đứng đầu danh sách cho tới khi rời nhóm đó

export async function ve(o, c) {
  if (!$('.td', o)) vuaThem = '';
  $('.td', o)?.setAttribute('aria-busy', 'true');
  const xem = Object.hasOwn(PHAN, c.tim.get('xem') ?? '') ? c.tim.get('xem') : 'mon';
  const [dl, { caiDat }] = await Promise.all([goi('GET', '/api/qt/thuc-don'), goi('GET', '/api/qt/cai-dat')]);
  if (!c.con()) return;
  const giu = document.activeElement?.id;
  o.innerHTML = `<div class="td"><nav class="the" aria-label="Các phần của thực đơn">${Object.entries(PHAN).map(([id, t]) => `<a id="phan-${id}" href="#/thuc-don${id === 'mon' ? '' : `?xem=${id}`}"${id === xem ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><div data-than></div></div>`;
  $('.td', o).addEventListener('click', sangPhan);
  ({ mon: veMon, suat: veSuat })[xem]($('[data-than]', o), dl, { c, caiDat, lai: (cho) => veLai(ve, o, c, cho) });
  if (giu) document.getElementById(giu)?.focus({ preventScroll: true });
}
/** Đang sửa dở mà bấm sang chỗ khác của mục này thì hỏi trước. */
async function sangPhan(e) {
  const a = e.target.closest('a[href^="#/thuc-don"]');
  if (!a) return;
  vuaThem = '';
  if (!roi()) return;
  e.preventDefault();
  if (await hoi('Bỏ phần đang sửa?', roi(), 'Bỏ và rời đi')) location.hash = a.hash;
}
export const roi = () => (soChuaLuu('.td').length ? 'Giá vừa sửa chưa được lưu.' : '');

const banTruoc = (ds) => ds.toSorted((a, b) => (b.id === vuaThem) - (a.id === vuaThem) || b.dangBan - a.dangBan); // món vừa thêm đứng đầu, món ngừng bán xếp cuối

// Món hay suất của khay gợi ý phải đổi trong Cài đặt trước rồi mới bỏ được
const trongGoiY = (m, { goiY }) => goiY.mon.includes(m.id) || goiY.canh === m.id;
const VUONG_KHAY = (gi, viec = 'xoá') => `${gi} này đang nằm trong khay gợi ý. Muốn ${viec} thì <a class="lk" href="#/cai-dat?phan=goi-y">đổi khay gợi ý</a> trước.`;

// ---------- Món ở quầy ----------
/** "Trưa nay, tối nay đã hết": món này đang bán ở những buổi nào trong các buổi khách đặt được. */
const banLuc = (m, { cacBuoi, nay }) => hoaDau(cacBuoi.filter((b) => b.len.includes(m.id)).map((b) => `${tenBuoi(b, nay)}${b.het.includes(m.id) ? ' đã hết' : ''}`).join(', '));
const TICH = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6 7.4-8"/></svg>';
const nutBan = (m, b, nay) => { const co = b.len.includes(m.id); return `<button type="button" class="nut${co ? '' : ' nut-vien'}" data-ban-buoi="${b.ma}" aria-pressed="${co}">${co ? TICH : ''}${co ? 'Đang bán' : 'Bán'} ${tenBuoi(b, nay)}</button>`; };
const duoiTen = (m, dl) => { const chu = m.dangBan ? banLuc(m, dl) : 'Đang ngừng dùng'; return chu && `<span class="td-luc${m.dangBan ? ' ban' : ''}">${chu}</span>`; };
const oMon = (m, dl, trongKhay) => `<li class="${m.dangBan ? '' : 'nghi'}${m.id === vuaThem ? ' moi' : ''}" data-id="${m.id}"><button type="button" data-sua="${m.id}">${veChau(m)}<span class="an-chu">Sửa </span><b><span class="td-but">${sach(m.ten)}</span></b>${duoiTen(m, dl)}</button>${!m.dangBan && trongKhay ? '<a class="lk" href="#/cai-dat?phan=goi-y">Đổi khay gợi ý</a>' : ''}
  ${m.id === vuaThem && dl.cacBuoi.length ? `<div class="td-moi"><p>Vừa thêm vào kho. Chọn buổi bán thì khách mới thấy món này.</p>${dl.cacBuoi.map((b) => nutBan(m, b, dl.nay)).join('')}</div>` : ''}</li>`;

/** Đưa món lên hay cất khỏi một buổi, như nhân viên bấm ở màn Lên món. Trả về câu nhắc nếu buổi đó thành ra không còn món mặn nào. */
async function doiBuoi(m, b, ban) {
  const { daLen } = await goi('PUT', `/api/nv/mon/${m.id}/ban`, { buoi: b.ma, ban });
  b.len = ban ? [...b.len, m.id] : b.len.filter((id) => id !== m.id);
  return daLen || ban ? '' : 'không còn món mặn nào nên khách chưa đặt được';
}

const hinhNuoc = (m) => (m.anhLon ? `<img class="chup" src="${sach(duongAnh(m.anhLon, true))}" alt="">` : m.anh ? `<img src="${sach(duongHinh(m.anh))}" alt="">` : `<i>${MAY_ANH}</i>`);
const dongNuoc = (m) => `<li class="${m.dangBan ? '' : 'nghi'}${m.id === vuaThem ? ' moi' : ''}" data-id="${m.id}"><button type="button" data-sua="${m.id}">${hinhNuoc(m)}<span class="an-chu">Sửa </span><b><span class="td-but">${sach(m.ten)}</span></b></button>
  <span class="m-so"><input type="text" inputmode="numeric" autocomplete="off" data-so data-gia="${m.id}" value="${soGon(m.gia)}" aria-label="Giá ${sach(m.ten)}, đồng" aria-describedby="loi-gia-${m.id}"><span>đ</span></span>${congTac('dangBan', m.dangBan, `Bán ${m.ten}`, 'Đang bán', 'Đang nghỉ')}<p class="loi" id="loi-gia-${m.id}" hidden></p></li>`;

function veMon(than, dl, { c, caiDat, lai }) {
  const nhom = Object.hasOwn(NHOM, c.tim.get('nhom') ?? '') ? c.tim.get('nhom') : 'man';
  const ds = banTruoc(dl.mon.filter((m) => m.loai === nhom));
  const dau = () => {
    const ban = dl.mon.filter((m) => m.dangBan);
    const nuoc = ban.filter((m) => m.loai === 'nuoc').length;
    const nghi = dl.mon.length - ban.length;
    return c.dau(nhom === 'nuoc' ? `${nuoc} loại nước đang bán. Bật là bán ở mọi buổi cho tới khi tắt.` : `${ban.length - nuoc} món${nuoc ? `, ${nuoc} loại nước` : ''}${nghi ? `, ngừng dùng ${nghi}` : ''}. Hôm nào bán món gì thì nhân viên lên món đó.`, `<a class="nut nut-vien" href="/nhan-vien/#mon">Lên món</a><button type="button" class="nut" data-them>${NHOM[nhom][1]}</button>`);
  };
  $('[data-them]', dau()).onclick = () => hopMon({ loai: nhom }, dl, caiDat, lai);
  than.innerHTML = `<div class="loc"><div class="chon" role="radiogroup" aria-label="Nhóm món">${Object.entries(NHOM).map(([id, [t]]) => `<label><input type="radio" name="nhom" id="nhom-${id}" value="${id}"${id === nhom ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></div>
    ${!ds.length && nhom !== 'nuoc' ? `<p class="rong">Chưa có ${NHOM[nhom][1].replace('Thêm ', '')} nào.</p>` : nhom === 'nuoc' ? `<div class="td-hai"><section class="tam"><h2>Các loại nước</h2>${ds.length ? `<ul class="td-nuoc">${ds.map(dongNuoc).join('')}</ul>` : '<p class="nhac">Chưa có loại nước nào.</p>'}</section><section class="tam td-them" data-goi-them></section></div>` : `<ul class="tam td-quay${ds.length < 5 ? ' it' : ''}">${ds.map((m) => oMon(m, dl, trongGoiY(m, caiDat))).join('')}</ul>`}`;
  if (nhom === 'nuoc') veGoiThem($('[data-goi-them]', than), dl, caiDat);

  const timMon = (id) => dl.mon.find((m) => m.id === id);
  than.addEventListener('click', async (e) => {
    const sua = e.target.closest('[data-sua]');
    if (sua) hopMon(timMon(sua.dataset.sua), dl, caiDat, lai);
    const nut = e.target.closest('[data-ban-buoi]');
    if (!nut) return;
    const hang = nut.closest('[data-id]');
    const m = timMon(hang.dataset.id);
    const b = dl.cacBuoi.find((x) => x.ma === nut.dataset.banBuoi);
    const ban = nut.getAttribute('aria-pressed') !== 'true';
    const luc = tenBuoi(b, dl.nay);
    if (!await lam(nut, async () => { const nhac = await doiBuoi(m, b, ban); bao(ban ? `Khách đặt được ${m.ten} cho ${luc} rồi.` : nhac ? `${hoaDau(luc)} ${nhac}.` : `Đã cất ${m.ten} khỏi ${luc}.`); })) return;
    nut.outerHTML = nutBan(m, b, dl.nay);
    $(`[data-ban-buoi="${b.ma}"]`, hang).focus({ preventScroll: true });
    $('.td-luc', hang)?.remove();
    $('[data-sua]', hang).insertAdjacentHTML('beforeend', duoiTen(m, dl));
  });
  than.addEventListener('change', (e) => {
    const i = e.target;
    if (i.name === 'nhom') { vuaThem = ''; c.doiTim({ nhom: i.value === 'man' ? '' : i.value }); }
    if (i.dataset.gia) luuGia(i, timMon(i.dataset.gia));
    if (i.name !== 'dangBan') return;
    // Nước bật tắt lưu ngay, lỗi thì gạt về chỗ cũ
    const hang = i.closest('[data-id]');
    const m = timMon(hang.dataset.id);
    const bat = i.checked;
    doiCongTac(i, bat);
    lam(i, async () => {
      await goi('PATCH', `/api/qt/mon/${m.id}`, { dangBan: bat });
      m.dangBan = bat;
      hang.classList.toggle('nghi', !bat);
      dau();
      bao(bat ? `Đã bán lại ${m.ten}.` : `Đã ngừng bán ${m.ten} ở mọi buổi.`);
    }).then(() => { if (bat !== m.dangBan) doiCongTac(i, m.dangBan); i.focus({ preventScroll: true }); });
  });
}
/** Giá nước lưu ngay khi rời ô hay bấm Enter, cùng kiểu với công tắc bên cạnh. Báo cả giá cũ để lỡ tay còn sửa lại được. */
const luuGia = (i, m) => luuSo(i, m.ten, m.gia, async (gia) => {
  await goi('PATCH', `/api/qt/mon/${m.id}`, { gia });
  bao(`${m.ten} giờ ${tien(gia)}, trước là ${tien(m.gia)}.`);
  m.gia = gia;
});
/** Ô giá sửa thẳng trên trang: đổi khác cu thì gọi luu(giá mới), lỗi thì hiện ngay dưới ô. */
async function luuSo(i, ten, cu, luu) {
  const loi = document.getElementById(i.getAttribute('aria-describedby'));
  const gia = docSo(i.value);
  loi.hidden = true;
  i.removeAttribute('aria-invalid');
  if (gia === cu || thieuKhong(i, () => luuSo(i, ten, cu, luu))) return;
  const truoc = i.defaultValue;
  i.defaultValue = i.value; // coi như đã lưu ngay, để bấm sang thẻ khác trong lúc chờ không bị hỏi
  if (!await hoiGia(ten, cu, gia)) { i.defaultValue = i.value = truoc; goLai(i); return; }
  try {
    await luu(gia);
    i.defaultValue = i.value = soGon(gia);
  } catch (e) {
    if (hetPhien(e)) return;
    i.defaultValue = truoc;
    i.setAttribute('aria-invalid', 'true');
    loi.textContent = e.cacLoi?.gia ?? e.cacLoi?.themNuoc ?? e.message;
    loi.hidden = false;
  }
}

// ---------- Món gọi thêm cho ly nước ----------
const X = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>';
/** Trân châu, thạch, kem muối: khách chọn kèm ly nước. Thêm, đổi giá, bỏ đều lưu ngay; máy chủ nhận cả danh sách mỗi lần. */
function veGoiThem(o, dl, caiDat) {
  const ds = caiDat.themNuoc;
  const co = dl.mon.filter((m) => m.loai === 'nuoc' && m.dangBan && docTuy(m.tuy).includes('them')).map((m) => sach(m.ten));
  o.innerHTML = `<h2>Gọi thêm cho nước</h2><p class="nhac">${co.length ? `Khách chọn được ở ${co.join(', ')}.` : 'Chưa loại nước nào cho gọi thêm. Bấm vào tên nước rồi bật Gọi thêm.'}</p>
    ${ds.length ? `<ul>${ds.map((t) => `<li><span>${sach(t.ten)}</span><span class="m-so"><input type="text" inputmode="numeric" autocomplete="off" data-so data-them-gia="${sach(t.id)}" value="${soGon(t.gia)}" aria-label="Giá ${sach(t.ten)}, đồng" aria-describedby="loi-them-${sach(t.id)}"><span>đ</span></span><button type="button" class="cd-x" data-bo-them="${sach(t.id)}" aria-label="Bỏ ${sach(t.ten)}">${X}</button><p class="loi" id="loi-them-${sach(t.id)}" hidden></p></li>`).join('')}</ul>` : ''}
    <button type="button" class="lk" data-mo-them>Thêm món gọi thêm</button>
    <form hidden>${oNhap('ten', 'Tên món', '', 'type="text" maxlength="40" autocomplete="off" placeholder="Ví dụ pudding trứng"')}${oSo('giaThem', 'Giá', '', 'đ')}<button type="submit" class="nut">Thêm</button><button type="button" class="lk" data-thoi>Thôi</button></form>`;
  const luu = async (moi) => { caiDat.themNuoc = (await goi('PATCH', '/api/qt/cai-dat', { themNuoc: moi })).caiDat.themNuoc; };
  const f = $('form', o);
  const mo = (bat) => { f.hidden = !bat; $('[data-mo-them]', o).hidden = bat; if (bat) f.elements.ten.focus(); else { f.reset(); $('[data-mo-them]', o).focus(); } };
  $('[data-mo-them]', o).onclick = () => mo(true);
  $('[data-thoi]', f).onclick = () => mo(false);
  for (const i of $$('[data-them-gia]', o)) i.onchange = () => {
    const t = caiDat.themNuoc.find((x) => x.id === i.dataset.themGia);
    luuSo(i, t.ten, t.gia, async (gia) => { await luu(caiDat.themNuoc.map((x) => (x.id === t.id ? { ...x, gia } : x))); bao(`${t.ten} giờ ${tien(gia)}, trước là ${tien(t.gia)}.`); });
  };
  for (const nut of $$('[data-bo-them]', o)) nut.onclick = async () => {
    const t = caiDat.themNuoc.find((x) => x.id === nut.dataset.boThem);
    if (!await hoiKy(`Bỏ ${thuongDau(t.ten)}?`, 'Khách sẽ không gọi thêm món này được nữa. Đơn đã đặt không đổi.', 'Bỏ món này')) return;
    if (await lam(nut, () => luu(caiDat.themNuoc.filter((x) => x.id !== t.id)))) { veGoiThem(o, dl, caiDat); $('[data-mo-them]', o).focus(); bao(`Đã bỏ ${thuongDau(t.ten)}.`); }
  };
  khiGui(f, async (x) => {
    if (thieuKhong(f.elements.giaThem)) return;
    const gia = docSo(x.giaThem);
    const cacLoi = { ...(!x.ten.trim() && { ten: 'Nhập tên món.' }), ...(gia === '' && { giaThem: 'Nhập giá, ví dụ 5.000.' }) };
    if (Object.keys(cacLoi).length) { baoO(f, cacLoi); return; }
    if (!await hoiGiaMoi(x.ten.trim(), caiDat.themNuoc.map((t) => t.gia), gia)) { goLai(f.elements.giaThem); return; }
    try { await luu([...caiDat.themNuoc, { ten: x.ten, gia }]); } catch (e) { if (e.cacLoi?.themNuoc) e.cacLoi = { ten: e.cacLoi.themNuoc }; throw e; }
    veGoiThem(o, dl, caiDat);
    $('[data-mo-them]', o).focus();
    bao(`Đã thêm ${thuongDau(x.ten.trim())}.`);
  });
}
/** Lỗi soát được ngay trên trang, hiện đúng chỗ như lỗi máy chủ trả về. */
function baoO(f, cacLoi) {
  for (const [ten, chu] of Object.entries(cacLoi)) { const p = $(`[id="loi-${ten}"]`, f); p.textContent = chu; p.hidden = false; f.elements[ten].setAttribute('aria-invalid', 'true'); }
  f.elements[Object.keys(cacLoi)[0]].focus();
}

// ---------- Hộp sửa món ----------
/** Đọc lại cho quản trị nghe khách sẽ được chọn gì, theo đúng cách trang đặt cơm dựng hộp chọn. */
function chuTuy(tuy, themCo) {
  const cac = nhomTuy({ tuy: tuy.join(',') }, themCo).map((n) => `${n.ten}: ${n.chon.map((x) => thuongDau(x.ten)).join(', ')}.`);
  if (tuy.includes('nong') && !tuy.includes('da')) cac.unshift('Bật cả Chọn đá thì khách mới chọn được uống đá hay uống nóng.');
  if (tuy.includes('them') && !themCo.length) cac.push('Chưa có món gọi thêm nào để chọn.');
  return cac.join(' ') || 'Khách bấm là lấy luôn, không phải chọn gì.';
}
const oTa = (chu, vd) => `<div class="o" data-o="moTa"><label for="o-moTa">Lời tả ngắn</label><textarea id="o-moTa" name="moTa" rows="2" maxlength="160" placeholder="${vd}" aria-describedby="loi-moTa">${sach(chu)}</textarea><p class="loi" id="loi-moTa" hidden></p></div>`;
const oDanhDau = (ten, cac) => cac.map(([v, chu, bat]) => `<label><input type="checkbox" name="${ten}" value="${v}"${bat ? ' checked' : ''}><span>${TICH}${chu}</span></label>`).join('');

function hopMon(m, dl, caiDat, lai) {
  const moi = !m.id;
  const nuoc = m.loai === 'nuoc';
  const t = { ten: '', gia: '', anh: '', bat: '', moTa: '', tuy: '', anhLon: '', dangBan: true, ...m };
  const chonBuoi = !moi && !nuoc && t.dangBan && dl.cacBuoi.length > 0;
  const oTen = oNhap('ten', nuoc ? 'Tên nước' : 'Tên món', t.ten, 'type="text" maxlength="60" autocomplete="off"');
  const oNuoc = () => `<div class="td-ten-gia">${oTen}${oSo('gia', 'Giá một ly', t.gia, 'đ')}</div>${oTa(t.moTa, 'Ví dụ trà Thái đỏ pha sữa, béo và thơm')}
      <fieldset class="o td-chon"><legend>Khách chọn được gì</legend><div>${oDanhDau('tuy', Object.entries(TUY).map(([v, chu]) => [v, chu, docTuy(t.tuy).includes(v)]))}</div><p class="nhac" data-tuy-chu></p></fieldset>`;
  const oAn = () => `${oTen}${oTa(t.moTa, 'Ví dụ kho nhạt, có ớt')}
      ${chonBuoi ? `<fieldset class="o td-chon"><legend>Bán buổi nào</legend><div>${oDanhDau('buoi', dl.cacBuoi.map((b) => [b.ma, hoaDau(tenBuoi(b, dl.nay)), b.len.includes(t.id)]))}</div></fieldset>` : ''}
      <p class="nhac td-gia">Giá tính theo suất. <a class="lk" href="#/thuc-don?xem=suat">Xem suất và giá</a></p>`;
  const d = moHop(moi ? NHOM[t.loai][1] : t.ten, `<form class="td-hai-ben${nuoc ? ' nuoc' : ''}"><div>${nuoc ? '' : '<div class="td-xem" data-xem></div>'}${oAnhChup(t.anhLon, nuoc ? 'Ảnh ly nước' : 'Ảnh chụp ở quầy')}</div>
    <div>${nuoc ? oNuoc() : oAn()}</div>
    <details class="td-doi"${moi && !nuoc ? ' open' : ''}><summary>${nuoc ? 'Hình vẽ dùng tạm khi chưa có ảnh' : moi ? 'Chọn hình ở quầy' : 'Đổi hình ở quầy'}</summary>${oHinh('anh', t.loai, t.anh)}${t.loai === 'canh' ? oHinh('bat', 'bat', t.bat, 'Hình bát canh bày ở quầy') : ''}</details>
    <div class="hang-nut"><button type="submit" class="nut">${moi ? NHOM[t.loai][1] : 'Lưu'}</button>${moi ? '' : `${nuoc ? '' : `<button type="button" class="nut nut-vien" data-ngung>${t.dangBan ? 'Ngừng dùng' : 'Dùng lại'}</button>`}<button type="button" class="lk lk-do" data-xoa>Xoá ${nuoc ? 'nước' : 'món'}</button>`}</div></form>`, 'td-hop');
  const f = $('form', d);
  const doc = () => { const { buoi, ...x } = Object.fromEntries(new FormData(f)); return { ...x, ...(nuoc && { gia: docSo(x.gia), tuy: $$('[name=tuy]:checked', f).map((i) => i.value) }) }; };
  if (moi && matchMedia('(pointer: fine)').matches) $('[name=ten]', f).focus();
  const xem = () => {
    const x = { loai: t.loai, ...doc() };
    if (nuoc) { $('.td-doi', f).hidden = Boolean(x.anhLon); $('[data-tuy-chu]', f).textContent = chuTuy(x.tuy, caiDat.themNuoc); } else $('[data-xem]', d).innerHTML = veChau(x);
    if (t.loai === 'canh') $('[data-o=bat]', f).hidden = coChauDay(x.anh) || !(x.anh || x.bat); // hình có sẵn đã đủ cả chậu, chỉ hình tự tải lên mới cần thêm hình bát
  };
  xem();
  ganHinh(f, xem);
  ganAnhChup(f);
  f.addEventListener('input', xem);
  f.elements.gia?.addEventListener('change', () => thieuKhong(f.elements.gia));
  $('.td-gia a', f)?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (daSua() && !await hoi('Bỏ phần đang sửa?', 'Những gì vừa sửa ở món này chưa được lưu.', 'Bỏ và rời đi')) return;
    d.close();
    location.hash = e.target.hash;
  });
  const daSua = giuHop(d, 'Những gì vừa sửa ở món này chưa được lưu.');
  khiGui(f, async () => {
    if (nuoc && thieuKhong(f.elements.gia)) { f.elements.gia.focus(); return; }
    if (nuoc && !await (moi ? hoiGiaMoi(doc().ten.trim() || 'Nước mới', dl.mon.filter((x) => x.loai === 'nuoc').map((x) => x.gia), doc().gia) : hoiGia(t.ten, t.gia, doc().gia))) { goLai(f.elements.gia); return; }
    const { mon } = await goi(moi ? 'POST' : 'PATCH', moi ? '/api/qt/mon' : `/api/qt/mon/${t.id}`, { ...doc(), ...(moi && { loai: t.loai }) });
    const nhac = [];
    for (const i of $$('[name=buoi]', f)) {
      const b = dl.cacBuoi.find((x) => x.ma === i.value);
      if (i.checked === b.len.includes(t.id)) continue;
      const thieu = await doiBuoi(t, b, i.checked);
      if (thieu) nhac.push(`${hoaDau(tenBuoi(b, dl.nay))} ${thieu}.`);
    }
    d.close();
    if (moi) vuaThem = mon.id;
    await lai(`[data-sua="${mon.id}"]`);
    if (moi) $(`[data-id="${mon.id}"]`)?.scrollIntoView({ block: 'center' });
    bao(moi ? `Đã thêm ${mon.ten}${nuoc ? '. Khách đặt được ngay' : ' vào kho'}.` : [`Đã lưu ${mon.ten}.`, ...nhac].join(' '));
  });
  $('[data-ngung]', d)?.addEventListener('click', async (e) => {
    const bat = !t.dangBan;
    if (!await lam(e.currentTarget, () => goi('PATCH', `/api/qt/mon/${t.id}`, { dangBan: bat }))) return;
    d.close();
    await lai(`[data-sua="${t.id}"]`);
    bao(bat ? `Đã dùng lại ${t.ten}. Nhân viên lên món được rồi.` : `Đã ngừng dùng ${t.ten}.${trongGoiY(t, caiDat) ? ' Khay gợi ý còn món này.' : ''}`);
  });
  $('[data-xoa]', d)?.addEventListener('click', async (e) => {
    const nut = e.currentTarget;
    const vuong = vuongGi(t, dl, caiDat);
    if (vuong) { baoVuong(nut, vuong); return; }
    if (!await hoiKy(`Xoá ${t.ten}?`, `Món sẽ mất khỏi kho và khỏi những buổi đã lên món này, không lấy lại được. Nếu chỉ nghỉ vài hôm thì ${nuoc ? 'gạt tắt nước' : 'bấm Ngừng dùng'} là đủ.`, `Xoá ${nuoc ? 'nước' : 'món'}`)) return;
    if (await lam(nut, () => goi('DELETE', `/api/qt/mon/${t.id}`))) { d.close(); await lai(); $('[data-them]')?.focus(); bao(`Đã xoá ${t.ten}.`); }
  });
}
/** Chưa xoá được thì ghi lý do vào đúng chỗ nút xoá, kèm lối sang chỗ phải sửa trước. */
function baoVuong(nut, vuong) {
  const d = nut.closest('dialog');
  nut.outerHTML = `<p class="nhac" role="status">${vuong}</p>`;
  $('.hang-nut a', d)?.addEventListener('click', () => d.close());
}
/** Vì sao chưa xoá được món này, trống là xoá được. */
function vuongGi(m, dl, caiDat) {
  if (trongGoiY(m, caiDat)) return VUONG_KHAY('Món');
  if (m.loai === 'canh' && dl.mon.filter((x) => x.loai === 'canh').length < 2) return 'Phải còn ít nhất một món canh nên chưa xoá được.';
  return '';
}

// ---------- Suất và giá ----------
const taSuat = (m) => [m.man && `${m.man} mặn`, m.rau && `${m.rau} rau`].filter(Boolean).join(', ');
/** Khay mẫu của một suất, bày bằng những món đầu thực đơn. */
function khaySuat(dl, { man, rau }) {
  const lay = (loai, n) => dl.mon.filter((m) => m.loai === loai && m.dangBan && m.anh).slice(0, n);
  return veKhay({ man: lay('man', man), rau: lay('rau', rau), canh: lay('canh', 1)[0] });
}

function veSuat(than, dl, { c, caiDat, lai }) {
  $('button', c.dau('Suất nào cũng kèm cơm và canh, khách tự chọn', '<button type="button" class="nut" data-them>Thêm suất</button>')).onclick = () => hopSuat(null, dl, caiDat, lai);
  than.innerHTML = `<ul class="td-ve">${banTruoc(dl.mucSuat).map((m) => `<li data-id="${sach(m.id)}" class="${m.dangBan ? '' : 'nghi'}"><button type="button" data-sua="${sach(m.id)}">${khaySuat(dl, m)}<span class="an-chu">Sửa suất </span><b><span class="td-but">${tien(m.gia)}</span></b><span>${taSuat(m)}${m.dangBan ? '' : ', đang ngừng bán'}</span></button></li>`).join('')}</ul>`;
  const tim = (id) => dl.mucSuat.find((m) => m.id === id);
  than.addEventListener('click', (e) => { const n = e.target.closest('[data-sua]'); if (n) hopSuat(tim(n.dataset.sua), dl, caiDat, lai); });
}
function hopSuat(m, dl, caiDat, lai) {
  const dem = (n, chu) => Object.fromEntries(Array.from({ length: n + 1 }, (_, i) => [i, i ? `${i} ${chu}` : `Không có ${chu}`]));
  const d = moHop(m ? `Suất ${tien(m.gia)}` : 'Thêm suất', `<form class="td-hai-ben"><div class="td-xem" data-xem></div>
    <div>${oSo('gia', 'Giá một suất', m?.gia ?? '', 'đ')}${oChon('man', 'Món mặn', m?.man ?? 2, dem(4, 'món mặn'))}${oChon('rau', 'Rau', m?.rau ?? 1, dem(2, 'phần rau'))}</div>
    <div class="hang-nut"><button type="submit" class="nut">${m ? 'Lưu' : 'Thêm suất'}</button>${m ? `<button type="button" class="nut nut-vien" data-ngung>${m.dangBan ? 'Ngừng bán' : 'Bán lại'}</button><button type="button" class="lk lk-do" data-xoa>Xoá suất</button>` : ''}</div></form>`, 'td-hop');
  const f = $('form', d);
  const xem = () => { $('[data-xem]', d).innerHTML = khaySuat(dl, { man: Number(f.elements.man.value), rau: Number(f.elements.rau.value) }); };
  xem();
  f.addEventListener('change', (e) => { xem(); if (e.target.name === 'gia') thieuKhong(e.target); });
  giuHop(d, 'Suất này chưa được lưu.');
  khiGui(f, async (x) => {
    if (thieuKhong(f.elements.gia)) { f.elements.gia.focus(); return; }
    const gia = docSo(x.gia);
    if (!await (m ? hoiGia('Suất này', m.gia, gia) : hoiGiaMoi('Suất mới', dl.mucSuat.map((y) => y.gia), gia))) { goLai(f.elements.gia); return; }
    await goi(m ? 'PATCH' : 'POST', m ? `/api/qt/muc-suat/${encodeURIComponent(m.id)}` : '/api/qt/muc-suat', { gia, man: Number(x.man), rau: Number(x.rau) });
    d.close();
    await lai(m && `[data-sua="${CSS.escape(m.id)}"]`);
    bao(!m ? `Đã thêm suất ${tien(gia)}.` : m.gia === gia ? `Đã lưu suất ${tien(gia)}.` : `Suất ${tien(m.gia)} giờ là ${tien(gia)}. Đơn đã đặt vẫn giữ giá cũ.`);
  });
  $('[data-ngung]', d)?.addEventListener('click', async (e) => {
    const nut = e.currentTarget;
    const bat = !m.dangBan;
    if (!bat && caiDat.goiY.muc === m.id) { baoVuong(nut, VUONG_KHAY('Suất', 'ngừng bán')); return; }
    if (!await lam(nut, () => goi('PATCH', `/api/qt/muc-suat/${encodeURIComponent(m.id)}`, { dangBan: bat }))) return;
    d.close();
    await lai(`[data-sua="${CSS.escape(m.id)}"]`);
    bao(bat ? `Đã bán lại suất ${tien(m.gia)}.` : `Đã ngừng bán suất ${tien(m.gia)}.`);
  });
  $('[data-xoa]', d)?.addEventListener('click', async (e) => {
    const nut = e.currentTarget;
    if (caiDat.goiY.muc === m.id) { baoVuong(nut, VUONG_KHAY('Suất')); return; }
    if (!await hoiKy(`Xoá suất ${tien(m.gia)}?`, 'Người đặt sẽ không chọn được suất này nữa. Đơn đã đặt không đổi.', 'Xoá suất')) return;
    if (await lam(nut, () => goi('DELETE', `/api/qt/muc-suat/${encodeURIComponent(m.id)}`))) { d.close(); await lai(); $('[data-them]')?.focus(); bao(`Đã xoá suất ${tien(m.gia)}.`); }
  });
}
