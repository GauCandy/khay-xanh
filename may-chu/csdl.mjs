// Cơ sở dữ liệu SQLite có sẵn trong Node, không cài thêm gói. Tệp nằm ở du-lieu/khay-xanh.db, ngoài thư mục public.
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync, backup } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

export const THU_MUC = process.env.DU_LIEU || fileURLToPath(new URL('../du-lieu', import.meta.url));
export const THU_MUC_ANH = join(THU_MUC, 'anh-mon');
const THU_MUC_LUU = join(THU_MUC, 'sao-luu');
for (const t of [THU_MUC, THU_MUC_ANH, THU_MUC_LUU]) mkdirSync(t, { recursive: true });
const ANH_DA_LUU = join(THU_MUC_LUU, 'anh-mon');
if (existsSync(ANH_DA_LUU)) cpSync(ANH_DA_LUU, THU_MUC_ANH, { recursive: true, force: false }); // vừa khôi phục dữ liệu cũ thì lấy lại cả hình món

export const db = new DatabaseSync(join(THU_MUC, 'khay-xanh.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000; PRAGMA synchronous = NORMAL;');

/** "Nguyễn Đức" -> "nguyen duc", để tìm không cần gõ dấu. */
export const khongDau = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
db.function('khong_dau', { deterministic: true }, khongDau);

// Mỗi phần tử là một lần nâng cấp. Đã phát hành rồi thì đừng sửa phần tử cũ, thêm phần tử mới vào cuối.
const NANG_CAP = [`
  CREATE TABLE tai_khoan (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,          -- email, hoặc tên đăng nhập do quản trị đặt cho nhân viên
    mat_khau TEXT,                                      -- trống nếu chỉ đăng nhập bằng Google
    google_id TEXT UNIQUE,
    ten TEXT NOT NULL,
    sdt TEXT NOT NULL DEFAULT '',
    vai_tro TEXT NOT NULL CHECK (vai_tro IN ('quan_tri', 'nhan_vien', 'nguoi_dung')),
    loai TEXT CHECK (loai IN ('sinh_vien', 'giao_vien')), -- chỉ dùng cho người dùng; trống là chưa khai
    ma_so TEXT NOT NULL DEFAULT '',                     -- mã sinh viên hoặc mã giáo viên
    don_vi TEXT NOT NULL DEFAULT '',                    -- lớp hoặc khoa
    duyet INTEGER NOT NULL DEFAULT 1,                   -- giáo viên tự khai thì chờ quản trị duyệt
    khoa INTEGER NOT NULL DEFAULT 0,
    phai_doi_mk INTEGER NOT NULL DEFAULT 0,
    nguon TEXT NOT NULL DEFAULT 'dang_ky' CHECK (nguon IN ('dang_ky', 'google', 'quan_tri')),
    tao_luc INTEGER NOT NULL,
    vao_luc INTEGER
  ) STRICT;
  CREATE TABLE phien (
    ma_bam TEXT PRIMARY KEY,
    tai_khoan_id INTEGER NOT NULL REFERENCES tai_khoan(id) ON DELETE CASCADE,
    tao_luc INTEGER NOT NULL,
    het_han INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX phien_tk ON phien(tai_khoan_id);

  CREATE TABLE cai_dat (khoa TEXT PRIMARY KEY, gia_tri TEXT NOT NULL) STRICT;
  CREATE TABLE muc_suat (
    id TEXT PRIMARY KEY, gia INTEGER NOT NULL CHECK (gia >= 0), man INTEGER NOT NULL CHECK (man BETWEEN 0 AND 4),
    rau INTEGER NOT NULL CHECK (rau BETWEEN 0 AND 2), dang_ban INTEGER NOT NULL DEFAULT 1
  ) STRICT;
  CREATE TABLE mon (
    id TEXT PRIMARY KEY,
    loai TEXT NOT NULL CHECK (loai IN ('man', 'rau', 'canh', 'nuoc')),
    ten TEXT NOT NULL, phan TEXT NOT NULL DEFAULT '', gia INTEGER NOT NULL DEFAULT 0 CHECK (gia >= 0),
    anh TEXT NOT NULL DEFAULT '', bat TEXT NOT NULL DEFAULT '', bang INTEGER NOT NULL DEFAULT 0,
    thu_tu INTEGER NOT NULL DEFAULT 0, dang_ban INTEGER NOT NULL DEFAULT 1, da_xoa INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE TABLE lich_mon (ngay TEXT NOT NULL, mon_id TEXT NOT NULL REFERENCES mon(id), PRIMARY KEY (ngay, mon_id)) STRICT;
  CREATE TABLE het_mon (ngay TEXT NOT NULL, mon_id TEXT NOT NULL REFERENCES mon(id), nguoi_id INTEGER, luc INTEGER NOT NULL, PRIMARY KEY (ngay, mon_id)) STRICT;
  CREATE TABLE diem_giao (
    id TEXT PRIMARY KEY, kieu TEXT NOT NULL CHECK (kieu IN ('sanh', 'phong')), ten TEXT NOT NULL,
    hoi TEXT NOT NULL DEFAULT '', vi_du TEXT NOT NULL DEFAULT '',
    danh_cho TEXT NOT NULL DEFAULT 'tat_ca' CHECK (danh_cho IN ('tat_ca', 'sinh_vien', 'giao_vien')),
    thu_tu INTEGER NOT NULL DEFAULT 0, dang_dung INTEGER NOT NULL DEFAULT 1, da_xoa INTEGER NOT NULL DEFAULT 0
  ) STRICT;

  CREATE TABLE don (
    id INTEGER PRIMARY KEY,
    so INTEGER NOT NULL,                                -- số phiếu trong buổi, đếm lại từ 1 mỗi buổi trưa
    ngay TEXT NOT NULL,
    khoa_gui TEXT NOT NULL,                             -- bấm Đặt cơm hai lần vẫn chỉ ra một đơn
    tai_khoan_id INTEGER NOT NULL REFERENCES tai_khoan(id),
    me_id TEXT NOT NULL, me_tu TEXT NOT NULL, me_den TEXT NOT NULL,
    diem_id TEXT NOT NULL, noi TEXT NOT NULL, phong TEXT NOT NULL DEFAULT '',
    ten TEXT NOT NULL, sdt TEXT NOT NULL, ghi_chu TEXT NOT NULL DEFAULT '',
    so_khay INTEGER NOT NULL,                           -- số suất cơm thật trong đơn, 0 nếu chỉ đặt nước
    tien_mon INTEGER NOT NULL, suat INTEGER NOT NULL,   -- suat: số suất để tính tiền ship, ít nhất là 1
    phi INTEGER NOT NULL, tien_ship INTEGER NOT NULL, tong INTEGER NOT NULL,
    trang_thai TEXT NOT NULL DEFAULT 'moi' CHECK (trang_thai IN ('moi', 'dang_lam', 'cho_giao', 'dang_giao', 'xong', 'khong_nhan', 'huy')),
    ly_do TEXT NOT NULL DEFAULT '',
    nguoi_giao_id INTEGER REFERENCES tai_khoan(id),
    thanh_toan TEXT CHECK (thanh_toan IN ('tien_mat', 'chuyen_khoan')),
    tao_luc INTEGER NOT NULL, sua_luc INTEGER NOT NULL,
    UNIQUE (ngay, so), UNIQUE (tai_khoan_id, khoa_gui)
  ) STRICT;
  CREATE INDEX don_tk ON don(tai_khoan_id, id DESC);
  CREATE TABLE don_dong (
    id INTEGER PRIMARY KEY, don_id INTEGER NOT NULL REFERENCES don(id) ON DELETE CASCADE,
    loai TEXT NOT NULL CHECK (loai IN ('suat', 'nuoc')), muc_id TEXT, ten TEXT NOT NULL, gia INTEGER NOT NULL, sl INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX don_dong_don ON don_dong(don_id);
  CREATE TABLE don_mon (
    dong_id INTEGER NOT NULL REFERENCES don_dong(id) ON DELETE CASCADE, thu_tu INTEGER NOT NULL,
    mon_id TEXT NOT NULL, ten TEXT NOT NULL, loai TEXT NOT NULL, sl INTEGER NOT NULL, PRIMARY KEY (dong_id, thu_tu)
  ) STRICT;
  CREATE TABLE don_su_kien (
    id INTEGER PRIMARY KEY, don_id INTEGER NOT NULL REFERENCES don(id) ON DELETE CASCADE,
    trang_thai TEXT NOT NULL, nguoi_id INTEGER REFERENCES tai_khoan(id), luc INTEGER NOT NULL, ghi_chu TEXT NOT NULL DEFAULT ''
  ) STRICT;
  CREATE INDEX don_su_kien_don ON don_su_kien(don_id);
  CREATE TABLE danh_gia (
    don_id INTEGER PRIMARY KEY REFERENCES don(id) ON DELETE CASCADE, sao INTEGER NOT NULL CHECK (sao BETWEEN 1 AND 5),
    loi TEXT NOT NULL DEFAULT '', luc INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE khoan_chi (
    id INTEGER PRIMARY KEY, ngay TEXT NOT NULL, nhom TEXT NOT NULL, so_tien INTEGER NOT NULL CHECK (so_tien > 0), noi_dung TEXT NOT NULL,
    nguoi_id INTEGER REFERENCES tai_khoan(id), tao_luc INTEGER NOT NULL, da_xoa INTEGER NOT NULL DEFAULT 0,
    khoa_gui TEXT UNIQUE                                -- mất mạng rồi bấm lại vẫn chỉ ra một khoản
  ) STRICT;
  CREATE INDEX khoan_chi_ngay ON khoan_chi(ngay);
  CREATE TABLE nop_tien (
    ngay TEXT NOT NULL, nguoi_id INTEGER NOT NULL REFERENCES tai_khoan(id), phai_nop INTEGER NOT NULL, da_nop INTEGER NOT NULL CHECK (da_nop >= 0),
    ghi_chu TEXT NOT NULL DEFAULT '', nguoi_nhan_id INTEGER REFERENCES tai_khoan(id), luc INTEGER NOT NULL, PRIMARY KEY (ngay, nguoi_id)
  ) STRICT;
  CREATE TABLE nhat_ky (
    id INTEGER PRIMARY KEY, luc INTEGER NOT NULL, nguoi_id INTEGER, ten TEXT NOT NULL, viec TEXT NOT NULL, chi_tiet TEXT NOT NULL DEFAULT ''
  ) STRICT;
`, `
  -- Mỗi ngày có hai buổi, trưa và tối. Trước đó chỉ bán trưa nên mọi thứ đang có đều là buổi trưa.
  CREATE TABLE don_moi (
    id INTEGER PRIMARY KEY,
    so INTEGER NOT NULL,                                -- số phiếu trong buổi, đếm lại từ 1 mỗi buổi
    ngay TEXT NOT NULL,
    ca TEXT NOT NULL CHECK (ca IN ('trua', 'toi')),
    khoa_gui TEXT NOT NULL,
    tai_khoan_id INTEGER NOT NULL REFERENCES tai_khoan(id),
    me_id TEXT NOT NULL, me_tu TEXT NOT NULL, me_den TEXT NOT NULL,
    diem_id TEXT NOT NULL, noi TEXT NOT NULL, phong TEXT NOT NULL DEFAULT '',
    ten TEXT NOT NULL, sdt TEXT NOT NULL, ghi_chu TEXT NOT NULL DEFAULT '',
    so_khay INTEGER NOT NULL,
    tien_mon INTEGER NOT NULL, suat INTEGER NOT NULL,
    phi INTEGER NOT NULL, tien_ship INTEGER NOT NULL, tong INTEGER NOT NULL,
    trang_thai TEXT NOT NULL DEFAULT 'moi' CHECK (trang_thai IN ('moi', 'dang_lam', 'cho_giao', 'dang_giao', 'xong', 'khong_nhan', 'huy')),
    ly_do TEXT NOT NULL DEFAULT '',
    nguoi_giao_id INTEGER REFERENCES tai_khoan(id),
    thanh_toan TEXT CHECK (thanh_toan IN ('tien_mat', 'chuyen_khoan')),
    tao_luc INTEGER NOT NULL, sua_luc INTEGER NOT NULL,
    UNIQUE (ngay, ca, so), UNIQUE (tai_khoan_id, khoa_gui)
  ) STRICT;
  INSERT INTO don_moi (ca, id, so, ngay, khoa_gui, tai_khoan_id, me_id, me_tu, me_den, diem_id, noi, phong, ten, sdt, ghi_chu, so_khay, tien_mon, suat, phi, tien_ship, tong, trang_thai, ly_do, nguoi_giao_id, thanh_toan, tao_luc, sua_luc)
    SELECT 'trua', id, so, ngay, khoa_gui, tai_khoan_id, me_id, me_tu, me_den, diem_id, noi, phong, ten, sdt, ghi_chu, so_khay, tien_mon, suat, phi, tien_ship, tong, trang_thai, ly_do, nguoi_giao_id, thanh_toan, tao_luc, sua_luc FROM don;
  DROP TABLE don;
  ALTER TABLE don_moi RENAME TO don;
  CREATE INDEX don_tk ON don(tai_khoan_id, id DESC);

  CREATE TABLE lich_mon_moi (ngay TEXT NOT NULL, ca TEXT NOT NULL CHECK (ca IN ('trua', 'toi')), mon_id TEXT NOT NULL REFERENCES mon(id), PRIMARY KEY (ngay, ca, mon_id)) STRICT;
  INSERT INTO lich_mon_moi SELECT ngay, 'trua', mon_id FROM lich_mon;
  DROP TABLE lich_mon;
  ALTER TABLE lich_mon_moi RENAME TO lich_mon;

  CREATE TABLE het_mon_moi (ngay TEXT NOT NULL, ca TEXT NOT NULL CHECK (ca IN ('trua', 'toi')), mon_id TEXT NOT NULL REFERENCES mon(id), nguoi_id INTEGER, luc INTEGER NOT NULL, PRIMARY KEY (ngay, ca, mon_id)) STRICT;
  INSERT INTO het_mon_moi SELECT ngay, 'trua', mon_id, nguoi_id, luc FROM het_mon;
  DROP TABLE het_mon;
  ALTER TABLE het_mon_moi RENAME TO het_mon;

  CREATE TABLE nop_tien_moi (
    ngay TEXT NOT NULL, ca TEXT NOT NULL CHECK (ca IN ('trua', 'toi')), nguoi_id INTEGER NOT NULL REFERENCES tai_khoan(id),
    phai_nop INTEGER NOT NULL, da_nop INTEGER NOT NULL CHECK (da_nop >= 0),
    ghi_chu TEXT NOT NULL DEFAULT '', nguoi_nhan_id INTEGER REFERENCES tai_khoan(id), luc INTEGER NOT NULL, PRIMARY KEY (ngay, ca, nguoi_id)
  ) STRICT;
  INSERT INTO nop_tien_moi SELECT ngay, 'trua', nguoi_id, phai_nop, da_nop, ghi_chu, nguoi_nhan_id, luc FROM nop_tien;
  DROP TABLE nop_tien;
  ALTER TABLE nop_tien_moi RENAME TO nop_tien;
`, `
  -- Gộp với web CTECH Canteen: nhận tại quầy, ly nước có tuỳ chọn, ảnh và lời tả món, tên nhà thật của trường.
  CREATE TABLE diem_giao_moi (
    id TEXT PRIMARY KEY, kieu TEXT NOT NULL CHECK (kieu IN ('quay', 'sanh', 'phong')), ten TEXT NOT NULL,
    hoi TEXT NOT NULL DEFAULT '', vi_du TEXT NOT NULL DEFAULT '',
    danh_cho TEXT NOT NULL DEFAULT 'tat_ca' CHECK (danh_cho IN ('tat_ca', 'sinh_vien', 'giao_vien')),
    thu_tu INTEGER NOT NULL DEFAULT 0, dang_dung INTEGER NOT NULL DEFAULT 1, da_xoa INTEGER NOT NULL DEFAULT 0,
    phong_san TEXT NOT NULL DEFAULT ''                  -- tên phòng hay giao, cách nhau bằng dấu chấm phẩy, khách chạm là điền
  ) STRICT;
  INSERT INTO diem_giao_moi (id, kieu, ten, hoi, vi_du, danh_cho, thu_tu, dang_dung, da_xoa) SELECT id, kieu, ten, hoi, vi_du, danh_cho, thu_tu, dang_dung, da_xoa FROM diem_giao;
  DROP TABLE diem_giao;
  ALTER TABLE diem_giao_moi RENAME TO diem_giao;

  ALTER TABLE don ADD COLUMN kieu TEXT NOT NULL DEFAULT '';       -- cách nhận lúc đặt: quay là khách tự ra lấy, không cần người giao
  UPDATE don SET kieu = COALESCE((SELECT kieu FROM diem_giao g WHERE g.id = don.diem_id), CASE WHEN phong = '' THEN 'sanh' ELSE 'phong' END);
  ALTER TABLE don_dong ADD COLUMN tuy TEXT NOT NULL DEFAULT '';     -- mã ly nước, xem public/js/chung/do-uong.js
  ALTER TABLE don_dong ADD COLUMN tuy_chu TEXT NOT NULL DEFAULT ''; -- "Ít đá, 50% đường", giữ nguyên chữ lúc đặt
  ALTER TABLE don_dong ADD COLUMN cua TEXT NOT NULL DEFAULT '';     -- khay này của ai, lúc một người đặt hộ cả phòng
  ALTER TABLE mon ADD COLUMN mo_ta TEXT NOT NULL DEFAULT '';
  ALTER TABLE mon ADD COLUMN tuy TEXT NOT NULL DEFAULT '';          -- khách chọn được gì cho ly nước này: da, nong, ngot, them
  ALTER TABLE mon ADD COLUMN anh_lon TEXT NOT NULL DEFAULT '';      -- ảnh chụp thật, tên tệp trong public/img/nuoc hoặc tai-len/...
  UPDATE mon SET tuy = 'da', mo_ta = 'Trà pha loãng, uống mát.', anh_lon = 'tra-da' WHERE id = 'tra-da' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'da,nong,ngot', mo_ta = 'Sữa đậu nành nấu trong ngày, thơm bùi.', anh_lon = 'sua-dau' WHERE id = 'sua-dau' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'da,ngot', mo_ta = 'Cam vắt, uống lạnh là ngon nhất.', anh_lon = 'nuoc-cam' WHERE id = 'nuoc-cam' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'da,ngot,them', mo_ta = 'Trà Thái đỏ pha sữa, béo và thơm.', anh_lon = 'tra-thai' WHERE id = 'tra-thai' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'da,nong,ngot', mo_ta = 'Trà xanh, chanh tươi, chua ngọt dễ uống.', anh_lon = 'tra-chanh' WHERE id = 'tra-chanh' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'ngot', mo_ta = 'Trà nhài pha sữa, uống nóng.', anh_lon = 'sua-nhai' WHERE id = 'sua-nhai' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'ngot', mo_ta = 'Trà Thái xanh pha sữa, uống nóng.', anh_lon = 'sua-thai-xanh' WHERE id = 'sua-thai-xanh' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'da,nong,ngot', mo_ta = 'Ca cao đậm trộn cà phê, ngọt nhẹ.', anh_lon = 'ca-cao-cafe' WHERE id = 'ca-cao-cafe' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'ngot', mo_ta = 'Ca cao nóng phủ lớp kem muối.', anh_lon = 'ca-cao-muoi' WHERE id = 'ca-cao-muoi' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'da,nong,ngot', mo_ta = 'Cà phê sữa thơm mùi hạnh nhân rang.', anh_lon = 'ca-phe-hanh-nhan' WHERE id = 'ca-phe-hanh-nhan' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'them', mo_ta = 'Sữa chua đánh đá với mứt vải.', anh_lon = 'sua-chua-vai' WHERE id = 'sua-chua-vai' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'them', mo_ta = 'Sữa chua đánh đá với bột trà xanh.', anh_lon = 'sua-chua-matcha' WHERE id = 'sua-chua-matcha' AND loai = 'nuoc';
  UPDATE mon SET tuy = 'da,ngot,them', mo_ta = 'Sữa tươi với trân châu dẻo.', anh_lon = 'sua-tuoi-tran-chau' WHERE id = 'sua-tuoi-tran-chau' AND loai = 'nuoc';

  -- Ba mức suất tạm hồi đầu đổi thành hai mức căng tin đang bán. Đơn cũ vẫn giữ giá và số món của mức cũ.
  INSERT OR IGNORE INTO muc_suat (id, gia, man, rau) SELECT column1, column2, column3, column4 FROM (VALUES ('s32', 32400, 3, 1), ('s37', 37400, 4, 1))
    WHERE (SELECT COUNT(*) FROM muc_suat WHERE (id, gia, man, rau, dang_ban) IN (VALUES ('s25', 25000, 2, 1, 1), ('s30', 30000, 3, 1, 1), ('s35', 35000, 3, 2, 1))) = (SELECT COUNT(*) FROM muc_suat) AND (SELECT COUNT(*) FROM muc_suat) = 3;
  UPDATE cai_dat SET gia_tri = json_set(gia_tri, '$.muc', 's32') WHERE khoa = 'goiY' AND json_extract(gia_tri, '$.muc') IN ('s30', 's35') AND EXISTS (SELECT 1 FROM muc_suat WHERE id = 's32')
    AND (SELECT COUNT(*) FROM json_each(gia_tri, '$.mon') j JOIN mon m ON m.id = j.value WHERE m.loai = 'rau') <= 1;
  UPDATE muc_suat SET dang_ban = 0 WHERE id IN ('s25', 's30', 's35') AND (SELECT COUNT(*) FROM muc_suat WHERE id IN ('s32', 's37')) = 2;

  -- Dữ liệu đang có mà còn nguyên tên nhà bịa hồi đầu thì đổi sang nhà thật. Chỗ nào quản trị đã tự sửa thì để yên.
  INSERT OR IGNORE INTO diem_giao (id, kieu, ten, hoi, vi_du, danh_cho, thu_tu, phong_san)
    SELECT column1, column2, column3, column4, column5, column6, column7, column8 FROM (VALUES
    ('quay', 'quay', 'Quầy căng tin, tầng 1 nhà N05', '', '', 'tat_ca', 0, ''),
    ('sanh-n01', 'sanh', 'Sảnh nhà N01', '', '', 'tat_ca', 1, ''),
    ('sanh-n02', 'sanh', 'Sảnh nhà N02', '', '', 'tat_ca', 2, ''),
    ('sanh-n03', 'sanh', 'Sảnh nhà N03', '', '', 'tat_ca', 3, ''),
    ('sanh-n04', 'sanh', 'Sảnh nhà N04', '', '', 'tat_ca', 4, ''),
    ('sanh-n05', 'sanh', 'Sảnh nhà N05', '', '', 'tat_ca', 5, ''),
    ('hoa-sen', 'sanh', 'Quảng trường Hoa Sen', '', '', 'tat_ca', 6, ''),
    ('san-bong', 'sanh', 'Sân bóng đá', '', '', 'tat_ca', 7, ''),
    ('phong-n01', 'phong', 'Nhà N01', 'Phòng nào?', 'phòng máy, tầng 2', 'tat_ca', 8, 'phòng máy;hội trường;phòng Công tác HSSV;phòng Tiếng Nhật lớn;phòng Tiếng Nhật bé'),
    ('phong-n02', 'phong', 'Nhà N02', 'Phòng nào?', 'xưởng ô tô, tầng 1', 'tat_ca', 9, 'xưởng ô tô, tầng 1;phòng thực hành điện, tầng 2;sân cầu lông'),
    ('ktx', 'phong', 'Ký túc xá, tầng 3 nhà N02', 'Phòng số mấy?', '304', 'tat_ca', 10, ''),
    ('phong-n03', 'phong', 'Nhà N03', 'Phòng nào?', '103', 'tat_ca', 11, '101;102;103;105'),
    ('phong-n04', 'phong', 'Nhà N04', 'Phòng nào?', '106', 'tat_ca', 12, 'phòng Y tế;106;Trung tâm Ngoại ngữ, tầng 2;phòng Tiếng Hán'),
    ('phong-n05', 'phong', 'Thư viện, tầng 4 nhà N05', 'Chỗ nào trong thư viện?', 'cửa vào', 'tat_ca', 13, 'cửa thư viện;phòng họp thư viện'),
    ('phong-khoa', 'phong', 'Văn phòng khoa, nhà N05', 'Phòng nào?', 'phòng Đào tạo, tầng 2', 'giao_vien', 14, 'phòng Đào tạo, tầng 2;phòng Kế toán, tầng 2;Ban Giám hiệu, tầng 2'))
    WHERE EXISTS (SELECT 1 FROM diem_giao WHERE (id, ten) IN (VALUES ('nha-a', 'Sảnh nhà A'), ('nha-b', 'Sảnh nhà B'), ('nha-c', 'Sảnh nhà C'), ('thu-vien', 'Sảnh thư viện'), ('sanh-ktx-1', 'Sảnh KTX khu 1'), ('sanh-ktx-2', 'Sảnh KTX khu 2'), ('ktx-1', 'KTX khu 1'), ('ktx-2', 'KTX khu 2'), ('van-phong', 'Văn phòng thầy cô')) AND da_xoa = 0);
  UPDATE diem_giao SET da_xoa = 1, dang_dung = 0 WHERE (id, ten) IN (VALUES ('nha-a', 'Sảnh nhà A'), ('nha-b', 'Sảnh nhà B'), ('nha-c', 'Sảnh nhà C'), ('thu-vien', 'Sảnh thư viện'), ('sanh-ktx-1', 'Sảnh KTX khu 1'), ('sanh-ktx-2', 'Sảnh KTX khu 2'), ('ktx-1', 'KTX khu 1'), ('ktx-2', 'KTX khu 2'), ('van-phong', 'Văn phòng thầy cô'));
`, `
  -- Món hết sau khi khách đã đặt: phiếu ghi luôn món thay. Tem đã in: nhớ dấu của tem để biết phiếu có đổi gì sau lúc in.
  ALTER TABLE don_mon ADD COLUMN truoc TEXT NOT NULL DEFAULT '';    -- các lần đổi trước, để hoàn tác và để biết khách đặt món gì lúc đầu
  ALTER TABLE don_mon ADD COLUMN du INTEGER NOT NULL DEFAULT 0;     -- món đã báo hết nhưng bếp còn giữ phần cho phiếu này
  ALTER TABLE don ADD COLUMN tem TEXT NOT NULL DEFAULT '';
`, `
  -- Lời đánh giá viết bậy thì quản trị ẩn khỏi trang chủ. Người viết vẫn thấy, mục Đánh giá vẫn giữ.
  ALTER TABLE danh_gia ADD COLUMN an INTEGER NOT NULL DEFAULT 0;
  -- Văn phòng khoa mà hỏi phòng nào thì thầy cô không biết ghi gì. Quản trị đã tự sửa câu hỏi thì để yên.
  UPDATE diem_giao SET hoi = 'Khoa hoặc phòng nào?', vi_du = 'khoa Điện' WHERE id = 'phong-khoa' AND hoi = 'Phòng nào?' AND vi_du = 'phòng Đào tạo, tầng 2';
`, `
  -- Khẩu phần do người ở quầy tự múc nên không ghi mỗi món mấy quả, mấy miếng nữa.
  ALTER TABLE mon DROP COLUMN phan;
  -- Hai mức giá lẻ lấy lúc gộp web thì làm tròn. Quản trị đã tự đổi giá thì để yên.
  UPDATE muc_suat SET gia = 30000 WHERE id = 's32' AND gia = 32400;
  UPDATE muc_suat SET gia = 35000 WHERE id = 's37' AND gia = 37400;
`, `
  -- Khách đặt không cần tài khoản: chỉ có email nhận hóa đơn. Mỗi trình duyệt một dòng riêng, cột email mang mã 'khach:...' nên không đụng tài khoản thật cùng email.
  ALTER TABLE tai_khoan ADD COLUMN email_khach TEXT NOT NULL DEFAULT '';
  ALTER TABLE don ADD COLUMN email TEXT NOT NULL DEFAULT '';        -- nơi gửi hóa đơn, trống là đơn của người có tài khoản
  ALTER TABLE don ADD COLUMN thu_luc INTEGER;                       -- đã gửi hóa đơn lúc nào, trống là chưa gửi
`];

const lenh = new Map();
const chuanBi = (sql) => {
  if (!lenh.has(sql)) lenh.set(sql, db.prepare(sql));
  return lenh.get(sql);
};
/** Một dòng, hoặc undefined. */
export const mot = (sql, ...so) => chuanBi(sql).get(...so);
export const nhieu = (sql, ...so) => chuanBi(sql).all(...so);
export const chay = (sql, ...so) => chuanBi(sql).run(...so);

let trongGiaoDich = false;
/** Làm hết hoặc không làm gì: có lỗi ở giữa thì mọi thay đổi trong viec() được bỏ. */
export function giaoDich(viec) {
  if (trongGiaoDich) return viec();
  db.exec('BEGIN IMMEDIATE');
  trongGiaoDich = true;
  try {
    const kq = viec();
    db.exec('COMMIT');
    return kq;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  } finally {
    trongGiaoDich = false;
  }
}

const { user_version: dangO } = db.prepare('PRAGMA user_version').get();
if (dangO < NANG_CAP.length) {
  // Dữ liệu cũ thì chép ra một bản trước khi đổi cấu trúc. Tên khác bản sao lưu thường nên không bị dọn mất
  if (dangO) db.prepare('VACUUM INTO ?').run(join(THU_MUC_LUU, `truoc-nang-cap-${dangO + 1}-${Date.now()}.db`));
  // Bỏ một bảng cũ khi đang giữ khóa ngoại thì SQLite xóa luôn các dòng trỏ tới nó, nên tắt trong lúc đổi rồi soát lại
  db.exec('PRAGMA foreign_keys = OFF');
  for (let i = dangO; i < NANG_CAP.length; i++) {
    giaoDich(() => {
      db.exec(NANG_CAP[i]);
      if (db.prepare('PRAGMA foreign_key_check').all().length) throw new Error(`Nâng cấp dữ liệu lần ${i + 1} làm hỏng liên kết giữa các bảng nên đã bỏ.`);
      db.exec(`PRAGMA user_version = ${i + 1}`);
    });
  }
  db.exec('PRAGMA foreign_keys = ON');
}

const GIU_BAN_LUU = 14;
const cacBanLuu = () => { try { return readdirSync(THU_MUC_LUU).filter((f) => /^khay-xanh-[\d-]+\.db$/.test(f)).sort(); } catch { return []; } }; // thư mục bị xoá thì coi như chưa có bản nào
async function chepRa() {
  mkdirSync(THU_MUC_LUU, { recursive: true });
  const ten = `khay-xanh-${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace(/[T:]/g, '-')}.db`;
  // Chép ra tên tạm rồi mới đổi tên, để bản chép dở lúc mất điện không bị nhầm là bản lưu tốt
  const tam = join(THU_MUC_LUU, `dang-chep-${process.pid}.tam`);
  for (const f of readdirSync(THU_MUC_LUU)) if (/^dang-chep-.*\.tam(-journal)?$/.test(f) && Date.now() - statSync(join(THU_MUC_LUU, f)).mtimeMs > 3600e3) rmSync(join(THU_MUC_LUU, f), { force: true }); // sót lại từ lần tắt máy ngang
  rmSync(tam, { force: true });
  await backup(db, tam);
  renameSync(tam, join(THU_MUC_LUU, ten));
  cpSync(THU_MUC_ANH, ANH_DA_LUU, { recursive: true, force: false }); // hình món tải lên, tệp nào có rồi thì thôi
  const ds = cacBanLuu();
  const cuoiNgay = [...new Map(ds.map((f) => [f.slice(0, 20), f])).values()];
  const giu = new Set([...ds.slice(-GIU_BAN_LUU), ...cuoiNgay.slice(-GIU_BAN_LUU)]);
  for (const f of ds) if (!giu.has(f)) rmSync(join(THU_MUC_LUU, f), { force: true });
  return ten;
}
let dangLuu = null;
/** Chép cơ sở dữ liệu ra du-lieu/sao-luu/. Giữ 14 bản mới nhất và bản cuối của 14 ngày gần nhất. Trả về tên tệp. */
export const saoLuu = () => (dangLuu ??= chepRa().finally(() => { dangLuu = null; }));
export const banLuuMoiNhat = () => cacBanLuu().at(-1) ?? '';
