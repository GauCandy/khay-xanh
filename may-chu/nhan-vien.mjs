// Việc của nhân viên trong một buổi: lên món gì, nấu bao nhiêu, đóng hộp đơn nào, giao đơn nào, món nào hết.
import { chay, giaoDich, mot, nhieu } from './csdl.mjs';
import { caiDat, ghiCaiDat } from './cai-dat.mjs';
import { CAC_CA, bayGio, cacBuoiNhan, cuaCa, cungBuoi, docBuoi, hetGiao, laNgayNghi, maBuoi, maNgay, mocGio, soBuoi, tenBuoi } from './gio.mjs';
import { chuyenTrangThai, donCuaBuoi, motDon } from './don-hang.mjs';
import { conSuat, daLenMon, monCuaBuoi, taMon } from './khoi-dau.mjs';
import { Loi, soNguyen } from './loi.mjs';
import { NUOC } from './mau.mjs';
import { loi } from './loi-co-y.mjs';
import { ghiNhatKy } from './nhat-ky.mjs';

/** Buổi nhân viên đang làm: buổi của hôm nay chưa giao xong, không thì buổi kế tiếp. */
export function buoiLam() {
  const cd = caiDat();
  const nay = maNgay();
  const luc = bayGio();
  const coDon = (ca, loc) => Boolean(mot(`SELECT 1 FROM don WHERE ngay = ? AND ca = ? AND trang_thai ${loc} LIMIT 1`, nay, ca));
  // Ngày nghỉ hay buổi đã tắt mà trót nhận đơn thì vẫn phải làm
  const cac = CAC_CA.filter((ca) => (cd.caBan.includes(ca) && !laNgayNghi(nay, cd)) || coDon(ca, "<> 'huy'"));
  // Hết giờ giao trưa mà còn phiếu dở thì ở lại buổi trưa, muộn nhất là tới lúc chốt đơn tối
  const dang = cac.find((ca, i) => i === cac.length - 1 || luc < mocGio(nay, hetGiao(cd, ca)) || (luc < mocGio(nay, cuaCa(cd, cac[i + 1]).chotDon) && coDon(ca, "IN ('moi', 'dang_lam', 'cho_giao', 'dang_giao')")));
  if (dang) return { ngay: nay, ca: dang };
  const [toi] = cacBuoiNhan(cd);
  return toi ? { ngay: toi.ngay, ca: toi.ca } : { ngay: nay, ca: cd.caBan[0] };
}
/** Mã buổi trên địa chỉ, trống là buổi đang làm. */
export const layBuoi = (s) => { if (!s) return buoiLam(); const b = docBuoi(s); if (!b) throw new Loi(400, 'Buổi không hợp lệ.'); return b; };

/** toi: người đang xem, để đếm phiếu chính người đó đang mang (toiMang) ở từng buổi. */
export function xemBuoi(buoi, toi) {
  const { ngay, ca } = buoi;
  const cd = caiDat();
  const tongMon = nhieu(`SELECT m.mon_id AS id, m.ten, m.loai, SUM(CASE WHEN m.loai = 'nuoc' AND ${Number(loi('L10'))} THEN 1 ELSE m.sl END) AS sl,
      SUM(CASE WHEN d.trang_thai IN ('moi', 'dang_lam') THEN m.sl ELSE 0 END) AS conLam
    FROM don_mon m JOIN don_dong g ON g.id = m.dong_id JOIN don d ON d.id = g.don_id
    WHERE d.ngay = ? AND d.ca = ? AND d.trang_thai <> 'huy' AND m.sl > 0 GROUP BY m.mon_id, m.ten, m.loai
    ORDER BY CASE m.loai WHEN 'com' THEN 0 WHEN 'man' THEN 1 WHEN 'rau' THEN 2 WHEN 'canh' THEN 3 ELSE 4 END, sl DESC, m.ten`, ngay, ca).map((m) => ({ ...m }));
  const cacBuoi = nhieu(`SELECT ngay, ca, COUNT(*) AS don, SUM(trang_thai IN ('moi', 'dang_lam', 'cho_giao', 'dang_giao')) AS conDo,
      SUM(trang_thai IN ('moi', 'dang_lam')) AS conBep, SUM(trang_thai = 'cho_giao') AS choGiao, COUNT(*) FILTER (WHERE trang_thai = 'dang_giao' AND nguoi_giao_id = ?) AS toiMang
    FROM don WHERE ngay >= ? AND trang_thai <> 'huy' GROUP BY ngay, ca`, toi?.id ?? 0, maNgay(bayGio() - 7 * 864e5)).map((d) => ({ ...d }));
  // Hôm nay có bán thì luôn đủ các buổi để bấm qua lại, kể cả buổi chưa có đơn nào
  const homNay = laNgayNghi(maNgay(), cd) ? [] : cd.caBan.map((c) => ({ ngay: maNgay(), ca: c }));
  for (const b of [...homNay, buoiLam(), ...cacBuoiNhan(cd), buoi]) if (!cacBuoi.some((d) => cungBuoi(d, b))) cacBuoi.push({ ngay: b.ngay, ca: b.ca, don: 0, conDo: 0, conBep: 0, choGiao: 0, toiMang: 0 });
  const { chotDon, meGiao } = cuaCa(cd, ca);
  const dangNhan = cacBuoiNhan(cd);
  // Khung giờ đã bỏ trong Cài đặt mà còn đơn thì vẫn phải hiện, không thì đơn đó không ai thấy
  const meCu = nhieu("SELECT me_id AS id, MIN(me_tu) AS tu, MAX(me_den) AS den FROM don WHERE ngay = ? AND ca = ? AND trang_thai <> 'huy' GROUP BY me_id", ngay, ca).filter((m) => !meGiao.some((x) => x.id === m.id)).map((m) => ({ ...m }));
  return {
    luc: bayGio(), ma: maBuoi(buoi), ngay, ca, buoiLam: maBuoi(buoiLam()), cacBuoi: cacBuoi.sort(soBuoi).map((b) => ({ ma: maBuoi(b), ...b, daLen: daLenMon(b), nhan: dangNhan.some((x) => cungBuoi(x, b)) })), chotDon, meGiao: [...meGiao, ...meCu],
    conSuat: conSuat(buoi), nganHang: cd.nganHang.ma ? cd.nganHang : null, don: donCuaBuoi(buoi), tongMon,
  };
}

/** Mã các món đã báo hết trong buổi, kể cả món báo hết xong thì cất luôn: phiếu đang chờ món đó vẫn phải gọi khách. */
const maHet = ({ ngay, ca }) => nhieu('SELECT mon_id FROM het_mon WHERE ngay = ? AND ca = ?', ngay, ca).map((x) => x.mon_id);
/** Tên món đã báo hết nằm trong phiếu, trừ phần bếp còn giữ cho phiếu đó. */
function monDaHet(d) {
  const het = maHet(d);
  return [...new Set(d.dong.flatMap((g) => g.mon).filter((m) => !m.du && het.includes(m.id)).map((m) => m.ten))];
}
/** Chuyển một đơn. het: món đã hết nằm trong phiếu, vì máy khác vừa báo hết thì máy đang bấm có khi chưa kịp biết. */
export function chuyenMot(toi, id, yc) {
  const d = chuyenTrangThai(toi, id, yc);
  return { don: d, het: monDaHet(d) };
}
/** Chuyển nhiều đơn cùng lúc. Đơn nào không chuyển được thì bỏ qua và báo lại, các đơn khác vẫn xong. */
export function chuyenNhieu(toi, { ids, tu, den }) {
  if (!Array.isArray(ids) || !ids.length || !ids.every((i) => soNguyen(i, 1, Number.MAX_SAFE_INTEGER))) throw new Loi(400, 'Chưa chọn đơn nào.');
  if (ids.length > 200) throw new Loi(400, 'Mỗi lượt chuyển nhiều nhất 200 đơn.');
  const xong = [];
  const hong = [];
  for (const id of new Set(ids)) {
    try { xong.push(chuyenTrangThai(toi, id, { tu, den })); } catch (e) { if (!(e instanceof Loi)) throw e; hong.push({ id, ...e.than }); }
  }
  return { xong, hong, het: Object.fromEntries(xong.map((d) => [d.id, monDaHet(d)]).filter(([, ds]) => ds.length)) };
}

/** Món trong phiếu vừa hết, nhân viên hỏi khách xong thì ghi vào đơn để mọi máy, tem và đơn của khách cùng đổi.
 *  cac: [{ dong, vt, tu, viec, sang }], dong và vt chỉ món nào trong đơn, tu là món người bấm đang thấy ở đó.
 *  viec: 'doi' lấy món sang thay vào, 'bo' khách thôi lấy món đó, 'con' bếp vẫn còn phần cho phiếu này, 'lui' gỡ lần ghi gần nhất. */
export function doiMonPhieu(toi, id, { cac }) {
  if (!Array.isArray(cac) || !cac.length || cac.length > 100 || !cac.every((x) => soNguyen(x?.dong, 1, Number.MAX_SAFE_INTEGER) && soNguyen(x.vt, 0, 100))) throw new Loi(400, 'Chưa chọn món nào.');
  return giaoDich(() => {
    const d = mot('SELECT * FROM don WHERE id = ?', id);
    if (!d) throw new Loi(404, 'Không tìm thấy đơn này.');
    if (!['moi', 'dang_lam'].includes(d.trang_thai)) throw new Loi(409, `Phiếu số ${d.so} đã đóng hộp xong hoặc đã huỷ nên không đổi món được nữa.`, { ma: 'sai-buoc' });
    const ban = new Map(monCuaBuoi(d).map((m) => [m.id, m]));
    for (const { dong, vt, tu, viec, sang } of cac) {
      const m = mot('SELECT m.mon_id AS id, m.ten, m.loai, m.sl, m.du, m.truoc, g.gia, g.tuy, g.tuy_chu AS tuyChu FROM don_mon m JOIN don_dong g ON g.id = m.dong_id WHERE g.don_id = ? AND g.id = ? AND m.thu_tu = ?', id, dong, vt);
      if (!m || m.loai === 'com' || m.id !== tu || (!m.sl && viec !== 'lui')) throw new Loi(409, `Phiếu số ${d.so} vừa có máy khác đổi món. Xem lại phiếu rồi bấm lại.`, { ma: 'da-doi', don: motDon(id, true) });
      const { truoc, loai, ...nay } = m;
      const cu = truoc ? JSON.parse(truoc) : [];
      const thay = ban.get(sang);
      if (viec === 'doi' && (thay?.loai !== loai || thay.het)) throw new Loi(409, `${thay?.het ? `${thay.ten} cũng vừa hết` : 'Món thay phải cùng loại và đang bán buổi này'}. Chọn món khác nhé.`, { ma: 'het-mon' });
      const moi = viec === 'lui' ? cu.pop()
        : viec === 'doi' ? { id: thay.id, ten: thay.ten, sl: m.sl, du: 0, gia: loai === 'nuoc' ? thay.gia : m.gia, tuy: '', tuyChu: '' } // ly nước thay pha như thường
          : viec === 'bo' ? { ...nay, sl: 0, du: 0 } : viec === 'con' ? { ...nay, du: 1 } : null;
      if (!moi) throw new Loi(400, 'Không rõ phải làm gì với món này.');
      if (viec !== 'lui') cu.push(nay);
      chay('UPDATE don_mon SET mon_id = ?, ten = ?, sl = ?, du = ?, truoc = ? WHERE dong_id = ? AND thu_tu = ?', moi.id, moi.ten, moi.sl, moi.du, cu.length ? JSON.stringify(cu) : '', dong, vt);
      if (loai === 'nuoc') chay('UPDATE don_dong SET ten = ?, gia = ?, sl = ?, tuy = ?, tuy_chu = ? WHERE id = ?', moi.ten, moi.gia, moi.sl, moi.tuy, moi.tuyChu, dong);
    }
    // Cơm bán theo suất nên đổi món không đổi tiền, chỉ ly nước là tính lại
    const { tien, con } = mot('SELECT SUM(gia * sl) AS tien, SUM(sl) AS con FROM don_dong WHERE don_id = ?', id);
    const rong = mot("SELECT 1 FROM don_dong g WHERE g.don_id = ? AND g.loai = 'suat' AND NOT EXISTS (SELECT 1 FROM don_mon m WHERE m.dong_id = g.id AND m.sl > 0)", id);
    if (!con || rong) throw new Loi(409, `${con ? 'Khay này' : `Phiếu số ${d.so}`} chỉ có món này. Khách thôi lấy thì huỷ đơn, hoặc đổi sang món khác.`);
    chay('UPDATE don SET tien_mon = ?, tong = ?, sua_luc = ?, thu_luc = NULL WHERE id = ?', tien, tien + d.tien_ship, bayGio(), id);
    if (tien !== d.tien_mon) ghiNhatKy(toi, 'Đổi nước trong đơn', `Phiếu số ${d.so}, buổi ${tenBuoi(d)}, tổng từ ${d.tong}đ thành ${tien + d.tien_ship}đ`);
    return { don: motDon(id, true) };
  });
}

/** Nhớ phiếu nào đã in tem. dau tóm tắt chữ trên tem lúc in: sau đó khách sửa nơi nhận hay đổi món thì dấu lệch đi, trang nhắc in lại. */
export function daInTem({ cac }) {
  if (!Array.isArray(cac) || cac.length > 500 || !cac.every((x) => soNguyen(x?.id, 1, Number.MAX_SAFE_INTEGER) && typeof x.dau === 'string' && /^[a-z0-9]{1,16}$/.test(x.dau))) throw new Loi(400, 'Danh sách tem không hợp lệ.');
  giaoDich(() => { for (const x of cac) chay('UPDATE don SET tem = ? WHERE id = ?', x.dau, x.id); });
  return {};
}

// ---------- Lên món ----------
/** Mọi món trong kho kèm: ban là đang bán buổi này (món ăn đã lên, nước đang bật), het là đã báo hết, donCho là số phiếu chưa đóng hộp có món đó. daHet: mã mọi món đã báo hết, cả món đã cất. */
export function xemMon(buoi) {
  const { ngay, ca } = buoi;
  const dem = new Map(nhieu(`SELECT m.mon_id AS id, COUNT(DISTINCT d.id) AS don FROM don_mon m JOIN don_dong g ON g.id = m.dong_id JOIN don d ON d.id = g.don_id
    WHERE d.ngay = ? AND d.ca = ? AND d.trang_thai IN ('moi', 'dang_lam') AND m.sl > 0 AND m.du = 0 GROUP BY m.mon_id`, ngay, ca).map((x) => [x.id, x.don]));
  const ban = new Map(monCuaBuoi(buoi).map((m) => [m.id, m]));
  // Món ăn quản trị đã ngừng thì không còn để lên. Nước đang tắt vẫn phải thấy để bật lại khi tới mùa
  const kho = nhieu("SELECT * FROM mon WHERE da_xoa = 0 AND (dang_ban = 1 OR loai = 'nuoc') ORDER BY thu_tu, ten").map(taMon);
  return {
    ma: maBuoi(buoi), ngay, ca, daLen: daLenMon(buoi), mau: buoiMau(buoi), daHet: maHet(buoi),
    mon: kho.map((m) => ({ ...m, ban: ban.has(m.id), het: Boolean(ban.get(m.id)?.het), donCho: dem.get(m.id) ?? 0 })),
  };
}
/** Buổi gần nhất trước đó đã lên món (có món mặn, như daLenMon), cùng ca thì ưu tiên, để lấy lại cho nhanh. null là chưa có buổi nào. */
function buoiMau({ ngay, ca }) {
  const b = mot(`SELECT l.ngay, l.ca, COUNT(*) AS so FROM lich_mon l JOIN mon m ON m.id = l.mon_id WHERE m.da_xoa = 0 AND m.dang_ban = 1 AND m.loai <> 'nuoc'
    AND (l.ngay < ?1 OR (l.ngay = ?1 AND ?2 = 'toi' AND l.ca = 'trua')) GROUP BY l.ngay, l.ca HAVING SUM(m.loai = 'man') ORDER BY l.ca = ?2 DESC, l.ngay DESC LIMIT 1`, ngay, ca);
  return b ? { ma: maBuoi(b), ...b } : null;
}
const conSua = (b) => { if (b.ngay < maNgay()) throw new Loi(409, 'Buổi này đã qua nên không đổi món được nữa.'); return b; };
const xoaDong = (bang, b, id) => chay(`DELETE FROM ${bang} WHERE ngay = ? AND ca = ? AND mon_id = ?`, b.ngay, b.ca, id);
/** Cất món thì giữ dấu báo hết, bếp còn phải theo dấu đó mà gọi khách. Lên lại thì mới bỏ dấu. */
const catMon = (b, id) => xoaDong('lich_mon', b, id);
/** Món có lại thì phiếu nào cũng còn phần, bỏ dấu giữ phần để lần hết sau hỏi lại từ đầu. */
const coLai = (b, id) => { xoaDong('het_mon', b, id); chay('UPDATE don_mon SET du = 0 WHERE du = 1 AND mon_id = ? AND dong_id IN (SELECT g.id FROM don_dong g JOIN don d ON d.id = g.don_id WHERE d.ngay = ? AND d.ca = ?)', id, b.ngay, b.ca); };
/** Món vừa đưa lên là món mới có, nên dấu báo hết còn sót từ trước phải bỏ. Món vốn đang ở trên quầy thì giữ dấu. */
const duaLen = (b, id) => { if (chay('INSERT INTO lich_mon (ngay, ca, mon_id) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', b.ngay, b.ca, id).changes) coLai(b, id); };
/** Đưa một món lên quầy hoặc cất đi. Món ăn thì chỉ cho buổi đó, nước thì giữ nguyên tới lần bấm sau. */
export function lenMon(toi, id, { buoi, ban }) {
  if (typeof ban !== 'boolean') throw new Loi(400, 'Thiếu trạng thái lên hay cất món.');
  const b = layBuoi(buoi);
  const m = mot('SELECT * FROM mon WHERE id = ? AND da_xoa = 0', id);
  if (!m) throw new Loi(404, 'Không có món này.');
  if (m.loai === 'nuoc') {
    if (Boolean(m.dang_ban) !== ban) { chay('UPDATE mon SET dang_ban = ? WHERE id = ?', Number(ban), id); ghiNhatKy(toi, ban ? 'Bán lại nước' : 'Ngừng bán nước', m.ten); }
  } else {
    conSua(b);
    if (ban && !m.dang_ban) throw new Loi(409, `Quản trị đang ngừng bán ${m.ten}.`);
    (ban ? duaLen : catMon)(b, id);
  }
  return xemMon(b);
}
/** Lấy lại đúng các món của một buổi trước. Món đang có ở buổi này mà buổi kia không bán thì cất đi. */
export function chepMon(toi, { buoi, tu }) {
  const b = conSua(layBuoi(buoi));
  const nguon = docBuoi(tu);
  if (!nguon) throw new Loi(400, 'Buổi không hợp lệ.');
  return giaoDich(() => {
    const cua = (x, loc = '') => nhieu(`SELECT l.mon_id AS id FROM lich_mon l JOIN mon m ON m.id = l.mon_id WHERE l.ngay = ? AND l.ca = ? AND m.loai <> 'nuoc'${loc}`, x.ngay, x.ca).map((d) => d.id);
    const ds = cua(nguon, ' AND m.da_xoa = 0 AND m.dang_ban = 1');
    if (!ds.length) throw new Loi(409, `Buổi ${tenBuoi(nguon)} chưa lên món nào.`);
    for (const id of cua(b)) if (!ds.includes(id)) catMon(b, id);
    for (const id of ds) duaLen(b, id);
    return xemMon(b);
  });
}
export function baoHet(toi, id, { buoi, het }) {
  if (typeof het !== 'boolean') throw new Loi(400, 'Thiếu trạng thái hết hay còn.');
  const m = mot('SELECT ten FROM mon WHERE id = ? AND da_xoa = 0', id);
  if (!m) throw new Loi(404, 'Không có món này.');
  const b = layBuoi(buoi);
  if (toi.vai_tro === 'quan_tri') ghiNhatKy(toi, het ? 'Báo hết món' : 'Báo còn món', `${m.ten}, buổi ${tenBuoi(b)}`);
  if (het) chay('INSERT INTO het_mon (ngay, ca, mon_id, nguoi_id, luc) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', b.ngay, b.ca, id, toi.id, bayGio());
  else coLai(b, id);
  return xemMon(b);
}

/** Nhân viên chụp món hôm nay thay ảnh cũ. anh là tên trả về từ chỗ tải hình lên, trống là bỏ ảnh; nước có sẵn ảnh trong img/nuoc thì về lại ảnh đó. */
export function doiAnh(toi, id, { buoi, anh }) {
  const m = mot('SELECT ten FROM mon WHERE id = ? AND da_xoa = 0', id);
  if (!m) throw new Loi(404, 'Không có món này.');
  if (typeof anh !== 'string' || (anh && !/^tai-len\/[a-z0-9]+\.(webp|png|jpg)$/.test(anh))) throw new Loi(400, 'Tên ảnh không hợp lệ.');
  chay('UPDATE mon SET anh_lon = ? WHERE id = ?', anh || (Object.hasOwn(NUOC, id) ? id : ''), id);
  ghiNhatKy(toi, anh ? 'Đổi ảnh chụp món' : 'Bỏ ảnh chụp món', m.ten);
  return xemMon(layBuoi(buoi));
}
/** Nghỉ đột xuất hôm nay: thôi nhận đơn, đơn đã nhận vẫn làm. Qua ngày là tự nhận lại. */
export function nghiHomNay(toi, { nghi }) {
  if (typeof nghi !== 'boolean') throw new Loi(400, 'Thiếu trạng thái nghỉ hay mở.');
  ghiCaiDat({ dongNgay: nghi ? maNgay() : '' });
  ghiNhatKy(toi, nghi ? 'Nghỉ nhận đơn hôm nay' : 'Nhận đơn lại hôm nay', '');
  return { dongNgay: caiDat().dongNgay };
}

/** Tiền một người đã thu trong buổi, để nộp lại cuối ca. */
export function caGiao(toi, { ngay, ca }) {
  const ds = nhieu("SELECT trang_thai, thanh_toan, COUNT(*) AS don, SUM(so_khay) AS suat, SUM(tong) AS tien FROM don WHERE ngay = ? AND ca = ? AND nguoi_giao_id = ? GROUP BY trang_thai, thanh_toan", ngay, ca, toi.id);
  const lay = (tt, tra) => ds.filter((d) => d.trang_thai === tt && (!tra || d.thanh_toan === tra)).reduce((t, d) => ({ don: t.don + d.don, suat: t.suat + d.suat, tien: t.tien + d.tien }), { don: 0, suat: 0, tien: 0 });
  const nop = mot('SELECT n.da_nop AS daNop, n.luc, n.ghi_chu AS ghiChu, t.ten AS nguoiNhan FROM nop_tien n LEFT JOIN tai_khoan t ON t.id = n.nguoi_nhan_id WHERE n.ngay = ? AND n.ca = ? AND n.nguoi_id = ?', ngay, ca, toi.id);
  return { ma: maBuoi({ ngay, ca }), ngay, ca, nop: nop ? { ...nop } : null, tienMat: lay('xong', 'tien_mat'), chuyenKhoan: lay('xong', 'chuyen_khoan'), khongNhan: lay('khong_nhan'), dangGiao: lay('dang_giao') };
}
