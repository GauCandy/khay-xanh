// Thực đơn, mức suất, nơi giao, cài đặt, hình món, tệp CSV, nhật ký.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { THU_HAI, TRUA, docCsv, giaoXong, khay, lenDung, moQuan, taoNguoi } from './do-nghe.mjs';

describe('quản trị', () => {
  let q;
  let dem = 0;
  const qt = (cach, d, than) => q.quanTri.goi(cach, `/api/qt/${d}`, than);
  const khachMoi = (them) => taoNguoi(q.may, `k${++dem}@truong.edu.vn`, them);
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  // ---------- Thực đơn ----------
  test('thêm món: mã tự đặt không dấu, trùng tên thì khác mã, thiếu giá nước thì báo', async () => {
    const them = async (than) => (await qt('POST', 'mon', than));
    assert.equal((await them({ loai: 'man', ten: 'Bò xào Đà Lạt' })).than.mon.id, 'bo-xao-da-lat');
    assert.equal((await them({ loai: 'man', ten: 'Bò xào đà lạt!' })).than.mon.id, 'bo-xao-da-lat-2');
    assert.equal((await them({ loai: 'man', ten: '🍜' })).than.mon.id, 'moi');
    assert.equal((await them({ loai: 'rau', ten: 'Cơm trắng' })).than.mon.id, 'com-trang-2', 'com-trang là mã của phần cơm trong mọi khay');
    assert.ok((await them({ loai: 'nuoc', ten: 'Nước vối' })).than.cacLoi.gia);
    assert.ok((await them({ loai: 'nuoc', ten: 'Nước vối', gia: -1 })).than.cacLoi.gia);
    assert.ok((await them({ loai: 'nuoc', ten: 'Nước vối', gia: 2500.5 })).than.cacLoi.gia);
    assert.equal((await them({ loai: 'man', ten: 'Gà kho', gia: 9999 })).than.mon.gia, 0, 'món trong suất không có giá riêng');
    assert.ok((await them({ loai: 'man', ten: 'x', anh: '../../du-lieu/khay-xanh.db' })).than.cacLoi.anh);
  });

  test('xoá món đang có trong đơn: đơn cũ vẫn giữ tên món, khách mới không thấy nữa', async () => {
    const ai = await khachMoi();
    const { than: { don } } = await ai.dat({ khay: [khay('s25', ['dau-nhoi', 'dua-gop'])] });
    assert.equal((await qt('DELETE', 'mon/dau-nhoi')).ma, 200);
    assert.equal((await qt('DELETE', 'mon/dau-nhoi')).ma, 404);
    assert.match((await ai.goi('GET', `/api/don/${don.id}`)).than.don.dong[0].chiTiet, /đậu nhồi thịt/);
    for (const ca of ['trua', 'toi']) assert.ok(!(await ai.buoi(ca)).nhom[0].mon.some((m) => m.id === 'dau-nhoi'), ca);
    assert.ok((await q.bep.goi('GET', `/api/nv/buoi?buoi=${TRUA}`)).than.tongMon.some((m) => m.id === 'dau-nhoi'));
  });

  test('không xoá được món trong khay gợi ý, món canh cuối cùng, món mặn cuối cùng của một buổi', async () => {
    assert.match((await qt('DELETE', 'mon/xuc-xich')).than.loi, /khay gợi ý/);
    assert.equal((await qt('DELETE', 'mon/canh-bap-cai')).ma, 200);
    assert.equal((await qt('DELETE', 'mon/canh-trung')).ma, 409);
    // Hai buổi 30/12 chỉ có tôm rim. Xoá nó đi thì buổi đó thành chưa lên món, khách không đặt được nữa.
    for (const ca of ['trua', 'toi']) await lenDung(q.bep, `2026-12-30-${ca}`, ['tom-rim', 'gia-do']);
    for (const [ca, ten] of [['trua', 'trưa'], ['toi', 'tối']]) {
      const xoa = await qt('DELETE', 'mon/tom-rim');
      assert.equal(xoa.ma, 409);
      assert.match(xoa.than.loi, new RegExp(`Buổi ${ten} 30/12/2026`), 'buổi nào tới trước thì nhắc trước, và món mặn của buổi kia không tính hộ');
      await lenDung(q.bep, `2026-12-30-${ca}`, ['tom-rim', 'ca-kho', 'gia-do']);
    }
    assert.equal((await qt('DELETE', 'mon/tom-rim')).ma, 200);
    for (const ca of ['trua', 'toi']) {
      const { daLen, mon } = (await q.bep.goi('GET', `/api/nv/mon?buoi=2026-12-30-${ca}`)).than;
      assert.deepEqual([daLen, mon.filter((m) => m.loai !== 'nuoc' && m.ban).map((m) => m.id)], [true, ['ca-kho', 'gia-do']], ca);
    }
  });

  test('quản trị lên món như nhân viên: phải có món mặn, không nhận món lạ hay buổi lạ', async () => {
    const [TRUA_31, TOI_31] = ['2026-12-31-trua', '2026-12-31-toi'];
    for (const b of [TRUA_31, TOI_31]) await lenDung(q.bep, b, []);
    const len = (id, buoi, ban = true) => q.quanTri.goi('PUT', `/api/nv/mon/${id}/ban`, { buoi, ban });
    assert.equal((await len('khong-co', TOI_31)).ma, 404);
    for (const ban of [null, 'true', 1, undefined]) assert.equal((await q.quanTri.goi('PUT', '/api/nv/mon/thit-kho/ban', { buoi: TOI_31, ban })).ma, 400, String(ban));
    for (const ma of ['2026-02-30-trua', '2026-12-31', '2026-12-31-sang']) assert.equal((await len('thit-kho', ma)).ma, 400, ma);
    assert.equal((await len('rau-muong', TOI_31)).than.daLen, false, 'mới có rau thì chưa tính là đã lên món');
    for (let i = 0; i < 2; i++) { const { ma, than } = await len('thit-kho', TOI_31); assert.deepEqual([ma, than.daLen], [200, true]); }
    const coGi = async (b) => (await q.bep.goi('GET', `/api/nv/mon?buoi=${b}`)).than.mon.filter((m) => m.loai !== 'nuoc' && m.ban).map((m) => m.id);
    assert.deepEqual([await coGi(TRUA_31), await coGi(TOI_31)], [[], ['thit-kho', 'rau-muong']]);
    // Địa chỉ chọn món cũ của trang Quản trị đã bỏ, không được còn đường nào đổi món mà bỏ qua luật mới
    assert.equal((await qt('PUT', `lich-mon/${TOI_31}`, { mon: [] })).ma, 404);
    assert.deepEqual(Object.keys((await qt('GET', 'thuc-don')).than).sort(), ['cacBuoi', 'mon', 'mucSuat', 'nay']); // cacBuoi chỉ để xem món nào đang bán
  });

  // ---------- Mức suất ----------
  test('mức suất: chặn số sai, xoá mức đã bán không hỏng đơn cũ và doanh thu', async () => {
    for (const than of [{ gia: 999, man: 1, rau: 1 }, { gia: 20000, man: 5, rau: 1 }, { gia: 20000, man: 1, rau: 3 }, { gia: 20000, man: 0, rau: 0 }, { gia: '20000', man: 1, rau: 1 }, { gia: 20000.5, man: 1, rau: 1 }, {}]) assert.equal((await qt('POST', 'muc-suat', than)).ma, 400, JSON.stringify(than));
    const { than } = await qt('POST', 'muc-suat', { gia: 20000, man: 1, rau: 1 });
    assert.ok(than.mucSuat.some((m) => m.id === 's20'));
    const ai = await khachMoi();
    const { than: { don } } = await ai.dat({ khay: [khay('s20', ['thit-kho'], 'canh-trung')] });
    assert.equal((await qt('DELETE', 'muc-suat/s20')).ma, 200);
    await giaoXong(q.bep, q.ship, don.id);
    assert.equal((await ai.goi('GET', `/api/don/${don.id}`)).than.don.dong[0].gia, 20000);
    const dt = (await qt('GET', `doanh-thu?tu=${THU_HAI}&den=${THU_HAI}`)).than;
    assert.equal(dt.doiChieu.khop, true);
    assert.deepEqual(dt.theoMuc.find((m) => m.gia === 20000), { gia: 20000, sl: 1, tien: 20000 });
  });

  test('mức suất của khay gợi ý không xoá, không ngừng bán, không bớt món xuống dưới khay gợi ý được', async () => {
    assert.equal((await qt('DELETE', 'muc-suat/s30')).ma, 409);
    assert.equal((await qt('PATCH', 'muc-suat/s30', { dangBan: false })).ma, 409);
    assert.equal((await qt('PATCH', 'muc-suat/s30', { man: 2 })).ma, 409);
    assert.equal((await qt('PATCH', 'muc-suat/s30', { gia: 31000 })).ma, 200);
    await qt('PATCH', 'muc-suat/s30', { gia: 30000 });
  });

  test('luôn còn ít nhất một mức suất đang bán', async () => {
    await qt('PATCH', 'cai-dat', { goiY: { ten: 'Gợi ý', muc: 's35', mon: ['trung-cut'], canh: '' } });
    await qt('PATCH', 'muc-suat/s25', { dangBan: false });
    await qt('PATCH', 'muc-suat/s30', { dangBan: false });
    assert.equal((await qt('PATCH', 'muc-suat/s35', { dangBan: false })).ma, 409);
    assert.equal((await qt('DELETE', 'muc-suat/s35')).ma, 409);
    for (const m of ['s25', 's30']) await qt('PATCH', `muc-suat/${m}`, { dangBan: true });
  });

  // ---------- Nơi giao ----------
  test('nơi giao: thêm, sửa, xoá khi đang có đơn thì đơn giữ tên cũ và báo cáo vẫn cộng đủ', async () => {
    assert.equal((await qt('POST', 'diem', { kieu: 'nha', ten: 'x' })).ma, 400);
    const { than } = await qt('POST', 'diem', { kieu: 'phong', ten: 'Xưởng cơ khí' });
    assert.equal(than.diem.find((d) => d.id === 'xuong-co-khi').hoi, 'Phòng số mấy?', 'giao tận phòng thì luôn phải hỏi phòng');
    const { than: { don } } = await (await khachMoi()).dat({ diemId: 'xuong-co-khi', phong: 'Xưởng 2' });
    await giaoXong(q.bep, q.ship, don.id, 'chuyen_khoan');
    await qt('PATCH', 'diem/xuong-co-khi', { ten: 'Xưởng mới' });
    assert.equal((await qt('DELETE', 'diem/xuong-co-khi')).ma, 200);
    assert.equal((await qt('GET', `don/${don.id}`)).than.don.noi, 'Xưởng cơ khí, Xưởng 2');
    const dt = (await qt('GET', `doanh-thu?tu=${THU_HAI}&den=${THU_HAI}`)).than;
    assert.equal(dt.doiChieu.khop, true);
    assert.equal(dt.theoNoi.find((n) => n.ten === 'Xưởng mới').tien, 33000);
  });

  // ---------- Cài đặt ----------
  test('cài đặt sai bị chặn, báo đúng ô và không lưu nửa chừng', async () => {
    const cu = (await qt('GET', 'cai-dat')).than.caiDat;
    const m1 = { id: 'me-1', tu: '11:15', den: '12:00' };
    const t1 = { id: 'toi-1', tu: '17:00', den: '18:00' };
    for (const [doi, o] of [
      [{ chotDon: '25:00' }, 'chotDon'], [{ chotDon: 630 }, 'chotDon'], [{ chotDon: '11:15' }, 'chotDon'], [{ chotDon: '12:30' }, 'chotDon'],
      [{ meGiao: [] }, 'meGiao'], [{ meGiao: [{ tu: '12:00', den: '11:00' }] }, 'meGiao'], [{ meGiao: [m1, m1] }, 'meGiao'], [{ meGiao: Array(7).fill({ tu: '11:00', den: '12:00' }) }, 'meGiao'], [{ meGiao: [{ tu: '10:00', den: '11:00' }] }, 'meGiao'],
      [{ chotDonToi: '25:00' }, 'chotDonToi'], [{ chotDonToi: '17:00' }, 'chotDonToi'], [{ meGiaoToi: [] }, 'meGiaoToi'], [{ meGiaoToi: [{ tu: '18:00', den: '17:00' }] }, 'meGiaoToi'], [{ meGiaoToi: [t1, t1] }, 'meGiaoToi'], [{ meGiaoToi: [{ tu: '15:00', den: '18:00' }] }, 'meGiaoToi'],
      [{ caBan: [] }, 'caBan'], [{ caBan: ['sang'] }, 'caBan'], [{ caBan: 'trua' }, 'caBan'], [{ caBan: null }, 'caBan'], [{ suatToiDaToi: -1 }, 'suatToiDaToi'], [{ suatToiDaToi: 5001 }, 'suatToiDaToi'],
      [{ sdtCangTin: 'gọi cô Hạnh' }, 'sdtCangTin'], [{ sdtCangTin: '0912' }, 'sdtCangTin'],
      [{ nghiTuan: [0, 1, 2, 3, 4, 5, 6] }, 'nghiTuan'], [{ nghiTuan: [7] }, 'nghiTuan'], [{ nghiLe: ['2027-02-30'] }, 'nghiLe'], [{ nghiLe: 'x' }, 'nghiLe'],
      [{ phi: { sanh: -1, phong: 0 } }, 'phi'], [{ phi: { sanh: 3000 } }, 'phi'], [{ phi: { sanh: 3000.5, phong: 0 } }, 'phi'], [{ phi: { sanh: 3, phong: 8000 } }, 'phi'], [{ phi: null }, 'phi'],
      [{ toiDaKhay: 0 }, 'toiDaKhay'], [{ toiDaNuoc: -1 }, 'toiDaNuoc'], [{ suatToiDa: -1 }, 'suatToiDa'], [{ suatToiDa: '100' }, 'suatToiDa'], [{ donToiDa: 0 }, 'donToiDa'], [{ tamNgung: 'false' }, 'tamNgung'],
      [{ tenMienEmail: ['khong-hop-le'] }, 'tenMienEmail'], [{ googleClientId: 'abc' }, 'googleClientId'], [{ nganHang: { ma: 'VCB' } }, 'nganHang'], [{ nganHang: { ma: 'VC/B', soTaiKhoan: '12345678', chuTaiKhoan: 'A' } }, 'nganHang'],
      [{ noelDen: '2027-13-01' }, 'noelDen'], [{ goiY: null }, 'goiY'], [{ goiY: { muc: 's25', mon: ['thit-kho', 'ca-kho', 'ga-ran'] } }, 'goiY'], [{ goiY: { muc: 's25', mon: ['tra-da'] } }, 'goiY'], [{ goiY: { muc: 's25', mon: ['thit-kho'], canh: 'thit-kho' } }, 'goiY'],
    ]) {
      const r = await qt('PATCH', 'cai-dat', { ...doi, loiNhan: 'không được lưu' });
      assert.equal(r.ma, 400, JSON.stringify(doi));
      assert.deepEqual(Object.keys(r.than.cacLoi), [o], JSON.stringify(doi));
    }
    assert.deepEqual((await qt('GET', 'cai-dat')).than.caiDat, cu);
    // Đổi cùng lúc giờ chốt và khung giao thì xét theo giá trị mới của cả hai
    assert.equal((await qt('PATCH', 'cai-dat', { chotDon: '11:30', meGiao: [{ id: 'me-1', tu: '12:00', den: '12:45' }] })).ma, 200);
    assert.equal((await qt('PATCH', 'cai-dat', { chotDon: cu.chotDon, meGiao: cu.meGiao })).ma, 200);
  });

  test('bỏ khung giờ đầu rồi thêm khung mới thì không bị báo trùng mã, mỗi buổi đánh số riêng', async () => {
    const { than: { caiDat: cu } } = await qt('GET', 'cai-dat');
    for (const [khoa, dau, moi] of [['meGiao', 'me', { tu: '13:00', den: '13:30' }], ['meGiaoToi', 'toi', { tu: '18:00', den: '18:30' }]]) {
      const r = await qt('PATCH', 'cai-dat', { [khoa]: [cu[khoa][1], moi] });
      assert.equal(r.ma, 200);
      assert.deepEqual(r.than.caiDat[khoa].map((m) => m.id), [`${dau}-2`, `${dau}-3`]);
      // Mã của buổi kia gửi nhầm sang thì được đánh lại, không để hai buổi dùng chung một mã
      const nham = await qt('PATCH', 'cai-dat', { [khoa]: [{ ...moi, id: dau === 'me' ? 'toi-1' : 'me-1' }] });
      assert.match(nham.than.caiDat[khoa][0].id, new RegExp(`^${dau}-\\d+$`));
      await qt('PATCH', 'cai-dat', { [khoa]: cu[khoa] });
    }
  });

  test('khoá lạ trong cài đặt bị bỏ qua, không ghi vào cơ sở dữ liệu', async () => {
    await qt('PATCH', 'cai-dat', JSON.parse('{"__proto__": 1, "constructor": 1, "matKhau": "x", "loiNhan": "Mai có phở"}'));
    const { than: { caiDat } } = await qt('GET', 'cai-dat');
    assert.equal(caiDat.loiNhan, 'Mai có phở');
    assert.deepEqual(q.may.db().prepare("SELECT khoa FROM cai_dat WHERE khoa IN ('__proto__', 'constructor', 'matKhau')").all(), []);
  });

  // ---------- Hình ----------
  test('tệp giả làm hình bị chặn, hình thật tải lên xem được', async () => {
    const gui = (than, loai) => q.quanTri.goi('POST', '/api/qt/anh-mon', than, { 'content-type': loai });
    for (const [than, loai] of [['<svg onload=alert(1)>', 'image/svg+xml'], ['<script>alert(1)</script>', 'image/png'], ['GIF89a......', 'image/gif'], ['RIFF1234WAVE', 'image/webp'], ['\x89PNG', 'image/png'], [Buffer.alloc(0), 'image/png'], ['MZ\x90', 'image/jpeg']]) assert.equal((await gui(than, loai)).ma, 415, String(than).slice(0, 12));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const { ma, than } = await gui(png, 'text/html');
    assert.equal(ma, 201);
    assert.match(than.anh, /^tai-len\/[0-9a-f]{18}\.png$/);
    const hinh = await fetch(`${q.U}/${than.anh.replace('tai-len', 'anh-mon')}`);
    assert.equal(hinh.status, 200);
    assert.equal(hinh.headers.get('content-type'), 'image/png');
    assert.equal(hinh.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(Buffer.from(await hinh.arrayBuffer()), png);
    assert.equal((await qt('PATCH', 'mon/thit-kho', { anh: than.anh })).than.mon.anh, than.anh);
  });

  // ---------- CSV ----------
  test('chữ của khách trong tệp CSV không chạy được như công thức Excel', async () => {
    const doc = ['=1+1', '+84', '-2+3', '@SUM(A1)', '=HYPERLINK("http://xau.example","x")', 'có "nháy", phẩy'];
    for (const ghiChu of doc) assert.equal((await (await khachMoi()).dat({ ten: ghiChu.slice(0, 40), ghiChu })).ma, 201);
    const { ma, than, dau } = await qt('GET', `don.csv?tu=${THU_HAI}&den=${THU_HAI}`);
    assert.equal(ma, 200);
    assert.match(dau.get('content-type'), /text\/csv/);
    assert.match(dau.get('content-disposition'), /attachment; filename="don-com-[\d-]+den-[\d-]+\.csv"/);
    const o = docCsv(than).flat();
    assert.ok(o.length > 100);
    for (const x of o) assert.doesNotMatch(x, /^[=+\-@\t\r]/, x);
    assert.ok(docCsv(than).every((d) => d.length === 18));
    assert.ok(than.includes(`"'=1+1"`));
    assert.ok(than.includes('"có ""nháy"", phẩy"'));
  });

  test('CSV đơn hàng có đủ số dòng và cộng ra đúng tổng tiền, đơn huỷ có trong tệp nhưng không vào dòng Cộng', async () => {
    for (let i = 0; i < 2; i++) assert.equal((await (await khachMoi()).dat({ ca: 'toi' })).ma, 201);
    const [xong, huy] = [(await (await khachMoi()).dat()).than.don, (await (await khachMoi()).dat()).than.don];
    await giaoXong(q.bep, q.ship, xong.id);
    await q.bep.chuyen(huy.id, 'moi', 'huy', { lyDo: 'thử' });
    for (const [ca, ten] of [['', ''], ['trua', 'trưa'], ['toi', 'tối']]) {
      const { than } = await qt('GET', `don.csv?tu=${THU_HAI}&den=${THU_HAI}&ca=${ca}`);
      const [dau, ...dong] = docCsv(than);
      const cong = dong.pop();
      const kq = (await qt('GET', `don?tu=${THU_HAI}&den=${THU_HAI}&ca=${ca}`)).than;
      assert.deepEqual([cong[0], ...['Tổng', 'Đã thu'].map((c) => Number(cong[dau.indexOf(c)]))], ['Cộng', kq.tongTien, kq.daThu]);
      assert.equal(dong.reduce((t, d) => t + Number(d[dau.indexOf('Đã thu')]), 0), kq.daThu, 'cộng tay cột Đã thu ra đúng doanh thu');
      const ds = q.may.db().prepare("SELECT COUNT(*) AS n, SUM(tong) AS t FROM don WHERE ngay = ?1 AND (?2 = '' OR ca = ?2)").get(THU_HAI, ca);
      assert.ok(ds.n > 0);
      assert.equal(dong.length, ds.n);
      assert.equal(dong.reduce((t, d) => t + Number(d[dau.indexOf('Tổng')]), 0), ds.t);
      if (ca) assert.ok(dong.every((d) => d[dau.indexOf('Buổi')] === ten));
    }
  });

  // ---------- Tìm đơn ----------
  test('tìm đơn theo tên không dấu, số điện thoại, số phiếu; "phòng 2" không khớp mọi số điện thoại', async () => {
    const ai = await khachMoi();
    const { than: { don } } = await ai.dat({ ten: 'Đặng Thuỳ Ngân', sdt: '0333222111', diemId: 'ktx-2', phong: '215' });
    const tim = async (chu) => (await qt('GET', `don?tu=${THU_HAI}&den=${THU_HAI}&tim=${encodeURIComponent(chu)}`)).than.don.map((d) => d.id);
    for (const chu of ['dang thuy', 'NGÂN', '0333 222 111', '+84333222111', '333222', 'phòng 215', `${don.so}`]) assert.ok((await tim(chu)).includes(don.id), chu);
    assert.deepEqual(await tim('phòng 2'), [don.id]);
    assert.deepEqual(await tim('khong co ai ten nay 9'), []);
    assert.equal((await tim('%')).length, (await tim('')).length, 'dấu % không phải ký tự đại diện');
  });

  test('phân trang, lọc trạng thái và lọc buổi', async () => {
    const xem = async (them = '') => (await qt('GET', `don?tu=${THU_HAI}&den=${THU_HAI}${them}`)).than;
    const a = await xem();
    assert.equal(a.trang, 1);
    assert.equal(a.soTrang, Math.ceil(a.tong / 50));
    const cuoi = await xem('&trang=99');
    assert.deepEqual([cuoi.trang, cuoi.don.length > 0], [cuoi.soTrang, true], 'quá trang cuối thì đứng ở trang cuối, không hiện danh sách trống');
    const xong = await xem('&trangThai=xong');
    assert.ok(xong.don.length && xong.don.every((d) => d.trangThai === 'xong'));
    const [trua, toi] = [await xem('&ca=trua'), await xem('&ca=toi')];
    assert.ok(toi.don.length && toi.don.every((d) => d.ca === 'toi') && trua.don.every((d) => d.ca === 'trua'));
    assert.equal(trua.tong + toi.tong, a.tong);
    assert.equal(a.don[0].ca, 'toi', 'buổi muộn nhất đứng đầu danh sách');
    for (const loc of ['trangThai=constructor', 'ca=sang', 'ca=TOI']) assert.equal((await qt('GET', `don?${loc}`)).ma, 400, loc);
    assert.equal((await qt('GET', 'don?tu=2026-12-30&den=2026-12-01')).ma, 400);
  });

  test('nhật ký ghi ai làm gì, không có mật khẩu', async () => {
    await qt('POST', `tai-khoan/${q.an.id}/mat-khau`);
    const { than } = await qt('GET', 'nhat-ky');
    assert.deepEqual([than.nhatKy[0].viec, than.nhatKy[0].chiTiet, than.nhatKy[0].ten], ['Đặt lại mật khẩu', q.an.email, 'Quản trị']);
    assert.ok(!JSON.stringify(than).includes('kx-'));
    assert.ok(than.tong > 20);
  });

  test('luôn còn ít nhất một nơi giao để khách chọn', async () => {
    const { than: { diem } } = await q.quanTri.goi('GET', '/api/qt/diem');
    const [giu, ...khac] = diem.filter((d) => d.dangDung);
    for (const d of khac) assert.equal((await q.quanTri.goi('PATCH', `/api/qt/diem/${d.id}`, { dangDung: false })).ma, 200);
    assert.equal((await q.quanTri.goi('PATCH', `/api/qt/diem/${giu.id}`, { dangDung: false })).ma, 409);
    assert.equal((await q.quanTri.goi('DELETE', `/api/qt/diem/${giu.id}`)).ma, 409);
    for (const d of khac) await q.quanTri.goi('PATCH', `/api/qt/diem/${d.id}`, { dangDung: true });
  });

  test('nhật ký cài đặt ghi rõ đổi từ bao nhiêu thành bao nhiêu, lưu lại y như cũ thì không ghi', async () => {
    const moiNhat = async () => (await q.quanTri.goi('GET', '/api/qt/nhat-ky')).than.nhatKy[0];
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { donToiDa: 7 });
    const a = await moiNhat();
    assert.match(a.chiTiet, /số đơn mỗi người: \d+ thành 7/);
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { donToiDa: 7 });
    assert.equal((await moiNhat()).id, a.id);
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { chotDonToi: '15:45', phi: { sanh: 4000, phong: 8000 } });
    const { chiTiet } = await moiNhat();
    assert.match(chiTiet, /giờ chốt đơn buổi tối: 16:00 thành 15:45/);
    assert.match(chiTiet, /tiền ship: /);
  });
});
