// Mỗi lỗi cố ý cho tester phải hiện đúng như đáp án khi bật, và biến mất hẳn khi chạy "npm run ban-that".
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { GOC, THU_HAI, TOI, TRUA, docCsv, giaoXong, khay, moMay, moQuan, taoNguoi } from './do-nghe.mjs';

test('đáp án ghi đủ số lỗi, và mã lỗi nào còn trong máy chủ cũng có trong đáp án', () => {
  const dapAn = readFileSync(join(GOC, 'tai-lieu/dap-an-loi.md'), 'utf8');
  const ma = [...dapAn.matchAll(/^\| (L\d\d) \|/gm)].map((m) => m[1]);
  assert.equal(new Set(ma).size, ma.length);
  assert.equal(ma.length, Number(/Web có (\d+) lỗi cố ý/.exec(dapAn)[1]));
  const trongMa = readdirSync(join(GOC, 'may-chu')).flatMap((f) => [...readFileSync(join(GOC, 'may-chu', f), 'utf8').matchAll(/\bloi(?:CoY)?\('(L\d\d)'\)/g)].map((m) => m[1]));
  assert.ok(trongMa.length > 0);
  assert.deepEqual(trongMa.filter((m) => !ma.includes(m)), []);
});

for (const bat of [true, false]) {
  describe(bat ? 'chế độ kiểm thử: có đủ lỗi cố ý' : 'chế độ bán thật: không còn lỗi nào', { concurrency: false }, () => {
    let q;
    let dem = 0;
    const env = { LOI_CO_Y: bat ? '' : 'tat' };
    const khach = (them) => taoNguoi(q.may, `lcy${++dem}@truong.edu.vn`, them);
    const xem = async (ai, duong) => (await ai.goi('GET', duong)).than;
    const muon = (thay, khiBat, khiTat, chu) => assert.deepEqual(thay, bat ? khiBat : khiTat, chu);
    before(async () => { q = await moQuan({ env }); });
    after(() => q.dong());

    test('trang khách biết đang ở chế độ nào', async () => muon((await xem(q.bep, '/api/khoi-dau')).thu, 1, 0));
    test('L01 nhận 11 cốc nước', async () => { const c = await khach(); muon((await c.dat({ nuoc: { 'tra-da': 11 } })).ma, 201, 400); assert.equal((await c.dat({ nuoc: { 'tra-da': 12 } })).ma, 400); });
    test('L02 nhận số điện thoại 11 chữ số', async () => { const c = await khach(); muon((await c.goi('PATCH', '/api/toi', { sdt: '09123456789' })).ma, 200, 400); });
    test('L03 sửa đánh giá chỉ đổi sao, và L18 trung bình một đơn chia cả đơn không nhận', async () => {
      const c = await khach();
      const [a, b] = [(await c.dat()).than.don, (await c.dat()).than.don];
      await giaoXong(q.bep, q.ship, a.id);
      for (const [tu, den] of [['moi', 'dang_lam'], ['dang_lam', 'cho_giao'], ['cho_giao', 'dang_giao'], ['dang_giao', 'khong_nhan']]) await q.ship.chuyen(b.id, tu, den, { lyDo: 'không nghe máy' });
      for (const d of [{ sao: 3, loi: 'cũ' }, { sao: 5, loi: 'mới' }]) await c.goi('POST', `/api/don/${a.id}/danh-gia`, d);
      muon((await xem(c, `/api/don/${a.id}`)).don.danhGia, { sao: 5, loi: 'cũ' }, { sao: 5, loi: 'mới' });
      const { tong } = await xem(q.quanTri, `/api/qt/doanh-thu?tu=${THU_HAI}&den=${THU_HAI}`);
      muon(tong.tbDon, Math.round(tong.thu / (tong.don + tong.donMat)), Math.round(tong.thu / tong.don));
    });
    test('L06 tổng quan đếm đơn khách không nhận vào số đơn đã giao', async () => {
      const { don } = await xem(q.quanTri, `/api/qt/don?tu=${THU_HAI}&den=${THU_HAI}`);
      const dem = (...tt) => don.filter((d) => tt.includes(d.trangThai)).length;
      assert.ok(dem('khong_nhan') > 0);
      muon((await xem(q.quanTri, `/api/qt/tong-quan?tu=${THU_HAI}&den=${THU_HAI}`)).xong, dem('xong', 'khong_nhan'), dem('xong'));
    });
    test('L07 giờ đặt trong tệp xuất ra lệch 7 tiếng', async () => {
      const { than } = await q.quanTri.goi('GET', `/api/qt/don.csv?tu=${THU_HAI}&den=${THU_HAI}`);
      const [dau, dong] = docCsv(than);
      muon(dong[dau.indexOf('Đặt lúc')].slice(11, 13), '02', '09');
    });
    test('L08 đơn đã huỷ vẫn tính vào giới hạn 3 đơn của buổi đó, buổi kia không bị lây', async () => {
      for (const [ca, kia] of [['trua', 'toi'], ['toi', 'trua']]) {
        const c = await khach();
        for (let i = 0; i < 3; i++) await c.goi('POST', `/api/don/${(await c.dat({ ca })).than.don.id}/huy`);
        muon((await c.dat({ ca })).ma, 409, 201, ca);
        assert.equal((await c.dat({ ca: kia })).ma, 201, `huỷ ba đơn buổi ${ca} thì buổi ${kia} vẫn đặt được`);
      }
    });
    test('L10 bếp đếm thiếu nước, L11 lời nhắn bị cắt', async () => {
      for (const [ca, buoi] of [['trua', TRUA], ['toi', TOI]]) {
        const { don } = (await (await khach()).dat({ ca, nuoc: { 'nuoc-cam': 4 }, ghiChu: 'x'.repeat(120) })).than;
        muon(don.ghiChu.length, 100, 120);
        const { sl, conLam } = (await xem(q.bep, `/api/nv/buoi?buoi=${buoi}`)).tongMon.find((m) => m.id === 'nuoc-cam');
        muon(sl, 1, 4, ca);
        assert.equal(conLam, 4, 'cột Còn làm luôn đúng');
      }
    });
    test('L12 tìm tài khoản có dấu thì không ra', async () => {
      await khach({ ten: 'Trần Hân' });
      const n = async (chu) => (await xem(q.quanTri, `/api/qt/tai-khoan?tim=${encodeURIComponent(chu)}`)).tong;
      assert.equal(await n('tran han'), 1);
      muon(await n('Trần Hân'), 0, 1);
    });
    test('L16 trả đơn lại quầy mà người giao cũ vẫn dính', async () => {
      const { id } = (await (await khach()).dat()).than.don;
      for (const [tu, den] of [['moi', 'dang_lam'], ['dang_lam', 'cho_giao'], ['cho_giao', 'dang_giao'], ['dang_giao', 'cho_giao']]) await q.ship.chuyen(id, tu, den);
      muon((await q.bep.chuyen(id, 'cho_giao', 'dang_giao')).than.don.nguoiGiao.id, q.ship.id, q.bep.id);
    });
    test('L17 gộp theo tuần bắt đầu từ Chủ nhật, tổng vẫn khớp', async () => {
      const r = await xem(q.quanTri, '/api/qt/doanh-thu?tu=2026-12-21&den=2026-12-31&nhom=tuan');
      muon(r.ky.map((k) => k.tu), ['2026-12-21', '2026-12-27'], ['2026-12-21', '2026-12-28']);
      assert.ok(r.doiChieu.khop);
    });
    test('L14 còn một suất mà vẫn nhận đơn hai khay', async () => {
      for (const [ca, khoa] of [['trua', 'suatToiDa'], ['toi', 'suatToiDaToi']]) {
        const { don } = await xem(q.quanTri, `/api/qt/don?tu=${THU_HAI}&den=${THU_HAI}&ca=${ca}`);
        await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { [khoa]: don.filter((d) => d.trangThai !== 'huy').reduce((t, d) => t + d.soKhay, 0) + 1 });
        const c = await khach();
        assert.equal((await c.buoi(ca)).conSuat, 1);
        muon((await c.dat({ ca, khay: [khay(), khay()] })).ma, 201, 409, ca);
        if (bat) assert.equal((await c.dat({ ca })).ma, 409, 'hết hẳn thì vẫn phải chặn');
      }
    });
    test('L15 buổi kế tiếp rơi vào ngày nghỉ lễ', async () => {
      // 11:00 mới qua giờ chốt trưa, 17:00 thì cả hai buổi đều sang ngày sau
      for (const [gio, sai, dung] of [['11:00', ['2026-12-31-toi', '2027-01-01-trua'], ['2026-12-31-toi', '2027-01-04-trua']], ['17:00', ['2027-01-01-trua', '2027-01-01-toi'], ['2027-01-04-trua', '2027-01-04-toi']]]) {
        const x = await moMay({ gio: `2026-12-31T${gio}`, env });
        try { muon((await xem(x.khach(), '/api/khoi-dau')).cacBuoi.map((b) => b.ma), sai, dung, gio); } finally { await x.dong(); }
      }
    });
    test('L13 quá giờ chốt 10 phút vẫn huỷ được, quá 15 phút thì thôi', async () => {
      for (const [ca, gio, het] of [['trua', '10:40', '10:46'], ['toi', '16:10', '16:16']]) {
        const x = await moMay({ gio: `2026-12-28T${gio}`, env });
        const donHomNay = async (may) => {
          const c = await taoNguoi(may, `tre-${may.cong}@truong.edu.vn`);
          const { id } = (await c.dat({ ca })).than.don;
          may.db().prepare('UPDATE don SET ngay = ? WHERE id = ?').run(THU_HAI, id);
          return [(await c.goi('GET', `/api/don/${id}`)).than.don.huyDuoc, (await c.goi('POST', `/api/don/${id}/huy`)).ma];
        };
        try { muon(await donHomNay(x), [true, 200], [false, 409], ca); } finally { await x.dong(); }
        const y = await moMay({ gio: `2026-12-28T${het}`, env });
        try { assert.deepEqual(await donHomNay(y), [false, 409], `${ca} lúc ${het}`); } finally { await y.dong(); }
      }
    });
  });
}
