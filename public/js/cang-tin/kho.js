// Các khay cơm đang chọn, nơi nhận đang điền, cách tính tiền và giờ của buổi đang chọn món.
// Phần đang chọn lưu trong localStorage của máy đang dùng. Đơn đã đặt và tài khoản nằm ở máy chủ (don.js, tai-khoan.js).
import {
  NHOM, MUC_SUAT, COM, KHAY_GOI_Y, KIEU_GIAO, ME_GIAO, TOI_DA_KHAY, TOI_DA_COM, TOI_DA_NUOC, BUOI, CAC_BUOI, DON_TOI_DA, NOI_GAN_DAY, THEM_NUOC, TOI, CHO_KHACH, TAM_NGUNG, DONG_NGAY, THU, bayGio, khiTai,
} from './du-lieu.js';
import { docMa, ghepMa, idCuaMa } from '../chung/do-uong.js';
import { hoaDau, maBuoi, maNgay as ngayCua, ngayNgan, sach, tenBuoi as tenTheoNgay, tien } from '../chung/chu.js';

export { hoaDau, sach, tien };

const KHOA = 'khay-xanh:cang-tin:v2';
try { localStorage.removeItem('khay-xanh:cang-tin:v1'); } catch { /* bản cũ giữ cả đơn đặt thử trong máy; trình duyệt chặn lưu thì thôi */ }

// ---------- Món ----------
/** Mọi món đang bán, thêm những món còn nằm trong khay nhưng buổi này không bán nữa (có nghi: true). */
export const MON = new Map();
/** Món của một mã trong phiếu. Mã ly nước có thể kèm tuỳ chọn, xem ../chung/do-uong.js. */
export const monCua = (ma) => MON.get(idCuaMa(ma));
/** Vì sao món này không đặt được, hoặc '' nếu đặt được. */
export const vuongMon = (m) => (m.nghi ? 'Buổi này không bán' : m.het ? 'Hết' : '');
const KHONG_MUC = { id: '', gia: 0, man: 0, rau: 0 };
export function layMuc(id) { return MUC_SUAT.find((m) => m.id === id) ?? MUC_SUAT[0] ?? KHONG_MUC; }

// Một khay là một suất: muc là mức giá, mon là các phần theo thứ tự chọn (lấy hai phần thì có mặt hai lần), com là số phần cơm, canh trống là không lấy canh.
const khayMoi = (muc = layMuc().id) => ({ muc, mon: [], com: 1, canh: '', cua: '' });
const vuaCom = (n) => Math.min(Math.max(Number.isInteger(n) ? n : 1, 0), TOI_DA_COM);
/** Mã gửi đơn mới. daGui: đơn mang mã này đã gửi đi mà chưa rõ máy chủ nhận chưa. */
const maMoi = () => ({ khoa: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''), daGui: false });

// ---------- Đọc, ghi ----------
const dem = (mon, loai) => mon.filter((id) => MON.get(id).loai === loai).length;
/** Bỏ bớt những phần chọn sau cùng cho vừa mức suất. */
function vuaSuat(mon, muc) {
  const con = { ...muc };
  return mon.filter((id) => con[MON.get(id).loai]-- > 0);
}

/** Đọc bản lưu trong máy. Máy khác hay người dùng có thể đã sửa nên ô nào sai kiểu thì bỏ. Khay trống lưu từ hồi web chọn hộ canh thì bỏ canh đó. */
function doc() {
  const moi = { khay: [], dang: 0, nuoc: {}, buoi: '', kieuId: '', diemId: '', phong: '', meId: '', ten: '', sdt: '', email: '', ghiChu: '', cua: 0, ...maMoi(), nho: {} };
  let cu;
  try { cu = JSON.parse(localStorage.getItem(KHOA)); } catch { return moi; }
  if (!cu || typeof cu !== 'object') return moi;
  for (const k of ['buoi', 'kieuId', 'diemId', 'phong', 'meId', 'ten', 'sdt', 'email', 'ghiChu']) if (typeof cu[k] === 'string') moi[k] = cu[k];
  if (/^[0-9a-f]{32}$/.test(cu.khoa)) { moi.khoa = cu.khoa; moi.daGui = cu.daGui === true; }
  for (const m of Object.values(cu.nho ?? {})) if (m && ['id', 'ten', 'loai', 'anh'].every((k) => typeof m[k] === 'string') && /^[\w.-]{1,80}$/.test(m.id)) moi.nho[m.id] = { id: m.id, ten: m.ten, loai: m.loai, anh: m.anh, gia: Number(m.gia) || 0 };
  if (Array.isArray(cu.khay)) moi.khay = cu.khay.filter((k) => Array.isArray(k?.mon)).map((k) => ({ muc: String(k.muc), mon: k.mon.map(String), com: vuaCom(k.com), canh: 'com' in k || k.mon.length ? String(k.canh ?? '') : '', cua: typeof k.cua === 'string' ? k.cua.slice(0, 30) : '' }));
  for (const k of ['dang', 'cua']) if (Number.isInteger(cu[k])) moi[k] = cu[k];
  for (const [id, sl] of Object.entries(cu.nuoc ?? {})) if (Number.isInteger(sl) && sl > 0) moi.nuoc[id] = sl;
  return moi;
}

/** Mã ly theo những lựa chọn còn bán: trân châu vừa hết thì vẫn giữ ít đá. Món buổi này không bán thì để yên. */
const maLyCon = (m, ma) => (m.nghi || docMa(m, ma, THEM_NUOC) ? ma : ghepMa(m, (ma.split('~')[1] ?? '').split('.'), THEM_NUOC));
let lyDoi = new Set(); // tên các ly vừa phải pha khác đi vì có lựa chọn thôi bán
/** Lấy ra rồi quên, để báo đúng một lần. */
export const layLyDoi = () => { const ds = [...lyDoi]; lyDoi = new Set(); return ds; };

/** Mức suất rẻ nhất chứa đủ các món này, không có thì mức lớn nhất. */
const hopSuat = (mon) => MUC_SUAT.find((m) => m.man >= dem(mon, 'man') && m.rau >= dem(mon, 'rau')) ?? MUC_SUAT.at(-1) ?? KHONG_MUC;

/** Cách nhận khi khách chưa chọn: chưa có chỗ nào, chưa tính ship. */
const CHUA_CHON = { id: '', ten: '', phi: 0, diem: [] };
const cacCach = () => KIEU_GIAO.filter((k) => k.diem.length);

/** Khớp khay đang chọn với thực đơn hiện có. Món vừa nghỉ bán vẫn nằm lại trong khay để người đặt tự đổi. */
function khop(cu) {
  MON.clear();
  MON.set(COM.id, COM);
  for (const n of NHOM) for (const m of n.mon) MON.set(m.id, m);
  for (const m of Object.values(cu.nho)) if (!MON.has(m.id)) MON.set(m.id, { ...m, nghi: true });
  const la = (id, ...loai) => loai.includes(MON.get(id)?.loai);

  let khay = cu.khay.map((k) => {
    const mon = k.mon.filter((id) => la(id, 'man', 'rau'));
    const muc = MUC_SUAT.find((m) => m.id === k.muc) ?? hopSuat(mon);
    const canh = la(k.canh, 'canh') ? k.canh : '';
    return { cua: k.cua ?? '', muc: muc.id, mon: vuaSuat(mon, muc), com: vuaCom(k.com), canh: canh && !mon.length && vuongMon(MON.get(canh)) ? '' : canh };
  });
  khay = khay.slice(0, TOI_DA_KHAY);
  if (!khay.length) khay = [khayMoi()];
  const nuoc = {};
  let con = TOI_DA_NUOC + THU;
  for (const [ma, sl] of Object.entries(cu.nuoc)) {
    const id = idCuaMa(ma);
    const lay = la(id, 'nuoc') ? Math.min(sl, con) : 0;
    if (lay <= 0) continue;
    const dung = maLyCon(MON.get(id), ma);
    if (dung !== ma) lyDoi.add(MON.get(id).ten);
    nuoc[dung] = (nuoc[dung] ?? 0) + lay;
    con -= lay;
  }
  const co = cacCach();
  const kieu = co.find((k) => k.id === cu.kieuId) ?? (co.length === 1 ? co[0] : CHUA_CHON); // chưa chọn thì để trống: chọn hộ cách có ship là tự cộng tiền của khách, chọn hộ ra quầy thì dễ lỡ tay
  return {
    ...cu, khay, nuoc, dang: khay[cu.dang] ? cu.dang : 0, kieuId: kieu.id,
    diemId: kieu.diem.some((d) => d.id === cu.diemId) ? cu.diemId : '', meId: ME_GIAO.some((m) => m.id === cu.meId) ? cu.meId : ME_GIAO[0]?.id ?? '',
  };
}

let kho = khop(doc());
const nguoiNghe = new Set();
const bao = () => { for (const f of nguoiNghe) f(); };

/** Tên, hình các món đang nằm trong phiếu, để món thôi bán rồi vẫn gọi được tên. */
function nhoMon({ khay, nuoc }) {
  const dang = new Set([...khay.flatMap((k) => [...k.mon, k.canh]), ...Object.keys(nuoc).map(idCuaMa)].filter(Boolean));
  return Object.fromEntries([...dang].map((id) => { const { ten, loai, anh, gia } = MON.get(id); return [id, { id, ten, loai, anh, gia }]; }));
}
function ghi(doi) {
  kho = { ...kho, ...doi, buoi: BUOI?.ma ?? kho.buoi };
  kho.nho = nhoMon(kho);
  try {
    localStorage.setItem(KHOA, JSON.stringify(kho));
  } catch {
    // Trình duyệt chặn lưu: vẫn đặt được trong lần mở này.
  }
  bao();
}

addEventListener('storage', (e) => {
  if (e.key !== KHOA && e.key !== null) return;
  kho = khop(doc());
  bao();
});
let comBot = false; // căng tin vừa hạ số phần cơm mỗi khay nên có khay bị bớt cơm
/** Lấy ra rồi quên, để báo đúng một lần. */
export const layComBot = () => { const co = comBot; comBot = false; return co; };
let noiMat = false; // nơi đang chọn vừa bị căng tin tắt
/** Lấy ra rồi quên, để báo đúng một lần. */
export const layNoiMat = () => { const co = noiMat; noiMat = false; return co; };
khiTai(() => { const { diemId } = kho; if (kho.khay.some((k) => k.mon.length && k.com > TOI_DA_COM)) comBot = true; kho = khop(kho); noiMat = Boolean(diemId && !kho.diemId); }); // ung-dung.js nghe sau tệp này và tự vẽ lại cả quầy

export const layKho = () => kho;
export const khiDoi = (f) => nguoiNghe.add(f);
export const luuThongTin = (doi) => ghi(doi);
/** Đăng xuất: máy dùng chung thì người sau không thấy tên, số điện thoại, nơi nhận của người trước. Khay đang chọn vẫn giữ. */
export const quenNguoi = () => { kho = khop({ ...kho, kieuId: '', diemId: '' }); ghi({ ten: '', sdt: '', email: '', phong: '', ghiChu: '', cua: 0, ...maMoi() }); };
/** Ô nào đang trống thì lấy theo tài khoản. Thông tin tài khoản khác để lại (hết phiên mà chưa đăng xuất) thì bỏ, không ghi nhầm vào đơn của người này. */
export function dienTheo(toi) {
  if (kho.cua && kho.cua !== toi.id) quenNguoi();
  if (kho.cua !== toi.id || !kho.ten || !kho.sdt) ghi({ ten: kho.ten || toi.ten, sdt: kho.sdt || toi.sdt, email: '', cua: toi.id });
  if (kho.diemId || (kho.kieuId && cacCach().length > 1)) return; // đã tự chọn cách nhận mà chưa chọn chỗ thì để họ chọn nốt, đừng đổi về chỗ lần trước
  if (NOI_GAN_DAY) chonNoi(NOI_GAN_DAY); // người quen thì chọn sẵn chỗ lần trước
  else if (toi.loai === 'giao_vien') moNoiThayCo();
}
/** Thầy cô chưa có nơi quen: mở sẵn chỗ chỉ giao cho thầy cô. Tài khoản còn đợi xác nhận thì chưa chọn được chỗ đó, nên để trống như mọi người. */
function moNoiThayCo() {
  const kieu = KIEU_GIAO.find((k) => k.diem.some((d) => d.danhCho === 'giao_vien'));
  const noi = kieu && noiDuoc(kieu).find((d) => d.danhCho === 'giao_vien');
  if (noi) ghi({ kieuId: kieu.id, diemId: noi.id });
}

/** Chọn sẵn một nơi nhận đã từng dùng. Nơi đó không còn, hay khung giờ là của buổi khác, thì bỏ qua phần đó. */
export function chonNoi({ diemId, phong = '', meId }) {
  const kieu = KIEU_GIAO.find((k) => k.diem.some((d) => d.id === diemId && !vuongDiem(d)));
  if (kieu) ghi({ kieuId: kieu.id, diemId, phong, ...(ME_GIAO.some((m) => m.id === meId) && { meId }) });
}

// ---------- Khay cơm và nước ----------
export const layKhay = () => kho.khay[kho.dang];

const conBan = (loai) => NHOM.some((n) => n.id === loai && n.mon.some((m) => !m.het));
/** Số phần món mặn và rau còn chọn được trong khay. Buổi này không có món rau nào thì coi như không còn phải chọn rau. */
export function conChon(khay = layKhay()) {
  const m = layMuc(khay.muc);
  const con = (loai) => (conBan(loai) ? m[loai] - dem(khay.mon, loai) : 0);
  return { man: con('man'), rau: con('rau') };
}

/** Số phần của một món trong khay đang chọn, hoặc số cốc nước trong đơn: mã món thì đếm mọi ly của món đó, pha kiểu nào cũng tính. */
export function soLuong(id) {
  const loai = monCua(id)?.loai;
  if (loai === 'nuoc') return id.includes('~') ? kho.nuoc[id] ?? 0 : Object.entries(kho.nuoc).reduce((t, [ma, sl]) => t + (idCuaMa(ma) === id ? sl : 0), 0);
  if (loai === 'com') return layKhay().com;
  if (loai === 'canh') return Number(layKhay().canh === id);
  return layKhay().mon.filter((x) => x === id).length;
}
/** Đúng loại ly này, pha đúng kiểu này. */
export const soLy = (ma) => kho.nuoc[ma] ?? 0;
const lyVua = {}; // ly vừa thêm gần nhất của mỗi loại nước
/** Bấm − ở quầy thì chỉ biết loại nước, nên bớt ly thêm sau cùng của loại đó. */
export const lyCuoi = (id) => (soLy(lyVua[id]) ? lyVua[id] : Object.keys(kho.nuoc).findLast((k) => idCuaMa(k) === id) ?? id);
export const conLy = () => Math.max(0, TOI_DA_NUOC + THU - soNuoc());
const soNuoc = () => Object.values(kho.nuoc).reduce((t, n) => t + n, 0);
const suaKhay = (doi) => ghi({ khay: kho.khay.map((k, i) => (i === kho.dang ? { ...k, ...doi } : k)) });

/** Thêm một phần. Trả về null nếu được; suất đã đủ thì trả về { du, muc } với muc là mức suất gần nhất còn chỗ, nếu có. */
export function themMon(id) {
  const m = monCua(id);
  const { loai } = m;
  if (!BUOI?.daLen) return { du: 'chua-len' };
  if (vuongMon(m)) return { du: 'het' };
  if (loai === 'nuoc') {
    if (soNuoc() >= TOI_DA_NUOC + THU) return { du: loai };
    ghi({ nuoc: { ...kho.nuoc, [id]: soLy(id) + 1 } });
    lyVua[m.id] = id;
    return null;
  }
  const { mon, com } = layKhay();
  if (loai === 'com') { if (com >= TOI_DA_COM) return { du: loai }; suaKhay({ com: com + 1 }); }
  else if (loai === 'canh') suaKhay({ canh: id });
  else if (conChon()[loai] > 0) suaKhay({ mon: [...mon, id] });
  else {
    const can = [...mon, id];
    return { du: loai, muc: MUC_SUAT.find((x) => x.man >= dem(can, 'man') && x.rau >= dem(can, 'rau')) };
  }
  return null;
}

/** Thêm sl ly pha theo mã này; cu là ly đang sửa thì thay ly đó. Trả về false nếu quá số cốc một đơn. */
export function themLy(ma, sl, cu = '') {
  const { [cu]: bo = 0, ...nuoc } = kho.nuoc;
  if (sl > conLy() + bo) return false;
  lyVua[idCuaMa(ma)] = ma;
  if (cu && cu !== ma && !nuoc[ma]) ghi({ nuoc: Object.fromEntries(Object.entries(kho.nuoc).map(([k, v]) => (k === cu ? [ma, sl] : [k, v]))) }); // giữ nguyên chỗ trên phiếu
  else ghi({ nuoc: { ...(cu ? nuoc : kho.nuoc), [ma]: (cu === ma ? 0 : soLy(ma)) + sl } });
  return true;
}

/** Bỏ hẳn mọi ly pha theo mã này. */
export const boLy = (ma) => { const { [ma]: bo, ...nuoc } = kho.nuoc; ghi({ nuoc }); };

export function botMon(id) {
  const loai = monCua(id)?.loai;
  if (loai === 'nuoc') {
    const { [id]: sl = 0, ...nuoc } = kho.nuoc;
    ghi({ nuoc: sl > 1 ? { ...kho.nuoc, [id]: sl - 1 } : nuoc });
  } else if (loai === 'com') suaKhay({ com: Math.max(0, layKhay().com - 1) });
  else if (loai === 'canh') suaKhay({ canh: '' });
  else {
    const { mon } = layKhay();
    const cuoi = mon.lastIndexOf(id);
    suaKhay({ mon: mon.filter((_, i) => i !== cuoi) });
  }
}

/** Đổi mức suất của khay đang chọn. Trả về mã các món phải bỏ ra vì suất mới ít món hơn. */
export function chonMuc(muc) {
  const cu = layKhay().mon;
  const mon = vuaSuat(cu, layMuc(muc));
  const bo = [...cu];
  for (const id of mon) bo.splice(bo.indexOf(id), 1);
  suaKhay({ muc, mon });
  return bo;
}

/** Khay khách đã đụng tới: có món, có canh, hay đã đổi số phần cơm. */
export const daChon = (k) => k.mon.length > 0 || Boolean(k.canh) || k.com !== 1;
/** Mở khay khác và bỏ những khay còn trống. i là vị trí trong danh sách hiện tại; khay là khay mới thêm vào cuối. */
function chuyenKhay(i, khay) {
  const den = khay ?? kho.khay[i];
  const con = [...kho.khay, ...(khay ? [khay] : [])].filter((k) => k === den || daChon(k));
  if (con.length > TOI_DA_KHAY) return false;
  ghi({ khay: con, dang: con.indexOf(den) });
  return true;
}
export const moKhay = (i) => chuyenKhay(i);
/** Như trên mà khay còn trống vẫn để lại, cho lúc ghé qua ghi tên. */
export const xemKhay = (i) => ghi({ dang: i });
/** Ghi khay này của ai, lúc đặt hộ nhiều người. */
export const datTenKhay = (i, cua) => ghi({ khay: kho.khay.map((k, j) => (j === i ? { ...k, cua: cua.slice(0, 30) } : k)) });
/** Chụp lại những gì đang chọn để Hoàn tác trả về đúng như cũ. caNoi: việc sắp làm đổi cả nơi nhận và lời nhắn. */
export const chupPhieu = (caNoi) => {
  const { khay, dang, nuoc, kieuId, diemId, phong, meId, ghiChu } = kho;
  return { khay, dang, nuoc, nho: nhoMon(kho), ...(caNoi && { kieuId, diemId, phong, meId, ghiChu }) };
};
/** Từ lúc chụp tới giờ có thể đã sang buổi khác nên phải khớp lại với thực đơn đang bày. */
export const traPhieu = (cu) => { kho = khop({ ...kho, ...cu, nho: { ...kho.nho, ...cu.nho } }); ghi({}); };
export const themKhay = () => chuyenKhay(-1, khayMoi(layKhay().muc));
/** Khay gợi ý có món buổi này không bán thì không mời nữa: '' là lấy được, 'het' là có món vừa hết, 'thieu' là không bán. */
export function vuongGoiY() {
  const g = KHAY_GOI_Y;
  const ds = [...(g?.mon ?? []), ...(g?.canh ? [g.canh] : [])].map((id) => MON.get(id));
  if (!BUOI?.daLen || !ds.length || ds.some((m) => !m || m.nghi) || !MUC_SUAT.some((m) => m.id === g.muc)) return 'thieu';
  return ds.some((m) => m.het) ? 'het' : '';
}
export const layGoiY = () => chuyenKhay(-1, { muc: KHAY_GOI_Y.muc, mon: [...KHAY_GOI_Y.mon], com: 1, canh: KHAY_GOI_Y.canh, cua: '' });
export function boKhay() {
  const khay = kho.khay.filter((_, i) => i !== kho.dang);
  ghi({ khay: khay.length ? khay : [khayMoi()], dang: Math.max(0, kho.dang - 1) });
}
/** Trước khi đặt: bỏ khay chưa có món để số khay trên phiếu liền nhau. */
export function donKhayTrong() {
  const co = kho.khay.findIndex((k) => k.mon.length);
  if (co >= 0 && kho.khay.some((k) => !k.mon.length)) chuyenKhay(layKhay().mon.length ? kho.dang : co);
}

/** Đưa món của một đơn cũ vào phiếu, thay là bỏ những gì đang chọn. Trả về { khay, bo, doi, pha } với bo là tên các món không đưa vào được,
 *  doi là các mức suất mới khi mức cũ không còn bán, pha là các ly mất bớt lựa chọn. Hết chỗ thì trả về null. */
export function layLaiDon(don, thay = false) {
  const pha = new Set();
  const bo = new Set();
  const doi = new Set();
  let com = false;
  const con = (id, ten) => { const m = MON.get(id); if (m && !vuongMon(m)) return true; bo.add(ten); return false; };
  const khay = [];
  const nuoc = thay ? {} : { ...kho.nuoc };
  let coc = thay ? 0 : soNuoc();
  for (const d of don.dong) {
    if (d.loai === 'nuoc') {
      if (THU) continue;
      const [{ id, ten }] = d.mon;
      const lay = con(id, ten) ? Math.min(d.sl, TOI_DA_NUOC - coc) : 0;
      if (lay > 0) {
        const cu = d.tuy ? `${id}~${d.tuy}` : id;
        const ma = maLyCon(MON.get(id), cu);
        if (ma !== cu) pha.add(ten);
        nuoc[ma] = (nuoc[ma] ?? 0) + lay;
        coc += lay;
      }
      if (lay < d.sl) bo.add(ten);
      continue;
    }
    const mon = d.mon.filter((m) => ['man', 'rau'].includes(m.loai) && con(m.id, m.ten)).flatMap((m) => Array(m.sl).fill(m.id));
    const canh = d.mon.find((m) => m.loai === 'canh');
    if (!mon.length) continue;
    const muc = MUC_SUAT.find((m) => m.id === d.mucId) ?? hopSuat(mon);
    if (muc.id !== d.mucId) doi.add(muc.gia);
    const vua = vuaSuat(mon, muc);
    for (const id of mon) if (mon.filter((x) => x === id).length > vua.filter((x) => x === id).length) bo.add(MON.get(id).ten);
    const phanCom = d.mon.find((m) => m.loai === 'com')?.sl ?? 0;
    com ||= phanCom > TOI_DA_COM;
    khay.push({ cua: d.cua ?? '', muc: muc.id, mon: vua, com: vuaCom(phanCom), canh: canh && con(canh.id, canh.ten) ? canh.id : '' });
  }
  const cu = thay ? [] : kho.khay.filter((k) => k.mon.length);
  if (cu.length + khay.length > TOI_DA_KHAY) return null;
  const moi = [...cu, ...khay];
  ghi({ nuoc, khay: moi.length ? moi : [khayMoi()], dang: khay.length ? cu.length : Math.max(0, moi.length - 1) });
  return { khay: khay.length, bo: [...bo], doi: [...doi], pha: [...pha], com };
}

/** Các khay còn chọn được thêm món: [{ i, man, rau, muc }]. muc là mức suất rẻ hơn mà vẫn đủ chỗ cho những món đang có, nếu có. Khay trống không tính. */
export const khayThieu = () => kho.khay.map((k, i) => ({ i, ...conChon(k), co: k.mon.length, muc: reHon(k) })).filter((k) => k.co && k.man + k.rau > 0);
const reHon = (k) => { const m = hopSuat(k.mon); return m.gia < layMuc(k.muc).gia ? m : null; };
/** Đổi các khay này sang mức rẻ hơn vừa đủ món. */
export const haMuc = (ds) => ghi({ khay: kho.khay.map((k, i) => ({ ...k, muc: ds.find((x) => x.i === i)?.muc?.id ?? k.muc })) });
/** Vị trí các khay chưa có món nào mà đặt thì bị bỏ: khay khác đã có món, hoặc khay này mới có cơm canh khách tự chọn. */
export const khayTrong = () => { const co = kho.khay.some((k) => k.mon.length); return kho.khay.flatMap((k, i) => (!k.mon.length && (co || daChon(k)) ? [i] : [])); };
/** Tên các món trong khay (và nước) không đặt được nữa. */
export const vuongKhay = (k) => [...new Set([...k.mon, ...(k.canh ? [k.canh] : [])])].map((id) => MON.get(id)).filter(vuongMon);
const vuongNuoc = () => [...new Set(Object.keys(kho.nuoc).map(monCua))].filter(vuongMon);
/** Những món phải đổi trước khi đặt được, kèm vị trí khay (-1 là nước). */
export const vuongPhieu = () => [...kho.khay.flatMap((k, i) => (k.mon.length ? vuongKhay(k).map((mon) => ({ mon, khay: i })) : [])), ...vuongNuoc().map((mon) => ({ mon, khay: -1 }))];

/** Lấy những món không đặt được ra khỏi phiếu. Trả về { ten: tên các món, khay: khay đầu tiên phải chọn thêm món, hoặc -1 }. */
export function boMonVuong() {
  const ds = vuongPhieu();
  const bo = new Set(ds.map((v) => v.mon.id));
  ghi({
    khay: kho.khay.map((k) => ({ ...k, mon: k.mon.filter((id) => !bo.has(id)), canh: bo.has(k.canh) ? '' : k.canh })),
    nuoc: Object.fromEntries(Object.entries(kho.nuoc).filter(([ma]) => !bo.has(idCuaMa(ma)))),
  });
  return { ten: [...new Set(ds.map((v) => v.mon.ten))], khay: ds.find((v) => v.khay >= 0 && v.mon.loai !== 'canh')?.khay ?? -1 };
}

const thuongDau = (s) => s.charAt(0).toLowerCase() + s.slice(1);
/** "2 phần cơm trắng, canh trứng cà chua, trứng cút kho, 2 phần chả cá rán, không lấy canh": ghi như máy chủ, thêm canh nếu khách không lấy. */
function taKhay({ mon, com, canh }) {
  const phan = [...new Set(mon)].map((id) => {
    const sl = mon.filter((x) => x === id).length;
    return `${sl > 1 ? `${sl} phần ` : ''}${thuongDau(MON.get(id).ten)}`;
  });
  const thoi = [!com && `không lấy ${thuongDau(COM.ten)}`, !canh && NHOM.some((n) => n.id === 'canh' && n.mon.length) && 'không lấy canh'].filter(Boolean);
  return hoaDau([...(com ? [com > 1 ? `${com} phần ${thuongDau(COM.ten)}` : COM.ten] : []), ...(canh ? [thuongDau(MON.get(canh).ten)] : []), ...phan, ...thoi].join(', '));
}

/** Giá một ly, tính cả món gọi thêm. */
export const giaLy = (ma) => { const m = monCua(ma); return m.gia + (docMa(m, ma, THEM_NUOC)?.them ?? 0); };
/** Các dòng của phiếu: mỗi khay có món là một dòng, rồi tới nước. */
export const dongPhieu = () => [
  ...kho.khay.map((k, i) => ({ loai: 'suat', ten: `${kho.khay.length > 1 ? `Khay ${i + 1}` : 'Khay cơm'}${k.cua ? ` của ${k.cua}` : ''}`, gia: layMuc(k.muc).gia, sl: 1, chiTiet: taKhay(k), khay: k })).filter((d) => d.khay.mon.length),
  ...Object.entries(kho.nuoc).map(([ma, sl]) => {
    const m = monCua(ma);
    return { loai: 'nuoc', id: m.id, ma, ten: m.ten, tuyChu: docMa(m, ma, THEM_NUOC)?.chu ?? '', gia: giaLy(ma), sl };
  }),
];

// ---------- Nơi nhận ----------
/** Người đang xem dùng được nơi này không: '' là được, 'an' là không cho thấy, còn lại là lý do ngắn. */
function vuongDiem(d) {
  if (d.danhCho === 'tat_ca' || (TOI && TOI.vaiTro !== 'nguoi_dung')) return '';
  const thay = d.danhCho === 'giao_vien';
  if (!TOI || TOI.khach) return thay ? 'Thầy cô đăng nhập để chọn' : 'Sinh viên đăng nhập để chọn';
  if (!TOI.loai) return thay ? 'Dành cho thầy cô' : 'Dành cho sinh viên';
  if (TOI.loai !== d.danhCho) return 'an';
  return TOI.duyet ? '' : 'Đợi căng tin xác nhận tài khoản';
}
/** "Ship 3.000đ một suất". Phiếu chỉ có nước thì ship tính gọn một lần nên thôi nói theo suất. */
export const chuPhi = (k, theoSuat = true) => (k.phi ? `Ship ${tien(k.phi)}${theoSuat ? ' một suất' : ''}` : 'Miễn phí ship');
export const cacDiem = (kieu) => kieu.diem.map((d) => ({ ...d, vuong: vuongDiem(d) })).filter((d) => d.vuong !== 'an');
/** "Văn phòng khoa (thầy cô)": tên gọn của một nơi, kèm nơi đó dành cho ai khi người đang xem chưa chọn được. */
export const tenKemAi = (d) => `${d.ten.split(', ')[0]}${d.vuong ? { giao_vien: ' (thầy\u00a0cô)', sinh_vien: ' (sinh\u00a0viên)' }[d.danhCho] ?? '' : ''}`;
export const layKieu = (id = kho.kieuId) => KIEU_GIAO.find((k) => k.id === id) ?? CHUA_CHON;
const noiDuoc = (kieu) => kieu.diem.filter((d) => !vuongDiem(d));
const motNoi = (ds) => (ds.length === 1 ? ds[0] : null);
/** Nơi nhận đang chọn. Cách nhận chỉ có một nơi, như ra quầy lấy, thì coi như đã chọn nơi đó. */
export const layDiem = () => { const ds = noiDuoc(layKieu()); return ds.find((d) => d.id === kho.diemId) ?? motNoi(ds); };
/** Đổi cách nhận: nơi cũ không còn đúng, trừ khi cách mới chỉ có một nơi. */
export const chonKieu = (kieuId) => ghi({ kieuId, diemId: motNoi(noiDuoc(layKieu(kieuId)))?.id ?? '' });

/** Tiền ship tính theo suất cơm, nước đi kèm không tính. Chỉ đặt nước thì tính như một suất. */
export function tinhTien(dong = dongPhieu(), phi = layKieu().phi) {
  const tienMon = dong.reduce((t, d) => t + d.gia * d.sl, 0);
  const suat = dong.length ? Math.max(1, dong.filter((d) => d.loai === 'suat').length) : 0;
  return { tienMon, suat, phi, tienShip: suat * phi, tong: tienMon + suat * phi };
}

// ---------- Buổi đang chọn món ----------
/** Đổi giờ trên máy khách thành ngày ở Việt Nam, theo đồng hồ của máy chủ. */
export const maNgay = (d) => ngayCua(Number(d) + bayGio() - Date.now());
const homNay = () => ngayCua(bayGio());
/** Bếp vừa bấm nghỉ nhận đơn hôm nay. Khác với quá giờ chốt nên phải nói đúng lý do. b: chỉ hỏi cho buổi này. */
export const nghiNay = (b) => DONG_NGAY === homNay() && (!b || b.ngay === DONG_NGAY);

/** "trưa nay", "tối mai", "trưa thứ Hai", hoặc "tối 25/12" với ngày đã qua hay còn xa. Nhận buổi hoặc đơn, có ngay và ca. */
export const tenBuoi = (b) => tenTheoNgay(b, homNay());
/** "tối nay, 28/12" */
export const ngayDu = (b) => { const t = tenBuoi(b); return t.includes('/') ? t : `${t}, ${ngayNgan(b.ngay)}`; };

/** Một buổi đang nhận đơn, tính tới lúc này. hetGio: vừa qua giờ chốt, phải hỏi máy chủ buổi kế tiếp. */
function tinhBuoi(b) {
  const con = Date.parse(`${b.ngay}T${b.chotDon}:00+07:00`) - bayGio();
  return { ...b, homNay: b.ngay === homNay(), conPhut: Math.max(1, Math.ceil(con / 60000)), hetGio: con <= 0 };
}
/** Buổi đang chọn món, null là căng tin nghỉ dài. */
export const buoiLuc = () => BUOI && tinhBuoi(BUOI);
export const cacBuoiLuc = () => CAC_BUOI.map(tinhBuoi);

// ---------- Đặt cơm ----------
/** Gọn chữ y như máy chủ (chuoi trong may-chu/loi.mjs), để so được đơn gửi đi với đơn nhận về. Số chép từ danh bạ hay kèm ký tự vô hình. */
const gon = (s) => s.normalize('NFC').replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069]/g, '').replace(/[\p{Cc}\s]+/gu, ' ').trim();
const chuanSdt = (s) => gon(s).replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0');

/** Đã đặt đủ số đơn mỗi người cho buổi này chưa. */
export const hetLuot = (b = BUOI) => Boolean(TOI && b && b.daDat >= DON_TOI_DA);
/** Các buổi còn đặt được ngay. */
export const buoiDatDuoc = () => cacBuoiLuc().filter((b) => b.daLen && b.conSuat !== 0 && !b.hetGio && !hetLuot(b));
export const buoiKhac = () => buoiDatDuoc().filter((b) => b.ma !== BUOI?.ma);
/** Vì sao chưa đặt được, vài chữ cho chỗ hẹp. Gọi khi vuongDat() có câu báo. */
export const chanGon = () => (TAM_NGUNG ? 'đang tạm ngừng' : !BUOI?.daLen ? 'chưa lên món' : hetLuot() ? 'đã đủ số đơn' : 'không đủ suất');
/** Vì sao chưa đặt được dù thông tin đã đủ. Trả về câu báo, hoặc ''. */
export function vuongDat() {
  if (!BUOI) return 'Căng tin đang nghỉ, chưa có buổi nào nhận đơn.';
  if (TAM_NGUNG) return 'Căng tin đang tạm ngừng nhận đơn trên web.';
  if (!BUOI.daLen) return nghiNay() ? `Hôm nay nghỉ nhận đơn, ${tenBuoi(BUOI)} chưa lên món.` : `Căng tin chưa lên món cho ${tenBuoi(BUOI)}.`;
  if (hetLuot()) return `Bạn đã đặt đủ ${DON_TOI_DA} đơn cho ${tenBuoi(BUOI)}.`;
  const khay = kho.khay.filter((k) => k.mon.length).length;
  if (BUOI.conSuat !== null && khay > BUOI.conSuat && !(THU && BUOI.conSuat)) return BUOI.conSuat ? `Buổi này chỉ còn ${BUOI.conSuat} suất, phiếu của bạn có ${khay} khay.` : 'Buổi này đã nhận đủ số suất.';
  return '';
}

/** Chưa đăng nhập mà căng tin cho đặt không cần tài khoản: email hỏi ngay trên trang đặt, bấm Đặt cơm mới gửi. */
export const khachMoi = () => !TOI && CHO_KHACH;
/** Người đang đặt không có tài khoản, đã cho email hay chưa. */
export const laKhach = () => Boolean(TOI?.khach) || khachMoi();
/** Khách ra quầy lấy thì ô số điện thoại đang ẩn: số gõ dở từ trước không được chặn đơn, cũng không gửi đi. */
const sdtGui = () => { const s = chuanSdt(kho.sdt); return laKhach() && layKieu().id === 'quay' && !/^0\d{9}$/.test(s) ? '' : s; };
/** Kiểm tra ô còn thiếu của phiếu đang điền. Trả về { ten: câu báo }, rỗng là đủ. */
export const kiemPhieu = () => ({
  ...kiemNoi({ kieuId: layKieu().id, diem: layDiem(), phong: kho.phong, ten: kho.ten, sdt: sdtGui() }),
  ...(khachMoi() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gon(kho.email)) && { email: kho.email.trim() ? 'Email có dạng ten@gmail.com.' : 'Nhập email để đặt cơm.' }),
});
/** Như trên cho một nơi nhận bất kỳ, dùng chung với hộp sửa nơi nhận (sua-noi.js). */
export function kiemNoi({ kieuId, diem, phong, ten, sdt: so }) {
  const sdt = chuanSdt(so);
  const loi = {};
  const quay = kieuId === 'quay'; // ra quầy lấy thì không có bạn ship nào
  if (!diem) loi.diem = { sanh: 'Bạn chưa chọn sảnh.', phong: 'Bạn chưa chọn nhà.' }[kieuId] ?? 'Bạn chưa chọn nơi nhận.';
  else if (diem.hoi && !gon(phong)) loi.phong = 'Ghi rõ phòng để bạn ship tìm đúng chỗ.';
  const khach = laKhach(); // không có tài khoản thì chỉ bắt buộc email
  if (!gon(ten) && !khach) loi.ten = `Nhập tên để ${quay ? 'căng tin' : 'bạn ship'} gọi đúng người.`;
  if (!sdt) { if (!khach) loi.sdt = `Nhập số điện thoại để ${quay ? 'căng tin gọi khi cần' : 'bạn ship gọi khi tới nơi'}.`; }
  else if (!/^0\d{9}$/.test(sdt)) loi.sdt = 'Số điện thoại có 10 chữ số và bắt đầu bằng số 0.';
  return loi;
}

/** Đơn gửi lên máy chủ. khoa giữ nguyên tới khi đặt được, nên gửi lại sau lỗi mạng không thành hai đơn. buoi là mã buổi người đặt đã thấy và đồng ý. */
export function donGui(buoi) {
  const diem = layDiem();
  return {
    khoa: kho.khoa, buoi, khay: kho.khay.filter((k) => k.mon.length), nuoc: kho.nuoc,
    diemId: diem.id, phong: diem.hoi ? gon(kho.phong) : '', meId: kho.meId, ten: gon(kho.ten) || (TOI?.khach ? TOI.ten : ''), sdt: sdtGui(), ghiChu: gon(kho.ghiChu), tong: tinhTien().tong,
  };
}
const tomTat = (khay, nuoc) => JSON.stringify([khay.map((k) => [k.muc, k.com, k.canh, ...[...k.mon].sort()]), Object.entries(nuoc).sort(([a], [b]) => (a < b ? -1 : 1))]);
/** Đơn máy chủ trả về có đúng là đơn vừa gửi không. Không đúng nghĩa là lần gửi trước, tưởng mất mạng, thật ra đã tới nơi. */
export function khopDon(don, gui) {
  const suat = don.dong.filter((d) => d.loai === 'suat').map((d) => ({
    muc: d.mucId, com: d.mon.find((m) => m.loai === 'com')?.sl ?? 0, canh: d.mon.find((m) => m.loai === 'canh')?.id ?? '', mon: d.mon.filter((m) => ['man', 'rau'].includes(m.loai)).flatMap((m) => Array(m.sl).fill(m.id)),
  }));
  const nuoc = Object.fromEntries(don.dong.filter((d) => d.loai === 'nuoc').map((d) => [d.tuy ? `${d.mon[0].id}~${d.tuy}` : d.mon[0].id, d.sl]));
  const ghiChu = THU ? gui.ghiChu.slice(0, don.ghiChu.length) : gui.ghiChu;
  return maBuoi(don) === gui.buoi && don.me.id === gui.meId && don.ghiChu === ghiChu && ['diemId', 'phong', 'ten', 'sdt', 'tong'].every((k) => don[k] === gui[k]) && tomTat(suat, nuoc) === tomTat(gui.khay, gui.nuoc);
}
export const doiKhoa = () => ghi(maMoi());
export const danhDauGui = (daGui) => ghi({ daGui });
/** Đặt xong: dọn phiếu để lần sau chọn từ đầu, giữ nơi nhận và người nhận. */
export const donPhieu = () => ghi({ khay: [khayMoi()], dang: 0, nuoc: {}, ghiChu: '', ...maMoi() });
