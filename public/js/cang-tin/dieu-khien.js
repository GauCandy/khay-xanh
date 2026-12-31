// Phần chạy chung của trang đặt cơm: chuyển trang theo địa chỉ, đồng hồ chốt đơn, chọn món, gửi đơn. Không vẽ gì ở đây.
// Máy tính (ung-dung.js) và điện thoại (../dien-thoai/trang.js) là hai giao diện riêng, mỗi bên tự vẽ rồi gọi chay() với các hàm vẽ của mình.
// Địa chỉ: #/ thực đơn, #/dat điền nơi nhận, #/don các đơn, #/don/<id> một đơn, #/dang-nhap, #/dang-ky, #/bo-sung, #/doi-mat-khau, #/tai-khoan.
// Hai trang HTML phải cùng có các mã: tieu-de, suat, form-dat, bao, doc-len, to-khay, doc-to, v-thuc-don, v-dat, v-vao, v-don.
import { goi } from '../chung/goi.js';
import { docBuoi, gio, maBuoi, maNgay, TEN_CA } from '../chung/chu.js';
import { CHO_KHACH, CHOT_DON, MAT_MANG, TAM_NGUNG, TOI, TOI_DA_COM, TOI_DA_KHAY, TOI_DA_NUOC, bayGio, buoiDaChon, chonBuoi, daTaiLau, datToi, hen, khiMang, khiTai, taiLai } from './du-lieu.js';
import {
  MON, monCua, layKho, khiDoi, luuThongTin, chonKieu, layDiem, dienTheo, tien, sach, hoaDau, tinhTien, vuongMon, vuongKhay, vuongPhieu, boMonVuong, layMuc, layKhay, conChon, soLuong, soLy, lyCuoi, xemKhay,
  chupPhieu, traPhieu, khayThieu, khayTrong, haMuc, layLyDoi, layComBot, layNoiMat, nghiNay, layLaiDon, chonNoi, hetLuot, buoiDatDuoc, buoiKhac, themMon, botMon, boLy, chonMuc, moKhay, themKhay, layGoiY, boKhay, donKhayTrong, dongPhieu, cacDiem, layKieu, buoiLuc, cacBuoiLuc, tenBuoi, ngayDu, vuongDat, khachMoi, kiemPhieu, quenNguoi, donGui, khopDon, danhDauGui, doiKhoa, donPhieu,
} from './kho.js';
import { bay, mieng, taiSanMieng } from './khay-mon.js';
import { moHopLy } from './hop-ly.js';
import { trangTri } from './quang-cao.js';
import { chupKhay, moDau, naySo, sangTrang, vangRa, vuaLay, xepKhay } from './chuyen-dong.js';
import { $, bao, baoSauKhiChuyen, canCuonQuay, daChuyen, dangHien, doc, doiChoBao, hienLoi, hoi, khoaCua, moQuay, tatBao, toiOLoi, veLai } from './manh.js';
import { TRANG_VAO, canQua, capNhatTaiKhoan, dangXuat, laySau, nhoSau, veTrangVao, xuLyPhien } from './tai-khoan.js';
import { VIEC_DON, khiDonDoi, layDs, nhanDon, taiDon, tim } from './don.js';

/** Tình trạng lúc này, hai giao diện chỉ đọc. trang: { ten, so }. buoi: buổi đang chọn món. vuaDat: id đơn vừa đặt xong. dangGui: đang chờ máy chủ nhận đơn. suaDon: từ trang đặt quay ra để sửa khay. */
export const S = { trang: null, buoi: buoiLuc(), vuaDat: 0, dangGui: false, suaDon: false };
/** Có nơi nào chọn được khi chưa đăng nhập không. */
const cacDiemChon = () => !layKho().kieuId || cacDiem(layKieu()).some((d) => !d.vuong);
/** Chữ trên nút đặt và tên trang đặt: phiếu chỉ có nước thì nói nước. */
export const tenDat = () => { const dong = dongPhieu(); return dong.length && !dong.some((d) => d.khay) ? 'Đặt nước' : 'Đặt cơm'; };
let man; // các hàm vẽ của giao diện đang mở, xem chay()
const buoiPhieu = layKho().buoi; // phiếu để lại trong máy là chọn cho buổi nào, đọc trước khi có gì ghi đè

let buoiDaThay = ''; // mã buổi ghi trên phiếu lúc người đặt mở trang đặt
let loiDat = null; // vì sao lần bấm Đặt cơm vừa rồi chưa được: { chu, nut: { ten, viec }, lai: chữ mới trên nút đặt }
let tongThay = null; // tổng tiền đang ghi trên phiếu ở trang đặt
let giaVuaDoi = false; // trang vừa tự lấy giá mới mà người đặt chưa được báo

// ---------- Câu chữ ----------
export const chuaDu = (khay) => { const { man: m, rau } = conChon(khay); return m + rau > 0; };
/** "Còn chọn được 1 món mặn, 1 rau" */
export function chuCon(khay = layKhay()) {
  const { man: m, rau } = conChon(khay);
  const con = [m && `${m}\u00a0món\u00a0mặn`, rau && `${rau}\u00a0rau`].filter(Boolean).join(', ');
  return con ? `Còn chọn được ${con}` : 'Khay đủ món rồi';
}
function chuConLai(phut) {
  const h = Math.floor(phut / 60);
  const m = phut % 60;
  return [h && `${h} giờ`, m && `${m} phút`].filter(Boolean).join(' ');
}
const IT_SUAT = 20; // còn chừng này suất trở xuống thì nói ra
const NGHI_NAY = 'Hôm nay căng tin nghỉ nhận đơn.';
/** Vì sao không đặt được cho buổi b nữa. */
const viSaoThoi = (b) => (nghiNay(b) ? NGHI_NAY : b.ngay > maNgay(bayGio()) ? `Giờ chưa nhận đơn cho ${tenBuoi(b)}.` : `Đã chốt đơn ${tenBuoi(b)}.`);
/** Có đang nhận đơn không, còn bao lâu, còn bao nhiêu suất. */
export function chuHan(ten = S.trang.ten) {
  if (!S.buoi) return 'Chưa có buổi nào nhận đơn. Bạn quay lại sau nhé.';
  if (TAM_NGUNG) return 'Căng tin đang tạm ngừng nhận đơn trên web.';
  return nghiNay() ? `${NGHI_NAY} Đơn đã đặt vẫn được giao. ${hanBuoi(ten)}` : hanBuoi(ten);
}
function hanBuoi(ten) {
  const { buoi } = S;
  if (buoi.hetGio) return `Đã quá ${CHOT_DON}. Trang đang hỏi căng tin buổi kế tiếp.`;
  const cac = cacBuoiLuc();
  if (!buoi.daLen) { const co = cac.find((b) => b.daLen); return `Căng tin chưa lên món cho ${ngayDu(buoi)}. ${co ? `${hoaDau(tenBuoi(co))} thì có món rồi.` : 'Bạn quay lại sau nhé.'}`; }
  if (buoi.conSuat === 0) return `${hoaDau(ngayDu(buoi))} đã nhận đủ suất.${cac.some((b) => b.conSuat !== 0) ? ' Bạn đặt cho buổi khác nhé.' : ''}`;
  const daChot = !buoi.vuaHetGio ? '' : cac.some((b) => b.homNay) ? `Đã chốt đơn ${TEN_CA[buoi.ca]} nay. ` : 'Hôm nay đã chốt đơn. ';
  const luc = buoi.homNay ? `Đặt trước ${CHOT_DON}, còn ${chuConLai(buoi.conPhut)}.` : ten === 'dat' ? '' : `${daChot}Đang nhận đơn cho ${ngayDu(buoi)}.`;
  const dau = ten === 'dat' ? `Đơn cho ${ngayDu(buoi)}.` : '';
  return [dau, luc, buoi.conSuat !== null && buoi.conSuat <= IT_SUAT && `Chỉ còn ${buoi.conSuat} suất.`].filter(Boolean).join(' ');
}
/** Câu lớn ở trang chủ: buổi hôm nay đang chọn, hôm nay chốt hết rồi thì theo giờ lúc đang xem. Đơn giao buổi nào thì hai nút chọn buổi nói rõ. */
export function cauChao() {
  const nay = S.buoi.homNay ? S.buoi : cacBuoiLuc().find((b) => b.homNay);
  return `${hoaDau(TEN_CA[nay?.ca ?? (gio(bayGio()) < '14:00' ? 'trua' : 'toi')])} nay ăn\u00a0gì?`;
}
/** "sáng" hay "chiều", cho câu nói giờ chốt đơn của một buổi */
export const buoiChot = (b) => tenBuoi(b).replace(TEN_CA[b.ca], b.chotDon < '12:00' ? 'sáng' : 'chiều');
/** Món đã hết còn nằm trong phiếu, dạng HTML, trống nếu không vướng gì. */
export function chuPhaiDoi() {
  const mon = [...new Set(vuongPhieu().map((v) => v.mon))];
  if (!mon.length) return '';
  return `<b>${sach(mon.map((m) => m.ten).join(', '))}</b> ${mon.every((m) => vuongMon(m) === 'Hết') ? 'vừa hết' : 'không bán buổi này'}. Đổi món khác rồi mới đặt được.`;
}
/** Một dòng của phiếu còn vướng gì: món hết hay khay chưa đủ món. Trống nếu đủ. */
export function chuThieu(d) {
  if (!S.buoi) return '';
  if (!d.khay) { const m = MON.get(d.id); return (m && vuongMon(m)) || ''; }
  const v = vuongKhay(d.khay);
  if (v.length) return `${v.map((m) => m.ten).join(', ')}: ${vuongMon(v[0]).toLowerCase()}`;
  return chuaDu(d.khay) ? chuCon(d.khay) : '';
}

/** Trang trước trang này: [địa chỉ, chữ trên nút], hoặc null nếu không lui được. */
export function duongLui() {
  const { ten, so } = S.trang;
  if (ten === 'thuc-don' || (ten === 'doi-mat-khau' && TOI.phaiDoiMatKhau)) return null;
  if (ten === 'don' && so) return ['#/don', 'Xem mọi đơn'];
  if (TRANG_VAO.includes(ten) && ten !== 'tai-khoan' && laySau() === '#/dat') return ['#/dat', `Quay lại ${tenDat().toLowerCase()}`];
  if (ten === 'doi-mat-khau') return ['#/tai-khoan', 'Quay lại tài khoản'];
  return ['#/', 'Quay lại thực đơn'];
}

// ---------- Buổi và đồng hồ ----------
let tuDoi = false; // buổi đổi vì người đặt bấm chọn, không phải vì tới giờ chốt
let vuaDoiLuc = 0; // lúc nút đặt vừa hiện ra hay vừa đổi buổi ngay dưới tay người đặt
export function doiBuoi(ma) {
  buoiDaThay = ma;
  tuDoi = true;
  chonBuoi(ma);
  tuDoi = false;
}
function capNhatGio() {
  const cu = S.buoi;
  const buoi = S.buoi = buoiLuc();
  if (buoi?.ma !== cu?.ma || buoi?.homNay !== cu?.homNay) {
    if (buoi?.ma !== cu?.ma && !tuDoi) {
      if (S.trang.ten === 'dat') vuaDoiLuc = Date.now();
      if (S.trang.ten === 'thuc-don' && buoi && cu) bao(`${viSaoThoi(cu)} Giờ bạn đang chọn món cho ${tenBuoi(buoi)}.`);
    }
    veTatCa();
  } else if (buoi?.conPhut !== cu?.conPhut || buoi?.hetGio !== cu?.hetGio) man.veDau();
}
function tich() {
  if (document.hidden) return;
  capNhatGio();
  const { trang, buoi } = S;
  if (trang.ten === 'thuc-don' && buoi && $('tieu-de').textContent !== cauChao()) man.veDau();
  const gan = ['thuc-don', 'dat'].includes(trang.ten); // bếp vừa báo hết món, vừa nghỉ, hay vừa tắt một nơi nhận thì người đang chọn phải thấy ngay
  if (daTaiLau(buoi?.hetGio || MAT_MANG ? 5000 : gan ? 10000 : 150000)) taiLai();
}

// ---------- Gửi đơn ----------
/** Buổi ghi trên phiếu đã chốt trong lúc người đặt còn điền: phải đồng ý buổi mới rồi mới gửi. */
export const canDongY = () => Boolean(S.buoi && buoiDaThay && S.buoi.ma !== buoiDaThay);
/** Nút đặt cơm lúc này. kieu: 'dat' bấm được, 'khoa' chưa đặt được, 'doi-mon' phải bỏ món hết ra trước. nhan: câu nhắc phía trên, dạng HTML, trống nếu không có. */
export function nutDat() {
  const { buoi } = S;
  const doi = buoi && chuPhaiDoi();
  if (doi) return { kieu: 'doi-mon', nhan: doi, chu: 'Bỏ ra, chọn món khác' };
  const chan = vuongDat();
  if (chan) return { kieu: 'khoa', nhan: `${sach(chan)}${TAM_NGUNG ? '' : ` ${nutBuoiKhac('lk')}`}`, chu: 'Chưa đặt được' };
  if (S.dangGui) return { kieu: 'dat', nhan: '', chu: buoi.hetGio ? 'Đang xem buổi kế tiếp' : 'Đang gửi đơn' };
  if (canDongY()) return { kieu: 'dat', nhan: `${viSaoThoi(docBuoi(buoiDaThay))} Đơn này sẽ giao vào <b>${ngayDu(buoi)}</b>.`, chu: `Đồng ý, đặt cho ${tenBuoi(buoi)}` };
  const ten = CHO_KHACH || (TOI && !TOI.khach) ? tenDat() : `Đăng nhập để ${tenDat().toLowerCase()}`;
  if (!loiDat) return { kieu: 'dat', nhan: '', chu: ten };
  return { kieu: 'dat', nhan: `${sach(loiDat.chu)}${loiDat.nut ? ` <button type="button" class="lk" data-viec="${loiDat.nut.viec}">${sach(loiDat.nut.ten)}</button>` : ''}`, chu: loiDat.lai ?? ten };
}

/** Nút sang buổi khác còn đặt được, trống nếu không còn buổi nào. */
function nutBuoiKhac(lop) {
  const [b] = buoiKhac();
  return b ? `<button type="button" class="${lop}" data-viec="sang-buoi ${b.ma}">Đặt cho ${tenBuoi(b)}</button>` : '';
}
/** Nút thay cho Chọn nơi nhận khi buổi này chưa đặt được: sang buổi khác, không thì xem đơn đã đặt. */
export const nutKhiChan = () => (!TAM_NGUNG && nutBuoiKhac('nut')) || (hetLuot() ? '<a class="nut" href="#/don">Xem đơn đã đặt</a>' : '<button type="button" class="nut" disabled>Chưa đặt được</button>');
/** Buổi chưa lên món thì quầy để trống, không bày những món chưa chắc có. */
export function veChuaLen() {
  const co = cacBuoiLuc().find((b) => b.daLen && b.ma !== S.buoi.ma);
  return `<div class="rong"><p>Chưa có món nào cho ${tenBuoi(S.buoi)}. Căng tin lên món là hiện ở đây ngay, bạn không phải tải lại trang.</p>${co ? `<button type="button" class="nut" data-viec="sang-buoi ${co.ma}">Xem món ${tenBuoi(co)}</button>` : ''}</div>`;
}
/** Đã đủ số đơn cho buổi đang chọn thì nói ngay đầu thực đơn, đừng để chọn món xong mới biết. */
function veHetLuot() {
  const o = $('het-luot');
  o.hidden = !hetLuot() || !S.buoi.daLen;
  veLai(o, o.hidden ? '' : `<p><b>${sach(vuongDat())}</b>${buoiKhac().length ? '' : 'Bạn quay lại đặt cho buổi sau nhé.'}</p><div>${nutBuoiKhac('nut')}<a class="lk" href="#/don">Xem đơn đã đặt</a></div>`);
}

function vePhieu() {
  tongThay = S.trang.ten === 'dat' && dongPhieu().length ? tinhTien().tong : null;
  man.vePhieu();
}
const chuDoiGia = () => `Giá vừa đổi, tổng tiền giờ là ${tien(tinhTien().tong)}. Xem lại phiếu rồi bấm ${tenDat()} lần nữa.`;
const toiLoi = (f) => { man.moLoi?.(f); toiOLoi(f); };
/** Khách đặt lần đầu ở máy này: gửi email để có chỗ giữ đơn, rồi mới gửi đơn. */
async function gapKhach() {
  try {
    const { toi } = await hen(goi('POST', '/api/khach', { email: layKho().email }), 20000);
    datToi(toi);
    luuThongTin({ cua: 0 }); // phiên cũ vừa mất thì những gì đang điền vẫn là của người này
    dienTheo(toi);
  } catch (e) { e.chuaGui = true; throw e; }
}

async function datDon() {
  if (S.dangGui || Date.now() - vuaDoiLuc < 900) return; // bấm đúp nút Chọn nơi nhận thì cú sau rơi trúng nút này: bỏ qua, để người đặt kịp thấy trang
  if ((!TOI || TOI.khach) && !CHO_KHACH) {
    // Chưa chọn nơi nhận thì báo ngay, đừng để đăng nhập xong mới biết còn thiếu
    const loi = kiemPhieu();
    const thieu = ['diem', 'phong', 'me'].filter((k) => loi[k] && !(k === 'diem' && !cacDiemChon()));
    if (thieu.length) { for (const k of ['diem', 'phong', 'me']) hienLoi($('form-dat'), k, loi[k] ?? ''); toiLoi($('form-dat')); return; }
    luuThongTin({ diemId: layDiem()?.id ?? '' }); // nơi đang hiện là nơi họ đã đồng ý, đăng nhập xong không đổi sang chỗ quen
    nhoSau('#/dat');
    location.hash = '#/dang-nhap';
    return;
  }
  if (canQua()) { nhoSau('#/dat'); location.hash = canQua(); return; }
  capNhatGio();
  if (S.buoi?.hetGio) { // vừa qua giờ chốt: lấy buổi kế tiếp, chữ trên nút đổi để người đặt đồng ý
    S.dangGui = true;
    vePhieu();
    const duoc = await taiLai(true);
    S.dangGui = false;
    loiDat = duoc ? null : { chu: `Đã quá ${CHOT_DON} mà trang chưa hỏi được căng tin buổi kế tiếp. Kiểm tra mạng rồi bấm lại.` };
    vePhieu();
    if (loiDat) doc(loiDat.chu);
    return;
  }
  if (!S.buoi || !dongPhieu().length || vuongPhieu().length || vuongDat()) { vePhieu(); return; }
  buoiDaThay = S.buoi.ma; // tới đây thì người đặt đã thấy và đồng ý buổi này

  if (giaVuaDoi) {
    giaVuaDoi = false;
    loiDat = { chu: chuDoiGia() };
    vePhieu();
    doc(loiDat.chu);
    return;
  }
  const f = $('form-dat');
  const loi = kiemPhieu();
  for (const ten of ['diem', 'phong', 'me', 'email', 'ten', 'sdt']) hienLoi(f, ten, loi[ten] ?? '');
  if (Object.keys(loi).length) { vePhieu(); toiLoi(f); return; }

  S.dangGui = true;
  loiDat = null;
  f.inert = true;
  vePhieu();
  let xong = null;
  try {
    if (khachMoi()) await gapKhach();
    const gui = donGui(buoiDaThay);
    const guiLai = layKho().daGui;
    danhDauGui(true);
    const { don } = await hen(goi('POST', '/api/don', gui), 20000);
    if (!guiLai || khopDon(don, gui)) xong = don;
    else {
      // Mã đơn này máy chủ đã nhận từ lần gửi trước, với món hoặc nơi nhận khác bây giờ
      doiKhoa();
      nhanDon(don);
      loiDat = { chu: `Lần gửi trước thật ra đã tới căng tin, thành phiếu số ${don.so} cho ${tenBuoi(don)}. Muốn đặt thêm đơn này thì bấm ${tenDat()} lần nữa.`, nut: { ten: `Xem phiếu số ${don.so}`, viec: `xem-don ${don.id}` } };
    }
  } catch (e) { await loiKhiDat(e); }
  S.dangGui = false;
  f.inert = false;
  if (xong) {
    S.vuaDat = xong.id;
    nhoSau(''); // đặt xong rồi, lát nữa đăng nhập thì khỏi về lại trang đặt
    history.replaceState(null, '', '#/');
    location.hash = `#/don/${xong.id}`;
    donPhieu();
    nhanDon(xong);
    taiLai(true); // số đơn đã đặt và số suất còn lại của buổi vừa đổi
    viecSau = () => { $('tieu-de').focus({ preventScroll: true }); doc(`Phiếu số ${xong.so}.`); };
    return;
  }
  vePhieu();
  if (loiDat) doc(loiDat.chu);
  // Gửi bằng phím Enter từ trong ô thì ô bị khóa làm mất chỗ đang chọn: đưa tới nút đặt, ngay dưới câu báo
  if (S.trang.ten === 'dat' && document.activeElement === document.body) (document.querySelector('#nut-dat:not(:disabled)') ?? $('tieu-de')).focus();
}

/** Máy chủ chưa nhận đơn. Cập nhật những gì vừa đổi rồi nói rõ phải làm gì tiếp. */
async function loiKhiDat(e) {
  const f = $('form-dat');
  if (e.trangThai === 401 && TOI?.khach && CHO_KHACH) { // khách để trang quá lâu: khỏi bắt đăng nhập, đưa email về lại ô để xem rồi đặt tiếp
    const { email } = TOI;
    datToi(null);
    luuThongTin({ email, cua: 0 });
    loiDat = { chu: `Bạn để trang lâu quá nên đơn chưa gửi được. Xem lại email rồi bấm ${tenDat()} lần nữa.` };
    return;
  }
  if (xuLyPhien(e, '#/dat')) return;
  if ([400, 409].includes(e.trangThai)) danhDauGui(false); // máy chủ tìm mã gửi đơn trước rồi mới từ chối, nên chắc chắn chưa có đơn nào mang mã này
  if (['doi-buoi', 'het-mon', 'doi-thuc-don', 'doi-gia', 'het-suat', 'tam-ngung', 'chua-len-mon', 'doi-noi', 'tat-khach'].includes(e.ma) || (e.chuaGui && e.trangThai === 409)) await taiLai(true); // 409 lúc gửi email: vừa đăng nhập ở thẻ khác
  if (e.ma === 'doi-buoi' && canDongY()) { doc(`${viSaoThoi(docBuoi(buoiDaThay))} Đơn này sẽ giao vào ${ngayDu(S.buoi)}. Bấm nút lần nữa nếu bạn đồng ý.`); return; }
  if (vuongPhieu().length || vuongDat()) { doc(vuongDat() || e.message); return; } // phiếu tự hiện món nào hết, hay vì sao chưa nhận đơn
  if (e.ma === 'doi-gia') loiDat = { chu: chuDoiGia() };
  else if (e.ma === 'doi-thuc-don') loiDat = { chu: `Thực đơn vừa đổi. Xem lại phiếu rồi bấm ${tenDat()} lần nữa.` };
  else if (e.ma === 'qua-so-don') loiDat = TOI?.khach && !layDs()?.length ? { chu: `${e.message} Các đơn đó đặt ở máy khác nên máy này không xem được.` } : { chu: e.message, nut: { ten: 'Xem đơn đã đặt', viec: 'moi-don' } };
  else if (e.trangThai === 0 && e.chuaGui) loiDat = { chu: `Mất mạng nên đơn chưa gửi đi. Có mạng lại thì bấm ${tenDat()} lần nữa.` };
  else if (e.trangThai === 0) loiDat = { chu: 'Mất mạng giữa chừng nên chưa rõ đơn đã tới căng tin chưa. Có mạng lại thì bấm Gửi lại, căng tin chỉ tính một đơn.', lai: 'Gửi lại' };
  else {
    let coO = false;
    for (const [ten, chu] of Object.entries(e.cacLoi ?? {})) coO = hienLoi(f, ten, chu) || coO;
    if (coO) { f.inert = false; toiLoi(f); } else loiDat = { chu: e.trangThai === undefined ? 'Trang gặp trục trặc. Tải lại rồi thử lại nhé.' : e.message };
    if (e.trangThai === undefined) console.error(e); // lỗi của trang, không phải câu máy chủ trả lời
  }
}

$('form-dat').addEventListener('input', ({ target: o }) => {
  const f = $('form-dat');
  loiDat = null;
  if (o.name === 'buoi') { tatBao(); doiBuoi(o.value); return; } // dòng báo cũ còn nói về buổi vừa rời đi
  if (o.name === 'kieuId') chonKieu(o.value);
  else luuThongTin({ [o.name]: o.value, ...(o.name === 'diemId' && { phong: '' }) }); // sang nhà khác thì tên phòng cũ không còn đúng
  if (o.name === 'kieuId' || o.name === 'diemId') { hienLoi(f, 'diem', ''); hienLoi(f, 'phong', ''); } else hienLoi(f, o.name === 'meId' ? 'me' : o.name, '');
});
$('form-dat').addEventListener('submit', (e) => { e.preventDefault(); datDon(); });

// ---------- Chuyển trang ----------
const CAN_TOI = ['bo-sung', 'doi-mat-khau', 'tai-khoan'];
const vung = (ten) => (TRANG_VAO.includes(ten) ? 'vao' : ten);
function docDuong() {
  const [ten, so] = location.hash.replace(/^#\/?/, '').split(/[/?]/);
  if (ten === 'don') return { ten, so: /^\d{1,15}$/.test(so) ? Number(so) : 0 };
  return { ten: ten === 'dat' || TRANG_VAO.includes(ten) ? ten : 'thuc-don', so: 0 };
}
/** Trang này chưa vào được thì phải qua trang nào trước. */
function chanTrang({ ten, so }) {
  if (['dang-nhap', 'dang-ky'].includes(ten) && TOI && !TOI.khach) return canQua() || laySau();
  if (CAN_TOI.includes(ten) && !TOI) return '#/dang-nhap';
  if (['bo-sung', 'doi-mat-khau'].includes(ten) && TOI.khach) return '#/tai-khoan';
  if (ten === 'bo-sung' && (TOI.vaiTro !== 'nguoi_dung' || TOI.loai)) return '#/tai-khoan';
  if (TOI?.phaiDoiMatKhau && ['dat', 'don', 'tai-khoan'].includes(ten)) { nhoSau(ten === 'tai-khoan' ? '' : `#/${ten}${so ? `/${so}` : ''}`); return '#/doi-mat-khau'; }
  return '';
}

let cuonThucDon = 0;
let viecSau = null; // việc làm khi trang mới đã hiện
function doiTrang() {
  const truoc = S.trang;
  let den = docDuong();
  for (let qua = chanTrang(den); qua; qua = chanTrang(den)) { if (qua === laySau()) nhoSau(''); history.replaceState(null, '', qua); den = docDuong(); }
  if (truoc?.ten === 'thuc-don') cuonThucDon = scrollY;
  if ((['dang-nhap', 'dang-ky'].includes(den.ten) || (den.ten === 'tai-khoan' && TOI?.khach)) && truoc && !TRANG_VAO.includes(truoc.ten)) nhoSau(truoc.ten === 'thuc-don' ? '' : `#/${truoc.ten}${truoc.so ? `/${truoc.so}` : ''}`);
  const trang = S.trang = den;
  const veQuay = canCuonQuay();
  S.suaDon = veQuay && truoc?.ten === 'dat';
  document.body.dataset.trang = trang.ten;
  for (const t of ['thuc-don', 'dat', 'vao', 'don']) $(`v-${t}`).hidden = t !== vung(trang.ten);
  if (trang.ten !== 'don' || trang.so !== truoc?.so) man.quenDon();
  if (vung(trang.ten) !== 'vao') $('v-vao').innerHTML = ''; // không để mật khẩu gõ dở nằm lại
  for (const d of document.querySelectorAll('dialog[open]')) d.close(); // bấm lui của trình duyệt trong lúc đang mở hộp
  daChuyen();
  if (trang.ten === 'dat') {
    vuaDoiLuc = Date.now();
    buoiDaThay = S.buoi?.ma ?? '';
    loiDat = null;
    giaVuaDoi = false;
    donKhayTrong();
    if (TOI) dienTheo(TOI); else if (layKho().cua) quenNguoi(); // người trước hết phiên hay vừa ra: đừng để tên, số của họ trong đơn của người này
    man.moForm?.();
    man.veForm();
    if (daTaiLau(15000)) taiLai();
  }
  if (trang.ten === 'don' && TOI && truoc) taiDon();
  veTatCa();
  if (vung(trang.ten) === 'vao') veTrangVao(trang.ten, $('v-vao'));
  if (!truoc) { if (trang.ten === 'thuc-don') moDau(); return; }
  if (truoc.ten !== trang.ten || truoc.so !== trang.so) sangTrang(truoc, trang);
  scrollTo({ top: trang.ten === 'thuc-don' ? cuonThucDon : 0, behavior: 'instant' });
  if (veQuay) $('suat').scrollIntoView({ block: 'start', behavior: 'instant' });
  if (viecSau) { viecSau(); viecSau = null; } else if (!$('v-vao').contains(document.activeElement)) $('tieu-de').focus({ preventScroll: true });
}

function veTatCa() {
  if (chanTrang(S.trang)) return; // tài khoản vừa đổi, sắp chuyển trang
  man.veDau();
  vePhieu();
  if (S.trang.ten === 'thuc-don') veHetLuot();
  if (S.trang.ten === 'don') man.veDon($('v-don'), S.trang.so);
}

export function toiNhom(id) {
  const lang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelector(`[data-nhom="${id}"]`)?.scrollIntoView({ behavior: lang ? 'auto' : 'smooth' });
  $(`nhom-${id}`)?.focus({ preventScroll: true });
}

// ---------- Chọn món ----------
/** Thêm một phần vào khay đang chọn. tu là nơi vừa bấm, để món bay từ đó vào khay. */
function them(id, tu) {
  const m = monCua(id);
  // Ly nước có tuỳ chọn thì mở hộp chọn. Nút + trên phiếu đã biết pha kiểu nào (mã có dấu ~ hoặc nằm trong phiếu) thì thêm thẳng
  if (m.loai === 'nuoc' && S.buoi?.daLen && !vuongMon(m) && !tu?.closest?.('.phieu, .to-khay') && moHopLy(m, { tu })) return;
  const vuong = themMon(id);
  if (vuong) {
    if (vuong.du === 'chua-len') bao(`Căng tin chưa lên món cho ${tenBuoi(S.buoi)}, bạn chưa chọn được.`);
    else if (vuong.du === 'het') bao(`${m.ten} vừa hết, bạn chọn món khác nhé.`);
    else if (vuong.du === 'com') bao(`Mỗi khay lấy nhiều nhất ${TOI_DA_COM} phần cơm.`);
    else if (vuong.du === 'nuoc') bao(`Mỗi đơn tối đa ${TOI_DA_NUOC} ly nước.`);
    else {
      const muc = layMuc(layKhay().muc);
      const loai = vuong.du === 'man' ? 'món mặn' : 'rau';
      const so = muc[vuong.du];
      const cu = layKhay().mon.find((x) => MON.get(x).loai === vuong.du);
      const chu = !so ? `Suất ${tien(muc.gia)} không kèm ${loai}.` : so === 1 && cu === id ? `Đủ 1 ${loai} rồi.` : `Đủ ${so} ${loai} rồi, bớt một món để đổi.`;
      if (vuong.muc) bao(chu, { ten: `${vuong.muc.gia > muc.gia ? 'Lên' : 'Đổi sang'} suất ${tien(vuong.muc.gia)}`, viec: `len-muc ${vuong.muc.id} ${id}` });
      else if (so === 1 && cu !== id) bao(`Suất này có 1 ${loai}, bạn đang lấy ${MON.get(cu).ten}.`, { ten: loai === 'rau' ? 'Đổi rau' : 'Đổi món', viec: `doi-phan ${cu} ${id}` });
      else if (layKho().khay.length < TOI_DA_KHAY) bao(chu, { ten: 'Thêm khay', viec: 'them-khay' });
      else bao(chu);
    }
    return;
  }
  tatBao();
  doc(`Đã thêm ${m.ten}. ${m.loai === 'nuoc' ? '' : `${chuCon()}.`}`);
  naySo(id, m.id);
  if (tu?.closest?.('.phieu, .to-khay')) return;
  const hinh = tu?.querySelector('.chau-anh img') ?? tu;
  const cho = m.loai === 'nuoc' ? '' : ` [data-cho="${m.loai}-${m.loai === 'canh' ? 0 : m.loai === 'com' ? layKhay().com - 1 : layKhay().mon.filter((x) => MON.get(x).loai === m.loai).length - 1}"]`;
  const toi = hinh ? bay(hinh, dangHien(`.td-khay${cho}, .phieu-khay${cho}`), m) : 0;
  vuaLay(tu?.closest?.('.chau'), toi);
}

let choHoanTac = null; // phiếu trước lần đổi vừa rồi
const HOAN_TAC = { ten: 'Hoàn tác', viec: 'hoan-tac' };
/** Làm một việc trên phiếu rồi báo, kèm nút trả lại như cũ. viec() trả về câu báo, trống là không báo. boMon: việc này bỏ món ra, nên món đó văng khỏi khay. */
function lamCoLui(viec, boMon = false) {
  const cu = chupPhieu();
  const khay = boMon && chupKhay();
  const chu = viec();
  if (khay) vangRa(khay);
  if (!chu) return;
  choHoanTac = cu;
  bao(chu, HOAN_TAC);
}

const cacTen = (ds) => ds.map((id) => monCua(id).ten).join(', ');
/** Gọi khay theo tên người ăn nếu đã ghi, không thì theo số. */
export const tenKhay = (i) => { const cua = layKho().khay[i].cua.trim(); return cua ? `khay của ${cua}` : `khay ${i + 1}`; };

let vuaHa = null; // các món vừa bỏ ra cho vừa suất nhỏ và khay lúc đó: { bo, luc }
const dauKhay = () => { const { khay, dang } = layKho(); return `${dang} ${khay.length} ${khay[dang].mon}`; };
/** Đổi mức suất. Hạ xuống thì có món phải bỏ ra. Lên lại mà khay chưa đổi gì khác thì các món đó về khay, trừ khi layLai là false. */
export function doiMuc(muc, layLai = true) {
  const cu = chupPhieu();
  const cho = layLai && vuaHa?.luc === dauKhay() ? vuaHa.bo : [];
  const bo = chonMuc(muc);
  const ve = bo.length ? [] : cho.filter((id) => !themMon(id));
  vuaHa = { bo: [...bo, ...cho.filter((id) => !ve.includes(id))], luc: dauKhay() };
  if (bo.length) { choHoanTac = cu; bao(`Đã bỏ ${cacTen(bo)} cho vừa suất ${tien(layMuc(muc).gia)}.`, HOAN_TAC); }
  else if (ve.length) bao(`Đã lấy lại ${cacTen(ve)}.`);
  else { tatBao(); doc(`${chuCon()}.`); }
}

/** Nút −. Dòng nào mất hẳn thì lấy lại được, vì ly nước mất cả đá, đường, món thêm đã chọn. Bấm ở quầy mà loại nước đó có nhiều kiểu pha thì nói rõ vừa bớt ly nào. */
function bot(ma, oQuay) {
  const m = monCua(ma);
  const cac = m.loai === 'nuoc' ? dongPhieu().filter((d) => d.id === m.id) : [];
  const ly = oQuay && cac.find((d) => d.ma === lyCuoi(m.id));
  const dung = ly ? ly.ma : ma;
  lamCoLui(() => {
    botMon(dung);
    if (ly && cac.length > 1) return `Đã bớt một ly ${m.ten}, ${ly.tuyChu.toLowerCase() || 'pha như thường'}.`;
    if (!(cac.length ? soLy(dung) : soLuong(dung))) return `Đã bỏ ${m.ten} ${cac.length ? 'khỏi phiếu' : 'ra khỏi khay'}.`;
    doc(`Đã bớt ${m.ten}.${cac.length ? '' : ` ${chuCon()}.`}`);
    return '';
  }, true);
  naySo(dung, m.id);
}

const VIEC = {
  ...VIEC_DON,
  'dang-xuat': dangXuat,
  'moi-don': () => { location.hash = '#/don'; },
  'len-muc': (muc, id) => { doiMuc(muc, false); them(id, document.querySelector(`[data-chau="${id}"]`)); },
  /** Suất chỉ có một phần loại này: bỏ món đang lấy, lấy luôn món vừa bấm. */
  'doi-phan': (cu, moi) => { botMon(cu); them(moi, document.querySelector(`[data-chau="${moi}"]`)); },
  'them-khay': () => {
    if (!themKhay()) { bao(`Mỗi đơn tối đa ${TOI_DA_KHAY} khay.`); return; }
    $('to-khay').close();
    $('suat').scrollIntoView({ block: 'start' });
    $('suat').querySelector('input:checked')?.focus({ preventScroll: true });
    const { khay, dang } = layKho();
    if (dang === 1 && !khay[0].cua.trim()) bao('Đặt hộ nhiều người thì ghi tên từng khay cho dễ chia.', { ten: 'Ghi tên khay 1', viec: 'ghi-ten 0' }); // lúc chọn khay đầu chưa có ô ghi tên
    else doc(`Khay ${dang + 1}. ${chuCon()}.`);
  },
  'ghi-ten': (i) => {
    const o = () => dangHien('.ten-khay input');
    xemKhay(Number(i));
    if (!o()) VIEC['mo-phieu']();
    o()?.focus();
  },
  'bo-khay': () => {
    const cua = layKhay().cua.trim();
    const ten = `khay ${layKho().dang + 1}${cua ? ` của ${cua}` : ''}`;
    lamCoLui(() => { boKhay(); return `Đã bỏ ${ten}.`; });
    $('to-khay').scrollTop = 0; // thấy lại hàng khay còn lại, và ngón tay không còn nằm trên nút bỏ khay kế tiếp
  },
  'goi-y': () => {
    const cu = chupPhieu();
    if (!layGoiY()) { bao(`Mỗi đơn tối đa ${TOI_DA_KHAY} khay.`); return; }
    choHoanTac = cu;
    bao(layKho().khay.length > 1 ? `Đã thêm khay ${layKho().dang + 1}, suất ${tien(layMuc(layKhay().muc).gia)}.` : 'Đã lấy khay làm sẵn. Bạn đổi món nào cũng được.', HOAN_TAC);
    xepKhay();
  },
  'hoan-tac': () => {
    if (!choHoanTac) return;
    const cu = choHoanTac;
    choHoanTac = null;
    if (cu.buoi && cu.buoi !== S.buoi?.ma && cacBuoiLuc().some((b) => b.ma === cu.buoi)) doiBuoi(cu.buoi);
    traPhieu(cu);
    bao('Đã trả lại như cũ.');
  },
  'toi-canh': () => { $('to-khay').close(); toiNhom('canh'); },
  // Bấm vào món đang nằm trong ngăn khay là bỏ món đó ra
  'bo-mon': (id) => { const m = monCua(id); lamCoLui(() => { botMon(id); return `Đã bỏ ${m.ten} ra khỏi khay.`; }, true); },
  /** Tới chỗ còn thiếu của khay đầu tiên chưa đủ món. */
  'chon-not': (i) => { // i: đúng khay đó, không có thì khay đầu tiên còn thiếu
    const ds = [...khayThieu(), ...khayTrong().map((x) => ({ i: x, ...conChon(layKho().khay[x]) }))];
    const k = ds.find((x) => x.i === Number(i)) ?? ds[0];
    if (!k) return;
    if (layKho().dang !== k.i) moKhay(k.i);
    const xong = () => toiNhom(k.man ? 'man' : 'rau');
    $('to-khay').close();
    if (S.trang.ten === 'thuc-don') xong(); else { viecSau = xong; moQuay(); }
  },
  // Bỏ món đã hết ra khỏi phiếu rồi đưa tới đúng nhóm món để chọn món thay
  'doi-mon': () => {
    const loai = vuongPhieu()[0]?.mon.loai ?? 'man';
    const { ten, khay } = boMonVuong();
    if (khay >= 0 && layKho().khay[khay]) moKhay(khay);
    const xong = () => { toiNhom(loai); if (ten.length) bao(`Đã bỏ ${ten.join(', ')} ra. ${loai === 'nuoc' ? '' : `${chuCon()}.`}`); };
    $('to-khay').close();
    if (S.trang.ten === 'thuc-don') xong(); else { viecSau = xong; moQuay(); }
  },
  'sua-ly': (ma) => moHopLy(monCua(ma), { ma, khiBo: () => lamCoLui(() => { boLy(ma); return `Đã bỏ ${monCua(ma).ten} khỏi phiếu.`; }) }),
  'sang-buoi': (ma) => { doiBuoi(ma); bao(`${S.trang.ten === 'dat' ? 'Đơn này giờ đặt' : 'Đang chọn món'} cho ${ngayDu(S.buoi)}.`); if (document.activeElement === document.body) $('tieu-de').focus({ preventScroll: true }); },
  'dat-lai': datLai,
  'mo-phieu': () => { if (!$('bao').querySelector('button')) tatBao(); man.veToPhieu(); $('to-khay').showModal(); doiChoBao(); },
  'dong-phieu': () => $('to-khay').close(),
};

/** Đặt lại đơn này thì vào buổi nào: đúng buổi của đơn, không được thì buổi đang chọn, rồi tới buổi khác. undefined là không buổi nào còn đặt được. */
export function buoiDatLai(d) {
  const cac = buoiDatDuoc();
  return cac.find((b) => b.ma === maBuoi(d)) ?? cac.find((b) => b.ma === S.buoi?.ma) ?? cac[0];
}
/** Đưa món của một đơn cũ vào phiếu, kèm nơi nhận, lời nhắn và buổi còn đặt được. */
async function datLai(id) {
  const d = tim(Number(id));
  if (!d) return;
  const den = buoiDatLai(d);
  if (!den && vuongDat()) { bao(`${vuongDat()}${hetLuot() ? ' Bạn quay lại đặt cho buổi sau nhé.' : ''}`); return; } // đừng báo đã đưa vào phiếu khi không buổi nào đặt được
  let thay = false;
  if (dongPhieu().length) {
    const them = await hoi('Phiếu đang có món rồi', `Bạn đang chọn dở ${tienPhieu()}. Thay bằng đơn cũ, hay giữ lại và thêm đơn cũ vào?`, 'Thêm vào phiếu', 'Thay bằng đơn cũ', { nguyHiem: false });
    if (them === null) return;
    thay = !them;
  }
  const day = den && [maBuoi(d), S.buoi.ma].map((ma) => cacBuoiLuc().find((b) => b.ma === ma)).find((b) => b && b.ma !== den.ma && hetLuot(b)); // buổi đáng ra đặt mà đã đủ số đơn, phải nói ra kẻo tưởng web tự đổi bữa
  const du = day ? `${hoaDau(tenBuoi(day))} bạn đã đặt đủ số đơn. ` : '';
  const cu = { ...chupPhieu(true), buoi: S.buoi?.ma };
  if (den && den.ma !== S.buoi.ma) doiBuoi(den.ma);
  const kq = layLaiDon(d, thay);
  if (!kq) { bao(`Mỗi đơn tối đa ${TOI_DA_KHAY} khay, phiếu đang có nhiều khay rồi nên không thêm được đơn này.`); return; }
  chonNoi({ diemId: d.diemId, phong: d.phong, meId: d.me.id });
  if (d.ghiChu) luuThongTin({ ghiChu: d.ghiChu });
  const thieu = [kq.doi.length && `Mức suất cũ không còn bán nên đổi sang suất ${kq.doi.map(tien).join(', ')}.`, kq.bo.length && `${S.buoi ? hoaDau(tenBuoi(S.buoi)) : 'Buổi này'} thiếu ${kq.bo.join(', ')}, bạn chọn món khác nhé.`, kq.pha.length && `${kq.pha.join(', ')} không còn món thêm như lần trước.`, kq.com && `Mỗi khay giờ lấy nhiều nhất ${TOI_DA_COM} phần cơm.`].filter(Boolean).join(' ');
  if (cu.khay.some((k) => k.mon.length) || Object.keys(cu.nuoc).length) choHoanTac = cu;
  baoSauKhiChuyen(`${du}${kq.khay ? `Đã đưa ${kq.khay > 1 ? `${kq.khay} khay` : 'khay cơm'} vào phiếu` : 'Đã đưa nước vào phiếu'}${S.buoi ? ` cho ${tenBuoi(S.buoi)}` : ''}. ${thieu}`.trim(), choHoanTac === cu ? HOAN_TAC : undefined);
  // Đủ món thì qua luôn chỗ xem lại và đặt. Thiếu món thì về đúng chỗ chọn món
  if (kq.doi.length || kq.bo.length || !S.buoi || !dongPhieu().length) moQuay(); else location.hash = '#/dat';
}
/** "2 khay cơm và 1 ly nước" */
function tienPhieu() {
  const khay = layKho().khay.filter((k) => k.mon.length).length;
  const ly = Object.values(layKho().nuoc).reduce((t, n) => t + n, 0);
  return [khay && `${khay} khay cơm`, ly && `${ly} ly nước`].filter(Boolean).join(' và ');
}

/** "Khay của Cô Lan còn được lấy 1 món mặn, 1 rau." */
const chuKhayThieu = (k) => `${layKho().khay.filter((x) => x.mon.length).length > 1 ? hoaDau(tenKhay(k.i)) : 'Khay của bạn'} còn được lấy ${[k.man && `${k.man} món mặn`, k.rau && `${k.rau} rau`].filter(Boolean).join(', ')}.`;
async function hoiThieu() {
  $('to-khay').close();
  const thieu = khayThieu();
  const re = thieu.filter((k) => k.muc); // món đang có vừa một suất rẻ hơn thì mời đổi xuống, đừng thu thừa tiền
  const gia = [...new Set(re.map((k) => tien(k.muc.gia)))];
  const nut = !re.length ? 'Đặt vậy luôn' : gia.length > 1 ? 'Đổi sang suất rẻ hơn' : `Đổi sang suất ${gia[0]}`;
  const trong = khayTrong().map((i) => `${hoaDau(tenKhay(i))} chưa có món nào nên sẽ không tính vào đơn.`);
  const chu = [...thieu.map(chuKhayThieu), ...trong, thieu.length && (re.length ? `Số món đang chọn vừa ${gia.length > 1 ? 'suất rẻ hơn' : `suất ${gia[0]}`}.` : 'Tiền suất vẫn tính đủ.')];
  const vanDat = await hoi(thieu.length ? 'Khay còn thiếu món' : 'Còn khay chưa có món', chu.filter(Boolean).join(' '), nut, 'Chọn nốt', { nguyHiem: false });
  if (vanDat === null || S.trang.ten !== 'thuc-don') return;
  if (!vanDat) { VIEC['chon-not'](); return; }
  if (re.length) haMuc(re);
  location.hash = '#/dat';
}

// Bấm đúp: cú đầu làm trang đổi ngay dưới con trỏ nên cú sau dễ rơi vào thứ khác, như bỏ trứng xong bỏ luôn chả cá. Cú sau như vậy thì bỏ qua
const MOT_LAN = /^(goi-y|them-khay|bo-khay|bo-mon|hoan-tac)\b/; // những việc bấm đúp cũng chỉ làm một lần
let cuTruoc = null;
document.addEventListener('click', (e) => {
  if (!e.isTrusted) return;
  const cham = e.target.closest('button, a, label, input, textarea, [data-viec], [data-chau]');
  const nay = { luc: performance.now(), x: e.clientX, y: e.clientY, o: cham?.labels?.[0] ?? cham };
  const cu = cuTruoc;
  if (cu && nay.luc - cu.luc < 450) {
    const cung = nay.o && (nay.o === cu.o || (khoaCua(nay.o) && khoaCua(nay.o) === khoaCua(cu.o)));
    if (cung ? MOT_LAN.test(nay.o.dataset.viec) || nay.o.matches('[data-canh]') || (nay.o.matches('[data-chau]') && nay.o.querySelector('[data-canh]')) : e.detail && Math.hypot(nay.x - cu.x, nay.y - cu.y) < 10) { e.preventDefault(); e.stopPropagation(); return; }
  }
  cuTruoc = nay.o && nay;
}, true);

document.addEventListener('click', (e) => {
  const nut = (ten) => e.target.closest(`[data-${ten}]`);
  // Bấm logo là về đầu trang chính, không về chỗ đang xem dở như nút Quay lại thực đơn
  if (e.target.closest('.hieu') && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    if (S.trang.ten !== 'thuc-don') { cuonThucDon = 0; return; }
    e.preventDefault();
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    return;
  }
  // Đi tiếp mà khay còn thiếu món thì hỏi một lần, vì vẫn phải trả đủ tiền suất
  if (e.target.closest('a[href="#/dat"]') && S.trang.ten === 'thuc-don' && (khayThieu().length || khayTrong().length)) { e.preventDefault(); hoiThieu(); return; }
  if (nut('them')) {
    const o = nut('them');
    them(o.dataset.them, o.closest('.chau') ?? o);
  } else if (nut('bot')) {
    const o = nut('bot');
    bot(o.dataset.bot, o.closest('.chau'));
  } else if (nut('canh')) {
    const o = nut('canh');
    if (soLuong(o.dataset.canh)) lamCoLui(() => { botMon(o.dataset.canh); return 'Khay này không lấy canh nữa.'; }, true); else them(o.dataset.canh, o.closest('.chau'));
  } else if (nut('khay')) {
    moKhay(Number(nut('khay').dataset.khay));
    if (S.trang.ten !== 'thuc-don') moQuay(); // bấm sửa khay ở trang đặt thì về đúng chỗ chọn món
    doc(`Khay ${layKho().dang + 1}. ${chuCon()}.`);
  } else if (nut('viec')) {
    const o = (nut('viec').matches('.khay-mon') && mieng(e)) || nut('viec');
    const [ten, ...so] = o.dataset.viec.split(' ');
    VIEC[ten]?.(...so, o);
  } else if (e.target.closest('[data-chau]') && !e.target.closest('.dem')) {
    const o = e.target.closest('[data-chau]');
    const cong = o.querySelector('[data-them]:not([hidden]), [data-canh]:not([hidden])'); // bấm vào khay món cũng như bấm dấu +
    if (cong) cong.click(); else if (monCua(o.dataset.chau)?.het) bao(`${monCua(o.dataset.chau).ten} hết rồi, bạn chọn món khác nhé.`);
  } else if (e.target === $('to-khay')) {
    e.target.close(); // bấm ra ngoài tờ phiếu
  } else if (e.target.closest('.bo-qua')) {
    e.preventDefault();
    $('noi-dung').focus();
  }
});

// Đóng tờ phiếu: phiếu đã vẽ lại nhiều lần nên tự đưa chỗ chọn về hình khay ở thanh dưới
$('to-khay').addEventListener('close', () => {
  doiChoBao();
  const o = document.activeElement;
  if (o === document.body || $('to-khay').contains(o)) (dangHien('.td-mo') ?? $('suat').querySelector('input:checked') ?? $('tieu-de')).focus({ preventScroll: true });
});

// ---------- Bắt đầu ----------
/**
 * Chạy trang. m là các hàm vẽ của giao diện:
 *   veDau() tên trang và câu về giờ; veKhung() tài khoản, số đơn chờ, chân trang; bay() bày quầy khi thực đơn đổi; veQuay() số lượng trên quầy;
 *   vePhieu() phiếu và thanh dưới; veToPhieu() phiếu trong tờ kéo lên; veForm() biểu mẫu đặt; veDon(o, so) trang đơn; quenDon() rời trang đơn;
 *   không bắt buộc: moForm() vừa mở trang đặt, moLoi(f) mở chỗ đang gập có ô lỗi, viec: { tên: hàm } các nút riêng.
 */
export function chay(m) {
  man = m;
  Object.assign(VIEC, m.viec);
  $('v-thuc-don').insertAdjacentHTML('afterbegin', '<div class="tk-nhac het-luot" id="het-luot" hidden></div>');
  document.body.insertAdjacentHTML('beforeend', '<p class="mat-mang" id="mat-mang" role="status" hidden></p>');
  khiMang(() => { $('mat-mang').textContent = MAT_MANG ? 'Mất kết nối, trang sẽ tự nối lại.' : ''; $('mat-mang').hidden = !MAT_MANG; });

  khiDoi(() => {
    if (S.trang.ten === 'thuc-don') tatBao(); // khay vừa đổi, dòng báo cũ không còn đúng
    man.veQuay();
    veTatCa();
    if (S.trang.ten === 'dat') man.veForm();
  });

  const dauToi = () => TOI && `${TOI.id} ${TOI.phaiDoiMatKhau}`;
  let toiCu = dauToi();
  let khachCu = TOI?.khach ? TOI.email : '';
  let vuongCu = new Set(vuongPhieu().map((v) => v.mon.id));
  khiTai((tuMayChu) => {
    if (tuMayChu && tongThay !== null && !S.dangGui && dongPhieu().length && tinhTien().tong !== tongThay) giaVuaDoi = true;
    capNhatGio();
    man.bay();
    man.veQuay();
    if (S.trang.ten === 'dat') man.veForm();
    veTatCa();
    if (S.trang.ten === 'tai-khoan') capNhatTaiKhoan($('v-vao'));
    // Món đang nằm trong khay vừa hết thì nói ngay, kể cả khi người đặt đang xem chỗ khác
    const vuong = vuongPhieu().map((v) => v.mon);
    const moi = [...new Set(vuong)].filter((x) => !vuongCu.has(x.id));
    vuongCu = new Set(vuong.map((x) => x.id));
    if (tuMayChu && moi.length && S.trang.ten === 'thuc-don') bao(`${moi.map((x) => x.ten).join(', ')} ${moi.every((x) => x.het) ? 'vừa hết' : 'không bán buổi này'}.`, { ten: 'Đổi món', viec: 'doi-mon' });
    else if (tuMayChu && moi.length && S.trang.ten === 'dat' && !S.dangGui) doc(`${moi.map((x) => x.ten).join(', ')} không đặt được nữa.`); // trang đặt đã có câu nhắc ngay trên nút
    if (layNoiMat() && S.trang.ten === 'dat' && !S.dangGui) bao('Nơi bạn chọn vừa ngừng nhận cơm. Chọn nơi khác nhé.');
    if (layComBot()) bao(`Căng tin vừa đổi, mỗi khay giờ lấy nhiều nhất ${TOI_DA_COM} phần cơm. Phiếu của bạn đã bớt theo.`);
    const ly = layLyDoi();
    if (ly.length && ['thuc-don', 'dat'].includes(S.trang.ten)) bao(`Món gọi thêm cho ${ly.join(', ')} vừa thôi bán nên đã bỏ ra. Xem lại ly trước khi đặt nhé.`);
    const email = khachCu;
    khachCu = TOI?.khach ? TOI.email : '';
    if (dauToi() === toiCu) return;
    toiCu = dauToi();
    const giu = email && !TOI && CHO_KHACH && S.trang.ten === 'dat' && !S.dangGui; // khách mất phiên lúc đang điền: giữ hết, đưa email về lại ô
    if (giu) luuThongTin({ email, cua: 0 });
    taiDon();
    if (tuMayChu) doiTrang(); // đăng nhập hay đăng xuất ở tab khác
    if (giu) bao('Máy này thôi giữ phiên khách cũ. Xem lại email rồi đặt tiếp nhé.');
  });
  khiDonDoi(() => { man.veKhung(); if (S.trang.ten === 'don') veTatCa(); if (S.trang.ten === 'tai-khoan') capNhatTaiKhoan($('v-vao')); });

  history.scrollRestoration = 'manual';
  document.body.classList.remove('cho');
  $('cho-mo').remove();
  trangTri();
  man.bay();
  taiSanMieng();
  addEventListener('hashchange', doiTrang);
  doiTrang();
  // Khay để lại từ hôm trước hay từ buổi đã chốt: nói rõ giờ đang đặt cho buổi nào
  const cu = buoiDaChon() || buoiPhieu;
  if (cu && S.buoi && !cacBuoiLuc().some((b) => b.ma === cu) && dongPhieu().length && S.trang.ten !== 'don') {
    if (buoiDaChon()) chonBuoi(S.buoi.ma); // báo một lần là đủ
    luuThongTin({});
    bao(`${viSaoThoi(docBuoi(cu))} Phiếu của bạn chuyển sang ${tenBuoi(S.buoi)}.`);
  }
  man.veQuay();
  if (TOI) taiDon();
  setInterval(tich, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; capNhatGio(); if (daTaiLau(10000)) taiLai(); });
}
