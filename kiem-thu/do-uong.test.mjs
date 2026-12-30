// Ly nước có tuỳ chọn và đơn tự ra quầy lấy.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { docMa, ghepMa, nhomTuy } from '../public/js/chung/do-uong.js';
import { THU_HAI, giaoXong, khay, moQuan, taoNguoi } from './do-nghe.mjs';

const THEM = [{ id: 'tran-chau', ten: 'Trân châu đen', gia: 5000 }, { id: 'kem-muoi', ten: 'Kem muối', gia: 6000 }];
const THAI = { id: 'tra-thai', tuy: 'da,ngot,them' };

describe('mã ly nước', () => {
  test('ghép rồi đọc lại ra đúng lựa chọn, thứ tự bấm không đổi mã', () => {
    assert.equal(ghepMa(THAI, [], THEM), 'tra-thai');
    assert.equal(ghepMa(THAI, ['da', 'ngot'], THEM), 'tra-thai', 'pha như thường thì mã là tên món');
    assert.equal(ghepMa(THAI, ['kem-muoi', 'ngot-50', 'tran-chau', 'it-da'], THEM), 'tra-thai~it-da.ngot-50.tran-chau.kem-muoi');
    const ly = docMa(THAI, 'tra-thai~it-da.ngot-50.tran-chau', THEM);
    assert.deepEqual([ly.chu, ly.them, [...ly.chon].sort()], ['Ít đá, 50% đường, trân châu đen', 5000, ['it-da', 'ngot-50', 'tran-chau']]);
    assert.deepEqual(docMa(THAI, 'tra-thai', THEM), { chon: new Set(['da', 'ngot']), chu: '', them: 0 });
  });
  test('mã sai thứ tự, lặp, lạ, hay ghi thừa thì không nhận', () => {
    for (const ma of ['tra-thai~', 'tra-thai~da', 'tra-thai~ngot-50.it-da', 'tra-thai~it-da.it-da', 'tra-thai~it-da.khong-da', 'tra-thai~nong', 'tra-thai~vang', 'tra-chanh', 'tra-thai~it-da~ngot-50']) assert.equal(docMa(THAI, ma, THEM), null, ma);
    assert.equal(docMa(THAI, 'tra-thai~tran-chau', []), null, 'món thêm đã ngừng bán');
    assert.deepEqual(nhomTuy({ tuy: 'nong' }), [], 'chỉ có một cách uống thì không hỏi');
  });
});

describe('đặt nước và tự ra quầy lấy', () => {
  let q; let an;
  before(async () => { q = await moQuan(); an = q.sinhVien ?? q.an ?? (await taoNguoi(q.may, 'an2@truong.edu.vn')); });
  after(() => q.may.dong());

  test('tiền ly tính ở máy chủ, tuỳ chọn đi theo đơn tới bếp và báo cáo vẫn gộp theo tên món', async () => {
    const nuoc = { 'tra-thai~it-da.ngot-50.tran-chau': 2, 'tra-thai': 1 };
    const { ma, than } = await an.dat({ khay: [], nuoc, tong: 16000 * 2 + 11000 + 3000 });
    assert.equal(ma, 201, JSON.stringify(than));
    assert.deepEqual(than.don.dong.map((d) => [d.ten, d.tenGon, d.gia, d.sl, d.tuy, d.tuyChu]), [
      ['Trà Thái (ít đá, 50% đường, trân châu đen)', 'Trà Thái', 16000, 2, 'it-da.ngot-50.tran-chau', 'Ít đá, 50% đường, trân châu đen'], ['Trà Thái', 'Trà Thái', 11000, 1, '', '']]);
    assert.equal((await an.dat({ khay: [], nuoc, tong: 11000 * 3 + 3000 })).than.ma, 'doi-gia');
    assert.equal((await an.dat({ khay: [], nuoc: { 'tra-thai~vang': 1 }, tong: 14000 })).than.ma, 'doi-thuc-don');
    await giaoXong(q.bep, q.ship, than.don.id);
    const { theoNuoc } = (await q.quanTri.goi('GET', `/api/qt/doanh-thu?tu=${THU_HAI}&den=${THU_HAI}`)).than;
    assert.deepEqual(theoNuoc.map((n) => [n.ten, n.sl, n.tien]), [['Trà Thái', 3, 43000]]);
  });

  test('ra quầy lấy thì không mất tiền ship, đưa cơm thu tiền thẳng không qua bước đang giao', async () => {
    const { ma, than } = await an.dat({ khay: [khay()], diemId: 'quay', tong: 25000 });
    assert.equal(ma, 201, JSON.stringify(than));
    const { id } = than.don;
    assert.deepEqual([than.don.kieu, than.don.phi, than.don.tienShip, than.don.tong], ['quay', 0, 0, 25000]);
    for (const [tu, den] of [['moi', 'dang_lam'], ['dang_lam', 'cho_giao']]) assert.equal((await q.bep.chuyen(id, tu, den)).ma, 200);
    const xong = await q.bep.chuyen(id, 'cho_giao', 'xong', { thanhToan: 'tien_mat' });
    assert.equal(xong.ma, 200, JSON.stringify(xong.than));
    assert.ok(xong.than.don.nguoiGiao, 'ghi người thu tiền để đối soát');
    // Mở lại thì hộp cơm vẫn nằm ở quầy, không ai đang mang đi
    assert.equal((await q.quanTri.chuyen(id, 'xong', 'dang_giao')).than.ma, 'sai-buoc');
    assert.equal((await q.quanTri.chuyen(id, 'xong', 'cho_giao')).ma, 200);
    assert.equal((await q.quanTri.chuyen(id, 'cho_giao', 'xong', { thanhToan: 'tien_mat' })).than.don.nguoiGiao.id, xong.than.don.nguoiGiao.id, 'quản trị sửa xong thì tiền vẫn của người đã thu');
    // Đơn giao tới nơi thì vẫn phải qua bước đang giao
    const { than: kia } = await an.dat({ khay: [khay()] });
    for (const [tu, den] of [['moi', 'dang_lam'], ['dang_lam', 'cho_giao']]) await q.bep.chuyen(kia.don.id, tu, den);
    assert.equal((await q.bep.chuyen(kia.don.id, 'cho_giao', 'xong', { thanhToan: 'tien_mat' })).than.ma, 'sai-buoc');
  });

  test('sửa món gọi thêm trong Cài đặt thì ly dùng món cũ không đặt được nữa', async () => {
    const sua = await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { themNuoc: [{ ten: 'Pudding trứng', gia: 7000 }, { ten: 'Ít đá', gia: 1000 }] });
    assert.equal(sua.ma, 200, JSON.stringify(sua.than));
    const { themNuoc } = (await an.goi('GET', '/api/khoi-dau')).than.caiDat;
    assert.deepEqual(themNuoc.map((t) => t.id), ['pudding-trung', 'it-da-2'], 'mã không đụng với lựa chọn có sẵn');
    assert.equal((await an.dat({ ca: 'toi', khay: [], nuoc: { 'tra-thai~tran-chau': 1 }, tong: 19000 })).than.ma, 'doi-thuc-don');
    assert.equal((await an.dat({ ca: 'toi', khay: [], nuoc: { 'tra-thai~pudding-trung': 1 }, tong: 21000 })).ma, 201);
  });
});
