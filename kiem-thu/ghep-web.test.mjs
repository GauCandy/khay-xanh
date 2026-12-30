// Những việc thêm lúc gộp với web CTECH Canteen: sửa nơi nhận, ghi tên khay, gỡ bấm nhầm, ảnh chụp món, nghỉ đột xuất, khen chê, lọc cách trả.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { THU_HAI, TOI, TRUA, giaoXong, khay, moQuan, taoNguoi } from './do-nghe.mjs';

const ANH = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]);

describe('gộp hai web', () => {
  let q;
  const nguoi = async () => taoNguoi(q.may, `k${Math.random().toString(36).slice(2, 9)}@truong.edu.vn`);
  before(async () => { q = await moQuan(); });
  after(() => q.may.dong());

  test('sửa nơi nhận khi căng tin chưa làm: tiền ship tính lại, tổng phải khớp, làm rồi thì thôi', async () => {
    const [an, ai] = [await nguoi(), await nguoi()];
    const { don } = (await an.dat({ khay: [khay()] })).than;
    assert.equal(don.tong, 28000);
    const sua = (doi, nguoiSua = an) => nguoiSua.goi('PATCH', `/api/don/${don.id}`, { diemId: 'ktx-1', phong: '304', meId: don.me.id, ten: 'An', sdt: '0987654321', ghiChu: 'ít cơm', tong: 33000, ...doi });
    assert.equal((await sua({}, ai)).ma, 404, 'đơn của người khác');
    assert.equal((await sua({ phong: '' })).than.cacLoi.phong.length > 0, true);
    const lech = await sua({ tong: 28000 });
    assert.deepEqual([lech.ma, lech.than.ma, lech.than.tong], [409, 'doi-gia', 33000]);
    const { ma, than } = await sua();
    assert.equal(ma, 200, JSON.stringify(than));
    assert.deepEqual([than.don.noi, than.don.kieu, than.don.sdt, than.don.ghiChu, than.don.tienShip, than.don.tong, than.don.so], ['KTX khu 1, phòng 304', 'phong', '0987654321', 'ít cơm', 8000, 33000, don.so]);
    assert.equal((await sua({ diemId: 'quay', phong: '', tong: 25000 })).than.don.tienShip, 0);
    await q.bep.chuyen(don.id, 'moi', 'dang_lam');
    assert.equal((await sua({ diemId: 'quay', phong: '', tong: 25000 })).than.ma, 'khong-sua-duoc');
    assert.deepEqual((await an.goi('GET', '/api/khoi-dau')).than.noiGanDay, { diemId: 'quay', phong: '', meId: don.me.id });
    assert.equal((await an.goi('GET', '/api/khoi-dau')).than.cacBuoi.find((b) => b.ma === TRUA).daDat, 1);
    assert.equal((await q.may.khach().goi('GET', '/api/khoi-dau')).than.noiGanDay, null);
  });

  test('đặt hộ nhiều khay thì ghi được khay của ai', async () => {
    const an = await nguoi();
    const { than } = await an.dat({ khay: [{ ...khay(), cua: ' Hà  My ' }, khay()] });
    assert.deepEqual(than.don.dong.map((d) => [d.ten, d.cua]), [['Khay 1', 'Hà My'], ['Khay 2', '']]);
  });

  test('bấm nhầm lúc thu tiền thì tự gỡ được trong hai phút, chỉ đơn của mình và khi chưa nộp tiền', async () => {
    const an = await nguoi();
    const { don } = (await an.dat({ khay: [khay()] })).than;
    await giaoXong(q.bep, q.ship, don.id);
    assert.equal((await q.bep.chuyen(don.id, 'xong', 'dang_giao')).ma, 409, 'người khác giao');
    assert.equal((await q.ship.chuyen(don.id, 'xong', 'cho_giao')).ma, 409, 'chỉ lùi đúng một bước');
    assert.equal((await q.ship.chuyen(don.id, 'xong', 'dang_giao')).ma, 200);
    assert.equal((await q.ship.chuyen(don.id, 'dang_giao', 'xong', { thanhToan: 'chuyen_khoan' })).than.don.thanhToan, 'chuyen_khoan');
    q.may.db().prepare('UPDATE don SET sua_luc = sua_luc - 200000 WHERE id = ?').run(don.id);
    assert.equal((await q.ship.chuyen(don.id, 'xong', 'dang_giao')).ma, 409, 'quá hai phút');
    const loc = async (tra) => (await q.quanTri.goi('GET', `/api/qt/don?tu=${THU_HAI}&den=${THU_HAI}&thanhToan=${tra}`)).than;
    const ck = await loc('chuyen_khoan');
    assert.deepEqual([ck.don.map((d) => d.id), ck.tong, ck.tongTien], [[don.id], 1, don.tong]);
    assert.equal((await loc('tien_mat')).tong, 0);
    assert.equal((await q.quanTri.goi('GET', '/api/qt/don?thanhToan=vang')).ma, 400);
  });

  test('nhân viên chụp ảnh món, khách thấy ngay; người ngoài không tải được', async () => {
    const tai = (ai) => ai.goi('POST', '/api/nv/anh-mon', ANH, { 'content-type': 'image/jpeg' });
    assert.equal((await tai(await nguoi())).ma, 403);
    const { ma, than: { anh } } = await tai(q.bep);
    assert.equal(ma, 201);
    assert.equal(anh.slice(8, 16), THU_HAI.replaceAll('-', ''), 'tên ảnh mở đầu bằng ngày chụp');
    assert.equal((await q.bep.goi('PUT', '/api/nv/mon/thit-kho/anh', { buoi: TRUA, anh })).ma, 200);
    const mon = async () => (await q.may.khach().goi('GET', '/api/khoi-dau')).than.cacBuoi[0].nhom[0].mon.find((m) => m.id === 'thit-kho');
    assert.equal((await mon()).anhLon, anh);
    assert.equal((await q.may.khach().goi('GET', `/anh-mon/${anh.slice(8)}`)).ma, 200);
    for (const la of ['tai-len/../x.jpg', 'http://x/y.jpg', 5]) assert.equal((await q.bep.goi('PUT', '/api/nv/mon/thit-kho/anh', { buoi: TRUA, anh: la })).ma, 400);
    await q.bep.goi('PUT', '/api/nv/mon/thit-kho/anh', { buoi: TRUA, anh: '' });
    assert.equal((await mon()).anhLon, '');
    // Nước có sẵn ảnh ly thì bỏ ảnh là về lại ảnh đó
    for (const [gui, mong] of [[anh, anh], ['', 'tra-thai']]) assert.equal((await q.bep.goi('PUT', '/api/nv/mon/tra-thai/anh', { buoi: TRUA, anh: gui })).than.mon.find((m) => m.id === 'tra-thai').anhLon, mong);
  });

  test('nghỉ đột xuất hôm nay thì khách đặt sang ngày sau, mở lại là nhận tiếp', async () => {
    const buoi = async () => (await q.may.khach().goi('GET', '/api/khoi-dau')).than.cacBuoi.map((b) => b.ma);
    assert.deepEqual(await buoi(), [TRUA, TOI]);
    assert.equal((await q.bep.goi('PUT', '/api/nv/nghi-hom-nay', { nghi: true })).than.dongNgay, THU_HAI);
    assert.deepEqual(await buoi(), ['2026-12-29-trua', '2026-12-29-toi']);
    assert.equal((await q.bep.goi('PUT', '/api/nv/nghi-hom-nay', { nghi: false })).than.dongNgay, '');
    assert.deepEqual(await buoi(), [TRUA, TOI]);
  });

  test('khen chê chỉ hiện khi đủ năm lượt, và chỉ có tên gọi', async () => {
    const xem = async () => (await q.may.khach().goi('GET', '/api/khoi-dau')).than.khenChe;
    for (let i = 0; i < 5; i++) {
      assert.equal(await xem(), null);
      const an = await nguoi();
      const { don } = (await an.dat({ ca: 'toi', ten: 'Trần Thu Hà', khay: [khay()] })).than;
      await giaoXong(q.bep, q.ship, don.id);
      assert.equal((await an.goi('POST', `/api/don/${don.id}/danh-gia`, { sao: i ? 5 : 3, loi: i ? 'Ngon' : '' })).ma, 200);
    }
    const { so, tb, loi } = await xem();
    assert.deepEqual([so, tb, loi.length, Object.keys(loi[0]).sort(), loi[0].ten], [5, 4.6, 4, ['loi', 'luc', 'sao', 'ten'], 'Hà']);
  });

  test('lời khen dài thì trang chủ chỉ đưa phần đầu, chữ gõ bừa thì thôi', async () => {
    const [an, ai] = [await nguoi(), await nguoi()];
    for (const [ai2, loi] of [[an, 'Cơm ngon và nóng. '.repeat(12)], [ai, 'x'.repeat(300)]]) {
      const { don } = (await ai2.dat({ ca: 'toi', khay: [khay()] })).than;
      await giaoXong(q.bep, q.ship, don.id);
      await ai2.goi('POST', `/api/don/${don.id}/danh-gia`, { sao: 4, loi });
    }
    const { loi } = (await q.may.khach().goi('GET', '/api/khoi-dau')).than.khenChe;
    assert.match(loi[0].loi, /^Cơm ngon và nóng.{20,75}…$/);
    assert.ok(loi.every((x) => !x.loi.startsWith('xxx')));
  });

  test('quản trị ẩn một lời thì trang chủ thôi đưa ra, sao vẫn tính, khách sửa lại cũng không tự hiện', async () => {
    const chu = async () => (await q.may.khach().goi('GET', '/api/khoi-dau')).than.khenChe;
    const an = await nguoi();
    const { don } = (await an.dat({ ca: 'toi', khay: [khay()] })).than;
    await giaoXong(q.bep, q.ship, don.id);
    const cham = (loi) => an.goi('POST', `/api/don/${don.id}/danh-gia`, { sao: 1, loi });
    await cham('Lời viết bậy');
    const truoc = await chu();
    assert.equal(truoc.loi[0].loi, 'Lời viết bậy');
    const sua = (than, ai = q.quanTri, id = don.id) => ai.goi('PATCH', `/api/qt/danh-gia/${id}`, than);
    assert.deepEqual([(await sua({ an: true }, q.bep)).ma, (await sua({ an: 'co' })).ma, (await sua({ an: true }, q.quanTri, 99999)).ma], [403, 400, 404]);
    assert.equal((await sua({ an: true })).ma, 200);
    await cham('Lời viết bậy nữa');
    const sau = await chu();
    assert.ok(sau.loi.every((x) => !x.loi.startsWith('Lời viết bậy')));
    assert.deepEqual([sau.so, sau.tb], [truoc.so, truoc.tb]);
    const ds = async () => (await q.quanTri.goi('GET', '/api/qt/danh-gia')).than;
    const { danhGia, trangChu } = await ds();
    assert.deepEqual([danhGia.find((g) => g.donId === don.id).an, trangChu.includes(don.id), trangChu.length], [true, false, sau.loi.length]);
    await sua({ an: false });
    assert.ok((await ds()).trangChu.includes(don.id));
    assert.match((await q.quanTri.goi('GET', '/api/qt/nhat-ky')).than.nhatKy[1].viec, /^Ẩn lời đánh giá$/);
  });

  test('nơi nhận vừa bị tắt thì báo mã riêng, để trang khách lấy lại danh sách', async () => {
    const an = await nguoi();
    const { don } = (await an.dat({ khay: [khay()] })).than;
    assert.equal((await q.quanTri.goi('PATCH', '/api/qt/diem/ktx-1', { dangDung: false })).ma, 200);
    const dat = await an.dat({ diemId: 'ktx-1', phong: '304' });
    const sua = await an.goi('PATCH', `/api/don/${don.id}`, { diemId: 'ktx-1', phong: '304', meId: don.me.id, ten: 'An', sdt: '0987654321', tong: 33000 });
    for (const r of [dat, sua]) assert.deepEqual([r.ma, r.than.ma, r.than.cacLoi.diem.includes('vừa ngừng')], [400, 'doi-noi', true]);
    assert.equal((await an.dat({ diemId: '' })).than.ma, 'sai-o');
    await q.quanTri.goi('PATCH', '/api/qt/diem/ktx-1', { dangDung: true });
  });

  test('đang đặt dở mà tạo tài khoản thì phải có số điện thoại, bình thường thì để trống được', async () => {
    const tao = (them) => q.may.khach().goi('POST', '/api/dang-ky', { email: `s${Math.random().toString(36).slice(2, 9)}@truong.edu.vn`, matKhau: 'mat-khau-thu-1', ten: 'An', sdt: '', loai: 'sinh_vien', maSo: 'SV001', ...them });
    assert.deepEqual(Object.keys((await tao({ canSdt: true })).than.cacLoi), ['sdt']);
    assert.equal((await tao({ canSdt: true, sdt: '0912345678' })).ma, 201);
    assert.equal((await tao()).ma, 201);
  });

  test('giá nước gõ thiếu số không thì hỏi lại', async () => {
    const { ma, than } = await q.quanTri.goi('PATCH', '/api/qt/mon/tra-da', { gia: 4 });
    assert.deepEqual([ma, than.cacLoi.gia.includes('4.000đ')], [400, true]);
  });
});
