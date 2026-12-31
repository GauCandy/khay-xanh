// Cài đặt quản trị sửa được. Giá trị nằm trong bảng cai_dat, thiếu khóa nào thì lấy mặc định ở đây.
import { TUY, nhomTuy } from '../public/js/chung/do-uong.js';
import { chay, khongDau, mot, nhieu } from './csdl.mjs';
import { CAC_CA, TEN_CA, cuaCa, laGio, laNgay, phut } from './gio.mjs';
import { chuoi, soNguyen } from './loi.mjs';

export const MAC_DINH = {
  caBan: ['trua', 'toi'], // các buổi nhận đơn trong một ngày bán
  chotDon: '10:30', // sau giờ này thì không nhận đơn cho buổi trưa hôm đó nữa
  meGiao: [{ id: 'me-1', tu: '11:15', den: '12:00' }, { id: 'me-2', tu: '12:00', den: '12:45' }],
  chotDonToi: '16:00',
  meGiaoToi: [{ id: 'toi-1', tu: '17:00', den: '17:30' }, { id: 'toi-2', tu: '17:30', den: '18:00' }],
  nghiTuan: [0], // 0 là Chủ nhật, 6 là thứ Bảy. Căng tin mở từ thứ Hai tới thứ Bảy
  dongNgay: '', // ngày nhân viên bấm nghỉ đột xuất, qua ngày là tự hết hiệu lực
  nghiLe: ['2027-01-01'],
  phi: { sanh: 3000, phong: 8000 }, // tiền ship cho một suất cơm. Tự ra quầy lấy thì không mất tiền ship
  themNuoc: [{ id: 'tran-chau', ten: 'Trân châu đen', gia: 5000 }, { id: 'thach', ten: 'Thạch trái cây', gia: 5000 }, { id: 'kem-muoi', ten: 'Kem muối', gia: 6000 }], // món gọi thêm cho ly nước
  toiDaKhay: 5,
  toiDaCom: 2, // số phần cơm trắng lấy được trong một khay, không tính thêm tiền
  toiDaNuoc: 10,
  suatToiDa: 120, // số suất nhận cho mỗi buổi trưa, 0 là không giới hạn
  suatToiDaToi: 120, // như trên, cho mỗi buổi tối
  donToiDa: 3, // số đơn một người đặt được cho một buổi
  tamNgung: false,
  loiNhan: '', // dòng thông báo ở đầu trang
  sdtCangTin: '',
  diaChi: 'Tầng 1 nhà N05, Trường Cao đẳng Kỹ thuật Công nghệ Bách Khoa, 60 Quốc lộ 1A, Thường Tín, Hà Nội',
  choKhach: true, // cho đặt không cần tài khoản, chỉ nhập email nhận hóa đơn
  tenMienEmail: [], // chỉ nhận email của trường, ví dụ ['ctech.edu.vn']; trống là nhận hết
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '', // trống thì ẩn nút đăng nhập Google. Quản trị ghi trong Cài đặt thì lấy theo Cài đặt
  nganHang: { ma: '', soTaiKhoan: '', chuTaiKhoan: '' }, // có đủ thì người giao mở được mã VietQR
  noelDen: '2027-01-03',
  goiY: { ten: 'Trứng cút, chả cá, xúc xích', muc: 's32', mon: ['trung-cut', 'cha-ca', 'xuc-xich', 'rau-muong'], canh: 'canh-trung' },
};

let nho = null;
let ban = -1;
export function caiDat() {
  // Số này đổi khi chương trình khác ghi vào cùng tệp dữ liệu, ví dụ lệnh tạo dữ liệu thử
  const { data_version: moi } = mot('PRAGMA data_version');
  if (moi !== ban) { ban = moi; nho = null; }
  nho ??= { ...structuredClone(MAC_DINH), ...Object.fromEntries(nhieu('SELECT khoa, gia_tri FROM cai_dat').map((d) => [d.khoa, JSON.parse(d.gia_tri)])) };
  return nho;
}
export function ghiCaiDat(doi) {
  for (const [k, v] of Object.entries(doi)) chay('INSERT INTO cai_dat (khoa, gia_tri) VALUES (?, ?) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri', k, JSON.stringify(v));
  nho = null;
}
/** Sau khi một giao dịch bị bỏ thì bản nhớ tạm có thể đã sai. */
export const quenCaiDat = () => { nho = null; };

const TUY_SAN = nhomTuy({ tuy: Object.keys(TUY).join(',') }).flatMap((n) => n.chon.map((c) => c.id));
const mang = (x, dung) => Array.isArray(x) && x.every(dung);
const soTien = (x) => soNguyen(x, 0, 1_000_000);
/** Hai tên coi là một khi chỉ khác chữ hoa chữ thường; dấu cách thừa thì chuoi() đã gọn. Khác dấu vẫn là hai món, ví dụ canh cá và canh cà. */
export const cungTen = (a, b) => a.toLowerCase() === b.toLowerCase();

const kiemChot = (x) => { if (!laGio(x)) throw 'Giờ chốt đơn phải có dạng 10:30.'; return x; };
/** dau: khung giờ trưa mang mã me-1, me-2, khung giờ tối mang mã toi-1, toi-2. */
const kiemMe = (khoa, dau) => (x) => {
  if (!mang(x, (m) => m && laGio(m.tu) && laGio(m.den)) || !x.length || x.length > 6) throw 'Cần từ 1 đến 6 khung giờ giao, mỗi khung đủ giờ bắt đầu và kết thúc.';
  if (x.some((m) => phut(m.den) <= phut(m.tu))) throw 'Giờ kết thúc phải sau giờ bắt đầu.';
  const laMa = (id) => typeof id === 'string' && id.startsWith(dau) && /^\d{1,6}$/.test(id.slice(dau.length));
  // Khung mới nhận số chưa khung nào dùng, để đơn đã đặt cho khung cũ không bị hiểu thành khung mới
  const daDung = [...x, ...caiDat()[khoa], ...nhieu('SELECT DISTINCT me_id AS id FROM don')];
  let so = Math.max(0, ...daDung.filter((m) => laMa(m.id)).map((m) => Number(m.id.slice(dau.length))));
  const ds = x.map((m) => ({ id: laMa(m.id) ? m.id : `${dau}${++so}`, tu: m.tu, den: m.den }));
  if (new Set(ds.map((m) => m.id)).size !== ds.length) throw 'Hai khung giờ giao bị trùng mã.';
  return ds;
};
/** Gõ 5 thay cho 5.000 là nhầm đơn vị, mà lưu vào thì khách trả sai tiền cả buổi. */
const thieuSoKhong = (n) => n > 0 && n < 1000;
const kiemSuat = (x) => { if (!soNguyen(x, 0, 5000)) throw 'Số suất mỗi buổi từ 0 đến 5000, 0 là không giới hạn.'; return x; };

// Mỗi khóa: hàm trả về giá trị đã chuẩn hóa, hoặc ném câu báo lỗi
const KIEM = {
  caBan: (x) => { if (!mang(x, (c) => CAC_CA.includes(c)) || !x.length) throw 'Phải bán ít nhất một buổi trong ngày.'; return CAC_CA.filter((c) => x.includes(c)); },
  chotDon: kiemChot,
  chotDonToi: kiemChot,
  meGiao: kiemMe('meGiao', 'me-'),
  meGiaoToi: kiemMe('meGiaoToi', 'toi-'),
  nghiTuan: (x) => { if (!mang(x, (n) => soNguyen(n, 0, 6)) || new Set(x).size > 6) throw 'Phải có ít nhất một ngày bán trong tuần.'; return [...new Set(x)].sort(); },
  nghiLe: (x) => { if (!mang(x, laNgay) || x.length > 100) throw 'Ngày nghỉ phải là ngày có thật, dạng 2027-01-01.'; return [...new Set(x)].sort(); },
  phi: (x) => { if (!soTien(x?.sanh) || !soTien(x?.phong)) throw 'Tiền ship phải là số tiền từ 0 đồng trở lên.'; if (thieuSoKhong(x.sanh) || thieuSoKhong(x.phong)) throw 'Tiền ship tính bằng đồng, ví dụ 3000. Không thu thì để 0.'; return { sanh: x.sanh, phong: x.phong }; },
  themNuoc: (x) => {
    if (!Array.isArray(x) || x.length > 12) throw 'Tối đa 12 món gọi thêm.';
    const daCo = new Set(TUY_SAN); // trùng mã với lựa chọn đá, đường thì đọc lại mã ly không ra
    const tenCu = new Map(caiDat().themNuoc.map((t) => [t.id, t.ten]));
    return x.map((t, i) => {
      const ten = chuoi(t?.ten, 40);
      if (!ten) throw 'Món gọi thêm cần có tên.';
      // Chỉ xét tên mới đặt, vì danh sách lỡ trùng từ trước vẫn phải đổi giá và bỏ bớt được
      const trung = tenCu.get(t.id) !== ten && x.find((k, j) => j !== i && cungTen(chuoi(k?.ten, 40), ten));
      if (trung) throw `Đã có ${chuoi(trung.ten, 40)}, giá ${Number(trung.gia).toLocaleString('vi-VN')}đ. Sửa giá ở dòng đó.`;
      if (!soTien(t.gia)) throw `Giá của ${ten} phải là số tiền từ 0 đồng trở lên.`;
      if (thieuSoKhong(t.gia)) throw `Giá của ${ten} tính bằng đồng, ví dụ 5000.`;
      const goc = typeof t.id === 'string' && /^[a-z0-9-]{1,40}$/.test(t.id) ? t.id : khongDau(ten).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'them';
      let id = goc;
      for (let i = 2; daCo.has(id); i++) id = `${goc}-${i}`;
      daCo.add(id);
      return { id, ten, gia: t.gia };
    });
  },
  toiDaKhay: (x) => { if (!soNguyen(x, 1, 20)) throw 'Số khay tối đa trong một đơn từ 1 đến 20.'; return x; },
  toiDaCom: (x) => { if (!soNguyen(x, 1, 5)) throw 'Số phần cơm trong một khay từ 1 đến 5.'; return x; },
  toiDaNuoc: (x) => { if (!soNguyen(x, 0, 50)) throw 'Số ly nước tối đa trong một đơn từ 0 đến 50.'; return x; },
  suatToiDa: kiemSuat,
  suatToiDaToi: kiemSuat,
  donToiDa: (x) => { if (!soNguyen(x, 1, 50)) throw 'Số đơn mỗi người từ 1 đến 50.'; return x; },
  choKhach: (x) => { if (typeof x !== 'boolean') throw 'Chế độ khách chỉ có bật hoặc tắt.'; return x; },
  tamNgung: (x) => { if (typeof x !== 'boolean') throw 'Tạm ngừng nhận đơn chỉ có bật hoặc tắt.'; return x; },
  loiNhan: (x) => chuoi(x, 200),
  diaChi: (x) => chuoi(x, 200),
  dongNgay: (x) => { if (x !== '' && !laNgay(x)) throw 'Ngày nghỉ đột xuất phải là ngày có thật.'; return x; },
  sdtCangTin: (x) => { const s = chuoi(x, 30); if (s && (!/^[\d\s.+()-]+$/.test(s) || !/^\d{8,15}$/.test(s.replace(/\D/g, '')))) throw 'Số điện thoại chỉ gồm chữ số, ví dụ 0912 345 678.'; return s; },
  tenMienEmail: (x) => {
    const ds = Array.isArray(x) ? x.map((d) => chuoi(d, 80).toLowerCase().replace(/^@/, '')).filter(Boolean) : null;
    if (!ds || !ds.every((d) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d))) throw 'Tên miền email có dạng truong.edu.vn.';
    return [...new Set(ds)];
  },
  googleClientId: (x) => { const s = chuoi(x, 200); if (s && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(s)) throw 'Client ID phải kết thúc bằng .apps.googleusercontent.com.'; return s; },
  nganHang: (x) => {
    const n = { ma: chuoi(x?.ma, 20).toUpperCase(), soTaiKhoan: chuoi(x?.soTaiKhoan, 30).replace(/\s/g, ''), chuTaiKhoan: chuoi(x?.chuTaiKhoan, 60).toUpperCase() };
    const co = [n.ma, n.soTaiKhoan, n.chuTaiKhoan].filter(Boolean).length;
    if (co && co < 3) throw 'Điền đủ ngân hàng, số tài khoản và tên chủ tài khoản, hoặc để trống cả ba.';
    if (co && (!/^[A-Z0-9]+$/.test(n.ma) || !/^[A-Z0-9]{4,24}$/i.test(n.soTaiKhoan))) throw 'Mã ngân hàng hoặc số tài khoản có ký tự lạ.';
    return n;
  },
  noelDen: (x) => { if (x !== '' && !laNgay(x)) throw 'Ngày tắt trang trí phải là ngày có thật.'; return x; },
  goiY: (x) => {
    const muc = mot('SELECT * FROM muc_suat WHERE id = ?', chuoi(x?.muc, 40));
    if (!muc || !Array.isArray(x.mon)) throw 'Khay gợi ý cần một mức suất đang có.';
    const mon = x.mon.map((id) => mot('SELECT id, loai FROM mon WHERE id = ? AND da_xoa = 0', chuoi(id, 60)));
    const canh = x.canh ? mot("SELECT id FROM mon WHERE id = ? AND loai = 'canh' AND da_xoa = 0", chuoi(x.canh, 60)) : { id: '' };
    if (mon.some((m) => !m) || !canh) throw 'Khay gợi ý có món không còn trong thực đơn.';
    if (mon.filter((m) => m.loai === 'man').length > muc.man || mon.filter((m) => m.loai === 'rau').length > muc.rau || mon.some((m) => !['man', 'rau'].includes(m.loai))) throw 'Khay gợi ý nhiều món hơn mức suất đã chọn.';
    return { ten: chuoi(x.ten, 80) || 'Khay gợi ý', muc: muc.id, mon: mon.map((m) => m.id), canh: canh.id };
  },
};

/** Kiểm tra các khóa gửi lên. Trả về { dung, cacLoi }. */
export function kiemCaiDat(doi) {
  const dung = {};
  const cacLoi = {};
  for (const [k, v] of Object.entries(doi ?? {})) {
    if (!Object.hasOwn(KIEM, k)) continue;
    try { dung[k] = KIEM[k](v); } catch (e) { if (typeof e !== 'string') throw e; cacLoi[k] = e; }
  }
  const moi = { ...caiDat(), ...dung };
  for (const [chot, me, ca] of [['chotDon', 'meGiao', 'trua'], ['chotDonToi', 'meGiaoToi', 'toi']]) {
    if (!dung[chot] && !dung[me]) continue;
    // Chốt đơn muộn hơn giờ giao thì có người đặt cho khung giờ đã qua
    const { chotDon, meGiao } = cuaCa(moi, ca);
    if (meGiao.some((m) => phut(m.tu) <= phut(chotDon))) cacLoi[dung[chot] ? chot : me] ??= `Giờ chốt đơn buổi ${TEN_CA[ca]} (${chotDon}) phải trước mọi khung giờ giao.`;
  }
  // Hai buổi chồng giờ nhau thì bếp và người giao không biết đang làm buổi nào
  if (moi.caBan.length > 1) {
    const doi = (...khoa) => khoa.some((k) => dung[k]);
    const hetTrua = Math.max(...moi.meGiao.map((m) => phut(m.den)));
    if (doi('caBan', 'meGiao', 'meGiaoToi') && moi.meGiaoToi.some((m) => phut(m.tu) < hetTrua)) cacLoi[dung.meGiao && !dung.meGiaoToi ? 'meGiao' : 'meGiaoToi'] ??= 'Khung giờ tối phải bắt đầu sau khi buổi trưa giao xong.';
    if (doi('caBan', 'chotDon', 'chotDonToi') && phut(moi.chotDonToi) <= phut(moi.chotDon)) cacLoi[dung.chotDon && !dung.chotDonToi ? 'chotDon' : 'chotDonToi'] ??= 'Buổi tối phải chốt đơn sau buổi trưa.';
  }
  return { dung, cacLoi };
}
