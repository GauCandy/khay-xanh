// Nội dung quá dài hay hỏng, trang web khác mượn phiên, rò rỉ tệp và mật khẩu.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { TUYEN, goiTho, moQuan } from './do-nghe.mjs';

describe('an toàn', () => {
  let q;
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  test('ký tự điều khiển và chữ đảo chiều bị bỏ, chữ có dấu gõ kiểu nào cũng lưu như nhau', async () => {
    const { ma, than } = await q.ha.dat({ ten: 'Hà\u202Egnp\u0007\u200B', ghiChu: '  Ít\n\n cơm\u0000 ', });
    assert.equal(ma, 201);
    assert.equal(than.don.ten, 'Hàgnp');
    assert.equal(than.don.ghiChu, 'Ít cơm');
    const doi = await q.ha.goi('PATCH', '/api/toi', { ten: 'Nguyễn Đức'.normalize('NFD') });
    assert.equal(doi.than.toi.ten, 'Nguyễn Đức'.normalize('NFC'));
  });

  test('nội dung dài quá giới hạn được trả lời 413 chứ không bị cắt ngang', async () => {
    const r = await q.an.goi('PATCH', '/api/toi', { ten: 'x'.repeat(70 * 1024) });
    assert.equal(r.ma, 413);
    // Trình duyệt gửi hết hình rồi mới đọc câu trả lời, nên máy chủ phải nhận cho xong
    for (const mb of [4, 9]) {
      const yc = request({ host: '::1', port: q.cong, path: '/api/qt/anh-mon', method: 'POST', headers: { cookie: q.quanTri.cookie, 'content-type': 'image/png' } });
      const tl = new Promise((ok, hong) => { yc.on('response', (r) => { let s = ''; r.setEncoding('utf8').on('data', (m) => { s += m; }).on('end', () => ok([r.statusCode, s])); }).on('error', hong); });
      for (let i = 0; i < mb; i++) { await new Promise((ok, hong) => { yc.write(Buffer.alloc(1024 * 1024, 1), (e) => (e ? hong(e) : ok())); }); }
      yc.end();
      const [ma, than] = await tl;
      assert.equal(ma, 413);
      assert.match(than, /3 MB/);
    }
    assert.equal((await q.an.goi('PATCH', '/api/toi', { ten: 'Nguyễn Văn An' })).ma, 200);
  });

  test('gửi mãi không hết thì bị ngắt, máy chủ vẫn chạy', async () => {
    const yc = request({ host: '::1', port: q.cong, path: '/api/dang-nhap', method: 'POST', headers: { 'content-type': 'application/json' } });
    const xong = new Promise((ok) => { yc.on('response', ok).on('error', ok).on('close', ok); });
    const gui = setInterval(() => yc.write(Buffer.alloc(256 * 1024, 97)), 5);
    await xong;
    clearInterval(gui);
    yc.destroy();
    assert.equal((await q.khach().goi('GET', '/api/suc-khoe')).ma, 200);
  });

  test('JSON hỏng, không phải đối tượng hay sai loại nội dung đều bị trả lại', async () => {
    for (const than of ['{"ten":', 'null', '[]', '"x"', '1', '[1,2]', '['.repeat(30000)]) assert.equal((await q.an.goi('PATCH', '/api/toi', than)).ma, 400, than.slice(0, 20));
    for (const loai of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data', 'application/jsonx']) assert.equal((await q.an.goi('PATCH', '/api/toi', '{"ten":"A"}', { 'content-type': loai })).ma, 415, loai);
    assert.equal((await q.an.goi('PATCH', '/api/toi', '{"ten":"Nguyễn Văn An"}', { 'content-type': 'application/json; charset=utf-8' })).ma, 200);
  });

  test('trang web khác không mượn được phiên để gửi lệnh', async () => {
    const duong = `/api/toi`;
    const gui = (dau) => q.an.goi('PATCH', duong, { ten: 'Nguyễn Văn An' }, dau);
    for (const dau of [{ origin: 'https://xau.example' }, { origin: 'null' }, { origin: `http://[::1]:${q.cong + 1}` }, { origin: `https://xau.example/[::1]:${q.cong}` }, { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }]) {
      const r = await gui(dau);
      assert.equal(r.ma, 403, JSON.stringify(dau));
      assert.equal(r.than.ma, 'sai-nguon');
    }
    assert.equal((await gui({ origin: q.U })).ma, 200);
    for (const [cach, d] of [['POST', '/api/dang-nhap'], ['POST', '/api/dang-xuat'], ['POST', '/api/don'], ['DELETE', '/api/qt/mon/thit-kho'], ['PUT', '/api/nv/mon/thit-kho/het']]) assert.equal((await q.quanTri.goi(cach, d, {}, { origin: 'https://xau.example' })).than.ma, 'sai-nguon', d);
  });

  test('quyền bị rút trong lúc đang gửi nội dung thì lệnh không được làm', async () => {
    const { than: { taiKhoan, matKhauTam } } = await q.quanTri.goi('POST', '/api/qt/tai-khoan', { email: 'tamthoi', ten: 'Tạm', vaiTro: 'quan_tri' });
    const ai = q.khach();
    await ai.vao('tamthoi', matKhauTam);
    await ai.doiMatKhau(matKhauTam);
    const yc = request({ host: '::1', port: q.cong, path: '/api/qt/cai-dat', method: 'PATCH', headers: { 'content-type': 'application/json', cookie: ai.cookie } });
    const tl = new Promise((ok) => { yc.on('response', (r) => { r.resume(); ok(r.statusCode); }); });
    yc.write('{"loiNhan":');
    await new Promise((ok) => { setTimeout(ok, 150); });
    assert.equal((await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${taiKhoan.id}`, { khoa: true })).ma, 200);
    yc.end('"chiem quyen"}');
    assert.equal(await tl, 401);
    assert.notEqual((await q.quanTri.goi('GET', '/api/qt/cai-dat')).than.caiDat.loiNhan, 'chiem quyen');
  });

  // ---------- Rò rỉ ----------
  test('không lấy được tệp ngoài thư mục public', async () => {
    writeFileSync(join(q.duLieu, 'bi-mat.txt'), 'BIMAT');
    const LEN = ['..', '%2e%2e', '%2E%2E', '..%5c', '%2e%2e%5c', '..;', '....', '%c0%ae%c0%ae', '%252e%252e'];
    const DICH = ['server.mjs', 'package.json', 'may-chu/csdl.mjs', 'kiem-thu/do-nghe.mjs', 'du-lieu/khay-xanh.db', 'du-lieu/tai-khoan-dau.txt', '.claude/launch.json', '.gitignore'];
    const duong = ['/.git/config', '/.claude/launch.json', '/%2egitignore', '/css/%00/../../server.mjs', '/css%2f..%2f..%2fserver.mjs', '/css%5c..%5c..%5cserver.mjs', '/\\..\\server.mjs', '/C:/Windows/win.ini', '/c%3a%5cWindows%5cwin.ini', '//server/share', '/%5c%5c.%5cC%3a%5cWindows%5cwin.ini', '/du-lieu/khay-xanh.db', '/khay-xanh.db', '/anh-mon/khay-xanh.db', '/anh-mon/../khay-xanh.db', '/anh-mon/..%2fkhay-xanh.db', '/anh-mon/..%2fbi-mat.txt', '/anh-mon/%2e%2e%5ctai-khoan-dau.txt', '/anh-mon/', '/nul', '/css/con', '/aux.js', '/css/site.css::$DATA', '/js/menu.js:x', '/pc./index.html', '/./pc/', '/PC/', '/m%20/', '/_0123456789/../server.mjs', '/_0123456789/%2e%2e/server.mjs', '/%', '/%zz'];
    for (const l of LEN) for (const d of DICH) for (const g of ['/', '/css/', '/_0123456789/js/']) duong.push(`${g}${l}/${d}`, `${g}${l}/${l}/${d}`, `${g}${l}/${l}/${l}/${d}`);
    for (const d of duong) {
      const { ma, than } = await goiTho(q.may, d);
      assert.ok(ma === 404 || ma === 400, `${d} trả về ${ma}`);
      assert.ok(!/BIMAT|createServer|SQLite format|DatabaseSync|"khay-xanh"|configurations|Mật khẩu tạm/.test(than), `${d} lộ nội dung tệp`);
    }
  });

  test('địa chỉ lạ có hai gạch chéo không đẩy người mở sang trang web khác', async () => {
    for (const d of ['//xau.example/..%2fquan-tri', '//xau.example/%2e%2e/quan-tri', '/quan-tri', '/nhan-vien', '//quan-tri', '/%5cxau.example/..%2fquan-tri', '/_0123456789/quan-tri']) {
      const { ma, dau } = await goiTho(q.may, d);
      if (ma !== 301) { assert.equal(ma, 404, d); continue; }
      assert.match(dau.location, /^\/(_[0-9a-f]{10}\/)?(quan-tri|nhan-vien)\/$/, `${d} chuyển tới ${dau.location}`);
    }
    assert.equal((await goiTho(q.may, '/quan-tri?muc=don')).dau.location, '/quan-tri/?muc=don');
  });

  test('không câu trả lời nào chứa mật khẩu băm, mã phiên hay mã Google', async () => {
    const db = q.may.db();
    db.prepare("UPDATE tai_khoan SET google_id = 'ma-google-bi-mat' WHERE id = ?").run(q.an.id);
    await q.an.dat();
    const kin = db.prepare('SELECT mat_khau FROM tai_khoan WHERE mat_khau IS NOT NULL').all().flatMap((d) => [d.mat_khau, ...d.mat_khau.split('.')]);
    kin.push(...db.prepare('SELECT ma_bam FROM phien').all().map((d) => d.ma_bam), 'ma-google-bi-mat', 'mat_khau', 'ma_bam', 'google_id', 'khoa_gui');
    assert.ok(kin.length > 10);
    const than = [];
    for (const ai of [q.an, q.bep, q.quanTri]) for (const t of TUYEN.filter((x) => x.cach === 'GET')) than.push([t.mau, await ai.goi('GET', t.mau.replace(':id', '1'))]);
    than.push(['đăng nhập', await q.khach().vao(q.an.email, q.an.matKhau)], ['sửa tài khoản', await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${q.an.id}`, { ten: 'An' })], ['sửa mình', await q.an.goi('PATCH', '/api/toi', { ten: 'An' })], ['đăng ký', await q.khach().goi('POST', '/api/dang-ky', { email: 'moi@truong.edu.vn', matKhau: 'mat-khau-ro-1', ten: 'Mới', loai: 'sinh_vien', maSo: 'SV2' })]);
    for (const [ten, r] of than) {
      const chu = JSON.stringify(r.than);
      for (const k of kin) assert.ok(!chu.includes(k), `${ten} lộ ${k.slice(0, 12)}`);
      assert.ok(!chu.includes('mat-khau-ro-1'), `${ten} trả lại mật khẩu`);
    }
  });

  test('người dùng thường không thấy tài khoản ngân hàng, tài khoản người khác hay ghi chú nội bộ', async () => {
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { nganHang: { ma: 'VCB', soTaiKhoan: '0123456789', chuTaiKhoan: 'CANG TIN' } });
    for (const ai of [q.khach(), q.an]) {
      const { than } = await ai.goi('GET', '/api/khoi-dau');
      assert.ok(!JSON.stringify(than).includes('0123456789'));
      assert.deepEqual(Object.keys(than.caiDat).filter((k) => ['nganHang', 'tenMienEmail', 'suatToiDa', 'suatToiDaToi'].includes(k)), []);
    }
    const { than } = await q.an.goi('GET', '/api/don');
    assert.ok(than.don.length && than.don.every((d) => !('taiKhoan' in d)));
  });

  test('trang web gửi kèm các tiêu đề chặn mã lạ và chặn nhúng khung', async () => {
    for (const d of ['/', '/quan-tri/', '/nhan-vien/']) {
      const { dau } = await goiTho(q.may, d);
      const csp = dau['content-security-policy'];
      assert.match(csp, /script-src 'self' https:\/\/accounts\.google\.com\/gsi\/client https:\/\/static\.cloudflareinsights\.com;/);
      assert.doesNotMatch(csp.split('style-src')[0], /unsafe/);
      assert.match(csp, /frame-ancestors 'none'/);
      assert.equal(dau['x-content-type-options'], 'nosniff');
    }
    assert.equal((await goiTho(q.may, '/api/khoi-dau')).dau['cache-control'], 'no-store');
  });

  test('cookie phiên khoá với JavaScript và chỉ đi qua https khi trang chạy https', async () => {
    const vao = async (dau) => (await q.khach().goi('POST', '/api/dang-nhap', { email: q.an.email, matKhau: q.an.matKhau }, dau)).dau.getSetCookie()[0];
    assert.match(await vao({}), /; HttpOnly; SameSite=Lax; Max-Age=2592000$/);
    assert.match(await vao({ 'x-forwarded-proto': 'https' }), /; Secure$/);
  });
});
