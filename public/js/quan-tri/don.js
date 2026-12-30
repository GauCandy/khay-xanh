// Mục Đơn hàng: lọc theo ngày, buổi, trạng thái, cách trả tiền, chữ tìm; tổng tiền của cả danh sách đang lọc; mở từng phiếu để xem và chuyển bước; tải danh sách về.
import { $, goi } from '../chung/noi-bo.js';
import { TEN_CA, THANH_TOAN, TRANG_THAI, buoiNgay, congNgay, hoaDau, maBuoi, ngayNgan, sach, soGon, tenBuoi, thuNgay, tien } from '../chung/chu.js';
import { bang, cho, thay } from './bang.js';
import { moDon } from './don-chi-tiet.js';
import { ganKhoang, homNay, oKhoang } from './khoang-ngay.js';
import { ganPhanTrang, ganTim, phanTrang, thuongDau } from './muc-chung.js';

/** Một cách đếm đơn cho mọi màn: đơn đã huỷ không tính vào số đơn, nhưng nói rõ ra để hai màn không ai thấy lệch. */
export const themHuy = (huy) => (huy ? `thêm ${soGon(huy)} đơn đã huỷ` : '');
export const oSoDon = (con, huy) => `<div><dt>Đơn</dt><dd data-so="don">${soGon(con)}</dd>${huy ? `<dd class="phu">${themHuy(huy)}</dd>` : ''}</div>`;

const TU_DAU = '2020-01-01'; // trước ngày căng tin mở bán, nghĩa là mọi ngày
const xaNhat = (nay) => congNgay(nay, 60); // máy chủ tìm buổi bán kế tiếp xa nhất cũng 60 ngày, nên đơn đặt trước không vượt quá đây

/** Đang chọn mấy điều kiện sau nút Lọc của điện thoại. Màn rộng thì nút này ẩn, hai ô bày sẵn. */
const soLoc = (tim) => [tim.get('ca'), tim.get('trangThai') || tim.get('thanhToan')].filter(Boolean).length;
/** Trạng thái và cách trả tiền chung một ô chọn, vì đã trả tiền tức là đã giao, không bao giờ cần chọn cả hai. */
const chonLoc = (tim) => { const dang = tim.get('thanhToan') || tim.get('trangThai') || ''; const o = ([k, t]) => `<option value="${k}"${k === dang ? ' selected' : ''}>${t}</option>`; return `<select id="loc-tt" name="loc" aria-label="Trạng thái hoặc cách trả tiền"><option value="">Mọi đơn</option><optgroup label="Trạng thái">${Object.entries(TRANG_THAI).map(o).join('')}</optgroup><optgroup label="Khách đã trả">${Object.entries(THANH_TOAN).map(([k, t]) => o([k, `Trả ${t.toLowerCase()}`])).join('')}</optgroup></select>`; };
const docLoc = (loc) => ({ trangThai: Object.hasOwn(TRANG_THAI, loc) ? loc : '', thanhToan: Object.hasOwn(THANH_TOAN, loc) ? loc : '' });
const veLoc = (tu, den, nay, tim, mo) => `<form class="loc don-loc" id="f-loc" role="search">
  ${oKhoang(tu, den, nay, ['hom-nay', 'thang-nay', 'thang-truoc'], xaNhat(nay))}
  <button type="button" class="nut nut-vien don-mo-loc${soLoc(tim) ? ' dang' : ''}" id="mo-loc" aria-controls="loc-hai" aria-expanded="${mo}">Lọc${soLoc(tim) ? ` (${soLoc(tim)})` : ''}</button>
  <div class="don-loc-hai${mo ? ' mo' : ''}" id="loc-hai"><div class="chon" role="radiogroup" aria-label="Buổi">${Object.entries({ '': 'Cả ngày', ...TEN_CA }).map(([k, t]) => `<label><input type="radio" id="loc-ca-${k || 'het'}" name="ca" value="${k}"${k === (tim.get('ca') ?? '') ? ' checked' : ''}><span>${hoaDau(t)}</span></label>`).join('')}</div>
  ${chonLoc(tim)}</div>
  <input type="search" id="loc-tim" name="tim" maxlength="60" enterkeyhint="search" value="${sach(tim.get('tim'))}" aria-label="Tìm đơn" placeholder="Tìm tên, số điện thoại, số phiếu"></form>`;

/** Ba khoảng chỉ mục này cần, chèn thêm vào nút khoảng ngày dùng chung. Gọi trước ganKhoang để nút mới cũng được gắn. */
function themKhoang(f, tu, den, nay) {
  const daCo = $('.khoang-nhanh [aria-pressed="true"]', f); // mùng 7 thì Tháng này và 7 ngày qua là một khoảng
  const nut = (ma, ten, t, d, chu) => {
    const dang = !daCo && t === tu && d === den;
    if (dang) $('#khoang-mo b', f).outerHTML = `<b>${ten}</b>${chu && `<span>${chu}</span>`}`;
    return `<button type="button" id="nhanh-${ma}" data-ma="${ma}" data-tu="${t}" data-den="${d}" aria-pressed="${dang}">${ten}<span>${chu}</span></button>`;
  };
  $('#nhanh-hom-nay', f).insertAdjacentHTML('afterend', nut('dat-truoc', 'Đặt trước', congNgay(nay, 1), xaNhat(nay), `từ ${ngayNgan(congNgay(nay, 1))}`)
    + nut('7-ngay', '7 ngày qua', congNgay(nay, -6), nay, `${ngayNgan(congNgay(nay, -6))} đến ${ngayNgan(nay)}`));
  $('#nhanh-thang-truoc', f).insertAdjacentHTML('afterend', nut('moi-ngay', 'Mọi ngày', TU_DAU, xaNhat(nay), ''));
}
/** Khoảng đang xem, viết nối vào sau "Không có đơn nào khớp". */
const trongKhoang = (tu, den, nay) => {
  if (tu === TU_DAU) return '';
  if (tu === den) return tu === nay ? ' hôm nay' : ` vào ${thuongDau(thuNgay(tu))}`;
  return ` từ ${ngayNgan(tu)}${den === xaNhat(nay) ? '' : ` đến ${ngayNgan(den)}`}`;
};

const COT = [{ ten: 'Phiếu' }, { ten: 'Người nhận', lop: 'ai' }, { ten: 'Nơi và giờ nhận', lop: 'noi' }, { ten: 'Tiền', so: true, lop: 'tien' }, { ten: 'Trạng thái', lop: 'buoc' }];
const tenNhom = (d, nay) => (d.ngay === nay ? `${hoaDau(tenBuoi(d, nay))}, ${thuongDau(thuNgay(nay))}` : `${buoiNgay(d)}${d.ngay.slice(0, 4) === nay.slice(0, 4) ? '' : `/${d.ngay.slice(0, 4)}`}`);
/** Số phiếu đếm lại từ 1 ở mỗi buổi nên mỗi buổi một nhóm; đang lọc đúng một buổi thì hàng lọc đã nói rồi. */
const veHang = (ds, nay, motBuoi) => ds.flatMap((d, i) => {
  const h = [`<button type="button" class="lk" id="don-${d.id}">Số ${d.so}</button>`, `<span>${sach(d.ten)}</span><small>${sach(d.sdt)}</small>`, `<span>${sach(d.noi)}</span><small>${d.me.tu} đến ${d.me.den}</small>`,
    tien(d.tong), `<span class="tt ${d.trangThai}">${TRANG_THAI[d.trangThai]}</span>${d.thanhToan ? `<small>${THANH_TOAN[d.thanhToan]}</small>` : ''}`];
  h.thuocTinh = `data-id="${d.id}"${d.trangThai === 'huy' ? ' class="da-huy"' : ''}`;
  return motBuoi || (i && maBuoi(ds[i - 1]) === maBuoi(d)) ? [h] : [tenNhom(d, nay), h];
});

/** Tổng tiền của cả bộ lọc, không riêng trang đang xem. Tiền nằm ở nhiều chỗ thì chia ra bên cạnh; đã thu hết rồi thì chia theo cách trả để dò với sao kê và két. */
function veTong(kq) {
  const con = kq.tong - kq.tongHuy;
  if (!con) return `<p class="don-tong">${soGon(kq.tongHuy)} đơn đã huỷ, không tính tiền.</p>`;
  const choThu = kq.tongTien - kq.daThu - kq.matThu;
  const o = ([ten, so]) => (so ? `<div><dt>${ten}</dt><dd>${tien(so)}</dd></div>` : '');
  const chia = [['Đã thu', kq.daThu], ['Còn chờ thu', choThu], ['Khách không nhận', kq.matThu]].filter(([, so]) => so);
  const tra = [['Tiền mặt', kq.tienMat], ['Chuyển khoản', kq.daThu - kq.tienMat]].filter(([, so]) => so);
  return `<dl class="so-ds don-tong"><div class="to"><dt>Tổng tiền</dt><dd data-so="tong">${tien(kq.tongTien)}</dd></div>${oSoDon(con, kq.tongHuy)}${(chia.length > 1 ? chia : kq.daThu && tra.length > 1 ? tra : []).map(o).join('')}</dl>`;
}

let cx; // ngữ cảnh của lần vẽ mới nhất, vì hàng lọc được giữ lại qua nhiều lần vẽ
let vuaVe = 0;

export async function ve(o, c) {
  const nay = await homNay();
  if (!c.con()) return;
  cx = c;
  const { tim } = c;
  // Không chọn gì là hôm nay. Chỉ có ngày đầu (mở từ mục Người dùng) là từ đó tới đơn đặt trước xa nhất
  const [tu, den] = [tim.get('tu') || tim.get('den') || nay, tim.get('den') || (tim.get('tu') ? xaNhat(nay) : nay)];
  const lay = (...khoa) => ({ tu, den, ...Object.fromEntries(khoa.filter((k) => tim.get(k)).map((k) => [k, tim.get(k)])) });
  const nutDau = (co) => `${tim.get('ve') ? `<a class="lk" href="#/doanh-thu?${sach(tim.get('ve'))}">Về doanh thu</a>` : ''}${co ? `<a class="nut nut-vien" href="/api/qt/don.csv?${sach(new URLSearchParams(lay('ca', 'trangThai', 'thanhToan', 'tim', 'taiKhoan')))}" download>Tải Excel</a>` : ''}`;
  if (!$('.don', o)) {
    o.innerHTML = '<div class="don"><div data-loc></div><div data-than><p class="dang-tai">Đang tải…</p></div></div>';
    c.dau('', nutDau(true));
  }
  const loc = () => {
    const cu = $('#f-loc', o);
    const khoa = [nay, tu, den, tim.get('ca'), tim.get('trangThai'), tim.get('thanhToan')].join();
    const chu = tim.get('tim') ?? '';
    if (cu?.dataset.khoa === khoa) { // chỉ chữ tìm đổi hoặc tải lại: giữ nguyên ô đang gõ
      const i = cu.elements.tim;
      if (i.value.trim() !== chu && i.value.trim() === cu.dataset.tim) i.value = chu; // bấm Bỏ lọc hay Quay lại; còn đang gõ dở thì để yên
      cu.dataset.tim = chu;
      $('.khoang', cu).open = false;
      return;
    }
    thay($('[data-loc]', o), veLoc(tu, den, nay, tim, Boolean($('.don-loc-hai.mo', o))));
    const f = $('#f-loc', o);
    Object.assign(f.dataset, { khoa, tim: chu });
    themKhoang(f, tu, den, nay);
    ganKhoang(f, ({ loc: chon, ...d }) => cx.doiTim({ ...d, ...docLoc(chon), ...(d.tu === nay && d.den === nay && { tu: '', den: '' }), trang: '', ve: '' })); // hôm nay thì không ghi ngày vào địa chỉ, mai mở lại vẫn là hôm nay
    f.addEventListener('change', (e) => { if (['ca', 'loc'].includes(e.target.name)) f.requestSubmit(); });
    ganTim(f.elements.tim, () => cx, (dang) => $('[data-than]', o).setAttribute('aria-busy', String(dang)));
    $('#mo-loc', f).addEventListener('click', (e) => e.currentTarget.setAttribute('aria-expanded', $('#loc-hai', f).classList.toggle('mo')));
  };
  loc();

  await cho($('[data-than]', o), c, async () => {
    try {
      return await goi('GET', `/api/qt/don?${new URLSearchParams(lay('ca', 'trangThai', 'thanhToan', 'tim', 'taiKhoan', 'trang'))}`);
    } catch (e) { if (c.con()) c.dau('', nutDau(false)); throw e; }
  }, (kq) => {
    c.dau('', nutDau(kq.tong));
    vuaVe = performance.now();
    const than = $('[data-than]', o);
    const dangLoc = ['tim', 'trangThai', 'thanhToan', 'ca'].some((k) => tim.get(k));
    const rieng = tim.get('taiKhoan') ? `<div class="tam-dau"><h2>Đơn của ${sach(kq.don[0]?.taiKhoan.ten ?? 'một người')}</h2><button type="button" class="lk" id="bo-tk">Xem mọi người</button></div>` : '';
    const nutRong = [tim.get('tim') && tu !== TU_DAU && '<button type="button" class="nut nut-vien" id="tim-het">Tìm trong mọi ngày</button>', dangLoc && '<button type="button" class="nut nut-vien" id="bo-loc">Bỏ lọc</button>',
      !dangLoc && tu === nay && den === nay && '<button type="button" class="nut nut-vien" id="xem-tuan">Xem 7 ngày qua</button>'].filter(Boolean).join(' ');
    than.innerHTML = `<section class="tam">${rieng}${kq.don.length ? veTong(kq) + bang({ lop: 'don-bang', nhan: 'Danh sách đơn', cot: COT, hang: veHang(kq.don, nay, tu === den && tim.get('ca')) })
      : `<div class="rong"><p>${dangLoc ? 'Không có đơn nào khớp' : 'Chưa có đơn nào'}${trongKhoang(tu, den, nay)}.</p>${nutRong}</div>`}</section>${phanTrang(kq.trang, kq.soTrang)}`;
    ganPhanTrang(than, c);
    if ($('#loc-tim', o).value.trim() !== (tim.get('tim') ?? '')) than.setAttribute('aria-busy', 'true'); // còn đang gõ tiếp, sắp lọc lại lần nữa
    const gan = (id, doi) => $(id, than)?.addEventListener('click', () => c.doiTim({ ...doi, trang: '' }));
    gan('#bo-tk', { taiKhoan: '', tu: '', den: '' });
    gan('#tim-het', { tu: TU_DAU, den: xaNhat(nay) });
    gan('#bo-loc', { tim: '', trangThai: '', thanhToan: '', ca: '' });
    gan('#xem-tuan', { tu: congNgay(nay, -6), den: nay });
    $('.don-bang', than)?.addEventListener('click', (e) => {
      const h = e.target.closest('[data-id]');
      if (h && !getSelection().toString() && performance.now() - vuaVe > 300 && than.getAttribute('aria-busy') !== 'true') moDon(h.dataset.id, () => { if (c.con()) c.doiTim({}); });
    });
  });
}
