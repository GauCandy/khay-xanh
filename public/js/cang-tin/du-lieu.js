// Các buổi đang nhận đơn với thực đơn và giờ giấc của từng buổi, giá, nơi nhận, và tài khoản đang đăng nhập. Tất cả lấy từ GET /api/khoi-dau.
// Muốn sửa món, giá, giờ chốt thì sửa ở trang Quản trị, không sửa ở đây.
import { goi, LoiGoi } from '../chung/goi.js';

export const COM = { id: 'com-trang', ten: 'Cơm trắng', loai: 'com', gia: 0, anh: 'com-trang', bat: 'bat-com' };

// Các tên dưới đây đổi giá trị mỗi lần tải lại. Nơi import luôn thấy bản mới nhất, miễn là đọc lúc dùng chứ không chép ra sẵn.
export let NHOM = [];
export let MUC_SUAT = [];
export let KIEU_GIAO = [];
export let ME_GIAO = [];
export let CHOT_DON = '';
export let TOI_DA_KHAY = 1;
export let TOI_DA_COM = 1; // số phần cơm lấy được trong một khay
export let TOI_DA_NUOC = 0;
export let KHAY_GOI_Y = null;
export let THEM_NUOC = []; // món gọi thêm cho ly nước: [{ id, ten, gia }]
export let NOI_GAN_DAY = null; // { diemId, phong, meId } của đơn gần nhất, null nếu chưa đặt lần nào hay chưa đăng nhập
export let KHEN_CHE = null; // { so, tb, loi: [{ sao, loi, luc, ten }] }, null khi chưa đủ lượt chấm
export let DIA_CHI = '';
export let DON_TOI_DA = 0; // số đơn mỗi người đặt được cho một buổi
export let NOEL_DEN = '';
export let GOOGLE_CLIENT_ID = '';
export let CHO_KHACH = false; // đặt được không cần tài khoản, chỉ nhập email
export let CO_GUI_THU = false; // căng tin đã có hộp thư để gửi hóa đơn
export let SDT_CANG_TIN = '';
export let LOI_NHAN = '';
export let TAM_NGUNG = false;
export let DONG_NGAY = ''; // ngày nhân viên bấm thôi nhận đơn đột xuất, xem nghiNay() ở kho.js
export let CAC_BUOI = []; // các buổi đang nhận đơn, gần nhất đứng đầu: { ma, ngay, ca, daLen, chotDon, meGiao, vuaHetGio, conSuat, nhom }. daLen: nhân viên đã lên món chưa, chưa thì nhom là mọi món trong kho để xem trước
export let BUOI = null; // buổi đang chọn món, null là căng tin nghỉ dài. NHOM, ME_GIAO, CHOT_DON là của buổi này
export let THU = 0; // 1 khi web chạy chế độ kiểm thử, xem may-chu/loi-co-y.mjs
export let TOI = null; // tài khoản đang đăng nhập. TOI.khach là khách không có tài khoản, chỉ có email nhận hóa đơn

let lech = 0; // đồng hồ máy khách có thể sai, nên chỉ giữ độ lệch so với máy chủ
/** Giờ của máy chủ, tính bằng mili giây. */
export const bayGio = () => Date.now() + lech;

/** Chờ tối đa ms rồi coi như mất mạng, để nút không khóa mãi khi đường truyền treo. */
export function hen(viec, ms = 15000) {
  let dong;
  const het = new Promise((_, hong) => { dong = setTimeout(() => hong(new LoiGoi(0, { loi: 'Máy chủ trả lời chậm quá. Kiểm tra mạng rồi thử lại.' })), ms); });
  return Promise.race([viec, het]).finally(() => clearTimeout(dong));
}

const nghe = new Set();
/** f(true) chạy sau mỗi lần tải lại, f(false) khi chỉ có tài khoản đổi do người dùng vừa đăng nhập, đăng xuất hay sửa thông tin. */
export const khiTai = (f) => nghe.add(f);
const bao = (tai) => { for (const f of nghe) f(tai); };

const O_BUOI = 'khay-xanh:buoi';
let chon = ''; // mã buổi người xem tự chọn. Không chọn, hay buổi đó đã chốt, thì lấy buổi gần nhất đã lên món
try { chon = localStorage.getItem(O_BUOI) ?? ''; } catch { /* bị chặn lưu thì chỉ nhớ trong lần mở này */ }
function layBuoi() {
  BUOI = CAC_BUOI.find((b) => b.ma === chon) ?? CAC_BUOI.find((b) => b.daLen) ?? CAC_BUOI[0] ?? null;
  NHOM = BUOI?.nhom ?? [];
  ME_GIAO = BUOI?.meGiao ?? [];
  CHOT_DON = BUOI?.chotDon ?? '';
}
/** Mã buổi người xem đã chọn, giữ cùng khay trong máy. Có thể đã qua giờ chốt nên khác với BUOI. */
export const buoiDaChon = () => chon;
export function chonBuoi(ma) {
  chon = ma;
  try { localStorage.setItem(O_BUOI, ma); } catch { /* như trên */ }
  layBuoi();
  bao(true);
}

let lanToi = 0; // tăng khi vừa đăng nhập hay đăng xuất, để kết quả tải dở từ trước không ghi đè
function gan(kd, lan) {
  const cd = kd.caiDat;
  TOI_DA_KHAY = cd.toiDaKhay;
  TOI_DA_COM = cd.toiDaCom;
  TOI_DA_NUOC = cd.toiDaNuoc;
  KHAY_GOI_Y = cd.goiY;
  THEM_NUOC = cd.themNuoc;
  NOI_GAN_DAY = kd.noiGanDay;
  KHEN_CHE = kd.khenChe;
  DIA_CHI = cd.diaChi;
  DON_TOI_DA = cd.donToiDa;
  NOEL_DEN = cd.noelDen;
  GOOGLE_CLIENT_ID = cd.googleClientId;
  CHO_KHACH = cd.choKhach;
  CO_GUI_THU = kd.coGuiThu;
  SDT_CANG_TIN = cd.sdtCangTin;
  LOI_NHAN = cd.loiNhan;
  TAM_NGUNG = cd.tamNgung;
  DONG_NGAY = cd.dongNgay;
  MUC_SUAT = kd.mucSuat;
  KIEU_GIAO = kd.noiNhan;
  CAC_BUOI = kd.cacBuoi;
  layBuoi();
  THU = kd.thu;
  lech = kd.luc - Date.now();
  if (lan === lanToi) TOI = kd.toi;
}
export function datToi(toi) {
  if (toi?.id !== TOI?.id) { NOI_GAN_DAY = null; for (const b of CAC_BUOI) b.daDat = 0; } // của người trước, lần tải tới mới có của người này
  lanToi++;
  TOI = toi;
  bao(false);
}

let dangTai = null;
let hoiLuc = 0;
/** Lần hỏi máy chủ gần nhất, dù được hay không, đã cách đây hơn ms chưa. */
export const daTaiLau = (ms) => Math.abs(Date.now() - hoiLuc) > ms;
export let MAT_MANG = false;
const ngheMang = new Set();
/** f() chạy khi vừa mất mạng hay vừa có mạng lại, xem MAT_MANG. */
export const khiMang = (f) => ngheMang.add(f);
function datMang(mat) { if (mat === MAT_MANG) return; MAT_MANG = mat; for (const f of ngheMang) f(); }
addEventListener('offline', () => datMang(true));
addEventListener('online', () => taiLai(true));

/** Lấy bản mới. Không lấy được thì giữ bản đang có và trả về false. moi: phải hỏi lại sau lúc này, không dùng chung lần đang tải dở. */
export async function taiLai(moi) {
  if (moi && dangTai) await dangTai;
  if (!dangTai) {
    const lan = lanToi;
    hoiLuc = Date.now();
    dangTai = hen(goi('GET', '/api/khoi-dau')).then((kd) => { gan(kd, lan); datMang(false); return true; }).catch((e) => { if (!(e instanceof LoiGoi)) console.error(e); else if (e.trangThai === 0) datMang(true); return false; }).finally(() => { dangTai = null; });
    dangTai.then((duoc) => { if (duoc) bao(true); });
  }
  return dangTai;
}

// Lần mở đầu: các tệp khác chờ ở đây tới khi có thực đơn. Máy chủ chưa trả lời thì nói rõ và để người xem thử lại.
function choThuLai(chu) {
  const o = document.getElementById('cho-mo');
  o.className = 'cho-mo hong';
  o.querySelector('p').textContent = chu;
  const nut = o.querySelector('button');
  nut.hidden = false;
  nut.disabled = false;
  nut.textContent = 'Thử lại';
  return new Promise((ok) => {
    const lai = () => { removeEventListener('online', lai); nut.onclick = null; nut.disabled = true; nut.textContent = 'Đang thử lại'; ok(); };
    nut.onclick = lai;
    addEventListener('online', lai);
  });
}
while (!hoiLuc) {
  try {
    gan(await hen(goi('GET', '/api/khoi-dau')), lanToi);
    hoiLuc = Date.now();
  } catch (e) {
    await choThuLai(e.trangThai === 0 ? 'Chưa kết nối được tới căng tin. Kiểm tra mạng rồi bấm Thử lại.' : 'Trang đang gặp trục trặc nên chưa lấy được thực đơn. Đợi một lát rồi bấm Thử lại.');
  }
}
