// Dữ liệu của bản chỉ bán buổi trưa mở bằng bản có hai buổi: không mất dòng nào, mọi thứ cũ thành buổi trưa.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import { GOC, batTienTrinh, docCsv, khay, moMay, thuMucTam, xoaThuMuc } from './do-nghe.mjs';

// Cấu trúc bản cũ là phần tử đầu của NANG_CAP. Phần đó đã phát hành nên không bao giờ được sửa
const CAU_TRUC_CU = /const NANG_CAP = \[`([^`]*)`/.exec(readFileSync(join(GOC, 'may-chu/csdl.mjs'), 'utf8'))[1];
const luc = (s) => Date.parse(`${s}+07:00`);
const PHIEN = Object.fromEntries([['khach', 2], ['quanTri', 1], ['ship', 3]].map(([ten, id]) => [ten, { id, ma: ten.padEnd(43, 'x') }]));
// [id, số phiếu, ngày, người đặt, trạng thái, trả bằng, tổng, giờ đặt]
const DON = [
  [1, 1, '2026-12-24', 2, 'xong', 'tien_mat', 28000, '2026-12-24T09:00'],
  [2, 2, '2026-12-24', 4, 'xong', 'chuyen_khoan', 31000, '2026-12-24T09:05'],
  [3, 3, '2026-12-24', 2, 'khong_nhan', null, 28000, '2026-12-24T09:10'],
  [4, 1, '2026-12-25', 2, 'xong', 'tien_mat', 28000, '2026-12-24T18:30'],
  [5, 2, '2026-12-25', 4, 'huy', null, 28000, '2026-12-25T08:00'],
  [7, 1, '2026-12-28', 2, 'moi', null, 28000, '2026-12-26T20:00'],
];

/** Ghi dữ liệu bản cũ vào thư mục, để nguyên phần còn nằm trong tệp -wal như lúc máy bị tắt ngang. */
function taoBanCu(duLieu) {
  const nhap = thuMucTam();
  const db = new DatabaseSync(join(nhap, 'khay-xanh.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; PRAGMA foreign_keys = ON');
  db.exec(CAU_TRUC_CU);
  db.exec('PRAGMA user_version = 1');
  const them = (bang, ...cac) => { for (const d of cac) db.prepare(`INSERT INTO ${bang} (${Object.keys(d).join(', ')}) VALUES (${Object.keys(d).map(() => '?').join(', ')})`).run(...Object.values(d)); };
  const tk = (id, email, ten, vai_tro, loai = null) => ({ id, email, ten, sdt: '0912345678', vai_tro, loai, tao_luc: 1 });
  them('tai_khoan', tk(1, 'quantri', 'Quản trị', 'quan_tri'), tk(2, 'an@truong.edu.vn', 'An', 'nguoi_dung', 'sinh_vien'), tk(3, 'ship', 'Tuấn Anh', 'nhan_vien'), tk(4, 'ha@truong.edu.vn', 'Hà', 'nguoi_dung', 'giao_vien'));
  them('phien', ...Object.values(PHIEN).map(({ id, ma }) => ({ ma_bam: createHash('sha256').update(ma).digest('hex'), tai_khoan_id: id, tao_luc: Date.now(), het_han: Date.now() + 864e5 })));
  them('muc_suat', { id: 's25', gia: 25000, man: 2, rau: 1 });
  them('mon', ...[['thit-kho', 'man', 'Thịt kho', 0], ['ca-kho', 'man', 'Cá kho', 0], ['rau-muong', 'rau', 'Rau muống', 0], ['canh-trung', 'canh', 'Canh trứng', 0], ['tra-da', 'nuoc', 'Trà đá', 3000]].map(([id, loai, ten, gia]) => ({ id, loai, ten, gia })));
  them('diem_giao', { id: 'nha-a', kieu: 'sanh', ten: 'Cổng sau' });
  them('cai_dat', { khoa: 'chotDon', gia_tri: '"10:15"' }, { khoa: 'meGiao', gia_tri: '[{"id":"me-4","tu":"11:30","den":"12:30"}]' }, { khoa: 'suatToiDa', gia_tri: '80' });
  for (const [id, so, ngay, tai_khoan_id, trang_thai, thanh_toan, tong, dat] of DON) {
    const nuoc = tong > 28000;
    const giao = ['xong', 'khong_nhan'].includes(trang_thai);
    them('don', { id, so, ngay, khoa_gui: `khoa-cu-${id}`, tai_khoan_id, me_id: 'me-4', me_tu: '11:30', me_den: '12:30', diem_id: 'nha-a', noi: 'Cổng sau', ten: 'An', sdt: '0912345678', ghi_chu: `đơn ${id}`, so_khay: 1, tien_mon: tong - 3000, suat: 1, phi: 3000, tien_ship: 3000, tong, trang_thai, ly_do: trang_thai === 'huy' ? 'Khách tự huỷ' : '', nguoi_giao_id: giao ? 3 : null, thanh_toan, tao_luc: luc(dat), sua_luc: luc(dat) + 1 });
    them('don_dong', { id: id * 10, don_id: id, loai: 'suat', muc_id: 's25', ten: 'Khay cơm', gia: 25000, sl: 1 }, ...(nuoc ? [{ id: id * 10 + 1, don_id: id, loai: 'nuoc', muc_id: null, ten: 'Trà đá', gia: 3000, sl: 1 }] : []));
    them('don_mon', { dong_id: id * 10, thu_tu: 0, mon_id: 'com-trang', ten: 'Cơm trắng', loai: 'com', sl: 1 }, { dong_id: id * 10, thu_tu: 1, mon_id: 'thit-kho', ten: 'Thịt kho', loai: 'man', sl: 2 }, ...(nuoc ? [{ dong_id: id * 10 + 1, thu_tu: 0, mon_id: 'tra-da', ten: 'Trà đá', loai: 'nuoc', sl: 1 }] : []));
    them('don_su_kien', { don_id: id, trang_thai: 'moi', nguoi_id: tai_khoan_id, luc: luc(dat) }, ...(trang_thai === 'moi' ? [] : [{ don_id: id, trang_thai, nguoi_id: giao ? 3 : tai_khoan_id, luc: luc(dat) + 1 }]));
  }
  them('danh_gia', { don_id: 1, sao: 5, loi: 'Ngon', luc: 5 }, { don_id: 4, sao: 3, loi: '', luc: 6 });
  them('het_mon', { ngay: '2026-12-25', mon_id: 'ca-kho', nguoi_id: 3, luc: 7 }, { ngay: '2026-12-28', mon_id: 'ca-kho', nguoi_id: 3, luc: 8 });
  them('lich_mon', ...['thit-kho', 'ca-kho', 'rau-muong'].map((mon_id) => ({ ngay: '2026-12-28', mon_id })));
  them('nop_tien', { ngay: '2026-12-24', nguoi_id: 3, phai_nop: 28000, da_nop: 27000, ghi_chu: 'Thiếu tiền lẻ', nguoi_nhan_id: 1, luc: 9 });
  them('khoan_chi', { ngay: '2026-12-24', nhom: 'nguyen_lieu', so_tien: 40000, noi_dung: 'Thịt', nguoi_id: 1, tao_luc: 1 });
  them('nhat_ky', { luc: 1, nguoi_id: 1, ten: 'Quản trị', viec: 'Sửa món', chi_tiet: 'Thịt kho' });
  for (const f of ['khay-xanh.db', 'khay-xanh.db-wal']) cpSync(join(nhap, f), join(duLieu, f));
  const cu = docHet(db);
  db.close();
  xoaThuMuc(nhap);
  return cu;
}

/** Mọi bảng, mọi dòng: { tên bảng: [dòng] }. */
const docHet = (db) => Object.fromEntries(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(({ name }) => [name, db.prepare(`SELECT * FROM ${name} ORDER BY rowid`).all().map((d) => ({ ...d }))]));
const mo = (tep, viec) => { const db = new DatabaseSync(tep); try { return viec(db); } finally { db.close(); } };
const banChep = (duLieu) => readdirSync(join(duLieu, 'sao-luu')).filter((f) => f.startsWith('truoc-nang-cap'));
const CO_BUOI = ['don', 'lich_mon', 'het_mon', 'nop_tien'];

describe('nâng cấp dữ liệu bản chỉ bán buổi trưa', () => {
  test('không mất dòng nào, mọi thứ cũ thành buổi trưa, có bản chép trước khi đổi, bật lần hai không làm lại', async (t) => {
    const duLieu = thuMucTam();
    t.after(() => xoaThuMuc(duLieu));
    const cu = taoBanCu(duLieu);
    assert.ok(['don', 'don_dong', 'don_mon', 'don_su_kien', 'danh_gia', 'het_mon', 'lich_mon', 'nop_tien', 'khoan_chi', 'nhat_ky', 'phien'].every((b) => cu[b].length), 'bản cũ có đủ mọi loại dữ liệu');
    const COT_MOI = { tai_khoan: { email_khach: '' }, don: { kieu: 'sanh', tem: '', email: '', thu_luc: null }, don_dong: { tuy: '', tuy_chu: '', cua: '' }, don_mon: { truoc: '', du: 0 }, diem_giao: { phong_san: '' }, mon: { mo_ta: '', tuy: '', anh_lon: '' }, danh_gia: { an: 0 } }; // từ lần 3 thêm các cột này
    const mong = Object.fromEntries(Object.entries(cu).map(([b, ds]) => [b, ds.map((d) => ({ ...d, ...(CO_BUOI.includes(b) && { ca: 'trua' }), ...COT_MOI[b] }))]));
    for (const m of mong.mon) delete m.phan; // lần 6 bỏ cột khẩu phần
    Object.assign(mong.mon.find((m) => m.id === 'tra-da'), { mo_ta: 'Trà pha loãng, uống mát.', tuy: 'da', anh_lon: 'tra-da' });

    const may = await moMay({ duLieu, lenMon: false });
    const db = may.db();
    const { phien, ...sau } = docHet(db);
    assert.deepEqual(sau, Object.fromEntries(Object.entries(mong).filter(([b]) => b !== 'phien')));
    assert.equal(phien.length, 3, 'người đang đăng nhập không bị thoát');
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.equal(db.prepare('PRAGMA user_version').get().user_version, 7);
    assert.deepEqual(db.prepare("SELECT name FROM sqlite_master WHERE sql LIKE '%\\_moi%' ESCAPE '\\' OR name LIKE '%\\_moi' ESCAPE '\\'").all(), [], 'không còn dấu vết của bảng tạm');
    assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'don_tk'").get());

    // Bản chép là đúng dữ liệu cũ, gồm cả phần còn nằm trong tệp -wal
    const [ban, ...thua] = banChep(duLieu);
    assert.deepEqual(thua, []);
    mo(join(duLieu, 'sao-luu', ban), (c) => { assert.equal(c.prepare('PRAGMA user_version').get().user_version, 1); assert.deepEqual(docHet(c), cu); });

    await may.tat();
    const lai = await moMay({ duLieu, lenMon: false });
    assert.deepEqual(banChep(duLieu), [ban], 'đã nâng cấp rồi thì không chép và không đổi lần nữa');
    assert.deepEqual(docHet(lai.db()).don, mong.don);
    await lai.tat();
  });

  test('tên nhà và mức suất bịa hồi đầu đổi sang tên thật, chỗ quản trị đã tự sửa thì để yên', async (t) => {
    for (const [ten, gia, moi] of [['Sảnh nhà A', 30000, true], ['Cổng sau', 31000, false]]) {
      const duLieu = thuMucTam();
      t.after(() => xoaThuMuc(duLieu));
      taoBanCu(duLieu);
      mo(join(duLieu, 'khay-xanh.db'), (db) => {
        db.prepare("UPDATE diem_giao SET ten = ? WHERE id = 'nha-a'").run(ten);
        db.prepare("INSERT INTO muc_suat (id, gia, man, rau) VALUES ('s30', ?, 3, 1), ('s35', 35000, 3, 2)").run(gia);
      });
      const may = await moMay({ duLieu, lenMon: false });
      const { noiNhan, mucSuat } = (await may.khach().goi('GET', '/api/khoi-dau')).than;
      const noi = noiNhan.map((k) => k.diem.map((d) => d.ten));
      if (moi) {
        assert.deepEqual([noi[0], noi[1].length, noi[1].includes('Sảnh nhà N01'), noi.flat().includes(ten)], [['Quầy căng tin, tầng 1 nhà N05'], 7, true, false]);
        assert.deepEqual(noiNhan[2].diem.filter((d) => d.id === 'phong-khoa').map((d) => [d.hoi, d.viDu]), [['Khoa hoặc phòng nào?', 'khoa Điện']]);
        assert.deepEqual(mucSuat.map((m) => [m.gia, m.man, m.rau]), [[30000, 3, 1], [35000, 4, 1]]);
      } else {
        assert.deepEqual(noi, [[], ['Cổng sau'], []]);
        assert.deepEqual(mucSuat.map((m) => m.gia), [25000, 31000, 35000]);
      }
      assert.equal((await may.db().prepare('SELECT COUNT(*) AS n FROM don').get()).n, DON.length);
      await may.tat();
    }
  });

  test('sau khi nâng cấp thì đơn cũ, sổ tiền cũ, cài đặt cũ vẫn dùng được, buổi tối lên món là bán được', async (t) => {
    const duLieu = thuMucTam();
    taoBanCu(duLieu);
    const may = await moMay({ duLieu, lenMon: false });
    t.after(() => may.dong());
    const vao = (ten) => Object.assign(may.khach(), { cookie: `kx_phien=${PHIEN[ten].ma}` });
    const [an, quanTri, ship] = ['khach', 'quanTri', 'ship'].map(vao);
    const xem = async (ai, duong) => { const { ma, than } = await ai.goi('GET', duong); assert.equal(ma, 200, `${duong} ${JSON.stringify(than)}`); return than; };

    const { don } = await xem(an, '/api/don');
    assert.deepEqual(don.map((d) => [d.id, d.so, d.ca, d.ghiChu]), [[7, 1, 'trua', 'đơn 7'], [4, 1, 'trua', 'đơn 4'], [3, 3, 'trua', 'đơn 3'], [1, 1, 'trua', 'đơn 1']]);
    assert.deepEqual(don.at(-1).danhGia, { sao: 5, loi: 'Ngon' });
    assert.equal(don.at(-1).dong[0].chiTiet, 'Cơm trắng, 2 phần thịt kho');

    const { cacBuoi } = await xem(an, '/api/khoi-dau');
    const mon = (b) => Object.fromEntries(b.nhom.flatMap((n) => n.mon).map((m) => [m.id, m.het]));
    assert.deepEqual(cacBuoi.map((b) => [b.ma, b.chotDon, b.meGiao.map((m) => m.id), b.conSuat]), [['2026-12-28-trua', '10:15', ['me-4'], 79], ['2026-12-28-toi', '16:00', ['toi-1', 'toi-2'], 120]]);
    assert.deepEqual(cacBuoi.map((b) => [b.daLen, mon(b)]), [[true, { 'thit-kho': false, 'ca-kho': true, 'rau-muong': false, 'tra-da': false }], [false, { 'thit-kho': false, 'ca-kho': false, 'rau-muong': false, 'canh-trung': false, 'tra-da': false }]], 'món đã chọn và món hết đã ghi là của buổi trưa, buổi tối chưa ai lên món nên chỉ xem trước');

    const dt = await xem(quanTri, '/api/qt/doanh-thu?tu=2026-12-24&den=2026-12-28');
    assert.deepEqual([dt.tong.thu, dt.tong.thuTrua, dt.tong.thuToi, dt.tong.chi, dt.doiChieu.khop], [87000, 87000, 0, 40000, true]);
    const { nguoi } = await xem(quanTri, '/api/qt/doi-soat?buoi=2026-12-24-trua');
    assert.deepEqual(nguoi.map((n) => [n.id, n.tienMat, n.daNop, n.lech, n.ghiChu]), [[3, 28000, 27000, -1000, 'Thiếu tiền lẻ']]);
    assert.deepEqual(docCsv((await quanTri.goi('GET', '/api/qt/don.csv?tu=2026-12-24&den=2026-12-28')).than).slice(1, -1).map((d) => d.slice(0, 3)), [['2026-12-28', 'trưa', '1'], ['2026-12-25', 'trưa', '2'], ['2026-12-25', 'trưa', '1'], ['2026-12-24', 'trưa', '3'], ['2026-12-24', 'trưa', '2'], ['2026-12-24', 'trưa', '1']]);

    // Buổi trưa đếm số phiếu tiếp từ đơn cũ, buổi tối bắt đầu từ 1
    const dat = async (ca) => { const { ma, than } = await an.dat({ ca, khay: [khay('s25', ['thit-kho', 'rau-muong'], '')] }); assert.equal(ma, 201, JSON.stringify(than)); return than.don; };
    assert.equal((await dat('trua')).so, 2);
    assert.equal((await an.dat({ ca: 'toi', khay: [khay('s25', ['thit-kho'], '')] })).than.ma, 'chua-len-mon');
    assert.equal((await ship.goi('POST', '/api/nv/mon/chep', { buoi: '2026-12-28-toi', tu: '2026-12-28-trua' })).than.daLen, true, 'lấy lại được món đã chọn từ bản cũ');
    const toi = await dat('toi');
    assert.equal(toi.so, 1);
    assert.equal((await ship.chuyen(7, 'moi', 'dang_lam')).ma, 200);
    // Khóa ngoại đã bật lại: xoá đơn thì các dòng của nó đi theo
    may.db().prepare('DELETE FROM don WHERE id = ?').run(toi.id);
    assert.equal(may.db().prepare('SELECT COUNT(*) AS n FROM don_dong WHERE don_id = ?').get(toi.id).n, 0);
  });

  test('dữ liệu cũ đã hỏng sẵn thì dừng lại, giữ nguyên bản cũ chứ không đổi nửa chừng', async (t) => {
    const duLieu = thuMucTam();
    t.after(() => xoaThuMuc(duLieu));
    taoBanCu(duLieu);
    const tep = join(duLieu, 'khay-xanh.db');
    const cu = mo(tep, (db) => { db.exec('PRAGMA foreign_keys = OFF'); db.prepare("INSERT INTO don_su_kien (don_id, trang_thai, luc) VALUES (999, 'moi', 1)").run(); return docHet(db); });
    const tt = batTienTrinh({ duLieu, cong: 3198, gio: '2026-12-28T09:00' });
    assert.equal(await tt.san, false);
    assert.equal(await tt.thoat, 1);
    assert.match(tt.nhatKy, /làm hỏng liên kết giữa các bảng nên đã bỏ/);
    mo(tep, (db) => { assert.equal(db.prepare('PRAGMA user_version').get().user_version, 1); assert.deepEqual(docHet(db), cu); });
  });

  test('máy mới tinh thì không có gì để chép', async (t) => {
    const may = await moMay();
    t.after(() => may.dong());
    assert.deepEqual(banChep(may.duLieu), []);
    assert.ok(existsSync(join(may.duLieu, 'khay-xanh.db')));
  });
});
