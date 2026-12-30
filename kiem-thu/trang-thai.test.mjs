// Đơn đi qua các bước: ai bấm được gì, hai người cùng bấm, chuyển nhiều đơn, việc của nhân viên trong buổi.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { THU_HAI, TOI, TRUA, giaoXong, khay, moQuan, taoNguoi } from './do-nghe.mjs';

const TT = ['moi', 'dang_lam', 'cho_giao', 'dang_giao', 'xong', 'khong_nhan', 'huy'];
// Viết tay theo yêu cầu, không chép từ mã máy chủ
const DUOC = { moi: ['dang_lam', 'huy'], dang_lam: ['cho_giao', 'moi', 'huy'], cho_giao: ['dang_giao', 'dang_lam', 'huy'], dang_giao: ['xong', 'khong_nhan', 'cho_giao'], xong: [], khong_nhan: [], huy: [] };
const DUOC_THEM = { xong: ['dang_giao'], khong_nhan: ['dang_giao'] };

describe('chuyển trạng thái', () => {
  let q;
  let dem = 0;
  const donMoi = async (doi) => { const ai = await taoNguoi(q.may, `kh${++dem}@truong.edu.vn`); const { ma, than } = await ai.dat(doi); assert.equal(ma, 201, JSON.stringify(than)); return { ai, ...than.don }; };
  /** Đặt thẳng đơn vào một trạng thái để thử từng mũi. */
  const dat = (id, tt, giao = null, tra = null) => q.may.db().prepare('UPDATE don SET trang_thai = ?, nguoi_giao_id = ?, thanh_toan = ? WHERE id = ?').run(tt, giao, tra, id);
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  test('mọi cặp trạng thái: nhân viên và quản trị chỉ đi được đúng các bước cho phép', async () => {
    const { id } = await donMoi();
    for (const [vai, ai] of [['nhan_vien', q.ship], ['quan_tri', q.quanTri]]) for (const tu of TT) for (const den of TT) {
      dat(id, tu, ['dang_giao', 'xong', 'khong_nhan'].includes(tu) ? q.ship.id : null, tu === 'xong' ? 'tien_mat' : null);
      q.may.db().prepare('UPDATE don SET sua_luc = 0 WHERE id = ?').run(id); // qua hai phút rồi thì người giao không tự gỡ được nữa
      const r = await ai.chuyen(id, tu, den, { lyDo: 'thử', thanhToan: 'tien_mat' });
      const duoc = DUOC[tu].includes(den) || (vai === 'quan_tri' && (DUOC_THEM[tu] ?? []).includes(den));
      assert.equal(r.ma, duoc ? 200 : 409, `${vai}: ${tu} sang ${den}`);
      if (duoc) assert.equal(r.than.don.trangThai, den); else assert.equal(r.than.ma, 'sai-buoc');
    }
    for (const den of ['la', '', null, 'constructor', ['xong']]) { dat(id, 'dang_giao', q.ship.id); assert.equal((await q.ship.chuyen(id, 'dang_giao', den, { thanhToan: 'tien_mat' })).ma, 409); }
    assert.equal((await q.ship.chuyen(99999, 'moi', 'dang_lam')).ma, 404);
  });

  test('hai nhân viên cùng bấm một phiếu thì người sau được báo phiếu đã đổi', async () => {
    const { id, so } = await donMoi();
    const kq = await Promise.all([q.bep.chuyen(id, 'moi', 'dang_lam'), q.ship.chuyen(id, 'moi', 'dang_lam')]);
    assert.deepEqual(kq.map((r) => r.ma).sort(), [200, 409]);
    const thua = kq.find((r) => r.ma === 409).than;
    assert.equal(thua.ma, 'da-doi');
    assert.equal(thua.don.trangThai, 'dang_lam');
    assert.match(thua.loi, new RegExp(`Phiếu số ${so} .*Đang đóng hộp`));
    await q.bep.chuyen(id, 'dang_lam', 'cho_giao');
    const nhan = await Promise.all([q.bep, q.ship].map((ai) => ai.chuyen(id, 'cho_giao', 'dang_giao')));
    assert.equal(nhan.filter((r) => r.ma === 200).length, 1);
    const nguoi = nhan[0].ma === 200 ? q.bep : q.ship;
    assert.equal((await q.quanTri.goi('GET', `/api/qt/don/${id}`)).than.don.nguoiGiao.id, nguoi.id);
  });

  test('khách huỷ đúng lúc bếp nhận làm thì chỉ một bên được', async () => {
    for (let i = 0; i < 4; i++) {
      const { ai, id } = await donMoi();
      const viec = [() => ai.goi('POST', `/api/don/${id}/huy`), () => q.bep.chuyen(id, 'moi', 'dang_lam')];
      const kq = await Promise.all((i % 2 ? viec : viec.reverse()).map((v) => v()));
      assert.deepEqual(kq.map((r) => r.ma).sort(), [200, 409]);
    }
  });

  test('đơn người khác đang giao thì nhân viên không động vào được, quản trị thì được', async () => {
    const { id } = await donMoi();
    dat(id, 'dang_giao', q.ship.id);
    for (const den of ['xong', 'khong_nhan', 'cho_giao']) assert.equal((await q.bep.chuyen(id, 'dang_giao', den, { lyDo: 'x', thanhToan: 'tien_mat' })).ma, 403, den);
    const { than } = await q.quanTri.chuyen(id, 'dang_giao', 'xong', { thanhToan: 'tien_mat' });
    assert.equal(than.don.nguoiGiao.id, q.ship.id, 'quản trị bấm hộ thì tiền vẫn tính cho người đã giao');
  });

  test('huỷ và khách không nhận phải có lý do, giao xong thì không hỏi cách trả tiền', async () => {
    const { id } = await donMoi();
    assert.ok((await q.bep.chuyen(id, 'moi', 'huy', { lyDo: '  ' })).than.cacLoi.lyDo);
    dat(id, 'dang_giao', q.ship.id);
    assert.ok((await q.ship.chuyen(id, 'dang_giao', 'khong_nhan')).than.cacLoi.lyDo);
    for (const thanhToan of ['', 'the', ['tien_mat']]) assert.ok((await q.ship.chuyen(id, 'dang_giao', 'xong', { thanhToan })).than.cacLoi.thanhToan);
    const { than } = await q.ship.chuyen(id, 'dang_giao', 'khong_nhan', { lyDo: 'Gọi ba lần không nghe', thanhToan: 'tien_mat' });
    assert.deepEqual([than.don.lyDo, than.don.thanhToan], ['Gọi ba lần không nghe', null]);
    dat(id, 'dang_giao', q.ship.id);
    const xong = await q.ship.chuyen(id, 'dang_giao', 'xong');
    assert.deepEqual([xong.ma, xong.than.don.trangThai, xong.than.don.thanhToan, xong.than.don.nguoiGiao.id], [200, 'xong', null, q.ship.id]);
  });

  test('mở lại đơn chốt nhầm: xoá cách trả tiền cũ, giữ người giao, ghi vào nhật ký', async () => {
    const { id, so } = await donMoi();
    await giaoXong(q.bep, q.ship, id);
    q.may.db().prepare('UPDATE don SET sua_luc = 0 WHERE id = ?').run(id);
    assert.equal((await q.ship.chuyen(id, 'xong', 'dang_giao')).than.ma, 'sai-buoc');
    const { than: { don } } = await q.quanTri.chuyen(id, 'xong', 'dang_giao');
    assert.deepEqual([don.trangThai, don.thanhToan, don.nguoiGiao.id], ['dang_giao', null, q.ship.id]);
    const { than } = await q.quanTri.goi('GET', '/api/qt/nhat-ky');
    assert.deepEqual([than.nhatKy[0].viec, than.nhatKy[0].ten], ['Mở lại đơn', 'Quản trị']);
    assert.match(than.nhatKy[0].chiTiet, new RegExp(`Phiếu số ${so}, buổi trưa 28/12/2026`));
    assert.deepEqual(don.suKien.map((s) => s.trangThai), ['moi', 'dang_lam', 'cho_giao', 'dang_giao', 'xong', 'dang_giao']);
  });

  test('chuyển nhiều đơn một lượt: đơn nào lệch thì báo riêng, các đơn khác vẫn xong', async () => {
    const [a, b, c] = [await donMoi(), await donMoi(), await donMoi()];
    await q.bep.chuyen(b.id, 'moi', 'dang_lam');
    const { ma, than } = await q.bep.goi('POST', '/api/nv/don/nhieu', { ids: [a.id, b.id, c.id, a.id, 99999], tu: 'moi', den: 'dang_lam' });
    assert.equal(ma, 200);
    assert.deepEqual(than.xong.map((d) => d.id), [a.id, c.id]);
    assert.deepEqual(than.hong.map((h) => h.id), [b.id, 99999]);
    for (const ids of [[], 'x', [0], ['1'], Array.from({ length: 201 }, (_, i) => i + 1)]) assert.equal((await q.bep.goi('POST', '/api/nv/don/nhieu', { ids, tu: 'moi', den: 'dang_lam' })).ma, 400);
  });

  test('bảng nấu cộng đúng số phần từng món, bỏ đơn huỷ và trừ dần phần đã làm', async () => {
    const xem = async (buoi = TRUA) => { const { than } = await q.bep.goi('GET', `/api/nv/buoi?buoi=${buoi}`); return Object.fromEntries(than.tongMon.map((m) => [m.id, [m.sl, m.conLam]])); };
    const cu = await xem();
    const lech = (moi, id) => (moi[id] ?? [0, 0]).map((n, i) => n - (cu[id] ?? [0, 0])[i]);
    const a = await donMoi({ khay: [khay('s30', ['tom-rim', 'tom-rim', 'ga-ran', 'gia-do']), khay('s25', ['tom-rim'])], nuoc: { 'sua-dau': 2 } });
    const b = await donMoi({ khay: [khay('s25', ['tom-rim', 'gia-do'])] });
    let nay = await xem();
    assert.deepEqual([lech(nay, 'tom-rim'), lech(nay, 'gia-do'), lech(nay, 'com-trang'), lech(nay, 'sua-dau')], [[4, 4], [2, 2], [3, 3], [2, 2]]);
    await q.bep.chuyen(b.id, 'moi', 'huy', { lyDo: 'thử' });
    await q.bep.chuyen(a.id, 'moi', 'dang_lam');
    await q.bep.chuyen(a.id, 'dang_lam', 'cho_giao');
    nay = await xem();
    assert.deepEqual([lech(nay, 'tom-rim'), lech(nay, 'com-trang')], [[3, 0], [2, 0]]);
    // Đơn buổi tối chỉ vào bảng nấu buổi tối
    await donMoi({ ca: 'toi', khay: [khay('s25', ['tom-rim', 'gia-do'])], nuoc: { 'sua-dau': 3 } });
    assert.deepEqual(await xem(), nay);
    const toi = await xem(TOI);
    assert.deepEqual([toi['tom-rim'], toi['gia-do'], toi['com-trang'], toi['sua-dau']], [[1, 1], [1, 1], [1, 1], [3, 3]]);
  });

  test('sổ của người giao khớp với các đơn họ đã giao trong buổi', async () => {
    const ca = async (buoi = TRUA) => (await q.ship.goi('GET', `/api/nv/ca?buoi=${buoi}`)).than;
    const cu = await ca();
    const [a, b, c] = [await donMoi(), await donMoi({ khay: [khay(), khay()] }), await donMoi()];
    await giaoXong(q.bep, q.ship, a.id, 'tien_mat');
    await giaoXong(q.bep, q.ship, b.id, 'chuyen_khoan');
    await giaoXong(q.bep, q.bep, c.id, 'tien_mat');
    const nay = await ca();
    assert.deepEqual([nay.tienMat.tien - cu.tienMat.tien, nay.tienMat.don - cu.tienMat.don], [28000, 1]);
    assert.deepEqual([nay.chuyenKhoan.tien - cu.chuyenKhoan.tien, nay.chuyenKhoan.suat - cu.chuyenKhoan.suat], [56000, 2]);
    assert.equal(nay.nop, null);
    q.may.db().exec("UPDATE don SET trang_thai = 'huy' WHERE trang_thai = 'dang_giao'"); // các bài trước để lại đơn đang giao dở, còn dở thì chưa nộp tiền được
    // Giao đơn buổi tối thì tiền vào sổ buổi tối, sổ buổi trưa không đổi
    await giaoXong(q.bep, q.ship, (await donMoi({ ca: 'toi' })).id, 'tien_mat');
    assert.deepEqual((await ca(TOI)).tienMat, { don: 1, suat: 1, tien: 28000 });
    assert.deepEqual((await ca()).tienMat, nay.tienMat);
    const { ma } = await q.quanTri.goi('PUT', `/api/qt/doi-soat/${q.ship.id}`, { buoi: TRUA, daNop: nay.tienMat.tien, ghiChu: '' });
    assert.equal(ma, 200);
    assert.equal((await ca(TOI)).nop, null, 'nộp tiền buổi trưa không phải là nộp buổi tối');
    const sau = (await ca()).nop;
    assert.deepEqual([sau.daNop, typeof sau.nguoiNhan], [nay.tienMat.tien, 'string'], 'người giao thấy quản trị đã nhận tiền');
  });

  test('mốc giờ của đơn: nhân viên thấy ai bấm, khách thì không', async () => {
    const { id, ai } = await donMoi();
    await q.bep.chuyen(id, 'moi', 'dang_lam');
    const noiBo = (await q.quanTri.goi('GET', `/api/qt/don/${id}`)).than.don.suKien.at(-1);
    assert.equal(noiBo.trangThai, 'dang_lam');
    assert.ok(noiBo.nguoi);
    assert.deepEqual(Object.keys((await ai.goi('GET', `/api/don/${id}`)).than.don.suKien.at(-1)).sort(), ['luc', 'trangThai']);
  });

  test('bỏ hay đổi khung giờ giao khi đã có đơn thì đơn cũ giữ giờ đã hẹn và vẫn hiện trên bảng việc', async () => {
    const { id } = await donMoi({ meId: 'me-2' });
    await donMoi({ ca: 'toi', meId: 'toi-2' });
    const doi = (meGiao) => q.quanTri.goi('PATCH', '/api/qt/cai-dat', { meGiao });
    // Bỏ khung 2, thêm khung mới: khung mới không được mang mã me-2
    const { than: { caiDat } } = await doi([{ id: 'me-1', tu: '11:00', den: '11:40' }, { tu: '11:40', den: '12:20' }]);
    assert.deepEqual(caiDat.meGiao, [{ id: 'me-1', tu: '11:00', den: '11:40' }, { id: 'me-3', tu: '11:40', den: '12:20' }]);
    const { than } = await q.bep.goi('GET', `/api/nv/buoi?buoi=${TRUA}`);
    assert.deepEqual(than.don.find((d) => d.id === id).me, { id: 'me-2', tu: '12:00', den: '12:45' });
    assert.deepEqual(than.meGiao.map((m) => m.id), ['me-1', 'me-3', 'me-2']);
    assert.ok(than.don.filter((d) => d.trangThai !== 'huy').every((d) => than.meGiao.some((m) => m.id === d.me.id)), 'đơn nào cũng thuộc một khung có trên bảng');
    assert.deepEqual((await q.bep.goi('GET', `/api/nv/buoi?buoi=${TOI}`)).than.meGiao.map((m) => m.id), ['toi-1', 'toi-2'], 'khung giờ buổi tối không lẫn khung cũ của buổi trưa');
    assert.equal((await doi([{ id: 'me-1', tu: '11:15', den: '12:00' }, { id: 'me-2', tu: '12:00', den: '12:45' }])).ma, 200);
  });

  test('chọn nghỉ đúng hôm nay khi đã nhận đơn thì nhân viên vẫn mở ra buổi hôm nay', async () => {
    await donMoi();
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { nghiLe: [THU_HAI] });
    assert.equal((await q.bep.goi('GET', '/api/nv/buoi')).than.ma, TRUA);
    assert.deepEqual((await q.khach().goi('GET', '/api/khoi-dau')).than.cacBuoi.map((b) => b.ma), ['2026-12-29-trua', '2026-12-29-toi']);
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { nghiLe: ['2027-01-01'] });
  });

  test('báo hết món: chỉ nhận đúng hay sai, đếm đơn còn chờ món đó', async () => {
    const truoc = (await q.bep.goi('GET', `/api/nv/mon?buoi=${TRUA}`)).than.mon.find((m) => m.id === 'nem-ran').donCho;
    await donMoi({ khay: [khay('s25', ['nem-ran', 'nem-ran'])] });
    const { than } = await q.bep.goi('PUT', '/api/nv/mon/nem-ran/het', { buoi: TRUA, het: true });
    const m = than.mon.find((x) => x.id === 'nem-ran');
    assert.deepEqual([m.het, m.donCho - truoc], [true, 1], 'hai phần trong một đơn vẫn là một đơn chờ');
    for (const het of [1, 'true', null, undefined]) assert.equal((await q.bep.goi('PUT', '/api/nv/mon/nem-ran/het', { buoi: TRUA, het })).ma, 400);
    assert.equal((await q.bep.goi('PUT', '/api/nv/mon/khong-co/het', { buoi: TRUA, het: true })).ma, 404);
    assert.equal((await q.bep.goi('PUT', '/api/nv/mon/nem-ran/het', { buoi: '2026-02-30-trua', het: true })).ma, 400);
    assert.equal((await q.bep.goi('GET', `/api/nv/mon?buoi=${TOI}`)).than.mon.find((x) => x.id === 'nem-ran').donCho, 0, 'đơn chờ của buổi trưa không đếm sang buổi tối');
  });
});
