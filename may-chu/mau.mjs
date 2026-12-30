// Dữ liệu lần chạy đầu: thực đơn, mức suất, nơi nhận và tài khoản quản trị. Sau đó sửa trong trang Quản trị, không sửa ở đây.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { THU_MUC, chay, giaoDich, mot } from './csdl.mjs';
import { bamMatKhau, matKhauTam } from './xac-thuc.mjs';

const MUC_SUAT = [['s32', 30000, 3, 1], ['s37', 35000, 4, 1]];
// loai, id, ten, gia, anh, bat, bang. Không ghi mỗi món mấy miếng: người ở quầy tự múc theo suất
const MON = [
  ['man', 'trung-cut', 'Trứng cút kho', 0, 'trung-cut-kho'],
  ['man', 'cha-ca', 'Chả cá rán', 0, 'cha-ca'],
  ['man', 'xuc-xich', 'Xúc xích rán', 0, 'xuc-xich'],
  ['man', 'thit-kho', 'Thịt kho', 0, 'thit-kho'],
  ['man', 'ga-ran', 'Gà rán', 0, 'ga-ran-khay'],
  ['man', 'trung-ran', 'Trứng rán', 0, 'trung-ran'],
  ['man', 'nem-ran', 'Nem rán', 0, 'nem-ran'],
  ['man', 'suon-nuong', 'Sườn nướng', 0, 'suon-nuong'],
  ['man', 'ca-kho', 'Cá kho', 0, 'ca-kho'],
  ['man', 'tom-rim', 'Tôm rim', 0, 'tom-rim'],
  ['man', 'dau-nhoi', 'Đậu nhồi thịt', 0, 'dau-nhoi'],
  ['man', 'dau-ran', 'Đậu rán', 0, 'dau-ran'],
  ['rau', 'rau-muong', 'Rau muống xào tỏi', 0, 'rau-muong'],
  ['rau', 'bap-cai', 'Bắp cải xào', 0, 'bap-cai'],
  ['rau', 'dau-co-ve', 'Đậu cô ve xào', 0, 'dau-co-ve'],
  ['rau', 'gia-do', 'Giá đỗ xào', 0, 'gia-do'],
  ['rau', 'ngo-xao', 'Ngô xào', 0, 'ngo-xao'],
  ['rau', 'dua-gop', 'Dưa góp', 0, 'dua-gop'],
  ['canh', 'canh-trung', 'Canh trứng cà chua', 0, 'canh-trung', 'bat-canh-trung'],
  ['canh', 'canh-bap-cai', 'Canh bắp cải cuộn thịt', 0, 'canh-bap-cai', 'bat-canh-bap-cai'],
  ['nuoc', 'tra-da', 'Trà đá', 3000, 'tra-da'],
  ['nuoc', 'sua-dau', 'Sữa đậu nành', 8000, 'sua-dau-nanh'],
  ['nuoc', 'nuoc-cam', 'Nước cam', 18000, 'nuoc-cam'],
  ['nuoc', 'tra-thai', 'Trà Thái', 11000, '', '', 1],
  ['nuoc', 'tra-chanh', 'Trà chanh', 11000, '', '', 1],
  ['nuoc', 'sua-nhai', 'Sữa nhài nóng', 22000, '', '', 1],
  ['nuoc', 'sua-thai-xanh', 'Sữa Thái xanh nóng', 22000, '', '', 1],
  ['nuoc', 'ca-cao-cafe', 'Ca cao cà phê', 27000, '', '', 1],
  ['nuoc', 'ca-cao-muoi', 'Ca cao muối nóng', 27000, '', '', 1],
  ['nuoc', 'ca-phe-hanh-nhan', 'Cà phê hạnh nhân', 27000, '', '', 1],
  ['nuoc', 'sua-chua-vai', 'Sữa chua mứt vải', 27000, '', '', 1],
  ['nuoc', 'sua-chua-matcha', 'Sữa chua matcha', 27000, '', '', 1],
  ['nuoc', 'sua-tuoi-tran-chau', 'Sữa tươi trân châu', 27000, '', '', 1],
];
/** Số gọi căng tin của dữ liệu mẫu, không phải số thật. xoa-mau dọn đúng số này. */
export const SDT_MAU = '0900 000 001';
/** Món mau-thu lên sẵn cho các buổi sắp bán. xoa-mau nhìn đúng danh sách này để dọn. */
export const MON_LEN_SAN = ['trung-cut', 'cha-ca', 'xuc-xich', 'thit-kho', 'ga-ran', 'nem-ran', 'tom-rim', 'dau-ran', 'rau-muong', 'bap-cai', 'gia-do', 'dua-gop', 'canh-trung', 'canh-bap-cai'];
/** Nước: khách chọn được gì, và lời tả. Ảnh chụp trong public/img/nuoc trùng tên với mã món. */
export const NUOC = {
  'tra-da': ['da', 'Trà pha loãng, uống mát.'],
  'sua-dau': ['da,nong,ngot', 'Sữa đậu nành nấu trong ngày, thơm bùi.'],
  'nuoc-cam': ['da,ngot', 'Cam vắt, uống lạnh là ngon nhất.'],
  'tra-thai': ['da,ngot,them', 'Trà Thái đỏ pha sữa, béo và thơm.'],
  'tra-chanh': ['da,nong,ngot', 'Trà xanh, chanh tươi, chua ngọt dễ uống.'],
  'sua-nhai': ['ngot', 'Trà nhài pha sữa, uống nóng.'],
  'sua-thai-xanh': ['ngot', 'Trà Thái xanh pha sữa, uống nóng.'],
  'ca-cao-cafe': ['da,nong,ngot', 'Ca cao đậm trộn cà phê, ngọt nhẹ.'],
  'ca-cao-muoi': ['ngot', 'Ca cao nóng phủ lớp kem muối.'],
  'ca-phe-hanh-nhan': ['da,nong,ngot', 'Cà phê sữa thơm mùi hạnh nhân rang.'],
  'sua-chua-vai': ['them', 'Sữa chua đánh đá với mứt vải.'],
  'sua-chua-matcha': ['them', 'Sữa chua đánh đá với bột trà xanh.'],
  'sua-tuoi-tran-chau': ['da,ngot,them', 'Sữa tươi với trân châu dẻo.'],
};
const DIEM = [
  ['quay', 'quay', 'Quầy căng tin, tầng 1 nhà N05', '', '', 'tat_ca'],
  ['sanh-n01', 'sanh', 'Sảnh nhà N01', '', '', 'tat_ca'],
  ['sanh-n02', 'sanh', 'Sảnh nhà N02', '', '', 'tat_ca'],
  ['sanh-n03', 'sanh', 'Sảnh nhà N03', '', '', 'tat_ca'],
  ['sanh-n04', 'sanh', 'Sảnh nhà N04', '', '', 'tat_ca'],
  ['sanh-n05', 'sanh', 'Sảnh nhà N05', '', '', 'tat_ca'],
  ['hoa-sen', 'sanh', 'Quảng trường Hoa Sen', '', '', 'tat_ca'],
  ['san-bong', 'sanh', 'Sân bóng đá', '', '', 'tat_ca'],
  ['phong-n01', 'phong', 'Nhà N01', 'Phòng nào?', 'phòng máy, tầng 2', 'tat_ca', 'phòng máy;hội trường;phòng Công tác HSSV;phòng Tiếng Nhật lớn;phòng Tiếng Nhật bé'],
  ['phong-n02', 'phong', 'Nhà N02', 'Phòng nào?', 'xưởng ô tô, tầng 1', 'tat_ca', 'xưởng ô tô, tầng 1;phòng thực hành điện, tầng 2;sân cầu lông'],
  ['ktx', 'phong', 'Ký túc xá, tầng 3 nhà N02', 'Phòng số mấy?', '304', 'tat_ca', ''],
  ['phong-n03', 'phong', 'Nhà N03', 'Phòng nào?', '103', 'tat_ca', '101;102;103;105'],
  ['phong-n04', 'phong', 'Nhà N04', 'Phòng nào?', '106', 'tat_ca', 'phòng Y tế;106;Trung tâm Ngoại ngữ, tầng 2;phòng Tiếng Hán'],
  ['phong-n05', 'phong', 'Thư viện, tầng 4 nhà N05', 'Chỗ nào trong thư viện?', 'cửa vào', 'tat_ca', 'cửa thư viện;phòng họp thư viện'],
  ['phong-khoa', 'phong', 'Văn phòng khoa, nhà N05', 'Khoa hoặc phòng nào?', 'khoa Điện', 'giao_vien', 'phòng Đào tạo, tầng 2;phòng Kế toán, tầng 2;Ban Giám hiệu, tầng 2'],
];

export async function gieoLanDau() {
  if (!mot('SELECT 1 FROM muc_suat LIMIT 1')) {
    giaoDich(() => {
      for (const m of MUC_SUAT) chay('INSERT INTO muc_suat (id, gia, man, rau) VALUES (?, ?, ?, ?)', ...m);
      MON.forEach(([loai, id, ten, gia, anh, bat = '', bang = 0], i) => chay('INSERT INTO mon (loai, id, ten, gia, anh, bat, bang, thu_tu, tuy, mo_ta, anh_lon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', loai, id, ten, gia, anh, bat, bang, i, ...(NUOC[id] ?? ['', '']), NUOC[id] ? id : ''));
      DIEM.forEach(([id, kieu, ten, hoi = '', viDu = '', danhCho = 'tat_ca', phongSan = ''], i) => chay('INSERT INTO diem_giao (id, kieu, ten, hoi, vi_du, danh_cho, thu_tu, phong_san) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, kieu, ten, hoi, viDu, danhCho, i, phongSan));
    });
  }
  if (!mot("SELECT 1 FROM tai_khoan WHERE vai_tro = 'quan_tri' LIMIT 1")) {
    const mk = matKhauTam();
    chay("INSERT INTO tai_khoan (email, mat_khau, ten, vai_tro, phai_doi_mk, nguon, tao_luc) VALUES ('quantri', ?, 'Quản trị', 'quan_tri', 1, 'quan_tri', ?)", await bamMatKhau(mk), Date.now());
    const tep = join(THU_MUC, 'tai-khoan-dau.txt');
    writeFileSync(tep, `Tài khoản quản trị đầu tiên, mở trang /quan-tri để vào.\r\n\r\nTên đăng nhập: quantri\r\nMật khẩu tạm:  ${mk}\r\n\r\nLần đầu vào web sẽ bắt đổi mật khẩu. Đổi xong thì xóa tệp này.\r\n`, { mode: 0o600 });
    console.log(`Đã tạo tài khoản quản trị đầu tiên. Tên đăng nhập và mật khẩu tạm nằm trong ${tep}`);
  }
}
