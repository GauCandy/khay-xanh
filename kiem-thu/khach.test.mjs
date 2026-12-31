// Khách đặt không cần tài khoản: chỉ nhập email, đặt được cơm, nhận hóa đơn qua email. Hộp thư gửi là một máy chủ SMTP giả ngay trong bài thử.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { TRUA, khay, moQuan, ngu } from './do-nghe.mjs';

const HOP_THU = { email: 'cangtin@gmail.com', matKhau: 'abcdefghijklmnop' };
/** Máy chủ thư giả: giữ lại từng thư đã nhận, và từ chối đúng bước mà bài thử muốn. */
function moHopThu() {
  const h = { thu: [], loi: '', lanVao: 0 };
  h.may = createServer((o) => {
    o.setEncoding('latin1');
    let dem = '';
    let dang = null;
    let noiDung = false;
    o.on('error', () => {});
    o.write('220 thu gia\r\n');
    o.on('data', (x) => {
      dem += x;
      for (;;) {
        if (noiDung) {
          const het = dem.indexOf('\r\n.\r\n');
          if (het < 0) return;
          h.thu.push({ ...dang, tho: dem.slice(0, het).replace(/^\.\./gm, '.') });
          dem = dem.slice(het + 5);
          noiDung = false;
          o.write('250 da nhan\r\n');
          continue;
        }
        const i = dem.indexOf('\r\n');
        if (i < 0) return;
        const lenh = dem.slice(0, i);
        dem = dem.slice(i + 2);
        if (lenh.startsWith('EHLO')) o.write('250-thu gia\r\n250-AUTH PLAIN LOGIN\r\n250 SIZE 35882577\r\n');
        else if (lenh.startsWith('AUTH PLAIN ')) {
          h.lanVao += 1;
          const [, email, mk] = Buffer.from(lenh.slice(11), 'base64').toString('utf8').split('\0');
          o.write(email === HOP_THU.email && mk === HOP_THU.matKhau ? '235 duoc\r\n' : '535 sai mat khau\r\n');
        } else if (lenh.startsWith('MAIL FROM:')) { dang = { tu: lenh.slice(10) }; o.write('250 duoc\r\n'); } else if (lenh.startsWith('RCPT TO:')) {
          dang.den = lenh.slice(8).replace(/[<>]/g, '');
          o.write(h.loi === 'nguoi-nhan' ? '550 khong co hop thu\r\n' : h.loi === 'tam' ? '451 thu lai sau\r\n' : '250 duoc\r\n');
        } else if (lenh === 'DATA') { noiDung = true; o.write('354 gui di\r\n'); } else { o.write('221 tam biet\r\n'); o.end(); }
      }
    });
  });
  return new Promise((xong) => { h.may.listen(0, '127.0.0.1', () => { h.cong = h.may.address().port; xong(h); }); });
}
/** Mở thư ra đọc: tiêu đề và hai phần nội dung. */
function docThu({ tho }) {
  const [dau, ...than] = tho.split('\r\n\r\n');
  const giai = (s) => s.replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, b) => Buffer.from(b, 'base64').toString('utf8'));
  const phan = than.join('\r\n\r\n').split(/--kx-[\w-]+(?:--)?\r\n/).filter((p) => p.includes('base64')).map((p) => Buffer.from(p.slice(p.indexOf('\r\n\r\n')).replace(/\s/g, ''), 'base64').toString('utf8'));
  return { dau: giai(dau), chu: phan[0], html: phan[1] };
}
const doi = async (dk, ms = 4000) => { for (let i = 0; i < ms / 40; i++) { const x = dk(); if (x) return x; await ngu(40); } return dk(); };

describe('khách không cần tài khoản', () => {
  let q;
  let h;
  before(async () => { h = await moHopThu(); q = await moQuan({ env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(h.cong), SMTP_TLS: 'khong', SMTP_USER: '', SMTP_PASS: '' } }); });
  after(async () => { await q.dong(); h.may.close(); });
  beforeEach(() => { h.loi = ''; });
  const moKhach = async (email) => { const ai = q.khach(); const r = await ai.goi('POST', '/api/khach', { email }); assert.equal(r.ma, 201, JSON.stringify(r.than)); return Object.assign(ai, { email, id: r.than.toi.id, toi: r.than.toi }); };
  const QUAY = { diemId: 'quay', ten: '', sdt: '' };

  test('chỉ nhập email là có phiên, tên lấy từ email', async () => {
    const k = await moKhach('  Minh.Anh@Gmail.com ');
    assert.deepEqual([k.toi.email, k.toi.khach, k.toi.ten, k.toi.vaiTro], ['minh.anh@gmail.com', true, 'minh.anh', 'nguoi_dung']);
    const { than } = await k.goi('GET', '/api/khoi-dau');
    assert.equal(than.toi.khach, true);
    assert.equal(than.caiDat.choKhach, true);
    assert.equal(than.coGuiThu, false, 'chưa điền hộp thư thì không được hứa gửi');
    assert.ok(!JSON.stringify(than).includes('khach:'), 'mã nội bộ không được ra ngoài');
  });

  test('email sai dạng hay có ký tự chèn lệnh thì báo ngay ở ô email', async () => {
    for (const email of ['', 'abc', 'a@b', 'a b@gmail.com', 'a@gmail.com\r\nRCPT TO:<x@y.vn>', '<a@gmail.com>', `${'a'.repeat(120)}@gmail.com`, null, 5, ['a@gmail.com']]) {
      const r = await q.khach().goi('POST', '/api/khach', { email });
      assert.equal(r.ma, 400, String(email));
      assert.ok(r.than.cacLoi.email, String(email));
    }
  });

  test('nhập email của người đã có tài khoản không mở được tài khoản đó', async () => {
    await q.an.dat();
    const k = await moKhach(q.an.email);
    assert.notEqual(k.id, q.an.id);
    assert.deepEqual((await k.goi('GET', '/api/don')).than.don, []);
    const lai = q.khach();
    assert.equal((await lai.vao(q.an.email, q.an.matKhau)).ma, 200, 'chủ email vẫn đăng nhập bình thường');
    assert.equal((await q.khach().vao(`khach:${k.id}`, 'x')).ma >= 400, true);
    // Cùng email ở hai trình duyệt là hai người khác nhau, không xem được đơn của nhau
    const [k1, k2] = [await moKhach('chung@gmail.com'), await moKhach('chung@gmail.com')];
    const { than } = await k1.dat(QUAY);
    assert.equal((await k2.goi('GET', `/api/don/${than.don.id}`)).ma, 404);
  });

  test('khách đặt chỉ với email: không tên, không số vẫn được, kể cả nhờ ship', async () => {
    const k = await moKhach('chi-email@gmail.com');
    const r = await k.dat({ ten: '', sdt: '' });
    assert.equal(r.ma, 201, JSON.stringify(r.than));
    assert.deepEqual([r.than.don.ten, r.than.don.sdt, r.than.don.email, r.than.don.daGuiThu], ['chi-email', '', 'chi-email@gmail.com', false]);
    const sai = await k.dat({ sdt: '123' });
    assert.equal(sai.ma, 400);
    assert.ok(sai.than.cacLoi.sdt, 'có ghi số thì số phải đúng');
    const thuong = await q.ha.dat({ sdt: '' });
    assert.equal(thuong.ma, 400, 'người có tài khoản vẫn phải có số');
    // Nhân viên và quản trị thấy email để liên hệ
    const nv = (await q.bep.goi('GET', `/api/nv/buoi?buoi=${TRUA}`)).than.don.find((d) => d.id === r.than.don.id);
    assert.equal(nv.email, 'chi-email@gmail.com');
    const qt = (await q.quanTri.goi('GET', `/api/qt/don/${r.than.don.id}`)).than.don;
    assert.deepEqual([qt.taiKhoan.khach, qt.taiKhoan.email], [true, 'chi-email@gmail.com']);
    const tim = (await q.quanTri.goi('GET', '/api/qt/don?tu=2026-12-01&den=2027-01-10&tim=chi-email')).than;
    assert.ok(tim.don.some((d) => d.id === r.than.don.id));
    assert.ok(!JSON.stringify([nv, qt, tim]).includes('khach:'));
  });

  test('giới hạn đơn tính theo email nên mở phiên khác không đặt thêm được', async () => {
    const email = 'nhieu-don@gmail.com';
    const { donToiDa } = (await q.quanTri.goi('GET', '/api/qt/cai-dat')).than.caiDat;
    for (let i = 0; i < donToiDa; i++) assert.equal((await (await moKhach(email)).dat(QUAY)).ma, 201);
    const r = await (await moKhach(email)).dat(QUAY);
    assert.equal(r.ma, 409);
    assert.match(r.than.loi, /Mỗi email/);
  });

  test('đang là khách thì đổi được email, hồ sơ và mật khẩu thì không có', async () => {
    const k = await moKhach('cu@gmail.com');
    const r = await k.goi('POST', '/api/khach', { email: 'moi@gmail.com' });
    assert.deepEqual([r.ma, r.than.toi.id, r.than.toi.email], [200, k.id, 'moi@gmail.com']);
    assert.equal((await k.goi('PATCH', '/api/toi', { ten: 'A', sdt: '0912345678', loai: 'giao_vien' })).than.ma, 'la-khach');
    assert.equal((await k.goi('POST', '/api/toi/mat-khau', { cu: '', moi: 'matkhaumoi1' })).than.ma, 'la-khach');
    assert.equal((await q.an.goi('POST', '/api/khach', { email: 'moi@gmail.com' })).ma, 409, 'đang có tài khoản thì không tụt xuống khách');
  });

  test('tạo tài khoản hay đăng nhập sau khi đặt thì đơn theo về tài khoản', async () => {
    const k = await moKhach('len-doi@gmail.com');
    const { than } = await k.dat(QUAY);
    const r = await k.goi('POST', '/api/dang-ky', { email: 'len-doi@gmail.com', matKhau: 'matkhau-dai-1', ten: 'Lên Đời', sdt: '0912345678', loai: 'sinh_vien', maSo: 'SV9', donVi: 'CNTT' });
    assert.equal(r.ma, 201, JSON.stringify(r.than));
    assert.equal(r.than.toi.khach, false);
    assert.deepEqual((await k.goi('GET', '/api/don')).than.don.map((d) => d.id), [than.don.id]);
    // Nhân viên đăng nhập trên máy đang ở chế độ khách thì không kéo đơn của khách về mình
    const k2 = await moKhach('may-chung@gmail.com');
    const { than: { don } } = await k2.dat(QUAY);
    await k2.vao('bep', q.bep.matKhau);
    assert.deepEqual((await k2.goi('GET', '/api/don')).than.don.filter((d) => d.id === don.id), []);
  });

  test('trang Người dùng không liệt kê khách, và không đặt lại mật khẩu cho khách được', async () => {
    const k = await moKhach('khong-hien@gmail.com');
    const { than } = await q.quanTri.goi('GET', '/api/qt/tai-khoan');
    assert.ok(!than.taiKhoan.some((t) => t.id === k.id || t.khach));
    assert.equal((await q.quanTri.goi('POST', `/api/qt/tai-khoan/${k.id}/mat-khau`, {})).ma, 409);
  });

  test('tắt chế độ khách thì phải đăng nhập, tên miền email của trường vẫn được giữ', async () => {
    const cu = await moKhach('dang-chon@gmail.com');
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { choKhach: false });
    assert.equal((await cu.dat(QUAY)).than.ma, 'tat-khach', 'khách vào từ trước cũng không đặt được nữa');
    assert.equal((await q.khach().goi('POST', '/api/khach', { email: 'a@gmail.com' })).than.ma, 'tat-khach');
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { choKhach: true, tenMienEmail: ['truong.edu.vn'] });
    assert.ok((await q.khach().goi('POST', '/api/khach', { email: 'a@gmail.com' })).than.cacLoi.email);
    assert.equal((await q.khach().goi('POST', '/api/khach', { email: 'a@truong.edu.vn' })).ma, 201);
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { tenMienEmail: [] });
    assert.equal((await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { choKhach: 'co' })).ma, 400);
  });

  test('điền hộp thư: báo ô sai, không bao giờ trả lại mật khẩu, không nằm trong cài đặt hay nhật ký', async () => {
    assert.deepEqual((await q.quanTri.goi('GET', '/api/qt/gui-thu')).than.bat, false);
    assert.equal((await q.quanTri.goi('POST', '/api/qt/gui-thu/thu', {})).ma, 409);
    assert.ok((await q.quanTri.goi('PUT', '/api/qt/gui-thu', { email: 'abc', matKhau: 'x' })).than.cacLoi.email);
    assert.ok((await q.quanTri.goi('PUT', '/api/qt/gui-thu', { email: HOP_THU.email, matKhau: '' })).than.cacLoi.matKhau);
    // Sai mật khẩu: gửi thử nói rõ phải làm gì
    await q.quanTri.goi('PUT', '/api/qt/gui-thu', { email: HOP_THU.email, matKhau: 'sai-mat-khau' });
    const hong = await q.quanTri.goi('POST', '/api/qt/gui-thu/thu', {});
    assert.equal(hong.ma, 409);
    assert.match(hong.than.loi, /mật khẩu ứng dụng/);
    assert.match((await q.quanTri.goi('GET', '/api/qt/gui-thu')).than.loi, /mật khẩu ứng dụng/);
    // Google ghi mật khẩu ứng dụng thành bốn cụm cách nhau
    const r = await q.quanTri.goi('PUT', '/api/qt/gui-thu', { email: HOP_THU.email, matKhau: HOP_THU.matKhau.replace(/(.{4})(?=.)/g, '$1 ') });
    assert.deepEqual([r.ma, r.than.bat], [200, true]);
    assert.equal((await q.quanTri.goi('POST', '/api/qt/gui-thu/thu', {})).than.den, HOP_THU.email);
    const moi = [r.than, (await q.quanTri.goi('GET', '/api/qt/gui-thu')).than, (await q.quanTri.goi('GET', '/api/qt/cai-dat')).than, (await q.quanTri.goi('GET', '/api/qt/nhat-ky')).than, (await q.khach().goi('GET', '/api/khoi-dau')).than];
    assert.ok(!JSON.stringify(moi).includes(HOP_THU.matKhau));
    assert.ok(!q.may.nhatKy().includes(HOP_THU.matKhau) && !q.may.nhatKy().includes('sai-mat-khau'));
    assert.ok(readFileSync(join(q.may.duLieu, 'gui-thu.json'), 'utf8').includes(HOP_THU.email));
    assert.equal((await q.khach().goi('GET', '/api/khoi-dau')).than.coGuiThu, true);
  });

  test('đặt xong là có hóa đơn về đúng email, đủ số phiếu, món và tổng tiền', async () => {
    const k = await moKhach('nhan-hoa-don@gmail.com');
    const { than: { don } } = await k.dat({ ...QUAY, ghiChu: 'Ít cay <b>nhé</b>', khay: [khay('s25', ['thit-kho', 'rau-muong'], 'canh-trung'), khay('s25', ['thit-kho', 'rau-muong'], '')] });
    const thu = await doi(() => h.thu.find((t) => t.den === k.email));
    assert.ok(thu, 'chưa nhận được thư');
    const { dau, chu, html } = docThu(thu);
    assert.match(dau, new RegExp(`Subject: Hóa đơn phiếu số ${don.so}, `));
    assert.match(dau, /From: Khay Xanh <cangtin@gmail\.com>/);
    for (const x of [`PHIẾU SỐ ${don.so}`, 'TỔNG: 50.000đ', 'Quầy căng tin', 'Ít cay <b>nhé</b>', 'trả tiền khi nhận']) assert.ok(chu.includes(x), `thư chữ thiếu "${x}"\n${chu}`);
    assert.ok(html.includes('50.000đ') && !html.includes('<b>nhé</b>'), 'lời nhắn của khách không được thành mã HTML');
    assert.ok(thu.tho.split('\r\n').every((d) => d.length <= 998 && /^[\x20-\x7e]*$/.test(d)), 'thư chỉ gồm chữ ASCII, dòng không quá dài');
    assert.ok(await doi(() => q.may.db().prepare('SELECT thu_luc FROM don WHERE id = ?').get(don.id).thu_luc));
    assert.equal((await k.goi('GET', `/api/don/${don.id}`)).than.don.daGuiThu, true);
    await ngu(200);
    assert.equal(h.thu.filter((t) => t.den === k.email).length, 1, 'mỗi đơn chỉ một thư');
  });

  test('người có tài khoản không bị gửi thư', async () => {
    const truoc = h.thu.length;
    assert.equal((await q.ha.dat()).ma, 201);
    await ngu(300);
    assert.equal(h.thu.length, truoc);
  });

  test('sửa nơi nhận thì gửi lại hóa đơn mới, địa chỉ không có thật thì thôi thử', async () => {
    const k = await moKhach('sua-noi@gmail.com');
    const { than: { don } } = await k.dat(QUAY);
    await doi(() => q.may.db().prepare('SELECT thu_luc FROM don WHERE id = ?').get(don.id).thu_luc);
    const r = await k.goi('PATCH', `/api/don/${don.id}`, { diemId: 'nha-a', phong: '', meId: don.me.id, ten: '', sdt: '', ghiChu: '', tong: 28000 });
    assert.equal(r.ma, 200, JSON.stringify(r.than));
    assert.ok(await doi(() => h.thu.filter((t) => t.den === k.email).length === 2));
    assert.ok(docThu(h.thu.findLast((t) => t.den === k.email)).chu.includes('Sảnh nhà A'));
    h.loi = 'nguoi-nhan';
    const k2 = await moKhach('khong-co-that@gmail.com');
    const { than: { don: d2 } } = await k2.dat(QUAY);
    await doi(() => q.may.nhatKy().includes(`đơn ${d2.id}:`));
    assert.equal((await k2.goi('GET', `/api/don/${d2.id}`)).than.don.daGuiThu, false, 'thư hỏng không làm hỏng đơn');
  });

  test('một địa chỉ không bị gửi quá 12 thư một ngày dù đơn sửa đi sửa lại', async () => {
    const k = await moKhach('bi-pha@gmail.com');
    const { than: { don } } = await k.dat(QUAY);
    const dem = () => h.thu.filter((t) => t.den === k.email).length;
    for (let i = 1; i <= 14; i++) {
      await doi(() => dem() >= Math.min(i, 12) && q.may.db().prepare('SELECT thu_luc FROM don WHERE id = ?').get(don.id).thu_luc, i > 12 ? 200 : 3000);
      await k.goi('PATCH', `/api/don/${don.id}`, { diemId: 'quay', phong: '', meId: don.me.id, ten: '', sdt: '', ghiChu: `lần ${i}`, tong: don.tong });
    }
    await ngu(300);
    assert.equal(dem(), 12);
  });
});
