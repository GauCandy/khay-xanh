// server.mjs: khởi động, tắt, cổng bận, trả tệp tĩnh, mã bản, sao lưu, chạy lại trên dữ liệu có sẵn.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, describe, test } from 'node:test';
import { promisify } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { GOC, batTienTrinh, goiTho, moMay, moQuan, ngu, taoNguoi, thuMucTam, xoaThuMuc } from './do-nghe.mjs';

const chayLenh = promisify(execFile);
const luu = (duLieu) => readdirSync(join(duLieu, 'sao-luu')).filter((f) => f.endsWith('.db')).sort();
const demDon = (tep) => { const db = new DatabaseSync(tep, { readOnly: true }); try { return db.prepare('SELECT COUNT(*) AS n FROM don').get().n; } finally { db.close(); } };

describe('trả trang và tệp tĩnh', () => {
  // Một trang web nhỏ dựng riêng, để đổi tệp mà không đụng tới thư mục public thật
  const goc = thuMucTam();
  const pub = (...p) => join(goc, 'public', ...p);
  const LON = Buffer.alloc(24 * 1024 * 1024, 'Khay Xanh ');
  let may;
  before(async () => {
    for (const t of ['js', 'css', 'img/lon', 'quan-tri', 'pc', 'dien-thoai']) mkdirSync(pub(t), { recursive: true });
    cpSync(join(GOC, 'server.mjs'), join(goc, 'server.mjs'));
    cpSync(join(GOC, 'may-chu'), join(goc, 'may-chu'), { recursive: true });
    cpSync(join(GOC, 'public/js/chung/do-uong.js'), pub('js/chung/do-uong.js')); // máy chủ dùng chung tệp này với trang khách
    writeFileSync(join(goc, 'package.json'), '{"type":"module"}');
    writeFileSync(pub('index.html'), '<!doctype html><link rel="stylesheet" href="css/a.css"><link href="/css/a.css"><script type="module" src="js/a.js"></script><a href="nguon.html">x</a><img src="img/a.svg">');
    writeFileSync(pub('quan-tri/index.html'), '<!doctype html><script type="module" src="/js/a.js"></script>');
    writeFileSync(pub('pc/index.html'), 'cu');
    writeFileSync(pub('dien-thoai/index.html'), '<!doctype html><title>dt</title><link rel="stylesheet" href="css/a.css">');
    writeFileSync(pub('js/a.js'), `export const a = '${'x'.repeat(5000)}';`);
    writeFileSync(pub('css/a.css'), 'body { color: green }');
    writeFileSync(pub('img/a.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    writeFileSync(pub('img/lon/a.png'), LON);
    writeFileSync(pub('khong-thay.html'), '<!doctype html><link rel="stylesheet" href="/css/a.css"><h1>Không có trang này</h1>');
    writeFileSync(pub('.bi-mat'), 'x');
    may = await moMay({ goc });
  });
  after(async () => { await may.dong(); xoaThuMuc(goc); });
  const maTrong = async (d = '/') => /\/_([0-9a-f]{10})\//.exec((await goiTho(may, d)).than)?.[1];

  test('trang gọi css, js và ảnh qua mã bản, địa chỉ khác giữ nguyên', async () => {
    const { ma, dau, than } = await goiTho(may, '/');
    const v = await maTrong();
    assert.equal(ma, 200);
    assert.equal(dau['cache-control'], 'no-cache');
    assert.equal(than, `<!doctype html><link rel="stylesheet" href="/_${v}/css/a.css"><link href="/_${v}/css/a.css"><script type="module" src="/_${v}/js/a.js"></script><a href="nguon.html">x</a><img src="/_${v}/img/a.svg">`);
    assert.equal(await maTrong('/quan-tri/'), v);
    const js = await goiTho(may, `/_${v}/js/a.js`);
    assert.equal(js.ma, 200);
    assert.equal(js.dau['content-type'], 'text/javascript; charset=utf-8');
    assert.match(js.dau['cache-control'], /immutable/);
  });

  test('cùng địa chỉ "/", điện thoại nhận trang riêng, máy tính và máy tính bảng thì không; trình duyệt chọn lại được bằng cookie', async () => {
    const laDt = async (headers, d = '/') => { const r = await fetch(may.U + d, { headers }); const than = await r.text(); assert.match(r.headers.get('vary') ?? '', /Cookie.*User-Agent/); assert.match(than, /href="\/_[0-9a-f]{10}\/css\/a\.css"/); return than.includes('<title>dt</title>'); };
    const UA = {
      android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
      iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
      ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
      bang: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
      windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    };
    for (const [ten, dt] of [['android', true], ['iphone', true], ['ipad', false], ['bang', false], ['windows', false]]) assert.equal(await laDt({ 'user-agent': UA[ten] }), dt, ten);
    assert.equal(await laDt({ 'user-agent': UA.android }, '/index.html'), true);
    assert.equal(await laDt({ 'user-agent': UA.windows, cookie: 'phien=abc; man=dt' }), true);
    assert.equal(await laDt({ 'user-agent': UA.iphone, cookie: 'man=mt' }), false);
    assert.equal(await laDt({ 'user-agent': UA.windows, cookie: 'xman=dt; man=la' }), false);
    assert.equal((await (await fetch(`${may.U}/dien-thoai/`, { headers: { 'user-agent': UA.windows } })).text()).includes('<title>dt</title>'), true);
  });
  test('mã bản cũ hay mã bịa vẫn lấy được tệp nhưng không ai được giữ lâu', async () => {
    const { ma, dau } = await goiTho(may, '/_0000000000/js/a.js');
    assert.equal(ma, 200);
    assert.equal(dau['cache-control'], 'private, no-cache');
    assert.match((await goiTho(may, '/img/a.svg')).dau['cache-control'], /max-age=3600/);
  });

  test('sửa một tệp css thì mã bản đổi trong vòng vài giây, không cần chạy lại máy chủ', async () => {
    const cu = await maTrong();
    writeFileSync(pub('css/a.css'), 'body { color: darkgreen }');
    await ngu(2100);
    const moi = await maTrong();
    assert.notEqual(moi, cu);
    assert.match((await goiTho(may, `/_${moi}/css/a.css`)).than, /darkgreen/);
  });

  test('đã có đúng bản thì chỉ nhận 304, kể cả khi Cloudflare đổi mã thành dạng yếu', async () => {
    for (const d of ['/', '/js/a.js', '/img/a.svg', '/img/lon/a.png']) {
      const { dau: { etag } } = await goiTho(may, d);
      for (const e of [etag, `W/${etag}`, `"khac", ${etag}`]) {
        const r = await goiTho(may, d, { headers: { 'if-none-match': e } });
        assert.deepEqual([r.ma, r.tho.length, r.dau.etag], [304, 0, etag], `${d} ${e}`);
      }
      assert.equal((await goiTho(may, d, { headers: { 'if-none-match': '"khac"' } })).ma, 200, d);
    }
  });

  test('HEAD trả đúng độ dài, không kèm nội dung; cách gọi khác bị từ chối', async () => {
    for (const d of ['/', '/js/a.js', '/img/lon/a.png', '/quan-tri/']) for (const nen of ['identity', 'gzip']) {
      const headers = { 'accept-encoding': nen };
      const [g, h] = [await goiTho(may, d, { headers }), await goiTho(may, d, { method: 'HEAD', headers })];
      assert.deepEqual([h.ma, h.tho.length, h.dau['content-length'], h.dau.etag, h.dau['content-encoding']], [200, 0, String(g.tho.length), g.dau.etag, g.dau['content-encoding']], `${d} ${nen}`);
    }
    assert.equal((await goiTho(may, '/khong-co', { method: 'HEAD' })).ma, 404);
    const post = await goiTho(may, '/', { method: 'POST' });
    assert.deepEqual([post.ma, post.dau.allow], [405, 'GET, HEAD']);
  });

  test('gõ sai địa chỉ thì ra một trang có lối về, tệp thiếu thì chỉ có dòng chữ', async () => {
    const lac = await goiTho(may, '/khong/co', { headers: { accept: 'text/html,*/*;q=0.8' } });
    assert.deepEqual([lac.ma, lac.dau['content-type'], lac.than.includes(`/_${await maTrong()}/css/a.css`)], [404, 'text/html; charset=utf-8', true]);
    const tep = await goiTho(may, '/js/khong-co.js', { headers: { accept: '*/*' } });
    assert.deepEqual([tep.ma, tep.dau['content-type']], [404, 'text/plain; charset=utf-8']);
  });

  test('css và js được nén, giải nén ra đúng tệp gốc', async () => {
    const r = await goiTho(may, '/js/a.js', { headers: { 'accept-encoding': 'gzip, br' } });
    assert.equal(r.dau['content-encoding'], 'gzip');
    assert.equal(r.dau.vary, 'Accept-Encoding');
    assert.ok(r.tho.length < 1000);
    assert.deepEqual(gunzipSync(r.tho), readFileSync(pub('js/a.js')));
  });

  test('tệp lớn tải về nguyên vẹn, nhiều người tải cùng lúc', async () => {
    for (const r of await Promise.all(Array.from({ length: 4 }, () => goiTho(may, '/img/lon/a.png')))) assert.ok(r.tho.equals(LON));
  });

  test('người tải bỏ đi giữa chừng thì tệp được đóng lại', async () => {
    for (let i = 0; i < 6; i++) await new Promise((xong) => {
      const yc = request({ host: '::1', port: may.cong, path: '/img/lon/a.png', agent: false }, (tl) => tl.once('data', () => { yc.destroy(); xong(); }));
      yc.on('error', () => {}).end();
    });
    await ngu(300);
    // Windows không cho đổi tên thư mục khi còn tệp bên trong đang mở
    renameSync(pub('img/lon'), pub('img/lon2'));
    renameSync(pub('img/lon2'), pub('img/lon'));
    assert.equal((await goiTho(may, '/')).ma, 200);
  });

  test('thiếu dấu gạch cuối thì chuyển hướng, tệp ẩn và giao diện cũ thì không mở', async () => {
    const r = await goiTho(may, '/quan-tri');
    assert.deepEqual([r.ma, r.dau.location], [301, '/quan-tri/']);
    for (const d of ['/.bi-mat', '/pc/', '/PC', '/pc./', '/m/', '/khong-co', '/js/', '/img/lon/']) assert.equal((await goiTho(may, d)).ma, 404, d);
    const cu = await moMay({ goc, env: { BAN_CU: '1' } });
    assert.equal((await goiTho(cu, '/pc/')).than, 'cu');
    await cu.dong();
  });
});

describe('khởi động và tắt', () => {
  test('lần đầu tạo dữ liệu và tài khoản quản trị; chạy lại thì giữ nguyên đơn, phiên và mật khẩu', async (t) => {
    const q = await moQuan();
    t.after(() => xoaThuMuc(q.duLieu));
    const tepMk = readFileSync(join(q.duLieu, 'tai-khoan-dau.txt'), 'utf8');
    assert.match(tepMk, /Tên đăng nhập: quantri/);
    assert.ok(!q.may.nhatKy().includes(/tạm:\s+(\S+)/.exec(tepMk)[1]), 'mật khẩu không in ra cửa sổ lệnh');
    const { than: { don } } = await q.an.dat();
    await q.quanTri.goi('PATCH', '/api/qt/mon/tra-da', { gia: 4000 });
    assert.equal(await q.may.tat(), 0);
    assert.ok(!existsSync(join(q.duLieu, 'khay-xanh.db-wal')), 'tắt êm thì nhật ký ghi trước đã dồn hết vào tệp chính');
    const lai = await moMay({ duLieu: q.duLieu });
    q.an.may = lai;
    q.quanTri.may = lai;
    assert.deepEqual((await q.an.goi('GET', `/api/don/${don.id}`)).than.don, don, 'vẫn đăng nhập, đơn vẫn còn');
    const { than } = await q.quanTri.goi('GET', '/api/qt/thuc-don');
    assert.equal(than.mon.find((m) => m.id === 'tra-da').gia, 4000, 'thực đơn đã sửa không bị ghi đè');
    assert.equal(than.mon.length, 33);
    assert.ok(!lai.nhatKy().includes('Đã tạo tài khoản'));
    assert.equal(await lai.tat('SIGINT'), 0);
  });

  test('tắt lúc đang có người đăng nhập thì làm nốt cho người đó rồi mới tắt', async (t) => {
    const may = await moMay();
    t.after(() => xoaThuMuc(may.duLieu));
    const an = await taoNguoi(may, 'an@truong.edu.vn');
    const vao = Promise.all(Array.from({ length: 6 }, () => may.khach().vao(an.email, an.matKhau)));
    await ngu(40);
    const luc = Date.now();
    const ma = await may.tat();
    assert.deepEqual((await vao).map((r) => r.ma), Array(6).fill(200));
    assert.equal(ma, 0);
    assert.ok(Date.now() - luc < 2900, 'không phải chờ hết giờ');
  });

  test('có người giữ kết nối mãi thì sau ba giây vẫn tắt', async (t) => {
    const may = await moMay();
    t.after(() => xoaThuMuc(may.duLieu));
    const yc = request({ host: '::1', port: may.cong, path: '/api/dang-nhap', method: 'POST', headers: { 'content-type': 'application/json' } });
    yc.on('error', () => {});
    yc.write('{');
    await ngu(100);
    const luc = Date.now();
    assert.equal(await may.tat(), 0);
    assert.ok(Date.now() - luc < 4500);
  });

  test('máy bị tắt đột ngột thì đơn đã báo thành công vẫn còn đủ', async (t) => {
    const q = await moQuan();
    t.after(() => xoaThuMuc(q.duLieu));
    const ds = await Promise.all([q.an, q.ha].flatMap((ai) => [ai.dat(), ai.dat(), ai.dat()]));
    q.may.tt.con.kill('SIGKILL');
    await q.may.tt.thoat;
    const lai = await moMay({ duLieu: q.duLieu });
    assert.deepEqual(lai.db().prepare('SELECT id FROM don ORDER BY id').all().map((d) => d.id), ds.map((r) => r.than.don.id).sort((a, b) => a - b));
    assert.equal(lai.db().prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    await lai.tat();
  });

  test('cổng đang bận thì báo dễ hiểu rồi thoát, máy đang chạy không bị ảnh hưởng', async (t) => {
    const may = await moMay();
    const duLieu = thuMucTam();
    t.after(async () => { await may.dong(); xoaThuMuc(duLieu); });
    const hai = batTienTrinh({ duLieu, cong: may.cong });
    assert.equal(await hai.thoat, 1);
    assert.match(hai.nhatKy, new RegExp(`Cổng ${may.cong} đang bị dùng[^]*PORT.*${may.cong + 1}`));
    assert.equal((await may.khach().goi('GET', '/api/suc-khoe')).ma, 200);
  });

  test('giờ giả viết sai thì báo ngay chứ không chạy với giờ lạ', async (t) => {
    const duLieu = thuMucTam();
    t.after(() => xoaThuMuc(duLieu));
    const tt = batTienTrinh({ duLieu, cong: 3199, gio: 'mai' });
    assert.equal(await tt.thoat, 1);
    assert.match(tt.nhatKy, /GIO_GIA phải có dạng/);
  });
});

describe('sao lưu', () => {
  test('tự sao lưu lúc bật máy; bản lưu mở được và đủ đơn; bật lại trong ngày thì không chép thêm', async (t) => {
    const q = await moQuan();
    t.after(() => xoaThuMuc(q.duLieu));
    await q.an.dat();
    for (let i = 0; i < 80 && !luu(q.duLieu).length; i++) await ngu(100);
    const [ban] = luu(q.duLieu);
    assert.match(ban, new RegExp(`^khay-xanh-${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)}-`));
    assert.equal(demDon(join(q.duLieu, 'sao-luu', ban)), 1);
    assert.equal((await q.quanTri.goi('GET', '/api/qt/tong-quan')).than.saoLuu, ban);
    // Bấm sao lưu nhiều lần liền vẫn ra bản tốt
    const kq = await Promise.all(Array.from({ length: 5 }, () => q.quanTri.goi('POST', '/api/qt/sao-luu')));
    assert.deepEqual(kq.map((r) => r.ma), Array(5).fill(200));
    for (const r of kq) assert.equal(demDon(join(q.duLieu, 'sao-luu', r.than.ten)), 1);
    // Ai đó xoá mất thư mục sao lưu thì trang quản trị vẫn mở được và lần sau tự tạo lại
    rmSync(join(q.duLieu, 'sao-luu'), { recursive: true, force: true });
    assert.equal((await q.quanTri.goi('GET', '/api/qt/tong-quan')).than.saoLuu, '');
    assert.equal((await q.quanTri.goi('POST', '/api/qt/sao-luu')).ma, 200);
    await q.may.tat();
    const truoc = luu(q.duLieu);
    const lai = await moMay({ duLieu: q.duLieu });
    try {
      await ngu(5600);
      assert.deepEqual(luu(q.duLieu), truoc);
    } finally { await lai.tat(); }
  });

  test('bấm sao lưu nhiều lần trong ngày không đẩy mất bản của các ngày trước; bản cũ quá thì được dọn', async (t) => {
    const q = await moQuan();
    t.after(() => q.dong());
    const cho = join(q.duLieu, 'sao-luu');
    const NGAY = Array.from({ length: 20 }, (_, i) => `khay-xanh-2026-11-${String(i + 1).padStart(2, '0')}-08-00-00.db`);
    for (const f of [...NGAY, ...Array.from({ length: 14 }, (_, i) => `khay-xanh-2026-11-20-09-${String(i).padStart(2, '0')}-00.db`)]) writeFileSync(join(cho, f), '');
    writeFileSync(join(cho, 'ghi-chu-cua-toi.txt'), 'x');
    const { than } = await q.quanTri.goi('POST', '/api/qt/sao-luu');
    const con = luu(q.duLieu);
    assert.ok(con.includes(than.ten));
    assert.deepEqual([...new Set(con.map((f) => f.slice(10, 20)))].slice(0, -1), NGAY.slice(-13).map((f) => f.slice(10, 20)), 'còn đủ 13 ngày trước và hôm nay');
    assert.equal(con.filter((f) => f.startsWith('khay-xanh-2026-11-20')).length, 13);
    assert.ok(existsSync(join(cho, 'ghi-chu-cua-toi.txt')), 'không xoá nhầm tệp khác');
  });
});

describe('dữ liệu mẫu cho người kiểm thử', () => {
  test('tạo được khi máy chủ đang chạy, sổ sách khớp, chạy lần hai không thêm gì, làm lại thì sao lưu trước', async (t) => {
    const may = await moMay({ mauThu: false, gio: '2027-01-11T09:00' });
    t.after(() => may.dong());
    assert.deepEqual((await may.khach().goi('GET', '/api/khoi-dau')).than.cacBuoi.map((b) => b.ma), ['2027-01-11-trua', '2027-01-11-toi']);
    const mau = (...them) => chayLenh(process.execPath, ['may-chu/mau-thu.mjs', ...them], { cwd: GOC, env: { ...process.env, DU_LIEU: may.duLieu, GIO_GIA: '2027-01-11T09:00' } });
    await mau();
    const dem = () => may.db().prepare('SELECT COUNT(*) AS n FROM don').get().n;
    const n = dem();
    assert.ok(n > 100);
    const mk = /^quantri\s+(\S+)/m.exec(readFileSync(join(may.duLieu, 'tai-khoan-thu.txt'), 'utf8'))[1];
    const quanTri = may.khach();
    assert.equal((await quanTri.vao('quantri', mk)).ma, 200);
    const { than } = await quanTri.goi('GET', '/api/qt/doanh-thu?tu=2026-11-30&den=2027-01-11&nhom=tuan');
    assert.equal(than.doiChieu.khop, true);
    assert.ok(than.tong.thuTrua > 0 && than.tong.thuToi > 0 && than.tong.chi > 0);
    assert.match((await mau()).stdout, /không thêm gì/);
    assert.equal(dem(), n);
    await mau('--lam-lai');
    assert.equal(luu(may.duLieu).length >= 1, true);
    assert.equal(dem(), n, 'cùng một hạt thì ra cùng bộ đơn');
    assert.equal((await quanTri.goi('GET', '/api/toi')).than.toi, null, 'phiên cũ mất theo dữ liệu cũ');
    // Mốc giờ của từng đơn mẫu phải đi tới, không thì tester tưởng web ghi sai giờ
    const lui = may.db().prepare('SELECT COUNT(*) AS n FROM don_su_kien a JOIN don_su_kien b ON b.don_id = a.don_id AND b.id > a.id AND b.luc < a.luc').get().n;
    assert.equal(lui, 0, `${lui} mốc giờ đứng trước mốc liền trước nó`);
  });

  test('--them-toi thêm đơn buổi tối vào dữ liệu mẫu chỉ có buổi trưa, không đụng gì khác, chạy lần hai không thêm nữa', async (t) => {
    const duLieu = thuMucTam();
    t.after(() => xoaThuMuc(duLieu));
    const mau = (...them) => chayLenh(process.execPath, ['may-chu/mau-thu.mjs', ...them], { cwd: GOC, env: { ...process.env, DU_LIEU: duLieu, GIO_GIA: '2027-01-11T09:00' } });
    const mo = (viec) => { const db = new DatabaseSync(join(duLieu, 'khay-xanh.db')); try { return viec(db); } finally { db.close(); } };
    const trua = () => mo((db) => [db.prepare("SELECT * FROM don WHERE ca = 'trua' ORDER BY id").all(), db.prepare("SELECT * FROM nop_tien WHERE ca = 'trua' ORDER BY ngay, nguoi_id").all(), db.prepare("SELECT * FROM lich_mon WHERE ca = 'trua' ORDER BY ngay, mon_id").all(), db.prepare('SELECT id, email, mat_khau FROM tai_khoan ORDER BY id').all()]);
    const soToi = () => mo((db) => db.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT ngay) AS ngay FROM don WHERE ca = 'toi'").get());
    assert.match((await mau('--them-toi')).stdout, /không thêm gì/, 'không phải dữ liệu mẫu thì thôi');
    await mau();
    // Như dữ liệu mẫu tạo từ hồi web chỉ bán buổi trưa
    mo((db) => db.exec("PRAGMA foreign_keys = ON; DELETE FROM don WHERE ca = 'toi'; DELETE FROM nop_tien WHERE ca = 'toi'; DELETE FROM khoan_chi WHERE noi_dung LIKE '%tối%'; DELETE FROM lich_mon WHERE ca = 'toi' OR (ngay = '2027-01-11' AND mon_id = 'ga-ran')"));
    const cu = trua();
    const mk = readFileSync(join(duLieu, 'tai-khoan-thu.txt'), 'utf8');
    assert.match((await mau('--them-toi')).stdout, /Đã thêm \d+ đơn mẫu buổi tối/);
    assert.deepEqual(trua(), cu);
    assert.equal(readFileSync(join(duLieu, 'tai-khoan-thu.txt'), 'utf8'), mk, 'mật khẩu đã phát cho tester không đổi');
    assert.equal(luu(duLieu).length, 1, 'có sao lưu trước khi thêm');
    const toi = soToi();
    assert.ok(toi.n > 80 && toi.ngay > 25, JSON.stringify(toi));
    assert.match((await mau('--them-toi')).stdout, /không thêm gì/);
    assert.deepEqual(soToi(), toi);
  });
});
