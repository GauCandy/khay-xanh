// Kho món và nơi giao sau khi gộp hai web: ly nước khách chọn được gì, món gọi thêm, món đang bán buổi nào, phòng gợi ý, tự ra quầy lấy.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { THU_HAI, TOI, TRUA, khay, moQuan } from './do-nghe.mjs';

describe('kho món và nơi giao', () => {
  let q;
  before(async () => { q = await moQuan(); });
  after(() => q.may.dong());
  const qt = (cach, duong, than) => q.quanTri.goi(cach, `/api/qt/${duong}`, than);
  const kho = async () => (await qt('GET', 'thuc-don')).than;
  const khach = async () => (await q.may.khach().goi('GET', '/api/khoi-dau')).than;
  const nhatKy = async () => (await qt('GET', 'nhat-ky')).than.nhatKy[0];

  test('kho món cho biết món đang bán buổi nào, món nào đã báo hết', async () => {
    const xem = async () => { const { nay, cacBuoi } = await kho(); return [nay, ...cacBuoi.map((b) => [b.ma, b.len.includes('thit-kho'), b.het.includes('thit-kho')])]; };
    assert.deepEqual(await xem(), [THU_HAI, [TRUA, true, false], [TOI, true, false]]);
    await q.quanTri.goi('PUT', '/api/nv/mon/thit-kho/ban', { buoi: TOI, ban: false });
    await q.bep.goi('PUT', '/api/nv/mon/thit-kho/het', { buoi: TRUA, het: true });
    assert.deepEqual(await xem(), [THU_HAI, [TRUA, true, true], [TOI, false, false]]);
  });

  test('thêm món xong bán ngay được buổi đang nhận đơn', async () => {
    const { ma, than: { mon } } = await qt('POST', 'mon', { loai: 'man', ten: 'Đậu phụ sốt cà chua', moTa: 'Sốt chua ngọt', anh: 'dau-ran', anhLon: '' });
    assert.equal(ma, 201);
    const thay = async () => (await khach()).cacBuoi.map((b) => b.nhom[0].mon.some((m) => m.id === mon.id));
    assert.deepEqual(await thay(), [false, false]);
    assert.equal((await q.quanTri.goi('PUT', `/api/nv/mon/${mon.id}/ban`, { buoi: TRUA, ban: true })).ma, 200);
    assert.deepEqual(await thay(), [true, false]);
    assert.equal((await khach()).cacBuoi[0].nhom[0].mon.find((m) => m.id === mon.id).moTa, 'Sốt chua ngọt');
  });

  test('nước: sửa lời tả, phần khách được chọn và ảnh, có ghi nhật ký; món ăn thì không có phần chọn', async () => {
    const { than: { mon } } = await qt('PATCH', 'mon/tra-da', { moTa: 'Trà đá ướp sen', tuy: ['da', 'ngot', 'la', 'da'], anhLon: '' });
    assert.deepEqual([mon.moTa, mon.tuy, mon.anhLon, mon.gia], ['Trà đá ướp sen', 'da,ngot', '', 3000]);
    assert.match((await nhatKy()).chiTiet, /đổi phần khách được chọn, bỏ ảnh chụp/);
    assert.equal((await qt('PATCH', 'mon/ca-kho', { tuy: ['da'] })).than.mon.tuy, '');
    assert.ok((await qt('PATCH', 'mon/tra-da', { anhLon: '../x.webp' })).than.cacLoi.anhLon);
  });

  test('món gọi thêm: thêm, đổi giá, bỏ; mã giữ nguyên khi đổi giá', async () => {
    const luu = async (themNuoc) => (await qt('PATCH', 'cai-dat', { themNuoc })).than;
    const san = (await khach()).caiDat.themNuoc;
    const { caiDat: { themNuoc: co } } = await luu([...san, { ten: 'Pudding trứng', gia: 7000 }]);
    assert.deepEqual(co.at(-1), { id: 'pudding-trung', ten: 'Pudding trứng', gia: 7000 });
    assert.match((await nhatKy()).chiTiet, /^món gọi thêm cho nước: /);
    assert.equal((await luu(co.map((t) => ({ ...t, gia: t.gia + 1000 })))).caiDat.themNuoc.at(-1).id, 'pudding-trung');
    assert.deepEqual((await luu(san)).caiDat.themNuoc, san);
    assert.ok((await luu([{ ten: '', gia: 5000 }])).cacLoi.themNuoc);
    assert.match((await luu([{ ten: 'Thạch', gia: 5 }])).cacLoi.themNuoc, /tính bằng đồng/);
  });

  test('trùng tên thì không nhận, không kể hoa thường và dấu cách thừa; tên lỡ trùng từ trước vẫn sửa được phần khác', async () => {
    const ten = async (cach, duong, than) => (await qt(cach, duong, than)).than.cacLoi?.ten ?? '';
    assert.match(await ten('POST', 'mon', { loai: 'man', ten: '  thịt   KHO ' }), /^Đã có Thịt kho/);
    assert.match(await ten('POST', 'mon', { loai: 'nuoc', ten: 'trà đá', gia: 4000 }), /^Đã có Trà đá, giá 3.000đ/);
    assert.match(await ten('PATCH', 'mon/ca-kho', { ten: 'Thịt kho' }), /^Đã có Thịt kho/);
    assert.equal(await ten('PATCH', 'mon/thit-kho', { ten: 'Thịt Kho' }), '', 'sửa hoa thường của chính món đó');
    const { diem } = (await qt('GET', 'diem')).than;
    const sanh = diem.find((d) => d.kieu === 'sanh');
    assert.match(await ten('POST', 'diem', { kieu: 'sanh', ten: sanh.ten.toUpperCase() }), /^Đã có/);
    assert.equal(await ten('POST', 'diem', { kieu: 'phong', ten: sanh.ten }), '', 'khác kiểu nhận thì được trùng');

    const san = (await khach()).caiDat.themNuoc;
    const gui = async (themNuoc) => (await qt('PATCH', 'cai-dat', { themNuoc })).than;
    assert.match((await gui([...san, { ten: san[0].ten.toLowerCase(), gia: 7000 }])).cacLoi.themNuoc, new RegExp(`^Đã có ${san[0].ten}, giá`));
    q.may.db().prepare("INSERT INTO cai_dat (khoa, gia_tri) VALUES ('themNuoc', ?) ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri").run(JSON.stringify([...san, { ...san[0], id: 'trung' }]));
    const lo = (await khach()).caiDat.themNuoc;
    assert.equal(lo.length, san.length + 1);
    assert.equal((await gui(lo.map((t) => ({ ...t, gia: t.gia + 1000 })))).caiDat.themNuoc[0].gia, san[0].gia + 1000);
    assert.deepEqual((await gui(san)).caiDat.themNuoc, san);
  });

  test('nhịp của trang Hôm nay đứng yên khi không ai đụng tới, đổi ngay khi có đơn mới hay bật tắt món', async () => {
    const nhip = async () => (await qt('GET', 'nhip')).than.nhip;
    const luc = [await nhip()];
    await kho();
    assert.equal(await nhip(), luc[0]);
    assert.equal((await q.an.dat({ khay: [khay('s25', ['ca-kho', 'rau-muong'])] })).ma, 201);
    luc.push(await nhip());
    await q.quanTri.goi('PUT', '/api/nv/mon/ca-kho/het', { buoi: TRUA, het: true });
    luc.push(await nhip());
    assert.equal(new Set(luc).size, 3);
    assert.equal((await q.bep.goi('GET', '/api/qt/nhip')).ma, 403);
  });

  test('nơi giao: tự ra quầy không hỏi phòng, giao tận phòng có danh sách phòng gợi ý', async () => {
    const tim = async (ten) => (await qt('GET', 'diem')).than.diem.find((d) => d.ten === ten);
    assert.equal((await qt('POST', 'diem', { kieu: 'quay', ten: 'Quầy nước nhà N02', hoi: 'Phòng nào?', phongSan: ['101'] })).ma, 201);
    const quay = await tim('Quầy nước nhà N02');
    assert.deepEqual([quay.kieu, quay.hoi, quay.phongSan], ['quay', '', []]);
    const nhom = (await khach()).noiNhan.find((n) => n.id === 'quay');
    assert.equal(nhom.phi, 0);
    assert.ok(nhom.diem.some((d) => d.id === quay.id));
    await qt('POST', 'diem', { kieu: 'phong', ten: 'Nhà N03', hoi: 'Phòng nào?', phongSan: ['101', ' ', 'Phòng máy; tầng 2'] });
    assert.deepEqual((await tim('Nhà N03')).phongSan, ['101', 'Phòng máy, tầng 2']);
  });
});
