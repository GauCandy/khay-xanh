// Số tiền của quản trị sau khi gộp hai web: tổng của danh sách đang lọc, tệp khoản chi và tiền nộp, đơn khách tự ra quầy lấy.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { THU_HAI, docCsv, giaoXong, khay, moQuan, taoNguoi } from './do-nghe.mjs';

const cot = (bang, ten) => { const [dau, ...dong] = bang; return dong.map((d) => d[dau.indexOf(ten)]); };
const tong = (ds) => ds.reduce((t, x) => t + Number(x), 0);

describe('số tiền trang quản trị', () => {
  let q;
  let don;
  const xem = async (duong) => (await q.quanTri.goi('GET', `/api/qt/${duong}`)).than;
  const KHOANG = `tu=${THU_HAI}&den=${THU_HAI}`;
  before(async () => {
    q = await moQuan();
    don = [];
    for (const [i, doi] of [{}, { diemId: 'ktx-1', phong: '304', khay: [{ ...khay(), cua: '=Lan' }, khay()] }, { diemId: 'quay' }, { diemId: 'nha-b' }, {}, { ca: 'toi' }].entries()) {
      const ai = await taoNguoi(q.may, `khach${i}@truong.edu.vn`);
      don.push((await ai.dat(doi)).than.don);
    }
    await giaoXong(q.bep, q.ship, don[0].id);
    await giaoXong(q.bep, q.ship, don[1].id, 'chuyen_khoan');
    // Khách ra quầy lấy thì người đưa cơm cầm tiền, không qua bước đang giao
    await q.bep.chuyen(don[2].id, 'moi', 'dang_lam');
    await q.bep.chuyen(don[2].id, 'dang_lam', 'cho_giao');
    assert.equal((await q.bep.chuyen(don[2].id, 'cho_giao', 'xong', { thanhToan: 'tien_mat' })).ma, 200);
    await q.bep.chuyen(don[3].id, 'moi', 'dang_lam');
    await q.bep.chuyen(don[3].id, 'dang_lam', 'cho_giao');
    await q.ship.chuyen(don[3].id, 'cho_giao', 'dang_giao');
    await q.ship.chuyen(don[3].id, 'dang_giao', 'khong_nhan', { lyDo: 'thử' });
    await q.bep.chuyen(don[4].id, 'moi', 'huy', { lyDo: 'thử' });
  });
  after(() => q.may.dong());

  test('danh sách đơn: tổng không tính đơn huỷ, các phần cộng lại đúng bằng tổng', async () => {
    const kq = await xem(`don?${KHOANG}`);
    const cua = (...i) => i.reduce((t, x) => t + don[x].tong, 0);
    assert.deepEqual([kq.tong, kq.tongHuy, kq.tongTien, kq.daThu, kq.tienMat, kq.matThu], [6, 1, cua(0, 1, 2, 3, 5), cua(0, 1, 2), cua(0, 2), cua(3)]);
    const mat = await xem(`don?${KHOANG}&thanhToan=tien_mat`);
    assert.deepEqual([mat.tong, mat.tongTien, mat.tienMat], [2, cua(0, 2), cua(0, 2)]);
    assert.equal((await xem(`don?${KHOANG}&tim=khongcoai`)).tongTien, 0);
    const { tong: dt } = await xem(`doanh-thu?${KHOANG}`);
    assert.deepEqual([dt.thu, dt.tienMat, dt.choThu, dt.matThu], [kq.daThu, kq.tienMat, cua(5), kq.matThu]);
    assert.deepEqual((({ don: so, huy }) => [so, huy])(await xem(`tong-quan?${KHOANG}`)), [5, 1]);
  });

  test('số đơn của một người không tính đơn huỷ, đơn huỷ đếm riêng', async () => {
    const { taiKhoan: [t] } = await xem('tai-khoan?tim=khach4');
    assert.deepEqual([t.soDon, t.soHuy], [0, 1]);
  });

  test('đơn tự ra quầy lấy có mặt trong bảng chia theo nơi nhận, mọi cách đối chiếu vẫn khớp', async () => {
    const r = await xem(`doanh-thu?${KHOANG}`);
    assert.deepEqual([r.doiChieu.khop, r.doiChieu.cac.length], [true, 9]);
    const quay = r.theoNoi.find((n) => n.kieu === 'quay');
    assert.deepEqual([quay.don, quay.tien, quay.tienShip], [1, don[2].tong, 0]);
    assert.equal(tong(r.theoNoi.map((n) => n.tien)), r.tong.thu);
    const bep = (await xem(`doi-soat?buoi=${THU_HAI}-trua`)).nguoi.find((x) => x.id === q.bep.id);
    assert.equal(bep.tienMat, don[2].tong, 'người đứng quầy phải nộp tiền đơn quầy');
  });

  test('tệp khoản chi: đủ khoản, lọc được nhóm, ô bắt đầu bằng dấu bằng không thành công thức', async () => {
    for (const x of [{ nhom: 'nguyen_lieu', soTien: 211000, noiDung: '=1+1' }, { nhom: 'khac', soTien: 50000, noiDung: 'Túi "giấy", dây' }]) await q.quanTri.goi('POST', '/api/qt/chi', { ngay: THU_HAI, ...x });
    const { ma, than, dau } = await q.quanTri.goi('GET', `/api/qt/chi.csv?${KHOANG}`);
    assert.equal(ma, 200);
    assert.match(dau.get('content-disposition'), /filename="khoan-chi-2026-12-28-den-2026-12-28\.csv"/);
    const bang = docCsv(than);
    assert.deepEqual(cot(bang, 'Chi cho việc gì'), ['Túi "giấy", dây', "'=1+1", '']);
    assert.deepEqual(cot(bang, 'Số tiền'), ['50000', '211000', '261000']);
    assert.deepEqual(cot(docCsv((await q.quanTri.goi('GET', `/api/qt/chi.csv?${KHOANG}&nhom=khac`)).than), 'Số tiền'), ['50000', '50000']);
    assert.equal((await q.quanTri.goi('GET', `/api/qt/chi.csv?${KHOANG}&nhom=constructor`)).ma, 400);
  });

  test('tệp tiền nộp: mỗi người mỗi buổi một dòng, phải nộp trừ chênh lệch ra đúng đã nộp', async () => {
    const buoi = `${THU_HAI}-trua`;
    assert.equal((await q.quanTri.goi('PUT', `/api/qt/doi-soat/${q.ship.id}`, { buoi, daNop: don[0].tong - 1000, ghiChu: 'thiếu tiền lẻ' })).ma, 200);
    const bang = docCsv((await q.quanTri.goi('GET', `/api/qt/doi-soat.csv?${KHOANG}`)).than);
    const [phai, da, chenh] = ['Tiền mặt phải nộp', 'Đã nộp', 'Chênh lệch'].map((t) => cot(bang, t));
    assert.deepEqual(cot(bang, 'Tình hình'), ['Chưa nộp', 'Nộp thiếu', '']);
    assert.deepEqual([phai.at(-1), da.at(-1), chenh.at(-1)].map(Number), [don[0].tong + don[2].tong, don[0].tong - 1000, -1000 - don[2].tong]);
    for (const c of [phai, da, chenh]) assert.equal(tong(c.slice(0, -1)), Number(c.at(-1)));
    const { buoi: ds } = await xem(`doi-soat/cac-buoi?${KHOANG}`);
    assert.deepEqual(ds.map((b) => b.ma), [buoi]);
    assert.deepEqual((await xem('doi-soat/cac-buoi?tu=2026-11-01&den=2026-11-30')).buoi, []);
    assert.equal((await q.quanTri.goi('GET', '/api/qt/doi-soat/cac-buoi?tu=2026-12-02&den=2026-12-01')).ma, 400);
  });
});
