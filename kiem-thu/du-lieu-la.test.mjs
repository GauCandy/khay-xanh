// Gửi đủ thứ rác vào mọi địa chỉ. Máy chủ được từ chối, không được trục trặc hay treo.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { TOI, TRUA, TUYEN, khay, moQuan, songSong, taoNguoi } from './do-nghe.mjs';

describe('dữ liệu lạ', () => {
  let q;
  before(async () => { q = await moQuan(); });
  after(() => q.dong());

  const RAC = [
    null, true, 0, -1, 1.5, 1e21, '', ' ', 'x'.repeat(5000), '__proto__', 'constructor', 'toString', '\u0000', '😀'.repeat(50), "' OR 1=1 --",
    [], [null], [[]], ['quan_tri'], ['thit-kho'], {}, { toString: 1, valueOf: 1 }, JSON.parse('{"__proto__": {"vai_tro": "quan_tri"}}'),
  ];
  const TRUONG = {
    'POST /api/dang-ky': { email: 'x@truong.edu.vn', matKhau: 'abcdefgh1', ten: 'A', sdt: '0912345678', loai: 'sinh_vien', maSo: 'SV1', donVi: 'X' },
    'POST /api/dang-nhap': { email: 'x@truong.edu.vn', matKhau: 'abcdefgh1' },
    'POST /api/khach': { email: 'khach@gmail.com' },
    'PUT /api/qt/gui-thu': { email: 'cangtin@gmail.com', matKhau: 'abcd' },
    'POST /api/qt/gui-thu/thu': { den: 'cangtin@gmail.com' },
    'POST /api/dang-nhap/google': { the: 'a.b.c' },
    'PATCH /api/toi': { ten: 'A', sdt: '0912345678', loai: 'sinh_vien', maSo: 'SV1', donVi: 'X' },
    'POST /api/toi/mat-khau': { cu: 'abcdefgh1', moi: 'abcdefgh2' },
    'POST /api/don': { khoa: 'khoa-thu-1234', buoi: TRUA, khay: [khay()], nuoc: { 'tra-da': 1, 'tra-thai~it-da': 1 }, diemId: 'ktx-1', phong: '304', meId: 'me-1', ten: 'A', sdt: '0912345678', ghiChu: 'x', tong: 1 },
    'PATCH /api/don/:id': { diemId: 'ktx-1', phong: '304', meId: 'me-1', ten: 'A', sdt: '0912345678', ghiChu: 'x', tong: 1 },
    'PUT /api/nv/mon/:id/anh': { buoi: TRUA, anh: 'tai-len/a.jpg' },
    'PUT /api/nv/nghi-hom-nay': { nghi: false },
    'POST /api/don/:id/danh-gia': { sao: 5, loi: 'ngon' },
    'PATCH /api/qt/danh-gia/:id': { an: true },
    'PUT /api/nv/mon/:id/het': { buoi: TRUA, het: true },
    'PUT /api/nv/mon/:id/ban': { buoi: TRUA, ban: true },
    'POST /api/nv/mon/chep': { buoi: TRUA, tu: TOI },
    'POST /api/nv/don/nhieu': { ids: [1], tu: 'moi', den: 'dang_lam' },
    'PUT /api/nv/don/:id/doi-mon': { cac: [{ dong: 1, vt: 1, tu: 'thit-kho', viec: 'doi', sang: 'ga-ran' }] },
    'POST /api/nv/don/da-in-tem': { cac: [{ id: 1, dau: 'abc' }] },
    'POST /api/nv/don/:id/trang-thai': { tu: 'moi', den: 'dang_lam', lyDo: 'x', thanhToan: 'tien_mat' },
    'POST /api/qt/chi': { ngay: '2026-12-01', nhom: 'khac', soTien: 1000, noiDung: 'x' },
    'PATCH /api/qt/chi/:id': { ngay: '2026-12-01', nhom: 'khac', soTien: 1000, noiDung: 'x' },
    'PUT /api/qt/doi-soat/:id': { buoi: TRUA, daNop: 1, ghiChu: 'x' },
    'POST /api/qt/mon': { loai: 'nuoc', ten: 'Món thử', gia: 1000, anh: 'x', bat: 'x', bang: true, dangBan: true, thuTu: 1, moTa: 'x', tuy: 'da,ngot', anhLon: 'x' },
    'PATCH /api/qt/mon/:id': { ten: 'Món thử', gia: 1000, anh: 'x', bat: 'x', bang: true, dangBan: true, thuTu: 1, moTa: 'x', tuy: 'da,ngot', anhLon: 'x' },
    'POST /api/qt/muc-suat': { gia: 20000, man: 1, rau: 1, dangBan: true },
    'PATCH /api/qt/muc-suat/:id': { gia: 20000, man: 1, rau: 1, dangBan: true },
    'POST /api/qt/diem': { kieu: 'sanh', ten: 'X', hoi: 'x', viDu: 'x', danhCho: 'tat_ca', thuTu: 1, dangDung: true, phongSan: ['x'] },
    'PATCH /api/qt/diem/:id': { kieu: 'sanh', ten: 'X', hoi: 'x', viDu: 'x', danhCho: 'tat_ca', thuTu: 1, dangDung: true, phongSan: ['x'] },
    'POST /api/qt/tai-khoan': { email: 'nvthu', ten: 'X', sdt: '', vaiTro: 'nhan_vien', loai: 'sinh_vien', maSo: '', donVi: '' },
    'PATCH /api/qt/tai-khoan/:id': { ten: 'X', sdt: '', vaiTro: 'nguoi_dung', loai: 'sinh_vien', maSo: '', donVi: '', khoa: false, duyet: true },
    'PATCH /api/qt/cai-dat': { caBan: ['trua', 'toi'], chotDon: '10:30', meGiao: [{ id: 'me-1', tu: '11:15', den: '12:00' }], chotDonToi: '16:00', meGiaoToi: [{ id: 'toi-1', tu: '17:00', den: '18:00' }], nghiTuan: [0], nghiLe: [], phi: { sanh: 1, phong: 1 }, themNuoc: [{ id: 'a', ten: 'A', gia: 1 }], diaChi: 'x', dongNgay: '', toiDaKhay: 5, toiDaNuoc: 5, suatToiDa: 5000, suatToiDaToi: 5000, donToiDa: 50, tamNgung: false, loiNhan: '', sdtCangTin: '', tenMienEmail: [], googleClientId: '', nganHang: {}, noelDen: '', goiY: { ten: 'x', muc: 's30', mon: ['thit-kho'], canh: '' } },
  };
  const KHONG_CAN_THAN = ['POST /api/dang-xuat', 'POST /api/don/:id/huy', 'DELETE', 'POST /api/qt/anh-mon', 'POST /api/nv/anh-mon', 'POST /api/qt/tai-khoan/:id/mat-khau', 'POST /api/qt/sao-luu'];
  // Địa chỉ có :id thì dùng một mã có thật để đi được vào sâu bên trong
  const MA_THAT = { mon: 'thit-kho', 'muc-suat': 's35', diem: 'nha-c' };

  test('gửi giá trị lạ vào từng ô của từng địa chỉ thì được báo lỗi, không làm máy chủ trục trặc', async () => {
    const { than: { don } } = await q.an.dat();
    const nguoi = await taoNguoi(q.may, 'rac@truong.edu.vn');
    await q.quanTri.goi('POST', '/api/qt/chi', TRUONG['POST /api/qt/chi']);
    const hong = [];
    for (const { cach, mau } of TUYEN.filter((t) => t.cach !== 'GET')) {
      const ten = `${cach} ${mau}`;
      if (KHONG_CAN_THAN.some((k) => ten.startsWith(k))) continue;
      const goc = TRUONG[ten];
      assert.ok(goc, `${ten} chưa có mẫu dữ liệu trong bài thử`);
      const doan = mau.split('/')[3];
      const id = mau.includes('/don/') ? don.id : doan === 'doi-soat' ? q.ship.id : doan === 'tai-khoan' ? nguoi.id : doan === 'chi' ? 1 : MA_THAT[doan];
      const ai = /^\/api\/(dang|khach)/.test(mau) ? q.khach() : /^\/api\/(don|toi)/.test(mau) ? q.an : q.quanTri;
      const cacThan = Object.keys(goc).flatMap((o) => RAC.map((x) => ({ ...goc, [o]: x })));
      cacThan.push({}, JSON.parse('{"__proto__": {"a": 1}, "constructor": {"prototype": 1}}'), Object.fromEntries(Object.keys(goc).map((o) => [o, { toString: 1 }])));
      if (mau === '/api/don') {
        for (const x of RAC) cacThan.push({ ...goc, khay: [x] }, { ...goc, khay: [{ muc: x, mon: [x], canh: x }] }, { ...goc, khay: [{ muc: 's25', mon: [x], canh: x }] }, { ...goc, khay: [], nuoc: { 'tra-da': x } }, { ...goc, khay: [], nuoc: JSON.parse(`{"__proto__": 1, "constructor": 1}`) });
      }
      if (mau === '/api/qt/cai-dat') for (const x of RAC) cacThan.push({ caBan: [x] }, { caBan: ['toi', x] }, { meGiaoToi: [x] }, { meGiaoToi: [{ id: x, tu: '17:00', den: '18:00' }] }, { meGiao: [x] }, { meGiao: [{ id: x, tu: '11:15', den: '12:00' }] }, { meGiao: [{ id: 'me-1', tu: x, den: x }] }, { phi: { sanh: x, phong: 1 } }, { nghiTuan: [x] }, { nghiLe: [x] }, { tenMienEmail: [x] }, { nganHang: { ma: x, soTaiKhoan: x, chuTaiKhoan: x } }, { goiY: { ten: x, muc: 's30', mon: [x], canh: x } });
      if (mau === '/api/nv/don/nhieu') for (const x of RAC) cacThan.push({ ids: [x], tu: x, den: x });
      if (mau === '/api/nv/don/:id/doi-mon') for (const x of RAC) cacThan.push({ cac: [x] }, { cac: [{ dong: x, vt: x, tu: x, viec: x, sang: x }] }, ...['doi', 'bo', 'con', 'lui', x].map((viec) => ({ cac: [{ dong: 1, vt: 1, tu: 'thit-kho', viec, sang: x }] })));
      if (mau === '/api/nv/don/da-in-tem') for (const x of RAC) cacThan.push({ cac: [x] }, { cac: [{ id: x, dau: 'a' }] }, { cac: [{ id: 1, dau: x }] });
      if (mau === '/api/nv/mon/chep') for (const x of RAC) cacThan.push({ buoi: x, tu: x }, { tu: x });
      let i = 0;
      await songSong(cacThan, async (than) => {
        // Mỗi lượt một địa chỉ mạng để không bị chặn vì gọi nhiều
        i++;
        const r = await ai.goi(cach, mau.replace(':id', id), than, { 'cf-connecting-ip': `10.9.${i >> 8}.${i & 255}` });
        if (r.ma >= 500) hong.push(`${ten} ${JSON.stringify(than).slice(0, 160)}`);
        else if (r.ma >= 400) assert.ok(r.than.loi?.length > 5, `${ten} báo lỗi mà không có câu giải thích`);
      });
    }
    const nk = q.may.nhatKy().split('\n').filter((d) => /^\S*Error|^\[/.test(d));
    assert.deepEqual({ hong: hong.length, vd: hong.slice(0, 12), nk: [...new Set(nk)].slice(0, 6) }, { hong: 0, vd: [], nk: [] });
    // Qua bao nhiêu thứ rác, dữ liệu trong máy vẫn dùng được
    const { ma, than } = await q.khach().goi('GET', '/api/khoi-dau');
    assert.equal(ma, 200);
    assert.ok(than.cacBuoi.length > 0);
    const { than: { caiDat } } = await q.quanTri.goi('GET', '/api/qt/cai-dat');
    assert.ok(caiDat.caBan.length && caiDat.caBan.every((c) => ['trua', 'toi'].includes(c)));
    for (const m of caiDat.meGiao) assert.match(m.id, /^me-\d+$/);
    for (const m of caiDat.meGiaoToi) assert.match(m.id, /^toi-\d+$/);
    assert.equal((await q.quanTri.goi('PATCH', `/api/qt/cai-dat`, { chotDon: '10:30', chotDonToi: '16:00' })).ma, 200);
  });

  test('tham số lạ trên địa chỉ không làm máy chủ trục trặc', async () => {
    const la = ['', '__proto__', '-1', '1e9', 'NaN', '%00', '%F0%9F%98%80', 'a'.repeat(3000), '0000-01-01', '0001-01-01', '9999-12-31', '2026-02-30', '2026-13-01', '2026-12-28', '2026-02-30-trua', '2026-12-28-sang', "'--", '%25%25', '%5B%5D'];
    const hong = [];
    const duong = TUYEN.filter((t) => t.cach === 'GET' && !t.mau.includes(':id')).flatMap((t) => ['ngay', 'buoi', 'ca', 'tu', 'den', 'trang', 'tim', 'trangThai', 'taiKhoan', 'nhom', 'vaiTro', 'loai'].flatMap((k) => la.map((x) => `${t.mau}?${k}=${x}`)));
    for (const cap of ['tu=9999-12-01&den=9999-12-31', 'tu=0001-01-01&den=0001-01-31', 'tu=0001-01-01&den=9999-12-31', 'tu=2099-12-01&den=2099-12-31', 'tu=2000-01-01&den=2000-01-31']) for (const d of ['tong-quan', 'doanh-thu', 'doanh-thu.csv', 'chi', 'don']) for (const nhom of ['ngay', 'tuan', 'thang']) duong.push(`/api/qt/${d}?${cap}&nhom=${nhom}`);
    await songSong(duong, async (d) => {
      const { ma } = await q.quanTri.goi('GET', d);
      if (ma >= 500 || ma === 401 || ma === 403) hong.push(`${ma} ${d.slice(0, 80)}`);
    });
    assert.deepEqual(hong, []);
  });
});
