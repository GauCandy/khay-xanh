// Dữ liệu đang có trên máy này và mọi lệnh đổi trạng thái đơn. Màn hình chỉ đọc từ đây rồi vẽ.
import { goi, hetPhien, LoiGoi } from '../chung/noi-bo.js';
import { maBuoi } from '../chung/chu.js';

export const tt = {
  toi: null, man: 'bep',
  ma: '',            // mã buổi đang xem, '' là buổi đang làm để hết trưa thì tự sang tối
  buoi: null, ca: null, mon: null,
  caCu: new Map(),   // mã buổi đã qua -> tiền mình đã thu và số phiếu mình còn treo ở buổi đó
  chon: new Set(),   // số id các phiếu đang chọn trong Bếp
  lech: 0,           // giờ máy chủ trừ giờ máy này
  duocLuc: 0,        // lần tải được gần nhất, theo giờ máy này
  mat: false,
};
export const luc = () => Date.now() + tt.lech;
export const don = (id) => tt.buoi?.don.find((d) => d.id === Number(id));
export const cuaToi = (d) => d.nguoiGiao?.id === tt.toi.id;
/** Buổi a có trước buổi b không. a, b là mã buổi. */
export const truoc = (a, b) => { const moc = (ma) => ma.replace('trua', '1').replace('toi', '2'); return moc(a) < moc(b); };
/** Phiếu bếp còn phải làm. */
export const chuaXong = (d) => d.trangThai === 'moi' || d.trangThai === 'dang_lam';
/** Mã các món đã báo hết ở buổi đang xem, kể cả món báo hết xong thì cất luôn. */
export const monHet = () => new Set(tt.mon?.ma === tt.buoi.ma ? tt.mon.daHet : []);
/** Từng chỗ trong phiếu có món đã hết mà chưa hỏi khách: [{ g: khay hay ly nước, m: món }]. Phần bếp đã giữ cho phiếu thì không tính. */
export const choVuong = (d, het = monHet()) => d.dong.flatMap((g) => g.mon.filter((m) => het.has(m.id) && !m.du).map((m) => ({ g, m })));
/** Như trên, mỗi món một lần. */
export const monVuong = (d, het) => [...new Map(choVuong(d, het).map(({ m }) => [m.id, m])).values()];

let khiDoi = () => {};
/** f(tin) chạy mỗi khi dữ liệu đổi. tin.moi: các đơn vừa xuất hiện, tin.sanSang: các đơn vừa đóng xong, tin.cu: các đơn như lần xem trước, tin.roi: mã buổi vừa làm xong nên trang tự sang buổi sau. */
export const nghe = (f) => { khiDoi = f; };

/** Mạng treo thì trình duyệt đợi rất lâu mới báo lỗi. Quá 15 giây coi như mất mạng. */
function goiCoHan(cach, duong, than) {
  let hen;
  return Promise.race([
    goi(cach, duong, than),
    new Promise((_, hong) => { hen = setTimeout(() => hong(new LoiGoi(0, { loi: 'Mạng đang rất chậm nên chưa biết đã gửi được chưa. Đợi trang cập nhật rồi xem lại phiếu.' })), 15000); }),
  ]).finally(() => clearTimeout(hen));
}

// ---------- Tải ----------
let luot = 0; // dữ liệu tải từ trước một lần bấm thì đã cũ, bỏ đi
let tuTheo = ''; // buổi đang làm mà trang đang tự bám theo
export async function tai() {
  const lan = ++luot;
  const hoi = tt.ma ? `?buoi=${tt.ma}` : '';
  const { man } = tt;
  try {
    // Màn Bếp cũng cần danh sách món để biết phiếu nào vướng món vừa báo hết
    const [buoi, them] = await Promise.all([goiCoHan('GET', `/api/nv/buoi${hoi}`), goiCoHan('GET', `/api/nv/${man === 'giao' ? 'ca' : 'mon'}${hoi}`)]);
    if (lan !== luot) return;
    const maCu = tt.buoi?.ma;
    const donCu = maCu === buoi.ma ? tt.buoi.don : [];
    const cu = maCu === buoi.ma ? new Map(donCu.map((d) => [d.id, d.trangThai])) : null;
    tt.buoi = buoi;
    if (man === 'giao') { tt.ca = them; if (truoc(them.ma, buoi.buoiLam)) tt.caCu.set(them.ma, them); } else tt.mon = them;
    tt.lech = buoi.luc - Date.now();
    tt.duocLuc = Date.now();
    tt.mat = false;
    for (const id of tt.chon) if (!['moi', 'dang_lam'].includes(don(id)?.trangThai)) tt.chon.delete(id);
    khiDoi({
      moi: cu ? buoi.don.filter((d) => d.trangThai === 'moi' && !cu.has(d.id)) : [],
      sanSang: cu ? buoi.don.filter((d) => d.trangThai === 'cho_giao' && ['moi', 'dang_lam', undefined].includes(cu.get(d.id))) : [],
      cu: donCu,
      roi: !tt.ma && maCu === tuTheo && maCu !== buoi.ma ? maCu : '',
    });
    tuTheo = tt.ma ? '' : buoi.ma;
    timCaCu(buoi);
  } catch (e) {
    if (hetPhien(e)) return;
    if (lan !== luot) return;
    if (e instanceof LoiGoi && e.trangThai === 400 && tt.ma) { tt.ma = ''; await tai(); return; }
    if (!(e instanceof LoiGoi)) console.error(e);
    tt.mat = true;
    khiDoi({});
  }
}

let daTim = '';
/** Mỗi buổi mới dò lại các buổi trước một lần: phiếu còn treo ở Đang giao thì quản trị chưa nhận được tiền nộp của buổi đó. */
async function timCaCu({ cacBuoi, buoiLam }) {
  if (daTim === buoiLam) return;
  daTim = buoiLam;
  try {
    const ca = await Promise.all(cacBuoi.filter((b) => b.don && truoc(b.ma, buoiLam)).map((b) => goiCoHan('GET', `/api/nv/ca?buoi=${b.ma}`)));
    tt.caCu = new Map(ca.map((c) => [c.ma, c]));
    khiDoi({});
  } catch { daTim = ''; } // lần cập nhật sau dò lại
}

// ---------- Đổi trạng thái ----------
const chuaChac = new Map(); // phiếu gửi rồi mà mất mạng: id -> bước định chuyển tới. Lần sau thấy đã ở bước đó thì là mình, không phải ai khác
const thay = (d) => { const i = tt.buoi.don.findIndex((x) => x.id === d.id); if (i >= 0 && tt.buoi.ma === maBuoi(d)) tt.buoi.don[i] = d; };
async function mang(ids, den, viec) {
  try { const kq = await viec(); for (const id of ids) chuaChac.delete(id); return kq; } catch (e) {
    if (e.trangThai === 0) for (const id of ids) chuaChac.set(id, den);
    throw e;
  }
}

/** Chuyển một phiếu, ném lỗi nếu không được. them: { lyDo } hoặc { thanhToan }. Đơn trả về có het: tên các món đã hết nằm trong phiếu. */
export async function chuyenMot(d, den, them = {}) {
  try {
    const kq = await mang([d.id], den, () => goiCoHan('POST', `/api/nv/don/${d.id}/trang-thai`, { tu: d.trangThai, den, ...them }));
    kq.don.het = kq.het;
    thay(kq.don);
    return kq.don;
  } catch (e) {
    if (hetPhien(e)) return null;
    if (e.ma === 'da-doi') {
      const that = e.than.don;
      thay(that);
      if (chuaChac.get(d.id) === den && that.trangThai === den && (!that.nguoiGiao || cuaToi(that))) { chuaChac.delete(d.id); return that; }
    }
    throw e;
  } finally { capNhat(); }
}

/** Chuyển nhiều phiếu. Trả về { xong: [đơn], hong: [{ id, loi }] }. */
export async function chuyenNhieu(ds, den) {
  const ra = { xong: [], hong: [] };
  try {
    for (const tu of new Set(ds.map((d) => d.trangThai))) {
      const cung = ds.filter((d) => d.trangThai === tu).map((d) => d.id);
      for (let i = 0; i < cung.length; i += 200) { // máy chủ nhận mỗi lượt tối đa 200 phiếu
        const ids = cung.slice(i, i + 200);
        const kq = await mang(ids, den, () => goiCoHan('POST', '/api/nv/don/nhieu', { ids, tu, den }));
        for (const d of kq.xong) { d.het = kq.het[d.id] ?? []; thay(d); }
        ra.xong.push(...kq.xong);
        ra.hong.push(...kq.hong);
      }
    }
    return ra;
  } catch (e) { if (hetPhien(e)) return ra; throw e; } finally { capNhat(); }
}
/** Ghi món thay vào phiếu. cac: [{ dong, vt, tu, viec, sang }], xem doiMonPhieu ở máy chủ. */
export async function ghiDoiMon(d, cac) {
  try {
    const kq = await goiCoHan('PUT', `/api/nv/don/${d.id}/doi-mon`, { cac });
    thay(kq.don);
    return kq.don;
  } catch (e) { if (hetPhien(e)) return null; if (e.than?.don) thay(e.than.don); throw e; } finally { capNhat(); }
}
/** Nhớ các phiếu vừa in tem. cac: [{ id, dau }] */
export async function ghiTem(cac) {
  try {
    await goiCoHan('POST', '/api/nv/don/da-in-tem', { cac });
    for (const { id, dau } of cac) { const d = don(id); if (d) d.tem = dau; }
  } catch (e) { if (!hetPhien(e)) throw e; } finally { capNhat(); }
}
function capNhat() { luot++; khiDoi({}); tai(); }

/** Lệnh nào về món cũng trả lại cả danh sách món của buổi, nên vẽ được ngay không phải tải lại. */
async function doiMon(cach, duong, them) {
  try {
    const kq = await goiCoHan(cach, duong, { buoi: tt.buoi.ma, ...them });
    luot++;
    tt.mon = kq;
    const b = tt.buoi.cacBuoi.find((x) => x.ma === kq.ma);
    if (b) b.daLen = kq.daLen;
    khiDoi({});
  } catch (e) { if (!hetPhien(e)) throw e; }
}
export const baoHet = (id, het) => doiMon('PUT', `/api/nv/mon/${encodeURIComponent(id)}/het`, { het });
/** Đưa món lên quầy hoặc cất đi. */
export const lenMon = (id, ban) => doiMon('PUT', `/api/nv/mon/${encodeURIComponent(id)}/ban`, { ban });
/** Lấy lại đúng các món của buổi mang mã tu. */
export const chepMon = (tu) => doiMon('POST', '/api/nv/mon/chep', { tu });
/** Đổi ảnh chụp của món, '' là bỏ ảnh. */
export const doiAnh = (id, anh) => doiMon('PUT', `/api/nv/mon/${encodeURIComponent(id)}/anh`, { anh });
