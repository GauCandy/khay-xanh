// Đơn cơm: kiểm tra, tính tiền ở máy chủ, chuyển trạng thái. Giá và món trình duyệt gửi lên không bao giờ được tin.
import { setImmediate as nghiTay } from 'node:timers/promises';
import { docMa, idCuaMa } from '../public/js/chung/do-uong.js';
import { chay, giaoDich, mot, nhieu } from './csdl.mjs';
import { caiDat } from './cai-dat.mjs';
import { TEN_CA, bayGio, cacBuoiNhan, cuaCa, docBuoi, maBuoi, mocGio, tenBuoi } from './gio.mjs';
import { conSuat, daLenMon, monCuaBuoi } from './khoi-dau.mjs';
import { Loi, chuanSdt, chuoi, laSdt, loiO, soNguyen } from './loi.mjs';
import { loi as loiCoY } from './loi-co-y.mjs';
import { ghiNhatKy } from './nhat-ky.mjs';

export const TEN_TRANG_THAI = {
  moi: 'Mới đặt', dang_lam: 'Đang đóng hộp', cho_giao: 'Chờ giao', dang_giao: 'Đang giao', xong: 'Đã giao', khong_nhan: 'Không nhận', huy: 'Đã huỷ', // trùng với public/js/chung/chu.js
};
/** Nhân viên chuyển được từ trạng thái nào sang trạng thái nào. Có cả lùi một bước, phòng khi bấm nhầm. */
export const CHUYEN = {
  moi: ['dang_lam', 'huy'],
  dang_lam: ['cho_giao', 'moi', 'huy'],
  cho_giao: ['dang_giao', 'dang_lam', 'huy'],
  dang_giao: ['xong', 'khong_nhan', 'cho_giao'],
  xong: [], khong_nhan: [], huy: [],
};
/** Khách tự ra quầy lấy thì đưa cơm, thu tiền tại chỗ, không qua bước đang giao. */
const CHUYEN_TAI_QUAY = { cho_giao: ['xong', 'khong_nhan'] };

// ---------- Đọc ----------
const thuongDau = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const COT = `SELECT d.*, g.ten AS ten_giao, g.sdt AS sdt_giao, CASE WHEN t.email_khach <> '' THEN d.email ELSE t.email END AS tk_email, t.email_khach <> '' AS tk_khach, t.ten AS tk_ten, t.loai AS tk_loai, t.ma_so AS tk_ma_so, dg.sao, dg.loi AS loi_dg
  FROM don d JOIN tai_khoan t ON t.id = d.tai_khoan_id LEFT JOIN tai_khoan g ON g.id = d.nguoi_giao_id LEFT JOIN danh_gia dg ON dg.don_id = d.id AND d.trang_thai = 'xong'`;

export const conHuyDuoc = (d) => d.trang_thai === 'moi' && bayGio() < mocGio(d.ngay, cuaCa(caiDat(), d.ca).chotDon) + (loiCoY('L13') ? 15 * 60000 : 0);

/** Món, dòng và sự kiện của cả loạt đơn chỉ hỏi ba câu lệnh. Hỏi từng đơn thì xuất cả năm chặn máy chủ hơn mười giây.
 *  noiBo: kèm tài khoản người đặt, chỉ dành cho nhân viên. */
function taCacDon(ds, noiBo) {
  const ids = JSON.stringify(ds.map((d) => d.id));
  const gom = (sql) => {
    const ra = new Map();
    for (const { cua, ...x } of nhieu(sql, ids)) if (ra.has(cua)) ra.get(cua).push(x); else ra.set(cua, [x]);
    return ra;
  };
  const DON = 'IN (SELECT value FROM json_each(?))';
  const kem = {
    dong: gom(`SELECT don_id AS cua, id, loai, muc_id, ten, gia, sl, tuy, tuy_chu, cua AS cua_ai FROM don_dong WHERE don_id ${DON} ORDER BY id`),
    mon: gom(`SELECT m.dong_id AS cua, m.mon_id AS id, m.ten, m.loai, m.sl, m.thu_tu AS vt, m.truoc, m.du FROM don_dong g JOIN don_mon m ON m.dong_id = g.id WHERE g.don_id ${DON} ORDER BY m.dong_id, m.thu_tu`),
    suKien: gom(noiBo ? `SELECT s.don_id AS cua, s.trang_thai AS trangThai, s.luc, t.ten AS nguoi, s.ghi_chu AS ghiChu FROM don_su_kien s LEFT JOIN tai_khoan t ON t.id = s.nguoi_id WHERE s.don_id ${DON} ORDER BY s.id`
      : `SELECT don_id AS cua, trang_thai AS trangThai, luc FROM don_su_kien WHERE don_id ${DON} ORDER BY id`),
  };
  return ds.map((d) => taDon(d, noiBo, kem));
}
function taDon(d, noiBo, kem) {
  const dong = (kem.dong.get(d.id) ?? []).filter((g) => g.sl).map((g) => { // 0 ly là nước đã hết mà khách thôi lấy
    // Món hết sau lúc đặt: goc là món khách đặt lúc đầu, bo là những món khách thôi lấy, kể cả cơm khi khách chọn không lấy cơm
    const tat = (kem.mon.get(g.id) ?? []).map(({ truoc, vt, du, ...m }) => { const cu = truoc ? JSON.parse(truoc)[0].ten : m.ten; return { ...m, ...(cu !== m.ten && { goc: cu }), ...(noiBo && { vt, du: Boolean(du) }) }; });
    const mon = tat.filter((m) => m.sl);
    const bo = tat.filter((m) => !m.sl).map((m) => ({ ten: m.goc ?? m.ten, loai: m.loai }));
    return {
      ...(noiBo && { id: g.id }), ...(bo.length && { bo }), loai: g.loai, mucId: g.muc_id, ten: g.tuy_chu ? `${g.ten} (${thuongDau(g.tuy_chu)})` : g.ten, tenGon: g.ten, gia: g.gia, sl: g.sl, tuy: g.tuy, tuyChu: g.tuy_chu, cua: g.cua_ai, mon,
      chiTiet: g.loai === 'suat' ? [...mon.map((m, i) => `${m.sl > 1 ? `${m.sl} phần ` : ''}${i || m.sl > 1 ? thuongDau(m.ten) : m.ten}${m.goc ? ` (thay ${thuongDau(m.goc)})` : ''}`), ...bo.map((m) => `không lấy ${thuongDau(m.ten)}`)].join(', ') : '',
    };
  });
  return {
    id: d.id, so: d.so, ngay: d.ngay, ca: d.ca, kieu: d.kieu, chotDon: cuaCa(caiDat(), d.ca).chotDon, me: { id: d.me_id, tu: d.me_tu, den: d.me_den }, diemId: d.diem_id, noi: d.noi, phong: d.phong,
    ten: d.ten, sdt: d.sdt, ghiChu: d.ghi_chu, ...(d.email && { email: d.email, daGuiThu: Boolean(d.thu_luc) }), dong,
    soKhay: d.so_khay, tienMon: d.tien_mon, suat: d.suat, phi: d.phi, tienShip: d.tien_ship, tong: d.tong,
    trangThai: d.trang_thai, lyDo: d.ly_do, thanhToan: d.thanh_toan, taoLuc: d.tao_luc, suaLuc: d.sua_luc,
    nguoiGiao: d.nguoi_giao_id ? { id: d.nguoi_giao_id, ten: d.ten_giao, sdt: d.sdt_giao } : null,
    danhGia: d.sao ? { sao: d.sao, loi: d.loi_dg } : null,
    suKien: kem.suKien.get(d.id) ?? [],
    huyDuoc: conHuyDuoc(d),
    ...(noiBo && { tem: d.tem, taiKhoan: { id: d.tai_khoan_id, khach: Boolean(d.tk_khach), email: d.tk_email, ten: d.tk_ten, loai: d.tk_loai, maSo: d.tk_ma_so } }),
  };
}
export const donCua = (tkId) => taCacDon(nhieu(`${COT} WHERE d.tai_khoan_id = ? ORDER BY d.id DESC LIMIT 100`, tkId));
export const donCuaBuoi = ({ ngay, ca }) => taCacDon(nhieu(`${COT} WHERE d.ngay = ? AND d.ca = ? ORDER BY d.so`, ngay, ca), true);
export function motDon(id, noiBo) {
  const d = mot(`${COT} WHERE d.id = ?`, id);
  return d ? taCacDon([d], noiBo)[0] : null;
}
function dieuKien({ tu, den, ca, trangThai, thanhToan, tim, tkId }) {
  const dk = ['d.ngay >= ?', 'd.ngay <= ?'];
  const so = [tu, den];
  if (ca) { dk.push('d.ca = ?'); so.push(ca); }
  if (trangThai) { dk.push('d.trang_thai = ?'); so.push(trangThai); }
  if (thanhToan) { dk.push("d.trang_thai = 'xong' AND d.thanh_toan = ?"); so.push(thanhToan); }
  if (tkId) { dk.push('d.tai_khoan_id = ?'); so.push(tkId); }
  if (/^\d{1,3}$/.test(tim)) { dk.push('d.so = ?'); so.push(Number(tim)); } // số ngắn là số phiếu, dài hơn mới là số điện thoại
  else if (tim) {
    dk.push('(khong_dau(d.ten) LIKE ? OR d.sdt LIKE ? OR khong_dau(d.noi) LIKE ? OR khong_dau(CASE t.email_khach WHEN \'\' THEN t.email ELSE d.email END) LIKE ? OR CAST(d.so AS TEXT) = ?)');
    const t = `%${tim.replace(/[%_]/g, '')}%`;
    // Chỉ dò số điện thoại khi gõ toàn số, không thì "phòng 2" khớp mọi số có chữ số 2
    so.push(t, /^[\d\s.+()-]*\d[\d\s.+()-]*$/.test(tim) ? `%${chuanSdt(tim).replace(/\D/g, '')}%` : '', t, t, tim);
  }
  return [`WHERE ${dk.join(' AND ')}`, so];
}
const MOI_TRUOC = 'ORDER BY d.ngay DESC, d.ca, d.so DESC'; // 'toi' đứng trước 'trua' theo bảng chữ cái, đúng là buổi muộn hơn trong ngày
/** Lọc cho trang quản trị. Trả về { don, tong } với tong là số đơn khớp. */
export function timDon({ boQua = 0, lay = 50, ...dieu }) {
  const [loc, so] = dieuKien(dieu);
  return {
    don: taCacDon(nhieu(`${COT} ${loc} ${MOI_TRUOC} LIMIT ? OFFSET ?`, ...so, lay, boQua), true),
    ...mot(`SELECT COUNT(*) AS tong, COALESCE(SUM(d.trang_thai = 'huy'), 0) AS tongHuy, COALESCE(SUM(CASE WHEN d.trang_thai <> 'huy' THEN d.tong END), 0) AS tongTien,
      COALESCE(SUM(CASE WHEN d.trang_thai = 'xong' THEN d.tong END), 0) AS daThu, COALESCE(SUM(CASE WHEN d.trang_thai = 'xong' AND d.thanh_toan = 'tien_mat' THEN d.tong END), 0) AS tienMat, COALESCE(SUM(CASE WHEN d.trang_thai = 'khong_nhan' THEN d.tong END), 0) AS matThu FROM don d JOIN tai_khoan t ON t.id = d.tai_khoan_id ${loc}`, ...so),
  };
}
/** Mọi đơn khớp, trả từng đợt 500 đơn. Giữa hai đợt thì nhường máy cho người khác, vì xuất cả năm mất vài giây. */
export async function* moiDon(dieu) {
  const [loc, so] = dieuKien(dieu);
  const ma = nhieu(`SELECT d.id FROM don d JOIN tai_khoan t ON t.id = d.tai_khoan_id ${loc} ${MOI_TRUOC}`, ...so).map((d) => d.id);
  for (let i = 0; i < ma.length; i += 500) {
    yield* taCacDon(nhieu(`${COT} WHERE d.id IN (SELECT value FROM json_each(?)) ${MOI_TRUOC}`, JSON.stringify(ma.slice(i, i + 500))), true);
    await nghiTay();
  }
}

// ---------- Đặt ----------
/** Kiểm tra các khay và nước theo thực đơn của buổi, trả về các dòng đã có giá. */
function dungDong(yc, cd, buoi) {
  const ban = new Map(monCuaBuoi(buoi).map((m) => [m.id, m]));
  const hong = (loi, them) => new Loi(409, loi, them);
  const lay = (id, loai) => {
    const m = ban.get(id);
    if (!m || !loai.includes(m.loai)) throw hong('Thực đơn vừa đổi, có món trong khay không còn bán. Xem lại khay rồi đặt lại.', { ma: 'doi-thuc-don', mon: typeof id === 'string' ? [id.slice(0, 80)] : [] });
    return m;
  };
  if (!Array.isArray(yc.khay) || !yc.nuoc || typeof yc.nuoc !== 'object') throw new Loi(400, 'Đơn gửi lên thiếu phần món.');
  if (yc.khay.length > cd.toiDaKhay) throw new Loi(400, `Mỗi đơn tối đa ${cd.toiDaKhay} khay.`);
  const dung = [];
  const dong = yc.khay.map((k, i) => {
    const muc = mot('SELECT * FROM muc_suat WHERE id = ? AND dang_ban = 1', chuoi(k?.muc, 80));
    if (!muc) throw hong('Mức suất này không còn bán. Chọn lại mức suất.', { ma: 'doi-thuc-don', mon: [] });
    if (!Array.isArray(k.mon) || k.mon.length > 10) throw new Loi(400, 'Khay cơm gửi lên không hợp lệ.');
    const mon = k.mon.map((id) => lay(id, ['man', 'rau']));
    if (!mon.length) throw new Loi(400, `Khay ${i + 1} chưa có món nào.`);
    for (const [loai, ten] of [['man', 'món mặn'], ['rau', 'rau']]) if (mon.filter((m) => m.loai === loai).length > muc[loai]) throw new Loi(400, `Khay ${i + 1} nhiều ${ten} hơn mức suất đã chọn.`);
    const canh = k.canh ? lay(k.canh, ['canh']) : null;
    const com = k.com ?? 1; // trang mở từ trước khi có chỗ chọn cơm thì không gửi ô này
    if (!soNguyen(com, 0, cd.toiDaCom)) throw new Loi(400, `Mỗi khay lấy nhiều nhất ${cd.toiDaCom} phần cơm.`);
    dung.push(...mon, ...(canh ? [canh] : []));
    const gom = new Map();
    for (const m of mon) gom.set(m.id, { id: m.id, ten: m.ten, loai: m.loai, sl: (gom.get(m.id)?.sl ?? 0) + 1 });
    return {
      loai: 'suat', mucId: muc.id, ten: yc.khay.length > 1 ? `Khay ${i + 1}` : 'Khay cơm', gia: muc.gia, sl: 1, cua: chuoi(k.cua, 30),
      mon: [{ id: 'com-trang', ten: 'Cơm trắng', loai: 'com', sl: com }, ...(canh ? [{ id: canh.id, ten: canh.ten, loai: 'canh', sl: 1 }] : []), ...gom.values()],
    };
  });
  let coc = 0;
  for (const [ma, sl] of Object.entries(yc.nuoc)) {
    if (!soNguyen(sl, 1, 50)) throw new Loi(400, 'Số ly nước không hợp lệ.');
    const m = lay(idCuaMa(ma), ['nuoc']);
    const ly = docMa(m, ma, cd.themNuoc);
    if (!ly) throw hong(`Lựa chọn cho ${m.ten} vừa đổi. Bỏ ly đó ra rồi chọn lại.`, { ma: 'doi-thuc-don', mon: [m.id] });
    coc += sl;
    dung.push(m);
    dong.push({ loai: 'nuoc', mucId: null, ten: m.ten, gia: m.gia + ly.them, sl, tuy: ma.slice(m.id.length + 1), tuyChu: ly.chu, mon: [{ id: m.id, ten: m.ten, loai: 'nuoc', sl }] });
  }
  if (coc > cd.toiDaNuoc + Number(loiCoY('L01'))) throw new Loi(400, `Mỗi đơn tối đa ${cd.toiDaNuoc} ly nước.`);
  if (!dong.length) throw new Loi(400, 'Phiếu đang trống. Chọn ít nhất một món.');
  const het = [...new Set(dung.filter((m) => m.het))];
  if (het.length) throw hong(`${het.map((m) => m.ten).join(', ')} vừa hết. Đổi món khác rồi đặt lại.`, { ma: 'het-mon', mon: het.map((m) => m.id) });
  return dong;
}

/** Kiểm phần nơi nhận của một đơn: chỗ nào, mấy giờ, gọi ai. Dùng lúc đặt và lúc khách sửa lại nơi nhận. */
function noiNhan(toi, yc, cd, ca) {
  const diem = mot('SELECT * FROM diem_giao WHERE id = ? AND da_xoa = 0 AND dang_dung = 1', chuoi(yc.diemId, 80));
  const me = cuaCa(cd, ca).meGiao.find((m) => m.id === yc.meId);
  const ten = chuoi(yc.ten, 40) || (toi.email_khach && toi.ten); // khách không cần tài khoản thì chỉ bắt buộc có email
  const sdt = chuanSdt(yc.sdt);
  const phong = chuoi(yc.phong, 60);
  const o = {};
  const mat = !diem && chuoi(yc.diemId, 80); // chỗ khách đang thấy trên trang mà quản trị vừa tắt
  if (!diem) o.diem = mat ? 'Nơi này vừa ngừng nhận cơm. Chọn nơi khác nhé.' : 'Chọn nơi bạn muốn nhận cơm.';
  else if (diem.danh_cho !== 'tat_ca' && toi.vai_tro === 'nguoi_dung' && (toi.loai !== diem.danh_cho || !toi.duyet)) o.diem = diem.danh_cho === 'giao_vien' ? 'Nơi này chỉ giao cho thầy cô đã được căng tin xác nhận.' : 'Nơi này chỉ giao cho sinh viên.';
  else if (diem.hoi && !phong) o.phong = 'Ghi rõ phòng để bạn ship tìm đúng chỗ.';
  if (!me) o.me = 'Chọn giờ nhận cơm.';
  if (!ten) o.ten = 'Nhập tên để bạn ship gọi đúng người.';
  if (!sdt) { if (!toi.email_khach) o.sdt = 'Nhập số điện thoại để bạn ship gọi khi tới nơi.'; }
  else if (!laSdt(sdt)) o.sdt = 'Số điện thoại có 10 chữ số và bắt đầu bằng số 0.';
  if (mat) throw new Loi(400, o.diem, { ma: 'doi-noi', cacLoi: o });
  if (Object.keys(o).length) throw loiO(o);
  return { diem, me, ten, sdt, phong: diem.hoi ? phong : '', noi: diem.hoi ? `${diem.ten}, ${/^\d+$/.test(phong) ? 'phòng ' : ''}${phong}` : diem.ten };
}

/** Khách sửa nơi nhận, giờ nhận, người nhận, lời nhắn khi căng tin chưa làm đơn. Đổi cách nhận thì tính lại tiền ship, khách phải thấy và gửi đúng tổng mới. */
export function suaNoiNhan(toi, id, yc) {
  const cd = caiDat();
  return giaoDich(() => {
    const d = mot('SELECT * FROM don WHERE id = ? AND tai_khoan_id = ?', id, toi.id);
    if (!d) throw new Loi(404, 'Không tìm thấy đơn này.');
    if (!conHuyDuoc(d)) throw new Loi(409, d.trang_thai === 'moi' ? `Đã quá ${cuaCa(cd, d.ca).chotDon} nên không sửa được đơn này.` : 'Căng tin đã làm đơn này nên không sửa được nữa.', { ma: 'khong-sua-duoc' });
    const { diem, me, ten, sdt, phong, noi } = noiNhan(toi, yc ?? {}, cd, d.ca);
    const phi = diem.kieu === d.kieu ? d.phi : cd.phi[diem.kieu] ?? 0; // cùng cách nhận thì giữ giá lúc đặt
    const tong = d.tien_mon + d.suat * phi;
    if (yc.tong !== tong) throw new Loi(409, 'Tiền ship đổi theo nơi nhận mới. Xem lại tổng tiền rồi lưu lần nữa.', { ma: 'doi-gia', tong });
    chay('UPDATE don SET diem_id = ?, kieu = ?, noi = ?, phong = ?, me_id = ?, me_tu = ?, me_den = ?, ten = ?, sdt = ?, ghi_chu = ?, phi = ?, tien_ship = ?, tong = ?, sua_luc = ?, thu_luc = NULL WHERE id = ?', // nơi nhận hay tổng tiền vừa đổi thì gửi lại hóa đơn
      diem.id, diem.kieu, noi, phong, me.id, me.tu, me.den, ten, sdt, chuoi(yc.ghiChu, 120), phi, d.suat * phi, tong, bayGio(), id);
    return motDon(id);
  });
}

export function datCom(toi, yc) {
  const cd = caiDat();
  const khoaGui = chuoi(yc?.khoa, 64);
  if (!/^[\w-]{8,64}$/.test(khoaGui)) throw new Loi(400, 'Đơn gửi lên thiếu mã. Tải lại trang rồi đặt lại.');
  return giaoDich(() => {
    const cu = mot('SELECT id FROM don WHERE tai_khoan_id = ? AND khoa_gui = ?', toi.id, khoaGui);
    if (cu) return motDon(cu.id);
    if (toi.email_khach && !cd.choKhach) throw new Loi(403, 'Căng tin đang tắt đặt cơm không cần tài khoản. Bạn đăng nhập nhé.', { ma: 'tat-khach' });
  if (toi.vai_tro === 'nguoi_dung' && !toi.loai && !toi.email_khach) throw new Loi(409, 'Cho căng tin biết bạn là sinh viên hay giáo viên rồi đặt cơm nhé.', { ma: 'thieu-ho-so' });
    if (cd.tamNgung) throw new Loi(409, 'Căng tin đang tạm ngừng nhận đơn trên web.', { ma: 'tam-ngung' });
    const dangNhan = cacBuoiNhan(cd);
    if (!dangNhan.length) throw new Loi(409, 'Căng tin đang nghỉ, chưa có buổi nào nhận đơn.', { ma: 'tam-ngung' });
    const muon = docBuoi(yc.buoi);
    if (!muon) throw new Loi(400, 'Đơn gửi lên chưa ghi giao buổi nào. Tải lại trang rồi đặt lại.');
    const buoi = dangNhan.find((b) => maBuoi(b) === yc.buoi);
    if (!buoi) throw new Loi(409, `Buổi ${tenBuoi(muon)} không còn nhận đơn. Đặt cho buổi kế tiếp nhé.`, { ma: 'doi-buoi', buoi: maBuoi(dangNhan[0]) });
    if (!daLenMon(buoi)) throw new Loi(409, `Căng tin chưa lên món cho ${tenBuoi(buoi)}. Bạn quay lại sau nhé.`, { ma: 'chua-len-mon' });

    const { diem, me, ten, sdt, phong, noi } = noiNhan(toi, yc, cd, buoi.ca);

    const dong = dungDong(yc, cd, buoi);
    const { n } = mot("SELECT COUNT(*) AS n FROM don WHERE (tai_khoan_id = ? OR (email <> '' AND email = ?)) AND ngay = ? AND ca = ? AND (trang_thai <> 'huy' OR ?)", toi.id, toi.email_khach, buoi.ngay, buoi.ca, Number(loiCoY('L08')));
    if (n >= cd.donToiDa) throw new Loi(409, `Mỗi ${toi.email_khach ? 'email' : 'người'} đặt tối đa ${cd.donToiDa} đơn cho một buổi ${TEN_CA[buoi.ca]}.`, { ma: 'qua-so-don' });
    const soKhay = dong.filter((d) => d.loai === 'suat').length;
    const suat = Math.max(1, soKhay);
    const con = conSuat(buoi);
    if (con !== null && soKhay > (loiCoY('L14') && con ? cd.toiDaKhay : con)) throw new Loi(409, con ? `Buổi này chỉ còn nhận ${con} suất.` : 'Buổi này đã nhận đủ số suất. Bạn đặt cho buổi sau nhé.', { ma: 'het-suat', con });

    const phi = cd.phi[diem.kieu] ?? 0; // tự ra quầy lấy thì không có tiền ship
    const tienMon = dong.reduce((t, d) => t + d.gia * d.sl, 0);
    const tienShip = suat * phi;
    const tong = tienMon + tienShip;
    if (yc.tong !== tong) throw new Loi(409, 'Giá vừa đổi. Xem lại phiếu rồi bấm Đặt cơm lần nữa.', { ma: 'doi-gia', tong });

    const luc = bayGio();
    const { so } = mot('SELECT COALESCE(MAX(so), 0) + 1 AS so FROM don WHERE ngay = ? AND ca = ?', buoi.ngay, buoi.ca);
    const { lastInsertRowid } = chay(`INSERT INTO don (so, ngay, ca, khoa_gui, tai_khoan_id, me_id, me_tu, me_den, diem_id, kieu, noi, phong, ten, sdt, ghi_chu, so_khay, tien_mon, suat, phi, tien_ship, tong, tao_luc, sua_luc, email)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, so, buoi.ngay, buoi.ca, khoaGui, toi.id, me.id, me.tu, me.den, diem.id, diem.kieu, noi, phong, ten, sdt, chuoi(yc.ghiChu, loiCoY('L11') ? 100 : 120), soKhay, tienMon, suat, phi, tienShip, tong, luc, luc, toi.email_khach);
    const id = Number(lastInsertRowid);
    for (const d of dong) {
      const g = Number(chay('INSERT INTO don_dong (don_id, loai, muc_id, ten, gia, sl, tuy, tuy_chu, cua) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', id, d.loai, d.mucId, d.ten, d.gia, d.sl, d.tuy ?? '', d.tuyChu ?? '', d.cua ?? '').lastInsertRowid);
      d.mon.forEach((m, i) => chay('INSERT INTO don_mon (dong_id, thu_tu, mon_id, ten, loai, sl) VALUES (?, ?, ?, ?, ?, ?)', g, i, m.id, m.ten, m.loai, m.sl));
    }
    chay('INSERT INTO don_su_kien (don_id, trang_thai, nguoi_id, luc) VALUES (?, ?, ?, ?)', id, 'moi', toi.id, luc);
    if (!toi.sdt) chay('UPDATE tai_khoan SET sdt = ? WHERE id = ?', sdt, toi.id);
    return motDon(id);
  });
}

// ---------- Chuyển trạng thái ----------
function ghiTrangThai(id, den, nguoi, { lyDo = '', thanhToan = null, nguoiGiao } = {}) {
  const luc = bayGio();
  chay('UPDATE don SET trang_thai = ?, ly_do = ?, thanh_toan = ?, nguoi_giao_id = ?, sua_luc = ? WHERE id = ?', den, lyDo, thanhToan, nguoiGiao, luc, id);
  chay('INSERT INTO don_su_kien (don_id, trang_thai, nguoi_id, luc, ghi_chu) VALUES (?, ?, ?, ?, ?)', id, den, nguoi.id, luc, lyDo);
}

export function khachHuy(toi, id) {
  return giaoDich(() => {
    const d = mot('SELECT * FROM don WHERE id = ? AND tai_khoan_id = ?', id, toi.id);
    if (!d) throw new Loi(404, 'Không tìm thấy đơn này.');
    if (d.trang_thai === 'huy') return motDon(id);
    if (!conHuyDuoc(d)) throw new Loi(409, d.trang_thai === 'moi' ? `Đã quá ${cuaCa(caiDat(), d.ca).chotDon} nên không huỷ được đơn này.` : 'Căng tin đã làm đơn này nên không huỷ được nữa.', { ma: 'khong-huy-duoc' });
    ghiTrangThai(id, 'huy', toi, { lyDo: 'Khách tự huỷ', nguoiGiao: null });
    return motDon(id);
  });
}

const GO_TRONG = 2 * 60000;
/** Mở lại đơn đã chốt vì bấm nhầm. Quản trị thì lúc nào cũng được, người giao thì trong hai phút và chưa nộp tiền buổi đó. */
const moLaiDuoc = (toi, d) => ['xong', 'khong_nhan'].includes(d.trang_thai) && (toi.vai_tro === 'quan_tri' || (d.nguoi_giao_id === toi.id && bayGio() - d.sua_luc <= GO_TRONG
  && !mot('SELECT 1 FROM nop_tien WHERE ngay = ? AND ca = ? AND nguoi_id = ?', d.ngay, d.ca, toi.id)));

/** tu: trạng thái nhân viên đang thấy. Lệch với thật tức là người khác vừa bấm trước. */
export function chuyenTrangThai(toi, id, { tu, den, lyDo, thanhToan }) {
  return giaoDich(() => {
    const d = mot('SELECT * FROM don WHERE id = ?', id);
    if (!d) throw new Loi(404, 'Không tìm thấy đơn này.');
    if (tu !== d.trang_thai) throw new Loi(409, `Phiếu số ${d.so} vừa được người khác chuyển sang "${TEN_TRANG_THAI[d.trang_thai]}".`, { ma: 'da-doi', don: motDon(id, true) });
    const duoc = [...CHUYEN[d.trang_thai], ...(d.kieu === 'quay' ? CHUYEN_TAI_QUAY[d.trang_thai] ?? [] : []), ...(moLaiDuoc(toi, d) ? [d.kieu === 'quay' ? 'cho_giao' : 'dang_giao'] : [])]; // hộp cơm của khách tự lấy vẫn nằm ở quầy, không ai đang mang đi
    if (!duoc.includes(den)) throw new Loi(409, `Phiếu số ${d.so} đang ở "${TEN_TRANG_THAI[d.trang_thai]}", không chuyển sang bước đó được.`, { ma: 'sai-buoc' });
    const lai = toi.vai_tro === 'quan_tri' || d.nguoi_giao_id === toi.id;
    if (d.trang_thai === 'dang_giao' && !lai) throw new Loi(403, `Phiếu số ${d.so} do người khác đang giao.`, { ma: 'khong-quyen' });
    const ly = chuoi(lyDo, 200);
    if (['huy', 'khong_nhan'].includes(den) && !ly) throw loiO({ lyDo: 'Ghi lý do để người đặt và quản trị cùng biết.' });
    if (den === 'xong' && thanhToan !== undefined && !['tien_mat', 'chuyen_khoan'].includes(thanhToan)) throw loiO({ thanhToan: 'Cách trả tiền không hợp lệ.' }); // không bắt buộc, trang nhân viên không hỏi nữa
    // Bước nào cũng có trong các mốc giờ của đơn. Quản trị chốt, huỷ hay mở lại đơn là động tới tiền nên ghi thêm vào Nhật ký
    if (toi.vai_tro === 'quan_tri' && [d.trang_thai, den].some((t) => ['xong', 'khong_nhan', 'huy'].includes(t))) ghiNhatKy(toi, ['xong', 'khong_nhan'].includes(d.trang_thai) ? 'Mở lại đơn' : 'Chuyển đơn', `Phiếu số ${d.so}, buổi ${tenBuoi(d)}, ${d.tong}đ, từ "${TEN_TRANG_THAI[d.trang_thai]}" sang "${TEN_TRANG_THAI[den]}"${['huy', 'khong_nhan'].includes(den) ? `: ${ly}` : ''}`);
    const chot = (t) => ['xong', 'khong_nhan'].includes(t);
    const quanTri = toi.vai_tro === 'quan_tri';
    ghiTrangThai(id, den, toi, {
      lyDo: ['huy', 'khong_nhan'].includes(den) ? ly : '',
      thanhToan: den === 'xong' ? thanhToan ?? null : null,
      // Đơn quầy: ai bấm đưa cơm thì tiền tính cho người đó. Quản trị mở lại để sửa thì vẫn nhớ người đã thu, chốt lần nữa là tiền về đúng người ấy
      nguoiGiao: chot(den) && d.trang_thai === 'cho_giao' && !quanTri ? toi.id : den === 'dang_giao' || chot(den) ? d.nguoi_giao_id ?? toi.id : den === 'cho_giao' && (loiCoY('L16') || (quanTri && chot(d.trang_thai))) ? d.nguoi_giao_id : null,
    });
    return motDon(id, true);
  });
}

export function danhGia(toi, id, { sao, loi }) {
  const d = mot('SELECT * FROM don WHERE id = ? AND tai_khoan_id = ?', id, toi.id);
  if (!d) throw new Loi(404, 'Không tìm thấy đơn này.');
  if (d.trang_thai !== 'xong') throw new Loi(409, 'Nhận cơm rồi mới đánh giá được.');
  if (!soNguyen(sao, 1, 5)) throw loiO({ sao: 'Chọn từ 1 đến 5 sao.' });
  chay('INSERT INTO danh_gia (don_id, sao, loi, luc) VALUES (?, ?, ?, ?) ON CONFLICT (don_id) DO UPDATE SET sao = excluded.sao, loi = CASE ? WHEN 1 THEN loi ELSE excluded.loi END, luc = excluded.luc', id, sao, chuoi(loi, 300), bayGio(), Number(loiCoY('L03')));
  return motDon(id);
}
