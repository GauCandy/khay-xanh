// Món hết sau khi khách đã đặt: bếp gọi khách rồi ghi món thay vào phiếu, và nhớ phiếu nào đã in tem.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { TRUA, khay, moQuan, taoNguoi } from './do-nghe.mjs';

describe('đổi món trong phiếu', () => {
  let q;
  let dem = 0;
  const bep = (cach, duong, than) => q.bep.goi(cach, duong, than);
  const het = (id, co = true) => bep('PUT', `/api/nv/mon/${id}/het`, { buoi: TRUA, het: co });
  const ban = (id, co) => bep('PUT', `/api/nv/mon/${id}/ban`, { buoi: TRUA, ban: co });
  const buoi = async () => (await bep('GET', `/api/nv/buoi?buoi=${TRUA}`)).than;
  const doc = async (id) => (await buoi()).don.find((d) => d.id === id);
  const tong = async (id) => (await buoi()).tongMon.find((m) => m.id === id)?.sl ?? 0;
  const datDon = async (doi) => { const ai = await taoNguoi(q.may, `doi${++dem}@truong.edu.vn`); const { ma, than } = await ai.dat(doi); assert.equal(ma, 201, JSON.stringify(than)); return { ai, d: await doc(than.don.id) }; };
  /** Chỗ của một món trong đơn, theo khay hay ly thứ i. */
  const cho = (d, i, id) => ({ dong: d.dong[i].id, vt: d.dong[i].mon.find((m) => m.id === id).vt, tu: id });
  const doi = (d, ...cac) => bep('PUT', `/api/nv/don/${d.id}/doi-mon`, { cac });
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  test('món thay vào hẳn đơn: bếp nấu theo món mới, khách thấy, bán lại món cũ cũng không lật về, hoàn tác thì y như lúc đặt', async () => {
    const { ai, d } = await datDon({ khay: [{ ...khay(), cua: 'Lan' }, { ...khay(), cua: 'Minh' }] });
    const [kho, ga] = [await tong('thit-kho'), await tong('ga-ran')];
    await het('thit-kho');
    const r = await doi(d, { ...cho(d, 0, 'thit-kho'), viec: 'doi', sang: 'ga-ran' }, { ...cho(d, 1, 'thit-kho'), viec: 'bo' });
    assert.equal(r.ma, 200, JSON.stringify(r.than));
    assert.deepEqual([await tong('thit-kho'), await tong('ga-ran')], [kho - 2, ga + 1]);
    assert.equal(r.than.don.tong, d.tong, 'cơm bán theo suất nên tiền giữ nguyên');
    const khach = (await ai.goi('GET', `/api/don/${d.id}`)).than.don.dong;
    assert.match(khach[0].chiTiet, /gà rán \(thay thịt kho\)/);
    assert.match(khach[1].chiTiet, /không lấy thịt kho$/);
    assert.equal(khach[0].mon.some((m) => 'du' in m || 'vt' in m), false, 'chuyện riêng của bếp không gửi cho khách');
    await het('thit-kho', false);
    assert.deepEqual((await doc(d.id)).dong.map((g) => g.mon.some((m) => m.id === 'thit-kho')), [false, false]);
    const vt = cho(d, 1, 'thit-kho');
    assert.equal((await doi(d, { ...cho(r.than.don, 0, 'ga-ran'), viec: 'lui' }, { ...vt, viec: 'lui' })).ma, 200);
    assert.deepEqual({ ...await doc(d.id), suaLuc: 0 }, { ...d, suaLuc: 0 });
    assert.equal((await doi(d, { ...vt, viec: 'lui' })).ma, 400, 'không còn gì để lùi');
  });

  test('ly nước đổi sang loại khác giá thì tổng tính lại, đơn chỉ còn ly đó thì phải huỷ đơn chứ không bỏ', async () => {
    const { d } = await datDon({ nuoc: { 'tra-thai': 2 } });
    const gia = Object.fromEntries((await bep('GET', `/api/nv/mon?buoi=${TRUA}`)).than.mon.map((m) => [m.id, m.gia]));
    await het('tra-thai');
    const i = d.dong.findIndex((g) => g.loai === 'nuoc');
    const { ma, than } = await doi(d, { ...cho(d, i, 'tra-thai'), viec: 'doi', sang: 'tra-da' });
    assert.equal(ma, 200, JSON.stringify(than));
    assert.deepEqual([than.don.tong, than.don.dong[i].tenGon, than.don.dong[i].sl], [d.tong - 2 * (gia['tra-thai'] - gia['tra-da']), 'Trà đá', 2]);
    const bo = await doi(d, { ...cho(than.don, i, 'tra-da'), viec: 'bo' });
    assert.equal(bo.than.don.tong, d.tong - 2 * gia['tra-thai']);
    assert.equal(bo.than.don.dong.some((g) => g.loai === 'nuoc'), false);
    const { d: chiNuoc } = await datDon({ khay: [], nuoc: { 'tra-da': 1 } });
    assert.equal((await doi(chiNuoc, { ...cho(chiNuoc, 0, 'tra-da'), viec: 'bo' })).ma, 409);
    await het('tra-thai', false);
  });

  test('khay không cơm không canh mà khách thôi lấy món cuối thì phải huỷ đơn, không để khay rỗng vẫn thu tiền', async () => {
    const { d } = await datDon({ khay: [{ ...khay('s25', ['thit-kho'], ''), com: 0 }, khay()] });
    const r = await doi(d, { ...cho(d, 0, 'thit-kho'), viec: 'bo' });
    assert.equal(r.ma, 409);
    assert.match(r.than.loi, /Khay này chỉ có món này/);
    assert.equal((await doc(d.id)).dong[0].mon.find((m) => m.id === 'thit-kho').sl, 1, 'bị từ chối thì phiếu giữ nguyên');
    assert.equal((await doi(d, { ...cho(d, 1, 'thit-kho'), viec: 'bo' })).ma, 200, 'khay còn thứ khác thì vẫn thôi lấy được');
  });

  test('chỉ nhận món cùng loại đang bán, đúng món người bấm đang thấy, phiếu chưa đóng xong, và phải là nhân viên', async () => {
    const { ai, d } = await datDon();
    const o = cho(d, 0, 'thit-kho');
    await het('ca-kho');
    for (const [them, ma] of [[{ sang: 'rau-muong' }, 409], [{ sang: 'ca-kho' }, 409], [{ sang: 'khong-co' }, 409], [{}, 409], [{ viec: 'la' }, 400], [{ tu: 'ga-ran', sang: 'ga-ran' }, 409], [{ dong: 'x' }, 400], [{ dong: 999999, sang: 'ga-ran' }, 409]]) {
      assert.equal((await doi(d, { ...o, viec: 'doi', ...them })).ma, ma, JSON.stringify(them));
    }
    assert.equal((await doi(d)).ma, 400);
    assert.equal((await ai.goi('PUT', `/api/nv/don/${d.id}/doi-mon`, { cac: [{ ...o, viec: 'bo' }] })).ma, 403);
    // Hai máy cùng đổi một chỗ thì máy sau được báo, kèm đơn mới nhất
    assert.equal((await doi(d, { ...o, viec: 'doi', sang: 'ga-ran' })).ma, 200);
    const sau = await doi(d, { ...o, viec: 'doi', sang: 'dau-ran' });
    assert.deepEqual([sau.ma, sau.than.ma, sau.than.don.dong[0].mon.some((m) => m.id === 'ga-ran')], [409, 'da-doi', true]);
    await q.bep.chuyen(d.id, 'moi', 'dang_lam');
    await q.bep.chuyen(d.id, 'dang_lam', 'cho_giao');
    assert.equal((await doi(d, { ...cho(sau.than.don, 0, 'ga-ran'), viec: 'bo' })).than.ma, 'sai-buoc');
    await het('ca-kho', false);
  });

  test('chuyển bước thì báo món vừa hết, bếp đã giữ phần thì thôi, bán lại thì quên việc giữ phần', async () => {
    const { d } = await datDon();
    assert.deepEqual((await q.bep.chuyen(d.id, 'moi', 'dang_lam')).than.het, []);
    await het('thit-kho');
    assert.deepEqual((await q.bep.chuyen(d.id, 'dang_lam', 'cho_giao')).than.het, ['Thịt kho']);
    await q.bep.chuyen(d.id, 'cho_giao', 'dang_lam');
    assert.equal((await doi(d, { ...cho(d, 0, 'thit-kho'), viec: 'con' })).ma, 200);
    assert.deepEqual((await bep('POST', '/api/nv/don/nhieu', { ids: [d.id], tu: 'dang_lam', den: 'moi' })).than.het, {});
    await het('thit-kho', false);
    await het('thit-kho');
    assert.deepEqual((await bep('POST', '/api/nv/don/nhieu', { ids: [d.id], tu: 'moi', den: 'dang_lam' })).than.het, { [d.id]: ['Thịt kho'] });
    await het('thit-kho', false);
  });

  test('báo hết rồi cất luôn thì bếp vẫn được nhắc gọi khách, cất mà chưa báo hết thì phiếu cũ làm như thường', async () => {
    const { d } = await datDon();
    const { daHet } = (await ban('thit-kho', false)).than;
    assert.deepEqual(daHet, []);
    assert.deepEqual((await q.bep.chuyen(d.id, 'moi', 'dang_lam')).than.het, []);
    await ban('thit-kho', true);
    await het('thit-kho');
    assert.deepEqual((await ban('thit-kho', false)).than.daHet, ['thit-kho']);
    assert.deepEqual((await q.bep.chuyen(d.id, 'dang_lam', 'cho_giao')).than.het, ['Thịt kho']);
    assert.deepEqual((await ban('thit-kho', true)).than.daHet, [], 'lên lại là món mới có');
  });

  test('nhớ dấu của tem đã in, dấu lạ thì không nhận', async () => {
    const { ai, d } = await datDon();
    assert.equal(d.tem, '');
    const in1 = (dau) => bep('POST', '/api/nv/don/da-in-tem', { cac: [{ id: d.id, dau }] });
    assert.equal((await in1('1x2y3z')).ma, 200);
    assert.equal((await doc(d.id)).tem, '1x2y3z');
    for (const dau of ['', '<b>', 'a'.repeat(17), null]) assert.equal((await in1(dau)).ma, 400);
    assert.equal('tem' in (await ai.goi('GET', `/api/don/${d.id}`)).than.don, false);
  });
});
