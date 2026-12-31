// Ai gọi được địa chỉ nào. Bảng dưới viết tay theo yêu cầu, không chép từ mã máy chủ.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { TUYEN, moQuan } from './do-nghe.mjs';

const CONG_KHAI = ['GET /api/suc-khoe', 'GET /api/khoi-dau', 'POST /api/dang-ky', 'POST /api/dang-nhap', 'POST /api/dang-nhap/google', 'POST /api/khach', 'POST /api/dang-xuat', 'GET /api/toi'];
const CAN_DANG_NHAP = ['PATCH /api/toi', 'POST /api/toi/mat-khau', 'GET /api/don', 'POST /api/don', 'GET /api/don/:id', 'PATCH /api/don/:id', 'POST /api/don/:id/huy', 'POST /api/don/:id/danh-gia'];
const duocPhep = (ten) => {
  if (CONG_KHAI.includes(ten)) return ['khach', 'nguoi_dung', 'nhan_vien', 'quan_tri'];
  if (CAN_DANG_NHAP.includes(ten)) return ['nguoi_dung', 'nhan_vien', 'quan_tri'];
  if (/^\w+ \/api\/nv\//.test(ten)) return ['nhan_vien', 'quan_tri'];
  if (/^\w+ \/api\/qt\//.test(ten)) return ['quan_tri'];
  return assert.fail(`${ten} chưa có trong bảng quyền của bài thử`);
};

describe('ma trận quyền', () => {
  let q;
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  test('bảng địa chỉ đọc được đủ và không trùng', () => {
    assert.ok(TUYEN.length >= 52, `chỉ thấy ${TUYEN.length} địa chỉ`);
    assert.equal(new Set(TUYEN.map((t) => `${t.cach} ${t.mau}`)).size, TUYEN.length);
  });

  for (const { cach, mau } of TUYEN) {
    const ten = `${cach} ${mau}`;
    test(`${ten} chỉ mở cho ${duocPhep(ten).join(', ')}`, async () => {
      const cookie = { khach: '', nguoi_dung: q.an.cookie, nhan_vien: q.bep.cookie, quan_tri: q.quanTri.cookie };
      for (const [vai, c] of Object.entries(cookie)) {
        const ai = q.khach();
        // Đăng xuất làm hỏng phiên, nên dùng một phiên giả cho riêng địa chỉ này
        ai.cookie = mau === '/api/dang-xuat' ? '' : c;
        const { ma, than } = await ai.goi(cach, mau.replace(':id', '999999'), cach === 'GET' ? undefined : {});
        assert.notEqual(ma, 500, `${vai} làm máy chủ trục trặc`);
        if (duocPhep(ten).includes(vai)) assert.ok(!['chua-dang-nhap', 'khong-quyen'].includes(than.ma), `${vai} phải được phép, lại nhận ${ma} ${than.ma}`);
        else {
          assert.equal(ma, vai === 'khach' ? 401 : 403, `${vai} phải bị chặn`);
          assert.equal(than.ma, vai === 'khach' ? 'chua-dang-nhap' : 'khong-quyen');
          assert.deepEqual(Object.keys(than).sort(), ['loi', 'ma'], 'câu từ chối không được kèm dữ liệu');
        }
      }
    });
  }

  test('sai cách gọi báo 405 kèm các cách đúng, địa chỉ lạ báo 404', async () => {
    const r = await q.quanTri.goi('DELETE', '/api/qt/cai-dat');
    assert.equal(r.ma, 405);
    assert.equal(r.dau.get('allow'), 'GET, PATCH');
    for (const d of ['/api/', '/api/khong-co', '/api/qt', '/api/qt/don/1/x', '/api/toi/', '/api/__proto__']) assert.equal((await q.quanTri.goi('GET', d)).ma, 404, d);
  });

  test('cookie bịa, cookie của phiên hết hạn đều coi như chưa đăng nhập', async () => {
    const la = q.khach();
    for (const c of [`kx_phien=${'a'.repeat(43)}`, 'kx_phien=', 'kx_phien=__proto__', "kx_phien=' OR 1=1 --"]) { la.cookie = c; assert.equal((await la.goi('GET', '/api/don')).ma, 401, c); }
    const cu = q.khach();
    await cu.vao(q.an.email, q.an.matKhau);
    assert.equal((await cu.goi('GET', '/api/don')).ma, 200);
    q.may.db().prepare('UPDATE phien SET het_han = ? WHERE tao_luc = (SELECT MAX(tao_luc) FROM phien)').run(Date.now() - 1);
    assert.equal((await cu.goi('GET', '/api/don')).ma, 401);
  });
});
