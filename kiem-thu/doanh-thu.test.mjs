// Doanh thu, khoản chi, đối soát. Mỗi đơn sinh ra được ghi vào một cuốn sổ riêng của bài thử, rồi cộng sổ đó
// bằng cách khác hẳn (duyệt từng đơn, tự chia buổi, ngày, tuần, tháng) và so với báo cáo của máy chủ.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { docCsv, giaoXong, gieoMauThu, lenHet, moQuan, THU_HAI, TOI, TRUA, thuMucTam, xoaThuMuc } from './do-nghe.mjs';

process.env.DU_LIEU = thuMucTam();
process.env.GIO_GIA = '2027-02-15T09:00';
const { chay, db, giaoDich, mot, nhieu } = await import('../may-chu/csdl.mjs');
const { gieoLanDau } = await import('../may-chu/mau.mjs');
const { ghiCaiDat } = await import('../may-chu/cai-dat.mjs');
const { khoiDau } = await import('../may-chu/khoi-dau.mjs');
const { chuyenTrangThai, datCom } = await import('../may-chu/don-hang.mjs');
const { ghiMuc, suaMon, thanhCsv, tongQuan, xuatCsv } = await import('../may-chu/quan-tri.mjs');
const dt = await import('../may-chu/doanh-thu.mjs');

// Số ngẫu nhiên có hạt cố định, hỏng ở đâu thì chạy lại hỏng đúng chỗ đó
let hat = 20270215;
const nn = (n) => { hat = (hat * 1103515245 + 12345) % 2147483648; return Math.floor((hat / 2147483648) * n); };
const boc = (ds) => ds[nn(ds.length)];

// ---------- Lịch tính riêng, không dùng gio.mjs ----------
const D = (s) => new Date(`${s}T12:00:00Z`);
const S = (d) => d.toISOString().slice(0, 10);
const them = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return S(d); };
const dayNgay = (tu, den) => { const ra = []; for (let s = tu; s <= den; s = them(s, 1)) ra.push(s); return ra; };
const DAU = '2026-12-07';
const CUOI = '2027-02-12';
const MOI_NGAY = dayNgay(DAU, CUOI);

const so = []; // sổ của bài thử: { id, ngay, ca, suat: [giá], nuoc: [{ ten, gia, sl }], ship, tt, tra, giao, loai, khach }
const chi = new Map(); // mã khoản chi -> { ngay, nhom, soTien }
const P = (o) => new URLSearchParams(o);
const tien = (d) => [...d.suat, ...d.nuoc.map((n) => n.gia * n.sl), d.ship].reduce((a, b) => a + b, 0);
const maBuoi = (d) => `${d.ngay}-${d.ca}`;
const tongCua = (ds, f) => ds.reduce((t, x) => t + f(x), 0);

function congSo(ds, dsChi) {
  const xong = ds.filter((d) => d.tt === 'xong');
  return {
    don: xong.length, suat: tongCua(xong, (d) => d.suat.length),
    tienSuat: tongCua(xong, (d) => tongCua(d.suat, (g) => g)), tienNuoc: tongCua(xong, (d) => tongCua(d.nuoc, (n) => n.gia * n.sl)), tienShip: tongCua(xong, (d) => d.ship),
    thu: tongCua(xong, tien), thuTrua: tongCua(xong.filter((d) => d.ca === 'trua'), tien), thuToi: tongCua(xong.filter((d) => d.ca === 'toi'), tien),
    tienMat: tongCua(xong.filter((d) => d.tra === 'tien_mat'), tien), chuyenKhoan: tongCua(xong.filter((d) => d.tra === 'chuyen_khoan'), tien),
    choThu: tongCua(ds.filter((d) => ['moi', 'dang_lam', 'cho_giao', 'dang_giao'].includes(d.tt)), tien),
    matThu: tongCua(ds.filter((d) => d.tt === 'khong_nhan'), tien), donMat: ds.filter((d) => d.tt === 'khong_nhan').length,
    chi: tongCua(dsChi, (c) => c.soTien), soBuoi: new Set(xong.map(maBuoi)).size,
  };
}
const trong = (tu, den) => congSo(so.filter((d) => d.ngay >= tu && d.ngay <= den), [...chi.values()].filter((c) => c.ngay >= tu && c.ngay <= den));
const lay = (o, mau) => Object.fromEntries(Object.keys(mau).map((k) => [k, o[k]]));

describe('doanh thu', () => {
  let quanTri;
  let giao;
  const tk = (email, ten, vai, loai) => { chay("INSERT INTO tai_khoan (email, ten, sdt, vai_tro, loai, tao_luc) VALUES (?, ?, '0912345678', ?, ?, 0)", email, ten, vai, loai); return mot('SELECT * FROM tai_khoan WHERE email = ?', email); };
  const buoc = (ai, id, tu, den, them2) => chuyenTrangThai(ai, id, { tu, den, lyDo: 'thử', ...them2 });

  before(async () => {
    await gieoLanDau();
    gieoMauThu(process.env.DU_LIEU);
    lenHet(process.env.DU_LIEU, '2027-02-15', 0); // mọi đơn đều đặt vào hôm nay rồi mới lùi ngày
    quanTri = mot("SELECT * FROM tai_khoan WHERE vai_tro = 'quan_tri'");
    giao = [tk('ship1', 'Tuấn Anh', 'nhan_vien', null), tk('ship2', 'Minh Châu', 'nhan_vien', null)];
    const khach = [tk('a@x.vn', 'An', 'nguoi_dung', 'sinh_vien'), tk('b@x.vn', 'Bình', 'nguoi_dung', 'sinh_vien'), tk('c@x.vn', 'Chi', 'nguoi_dung', 'giao_vien'), giao[0]];
    giaoDich(() => {
      ghiCaiDat({ donToiDa: 50, suatToiDa: 0, suatToiDaToi: 0 });
      for (const ngay of MOI_NGAY) {
        // Đổi giá giữa chừng, đúng dịp năm mới và một ngày bất kỳ
        if (ngay === '2027-01-01') { ghiMuc(quanTri, 's25', { gia: 27000 }); suaMon(quanTri, 'tra-da', { gia: 4000 }); }
        if (ngay === '2027-01-20') { ghiCaiDat({ phi: { sanh: 3500, phong: 9000 } }); suaMon(quanTri, 'nuoc-cam', { ten: 'Cam vắt', gia: 20000 }); }
        const kd = khoiDau(null);
        // Có ngày không đơn nào, có ngày chỉ bán một buổi, có ngày cuối tuần vẫn có đơn (bán bù)
        const cacBuoi = boc([kd.cacBuoi, kd.cacBuoi, kd.cacBuoi, [kd.cacBuoi[0]], [kd.cacBuoi[1]]]);
        for (let i = [0, 6].includes(D(ngay).getUTCDay()) ? (nn(4) === 0 ? 2 : 0) : nn(26); i > 0; i--) {
          const toi = boc(khach);
          const buoi = boc(cacBuoi);
          const nhom = (id) => buoi.nhom.find((n) => n.id === id).mon;
          const chiNuoc = nn(8) === 0;
          const khay = Array.from({ length: chiNuoc ? 0 : 1 + nn(3) }, () => { const m = boc(kd.mucSuat); return { muc: m.id, mon: [boc(nhom('man')).id, ...(nn(2) ? [boc(nhom('rau')).id] : [])], canh: nn(3) ? 'canh-trung' : '' }; });
          const nuoc = Object.fromEntries(Array.from({ length: chiNuoc ? 1 + nn(2) : nn(3) }, () => [boc(nhom('nuoc')).id, 1 + nn(3)]));
          const noi = boc(kd.noiNhan);
          const diem = boc(noi.diem.filter((d) => d.danhCho === 'tat_ca'));
          const d = { ngay, ca: buoi.ca, suat: khay.map((k) => kd.mucSuat.find((m) => m.id === k.muc).gia), nuoc: Object.entries(nuoc).map(([id, sl]) => ({ ...nhom('nuoc').find((m) => m.id === id), sl })), ship: Math.max(1, khay.length) * noi.phi, noi: diem.ten, kieu: noi.id, loai: toi.loai ?? 'khac', khach: toi.id };
          d.id = datCom(toi, { khoa: `khoa-${so.length}-abc`, buoi: buoi.ma, khay, nuoc, diemId: diem.id, phong: '304', meId: boc(buoi.meGiao).id, ten: 'A', sdt: '0912345678', tong: tien(d) }).id;
          chay('UPDATE don SET ngay = ?1, so = (SELECT COALESCE(MAX(so), 0) + 1 FROM don WHERE ngay = ?1 AND ca = ?2) WHERE id = ?3', ngay, d.ca, d.id);
          // Phần lớn giao xong, còn lại dừng ở đủ mọi bước
          const cuoi = boc([...Array(12).fill('xong'), 'moi', 'dang_lam', 'cho_giao', 'dang_giao', 'khong_nhan', 'huy']);
          const ship = boc(giao);
          d.tra = boc(['tien_mat', 'tien_mat', 'chuyen_khoan']);
          d.giao = ['dang_giao', 'xong', 'khong_nhan'].includes(cuoi) ? ship.id : null;
          const duong = { moi: [], huy: ['huy'], dang_lam: ['dang_lam'], cho_giao: ['dang_lam', 'cho_giao'], dang_giao: ['dang_lam', 'cho_giao', 'dang_giao'] }[cuoi] ?? ['dang_lam', 'cho_giao', 'dang_giao', cuoi];
          let o = 'moi';
          for (const den of duong) { buoc(ship, d.id, o, den, { thanhToan: d.tra }); o = den; }
          if (cuoi === 'xong' && nn(12) === 0) { // chốt nhầm: mở lại rồi chốt kiểu khác. Đơn khách tự ra lấy thì mở lại là về quầy
            const lui = d.kieu === 'quay' ? 'cho_giao' : 'dang_giao';
            buoc(quanTri, d.id, 'xong', lui);
            const sau = boc(['xong', 'khong_nhan', lui]);
            d.tra = d.tra === 'tien_mat' ? 'chuyen_khoan' : 'tien_mat';
            if (sau !== lui) buoc(quanTri, d.id, lui, sau, { thanhToan: d.tra });
            o = sau;
          }
          so.push({ ...d, tt: o });
        }
        for (let i = nn(4); i > 0; i--) {
          const c = { ngay, nhom: boc(Object.keys(dt.NHOM_CHI)), soTien: 1 + nn(900000) };
          dt.ghiChi(quanTri, null, { ...c, noiDung: 'thử' });
          const { id } = mot('SELECT MAX(id) AS id FROM khoan_chi');
          if (nn(5) === 0) dt.xoaChi(quanTri, id);
          else { if (nn(5) === 0) { c.soTien += 1000; c.ngay = boc(MOI_NGAY); dt.ghiChi(quanTri, id, c); } chi.set(id, c); }
        }
      }
    });
  });
  after(() => { db.close(); xoaThuMuc(process.env.DU_LIEU); });

  test('dữ liệu sinh ra đủ rộng để bài thử có ý nghĩa', () => {
    assert.ok(so.length > 520, `${so.length} đơn`);
    for (const tt of ['moi', 'dang_lam', 'cho_giao', 'dang_giao', 'xong', 'khong_nhan', 'huy']) assert.ok(so.some((d) => d.tt === tt), tt);
    assert.ok(so.filter((d) => d.tt === 'xong' && !d.suat.length).length >= 5, 'có đơn chỉ có nước');
    assert.ok(so.some((d) => d.suat.includes(25000)) && so.some((d) => d.suat.includes(27000)), 'có đơn trước và sau khi đổi giá');
    assert.ok(chi.size > 40);
    const ngayCo = (ca) => new Set(so.filter((d) => d.ca === ca && d.tt === 'xong').map((d) => d.ngay));
    const [trua, toi] = [ngayCo('trua'), ngayCo('toi')];
    assert.ok([...trua].some((n) => toi.has(n)) && [...trua].some((n) => !toi.has(n)) && [...toi].some((n) => !trua.has(n)), 'có ngày đủ hai buổi, có ngày chỉ một buổi');
  });

  test('gộp theo ngày, tuần, tháng trên nhiều khoảng bất kỳ đều khớp sổ cộng tay', () => {
    const khoang = [[DAU, CUOI], ['2026-12-28', '2027-01-03'], ['2026-12-31', '2027-01-01'], ['2027-01-01', '2027-01-01'], ['2026-01-10', '2027-02-10'], ['2027-02-13', '2027-02-14']];
    for (let i = 0; i < 25; i++) khoang.push([boc(MOI_NGAY), boc(MOI_NGAY)].sort());
    for (const [tu, den] of khoang) {
      const mongTong = trong(tu, den);
      for (const nhom of ['ngay', 'tuan', 'thang']) {
        const r = dt.doanhThu(P({ tu, den, nhom }));
        const ten = `${tu} tới ${den} theo ${nhom}`;
        assert.deepEqual(lay(r.tong, mongTong), mongTong, ten);
        assert.equal(r.tong.conLai, mongTong.thu - mongTong.chi);
        assert.equal(r.tong.tbDon, mongTong.don ? Math.round(mongTong.thu / mongTong.don) : 0);
        assert.deepEqual([r.doiChieu.khop, r.doiChieu.cac.filter((c) => !c.khop)], [true, []], ten);
        // Khoản chi ghi theo ngày nên từng buổi không có phần chi
        for (const [i, ca] of ['trua', 'toi'].entries()) {
          const m = congSo(so.filter((d) => d.ca === ca && d.ngay >= tu && d.ngay <= den), []);
          assert.deepEqual({ ca: r.theoCa[i].ca, ...lay(r.theoCa[i], m) }, { ca, ...m }, `${ten}, buổi ${ca}`);
          assert.equal(r.theoCa[i].tbDon, m.don ? Math.round(m.thu / m.don) : 0);
        }
        assert.equal(r.tong.thuTrua + r.tong.thuToi, r.tong.thu, ten);
        // Tự chia kỳ: ngày cùng thứ Hai đầu tuần, hoặc cùng tháng, thì vào một nhóm
        const nhomNgay = new Map();
        for (const n of dayNgay(tu, den)) { const k = { ngay: n, tuan: them(n, -((D(n).getUTCDay() + 6) % 7)), thang: n.slice(0, 7) }[nhom]; if (!nhomNgay.has(k)) nhomNgay.set(k, []); nhomNgay.get(k).push(n); }
        const mong = [...nhomNgay.values()].map((ds) => ({ tu: ds[0], den: ds.at(-1), ...trong(ds[0], ds.at(-1)) }));
        const co = new Map(r.ky.map((k) => [k.tu, k]));
        for (const m of mong) {
          if (nhom === 'ngay' && !co.has(m.tu)) { assert.ok([0, 6].includes(D(m.tu).getUTCDay()) || m.tu === '2027-01-01', `${m.tu} bị bỏ khỏi bảng`); assert.deepEqual([m.don, m.choThu, m.chi, m.donMat], [0, 0, 0, 0], `${m.tu} có số liệu mà bị bỏ`); continue; }
          assert.deepEqual(lay(co.get(m.tu) ?? {}, m), m, `${ten}, kỳ ${m.tu}`);
        }
        assert.ok(r.ky.every((k) => mong.some((m) => m.tu === k.tu)), 'không có kỳ thừa');
      }
    }
  });

  test('tuần vắt qua năm mới là một kỳ, tháng 12 và tháng 1 là hai kỳ', () => {
    const tuan = dt.doanhThu(P({ tu: '2026-12-21', den: '2027-01-10', nhom: 'tuan' })).ky.map((k) => [k.tu, k.den]);
    assert.deepEqual(tuan, [['2026-12-21', '2026-12-27'], ['2026-12-28', '2027-01-03'], ['2027-01-04', '2027-01-10']]);
    const thang = dt.doanhThu(P({ tu: '2026-12-15', den: '2027-02-10', nhom: 'thang' })).ky.map((k) => [k.tu, k.den]);
    assert.deepEqual(thang, [['2026-12-15', '2026-12-31'], ['2027-01-01', '2027-01-31'], ['2027-02-01', '2027-02-10']]);
  });

  test('các bảng chia nhỏ (mức suất, nước, món, nơi giao, người đặt, nhóm chi) khớp sổ', () => {
    const [tu, den] = ['2026-12-20', '2027-01-25'];
    const r = dt.doanhThu(P({ tu, den, nhom: 'tuan' }));
    const xong = so.filter((d) => d.tt === 'xong' && d.ngay >= tu && d.ngay <= den);
    const gom = (cap) => { const m = {}; for (const [k, ...v] of cap) m[k] = (m[k] ?? v.map(() => 0)).map((x, i) => x + v[i]); return m; };
    const bang = (ds, k, ...cot) => Object.fromEntries(ds.map((x) => [x[k], cot.map((c) => x[c])]));
    assert.deepEqual(bang(r.theoMuc, 'gia', 'sl', 'tien'), gom(xong.flatMap((d) => d.suat.map((g) => [g, 1, g]))));
    assert.deepEqual(bang(r.theoNuoc, 'ten', 'sl', 'tien'), gom(xong.flatMap((d) => d.nuoc.map((n) => [n.ten, n.sl, n.sl * n.gia]))));
    assert.deepEqual(bang(r.theoNoi, 'ten', 'don', 'tienShip', 'tien'), gom(xong.map((d) => [d.noi, 1, d.ship, tien(d)])));
    assert.deepEqual(bang(r.theoKhach, 'loai', 'don', 'tien'), gom(xong.map((d) => [d.loai, 1, tien(d)])));
    for (const k of r.theoKhach) assert.equal(k.nguoi, new Set(xong.filter((d) => d.loai === k.loai).map((d) => d.khach)).size);
    assert.deepEqual(bang(r.theoNhomChi, 'nhom', 'tien'), gom([...chi.values()].filter((c) => c.ngay >= tu && c.ngay <= den).map((c) => [c.nhom, c.soTien])));
    // Số phần món mặn cộng lại phải bằng số phần đã đặt trong các đơn đã giao
    const phan = nhieu("SELECT m.sl FROM don_mon m JOIN don_dong g ON g.id = m.dong_id JOIN don d ON d.id = g.don_id WHERE d.trang_thai = 'xong' AND d.ngay >= ? AND d.ngay <= ? AND m.loai = 'man'", tu, den);
    assert.equal(tongCua(r.theoMon.filter((m) => m.loai === 'man'), (m) => m.sl), tongCua(phan, (x) => x.sl));
  });

  test('kỳ liền trước dài bằng kỳ đang xem và tính đúng', () => {
    const r = dt.doanhThu(P({ tu: '2027-01-04', den: '2027-01-17' }));
    assert.deepEqual([r.truoc.tu, r.truoc.den], ['2026-12-21', '2027-01-03']);
    const mong = trong('2026-12-21', '2027-01-03');
    assert.deepEqual(lay(r.truoc, mong), mong);
  });

  test('mặc định xem từ đầu tháng tới hôm nay; khoảng sai hay quá dài thì báo', () => {
    const r = dt.doanhThu(P({}));
    assert.deepEqual([r.tu, r.den, r.nhom], ['2027-02-01', '2027-02-15', 'ngay']);
    for (const x of [{ tu: '2027-02-02', den: '2027-02-01' }, { tu: 'abc' }, { den: '9999-12-31' }, { tu: '2025-01-01', den: '2027-01-01' }, { nhom: 'nam' }, { nhom: 'constructor' }]) assert.throws(() => dt.doanhThu(P(x)), { trangThai: 400 }, JSON.stringify(x));
  });

  test('tệp CSV đúng bằng số trên trang và dòng cộng bằng tổng các dòng', () => {
    for (const nhom of ['ngay', 'tuan', 'thang']) {
      const q = P({ tu: DAU, den: CUOI, nhom });
      const [dau, ...dong] = docCsv(thanhCsv(dt.doanhThuCsv(q)));
      const cong = dong.pop();
      assert.equal(cong[0], 'Cộng');
      for (let i = 2; i < dau.length; i++) assert.equal(tongCua(dong, (d) => Number(d[i])), Number(cong[i]), `${nhom}: ${dau[i]}`);
      const m = trong(DAU, CUOI);
      const o = (d, ten) => Number(d[dau.indexOf(ten)]);
      assert.deepEqual(['Tổng thu', 'Thu buổi trưa', 'Thu buổi tối', 'Thu trừ chi'].map((t) => o(cong, t)), [m.thu, m.thuTrua, m.thuToi, m.thu - m.chi]);
      for (const d of dong) assert.equal(o(d, 'Thu buổi trưa') + o(d, 'Thu buổi tối'), o(d, 'Tổng thu'), `${nhom}: ${d[0]}`);
    }
  });

  test('tệp CSV đơn hàng không sót đơn nào dù xuất hơn 500 đơn, cột tiền cộng ra đúng sổ', async () => {
    const [dau, ...dong] = docCsv(thanhCsv(await xuatCsv(P({ tu: DAU, den: CUOI }))));
    const o = (d, ten) => d[dau.indexOf(ten)];
    const cong = dong.pop();
    assert.equal(dong.length, so.length);
    assert.equal(new Set(dong.map((d) => `${o(d, 'Ngày giao')} ${o(d, 'Buổi')} ${o(d, 'Số phiếu')}`)).size, so.length, 'ngày, buổi và số phiếu chỉ đúng một đơn');
    // Mới nhất đứng đầu: cùng một ngày thì buổi tối đứng trước buổi trưa
    const thuTu = dong.map((d) => `${o(d, 'Ngày giao')} ${{ trưa: 1, tối: 2 }[o(d, 'Buổi')]} ${o(d, 'Số phiếu').padStart(4, '0')}`);
    assert.deepEqual(thuTu, [...thuTu].sort().reverse());
    const xong = dong.filter((d) => o(d, 'Trạng thái') === 'Đã giao');
    const m = trong(DAU, CUOI);
    assert.deepEqual([o(cong, 'Ngày giao'), Number(o(cong, 'Đã thu')), Number(o(cong, 'Tổng'))], ['Cộng', m.thu, tongCua(dong.filter((d) => o(d, 'Trạng thái') !== 'Đã huỷ'), (d) => Number(o(d, 'Tổng')))]);
    assert.deepEqual(['Tổng', 'Tiền ship', 'Số suất'].map((t) => tongCua(xong, (d) => Number(o(d, t)))), [m.thu, m.tienShip, m.suat]);
    assert.equal(tongCua(xong.filter((d) => o(d, 'Thanh toán') === 'Tiền mặt'), (d) => Number(o(d, 'Tổng'))), m.tienMat);
    for (const [ca, ten, thu] of [['trua', 'trưa', m.thuTrua], ['toi', 'tối', m.thuToi]]) {
      const [, ...rieng] = docCsv(thanhCsv(await xuatCsv(P({ tu: DAU, den: CUOI, ca })))).slice(0, -1);
      assert.equal(rieng.length, so.filter((d) => d.ca === ca).length);
      assert.ok(rieng.every((d) => o(d, 'Buổi') === ten));
      assert.equal(tongCua(rieng.filter((d) => o(d, 'Trạng thái') === 'Đã giao'), (d) => Number(o(d, 'Tổng'))), thu);
    }
  });

  test('trang tổng quan và trang doanh thu ra cùng một số tiền', () => {
    for (const [tu, den] of [[DAU, CUOI], ['2026-12-28', '2027-01-08']]) {
      const a = tongQuan(P({ tu, den }));
      const m = trong(tu, den);
      assert.deepEqual([a.daThu, a.tienShip, a.choThu, a.xong, a.khongNhan], [m.thu, m.tienShip, m.choThu, m.don, m.donMat]);
      assert.deepEqual([tongCua(a.theoNgay, (n) => n.daThu), tongCua(a.theoNgay, (n) => n.daThuToi)], [m.thu, m.thuToi]);
      const con = so.filter((d) => d.tt !== 'huy' && d.ngay >= tu && d.ngay <= den);
      for (const n of a.theoNgay) assert.deepEqual([n.don, n.donToi], [con.filter((d) => d.ngay === n.ngay).length, con.filter((d) => maBuoi(d) === `${n.ngay}-toi`).length], n.ngay);
    }
  });

  test('bảng tự đối chiếu báo ngay khi dữ liệu bị sửa lệch', () => {
    const d = so.find((x) => x.tt === 'xong' && x.suat.length);
    const xem = () => dt.doanhThu(P({ tu: d.ngay, den: d.ngay })).doiChieu;
    assert.equal(xem().khop, true);
    chay('UPDATE don SET tong = tong + 1000 WHERE id = ?', d.id);
    assert.equal(xem().khop, false);
    chay('UPDATE don SET tong = tong - 1000 WHERE id = ?', d.id);
    chay("UPDATE don_dong SET gia = gia + 1 WHERE don_id = ? AND loai = 'suat'", d.id);
    assert.deepEqual(xem().cac.filter((c) => !c.khop).map((c) => c.ten), ['Suất cơm + nước + ship']);
    chay("UPDATE don_dong SET gia = gia - 1 WHERE don_id = ? AND loai = 'suat'", d.id);
    assert.equal(xem().khop, true);
  });

  // ---------- Khoản chi ----------
  test('khoản chi sai bị chặn, sửa và xoá đều để lại dấu trong nhật ký', () => {
    const dung = { ngay: '2027-02-15', nhom: 'khac', soTien: 50000, noiDung: 'Túi giấy' };
    for (const [doi, o] of [[{ ngay: '2027-02-16' }, 'ngay'], [{ ngay: '' }, 'ngay'], [{ nhom: 'constructor' }, 'nhom'], [{ nhom: ['khac'] }, 'nhom'], [{ soTien: 0 }, 'soTien'], [{ soTien: -1 }, 'soTien'], [{ soTien: 1.5 }, 'soTien'], [{ soTien: '50000' }, 'soTien'], [{ soTien: 1e12 }, 'soTien'], [{ noiDung: ' ' }, 'noiDung']]) {
      assert.throws(() => dt.ghiChi(quanTri, null, { ...dung, ...doi }), (e) => { assert.deepEqual(Object.keys(e.than.cacLoi), [o]); return true; }, JSON.stringify(doi));
    }
    dt.ghiChi(quanTri, null, dung);
    const { chi: ds, tong } = dt.dsChi(P({ tu: '2027-02-15', den: '2027-02-15' }));
    assert.deepEqual([ds.length, tong, ds[0].tenNhom], [1, 50000, 'Khác']);
    dt.ghiChi(quanTri, ds[0].id, { soTien: 60000 });
    assert.match(mot('SELECT chi_tiet FROM nhat_ky ORDER BY id DESC').chi_tiet, /50000đ.*60000đ/);
    dt.xoaChi(quanTri, ds[0].id);
    assert.equal(dt.dsChi(P({ tu: '2027-02-15', den: '2027-02-15' })).tong, 0);
    assert.throws(() => dt.xoaChi(quanTri, ds[0].id), { trangThai: 404 });
    assert.throws(() => dt.ghiChi(quanTri, ds[0].id, dung), { trangThai: 404 });
  });

  // ---------- Đối soát ----------
  test('đối soát từng buổi khớp sổ, và tiền mặt của mọi người giao bằng tiền mặt trong báo cáo', () => {
    for (const ma of new Set(so.map(maBuoi))) {
      const r = dt.doiSoat(P({ buoi: ma }));
      const { ngay } = r;
      assert.equal(r.ma, ma);
      const ds = so.filter((d) => maBuoi(d) === ma && d.giao && ['dang_giao', 'xong', 'khong_nhan'].includes(d.tt));
      assert.deepEqual(r.nguoi.map((n) => n.id).sort(), [...new Set(ds.map((d) => d.giao))].sort(), ma);
      for (const n of r.nguoi) {
        const cua = ds.filter((d) => d.giao === n.id);
        const m = congSo(cua, []);
        assert.deepEqual([n.don, n.suat, n.tienMat, n.chuyenKhoan, n.khongNhan, n.dangGiao, n.daNop, n.lech], [m.don, m.suat, m.tienMat, m.chuyenKhoan, m.donMat, cua.filter((d) => d.tt === 'dang_giao').length, null, null], ma);
      }
      const bc = dt.doanhThu(P({ tu: ngay, den: ngay })).theoCa.find((x) => x.ca === r.ca);
      assert.deepEqual([r.tong.tienMat, r.tong.chuyenKhoan], [bc.tienMat, bc.chuyenKhoan], ma);
    }
  });

  test('nộp tiền: đủ thì ghi, lệch phải có lý do, còn đơn đang giao thì chưa nhận', () => {
    const co = (d) => d.kieu !== 'quay' && d.tt === 'xong' && d.tra === 'tien_mat' && !so.some((x) => maBuoi(x) === maBuoi(d) && x.giao === d.giao && x.tt === 'dang_giao');
    const d = so.find(co);
    const xem = () => dt.doiSoat(P({ buoi: maBuoi(d) })).nguoi.find((n) => n.id === d.giao);
    const phai = xem().tienMat;
    const nop = (daNop, ghiChu) => dt.ghiNopTien(quanTri, d.giao, { buoi: maBuoi(d), daNop, ghiChu });
    for (const x of [-1, 1.5, '1000', undefined, 1e12]) assert.throws(() => nop(x, 'x'), { trangThai: 400 }, String(x));
    assert.throws(() => nop(phai - 5000), (e) => 'ghiChu' in e.than.cacLoi);
    assert.equal(xem().daNop, null);
    nop(phai - 5000, 'Thiếu tiền lẻ');
    assert.deepEqual([xem().daNop, xem().lech, xem().ghiChu], [phai - 5000, -5000, 'Thiếu tiền lẻ']);
    nop(phai);
    assert.deepEqual([xem().lech, xem().ghiChu, xem().nguoiNhan], [0, '', 'Quản trị']);
    // Nộp xong rồi quản trị mở lại đơn: phần lệch phải hiện ra ngay, và chưa nhận tiền lại được khi đơn đang giao
    buoc(quanTri, d.id, 'xong', 'dang_giao');
    assert.deepEqual([xem().tienMat, xem().daNop, xem().lech], [phai - tien(d), phai, tien(d)]);
    assert.throws(() => nop(phai - tien(d)), { trangThai: 409 });
    buoc(quanTri, d.id, 'dang_giao', 'xong', { thanhToan: 'chuyen_khoan' });
    d.tra = 'chuyen_khoan';
    assert.equal(xem().lech, tien(d));
    assert.deepEqual(dt.doanhThu(P({ tu: d.ngay, den: d.ngay })).tong.tienMat, trong(d.ngay, d.ngay).tienMat);
    nop(phai - tien(d));
    assert.equal(xem().lech, 0);
    nop(null);
    assert.deepEqual([xem().daNop, xem().lech], [null, null]);
    assert.throws(() => dt.ghiNopTien(quanTri, 99999, { buoi: maBuoi(d), daNop: 0 }), { trangThai: 404 });
    for (const buoi of ['x', d.ngay, undefined]) assert.throws(() => dt.ghiNopTien(quanTri, d.giao, { buoi, daNop: 0 }), { trangThai: 400 });
  });

  test('còn đơn đang giao thì chưa chốt tiền của người đó', () => {
    const d = so.find((x) => x.tt === 'dang_giao');
    assert.throws(() => dt.ghiNopTien(quanTri, d.giao, { buoi: maBuoi(d), daNop: 0, ghiChu: 'x' }), /đang giao/);
  });
});

describe('sổ tiền sau khi có chuyện', () => {
  let q;
  before(async () => { q = await moQuan(); });
  after(() => q.dong());
  const xem = async (duong) => (await q.quanTri.goi('GET', duong)).than;

  test('bấm ghi khoản chi hai lần vì mất mạng thì chỉ ra một khoản', async () => {
    const yc = { ngay: THU_HAI, nhom: 'nguyen_lieu', soTien: 150000, noiDung: 'Rau', khoa: 'ma-gui-thu-1' };
    for (let i = 0; i < 2; i++) assert.equal((await q.quanTri.goi('POST', '/api/qt/chi', yc)).ma, 201);
    assert.equal((await xem(`/api/qt/chi?tu=${THU_HAI}&den=${THU_HAI}`)).tong, 150000);
    await q.quanTri.goi('POST', '/api/qt/chi', { ...yc, khoa: 'ma-gui-thu-2' });
    assert.equal((await xem(`/api/qt/chi?tu=${THU_HAI}&den=${THU_HAI}`)).tong, 300000, 'hai lần ghi thật thì vẫn là hai khoản');
  });

  test('đã nộp tiền rồi mà đơn bị mở lại và huỷ thì buổi đó vẫn nằm trong danh sách, báo thừa tiền', async () => {
    const { id, tong } = (await q.an.dat({ ca: 'toi' })).than.don;
    await giaoXong(q.bep, q.ship, id);
    assert.equal((await q.quanTri.goi('PUT', `/api/qt/doi-soat/${q.ship.id}`, { buoi: TOI, daNop: tong, ghiChu: '' })).ma, 200);
    for (const [tu, den] of [['xong', 'dang_giao'], ['dang_giao', 'cho_giao'], ['cho_giao', 'huy']]) assert.equal((await q.quanTri.chuyen(id, tu, den, { lyDo: 'nhầm' })).ma, 200);
    const cac = (await xem('/api/qt/doi-soat/cac-buoi')).buoi;
    const buoi = cac.find((b) => b.ma === TOI);
    assert.deepEqual([buoi.nguoi[0].lech, buoi.nguoi[0].tienMat, buoi.nguoi[0].phaiNopLucDo], [tong, 0, tong]);
    assert.ok(!cac.some((b) => b.ma === TRUA), 'buổi trưa cùng ngày không ai đi giao thì không có trong danh sách');
  });
});
