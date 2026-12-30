// Mục Khoản chi: tổng chi và chia theo nhóm ở bên trái, danh sách khoản chi ở bên phải. Ghi, sửa, xoá đều trong hộp.
import { $, bao, goi, khiGui, moHop, oChon, oNhap } from '../chung/noi-bo.js';
import { ngayGio, sach, soGon, thuNgay, tien } from '../chung/chu.js';
import { bang, cho, nutTaiIn, thay, vach } from './bang.js';
import { docONgay, ganKhoang, homNay, khoangGiuaCau, khoangNhanh, oKhoang, oNgay } from './khoang-ngay.js';
import { giuHop, hoiKy, thuongDau } from './muc-chung.js';
import { docTien, ganTien } from './o-tien.js';

const oChi = (nhom, nay, x = {}) => `${oNhap('soTien', 'Số tiền', x.soTien ? soGon(x.soTien) : '', 'type="text" inputmode="numeric" autocomplete="off" placeholder="150.000"')}${oNhap('noiDung', 'Chi cho việc gì', x.noiDung ?? '', 'type="text" maxlength="200" autocomplete="off"')}
  <div class="ch-hai">${oChon('nhom', 'Nhóm', x.nhom ?? '', x.id ? nhom : { '': 'Chọn nhóm', ...nhom })}${oNgay('ngay', 'Ngày chi', x.ngay ?? nay, `max="${nay}"`)}</div>`;
/** Ô nào chưa đọc được thì gửi '' để máy chủ báo lỗi đúng ô đó, gửi null thì máy chủ hiểu là giữ số cũ. */
const gom = (f, d) => ({ ...d, ngay: docONgay($('[name=ngay]', f)), soTien: docTien(d.soTien) ?? '' });
/** Giữ nguyên tới khi ghi được, nên mất mạng rồi bấm lại vẫn chỉ ra một khoản. */
const maGui = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Khoản đang ghi dở mà chưa lưu. Hộp vừa đóng có khi còn nằm lại trên trang một nhịp nên chỉ xét hộp đang mở. */
export const roi = () => (['soTien', 'noiDung'].some((k) => $(`dialog[open] #f-chi [name=${k}]`)?.value.trim()) ? 'Khoản chi đang ghi chưa được lưu.' : '');

const COT = [{ ten: 'Chi cho việc gì' }, { ten: 'Số tiền', so: true, lop: 'tien' }, { ten: 'Sửa', lop: 'sua' }];
const SO_DONG = 12;
/** Mỗi ngày một dòng tiêu đề, dưới là các khoản của ngày đó. Cắt danh sách ở chỗ hết ngày. */
function veDs(ds, dangLoc) {
  const hang = [];
  let dem = 0;
  ds.forEach((x, i) => {
    if (x.ngay !== ds[i - 1]?.ngay) { if (i >= SO_DONG) dem ||= hang.length; hang.push(thuNgay(x.ngay)); }
    const h = [`${sach(x.noiDung)}${dangLoc ? '' : ` <small>${sach(x.tenNhom)}</small>`}`, tien(x.soTien), `<button type="button" class="lk" id="chi-${x.id}" aria-label="Sửa ${sach(x.noiDung)}">Sửa</button>`];
    h.thuocTinh = `data-id="${x.id}"`;
    hang.push(h);
  });
  return bang({ lop: 'chi', nhan: 'Danh sách khoản chi', cot: COT, hang, dem, het: `Xem cả ${soGon(ds.length)} khoản` });
}

let dangXem = null; // lần vẽ mới nhất: ghi xong mà người dùng vẫn ở mục này thì tải lại đúng bộ lọc đang xem
const taiLai = () => { if (dangXem.con()) dangXem.doiTim({}); };

export async function ve(o, c) {
  dangXem = c;
  const nay = await homNay();
  if (!c.con()) return;
  const macDinh = khoangNhanh('thang-nay', nay);
  const [tu, den, nhom] = [c.tim.get('tu') || macDinh[0], c.tim.get('den') || macDinh[1], c.tim.get('nhom') ?? ''];
  if (!$('[data-chi]', o)) o.innerHTML = '<div data-loc></div><div data-chi><p class="dang-tai">Đang tải…</p></div>';
  thay($('[data-loc]', o), `<form class="loc" id="f-loc">${oKhoang(tu, den, nay, ['tuan-nay', 'tuan-truoc', 'thang-nay', 'thang-truoc', 'ba-thang'])}</form>`);
  ganKhoang($('#f-loc', o), (d) => c.doiTim(d));

  const than = $('[data-chi]', o);
  await cho(than, c, () => goi('GET', `/api/qt/chi?${new URLSearchParams({ tu, den })}`), (kq) => {
    const nutDau = (tai) => { $('#nut-ghi', c.dau('', `${tai}<button type="button" class="nut" id="nut-ghi">Ghi khoản chi</button>`)).onclick = () => ghi(kq.nhom, nay); };
    if (!kq.chi.length) { nutDau(''); than.innerHTML = '<div class="tam rong"><p>Chưa ghi khoản chi nào trong khoảng này.</p></div>'; return; }
    const theo = new Map();
    for (const x of kq.chi) theo.set(x.nhom, (theo.get(x.nhom) ?? 0) + x.soTien);
    const loc = theo.has(nhom) ? nhom : '';
    const ds = loc ? kq.chi.filter((x) => x.nhom === loc) : kq.chi;
    nutDau(nutTaiIn('chi', { tu, den, ...(loc && { nhom: loc }) }));
    const cong = ds.reduce((t, x) => t + x.soTien, 0);
    const lk = (n) => `#/chi?${new URLSearchParams({ tu, den, ...(n && { nhom: n }) })}`;
    thay(than, `<h2 class="dt-in">Khoản chi ${khoangGiuaCau(tu, den)}${loc ? `, nhóm ${thuongDau(kq.nhom[loc])}` : ''}</h2><div class="ch${loc ? ' loc-nhom' : ''}"><section class="tam ch-tong"><dl class="so-ds"><div class="to"><dt>Tổng chi</dt><dd data-so="tong">${tien(kq.tong)}</dd></div></dl>
        ${vach([...theo].sort((a, b) => b[1] - a[1]).map(([k, t]) => ({ ten: kq.nhom[k], so: t, href: lk(k === loc ? '' : k), dang: k === loc })), { tong: kq.tong, nhan: 'Tiền chi theo nhóm' })}</section>
      <section class="tam"><div class="tam-dau"><h2>${soGon(ds.length)} khoản${loc ? ` ${sach(kq.nhom[loc]).toLowerCase()}` : ''}</h2>${loc ? `<a class="lk" href="${sach(lk(''))}">Xem mọi nhóm</a>` : ''}</div>${veDs(ds, loc)}<p class="dt-in ch-cong"><span>Cộng ${soGon(ds.length)} khoản</span><span>${tien(cong)}</span></p></section></div>`);
    $('.chi', than).onclick = (e) => { const h = e.target.closest('[data-id]'); if (h && !getSelection().toString()) sua(kq.chi.find((x) => x.id === Number(h.dataset.id)), kq.nhom, nay); };
  });
}

function ghi(nhom, nay) {
  const d = moHop('Ghi khoản chi', `<form id="f-chi">${oChi(nhom, nay)}<div class="hang-nut"><button type="submit" class="nut">Ghi</button><button type="submit" class="nut nut-vien" value="tiep">Ghi rồi thêm nữa</button></div></form>`, 'hop-nho');
  const f = $('form', d);
  const so = $('[name=soTien]', f);
  let khoa = maGui();
  ganTien(so);
  so.focus();
  giuHop(d, 'Khoản chi đang ghi chưa được lưu.', () => Boolean(roi()));
  khiGui(f, async (y, nut) => {
    const x = gom(f, y);
    await goi('POST', '/api/qt/chi', { ...x, khoa });
    khoa = maGui();
    if (nut?.value === 'tiep') { for (const i of [so, $('[name=noiDung]', f)]) i.value = ''; so.focus(); } else d.close();
    const [a, b] = ['#loc-tu', '#loc-den'].map((i) => docONgay($(i)));
    bao(`Đã ghi ${tien(x.soTien)}${x.ngay < a || x.ngay > b ? `, ${thuongDau(thuNgay(x.ngay))} nằm ngoài khoảng đang xem` : ''}`);
    taiLai();
  });
}
function sua(x, nhom, nay) {
  const d = moHop('Sửa khoản chi', `<form>${oChi(nhom, nay, x)}<p class="nhac ch-ai">${sach(x.nguoi ?? 'Tài khoản đã xoá')} ghi lúc ${ngayGio(x.taoLuc)}</p>
    <div class="hang-nut"><button type="submit" class="nut">Lưu</button><button type="button" class="lk lk-do ch-xoa" data-xoa>Xoá khoản này</button></div></form>`, 'hop-nho');
  ganTien($('[name=soTien]', d));
  giuHop(d, 'Khoản chi vừa sửa chưa được lưu.');
  khiGui($('form', d), async (y) => { await goi('PATCH', `/api/qt/chi/${x.id}`, gom(d, y)); d.close(); bao('Đã lưu khoản chi'); taiLai(); });
  $('[data-xoa]', d).onclick = async () => {
    if (!await hoiKy('Xoá khoản chi này?', `${tien(x.soTien)}, ${x.noiDung}, ${thuongDau(thuNgay(x.ngay))}. Xoá rồi không lấy lại được.`, 'Xoá khoản chi')) return;
    try { await goi('DELETE', `/api/qt/chi/${x.id}`); d.close(); bao('Đã xoá khoản chi'); taiLai(); } catch (e) { bao(e.message, 'loi'); }
  };
}
