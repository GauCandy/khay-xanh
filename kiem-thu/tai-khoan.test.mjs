// Đăng ký, đăng nhập, khoá, đổi và đặt lại mật khẩu, quyền sửa tài khoản.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { moQuan, taoNguoi, taoNhanVien } from './do-nghe.mjs';

const MK = 'mat-khau-thu-1';
const mau = (email, them) => ({ email, matKhau: MK, ten: 'Trần Thu Hà', sdt: '0912345678', loai: 'sinh_vien', maSo: 'sv-01', donVi: 'Kế toán 2', ...them });

describe('tài khoản', () => {
  let q;
  const dk = (email, them) => q.khach().goi('POST', '/api/dang-ky', mau(email, them));
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  // ---------- Đăng ký ----------
  test('đăng ký xong là đăng nhập luôn, email không phân biệt hoa thường, mã số viết hoa', async () => {
    const ai = q.khach();
    const { ma, than: { toi } } = await ai.goi('POST', '/api/dang-ky', mau('  Thu.Ha@Truong.edu.vn '));
    assert.equal(ma, 201);
    assert.deepEqual([toi.email, toi.vaiTro, toi.loai, toi.maSo, toi.duyet, toi.goi], ['thu.ha@truong.edu.vn', 'nguoi_dung', 'sinh_vien', 'SV-01', true, 'Hà']);
    assert.equal((await ai.goi('GET', '/api/toi')).than.toi.id, toi.id);
    assert.equal((await q.khach().vao('THU.HA@truong.edu.vn', MK)).ma, 200);
    const lai = await dk('THU.ha@truong.edu.vn');
    assert.equal(lai.ma, 400);
    assert.ok(lai.than.cacLoi.email);
  });

  test('đăng ký thiếu hay sai ô nào thì báo đúng ô đó', async () => {
    for (const [them, o] of [[{ email: 'khong-phai-email' }, 'email'], [{ email: 'a@b' }, 'email'], [{ matKhau: '1234567' }, 'matKhau'], [{ matKhau: 'x'.repeat(201) }, 'matKhau'], [{ matKhau: 12345678 }, 'matKhau'], [{ ten: '  ' }, 'ten'], [{ sdt: '123' }, 'sdt'], [{ loai: 'quan_tri' }, 'loai'], [{ maSo: '' }, 'maSo'], [{ maSo: 'a b' }, 'maSo']]) {
      const { ma, than } = await dk('loi-o@truong.edu.vn', them);
      assert.equal(ma, 400);
      assert.deepEqual(Object.keys(than.cacLoi), [o], JSON.stringify(them));
    }
    const trong = await q.khach().goi('POST', '/api/dang-ky', {});
    assert.deepEqual(Object.keys(trong.than.cacLoi).sort(), ['email', 'loai', 'maSo', 'matKhau', 'ten']);
  });

  test('không tự phong quyền hay tự xác nhận được khi đăng ký hoặc sửa thông tin', async () => {
    const ai = q.khach();
    await ai.goi('POST', '/api/dang-ky', mau('leo-quyen@truong.edu.vn', { vaiTro: 'quan_tri', vai_tro: 'quan_tri', duyet: true, loai: 'giao_vien' }));
    const { than: { toi } } = await ai.goi('PATCH', '/api/toi', { vaiTro: 'quan_tri', vai_tro: 'quan_tri', duyet: 1, khoa: 0, email: 'khac@truong.edu.vn', id: 1 });
    assert.deepEqual([toi.vaiTro, toi.duyet, toi.email], ['nguoi_dung', false, 'leo-quyen@truong.edu.vn']);
  });

  test('chỉ nhận email của trường khi quản trị đã đặt tên miền', async () => {
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { tenMienEmail: ['@CTECH.edu.vn'] });
    assert.match((await dk('a1@gmail.com')).than.cacLoi.email, /@ctech\.edu\.vn/);
    assert.match((await dk('a1@xau-ctech.edu.vn')).than.cacLoi.email, /@ctech/);
    assert.equal((await dk('a1@ctech.edu.vn')).ma, 201);
    await q.quanTri.goi('PATCH', '/api/qt/cai-dat', { tenMienEmail: [] });
  });

  test('tám người cùng đăng ký một email thì chỉ một người được, những người kia không lọt vào tài khoản đó', async () => {
    const kq = await Promise.all(Array.from({ length: 8 }, async (_, i) => { const ai = q.khach(); return { ai, r: await ai.goi('POST', '/api/dang-ky', mau('tranh@truong.edu.vn', { matKhau: `mat-khau-${i}` })) }; }));
    assert.equal(kq.filter((x) => x.r.ma === 201).length, 1);
    assert.equal(kq.filter((x) => x.r.ma === 400 && x.r.than.cacLoi.email).length, 7);
    assert.equal(kq.filter((x) => x.ai.cookie).length, 1);
  });

  // ---------- Đăng nhập ----------
  test('sai mật khẩu và email không có đều báo giống nhau', async () => {
    const a = await q.khach().vao(q.an.email, 'sai-mat-khau');
    const b = await q.khach().vao('khong-co@truong.edu.vn', 'sai-mat-khau');
    assert.equal(a.ma, 401);
    assert.deepEqual(a.than, b.than);
  });

  test('thử sai tám lần thì phải chờ, người khác ở mạng khác vẫn vào được', async () => {
    const xau = q.khach();
    for (let i = 0; i < 8; i++) assert.equal((await xau.vao(q.ha.email, `sai-${i}`)).ma, 401);
    const chan = await xau.vao(q.ha.email, q.ha.matKhau);
    assert.equal(chan.ma, 429);
    assert.match(chan.than.loi, /Đợi \d+ phút/);
    assert.equal((await q.khach().vao(q.ha.email, q.ha.matKhau)).ma, 200);
  });

  test('đổi địa chỉ trong cùng dải IPv6 không né được giới hạn thử mật khẩu', async () => {
    const kq = [];
    for (let i = 1; i <= 12; i++) kq.push((await q.khach().goi('POST', '/api/dang-nhap', { email: q.ha.email, matKhau: 'sai' }, { 'cf-connecting-ip': `2001:db8:1:2:${i.toString(16)}::${i}` })).ma);
    assert.equal(kq.filter((m) => m === 429).length, 4);
    assert.equal((await q.khach().goi('POST', '/api/dang-nhap', { email: q.ha.email, matKhau: 'sai' }, { 'cf-connecting-ip': '2001:db8:1:3::1' })).ma, 401);
  });

  test('đăng xuất thì cookie cũ hết tác dụng', async () => {
    const ai = q.khach();
    await ai.vao(q.an.email, q.an.matKhau);
    const cu = ai.cookie;
    assert.equal((await ai.goi('POST', '/api/dang-xuat')).ma, 200);
    assert.equal(ai.cookie, '');
    ai.cookie = cu;
    assert.equal((await ai.goi('GET', '/api/toi')).than.toi, null);
  });

  test('đăng nhập Google bằng thẻ bịa bị từ chối', async () => {
    const doan = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
    const the = [doan({ alg: 'none', kid: 'x' }), doan({ sub: '1', email: q.an.email, email_verified: true, name: 'Kẻ xấu' }), ''].join('.');
    for (const t of [the, the.replace(/\.$/, '.abc'), 'x', '', null, `${doan(null)}.${doan(null)}.x`]) assert.equal((await q.khach().goi('POST', '/api/dang-nhap/google', { the: t })).ma, 401);
  });

  // ---------- Mật khẩu ----------
  test('đổi mật khẩu làm các máy khác bị đăng xuất, máy đang dùng thì không', async () => {
    const ai = await taoNguoi(q.may, 'doi-mk@truong.edu.vn');
    const mayKhac = q.khach();
    await mayKhac.vao(ai.email, ai.matKhau);
    const cu = ai.matKhau;
    assert.ok((await ai.goi('POST', '/api/toi/mat-khau', { cu: 'sai-roi-nhe', moi: 'mat-khau-moi-1' })).than.cacLoi.cu);
    assert.ok((await ai.goi('POST', '/api/toi/mat-khau', { cu, moi: 'ngan' })).than.cacLoi.moi);
    assert.ok((await ai.goi('POST', '/api/toi/mat-khau', { cu, moi: cu })).than.cacLoi.moi);
    assert.equal((await mayKhac.goi('GET', '/api/don')).ma, 200, 'đổi hỏng thì máy khác không bị ảnh hưởng');
    assert.equal((await ai.doiMatKhau(cu)).ma, 200);
    assert.equal((await ai.goi('GET', '/api/don')).ma, 200);
    assert.equal((await mayKhac.goi('GET', '/api/don')).ma, 401);
    assert.equal((await q.khach().vao(ai.email, cu)).ma, 401);
    assert.equal((await q.khach().vao(ai.email, ai.matKhau)).ma, 200);
  });

  test('người vào bằng Google đặt được mật khẩu lần đầu, từ lần sau phải nhập mật khẩu cũ', async () => {
    const ai = await taoNguoi(q.may, 'google@truong.edu.vn');
    q.may.db().prepare("UPDATE tai_khoan SET mat_khau = NULL, nguon = 'google' WHERE id = ?").run(ai.id);
    assert.equal((await ai.goi('GET', '/api/toi')).than.toi.coMatKhau, false);
    assert.equal((await q.khach().vao(ai.email, ai.matKhau)).ma, 401);
    assert.equal((await ai.goi('POST', '/api/toi/mat-khau', { moi: 'mat-khau-dau-1' })).ma, 200);
    assert.ok((await ai.goi('POST', '/api/toi/mat-khau', { moi: 'mat-khau-hai-2' })).than.cacLoi.cu);
    assert.equal((await q.khach().vao(ai.email, 'mat-khau-dau-1')).ma, 200);
  });

  test('mật khẩu có dấu gõ trên máy Apple hay Windows đều vào được', async () => {
    await dk('co-dau@truong.edu.vn', { matKhau: 'cơm trưa ngon'.normalize('NFC') });
    assert.equal((await q.khach().vao('co-dau@truong.edu.vn', 'cơm trưa ngon'.normalize('NFD'))).ma, 200);
  });

  test('đổi mật khẩu bằng hai yêu cầu cùng lúc thì chỉ một cái có tác dụng', async () => {
    const ai = await taoNguoi(q.may, 'doi-doi@truong.edu.vn');
    const kq = await Promise.all(['mat-khau-moi-a', 'mat-khau-moi-b'].map(async (moi) => ({ moi, ma: (await ai.goi('POST', '/api/toi/mat-khau', { cu: ai.matKhau, moi })).ma })));
    assert.deepEqual(kq.map((x) => x.ma).sort(), [200, 409]);
    for (const x of kq) assert.equal((await q.khach().vao(ai.email, x.moi)).ma, x.ma === 200 ? 200 : 401);
  });

  test('quản trị đặt lại mật khẩu đúng lúc người đó đang đổi thì chỉ một bên thắng, bên thua được báo', async () => {
    const ai = await taoNguoi(q.may, 'giang-co@truong.edu.vn');
    const cu = ai.matKhau;
    for (let i = 0; i < 2; i++) {
      const [doi, dat] = await Promise.all([ai.goi('POST', '/api/toi/mat-khau', { cu, moi: `ke-xau-doi-${i}` }), q.quanTri.goi('POST', `/api/qt/tai-khoan/${ai.id}/mat-khau`)]);
      // Ai tới trước cũng được, nhưng chỉ đúng một người thắng và mật khẩu trả về phải dùng được
      assert.deepEqual([doi.ma, dat.ma].sort(), [200, 409].sort(), `lần ${i}: ${doi.ma} ${dat.ma}`);
      if (dat.ma === 200) { assert.equal((await q.khach().vao(ai.email, dat.than.matKhauTam)).ma, 200); assert.equal((await q.khach().vao(ai.email, `ke-xau-doi-${i}`)).ma, 401); }
      const lai = await q.quanTri.goi('POST', `/api/qt/tai-khoan/${ai.id}/mat-khau`);
      await ai.vao(ai.email, lai.than.matKhauTam);
      await ai.doiMatKhau(lai.than.matKhauTam, cu);
      ai.matKhau = cu;
    }
  });

  test('tài khoản dùng mật khẩu tạm phải đổi mật khẩu rồi mới làm được việc khác', async () => {
    const { than: { taiKhoan, matKhauTam } } = await q.quanTri.goi('POST', '/api/qt/tai-khoan', { email: 'nhanvien9', ten: 'Minh Châu', vaiTro: 'nhan_vien' });
    assert.equal(taiKhoan.phaiDoiMatKhau, true);
    const ai = q.khach();
    assert.equal((await ai.vao('nhanvien9', matKhauTam)).ma, 200);
    for (const [cach, d] of [['GET', '/api/nv/buoi'], ['GET', '/api/don'], ['POST', '/api/don'], ['PUT', '/api/nv/mon/thit-kho/het']]) assert.equal((await ai.goi(cach, d, cach === 'GET' ? undefined : {})).than.ma, 'phai-doi-mat-khau', d);
    assert.equal((await ai.goi('GET', '/api/toi')).ma, 200);
    assert.equal((await ai.goi('GET', '/api/khoi-dau')).ma, 200);
    await ai.doiMatKhau(matKhauTam);
    assert.equal((await ai.goi('GET', '/api/nv/buoi')).ma, 200);
  });

  test('đặt lại mật khẩu: đăng xuất mọi máy, mật khẩu cũ hỏng, mật khẩu tạm phải đổi', async () => {
    const ai = await taoNguoi(q.may, 'quen-mk@truong.edu.vn');
    const { ma, than } = await q.quanTri.goi('POST', `/api/qt/tai-khoan/${ai.id}/mat-khau`);
    assert.equal(ma, 200);
    assert.match(than.matKhauTam, /^kx(-[a-z2-9]{4}){3}$/);
    assert.equal((await ai.goi('GET', '/api/don')).ma, 401);
    assert.equal((await q.khach().vao(ai.email, ai.matKhau)).ma, 401);
    assert.equal((await ai.vao(ai.email, than.matKhauTam)).than.toi.phaiDoiMatKhau, true);
    assert.equal((await q.quanTri.goi('POST', `/api/qt/tai-khoan/${q.quanTri.id}/mat-khau`)).ma, 409, 'không tự đặt lại cho mình');
    assert.equal((await q.quanTri.goi('POST', '/api/qt/tai-khoan/99999/mat-khau')).ma, 404);
  });

  // ---------- Khoá, quyền ----------
  test('khoá tài khoản: phiên đang mở hỏng ngay, không đăng nhập được, mở khoá thì vào lại được', async () => {
    const ai = await taoNguoi(q.may, 'khoa@truong.edu.vn');
    const sua = (than) => q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${ai.id}`, than);
    assert.equal((await sua({ khoa: true })).than.taiKhoan.khoa, true);
    assert.equal((await ai.goi('GET', '/api/don')).ma, 401);
    const vao = await q.khach().vao(ai.email, ai.matKhau);
    assert.deepEqual([vao.ma, vao.than.ma], [403, 'bi-khoa']);
    assert.equal((await q.khach().vao(ai.email, 'sai-mat-khau')).than.ma, 'sai-mat-khau', 'sai mật khẩu thì không tiết lộ là đang bị khoá');
    await sua({ khoa: false });
    assert.equal((await ai.goi('GET', '/api/don')).ma, 401, 'cookie cũ không sống lại');
    assert.equal((await q.khach().vao(ai.email, ai.matKhau)).ma, 200);
  });

  test('khoá đúng lúc người đó đang đăng nhập thì không để sót phiên nào', async () => {
    const ai = await taoNguoi(q.may, 'khoa-luc-vao@truong.edu.vn');
    for (let i = 0; i < 5; i++) {
      const vao = q.khach();
      const cho = vao.vao(ai.email, ai.matKhau);
      await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${ai.id}`, { khoa: true });
      await cho;
      await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${ai.id}`, { khoa: false });
      assert.equal((await vao.goi('GET', '/api/toi')).than.toi, null, `lần ${i}`);
    }
  });

  test('đổi quyền thì phải đăng nhập lại và chỉ có quyền mới', async () => {
    const nv = await taoNhanVien(q.quanTri, 'saphaquyen');
    await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${nv.id}`, { vaiTro: 'nguoi_dung' });
    assert.equal((await nv.goi('GET', '/api/nv/buoi')).ma, 401);
    await nv.vao('saphaquyen', nv.matKhau);
    assert.equal((await nv.goi('GET', '/api/nv/buoi')).ma, 403);
    assert.equal((await nv.goi('GET', '/api/don')).ma, 200);
  });

  test('quản trị không tự khoá hay tự hạ quyền, nên luôn còn ít nhất một quản trị', async () => {
    for (const than of [{ khoa: true }, { vaiTro: 'nhan_vien' }]) assert.equal((await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${q.quanTri.id}`, than)).ma, 409);
    assert.equal((await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${q.quanTri.id}`, { ten: 'Quản trị', vaiTro: 'quan_tri', khoa: false })).ma, 200);
    // Hai quản trị cùng khoá nhau
    const hai = await taoNhanVien(q.quanTri, 'quantri2', 'Quản trị 2', 'quan_tri');
    const kq = await Promise.all([q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${hai.id}`, { khoa: true }), hai.goi('PATCH', `/api/qt/tai-khoan/${q.quanTri.id}`, { khoa: true })]);
    assert.deepEqual(kq.map((r) => r.ma).sort(), [200, 401]);
    if (kq[1].ma === 200) { await hai.goi('PATCH', `/api/qt/tai-khoan/${q.quanTri.id}`, { khoa: false }); await q.quanTri.vao('quantri', q.quanTri.matKhau); }
  });

  test('tạo hai tài khoản trùng tên cùng lúc thì một cái được, cái kia báo trùng', async () => {
    const kq = await Promise.all(Array.from({ length: 4 }, () => q.quanTri.goi('POST', '/api/qt/tai-khoan', { email: 'trungten', ten: 'Trùng', vaiTro: 'nhan_vien' })));
    assert.deepEqual(kq.map((r) => r.ma).sort(), [201, 400, 400, 400]);
    for (const r of kq.filter((x) => x.ma === 400)) assert.ok(r.than.cacLoi.email);
  });

  test('giáo viên tự khai phải chờ xác nhận; đổi qua lại thì chờ lại từ đầu', async () => {
    const gv = await taoNguoi(q.may, 'gv@truong.edu.vn', { loai: 'giao_vien', maSo: 'GV01' });
    const toi = async () => (await gv.goi('GET', '/api/toi')).than.toi;
    assert.equal((await toi()).duyet, false);
    assert.ok((await q.quanTri.goi('GET', '/api/qt/tai-khoan?choDuyet=1')).than.taiKhoan.some((t) => t.id === gv.id));
    await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${gv.id}`, { duyet: true });
    assert.equal((await toi()).duyet, true);
    await gv.goi('PATCH', '/api/toi', { loai: 'giao_vien', ten: 'Lê Minh Đức' });
    assert.equal((await toi()).duyet, true, 'sửa tên không mất xác nhận');
    await gv.goi('PATCH', '/api/toi', { loai: 'sinh_vien' });
    assert.equal((await toi()).duyet, true);
    await gv.goi('PATCH', '/api/toi', { loai: 'giao_vien' });
    assert.equal((await toi()).duyet, false);
    // Quản trị sửa lại thành sinh viên thì không còn gì phải chờ
    await q.quanTri.goi('PATCH', `/api/qt/tai-khoan/${gv.id}`, { loai: 'sinh_vien' });
    assert.equal((await toi()).duyet, true);
  });

  test('tìm tài khoản không cần gõ dấu, lọc đúng quyền', async () => {
    await taoNguoi(q.may, 'timtoi@truong.edu.vn', { ten: 'Đặng Thuỳ Ngân', maSo: 'SV777' });
    for (const chu of ['dang thuy', 'ĐẶNG', 'timtoi', 'sv777']) assert.deepEqual((await q.quanTri.goi('GET', `/api/qt/tai-khoan?tim=${encodeURIComponent(chu)}`)).than.taiKhoan.map((t) => t.email), ['timtoi@truong.edu.vn'], chu);
    const { than } = await q.quanTri.goi('GET', '/api/qt/tai-khoan?vaiTro=nhan_vien');
    assert.ok(than.taiKhoan.length >= 2 && than.taiKhoan.every((t) => t.vaiTro === 'nhan_vien'));
  });

  test('nhiều người đăng nhập đúng từ cùng một mạng thì không ai bị chặn, sai quá nhiều mới bị', async () => {
    const chung = { 'cf-connecting-ip': '203.0.113.7' };
    const ai = await taoNguoi(q.may, 'chungmang@truong.edu.vn');
    const vao = (matKhau) => ai.goi('POST', '/api/dang-nhap', { email: ai.email, matKhau }, chung);
    for (let i = 0; i < 12; i++) assert.equal((await vao(ai.matKhau)).ma, 200);
    for (let i = 0; i < 8; i++) assert.equal((await vao('sai-mat-khau')).ma, 401);
    assert.equal((await vao(ai.matKhau)).ma, 429, 'quá 8 lần sai thì phải chờ');
  });
});
