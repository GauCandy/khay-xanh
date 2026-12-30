// Hai buổi mỗi ngày: buổi nào nhận đơn lúc nào, và mọi thứ của buổi này không lẫn sang buổi kia.
// Phần lớn gọi thẳng mã máy chủ và tự vặn đồng hồ, để thử được mọi mốc giờ mà không phải chờ.
import assert from 'node:assert/strict';
import { after, afterEach, before, describe, mock, test } from 'node:test';
import { THU_HAI, TOI, TRUA, docCsv, giaoXong, gieoMauThu, khay, lenHet, moQuan, taoNguoi, thuMucTam, xoaThuMuc } from './do-nghe.mjs';

process.env.DU_LIEU = thuMucTam();
process.env.GIO_GIA = '';
const { chay, db, mot } = await import('../may-chu/csdl.mjs');
const { gieoLanDau } = await import('../may-chu/mau.mjs');
const { MAC_DINH, caiDat, ghiCaiDat } = await import('../may-chu/cai-dat.mjs');
const { cacBuoiNhan, cacBuoiToi, maBuoi } = await import('../may-chu/gio.mjs');
const { khoiDau } = await import('../may-chu/khoi-dau.mjs');
const { chuyenTrangThai, datCom, khachHuy, motDon } = await import('../may-chu/don-hang.mjs');
const nv = await import('../may-chu/nhan-vien.mjs');
const qt = await import('../may-chu/quan-tri.mjs');
const dt = await import('../may-chu/doanh-thu.mjs');

let bayGio = 0;
/** Vặn đồng hồ của máy chủ tới một giờ Việt Nam. */
const luc = (s) => { bayGio = Date.parse(`${s}+07:00`); };
const P = (o) => new URLSearchParams(o);
const HAI_CA = [['trua', 'toi'], ['toi', 'trua']];

describe('hai buổi mỗi ngày', () => {
  let quanTri;
  let bep;
  let ship;
  let dem = 0;
  const taiKhoan = (vai, loai = null) => { const { lastInsertRowid } = chay("INSERT INTO tai_khoan (email, ten, sdt, vai_tro, loai, tao_luc) VALUES (?, ?, '0912345678', ?, ?, 0)", `tk${++dem}@truong.edu.vn`, `Người ${dem}`, vai, loai); return mot('SELECT * FROM tai_khoan WHERE id = ?', lastInsertRowid); };
  const khach = () => taiKhoan('nguoi_dung', 'sinh_vien');
  const buoiCua = (ca) => khoiDau(null).cacBuoi.find((b) => b.ca === ca);
  const dat = (toi, ca, doi) => { const b = buoiCua(ca); return datCom(toi, { khoa: `hai-buoi-${++dem}`, buoi: b.ma, khay: [khay()], nuoc: {}, diemId: 'nha-a', phong: '', meId: b.meGiao[0].id, ten: 'An', sdt: '0912345678', tong: 28000, ...doi }); };
  /** Mã lỗi, hoặc 'được' nếu làm xong. */
  const thu = (viec) => { try { viec(); return 'được'; } catch (e) { if (!e.than) throw e; return e.than.ma ?? e.trangThai; } };
  /** Đưa đơn đi lần lượt tới bước den. */
  const toiBuoc = (id, den, thanhToan = 'tien_mat') => {
    const duong = ['moi', 'dang_lam', 'cho_giao', 'dang_giao', 'xong'];
    for (let i = duong.indexOf(motDon(id).trangThai); i < duong.indexOf(den); i++) chuyenTrangThai(i < 2 ? bep : ship, id, { tu: duong[i], den: duong[i + 1], thanhToan });
  };
  const sua = (doi) => qt.suaCaiDat(quanTri, doi);
  /** Nhân viên bấm cho tới khi buổi đó có đúng các món ăn này. */
  const lenDung = (buoi, ids) => { for (const m of nv.xemMon(nv.layBuoi(buoi)).mon) if (m.loai !== 'nuoc' && m.ban !== ids.includes(m.id)) nv.lenMon(bep, m.id, { buoi, ban: !m.ban }); };

  before(async () => {
    mock.method(Date, 'now', () => bayGio);
    luc('2026-12-01T08:00');
    await gieoLanDau();
    gieoMauThu(process.env.DU_LIEU);
    quanTri = mot("SELECT * FROM tai_khoan WHERE vai_tro = 'quan_tri'");
    [bep, ship] = [taiKhoan('nhan_vien'), taiKhoan('nhan_vien')];
    lenHet(process.env.DU_LIEU, '2026-12-25', 30); // đủ món cho mọi buổi trong các bài dưới, bài nào cần khác thì tự cất bớt
  });
  // Bài nào hỏng giữa chừng cũng không để lại cài đặt lạ cho bài sau
  afterEach(() => ghiCaiDat({ ...MAC_DINH, nghiTuan: [0, 6] })); // lịch viết tay ở dưới tính cho căng tin nghỉ cả thứ Bảy
  after(() => { mock.restoreAll(); db.close(); xoaThuMuc(process.env.DU_LIEU); });

  // ---------- Nhận đơn ----------
  // Lịch viết tay: 28/12/2026 là thứ Hai, 1/1/2027 là thứ Sáu và là ngày nghỉ
  const LICH = [
    ['2026-12-28T00:00', '2026-12-28-trua', '2026-12-28-toi'],
    ['2026-12-28T09:00', '2026-12-28-trua', '2026-12-28-toi'],
    ['2026-12-28T10:29:59.999', '2026-12-28-trua', '2026-12-28-toi'],
    ['2026-12-28T10:30:00', '2026-12-28-toi', '2026-12-29-trua'],
    ['2026-12-28T15:59:59.999', '2026-12-28-toi', '2026-12-29-trua'],
    ['2026-12-28T16:00:00', '2026-12-29-trua', '2026-12-29-toi'],
    ['2026-12-28T23:59:59.999', '2026-12-29-trua', '2026-12-29-toi'],
    // Thứ Sáu: trưa hết giờ thì trưa kế tiếp là thứ Hai, còn tối thứ Sáu vẫn nhận tới 16:00
    ['2026-12-25T10:30', '2026-12-25-toi', '2026-12-28-trua'],
    ['2026-12-25T16:00', '2026-12-28-trua', '2026-12-28-toi'],
    ['2026-12-26T12:00', '2026-12-28-trua', '2026-12-28-toi'],
    ['2026-12-27T23:59', '2026-12-28-trua', '2026-12-28-toi'],
    // Thứ Năm 31/12, trước ngày lễ và hai ngày cuối tuần
    ['2026-12-31T10:29', '2026-12-31-trua', '2026-12-31-toi'],
    ['2026-12-31T10:30', '2026-12-31-toi', '2027-01-04-trua'],
    ['2026-12-31T16:00', '2027-01-04-trua', '2027-01-04-toi'],
    ['2027-01-01T09:00', '2027-01-04-trua', '2027-01-04-toi'],
  ];
  test('các buổi nhận đơn theo từng mốc giờ, buổi gần nhất đứng đầu', () => {
    for (const [gio, ...mong] of LICH) {
      luc(gio);
      assert.deepEqual(khoiDau(null).cacBuoi.map((b) => b.ma), mong, gio);
    }
    luc('2026-12-28T15:59:30');
    assert.deepEqual(cacBuoiNhan(caiDat()), [
      { ngay: '2026-12-28', ca: 'toi', homNay: true, conPhut: 1, vuaHetGio: false },
      { ngay: '2026-12-29', ca: 'trua', homNay: false, conPhut: 0, vuaHetGio: true },
    ]);
  });

  test('tắt một buổi trong Cài đặt thì chỉ còn nhận buổi kia, đơn đã nhận của buổi vừa tắt vẫn phải làm', () => {
    luc('2026-12-28T09:00');
    const don = dat(khach(), 'trua');
    sua({ caBan: ['toi'] });
    for (const [gio, ma] of [['2026-12-28T09:00', '2026-12-28-toi'], ['2026-12-28T15:59', '2026-12-28-toi'], ['2026-12-28T16:00', '2026-12-29-toi'], ['2026-12-31T16:00', '2027-01-04-toi']]) { luc(gio); assert.deepEqual(khoiDau(null).cacBuoi.map((b) => b.ma), [ma], gio); }
    luc('2026-12-28T09:00');
    assert.throws(() => datCom(khach(), { khoa: 'buoi-da-tat', buoi: '2026-12-28-trua' }), (e) => { assert.deepEqual([e.trangThai, e.than.ma, e.than.buoi], [409, 'doi-buoi', '2026-12-28-toi']); return true; });
    assert.equal(maBuoi(nv.buoiLam()), '2026-12-28-trua', 'còn đơn trưa thì bếp vẫn thấy buổi trưa');
    assert.deepEqual(cacBuoiToi(caiDat()).map(maBuoi), ['2026-12-28-toi', '2026-12-29-toi', '2026-12-30-toi', '2026-12-31-toi', '2027-01-04-toi']);
    khachHuy(mot('SELECT * FROM tai_khoan WHERE id = (SELECT tai_khoan_id FROM don WHERE id = ?)', don.id), don.id);
    assert.equal(maBuoi(nv.buoiLam()), '2026-12-28-toi');
    sua({ caBan: ['trua'] });
    for (const [gio, ma] of [['2026-12-28T10:29', '2026-12-28-trua'], ['2026-12-28T10:30', '2026-12-29-trua'], ['2026-12-25T17:00', '2026-12-28-trua']]) { luc(gio); assert.deepEqual(khoiDau(null).cacBuoi.map((b) => b.ma), [ma], gio); }
    assert.deepEqual(sua({ caBan: ['toi', 'trua', 'toi'] }).caiDat.caBan, ['trua', 'toi'], 'gửi lộn thứ tự hay lặp thì vẫn lưu trưa trước tối sau');
  });

  test('năm ngày bán sắp tới: buổi hôm nay giao xong thì thôi, buổi còn lại vẫn tính', () => {
    const xem = (gio) => { luc(gio); return cacBuoiToi(caiDat()).map(maBuoi); };
    const ngay = (...ds) => ds.flatMap((n) => [`${n}-trua`, `${n}-toi`]);
    assert.deepEqual(xem('2026-12-28T12:44'), ngay('2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-04'));
    assert.deepEqual(xem('2026-12-28T12:45'), ngay('2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-04').slice(1));
    assert.deepEqual(xem('2026-12-28T18:00'), ngay('2026-12-29', '2026-12-30', '2026-12-31', '2027-01-04', '2027-01-05'));
  });

  // ---------- Đơn ----------
  test('số phiếu đếm riêng từng buổi, kể cả khi hai buổi nhận đơn xen kẽ', () => {
    luc('2027-01-04T08:00');
    const so = Object.groupBy(['trua', 'toi', 'toi', 'trua', 'toi', 'trua', 'toi'].map((ca) => dat(khach(), ca)), (d) => d.ca);
    assert.deepEqual([so.trua.map((d) => d.so), so.toi.map((d) => d.so)], [[1, 2, 3], [1, 2, 3, 4]]);
    luc('2027-01-04T10:30');
    assert.deepEqual([dat(khach(), 'toi').so, dat(khach(), 'trua').so], [5, 1], 'tối nay đếm tiếp, trưa mai đếm lại từ đầu');
  });

  test('mỗi người ba đơn cho mỗi buổi: đủ lượt buổi này vẫn đặt được buổi kia', () => {
    luc('2027-01-05T08:00');
    for (const [ca, kia] of HAI_CA) {
      const ai = khach();
      const don = [1, 2, 3].map(() => dat(ai, ca));
      assert.throws(() => dat(ai, ca), new RegExp(`tối đa 3 đơn cho một buổi ${ca === 'toi' ? 'tối' : 'trưa'}`));
      for (let i = 0; i < 3; i++) dat(ai, kia);
      assert.equal(thu(() => dat(ai, kia)), 'qua-so-don');
      khachHuy(ai, don[0].id);
      assert.equal(thu(() => dat(ai, ca)), 'được', 'huỷ một đơn thì trả lại một lượt của đúng buổi đó');
      assert.equal(thu(() => dat(ai, kia)), 'qua-so-don');
    }
  });

  test('số suất đếm riêng từng buổi, mỗi buổi một giới hạn', () => {
    luc('2027-01-06T08:00');
    sua({ suatToiDa: 2, suatToiDaToi: 3 });
    const con = () => ['trua', 'toi'].map((ca) => buoiCua(ca).conSuat);
    const hai = { khay: [khay(), khay()], tong: 56000 };
    assert.deepEqual(con(), [2, 3]);
    dat(khach(), 'trua', hai);
    assert.deepEqual(con(), [0, 3]);
    assert.equal(thu(() => dat(khach(), 'trua')), 'het-suat');
    const don = dat(khach(), 'toi', hai);
    assert.throws(() => dat(khach(), 'toi', hai), (e) => { assert.deepEqual([e.than.ma, e.than.con], ['het-suat', 1]); return true; });
    chuyenTrangThai(bep, don.id, { tu: 'moi', den: 'huy', lyDo: 'thử' });
    assert.deepEqual(con(), [0, 3]);
    sua({ suatToiDaToi: 0 });
    assert.deepEqual(con(), [0, null]);
  });

  test('đơn trưa huỷ được tới 10:30, đơn tối huỷ được tới 16:00', () => {
    luc('2027-01-07T09:00');
    const ai = khach();
    const don = Object.fromEntries(['trua', 'toi'].map((ca) => [ca, [1, 2].map(() => dat(ai, ca).id)]));
    const duoc = (ca) => motDon(don[ca][1]).huyDuoc;
    luc('2027-01-07T10:29:59.999');
    assert.deepEqual([duoc('trua'), duoc('toi')], [true, true]);
    khachHuy(ai, don.trua[0]);
    luc('2027-01-07T10:30');
    assert.deepEqual([duoc('trua'), duoc('toi')], [false, true]);
    assert.throws(() => khachHuy(ai, don.trua[1]), /Đã quá 10:30/);
    luc('2027-01-07T15:59:59.999');
    khachHuy(ai, don.toi[0]);
    luc('2027-01-07T16:00');
    assert.equal(duoc('toi'), false);
    assert.throws(() => khachHuy(ai, don.toi[1]), /Đã quá 16:00/);
    assert.deepEqual([motDon(don.trua[1]).chotDon, motDon(don.toi[1]).chotDon], ['10:30', '16:00']);
  });

  test('khung giờ của buổi này không dùng được cho buổi kia', () => {
    luc('2027-01-08T08:00');
    const o = (viec) => { try { viec(); return []; } catch (e) { return Object.keys(e.than.cacLoi); } };
    for (const [ca, me] of [['trua', 'toi-1'], ['trua', 'toi-2'], ['toi', 'me-1'], ['toi', 'me-2'], ['toi', ''], ['toi', undefined]]) assert.deepEqual(o(() => dat(khach(), ca, { meId: me })), ['me'], `${ca} ${me}`);
    assert.deepEqual([dat(khach(), 'trua', { meId: 'me-2' }).me, dat(khach(), 'toi', { meId: 'toi-2' }).me], [{ id: 'me-2', tu: '12:00', den: '12:45' }, { id: 'toi-2', tu: '17:30', den: '18:00' }]);
  });

  test('đơn không ghi buổi, ghi buổi đã qua hay buổi còn xa đều bị trả lại kèm câu dễ hiểu', () => {
    luc('2027-01-08T11:00'); // thứ Sáu, đang nhận tối nay và trưa thứ Hai
    const gui = (doi) => { try { datCom(khach(), { khoa: `gui-la-${++dem}`, khay: [khay()], nuoc: {}, diemId: 'nha-a', meId: 'me-1', ten: 'An', sdt: '0912345678', tong: 28000, ...doi }); return assert.fail('đơn được nhận'); } catch (e) { return e; } };
    for (const doi of [{ ngay: '2027-01-08' }, {}, { buoi: null }, { buoi: '2027-01-08' }, { buoi: ['2027-01-08-toi'] }, { buoi: '2027-01-08-sang' }]) {
      const { trangThai, than } = gui(doi);
      assert.deepEqual([trangThai, than.loi], [400, 'Đơn gửi lên chưa ghi giao buổi nào. Tải lại trang rồi đặt lại.'], JSON.stringify(doi));
    }
    for (const [buoi, ten] of [['2027-01-08-trua', 'trưa 08/01/2027'], ['2027-01-07-toi', 'tối 07/01/2027'], ['2027-01-09-trua', 'trưa 09/01/2027'], ['2027-01-11-toi', 'tối 11/01/2027']]) {
      const { trangThai, than } = gui({ buoi });
      assert.deepEqual([trangThai, than.ma, than.buoi], [409, 'doi-buoi', '2027-01-08-toi'], buoi);
      assert.ok(than.loi.includes(ten), than.loi);
    }
  });

  // ---------- Thực đơn ----------
  test('mỗi buổi một thực đơn và một danh sách món hết', () => {
    luc('2027-01-11T08:00');
    const id = (ca) => buoiCua(ca).nhom.filter((n) => n.id !== 'nuoc').flatMap((n) => n.mon.map((m) => m.id));
    const nuoc = (ca) => buoiCua(ca).nhom.find((n) => n.id === 'nuoc').mon.length;
    const het = (ca) => buoiCua(ca).nhom.flatMap((n) => n.mon.filter((m) => m.het).map((m) => m.id));
    const moi = id('toi');
    const soNuoc = nuoc('toi');
    lenDung('2027-01-11-trua', ['thit-kho', 'rau-muong', 'canh-trung']);
    assert.deepEqual([id('trua'), id('toi')], [['thit-kho', 'rau-muong', 'canh-trung'], moi]);
    lenDung('2027-01-11-toi', ['ca-kho', 'rau-muong']);
    assert.deepEqual([id('trua'), id('toi')], [['thit-kho', 'rau-muong', 'canh-trung'], ['ca-kho', 'rau-muong']]);
    assert.equal(thu(() => dat(khach(), 'toi')), 'doi-thuc-don', 'thịt kho chỉ bán buổi trưa');
    assert.equal(thu(() => dat(khach(), 'trua')), 'được');
    nv.baoHet(bep, 'rau-muong', { buoi: '2027-01-11-toi', het: true });
    assert.deepEqual([het('trua'), het('toi')], [[], ['rau-muong']]);
    nv.baoHet(bep, 'thit-kho', { buoi: '2027-01-11-trua', het: true });
    nv.baoHet(bep, 'rau-muong', { buoi: '2027-01-11-toi', het: false });
    assert.deepEqual([het('trua'), het('toi')], [['thit-kho'], []]);
    assert.deepEqual([nuoc('trua'), nuoc('toi')], [soNuoc, soNuoc], 'nước không theo buổi');
    lenDung('2027-01-11-trua', []);
    assert.deepEqual([buoiCua('trua').daLen, buoiCua('toi').daLen, id('toi')], [false, true, ['ca-kho', 'rau-muong']], 'cất hết món buổi trưa không động tới buổi tối');
    assert.deepEqual([thu(() => dat(khach(), 'trua')), thu(() => dat(khach(), 'toi', { khay: [khay('s25', ['ca-kho'], '')] }))], ['chua-len-mon', 'được']);
  });

  test('xoá món mặn duy nhất của một buổi: buổi chưa giao thì chặn, buổi trưa nay đã giao xong thì thôi', () => {
    luc('2027-01-12T09:00');
    const { mon: { id } } = qt.themMon(quanTri, { loai: 'man', ten: 'Vịt quay' });
    lenDung('2027-01-12-trua', [id, 'rau-muong']);
    assert.throws(() => qt.xoaMon(quanTri, id), /Buổi trưa 12\/01\/2027 chỉ có Vịt quay/);
    luc('2027-01-12T13:00');
    assert.ok(!cacBuoiToi(caiDat()).some((b) => maBuoi(b) === '2027-01-12-trua'), 'buổi đã giao xong không còn là buổi sắp bán');
    qt.xoaMon(quanTri, id);
    assert.deepEqual(nv.xemMon({ ngay: '2027-01-12', ca: 'trua' }).mon.filter((m) => m.ban && m.loai !== 'nuoc').map((m) => m.id), ['rau-muong'], 'xem lại buổi trưa thì vẫn đúng món đã lên, không thành bán mọi món');
    // Đã tắt buổi tối thì món lên từ trước cho buổi tối cũng không được cản
    const { mon: { id: khac } } = qt.themMon(quanTri, { loai: 'man', ten: 'Chim quay' });
    lenDung('2027-01-13-toi', [khac]);
    assert.throws(() => qt.xoaMon(quanTri, khac), /Buổi tối 13\/01\/2027/);
    sua({ caBan: ['trua'] });
    qt.xoaMon(quanTri, khac);
    lenDung('2027-01-13-toi', ['thit-kho', 'rau-muong', 'canh-trung']); // trả lại món cho bài sau
  });

  // ---------- Nhân viên ----------
  test('hôm nay có bán thì nhân viên luôn thấy đủ hai buổi, kể cả buổi trưa đã qua mà không có đơn', () => {
    luc('2027-01-12T17:20');
    assert.deepEqual(nv.xemBuoi(nv.buoiLam()).cacBuoi.filter((b) => b.ngay === '2027-01-12').map((b) => [b.ma, b.don]), [['2027-01-12-trua', 0], ['2027-01-12-toi', 0]]);
  });

  test('buổi đang làm theo giờ; còn phiếu trưa dở thì ở lại buổi trưa, muộn nhất tới lúc chốt đơn tối', () => {
    const lam = (gio) => { luc(gio); return maBuoi(nv.buoiLam()); };
    const xet = (cac) => { for (const [gio, ma] of cac) assert.equal(lam(gio), ma, gio); };
    xet([['2027-01-13T00:00', '2027-01-13-trua'], ['2027-01-13T12:44', '2027-01-13-trua'], ['2027-01-13T12:45', '2027-01-13-toi'], ['2027-01-13T23:59', '2027-01-13-toi'], ['2027-01-14T00:00', '2027-01-14-trua']]);
    luc('2027-01-13T09:00');
    const don = dat(khach(), 'trua').id;
    dat(khach(), 'toi');
    for (const buoc of ['moi', 'dang_lam', 'cho_giao', 'dang_giao']) {
      toiBuoc(don, buoc);
      xet([['2027-01-13T12:45', '2027-01-13-trua'], ['2027-01-13T15:59', '2027-01-13-trua'], ['2027-01-13T16:00', '2027-01-13-toi']]);
    }
    luc('2027-01-13T17:00');
    const { cacBuoi } = nv.xemBuoi(nv.buoiLam());
    assert.deepEqual(cacBuoi.filter((b) => b.ngay === '2027-01-13').map((b) => [b.ma, b.don, b.conDo]), [['2027-01-13-trua', 1, 1], ['2027-01-13-toi', 1, 1]], 'sang buổi tối rồi vẫn thấy buổi trưa còn đơn chưa xong');
    const thuTu = cacBuoi.map((b) => `${b.ngay} ${b.ca === 'toi' ? 2 : 1}`);
    assert.deepEqual(thuTu, [...thuTu].sort(), 'ngày trước đứng trước, trong ngày thì trưa trước tối sau');
    toiBuoc(don, 'xong');
    xet([['2027-01-13T12:44', '2027-01-13-trua'], ['2027-01-13T12:45', '2027-01-13-toi']]);
  });

  test('cuối tuần thì buổi đang làm là trưa thứ Hai, trừ khi hôm đó trót nhận đơn', () => {
    luc('2027-01-16T12:00'); // thứ Bảy
    assert.equal(maBuoi(nv.buoiLam()), '2027-01-18-trua');
    const { id } = dat(khach(), 'toi');
    chay("UPDATE don SET ngay = '2027-01-16' WHERE id = ?", id);
    assert.equal(maBuoi(nv.buoiLam()), '2027-01-16-toi');
    chuyenTrangThai(bep, id, { tu: 'moi', den: 'huy', lyDo: 'thử' });
    assert.equal(maBuoi(nv.buoiLam()), '2027-01-18-trua');
  });

  // ---------- Tiền ----------
  test('đối soát và nộp tiền riêng từng buổi, doanh thu trưa cộng tối ra tổng', () => {
    luc('2027-01-19T09:00');
    const [NGAY, T, D] = ['2027-01-19', '2027-01-19-trua', '2027-01-19-toi'];
    const bon = Object.fromEntries(['trua', 'toi'].map((ca) => [ca, [dat(khach(), ca).id, dat(khach(), ca, { nuoc: { 'tra-da': ca === 'toi' ? 5 : 1 }, tong: ca === 'toi' ? 43000 : 31000 }).id, dat(khach(), ca).id]]));
    for (const ca of ['trua', 'toi']) { toiBuoc(bon[ca][0], 'xong'); toiBuoc(bon[ca][1], 'xong', 'chuyen_khoan'); }
    toiBuoc(bon.toi[2], 'dang_giao');
    const cua = (ma) => dt.doiSoat(P({ buoi: ma })).nguoi.find((n) => n.id === ship.id);
    assert.deepEqual([cua(T), cua(D)].map((n) => [n.don, n.tienMat, n.chuyenKhoan, n.dangGiao, n.daNop]), [[2, 28000, 31000, 0, null], [2, 28000, 43000, 1, null]]);
    assert.deepEqual([nv.caGiao(ship, { ngay: NGAY, ca: 'trua' }), nv.caGiao(ship, { ngay: NGAY, ca: 'toi' })].map((c) => [c.ma, c.tienMat.tien, c.dangGiao.don]), [[T, 28000, 0], [D, 28000, 1]]);
    // Buổi tối còn đơn đang giao không cản việc nhận tiền buổi trưa
    assert.equal(thu(() => dt.ghiNopTien(quanTri, ship.id, { buoi: D, daNop: 28000 })), 409);
    dt.ghiNopTien(quanTri, ship.id, { buoi: T, daNop: 28000 });
    assert.deepEqual([cua(T).daNop, cua(D).daNop], [28000, null]);
    toiBuoc(bon.toi[2], 'xong');
    dt.ghiNopTien(quanTri, ship.id, { buoi: D, daNop: 50000, ghiChu: 'Thiếu 6.000đ' });
    assert.deepEqual([cua(T).lech, cua(D).lech], [0, -6000]);
    dt.ghiNopTien(quanTri, ship.id, { buoi: T, daNop: null });
    assert.deepEqual([cua(T).daNop, cua(D).daNop], [null, 50000]);
    const { ma, cacBuoi } = dt.doiSoat(P({}));
    assert.deepEqual([ma, cacBuoi.slice(0, 2).map((b) => b.ma)], [D, [D, T]], 'không chọn buổi thì mở buổi mới nhất, tối đứng trước trưa');
    assert.deepEqual(dt.cacBuoiDoiSoat().buoi.slice(0, 2).map((b) => [b.ma, b.nguoi[0].daNop]), [[D, 50000], [T, null]]);

    const r = dt.doanhThu(P({ tu: NGAY, den: NGAY }));
    assert.deepEqual(r.theoCa.map((c) => [c.ca, c.don, c.suat, c.tienNuoc, c.thu, c.tienMat, c.soBuoi]), [['trua', 2, 2, 3000, 59000, 28000, 1], ['toi', 3, 3, 15000, 99000, 56000, 1]]);
    assert.deepEqual([r.tong.thuTrua, r.tong.thuToi, r.tong.thu, r.tong.soBuoi], [59000, 99000, 158000, 2]);
    assert.deepEqual(r.doiChieu.cac.find((c) => c.ten === 'Buổi trưa + buổi tối'), { ten: 'Buổi trưa + buổi tối', tinh: 158000, phaiLa: 158000, khop: true });
    const [dau, dong, cong] = docCsv(qt.thanhCsv(dt.doanhThuCsv(P({ tu: NGAY, den: NGAY }))));
    assert.deepEqual(dau.slice(7, 10), ['Tổng thu', 'Thu buổi trưa', 'Thu buổi tối']);
    assert.deepEqual([dong, cong].map((d) => d.slice(7, 10)), Array(2).fill(['158000', '59000', '99000']));
    const { theoNgay: [n] } = qt.tongQuan(P({ tu: NGAY, den: NGAY }));
    assert.deepEqual([n.don, n.donToi, n.daThu, n.daThuToi], [6, 3, 158000, 99000]);
  });

  test('danh sách đối soát giữ đủ 30 ngày bán, ngày nào cũng đủ hai buổi', () => {
    luc('2027-06-01T09:00');
    for (let i = 1; i <= 31; i++) for (const ca of ['trua', 'toi']) chay('INSERT INTO nop_tien (ngay, ca, nguoi_id, phai_nop, da_nop, luc) VALUES (?, ?, ?, 0, 0, 0)', `2027-05-${String(i).padStart(2, '0')}`, ca, ship.id);
    const ma = dt.cacBuoiDoiSoat().buoi.map((b) => b.ma);
    assert.deepEqual([ma.length, ma[0], ma[1], ma.at(-1)], [60, '2027-05-31-toi', '2027-05-31-trua', '2027-05-02-trua']);
  });

  // ---------- Cài đặt ----------
  test('hai buổi chồng giờ nhau thì không lưu, báo đúng ô vừa sửa', () => {
    const o = (doi) => { try { sua(doi); return 'được'; } catch (e) { return Object.keys(e.than.cacLoi).join(); } };
    const me = (tu, den) => [{ tu, den }];
    assert.equal(o({ meGiaoToi: me('12:30', '18:00'), chotDonToi: '12:00' }), 'meGiaoToi', 'giao tối bắt đầu khi trưa chưa giao xong');
    assert.equal(o({ meGiao: me('11:15', '17:30') }), 'meGiao');
    assert.equal(o({ chotDonToi: '10:30' }), 'chotDonToi', 'tối phải chốt sau trưa');
    assert.equal(o({ meGiaoToi: me('12:45', '13:30'), chotDonToi: '12:40' }), 'được', 'vừa giao xong trưa thì bắt đầu giao tối được');
    // Kéo giờ chốt trưa vượt qua giờ chốt tối cũng là chồng giờ, dù chỉ sửa mỗi ô buổi trưa
    assert.equal(o({ chotDonToi: '10:45' }), 'được');
    assert.equal(o({ chotDon: '11:00' }), 'chotDon');
    assert.equal(o({ chotDon: '10:45' }), 'chotDon');
    assert.equal(o({ chotDon: '10:44' }), 'được');
    assert.equal(caiDat().chotDon, '10:44');
    // Đang bán một buổi thì giờ của buổi kia để sao cũng được, tới lúc bật lại mới phải sửa
    assert.equal(o({ caBan: ['trua'], meGiao: me('11:15', '14:00') }), 'được');
    assert.equal(o({ caBan: ['trua', 'toi'] }), 'meGiaoToi');
    assert.equal(o({ caBan: ['trua', 'toi'], meGiaoToi: me('17:00', '18:00'), chotDonToi: '16:00' }), 'được');
  });
});

describe('hai buổi qua đường mạng', () => {
  let q;
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  test('trang mở từ hồi chưa có buổi tối gửi đơn kiểu cũ thì được nhắc tải lại trang', async () => {
    const { buoi, ...phieu } = await q.an.phieu();
    const r = await q.an.goi('POST', '/api/don', { ...phieu, ngay: THU_HAI });
    assert.deepEqual([r.ma, r.than], [400, { loi: 'Đơn gửi lên chưa ghi giao buổi nào. Tải lại trang rồi đặt lại.' }]);
    assert.equal((await q.an.goi('GET', '/api/don')).than.don.length, 0);
    assert.equal((await q.an.goi('POST', '/api/don', { ...phieu, buoi })).ma, 201, 'phiếu đó thêm buổi vào là đặt được');
  });

  test('một ngày hai buổi: khách, bếp, người giao và quản trị đều thấy đúng đơn của từng buổi', async () => {
    const ai = await taoNguoi(q.may, 'hai-buoi@truong.edu.vn');
    const [t, d] = [(await ai.dat({ ca: 'trua' })).than.don, (await ai.dat({ ca: 'toi', khay: [khay(), khay()] })).than.don];
    assert.deepEqual((await ai.goi('GET', '/api/don')).than.don.map((x) => [x.id, x.ca, x.chotDon, x.me.id]), [[d.id, 'toi', '16:00', 'toi-1'], [t.id, 'trua', '10:30', 'me-1']]);
    await giaoXong(q.bep, q.ship, d.id);
    const bang = async (buoi) => (await q.bep.goi('GET', `/api/nv/buoi?buoi=${buoi}`)).than;
    const [b1, b2, nay] = [await bang(TRUA), await bang(TOI), await bang('')];
    assert.deepEqual([b1, b2].map((b) => [b.ma, b.chotDon, b.meGiao.map((m) => m.id), b.don.some((x) => x.id === t.id), b.don.some((x) => x.id === d.id)]), [[TRUA, '10:30', ['me-1', 'me-2'], true, false], [TOI, '16:00', ['toi-1', 'toi-2'], false, true]]);
    assert.deepEqual([nay.ma, nay.buoiLam, b2.buoiLam], [TRUA, TRUA, TRUA], '9 giờ sáng thì đang làm buổi trưa');
    const ca = async (buoi) => { const { than } = await q.ship.goi('GET', `/api/nv/ca?buoi=${buoi}`); return [than.ma, than.ca, than.tienMat.tien]; };
    assert.deepEqual([await ca(TRUA), await ca(TOI)], [[TRUA, 'trua', 0], [TOI, 'toi', 56000]]);
    assert.equal((await q.quanTri.goi('PUT', `/api/qt/doi-soat/${q.ship.id}`, { buoi: TOI, daNop: 56000 })).than.ma, TOI);
    assert.equal((await q.quanTri.goi('PUT', `/api/qt/doi-soat/${q.ship.id}`, { buoi: TRUA, daNop: 0 })).ma, 404, 'buổi trưa người này chưa giao đơn nào');
    assert.deepEqual((await q.quanTri.goi('GET', '/api/qt/doi-soat')).than.cacBuoi, [{ ma: TOI, ngay: THU_HAI, ca: 'toi' }]);
    await ai.goi('POST', `/api/don/${d.id}/danh-gia`, { sao: 5 });
    assert.deepEqual((await q.quanTri.goi('GET', '/api/qt/danh-gia')).than.danhGia.map((g) => [g.so, g.ngay, g.ca]), [[d.so, THU_HAI, 'toi']]);
    for (const [cach, duong, than] of [['GET', `/api/nv/buoi?buoi=${THU_HAI}`], ['GET', '/api/nv/ca?buoi=x'], ['GET', '/api/nv/mon?buoi=2026-02-30-toi'], ['GET', `/api/qt/doi-soat?buoi=${THU_HAI}`], ['PUT', `/api/qt/doi-soat/${q.ship.id}`, { ngay: THU_HAI, daNop: 0 }]]) assert.equal((await q.quanTri.goi(cach, duong, than)).ma, 400, duong);
  });
});
