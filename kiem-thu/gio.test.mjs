// Giờ chốt đơn, cuối tuần, ngày lễ, múi giờ của máy chủ. Lịch đủ hai buổi theo từng mốc giờ nằm ở hai-buoi.test.mjs.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as gio from '../may-chu/gio.mjs';
import { moMay, ngu, taoNguoi } from './do-nghe.mjs';

const CD = { caBan: ['trua', 'toi'], chotDon: '10:30', meGiao: [{ id: 'me-1', tu: '11:15', den: '12:45' }], chotDonToi: '16:00', meGiaoToi: [{ id: 'toi-1', tu: '17:00', den: '18:00' }], nghiTuan: [0, 6], nghiLe: ['2027-01-01'] };
const luc = (s) => Date.parse(`${s}+07:00`);
const buoi = (ca, s, cd = CD) => gio.cacBuoiNhan(cd, luc(s)).find((b) => b.ca === ca);

describe('giờ chốt đơn', () => {
  test('còn một phần nghìn giây thì kịp buổi hôm nay, đúng giờ chốt thì sang buổi cùng ca của ngày sau', () => {
    for (const [ca, truoc, dung] of [['trua', '10:29:59.999', '10:30:00'], ['toi', '15:59:59.999', '16:00:00']]) {
      assert.deepEqual(buoi(ca, `2026-12-28T${truoc}`), { ngay: '2026-12-28', ca, homNay: true, conPhut: 1, vuaHetGio: false });
      assert.deepEqual(buoi(ca, `2026-12-28T${dung}`), { ngay: '2026-12-29', ca, homNay: false, conPhut: 0, vuaHetGio: true });
    }
  });
  test('từ nửa đêm đã nhận đơn cho cả hai buổi hôm đó, 23:59 thì nhận cho hôm sau', () => {
    for (const ca of gio.CAC_CA) {
      assert.equal(buoi(ca, '2026-12-28T00:00:00').ngay, '2026-12-28');
      assert.equal(buoi(ca, '2026-12-28T23:59:59').ngay, '2026-12-29');
    }
  });
  test('cuối tuần nhận đơn cho thứ Hai', () => {
    for (const ca of gio.CAC_CA) {
      assert.deepEqual(buoi(ca, '2026-12-26T09:00'), { ngay: '2026-12-28', ca, homNay: false, conPhut: 0, vuaHetGio: false });
      assert.equal(buoi(ca, '2026-12-27T23:00').ngay, '2026-12-28');
    }
    assert.equal(buoi('trua', '2026-12-25T10:30').ngay, '2026-12-28');
    assert.equal(buoi('toi', '2026-12-25T16:00').ngay, '2026-12-28');
  });
  test('Tết Dương lịch rơi vào thứ Sáu thì sau giờ chốt ngày 31/12 nhận cho thứ Hai 4/1', () => {
    for (const [ca, truoc, dung] of [['trua', '10:29', '10:30'], ['toi', '15:59', '16:00']]) {
      assert.equal(buoi(ca, `2026-12-31T${truoc}`).ngay, '2026-12-31');
      assert.equal(buoi(ca, `2026-12-31T${dung}`).ngay, '2027-01-04');
      assert.equal(buoi(ca, '2027-01-01T09:00').ngay, '2027-01-04');
    }
  });
  test('nghỉ liền hơn hai tháng thì không nhận đơn, không chạy mãi', () => {
    const cd = { ...CD, nghiLe: Array.from({ length: 100 }, (_, i) => gio.congNgay('2026-12-28', i)) };
    assert.deepEqual(gio.cacBuoiNhan(cd, luc('2026-12-28T09:00')), []);
    assert.deepEqual(gio.cacBuoiToi(cd, 5, luc('2026-12-28T09:00')), []);
  });
  test('mã buổi viết ra đọc lại như cũ, mã sai dạng hay ngày không có thật thì là null', () => {
    for (const b of [{ ngay: '2026-12-28', ca: 'trua' }, { ngay: '2028-02-29', ca: 'toi' }]) assert.deepEqual(gio.docBuoi(gio.maBuoi(b)), b);
    for (const s of ['2026-12-28', '2026-12-28-sang', '2026-12-28-TOI', '2026-12-28-toi ', '2026-12-28-toi\n', '2026-02-30-toi', '9999-12-31-trua', '-toi', '', null, undefined, 1, {}, ['2026-12-28-toi']]) assert.equal(gio.docBuoi(s), null, String(s));
  });
  test('năm nhuận, cuối tháng, cuối năm cộng ngày đúng', () => {
    assert.equal(gio.congNgay('2028-02-28', 1), '2028-02-29');
    assert.equal(gio.congNgay('2027-02-28', 1), '2027-03-01');
    assert.equal(gio.congNgay('2027-01-01', -1), '2026-12-31');
    for (const s of ['2027-02-29', '2026-13-01', '2026-1-1', '9999-12-31', '0001-01-01', '', null, 20261228, ['2026-12-28']]) assert.equal(gio.laNgay(s), false, String(s));
    for (const s of ['24:00', '9:00', '10:60', '', null]) assert.equal(gio.laGio(s), false, String(s));
  });
});

describe('giờ chốt đơn trên máy chủ đang chạy', { concurrency: true }, () => {
  // Đúng giờ chốt trưa thì buổi kế tiếp là tối nay, đúng giờ chốt tối thì buổi kế tiếp là trưa mai
  for (const [ca, truoc, dung, ke] of [['trua', '10:29', '10:30', '2026-12-28-toi'], ['toi', '15:59', '16:00', '2026-12-29-trua']]) {
    test(`đơn gửi lúc ${truoc}:59 được nhận, ${dung}:00 bị báo đổi buổi và không huỷ được đơn cũ`, async (t) => {
      const may = await moMay({ gio: `2026-12-28T${truoc}:50` });
      t.after(() => may.dong());
      const ai = await taoNguoi(may, 'an@truong.edu.vn');
      const toi = async (moc) => { const { than } = await ai.goi('GET', '/api/khoi-dau'); const cho = luc(moc) - than.luc; assert.ok(cho > 0, `đã quá ${moc}, máy chạy chậm quá`); await ngu(cho); };
      const phieu = await ai.phieu({ ca });
      await toi(`2026-12-28T${truoc}:59`);
      const kip = await ai.goi('POST', '/api/don', phieu);
      assert.equal(kip.ma, 201);
      assert.deepEqual([kip.than.don.ngay, kip.than.don.ca, kip.than.don.huyDuoc], ['2026-12-28', ca, true]);
      await toi(`2026-12-28T${dung}:00.010`);
      const tre = await ai.goi('POST', '/api/don', { ...phieu, khoa: 'phieu-tre-1' });
      assert.deepEqual([tre.ma, tre.than.ma, tre.than.buoi], [409, 'doi-buoi', ke]);
      const huy = await ai.goi('POST', `/api/don/${kip.than.don.id}/huy`);
      assert.deepEqual([huy.ma, huy.than.ma], [409, 'khong-huy-duoc']);
      assert.match(huy.than.loi, new RegExp(`Đã quá ${dung}`));
      assert.equal((await ai.goi('GET', `/api/don/${kip.than.don.id}`)).than.don.huyDuoc, false);
      const gui = await ai.goi('POST', '/api/don', phieu);
      assert.equal(gui.than.don.id, kip.than.don.id, 'gửi lại phiếu cũ sau giờ chốt vẫn trả về đơn đã nhận');
      const sau = (await ai.dat({ ca })).than.don;
      assert.deepEqual([sau.ngay, sau.ca, sau.so], ['2026-12-29', ca, 1], 'buổi mới đếm số phiếu lại từ 1');
      assert.equal((await ai.goi('POST', `/api/don/${sau.id}/huy`)).ma, 200);
    });
  }

  test('máy chủ đặt ở múi giờ nào cũng tính theo giờ Việt Nam', async (t) => {
    // 00:30 sáng thứ Hai ở Việt Nam vẫn là Chủ nhật ở Mỹ và châu Âu
    const ds = await Promise.all(['America/Los_Angeles', 'UTC', 'Pacific/Kiritimati'].map((TZ) => moMay({ gio: '2026-12-28T00:30', env: { TZ } })));
    t.after(() => Promise.all(ds.map((m) => m.dong())));
    for (const may of ds) {
      const { cacBuoi } = (await may.khach().goi('GET', '/api/khoi-dau')).than;
      assert.deepEqual(cacBuoi.map((b) => [b.ma, b.homNay]), [['2026-12-28-trua', true], ['2026-12-28-toi', true]]);
      for (const [b, con] of [[cacBuoi[0], 600], [cacBuoi[1], 930]]) assert.ok(Math.abs(b.conPhut - con) <= 1, `${b.ma} còn ${b.conPhut} phút`);
    }
  });
});
