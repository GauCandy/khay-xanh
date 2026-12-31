// Đặt cơm: tiền, món hết, giới hạn suất và đơn, gửi lại, đơn của người khác.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { THU_HAI, TOI, TRUA, giaoXong, khay, lenDung, moQuan, taoNguoi } from './do-nghe.mjs';

describe('đặt cơm', () => {
  let q;
  let dem = 0;
  const nguoiMoi = (them) => taoNguoi(q.may, `khach${++dem}@truong.edu.vn`, them);
  const caiDat = async (doi) => { const r = await q.quanTri.goi('PATCH', '/api/qt/cai-dat', doi); assert.equal(r.ma, 200, JSON.stringify(r.than)); };
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  // ---------- Tiền ----------
  test('tiền tính ở máy chủ: suất cơm, nước, ship theo số suất', async () => {
    const ai = await nguoiMoi();
    const thu = async (doi, mong) => {
      const { ma, than } = await ai.dat({ ...doi, tong: mong.tong });
      assert.equal(ma, 201, JSON.stringify(than));
      const { soKhay, tienMon, suat, phi, tienShip, tong } = than.don;
      assert.deepEqual({ soKhay, tienMon, suat, phi, tienShip, tong }, mong);
      assert.equal(than.don.dong.reduce((t, d) => t + d.gia * d.sl, 0), tienMon);
    };
    await thu({}, { soKhay: 1, tienMon: 25000, suat: 1, phi: 3000, tienShip: 3000, tong: 28000 });
    await thu({ khay: [khay('s30', ['thit-kho', 'thit-kho', 'ga-ran', 'bap-cai']), khay('s35', ['ca-kho', 'rau-muong', 'ngo-xao'])], nuoc: { 'tra-da': 2, 'nuoc-cam': 1 }, diemId: 'ktx-1', phong: '304' },
      { soKhay: 2, tienMon: 30000 + 35000 + 6000 + 18000, suat: 2, phi: 8000, tienShip: 16000, tong: 105000 });
    await thu({ khay: [], nuoc: { 'tra-da': 1 } }, { soKhay: 0, tienMon: 3000, suat: 1, phi: 3000, tienShip: 3000, tong: 6000 });
  });

  test('giá trình duyệt tự khai không được tin, lệch tổng thì báo tổng đúng và không tạo đơn', async () => {
    const ai = await nguoiMoi();
    for (const tong of [0, -28000, 1, 28001, 28000.5, '28000', null]) {
      const r = await ai.goi('POST', '/api/don', { ...await ai.phieu(), tong, khay: [{ ...khay(), gia: 0 }], tienShip: 0, phi: 0 });
      assert.deepEqual([r.ma, r.than.ma, r.than.tong], [409, 'doi-gia', 28000], String(tong));
    }
    assert.equal((await ai.goi('GET', '/api/don')).than.don.length, 0);
  });

  test('đổi giá, đổi tên món, đổi phí ship không động tới đơn đã đặt', async () => {
    const ai = await nguoiMoi();
    const { than: { don: cu } } = await ai.dat({ nuoc: { 'tra-da': 1 } });
    const phieuCu = await ai.phieu({ nuoc: { 'tra-da': 1 } });
    await q.quanTri.goi('PATCH', '/api/qt/muc-suat/s25', { gia: 27000 });
    await q.quanTri.goi('PATCH', '/api/qt/mon/tra-da', { gia: 5000, ten: 'Trà đá to' });
    await caiDat({ phi: { sanh: 4000, phong: 9000 } });
    assert.deepEqual((await ai.goi('POST', '/api/don', phieuCu)).than, { loi: 'Giá vừa đổi. Xem lại phiếu rồi bấm Đặt cơm lần nữa.', ma: 'doi-gia', tong: 36000 });
    assert.deepEqual((await ai.goi('GET', `/api/don/${cu.id}`)).than.don, cu);
    await q.quanTri.goi('PATCH', '/api/qt/muc-suat/s25', { gia: 25000 });
    await q.quanTri.goi('PATCH', '/api/qt/mon/tra-da', { gia: 3000, ten: 'Trà đá' });
    await caiDat({ phi: { sanh: 3000, phong: 8000 } });
  });

  // ---------- Phiếu sai ----------
  test('phiếu sai ô nào báo ô đó', async () => {
    const ai = await nguoiMoi();
    for (const [doi, o] of [[{ diemId: 'khong-co' }, 'diem'], [{ diemId: '__proto__' }, 'diem'], [{ diemId: 'ktx-1', phong: ' ' }, 'phong'], [{ meId: 'me-9' }, 'me'], [{ meId: 'toi-1' }, 'me'], [{ ca: 'toi', meId: 'me-1' }, 'me'], [{ ten: '' }, 'ten'], [{ sdt: '' }, 'sdt'], [{ sdt: '12345' }, 'sdt'], [{ sdt: '19001234567' }, 'sdt']]) {
      const r = await ai.dat(doi);
      assert.equal(r.ma, 400);
      assert.deepEqual(Object.keys(r.than.cacLoi), [o], JSON.stringify(doi));
    }
    assert.equal((await ai.dat({ sdt: '+84 912.345-678', diemId: 'ktx-1', phong: '304' })).than.don.sdt, '0912345678');
    assert.equal((await ai.goi('GET', '/api/don')).than.don[0].noi, 'KTX khu 1, phòng 304');
  });

  test('khay sai cỡ, quá nhiều khay, quá nhiều nước, phiếu trống đều bị trả lại', async () => {
    const ai = await nguoiMoi();
    for (const doi of [
      { khay: [], nuoc: {} }, { khay: [khay('s25', [])] }, { khay: [khay('s25', ['thit-kho', 'ga-ran', 'ca-kho'])] }, { khay: [khay('s25', ['rau-muong', 'bap-cai'])] },
      { khay: Array(6).fill(khay()) }, { nuoc: { 'tra-da': 11 } }, { nuoc: { 'tra-da': 6, 'nuoc-cam': 5 } }, { nuoc: { 'tra-da': 0 } }, { nuoc: { 'tra-da': -1 } }, { nuoc: { 'tra-da': 1.5 } }, { khay: 'x' }, { nuoc: null }, { khoa: '' },
    ]) assert.equal((await ai.dat({ tong: 1, ...doi })).ma, 400, JSON.stringify(doi));
    // Món đặt sai nhóm: nước nằm trong khay, món mặn làm canh, com-trang làm món
    for (const doi of [{ khay: [khay('s25', ['tra-da'])] }, { khay: [khay('s25', ['thit-kho'], 'ga-ran')] }, { khay: [khay('s25', ['com-trang'])] }, { nuoc: { 'thit-kho': 1 } }, { khay: [khay('s99')] }]) assert.equal((await ai.dat(doi)).than.ma, 'doi-thuc-don', JSON.stringify(doi));
    assert.equal((await ai.goi('GET', '/api/don')).than.don.length, 0);
    assert.equal((await ai.dat({ khay: [khay('s25', ['thit-kho'], '')] })).ma, 201, 'không lấy canh vẫn được');
  });

  test('cơm chọn 0, 1 hay 2 phần, giá suất không đổi; trang cũ không gửi số phần thì tính 1', async () => {
    const ai = await taoNguoi(q.may, 'com@truong.edu.vn');
    const mot = async (them) => (await ai.dat({ khay: [{ ...khay(), ...them }] }));
    const [cu, hai] = [await mot({}), await mot({ com: 2 })];
    assert.deepEqual([cu.ma, hai.ma, hai.than.don.tong], [201, 201, cu.than.don.tong]);
    const com = (r) => r.than.don.dong[0].mon.find((m) => m.loai === 'com')?.sl;
    assert.deepEqual([com(cu), com(hai)], [1, 2]);
    assert.match(cu.than.don.dong[0].chiTiet, /^Cơm trắng, /);
    assert.match(hai.than.don.dong[0].chiTiet, /^2 phần cơm trắng, /);
    const khong = await mot({ com: 0, canh: '' });
    assert.deepEqual([khong.ma, com(khong)], [201, undefined]);
    assert.match(khong.than.don.dong[0].chiTiet, /, không lấy cơm trắng$/);
    const { tongMon } = (await q.bep.goi('GET', `/api/nv/buoi?buoi=${khong.than.don.ngay}-${khong.than.don.ca}`)).than;
    assert.ok(tongMon.find((m) => m.id === 'com-trang').sl >= 3);
    const khac = await taoNguoi(q.may, 'com2@truong.edu.vn');
    for (const x of [3, -1, 1.5, '2', true, [1]]) assert.equal((await khac.dat({ khay: [{ ...khay(), com: x }] })).ma, 400, JSON.stringify(x));
  });
  test('chưa khai sinh viên hay giáo viên thì được nhắc khai trước', async () => {
    const ai = await nguoiMoi();
    q.may.db().prepare('UPDATE tai_khoan SET loai = NULL WHERE id = ?').run(ai.id); // như người mới vào bằng Google
    const r = await ai.dat();
    assert.deepEqual([r.ma, r.than.ma], [409, 'thieu-ho-so']);
    await ai.goi('PATCH', '/api/toi', { loai: 'sinh_vien' });
    assert.equal((await ai.dat()).ma, 201);
  });

  test('Văn phòng thầy cô chỉ giao cho giáo viên đã xác nhận', async () => {
    const gv = await nguoiMoi({ loai: 'giao_vien', maSo: 'GV7' });
    const noi = { diemId: 'van-phong', phong: 'nhà A, phòng 205' };
    assert.ok((await (await nguoiMoi()).dat(noi)).than.cacLoi.diem);
    assert.ok((await gv.dat(noi)).than.cacLoi.diem);
    assert.equal((await gv.dat()).ma, 201, 'chưa xác nhận vẫn đặt được tới nơi khác');
    await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${gv.id}`, { duyet: true });
    assert.equal((await gv.dat(noi)).than.don.noi, 'Văn phòng thầy cô, nhà A, phòng 205');
  });

  // ---------- Thực đơn ----------
  test('món hết, món ngừng bán, món không có trong buổi đều không đặt được', async () => {
    const ai = await nguoiMoi();
    const phieu = await ai.phieu({ khay: [khay('s25', ['ca-kho', 'rau-muong'])], nuoc: { 'nuoc-cam': 1 } });
    const gui = async () => { const r = await ai.goi('POST', '/api/don', phieu); return [r.ma, r.than.ma, r.than.mon]; };
    await q.bep.goi('PUT', '/api/nv/mon/ca-kho/het', { buoi: TRUA, het: true });
    await q.bep.goi('PUT', '/api/nv/mon/nuoc-cam/het', { buoi: TRUA, het: true });
    assert.deepEqual(await gui(), [409, 'het-mon', ['ca-kho', 'nuoc-cam']]);
    for (const m of ['ca-kho', 'nuoc-cam']) await q.bep.goi('PUT', `/api/nv/mon/${m}/het`, { buoi: TRUA, het: false });
    await q.quanTri.goi('PATCH', '/api/qt/mon/ca-kho', { dangBan: false });
    assert.deepEqual(await gui(), [409, 'doi-thuc-don', ['ca-kho']]);
    await q.quanTri.goi('PATCH', '/api/qt/mon/ca-kho', { dangBan: true });
    const monAn = async (ca) => (await ai.buoi(ca)).nhom.filter((n) => n.id !== 'nuoc').flatMap((n) => n.mon.map((m) => m.id));
    const du = await monAn('trua');
    await lenDung(q.bep, TRUA, ['thit-kho', 'rau-muong', 'canh-trung']);
    assert.deepEqual(await monAn('trua'), ['thit-kho', 'rau-muong', 'canh-trung']);
    assert.deepEqual(await monAn('toi'), du, 'cất bớt món buổi trưa thì buổi tối vẫn bán đủ món');
    assert.deepEqual(await gui(), [409, 'doi-thuc-don', ['ca-kho']]);
    await lenDung(q.bep, TRUA, du);
    assert.equal((await gui())[0], 201);
  });

  test('món hết ở buổi này không ảnh hưởng buổi khác', async () => {
    const het = async (buoi) => (await q.bep.goi('GET', `/api/nv/mon?buoi=${buoi}`)).than.mon.find((m) => m.id === 'ga-ran').het;
    for (const [bao, khac] of [['2026-12-29-trua', ['2026-12-29-toi', TRUA, TOI]], [TOI, [TRUA, '2026-12-29-toi']]]) {
      await q.bep.goi('PUT', '/api/nv/mon/ga-ran/het', { buoi: bao, het: true });
      assert.equal(await het(bao), true);
      for (const b of khac) assert.equal(await het(b), false, `hết ở ${bao} mà ${b} cũng hết`);
      await q.bep.goi('PUT', '/api/nv/mon/ga-ran/het', { buoi: bao, het: false });
    }
    await q.bep.goi('PUT', '/api/nv/mon/ga-ran/het', { buoi: TOI, het: true });
    const ai = await nguoiMoi();
    const coGa = { khay: [khay('s25', ['ga-ran', 'rau-muong'])] };
    assert.equal((await ai.dat({ ca: 'toi', ...coGa })).than.ma, 'het-mon');
    assert.equal((await ai.dat({ ca: 'trua', ...coGa })).ma, 201);
    await q.bep.goi('PUT', '/api/nv/mon/ga-ran/het', { buoi: TOI, het: false });
  });

  test('tạm ngừng nhận đơn thì không đặt được, đơn cũ vẫn xem và huỷ được', async () => {
    const ai = await nguoiMoi();
    const { than: { don } } = await ai.dat();
    await caiDat({ tamNgung: true });
    assert.equal((await ai.dat()).than.ma, 'tam-ngung');
    assert.equal((await ai.goi('GET', `/api/don/${don.id}`)).ma, 200);
    assert.equal((await ai.goi('POST', `/api/don/${don.id}/huy`)).than.don.trangThai, 'huy');
    await caiDat({ tamNgung: false });
  });

  // ---------- Giới hạn, gửi lại ----------
  test('bấm Đặt cơm mười lần cùng lúc với cùng một phiếu vẫn chỉ ra một đơn', async () => {
    const ai = await nguoiMoi();
    const phieu = await ai.phieu();
    const kq = await Promise.all(Array.from({ length: 10 }, () => ai.goi('POST', '/api/don', phieu)));
    assert.deepEqual([...new Set(kq.map((r) => `${r.ma} ${r.than.don?.id}`))].length, 1);
    assert.equal((await ai.goi('GET', '/api/don')).than.don.length, 1);
    // Người khác tình cờ gửi cùng khoá thì vẫn là đơn riêng của họ
    const ban = await nguoiMoi();
    const cua = await ban.goi('POST', '/api/don', phieu);
    assert.equal(cua.ma, 201);
    assert.notEqual(cua.than.don.id, kq[0].than.don.id);
  });

  test('một người gửi tám phiếu cùng lúc vẫn chỉ được ba đơn mỗi buổi, huỷ bớt thì đặt lại được, buổi kia vẫn còn đủ lượt', async () => {
    const ai = await nguoiMoi();
    for (const ca of ['trua', 'toi']) {
      const phieu = await ai.phieu({ ca });
      const gui = () => ai.goi('POST', '/api/don', { ...phieu, khoa: randomUUID() });
      const kq = await Promise.all(Array.from({ length: 8 }, gui));
      assert.equal(kq.filter((r) => r.ma === 201).length, 3, ca);
      assert.ok(kq.filter((r) => r.ma !== 201).every((r) => r.than.ma === 'qua-so-don'));
      await ai.goi('POST', `/api/don/${kq.find((r) => r.ma === 201).than.don.id}/huy`);
      assert.equal((await gui()).ma, 201);
      assert.equal((await gui()).than.ma, 'qua-so-don');
    }
  });

  test('nhiều người tranh những suất cuối thì không bao giờ nhận quá số suất', async () => {
    const daDat = q.may.db().prepare("SELECT COALESCE(SUM(so_khay), 0) AS n FROM don WHERE ngay = ? AND ca = 'trua' AND trang_thai <> 'huy'").get(THU_HAI).n;
    const toiTruoc = (await q.khach().buoi('toi')).conSuat;
    const ds = await Promise.all(Array.from({ length: 9 }, () => nguoiMoi()));
    await caiDat({ suatToiDa: daDat + 7 });
    const kq = await Promise.all(ds.map((ai) => ai.dat({ khay: [khay(), khay()] })));
    assert.equal(kq.filter((r) => r.ma === 201).length, 3, 'mỗi đơn hai suất, còn bảy suất thì được ba đơn');
    for (const r of kq.filter((x) => x.ma !== 201)) assert.deepEqual([r.than.ma, r.than.con], ['het-suat', 1]);
    const con = async () => (await q.khach().buoi('trua')).conSuat;
    assert.equal(await con(), 1);
    assert.equal((await ds[8].dat({ khay: [], nuoc: { 'tra-da': 1 } })).ma, 201, 'chỉ đặt nước thì không tốn suất');
    const hai = ds[kq.findIndex((r) => r.ma === 201)];
    await hai.goi('POST', `/api/don/${kq.find((r) => r.ma === 201).than.don.id}/huy`);
    assert.equal(await con(), 3, 'huỷ đơn thì trả lại suất');
    await caiDat({ suatToiDa: 1 });
    assert.equal(await con(), 0, 'hạ giới hạn xuống dưới số đã nhận thì còn 0 chứ không âm');
    assert.equal((await q.khach().buoi('toi')).conSuat, toiTruoc, 'số suất buổi tối không đổi theo buổi trưa');
    assert.equal((await ds[7].dat({ ca: 'toi' })).ma, 201, 'buổi trưa hết suất thì buổi tối vẫn đặt được');
    await caiDat({ suatToiDa: 0 });
    assert.equal(await con(), null);
  });

  test('số phiếu trong buổi không trùng và không nhảy cóc', () => {
    for (const ca of ['trua', 'toi']) {
      const so = q.may.db().prepare('SELECT so FROM don WHERE ngay = ? AND ca = ? ORDER BY so').all(THU_HAI, ca).map((d) => d.so);
      assert.ok(so.length > 3, ca);
      assert.deepEqual(so, so.map((_, i) => i + 1), ca);
    }
  });

  // ---------- Đơn của người khác ----------
  test('không xem, huỷ hay đánh giá được đơn của người khác', async () => {
    const [chu, la] = await Promise.all([nguoiMoi(), nguoiMoi()]);
    const { than: { don } } = await chu.dat();
    for (const ai of [la, q.bep, q.quanTri]) for (const [cach, d, than] of [['GET', ''], ['POST', '/huy'], ['POST', '/danh-gia', { sao: 1 }]]) {
      const r = await ai.goi(cach, `/api/don/${don.id}${d}`, than);
      assert.equal(r.ma, 404, `${cach} ${d}`);
      assert.ok(!('don' in r.than));
    }
    assert.equal((await chu.goi('GET', `/api/don/${don.id}`)).than.don.trangThai, 'moi');
    assert.ok(!(await la.goi('GET', '/api/don')).than.don.some((d) => d.id === don.id));
    for (const id of ['0', '-1', '1.5', 'abc', '99999999999999999999', '1%20OR%201=1']) assert.equal((await chu.goi('GET', `/api/don/${id}`)).ma, 404, id);
  });

  test('chỉ đánh giá được khi đã nhận cơm, sửa lại được, từ 1 tới 5 sao', async () => {
    const ai = await nguoiMoi();
    const { than: { don } } = await ai.dat();
    const cham = (than) => ai.goi('POST', `/api/don/${don.id}/danh-gia`, than);
    assert.equal((await cham({ sao: 5 })).ma, 409);
    await giaoXong(q.bep, q.ship, don.id);
    for (const sao of [0, 6, 4.5, '5', null]) assert.equal((await cham({ sao })).ma, 400);
    assert.deepEqual((await cham({ sao: 3, loi: 'Hơi ít rau' })).than.don.danhGia, { sao: 3, loi: 'Hơi ít rau' });
    assert.deepEqual((await cham({ sao: 5, loi: 'Ngon' })).than.don.danhGia, { sao: 5, loi: 'Ngon' });
    const { than } = await q.quanTri.goi('GET', '/api/qt/danh-gia');
    assert.equal(than.danhGia.filter((g) => g.donId === don.id).length, 1);
    // Mở lại đơn đã chốt nhầm rồi khách không nhận: đánh giá cũ không còn được tính
    await q.quanTri.chuyen(don.id, 'xong', 'dang_giao');
    await q.quanTri.chuyen(don.id, 'dang_giao', 'khong_nhan', { lyDo: 'Bấm nhầm' });
    assert.ok(!(await q.quanTri.goi('GET', '/api/qt/danh-gia')).than.danhGia.some((g) => g.donId === don.id));
    assert.equal((await ai.goi('GET', `/api/don/${don.id}`)).than.don.danhGia, null);
  });

  test('đặt lần đầu thì lưu số điện thoại vào tài khoản, có sẵn rồi thì giữ nguyên', async () => {
    const ai = await nguoiMoi({ sdt: '' });
    await ai.dat({ sdt: '0987654321' });
    await ai.dat({ sdt: '0911111111' });
    assert.equal((await ai.goi('GET', '/api/toi')).than.toi.sdt, '0987654321');
  });

  test('gửi đơn dồn dập quá 20 lần trong 5 phút thì phải chờ', async () => {
    const ai = await nguoiMoi();
    const ma = [];
    for (let i = 0; i < 22; i++) ma.push((await ai.goi('POST', '/api/don', {})).ma);
    assert.deepEqual(ma.slice(18), [400, 400, 429, 429]);
  });
});
