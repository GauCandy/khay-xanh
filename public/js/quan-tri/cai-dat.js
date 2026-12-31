// Cài đặt: một danh sách mục bên trái, mỗi lần chỉ hiện một phần. Mỗi phần là một biểu mẫu lưu riêng; chuyển sang phần khác thì chỗ đang sửa dở vẫn còn.
// Nơi giao, Hóa đơn và Nhật ký cũng nằm trong danh sách này, ba phần đó tự vẽ lấy ở tệp riêng.
import { $, $$, bao, goi, hoi, khiGui, oNhap } from '../chung/noi-bo.js';
import { TEN_CA, congNgay, hoaDau, maNgay, ngayNgan, sach, thu, thuNgay, tien } from '../chung/chu.js';
import { veKhay } from './hinh-mon.js';
import { docONgay, oLich, oNgay } from './khoang-ngay.js';
import { congTac, docGio, docSo, doiCongTac, lam, oSo, thuongDau, veLai } from './muc-chung.js';
import * as hoaDon from './hoa-don.js';
import * as nhatKy from './nhat-ky.js';
import * as noiGiao from './noi-giao.js';
import { hoiNgung } from './tong-quan.js';

const loi = (ten) => `<p class="loi" id="loi-${ten}" role="alert" hidden></p>`;
const tam = (ten, trong, phai = '', lop = '') => `<section class="tam ${lop}"><div class="tam-dau"><h2>${ten}</h2>${phai}</div>${trong}</section>`;
const X = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>';
/** Đơn từ hôm nay tới hai tháng sau mà chưa giao xong. */
async function donConDo(nay, loc = '') {
  const lay = (trang) => goi('GET', `/api/qt/don?tu=${nay}&den=${congNgay(nay, 60)}${loc}&trang=${trang}`);
  const dau = await lay(1);
  return [dau, ...await Promise.all(Array.from({ length: dau.soTrang - 1 }, (_, i) => lay(i + 2)))].flatMap((t) => t.don).filter((d) => ['moi', 'dang_lam', 'cho_giao', 'dang_giao'].includes(d.trangThai));
}

// ---------- Từng phần ----------
// ve(cd, phu) trả về HTML; gan(f, cd, phu, doi) gắn việc, gọi doi() khi tự thêm bớt phần tử; doc(f) lấy giá trị gửi máy chủ.
// Không bắt buộc: tom(cd) chữ ngắn cạnh tên phần trên điện thoại; dangGo(f) có ô phụ đang gõ dở; truoc(moi, phu, f, cd) hỏi lại trước khi lưu, trả false là thôi;
// sau(f, cd) chạy khi đã lưu; chiO(f, cacLoi) tìm đúng ô sai và nói rõ hơn khi máy chủ báo lỗi cho cả cụm ô.
const O_GIO = 'type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="--:--" data-gio';
const KHOA_CA = { trua: { chot: 'chotDon', me: 'meGiao' }, toi: { chot: 'chotDonToi', me: 'meGiaoToi' } };
const oGio = (g = {}) => `<li data-id="${sach(g.id ?? '')}"><input ${O_GIO} data-tu aria-label="Giao từ" value="${sach(g.tu)}">đến<input ${O_GIO} data-den aria-label="Giao đến" value="${sach(g.den)}"><button type="button" class="cd-x" data-bo-gio aria-label="Bỏ khung giờ này">${X}</button></li>`;
const oCa = (cd, ca) => {
  const k = KHOA_CA[ca];
  const bat = cd.caBan.includes(ca);
  return `<section class="tam" data-ca="${ca}"><div class="tam-dau"><h2>Buổi ${TEN_CA[ca]}</h2>${congTac('caBan', bat, `Bán buổi ${TEN_CA[ca]}`, 'Có bán', 'Không bán', `value="${ca}"`)}</div>
    <div class="cd-gio" data-bat${bat ? '' : ' hidden'}>${oNhap(k.chot, 'Chốt đơn', cd[k.chot], O_GIO)}
      <fieldset class="o"><legend>Giao cơm</legend><ul>${cd[k.me].map(oGio).join('')}</ul>${loi(k.me)}<button type="button" class="lk" data-them-gio>Thêm khung giờ</button></fieldset></div>
    <p class="nhac" data-tat${bat ? ' hidden' : ''}>Trang đặt cơm không hiện buổi này.</p></section>`;
};
const cacKhung = (khoi) => $$('li', khoi).map((l) => ({ id: l.dataset.id, tu: docGio($('[data-tu]', l).value), den: docGio($('[data-den]', l).value) }));
const laGio = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
/** Khung mới nối tiếp khung cuối và dài nửa tiếng, để không phải gõ từ đầu. Khung cuối chưa có giờ thì để trống. */
const khungTiep = (tu) => { if (!laGio(tu)) return {}; const p = Math.min(Number(tu.slice(0, 2)) * 60 + Number(tu.slice(3)) + 30, 1439); return { tu, den: `${String(Math.floor(p / 60)).padStart(2, '0')}:${String(p % 60).padStart(2, '0')}` }; };
const gioBan = {
  id: 'gio-ban', ten: 'Giờ bán',
  tom: (cd) => hoaDau(cd.caBan.map((ca) => TEN_CA[ca]).join(', ')),
  ve: (cd) => `${loi('caBan')}<div class="cd-hai">${oCa(cd, 'trua')}${oCa(cd, 'toi')}</div>`,
  gan(f, cd, phu, doi) {
    const nut = () => { for (const khoi of $$('[data-ca]', f)) { const ds = $('ul', khoi); for (const n of $$('[data-bo-gio]', ds)) n.hidden = ds.children.length < 2; $('[data-them-gio]', khoi).hidden = ds.children.length >= 6; } };
    nut();
    f.addEventListener('change', (e) => {
      if (e.target.name !== 'caBan') return;
      doiCongTac(e.target, e.target.checked);
      const khoi = e.target.closest('[data-ca]');
      $('[data-bat]', khoi).hidden = !e.target.checked;
      $('[data-tat]', khoi).hidden = e.target.checked;
    });
    f.addEventListener('click', (e) => {
      const ds = e.target.closest('[data-ca]') && $('ul', e.target.closest('[data-ca]'));
      if (e.target.closest('[data-them-gio]')) {
        ds.insertAdjacentHTML('beforeend', oGio(khungTiep(docGio($('[data-den]', ds.lastElementChild).value)))); // máy chủ đặt mã cho khung mới, dùng lại mã cũ thì đơn đã đặt bị đổi giờ
        $('[data-den]', ds.lastElementChild).select();
      } else if (e.target.closest('[data-bo-gio]')) {
        e.target.closest('li').remove();
        $('input', ds.lastElementChild).focus();
      } else return;
      nut();
      doi();
    });
  },
  doc: (f) => ({
    caBan: $$('[name=caBan]:checked', f).map((i) => i.value),
    ...Object.fromEntries(Object.entries(KHOA_CA).flatMap(([ca, k]) => [[k.chot, docGio(f.elements[k.chot].value)], [k.me, cacKhung($(`[data-ca=${ca}]`, f))]])),
  }),
  /** Buổi đang có đơn mà tắt đi thì phải báo trước, vì đơn không tự huỷ. */
  async truoc(moi, phu, f, cd) {
    const [ca] = moi.caBan.length ? cd.caBan.filter((x) => !moi.caBan.includes(x)) : [];
    if (!ca) return true;
    const { length } = await donConDo(maNgay(phu.luc), `&ca=${ca}`);
    return !length || hoi(`Buổi ${TEN_CA[ca]} đang có người đặt cơm`, `Còn ${length} đơn buổi ${TEN_CA[ca]} chưa giao. Tắt buổi này thì các đơn đó không tự huỷ, bếp vẫn phải làm và giao. Không làm được thì gọi cho từng người rồi huỷ trong mục Đơn hàng.`, `Vẫn tắt buổi ${TEN_CA[ca]}`);
  },
  chiO(f, cacLoi) {
    for (const [ca, k] of Object.entries(KHOA_CA)) {
      if (!cacLoi[k.me]) continue;
      const khoi = $(`[data-ca=${ca}]`, f);
      const hetTrua = cacKhung($('[data-ca=trua]', f)).map((g) => g.den).sort().at(-1);
      const soat = ({ tu, den }, i) => (!laGio(tu) ? ['tu', tu ? `Giờ ${tu} chưa đúng, ghi như 11:30.` : `Khung thứ ${i + 1} chưa có giờ bắt đầu.`]
        : !laGio(den) ? ['den', den ? `Giờ ${den} chưa đúng, ghi như 11:30.` : `Khung ${tu} chưa có giờ kết thúc.`]
          : den <= tu ? ['den', `Khung ${tu} phải kết thúc sau ${tu}.`] : ca === 'toi' && tu < hetTrua ? ['tu', cacLoi[k.me]] : null);
      const cac = cacKhung(khoi).map(soat);
      const i = Math.max(0, cac.findIndex(Boolean));
      const [o, chu] = cac[i] ?? ['tu', cacLoi[k.me]];
      cacLoi[k.me] = chu;
      for (const x of $$('li input', khoi)) x.removeAttribute('name');
      $(`[data-${o}]`, $$('li', khoi)[i]).name = k.me; // khung báo lỗi chung tìm ô theo tên trường máy chủ trả về
    }
  },
  sau(f, cd) { for (const [ca, k] of Object.entries(KHOA_CA)) $$(`[data-ca=${ca}] li`, f).forEach((l, i) => { l.dataset.id = cd[k.me][i].id; }); },
};

/** Gõ thiếu năm thì hiểu là lần tới của ngày đó, vì ở đây chỉ ghi ngày sắp tới. */
const sapToi = (phu) => `data-toi="${congNgay(maNgay(phu.luc), 364)}"`;
const ngayDu = (n) => `${thuNgay(n)}/${n.slice(0, 4)}`;
const cacNgay = (tu, den) => { const ra = []; for (let n = tu; n <= den && ra.length < 101; n = congNgay(n, 1)) ra.push(n); return ra; };
/** Gộp các ngày liền nhau thành từng đợt [từ, đến]. */
const gomDot = (ds) => [...ds].sort().reduce((ra, n) => { const cuoi = ra.at(-1); if (cuoi && congNgay(cuoi[1], 1) === n) cuoi[1] = n; else ra.push([n, n]); return ra; }, []);
const oDot = ([tu, den], nay) => `<li data-tu="${tu}" data-den="${den}"${den < nay ? ' hidden' : ''}><span>${tu === den ? ngayDu(tu) : `${thuNgay(tu)} đến ${thuongDau(ngayDu(den))}`}</span><button type="button" class="cd-x" data-bo-ngay aria-label="Bỏ ngày nghỉ ${ngayDu(tu)}">${X}</button></li>`;
const thuTrongTuan = (n) => thu(`2026-11-0${n + 1}`);
const ngayNghi = {
  id: 'ngay-nghi', ten: 'Ngày nghỉ',
  tom: (cd) => cd.nghiTuan.map(thuTrongTuan).reverse().join(', '),
  ve: (cd, phu) => `<div class="cd-hai">${tam('Ngày bán trong tuần', `<div class="cd-tuan" role="group" aria-label="Ngày bán trong tuần">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<label><input type="checkbox" name="ban" value="${n}"${cd.nghiTuan.includes(n) ? '' : ' checked'}><span>${thuTrongTuan(n)}</span></label>`).join('')}</div>${loi('nghiTuan')}`)}
    ${tam('Nghỉ lễ', `<ul class="cd-ds" data-le></ul><p class="nhac" data-trong hidden>Chưa ghi ngày nào.</p>
      <div class="cd-them-ngay" data-khung hidden><div class="o"><label for="o-nghi-tu">Từ ngày</label>${oLich('o-nghi-tu', 'nghiTu', 'Từ ngày', '', sapToi(phu))}</div><div class="o"><label for="o-nghi-den">Đến ngày</label>${oLich('o-nghi-den', 'nghiDen', 'Đến ngày', '', sapToi(phu))}</div><button type="button" class="nut nut-vien" data-them-ngay>Thêm</button><p class="nhac">Nghỉ một ngày thì bỏ trống Đến ngày.</p></div>${loi('nghiLe')}`, '<button type="button" class="lk" data-mo-khung>Thêm ngày nghỉ</button>')}</div>`,
  gan(f, cd, phu, doi) {
    const ds = $('[data-le]', f);
    const nay = maNgay(phu.luc);
    const [tu, den] = [f.elements.nghiTu, f.elements.nghiDen];
    [tu.placeholder, den.placeholder] = ['30/4/2027', '1/5/2027']; // chữ mẫu chung dài hơn ô khi hai ô đứng cạnh nhau
    const mo = (bat) => { $('[data-khung]', f).hidden = !bat; $('[data-mo-khung]', f).hidden = bat; };
    const ve = (ngay) => { ds.innerHTML = gomDot(ngay).map((d) => oDot(d, nay)).join(''); $('[data-trong]', f).hidden = $$('li:not([hidden])', ds).length > 0; };
    ve(cd.nghiLe);
    const them = () => {
      const o = $('#loi-nghiLe', f);
      const [dau, cuoi] = [docONgay(tu), den.value ? docONgay(den) : docONgay(tu)];
      const chu = !dau ? 'Ghi ngày bắt đầu nghỉ, ví dụ 30/4/2027.' : !cuoi ? 'Ngày kết thúc chưa đúng, ghi như 1/5/2027.' : cuoi < dau ? 'Ngày kết thúc phải sau ngày bắt đầu.' : cacNgay(dau, cuoi).length > 60 ? 'Mỗi đợt nghỉ dài nhất 60 ngày.' : '';
      for (const i of [tu, den]) i.removeAttribute('aria-invalid');
      o.textContent = chu;
      o.hidden = !chu;
      if (chu) { const sai = dau ? den : tu; sai.setAttribute('aria-invalid', 'true'); sai.focus(); return false; }
      ve([...new Set([...ngayNghi.doc(f).nghiLe, ...cacNgay(dau, cuoi)])]);
      tu.value = '';
      den.value = '';
      mo(false);
      $('[data-mo-khung]', f).focus({ preventScroll: true });
      doi();
      return true;
    };
    f.addEventListener('click', (e) => {
      if (e.target.closest('[data-mo-khung]')) { mo(true); tu.focus(); }
      if (e.target.closest('[data-bo-ngay]')) { e.target.closest('li').remove(); ve(ngayNghi.doc(f).nghiLe); $('[data-mo-khung]', f).focus({ preventScroll: true }); doi(); }
      if (e.target.closest('[data-them-ngay]')) them();
    });
    f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && [tu, den].includes(e.target)) { e.preventDefault(); them(); } });
    // Ghi ngày xong bấm Lưu luôn mà quên bấm Thêm thì thêm giúp
    f.addEventListener('submit', (e) => { if (ngayNghi.dangGo(f) && !them()) { e.preventDefault(); e.stopImmediatePropagation(); } });
  },
  dangGo: (f) => Boolean(f.elements.nghiTu.value || f.elements.nghiDen.value),
  doc: (f) => ({ nghiTuan: $$('[name=ban]', f).filter((i) => !i.checked).map((i) => Number(i.value)).sort(), nghiLe: $$('[data-le] li', f).flatMap((l) => cacNgay(l.dataset.tu, l.dataset.den)).sort() }),
  /** Ngày đã có đơn mà đổi thành ngày nghỉ thì phải báo trước, vì đơn không tự huỷ. */
  async truoc(moi, phu) {
    const nghi = (n) => moi.nghiLe.includes(n) || moi.nghiTuan.includes(new Date(`${n}T00:00:00Z`).getUTCDay());
    const dinh = (await donConDo(maNgay(phu.luc))).filter((d) => nghi(d.ngay));
    if (!dinh.length) return true;
    const ngay = [...new Set(dinh.map((d) => d.ngay))].sort().map((n) => thuongDau(thuNgay(n))).join(', ');
    return hoi('Ngày này đã có người đặt cơm', `Có ${dinh.length} đơn giao vào ${ngay}. Lưu thành ngày nghỉ thì các đơn đó không tự huỷ, bạn phải gọi cho từng người rồi huỷ trong mục Đơn hàng.`, 'Vẫn lưu');
  },
};

const CAC_GIOI_HAN = [['Căng tin nhận tối đa', [['suatToiDa', 'Suất buổi trưa'], ['suatToiDaToi', 'Suất buổi tối']], 'Ghi 0 là không giới hạn.'], ['Mỗi người đặt tối đa', [['donToiDa', 'Đơn trong một buổi'], ['toiDaKhay', 'Khay trong một đơn'], ['toiDaCom', 'Phần cơm trong một khay'], ['toiDaNuoc', 'Cốc nước trong một đơn']], '']];
const gioiHan = {
  id: 'gioi-han', ten: 'Giới hạn',
  ve: (cd) => `<div class="cd-hai">${CAC_GIOI_HAN.map(([ten, cac, nhac]) => tam(ten, cac.map(([k, nhan]) => oSo(k, nhan, cd[k])).join('') + (nhac && `<p class="nhac">${nhac}</p>`), '', 'cd-hang')).join('')}</div>`,
  doc: (f) => Object.fromEntries(CAC_GIOI_HAN.flatMap(([, cac]) => cac).map(([k]) => [k, docSo(f.elements[k].value)])),
};

/** Đầu trang đặt cơm thu nhỏ, để thấy ngay người đặt sẽ thấy gì. */
const trangNho = (trong) => tam('Người đặt sẽ thấy thế này', `<div class="cd-trang" aria-hidden="true">${trong}<div><span><img src="/img/khay-xanh-sang.svg" alt="" width="26" height="26">Khay Xanh</span><b>Trưa nay<br>ăn gì?</b></div></div>`, '', 'cd-xem');
const BAO_MAU = 'Thứ Năm chỉ bán buổi trưa.';
const lienHe = {
  id: 'thong-bao', ten: 'Thông báo và liên hệ',
  tom: (cd) => (cd.loiNhan ? 'Đang có thông báo' : ''),
  ve: (cd) => `<div class="cd-hai"><section class="tam"><div class="o"><label for="o-loiNhan">Thông báo ở trang đặt cơm</label><textarea id="o-loiNhan" name="loiNhan" rows="3" maxlength="200" placeholder="${BAO_MAU}" aria-describedby="loi-loiNhan">${sach(cd.loiNhan)}</textarea>${loi('loiNhan')}</div>
    ${oNhap('sdtCangTin', 'Số điện thoại căng tin', cd.sdtCangTin, 'type="tel" maxlength="30"')}
    <div class="o"><label for="o-diaChi">Địa chỉ căng tin</label><textarea id="o-diaChi" name="diaChi" rows="2" maxlength="200" aria-describedby="loi-diaChi">${sach(cd.diaChi)}</textarea><p class="nhac">Hiện ở cuối trang đặt cơm, cho khách tự ra quầy lấy.</p>${loi('diaChi')}</div></section>${trangNho('<p data-loi-nhan></p>')}</div>`,
  gan(f) {
    const xem = () => { const chu = f.elements.loiNhan.value.trim(); $('[data-loi-nhan]', f).textContent = chu || BAO_MAU; $('.cd-xem', f).classList.toggle('trong', !chu); };
    xem();
    f.addEventListener('input', xem);
  },
  doc: (f) => ({ loiNhan: f.elements.loiNhan.value.replace(/\s+/g, ' ').trim(), sdtCangTin: f.elements.sdtCangTin.value.trim(), diaChi: f.elements.diaChi.value.replace(/\s+/g, ' ').trim() }),
};

const NGAN_HANG = {
  VCB: 'Vietcombank', BIDV: 'BIDV', ICB: 'VietinBank', VBA: 'Agribank', TCB: 'Techcombank', MB: 'MB Bank', ACB: 'ACB', VPB: 'VPBank', TPB: 'TPBank', STB: 'Sacombank', HDB: 'HDBank', VIB: 'VIB', SHB: 'SHB', MSB: 'MSB', OCB: 'OCB',
  SEAB: 'SeABank', LPB: 'LPBank', EIB: 'Eximbank', NAB: 'Nam A Bank', ABB: 'ABBANK', BAB: 'Bac A Bank', VAB: 'VietABank', PVCB: 'PVcomBank', KLB: 'KienlongBank', SHBVN: 'Shinhan Bank', CAKE: 'CAKE by VPBank', TIMO: 'Timo',
  NCB: 'NCB', SCB: 'SCB', VCCB: 'BVBank', BVB: 'BaoViet Bank', PGB: 'PGBank', VIETBANK: 'VietBank', SGICB: 'SaigonBank', COOPBANK: 'Co-opBank', MBV: 'MBV',
};
const chuyenKhoan = {
  id: 'chuyen-khoan', ten: 'Chuyển khoản',
  tom: ({ nganHang: n }) => (n.ma ? NGAN_HANG[n.ma] ?? n.ma : 'Chưa dùng'),
  ve: ({ nganHang: n }) => `<div class="cd-hai"><section class="tam"><div class="o"><label for="o-ma">Ngân hàng</label><select id="o-ma" name="ma">${Object.entries({ '': 'Chưa dùng chuyển khoản', ...NGAN_HANG, ...(n.ma && !NGAN_HANG[n.ma] && { [n.ma]: n.ma }) }).map(([v, t]) => `<option value="${sach(v)}"${v === n.ma ? ' selected' : ''}>${sach(t)}</option>`).join('')}</select><p class="nhac" data-chua-nh>Khách trả tiền mặt khi nhận cơm. Chọn ngân hàng để khách quét được mã VietQR.</p></div>
      <div data-co-nh>${oNhap('soTaiKhoan', 'Số tài khoản', n.soTaiKhoan, 'type="text" inputmode="numeric" maxlength="30" autocomplete="off"')}${oNhap('chuTaiKhoan', 'Tên chủ tài khoản, không dấu', n.chuTaiKhoan, 'type="text" maxlength="60" autocomplete="off"')}</div></section>
    <section class="tam cd-qr" data-qr></section></div>`,
  gan(f) {
    const cho = $('[data-qr]', f);
    const an = () => {
      const co = Boolean(f.elements.ma.value);
      $('[data-chua-nh]', f).hidden = co;
      for (const x of [$('[data-co-nh]', f), cho]) x.hidden = !co;
      cho.innerHTML = '<p>Khách quét mã VietQR khi nhận cơm.</p><button type="button" class="nut nut-vien" data-thu-qr>Xem thử mã</button>';
    };
    an();
    f.addEventListener('input', (e) => { if (e.target.name !== 'ma') an(); });
    f.addEventListener('change', (e) => { if (e.target.name === 'ma') an(); });
    cho.addEventListener('click', (e) => {
      if (!e.target.closest('[data-thu-qr]')) return;
      const { nganHang: n } = chuyenKhoan.doc(f);
      if (!n.soTaiKhoan || !n.chuTaiKhoan) { bao('Điền số tài khoản và tên chủ tài khoản trước.', 'loi'); return; }
      cho.innerHTML = `<img src="https://img.vietqr.io/image/${encodeURIComponent(n.ma)}-${encodeURIComponent(n.soTaiKhoan)}-compact2.png?amount=1000&amp;addInfo=${encodeURIComponent('Thu ma Khay Xanh')}&amp;accountName=${encodeURIComponent(n.chuTaiKhoan)}" alt="Mã VietQR của ${sach(n.chuTaiKhoan)}" width="280"><p class="nhac">Quét bằng ứng dụng ngân hàng, thấy đúng tên ${sach(n.chuTaiKhoan)} là được, không cần chuyển tiền.</p>`;
      $('img', cho).addEventListener('error', () => { cho.innerHTML = '<p>Không tải được mã. Xem lại ngân hàng và số tài khoản, hoặc thử lại khi có mạng.</p><button type="button" class="nut nut-vien" data-thu-qr>Thử lại</button>'; });
    });
  },
  doc: (f) => ({ nganHang: f.elements.ma.value ? { ma: f.elements.ma.value, soTaiKhoan: f.elements.soTaiKhoan.value.replace(/\s/g, ''), chuTaiKhoan: f.elements.chuTaiKhoan.value.trim().toUpperCase() } : { ma: '', soTaiKhoan: '', chuTaiKhoan: '' } }),
  chiO(f, cacLoi) {
    if (!cacLoi.nganHang) return;
    const { nganHang: n } = chuyenKhoan.doc(f);
    const chu = cacLoi.nganHang;
    delete cacLoi.nganHang;
    if (!n.soTaiKhoan) cacLoi.soTaiKhoan = 'Điền số tài khoản.';
    if (!n.chuTaiKhoan) cacLoi.chuTaiKhoan = 'Điền tên chủ tài khoản.';
    if (n.soTaiKhoan && n.chuTaiKhoan) cacLoi.soTaiKhoan = chu;
  },
  async truoc({ nganHang: n }) {
    if (!n.ma) return hoi('Thôi nhận chuyển khoản?', 'Người giao sẽ không mở được mã VietQR nữa, khách chỉ trả tiền mặt.', 'Thôi nhận chuyển khoản');
    return !n.soTaiKhoan || !n.chuTaiKhoan || hoi('Tiền của khách sẽ vào tài khoản này', `${NGAN_HANG[n.ma] ?? n.ma}, số ${n.soTaiKhoan}, ${n.chuTaiKhoan}. Sai một số là tiền sang tài khoản người khác. Bạn nên bấm Xem thử mã và quét một lần trước khi lưu.`, 'Đúng rồi, lưu');
  },
};

const dangNhap = {
  id: 'dang-nhap', ten: 'Đăng nhập',
  ve: (cd) => `<div class="cd-hai">${tam('Email được đăng ký', `${oNhap('tenMienEmail', 'Chỉ nhận email của trường', cd.tenMienEmail.join(', '), 'type="text" autocapitalize="none" spellcheck="false" placeholder="truong.edu.vn"', 'Để trống thì email nào cũng được. Nhiều tên miền thì cách nhau bằng dấu phẩy.')}`)}
    ${tam('Đăng nhập bằng Google', `<details class="cd-web"><summary>Dành cho người làm web</summary>${oNhap('googleClientId', 'Google Client ID', cd.googleClientId, 'type="text" autocomplete="off" autocapitalize="none" spellcheck="false"', 'Lấy ở Google Cloud Console. Để trống thì ẩn nút Google.')}</details>`, `<span class="tt ${cd.googleClientId ? 'xong' : 'huy'}" data-google>${cd.googleClientId ? 'Đang bật' : 'Đang tắt'}</span>`)}</div>`,
  doc: (f) => ({ tenMienEmail: f.elements.tenMienEmail.value.split(/[,;\s]+/).filter(Boolean), googleClientId: f.elements.googleClientId.value.trim() }),
  async truoc(moi, phu, f, cd) {
    return moi.googleClientId === cd.googleClientId || !cd.googleClientId || hoi('Đổi nút đăng nhập Google?', moi.googleClientId ? 'Sai mã này thì không ai đăng nhập bằng Google được. Lưu xong bạn nên đăng xuất và thử đăng nhập bằng Google một lần.' : 'Người đang dùng tài khoản Google sẽ không đăng nhập lại được cho tới khi bạn điền mã trở lại.', 'Đổi');
  },
  chiO(f, cacLoi) { if (cacLoi.googleClientId) $('.cd-web', f).open = true; },
  sau(f, cd) { const t = $('[data-google]', f); t.className = `tt ${cd.googleClientId ? 'xong' : 'huy'}`; t.textContent = cd.googleClientId ? 'Đang bật' : 'Đang tắt'; },
};

const trangTri = {
  id: 'trang-tri', ten: 'Trang trí',
  tom: (cd) => (cd.noelDen ? `Tới ${ngayNgan(cd.noelDen)}` : 'Đang tắt'),
  ve: (cd, phu) => `<div class="cd-hai">${tam('Cây thông Giáng sinh', oNgay('noelDen', 'Hiện tới hết ngày', cd.noelDen || `${new Date(phu.luc).getFullYear() + 1}-01-03`, sapToi(phu)), congTac('bat', Boolean(cd.noelDen), 'Bật trang trí Giáng sinh', 'Đang bật', 'Đang tắt'))}
    ${trangNho('<img src="/img/quang-cao/cay-thong.webp" alt="" width="728" height="1408" data-cay>')}</div>`,
  gan(f) {
    const { bat } = f.elements;
    const an = () => { doiCongTac(bat, bat.checked); $('[data-o=noelDen]', f).hidden = !bat.checked; $('[data-cay]', f).hidden = !bat.checked; $('.cd-xem', f).classList.toggle('trong', !bat.checked); };
    an();
    f.addEventListener('change', (e) => { if (e.target === bat) an(); });
  },
  doc: (f) => ({ noelDen: f.elements.bat.checked ? docONgay(f.elements.noelDen) : '' }),
  dangGo: (f) => f.elements.bat.checked && !docONgay(f.elements.noelDen), // chưa ghi đúng ngày thì vẫn là đang sửa dở
  async truoc(moi, phu, f) {
    if (!f.elements.bat.checked || moi.noelDen) return true;
    $('#loi-noelDen', f).textContent = 'Ghi ngày gỡ trang trí, ví dụ 3/1/2027.';
    $('#loi-noelDen', f).hidden = false;
    f.elements.noelDen.setAttribute('aria-invalid', 'true');
    f.elements.noelDen.focus();
    return false;
  },
};

const chonMon = (ds, dang, i, nhan, ten) => `<div class="o"><label for="o-${ten}-${i}">${nhan}</label><select id="o-${ten}-${i}" name="${ten}"><option value="">Chọn món</option>${ds.map((m) => `<option value="${m.id}"${m.id === dang ? ' selected' : ''}>${sach(m.ten)}${m.dangBan ? '' : ' (ngừng bán)'}</option>`).join('')}</select></div>`;
const goiY = {
  id: 'goi-y', ten: 'Khay gợi ý',
  ve: (cd, { td }) => `<div class="cd-hai"><section class="tam">${oNhap('ten', 'Tên khay', cd.goiY.ten, 'type="text" maxlength="80"')}
      <div class="o"><label for="o-muc">Suất cơm</label><select id="o-muc" name="muc">${td.mucSuat.map((m) => `<option value="${sach(m.id)}"${m.id === cd.goiY.muc ? ' selected' : ''}>${tien(m.gia)}, ${m.man} món mặn, ${m.rau} rau${m.dangBan ? '' : ' (đang ngừng bán)'}</option>`).join('')}</select></div>
      <div class="cd-mon" data-mon></div>${loi('goiY')}</section><section class="tam cd-khay" data-khay></section></div>`,
  gan(f, cd, { td }, doi) {
    const tim = (id) => td.mon.find((m) => m.id === id);
    const theo = (loai) => td.mon.filter((m) => m.loai === loai);
    const xem = () => {
      const { goiY: g } = goiY.doc(f);
      const mon = g.mon.map(tim).filter(Boolean);
      $('[data-khay]', f).innerHTML = `${veKhay({ man: mon.filter((m) => m.loai === 'man'), rau: mon.filter((m) => m.loai === 'rau'), canh: tim(g.canh) })}<p>${sach(g.ten) || 'Khay gợi ý'}</p><p class="m-phu">${tien(td.mucSuat.find((m) => m.id === g.muc)?.gia ?? 0)}</p>`;
    };
    const veO = (mon, canh) => {
      const muc = td.mucSuat.find((m) => m.id === f.elements.muc.value) ?? { man: 0, rau: 0 };
      const cua = (loai) => mon.filter((id) => tim(id)?.loai === loai);
      $('[data-mon]', f).innerHTML = [...Array.from({ length: muc.man }, (_, i) => chonMon(theo('man'), cua('man')[i], i, `Món mặn ${i + 1}`, 'man')), ...Array.from({ length: muc.rau }, (_, i) => chonMon(theo('rau'), cua('rau')[i], i, muc.rau > 1 ? `Rau ${i + 1}` : 'Rau', 'rau')), chonMon(theo('canh'), canh, 0, 'Canh', 'canh')].join('');
      xem();
    };
    veO(cd.goiY.mon, cd.goiY.canh);
    f.addEventListener('change', (e) => { $('#loi-goiY', f).hidden = true; if (e.target.name === 'muc') { const { goiY: g } = goiY.doc(f); veO(g.mon, g.canh); doi(); } else xem(); });
    f.elements.ten.addEventListener('input', xem);
  },
  doc: (f) => ({ goiY: { ten: f.elements.ten.value.trim(), muc: f.elements.muc.value, mon: $$('[name=man], [name=rau]', f).map((s) => s.value).filter(Boolean), canh: $('[name=canh]', f)?.value ?? '' } }),
  async truoc(moi, phu, f) {
    const trong = $$('select', f).find((s) => !s.value);
    if (!trong) return true;
    const o = $('#loi-goiY', f);
    o.textContent = 'Chọn đủ món cho khay, người đặt mới lấy được cả khay.';
    o.hidden = false;
    trong.focus();
    return false;
  },
};
// Những phần có mo không phải biểu mẫu: mo(o, c) tự lấy dữ liệu rồi vẽ mỗi lần mở
const CAC_PHAN = [gioBan, ngayNghi, gioiHan, { id: 'noi-giao', ten: 'Nơi giao', mo: (o, c) => veLai(noiGiao.mo, o, c) }, lienHe, goiY, chuyenKhoan, { id: 'hoa-don', ten: 'Khách và hóa đơn', tom: (cd, { coGuiThu }) => (coGuiThu ? '' : 'Chưa có hộp thư'), mo: hoaDon.mo }, trangTri, dangNhap, { id: 'nhat-ky', ten: 'Nhật ký', mo: nhatKy.mo }];

// ---------- Khung ----------
let khung = null; // { o, cd, phu, phan: Map(mã -> { n, f, dau }) } của lần vẽ đang mở
const doiChua = ({ n, f, dau }) => !n.mo && (JSON.stringify(n.doc(f)) !== dau || Boolean(n.dangGo?.(f)));
export const roi = () => {
  if (!khung?.o.isConnected) return '';
  const ds = [...khung.phan.values()].filter(doiChua);
  return ds.length ? `Phần ${ds.map(({ n }) => n.ten).join(', ')} chưa được lưu.` : noiGiao.roi() || hoaDon.roi();
};

/** Dựng biểu mẫu của một phần từ cài đặt đang có. Bấm Bỏ thay đổi thì dựng lại cái mới thay vào. */
function dungPhan(n) {
  const { cd, phu, phan, o } = khung;
  const f = document.createElement(n.mo ? 'div' : 'form');
  if (n.mo) {
    f.innerHTML = '<p class="dang-tai">Đang tải…</p>';
    phan.set(n.id, { n, f });
    return f;
  }
  f.autocomplete = 'off';
  f.innerHTML = `${n.ve(cd, phu)}
    <div class="cd-luu"><button type="submit" class="nut">Lưu</button><button type="button" class="lk" data-bo-doi hidden>Bỏ thay đổi</button><span class="tt moi" role="status" hidden>Chưa lưu</span></div>`;
  const muc = { n, f, dau: '' };
  const doi = () => {
    const co = doiChua(muc);
    $('.cd-luu', f).classList.toggle('co', co);
    $('.cd-luu .nut', f).disabled = !co;
    $('[data-bo-doi]', f).hidden = !co;
    $('.cd-luu .tt', f).hidden = !co;
    $(`[data-chua="${n.id}"]`, o).hidden = !co;
  };
  n.gan?.(f, cd, phu, doi);
  muc.dau = JSON.stringify(n.doc(f));
  phan.set(n.id, muc);
  doi();
  f.addEventListener('input', doi);
  f.addEventListener('change', doi);
  $('[data-bo-doi]', f).addEventListener('click', () => { f.replaceWith(dungPhan(n)); chon(n.id); $('#dau-muc h1').focus({ preventScroll: true }); });
  khiGui(f, async () => {
    const moi = n.doc(f);
    if (n.truoc && !await n.truoc(moi, phu, f, cd)) return;
    try { Object.assign(cd, (await goi('PATCH', '/api/qt/cai-dat', moi)).caiDat); } catch (e) { if (e.cacLoi) n.chiO?.(f, e.cacLoi); throw e; }
    n.sau?.(f, cd);
    muc.dau = JSON.stringify(n.doc(f));
    veTom();
    bao(`Đã lưu ${thuongDau(n.ten)}.`);
    setTimeout(doi); // khung gửi biểu mẫu mở lại nút Lưu khi xong việc, nên chờ nó xong mới khoá
  });
  return f;
}
const veTom = () => { for (const n of CAC_PHAN) $(`[data-tom="${n.id}"]`, khung.o).textContent = n.tom?.(khung.cd, khung.phu) ?? ''; };
/** Hiện một phần. Điện thoại chưa chọn phần nào thì chỉ thấy danh sách, còn màn rộng thì mở sẵn Giờ bán. */
function chon(id) {
  khung.o.dataset.dang = id;
  const dang = id || CAC_PHAN[0].id;
  for (const { n, f } of khung.phan.values()) f.hidden = n.id !== dang;
  for (const a of $$('nav a', khung.o)) if (a.dataset.phan === dang) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
}
/** Đầu trang và dải báo tạm ngừng. Màn rộng thì tiêu đề là Cài đặt vì tên phần đã sáng ở cột trái; điện thoại thì tiêu đề là tên phần, trên nó là lối quay lại. */
function veDau(c, phan) {
  const { cd, phu, o } = khung;
  const ten = CAC_PHAN.find((n) => n.id === phan)?.ten;
  document.title = `${ten ?? 'Cài đặt'}, Quản trị Khay Xanh`;
  const h1 = $('#dau-muc h1');
  if (!$('#dau-muc .cd-ve')) h1.insertAdjacentHTML('beforebegin', '<a class="lk cd-ve" href="#/cai-dat">Cài đặt</a>');
  $('#dau-muc .cd-ve').hidden = !ten;
  h1.innerHTML = ten ? `<span class="cd-goc">Cài đặt</span> <span class="cd-ten">${ten}</span>` : 'Cài đặt';
  // Có hai kiểu thôi nhận đơn: hết hôm nay thì mai web tự mở lại, còn tạm ngừng thì tới khi có người bấm mở
  const homNay = cd.dongNgay === maNgay(phu.luc);
  const dang = cd.tamNgung || homNay;
  const cho = c.dau('', !dang && (!phan || phan === gioBan.id) ? '<button type="button" class="nut nut-vien" data-ngung>Thôi nhận đơn</button>' : '');
  const bang = o.previousElementSibling;
  bang.hidden = !dang;
  $('p', bang).textContent = cd.tamNgung ? 'Đang tạm ngừng nhận đơn. Khách chưa đặt được cho tới khi bạn mở lại.' : 'Hôm nay thôi nhận đơn. Mai web tự mở lại.';
  const doi = (nut, viec, chu) => lam(nut, async () => { await viec(); bao(chu); if (c.con()) veDau(c, phan); });
  const nghi = async (co) => { cd.dongNgay = (await goi('PUT', '/api/nv/nghi-hom-nay', { nghi: co })).dongNgay; };
  const ngung = async (co) => { cd.tamNgung = (await goi('PATCH', '/api/qt/cai-dat', { tamNgung: co })).caiDat.tamNgung; };
  const nut = $('[data-ngung]', cho);
  if (nut) nut.onclick = async () => {
    const chon = await hoiNgung();
    if (chon) doi(nut, () => (chon === 'nay' ? nghi(true) : ngung(true)), chon === 'nay' ? 'Hôm nay thôi nhận đơn, mai web tự mở lại' : 'Đã tạm ngừng nhận đơn');
  };
  const mo = $('button', bang);
  mo.onclick = () => doi(mo, async () => { if (cd.tamNgung) await ngung(false); if (cd.dongNgay) await nghi(false); }, 'Đã nhận đơn trở lại');
}

export async function ve(o, c) {
  const phan = CAC_PHAN.some((n) => n.id === c.tim.get('phan')) ? c.tim.get('phan') : '';
  // Chỉ chuyển phần thì không vẽ lại, để chỗ đang sửa dở ở phần khác còn nguyên
  const cu = khung && o.contains(khung.o);
  if (!cu) {
    const [{ caiDat: cd, coGuiThu }, td, { luc }] = await Promise.all([goi('GET', '/api/qt/cai-dat'), goi('GET', '/api/qt/thuc-don'), goi('GET', '/api/khoi-dau')]);
    if (!c.con()) return;
    o.innerHTML = `<div class="cd-ngung" role="status" hidden><p class="tt dang_lam"></p><button type="button" class="nut nut-vien">Nhận đơn lại</button></div>
      <div class="cd"><nav aria-label="Các phần cài đặt"><ul>${CAC_PHAN.map((n) => `<li><a href="#/cai-dat?phan=${n.id}" data-phan="${n.id}">${n.ten}<i class="tt moi" data-chua="${n.id}" hidden><span class="an-chu">chưa lưu</span></i><span class="cd-tom" data-tom="${n.id}"></span></a></li>`).join('')}</ul></nav><div class="cd-than"></div></div>`;
    khung = { o: $('.cd', o), cd, phu: { td, luc, coGuiThu }, phan: new Map() };
    $('.cd-than', o).append(...CAC_PHAN.map(dungPhan));
    veTom();
  }
  chon(phan);
  veDau(c, phan);
  if (cu) {
    scrollTo(0, 0);
    if (phan) $('#dau-muc h1').focus({ preventScroll: true });
  }
  await khung.phan.get(phan)?.n.mo?.(khung.phan.get(phan).f, c);
}
