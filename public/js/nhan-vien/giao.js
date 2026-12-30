// Màn Giao cơm: phiếu mình đang mang, khách ra quầy lấy, phiếu chờ gom theo giờ và nơi nhận, phiếu người khác mang, phiếu mình đã giao.
import { $, hienLoi, moHop } from '../chung/noi-bo.js';
import { hoaDau, ngayNgan, sach, tien, TRANG_THAI } from '../chung/chu.js';
import { hopLyDo, nhan, va } from './khung.js';
import { chuyenMot, cuaToi, luc, truoc, tt } from './kho.js';
import { conLau, dauGio, demKhay, demTien, goiBuoi, goiDien, hopPhieu, noiCua, tachNoi, theoGio, thuong } from './phieu.js';

const hinh = (duong) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${duong}</svg>`;
const H_XUONG = hinh('<path d="M12 5v14M6 13l6 6 6-6"/>');
const H_TIM = hinh('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>');

export const KHUNG = `<div class="giao"><div class="giao-chinh" id="giao-ds"></div><section class="ca" id="ca" aria-label="Phiếu tôi đã giao"></section></div>`;

/** "Sảnh nhà N01", "Ký túc xá, tầng 3 nhà N02" thành N01, N02. Sân bóng, quảng trường không thuộc nhà nào thì để cuối. */
const nhaCua = (d) => /nhà\s+(\p{L}*\d+)/iu.exec(tachNoi(d)[0])?.[1] ?? '\uffff';
const soChu = (a, b) => a.localeCompare(b, 'vi', { numeric: true });
/** Xong một nhà mới sang nhà khác, trong một nhà thì sảnh trước phòng sau. */
const xepNoi = (a, b) => soChu(nhaCua(a), nhaCua(b)) || (b.kieu === 'sanh') - (a.kieu === 'sanh') || soChu(a.noi, b.noi) || a.so - b.so;

// ---------- Trong phiếu có gì ----------
const dsLy = (d) => d.dong.filter((g) => g.loai === 'nuoc');
const dsKhay = (d) => d.dong.filter((g) => g.loai !== 'nuoc');
/** Một dòng để nhặt đúng đồ ở quầy: "1 khay, 1 trà Thái, 2 trà đá". Cách pha thì xem trong chi tiết. */
function doGon(d) {
  const ly = new Map();
  for (const g of dsLy(d)) ly.set(g.tenGon, (ly.get(g.tenGon) ?? 0) + g.sl);
  return sach([d.soKhay && `${d.soKhay}\u00a0khay`, ...[...ly].map(([ten, sl]) => `${sl}\u00a0${thuong(ten)}`)].filter(Boolean).join(', ')); // số đứng cuối dòng, tên rơi xuống dòng dưới thì dễ đọc nhầm
}
const dongLy = (g) => `<li><b>${g.sl} ${sach(thuong(g.tenGon))}</b>${g.tuyChu ? `, ${sach(thuong(g.tuyChu))}` : ''}</li>`;
/** Mỗi thứ phải đưa một dòng: mấy khay, khay của ai, rồi từng loại nước kèm cách pha. */
function doMang(d) {
  const cua = dsKhay(d).map((g) => g.cua).filter(Boolean);
  const cuaAi = cua.length ? `${cua.length < d.soKhay ? ', có khay' : ''} của ${sach(cua.join(', '))}` : '';
  return `<ul class="do-mang">${d.soKhay ? `<li><b>${d.soKhay} khay</b>${cuaAi}</li>` : ''}${dsLy(d).map(dongLy).join('')}</ul>`;
}

// ---------- Vẽ ----------
function veMang(d) {
  const [noi, phong] = tachNoi(d);
  const [chu, gap] = conLau(d.me);
  return `<article class="mang" data-moc aria-label="Phiếu số ${d.so}"><div class="giay">
    <p class="mang-dau"><span class="mang-so">Phiếu <b>${d.so}</b></span><span>Trước ${d.me.den}${gap && chu.startsWith('Đã') ? '<b class="tre">, đã quá giờ</b>' : ''}</span></p>
    <h3 class="mang-noi ${(phong || noi).length > 15 ? 'noi-dai' : ''}">${phong ? `<span>${sach(noi)}</span> ${sach(phong)}` : sach(noi)}</h3>
    <div class="mang-ai"><p><b>${sach(d.ten)}</b></p>${goiDien(d)}</div>
    ${doMang(d)}
    ${d.ghiChu ? `<p class="ph-nhan"><span class="an-chu">Lời nhắn: </span>${sach(d.ghiChu)}</p>` : ''}
    <div class="mang-chot"><p>Thu <b>${tien(d.tong)}</b></p><button type="button" class="nut nut-to" data-viec="da-giao" data-id="${d.id}" aria-label="Đã giao phiếu số ${d.so}">Đã giao</button></div>
    <div class="mang-phu"><button type="button" class="lk mo-ct" data-viec="xem-phieu" data-id="${d.id}" aria-label="Xem từng món của phiếu số ${d.so}">Xem từng món</button>${tt.buoi.nganHang ? `<button type="button" class="lk" data-viec="ma-ck" data-id="${d.id}" aria-label="Mã chuyển khoản phiếu số ${d.so}">Mã chuyển khoản</button>` : ''}<button type="button" class="lk" data-viec="khong-giao" data-id="${d.id}" aria-label="Không giao được phiếu số ${d.so}">Không giao được</button></div>
  </div></article>`;
}

/** Một phiếu gọn trên một hàng. Chạm đâu trong hàng cũng mở chi tiết, trừ nút việc ở bên phải. */
const veHang = (d, dau, nut = '', cuoi = `<b class="hang-tien">${tien(d.tong)}</b>`) => `<li><span class="so">${d.so}</span><div class="hang-chu">${dau}
    <button type="button" class="mo-ct" data-viec="xem-phieu" data-id="${d.id}"><span class="an-chu">Xem phiếu số ${d.so}: </span>${doGon(d)}</button>${cuoi}${d.ghiChu ? `<i>${sach(d.ghiChu)}</i>` : ''}</div>${nut}</li>`;

function veCum(ds) {
  const [noi] = tachNoi(ds[0]);
  const mot = ds.length === 1;
  const hang = (d) => {
    const [, phong] = tachNoi(d);
    return veHang(d, `<b>${sach(phong || d.ten)}</b>${phong ? `<span>${sach(d.ten)}</span>` : ''}`, `<button type="button" class="nut ${mot ? '' : 'nut-vien'}" data-viec="nhan" data-ids="${d.id}" data-id="${d.id}" aria-label="Nhận giao phiếu số ${d.so}">Nhận</button>`);
  };
  return `<section class="cum" data-moc aria-label="${sach(noi)}"><div class="cum-dau"><h3>${sach(noi)}</h3>${mot ? '' : `<p>${ds.length} phiếu, ${demKhay(ds) ? `${demKhay(ds)} khay, ` : ''}thu ${tien(demTien(ds))}</p>`}</div>
    <ul class="hang-ds">${ds.map(hang).join('')}</ul>${mot ? '' : `<button type="button" class="nut" data-viec="nhan" data-ids="${ds.map((d) => d.id).join(' ')}" data-id="cum">Nhận giao cả ${ds.length} phiếu</button>`}</section>`;
}

// ---------- Khách tự ra quầy lấy: đưa hộp ngay tại chỗ, không ai phải mang đi ----------
const TIM_TU = 7; // ít phiếu hơn thì liếc là thấy, khỏi bày ô tìm
let tim = '';
const khopSo = (d) => String(d.so).startsWith(tim);
const veTaiQuay = (d) => veHang(d, `<b>${sach(d.ten)}</b>`, `<button type="button" class="nut" data-viec="da-giao" data-id="${d.id}" aria-label="Đưa cơm phiếu số ${d.so}">Đưa cơm</button>`);
/** Số khách đọc không nằm ở quầy thì nói luôn phiếu đó đang ở đâu, khỏi phải đi hỏi bếp. */
function khongThay() {
  const d = tt.buoi.don.find((x) => String(x.so) === tim);
  if (!d) return `Không có phiếu số ${tim} ${goiBuoi(tt.buoi)}.`;
  if (d.kieu !== 'quay') return `Phiếu số ${tim} không lấy ở quầy mà giao tới ${sach(d.noi)}.`;
  return `Phiếu số ${tim} ${{ moi: 'bếp chưa làm', dang_lam: 'bếp đang đóng hộp', xong: 'đã đưa cho khách rồi', khong_nhan: 'đã ghi là khách không lấy', huy: 'đã huỷ' }[d.trangThai] ?? 'đang giao'}.`;
}
function veQuay(quay) {
  if (quay.length < TIM_TU && document.activeElement?.id !== 'tim-quay') tim = '';
  const thay = quay.filter(khopSo);
  return ['quay-ds', '<section class="cum quay" aria-label="Khách ra quầy lấy"></section>', [
    ...(quay.length >= TIM_TU || tim ? [['tim', `<label class="quay-tim">${H_TIM}<input type="search" id="tim-quay" inputmode="numeric" maxlength="4" autocomplete="off" enterkeyhint="go" placeholder="Gõ số phiếu khách đọc" aria-label="Tìm theo số phiếu"></label>`]] : []),
    thay.length ? ['ds', `<ul class="hang-ds">${thay.map(veTaiQuay).join('')}</ul>`] : ['khong', `<p class="quay-khong" role="status">${khongThay()}</p>`],
    ...(thay.length < quay.length ? [['het', `<button type="button" class="lk" data-viec="bo-tim">Xem cả ${quay.length} phiếu</button>`]] : []),
  ]];
}
const oGiao = () => $('#than > [data-man="giao"]');
document.addEventListener('input', (e) => { if (e.target.id === 'tim-quay') { tim = e.target.value.replace(/\D/g, '').replace(/^0+/, ''); ve(oGiao()); } });
document.addEventListener('keydown', (e) => {
  if (e.target.id !== 'tim-quay' || e.key !== 'Enter' || !tim) return;
  e.preventDefault(); // không thì phím này bấm luôn nút Đóng của hộp vừa mở
  const thay = tt.buoi.don.filter((d) => d.kieu === 'quay' && d.trangThai === 'cho_giao' && khopSo(d));
  const d = thay.find((x) => String(x.so) === tim) ?? (thay.length === 1 ? thay[0] : null);
  if (d) hopXem(d); // xem đúng khách, đúng món rồi mới bấm Đưa cơm
});
/** Đưa xong thì xoá số vừa gõ để gõ ngay số của khách kế tiếp. */
function xoaTim() { tim = ''; const o = $('#tim-quay'); if (o) o.value = ''; }
addEventListener('hashchange', xoaTim); // sang màn khác, buổi khác rồi quay lại mà còn số cũ thì tưởng mất phiếu

export function ve(o) {
  const { don } = tt.buoi;
  const mang = don.filter((d) => d.trangThai === 'dang_giao' && cuaToi(d));
  const choHet = don.filter((d) => d.trangThai === 'cho_giao');
  const quay = choHet.filter((d) => d.kieu === 'quay').sort((a, b) => a.so - b.so);
  const cho = choHet.filter((d) => d.kieu !== 'quay');
  const khac = don.filter((d) => d.trangThai === 'dang_giao' && !cuaToi(d));
  const bep = don.filter((d) => d.trangThai === 'moi' || d.trangThai === 'dang_lam').length;

  const ds = [];
  const muc = (khoa, ten, phu) => { ds.push([khoa, `<div class="muc" data-moc><h2 tabindex="-1" id="muc-${khoa}">${ten}</h2><p>${phu}</p></div>`]); };

  // Phiếu mới đóng xong nằm tận dưới, không báo ở đầu màn thì dễ đi rồi mà bỏ sót một hộp
  if (cho.length && (mang.length || quay.length > 2)) ds.push(['toi-cho', `<button type="button" class="toi-cho" data-viec="toi-cho"><span>Còn <b>${cho.length} phiếu</b> chờ mang đi</span>${H_XUONG}</button>`]);
  if (mang.length) {
    muc('mang', 'Đang mang', `${mang.length} phiếu<span>, sẽ thu ${tien(demTien(mang))}</span>`);
    for (const g of theoGio(mang)) for (const d of g.ds.sort(xepNoi)) ds.push([`m${d.id}`, veMang(d)]);
  }
  if (quay.length) {
    muc('quay', 'Khách ra quầy lấy', `${quay.length} phiếu`);
    ds.push(veQuay(quay));
  }
  if (cho.length) {
    muc('cho', 'Chờ mang đi', `${cho.length} phiếu`);
    for (const g of theoGio(cho)) {
      ds.push([`g${g.k}`, dauGio(g, '')]);
      const cum = new Map();
      for (const d of g.ds) cum.set(d.diemId, [...(cum.get(d.diemId) ?? []), d]);
      ds.push([`cum-${g.k}`, '<div class="cum-ds"></div>', [...cum].sort(([, a], [, b]) => xepNoi(a[0], b[0])).map(([k, c]) => [k, veCum(c.sort(xepNoi))])]);
    }
  } else if (!mang.length && !quay.length) ds.push(['rong', veRong(bep, khac.length)]);
  if (khac.length) {
    ds.push(['khac', '<div class="muc" data-moc><h2>Người khác đang giao</h2></div>']);
    ds.push(['khac-ds', `<ul class="hang-ds khac">${khac.map((d) => veHang({ ...d, ghiChu: '' }, `<b>${sach(d.noi)}</b>`, '', `<span>${sach(d.nguoiGiao?.ten ?? 'Chưa rõ ai')} đang mang</span>`)).join('')}</ul>`]);
  }
  va($('#giao-ds', o), ds);
  veDaGiao($('#ca', o));
}

function veRong(bep, khac) {
  const { buoi } = tt;
  const daGiao = buoi.don.some((d) => d.trangThai === 'xong' || d.trangThai === 'khong_nhan');
  const [dau, chu] = bep ? ['Chưa có phiếu nào chờ giao', `Bếp còn ${bep} phiếu, đóng xong phiếu nào thì phiếu đó hiện ở đây.`]
    : daGiao && !khac ? [`${hoaDau(goiBuoi(buoi))} đã giao xong hết phiếu`, '']
      : truoc(buoi.ma, buoi.buoiLam) ? ['Buổi này không còn phiếu nào phải giao', '']
        : ['Chưa có phiếu nào chờ giao', 'Bếp đóng xong phiếu nào thì phiếu đó hiện ở đây.'];
  return `<div class="rong"><h2>${dau}</h2>${chu && `<p>${chu}</p>`}</div>`;
}

/** Phiếu mình đã giao trong buổi, vừa giao nằm trên cùng để bấm nhầm là thấy ngay mà gỡ. */
function veDaGiao(o) {
  const { buoi } = tt;
  const xong = buoi.don.filter((d) => cuaToi(d) && ['xong', 'khong_nhan'].includes(d.trangThai)).sort((a, b) => b.suaLuc - a.suaLuc);
  va(o, [
    ['dau', `<h2>Tôi đã giao ${goiBuoi(buoi)}</h2>`],
    ...(xong.length ? [['ds', `<ul class="hang-ds">${xong.map((d) => `<li><button type="button" class="ca-hang" data-viec="xem-phieu" data-id="${d.id}"><span class="so">${d.so}</span><span class="hang-chu"><span><b>${sach(d.ten)}</b>${d.trangThai === 'xong' ? `<b>${tien(d.tong)}</b>` : ''}</span><span><span>${sach(noiCua(d))}</span>${d.trangThai === 'xong' ? '' : `<span>${TRANG_THAI.khong_nhan}</span>`}</span></span></button>${goDuoc(d) ? `<button type="button" class="lk ca-go" data-viec="go" data-id="${d.id}" aria-label="Hoàn tác phiếu số ${d.so}">Hoàn tác</button>` : ''}</li>`).join('')}</ul>`]] : []),
    ['nhac', `<p class="nhac">${xong.length ? 'Bấm nhầm thì Hoàn tác được trong 2 phút. Để lâu hơn thì nhờ quản trị sửa.' : 'Giao xong phiếu nào thì phiếu đó hiện ở đây.'}</p>`],
  ]);
}

// ---------- Gỡ lần bấm nhầm ----------
const baoLoi = (e) => { if (e.trangThai === undefined) hienLoi(null, e); else nhan(e.message, { loi: true }); };
const HAN_GO = 115000; // máy chủ cho hai phút, bớt lại vài giây cho kịp bấm
const goDuoc = (d) => cuaToi(d) && ['xong', 'khong_nhan'].includes(d.trangThai) && luc() - d.suaLuc < HAN_GO;
async function go(d) {
  const quay = d.kieu === 'quay';
  try {
    if (!await chuyenMot(d, quay ? 'cho_giao' : 'dang_giao')) return;
    nhan(quay ? `Đã gỡ, phiếu số ${d.so} vẫn chờ khách ở quầy.` : `Đã gỡ, phiếu số ${d.so} vẫn đang ở chỗ bạn.`, { ve: d.id });
  } catch (e) {
    if (e.ma === 'sai-buoc') nhan(`Phiếu số ${d.so} đã quá 2 phút nên không gỡ được nữa. Nhờ quản trị sửa giúp.`, { loi: true }); else baoLoi(e);
  }
}
const nhanGo = (chu, d) => nhan(chu, { nut: 'Hoàn tác', ve: d.id, viec: () => go(d) });

// ---------- Giao xong ----------
const buoiKhac = (d) => (d.ngay === tt.buoi.ngay && d.ca === tt.buoi.ca && tt.buoi.ma === tt.buoi.buoiLam ? '' : ` ${goiBuoi(d)}`); // đang làm đúng buổi này thì khỏi nhắc lại tên buổi
/** Bấm một cái là xong. Lỡ tay thì có Hoàn tác ở dòng báo và ở danh sách phiếu đã giao. */
async function giaoXong(d) {
  const kq = await chuyenMot(d, 'xong');
  if (!kq) return;
  if (d.kieu === 'quay') xoaTim();
  nhanGo(`${d.kieu === 'quay' ? 'Đã đưa' : 'Đã giao'} phiếu số ${d.so}, thu ${tien(d.tong)}.`, kq);
}
/** Mã VietQR cho khách muốn chuyển khoản. Chỉ có khi quản trị đã điền số tài khoản trong Cài đặt. */
function hopMa(d) {
  const n = tt.buoi.nganHang;
  // Số phiếu đếm lại ở mỗi buổi nên phải kèm buổi. Ngân hàng chỉ nhận chữ không dấu, dài quá 25 chữ thì có nơi cắt bớt
  const noiDung = `KX phieu ${d.so} ${d.ca} ${ngayNgan(d.ngay).replace('/', '-')}`;
  const h = moHop(`Mã chuyển khoản phiếu số ${d.so}${buoiKhac(d)}`, `<div class="qr"><img class="ma-qr" alt="Mã VietQR để khách quét" width="300" height="300" src="${sach(`https://img.vietqr.io/image/${encodeURIComponent(n.ma)}-${encodeURIComponent(n.soTaiKhoan)}-qr_only.png?amount=${d.tong}&addInfo=${encodeURIComponent(noiDung)}&accountName=${encodeURIComponent(n.chuTaiKhoan)}`)}">
      <p class="qr-hong" hidden>Chưa tải được mã, nhờ khách nhập tay.</p></div>
    <div><p class="thu-tien">Khách chuyển <b>${tien(d.tong)}</b></p>
      <dl class="ct"><div><dt>Ngân hàng</dt><dd>${sach(n.ma)}</dd></div><div><dt>Số tài khoản</dt><dd>${sach(n.soTaiKhoan)}</dd></div><div><dt>Chủ tài khoản</dt><dd>${sach(n.chuTaiKhoan)}</dd></div><div><dt>Nội dung</dt><dd class="qr-noi">${sach(noiDung)}</dd></div></dl></div>`, 'hop-nho hop-day hop-qr');
  const ma = $('.ma-qr', h);
  ma.addEventListener('error', () => { ma.hidden = true; $('.qr-hong', h).hidden = false; });
}

// ---------- Không giao được ----------
const hopKhongNhan = (d) => {
  const quay = d.kieu === 'quay';
  const viec = quay ? 'lấy' : 'nhận';
  hopLyDo(`Khách không ${viec}`, `Phiếu số ${d.so}${buoiKhac(d)}, ${d.ten}, ${quay ? `hẹn ra lấy ${d.me.tu} đến ${d.me.den}` : d.noi}. Người đặt sẽ thấy lý do này.`,
    [quay ? 'Hết giờ mà khách không ra lấy' : 'Tới nơi không thấy khách', 'Gọi ba lần không nghe máy', 'Khách nói không lấy nữa'], `Ghi là không ${viec}`, async (lyDo) => {
      const kq = await chuyenMot(d, 'khong_nhan', { lyDo });
      if (kq) nhanGo(`Đã ghi phiếu số ${d.so} khách không ${viec}.`, kq);
    });
};
/** Nút việc trong hộp bấm xong thì hộp đóng luôn. */
const dongKhiBam = (h) => { h.addEventListener('click', (e) => { if (e.target.closest('[data-viec]')) h.close(); }); };
const hopKhongGiao = (d) => dongKhiBam(moHop('Không giao được', `<p>Phiếu số ${d.so}, ${sach(d.ten)}, ${sach(d.noi)}</p><div class="hai-loi">
    <button type="button" data-viec="de-lai" data-id="${d.id}"><b>Để lại quầy</b>Khách hẹn lát nữa hoặc bạn chưa đi được. Phiếu về mục Chờ mang đi, ai rảnh thì nhận giao lại.</button>
    <button type="button" data-viec="khong-nhan" data-id="${d.id}"><b>Khách không nhận</b>Gọi không được hoặc khách không lấy nữa. Bạn ghi lý do, phiếu này không thu tiền.</button></div>`, 'hop-nho hop-day'));

/** Chi tiết mở từ màn giao: thay các nút của bếp bằng đúng việc người giao cần làm với phiếu đó. */
function hopXem(d) {
  const nut = (viec, chu, lop = '') => `<button type="button" class="nut ${lop}" data-viec="${viec}" data-id="${d.id}" data-ids="${d.id}">${chu}</button>`;
  const ma = tt.buoi.nganHang ? nut('ma-ck', 'Mã chuyển khoản', 'nut-vien') : '';
  const viec = d.trangThai === 'cho_giao' ? (d.kieu === 'quay' ? nut('da-giao', 'Đưa cơm') + ma + nut('khong-nhan', 'Khách không lấy', 'nut-vien') : nut('nhan', 'Nhận giao'))
    : d.trangThai === 'dang_giao' && cuaToi(d) ? nut('da-giao', 'Đã giao') + nut('khong-giao', 'Không giao được', 'nut-vien') : goDuoc(d) ? nut('go', 'Hoàn tác', 'nut-vien') : '';
  const h = hopPhieu(d);
  $('.hang-nut', h)?.remove();
  $('.ct', h).before($('.ct-mon', h)); // nơi nhận và tên đã ghi ngoài phiếu, mở ra là để xem món
  if (d.kieu === 'quay' && d.trangThai === 'cho_giao') $('.tt', h).textContent = 'Chờ khách lấy';
  if (viec) $('.hop-than', h).insertAdjacentHTML('beforeend', `<div class="hang-nut">${viec}</div>`);
  dongKhiBam(h);
}

const toi = (o) => o.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
/** Việc của các nút riêng màn này, trang.js gộp vào bảng việc chung. */
export const VIEC = {
  'xem-phieu': (nut, d) => { if (d) hopXem(d); },
  'da-giao': (nut, d) => giaoXong(d),
  'ma-ck': (nut, d) => hopMa(d),
  'khong-giao': (nut, d) => hopKhongGiao(d),
  'khong-nhan': (nut, d) => { hopKhongNhan(d); },
  go: (nut, d) => go(d),
  async 'de-lai'(nut, d) {
    const kq = await chuyenMot(d, 'cho_giao');
    if (kq) nhan(`Phiếu số ${d.so} đã về mục Chờ mang đi.`, { nut: 'Hoàn tác', ve: d.id, viec: () => chuyenMot(kq, 'dang_giao').then((lai) => { if (lai) nhan(`Bạn lại đang mang phiếu số ${d.so}.`); }).catch(baoLoi) });
  },
  'bo-tim'() { xoaTim(); ve(oGiao()); $('#muc-quay').focus({ preventScroll: true }); },
  'toi-cho': () => { toi($('#muc-cho')); $('#muc-cho').focus({ preventScroll: true }); },
};
