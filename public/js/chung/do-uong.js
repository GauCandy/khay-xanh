// Tuỳ chọn của một ly nước: đá hay nóng, độ ngọt, món thêm. Máy chủ và trang khách dùng chung tệp này nên hai bên luôn hiểu và tính tiền như nhau.
// Một loại ly viết gọn thành mã: 'tra-thai' là pha như thường, 'tra-thai~it-da.ngot-50.tran-chau' là ít đá, 50% đường, thêm trân châu.
// Mã chỉ ghi những gì khác bình thường và luôn theo đúng một thứ tự, nên hai ly giống nhau thì mã giống nhau.

/** Các nhóm chọn đúng một. Lựa chọn đầu tiên là pha như thường. */
const DA = [{ id: 'da', ten: 'Đá vừa' }, { id: 'it-da', ten: 'Ít đá' }, { id: 'khong-da', ten: 'Không đá' }];
const NONG = { id: 'nong', ten: 'Nóng' };
const NGOT = [{ id: 'ngot', ten: 'Ngọt vừa' }, { id: 'ngot-70', ten: '70% đường' }, { id: 'ngot-50', ten: '50% đường' }, { id: 'khong-duong', ten: 'Không đường' }];
/** Những gì bật được cho một loại nước, ghi trong cột tuy của bảng mon, cách nhau bằng dấu phẩy. */
export const TUY = { da: 'Chọn đá', nong: 'Uống nóng được', ngot: 'Chọn độ ngọt', them: 'Gọi thêm' };
export const docTuy = (s) => (typeof s === 'string' ? s.split(',') : Array.isArray(s) ? s : []).filter((t) => typeof t === 'string' && Object.hasOwn(TUY, t));

/** Các nhóm khách được chọn cho một loại nước. themCo: các món thêm đang bán, dạng [{ id, ten, gia }]. */
export function nhomTuy(m, themCo = []) {
  const co = docTuy(m.tuy);
  const nhiet = [...(co.includes('da') ? DA : []), ...(co.includes('nong') ? [NONG] : [])];
  return [
    nhiet.length > 1 && { id: 'nhiet', ten: co.includes('nong') ? 'Đá hay nóng' : 'Đá', kieu: 'mot', chon: nhiet },
    co.includes('ngot') && { id: 'ngot', ten: 'Độ ngọt', kieu: 'mot', chon: NGOT },
    co.includes('them') && themCo.length > 0 && { id: 'them', ten: 'Gọi thêm', kieu: 'nhieu', chon: themCo },
  ].filter(Boolean);
}
export const coTuy = (m, themCo) => nhomTuy(m, themCo).length > 0;

export const idCuaMa = (ma) => String(ma).split('~', 1)[0];
/** Ghép mã ly từ các lựa chọn đã bấm, dạng Set hoặc mảng id. */
export function ghepMa(m, chon, themCo) {
  const lay = new Set(chon);
  const khac = nhomTuy(m, themCo).flatMap((n) => n.chon.filter((c, i) => lay.has(c.id) && (n.kieu === 'nhieu' || i > 0)).slice(0, n.kieu === 'mot' ? 1 : undefined).map((c) => c.id));
  return khac.length ? `${m.id}~${khac.join('.')}` : m.id;
}
/** Đọc mã ly. Trả về { chon: Set id đang chọn kể cả lựa chọn như thường, chu: "Ít đá, 50% đường, trân châu đen", them: tiền thêm một ly }, hoặc null nếu mã không hợp với loại nước này. */
export function docMa(m, ma, themCo) {
  const [id, duoi = ''] = String(ma).split('~');
  if (id !== m.id) return null;
  const khac = duoi ? duoi.split('.') : [];
  if (ghepMa(m, khac, themCo) !== String(ma)) return null; // thừa, trùng, sai thứ tự hay có lựa chọn không bán nữa
  const chon = new Set(khac);
  const chu = [];
  let them = 0;
  for (const n of nhomTuy(m, themCo)) {
    if (n.kieu === 'mot' && !n.chon.some((c) => chon.has(c.id))) { chon.add(n.chon[0].id); continue; }
    for (const c of n.chon) if (chon.has(c.id)) { chu.push(chu.length ? c.ten.charAt(0).toLowerCase() + c.ten.slice(1) : c.ten); them += c.gia ?? 0; }
  }
  return { chon, chu: chu.join(', '), them };
}
