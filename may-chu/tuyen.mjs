// Danh sách mọi địa chỉ /api, kèm quyền cần có. Muốn biết ai làm được gì thì xem bảng TUYEN.
import { isIPv6 } from 'node:net';
import { gzipSync } from 'node:zlib';
import { caiDat } from './cai-dat.mjs';
import { mot, saoLuu } from './csdl.mjs';
import * as dt from './doanh-thu.mjs';
import * as don from './don-hang.mjs';
import { khoiDau } from './khoi-dau.mjs';
import { Loi, chuoi } from './loi.mjs';
import * as nd from './nguoi-dung.mjs';
import { ghiNhatKy } from './nhat-ky.mjs';
import * as nv from './nhan-vien.mjs';
import * as qt from './quan-tri.mjs';
import * as thu from './thu.mjs';
import { aiDangGoi, dongPhien, gioiHan, kiemQuyen, taTaiKhoan } from './xac-thuc.mjs';

const so = (s) => { const n = Number(s); if (!Number.isSafeInteger(n) || n < 1) throw new Loi(404, 'Không tìm thấy.'); return n; };
/** "doanh-thu-2026-12-01-den-2026-12-26.csv" để tải nhiều lần vẫn phân biệt được. */
const tenTep = (goc, tim) => `${[goc, ...['tu', 'den'].map((k) => tim.get(k)).filter((n) => /^\d{4}-\d\d-\d\d$/.test(n ?? ''))].join('-den-').replace('-den-', '-')}.csv`;
const layDon = (c, noiBo) => {
  const d = don.motDon(so(c.p.id), noiBo);
  if (!d || (!noiBo && !mot('SELECT 1 FROM don WHERE id = ? AND tai_khoan_id = ?', d.id, c.toi.id))) throw new Loi(404, 'Không tìm thấy đơn này.');
  return { don: d };
};

// [cách gọi, địa chỉ, quyền, việc]. Quyền: '' ai cũng gọi được, 'toi' cần đăng nhập, 'nhan_vien' gồm cả quản trị, 'quan_tri'.
const TUYEN = [
  ['GET', '/api/suc-khoe', '', () => ({ chay: Boolean(mot('SELECT 1 AS x').x) })],
  ['GET', '/api/khoi-dau', '', (c) => khoiDau(c.toi)],
  ['POST', '/api/dang-ky', '', nd.dangKy],
  ['POST', '/api/dang-nhap', '', nd.dangNhap],
  ['POST', '/api/dang-nhap/google', '', nd.dangNhapGoogle],
  ['POST', '/api/khach', '', nd.vaoKhach],
  ['POST', '/api/dang-xuat', '', (c) => { dongPhien(c.req, c.res); return {}; }],
  ['GET', '/api/toi', '', (c) => ({ toi: taTaiKhoan(c.toi) })],
  ['PATCH', '/api/toi', 'toi', nd.suaToi],
  ['POST', '/api/toi/mat-khau', 'toi', nd.doiMatKhau],

  ['GET', '/api/don', 'toi', (c) => ({ don: don.donCua(c.toi.id) })],
  ['POST', '/api/don', 'toi', (c) => { gioiHan(`dat:${c.toi.id}`, 20, 5); c.ma = 201; const d = don.datCom(c.toi, c.than); if (d.email) thu.nhacGui(); return { don: d }; }],
  ['GET', '/api/don/:id', 'toi', (c) => layDon(c, false)],
  ['POST', '/api/don/:id/huy', 'toi', (c) => ({ don: don.khachHuy(c.toi, so(c.p.id)) })],
  ['PATCH', '/api/don/:id', 'toi', (c) => { const d = don.suaNoiNhan(c.toi, so(c.p.id), c.than); if (d.email) thu.nhacGui(); return { don: d }; }],
  ['POST', '/api/don/:id/danh-gia', 'toi', (c) => ({ don: don.danhGia(c.toi, so(c.p.id), c.than) })],

  ['GET', '/api/nv/buoi', 'nhan_vien', (c) => nv.xemBuoi(nv.layBuoi(c.tim.get('buoi')), c.toi)],
  ['GET', '/api/nv/ca', 'nhan_vien', (c) => nv.caGiao(c.toi, nv.layBuoi(c.tim.get('buoi')))],
  ['GET', '/api/nv/mon', 'nhan_vien', (c) => nv.xemMon(nv.layBuoi(c.tim.get('buoi')))],
  ['PUT', '/api/nv/mon/:id/ban', 'nhan_vien', (c) => nv.lenMon(c.toi, c.p.id, c.than)],
  ['PUT', '/api/nv/mon/:id/het', 'nhan_vien', (c) => nv.baoHet(c.toi, c.p.id, c.than)],
  ['PUT', '/api/nv/mon/:id/anh', 'nhan_vien', (c) => nv.doiAnh(c.toi, c.p.id, c.than)],
  ['POST', '/api/nv/anh-mon', 'nhan_vien', (c) => { gioiHan(`anh:${c.toi.id}`, 60, 60); c.ma = 201; return qt.taiAnh(c.toi, c.tho); }, 'anh'],
  ['PUT', '/api/nv/nghi-hom-nay', 'nhan_vien', (c) => nv.nghiHomNay(c.toi, c.than)],
  ['POST', '/api/nv/mon/chep', 'nhan_vien', (c) => nv.chepMon(c.toi, c.than)],
  ['POST', '/api/nv/don/nhieu', 'nhan_vien', (c) => nv.chuyenNhieu(c.toi, c.than)],
  ['POST', '/api/nv/don/:id/trang-thai', 'nhan_vien', (c) => nv.chuyenMot(c.toi, so(c.p.id), c.than)],
  ['PUT', '/api/nv/don/:id/doi-mon', 'nhan_vien', (c) => { const kq = nv.doiMonPhieu(c.toi, so(c.p.id), c.than); thu.nhacGui(); return kq; }],
  ['POST', '/api/nv/don/da-in-tem', 'nhan_vien', (c) => nv.daInTem(c.than)],

  ['GET', '/api/qt/nhip', 'quan_tri', () => qt.nhip()],
  ['GET', '/api/qt/tong-quan', 'quan_tri', (c) => qt.tongQuan(c.tim)],
  ['GET', '/api/qt/don', 'quan_tri', (c) => qt.dsDon(c.tim)],
  ['GET', '/api/qt/don.csv', 'quan_tri', async (c) => { const csv = qt.thanhCsv(await qt.xuatCsv(c.tim)); ghiNhatKy(c.toi, 'Xuất danh sách đơn'); return { csv, ten: tenTep('don-com', c.tim) }; }],
  ['GET', '/api/qt/don/:id', 'quan_tri', (c) => layDon(c, true)],
  ['GET', '/api/qt/doanh-thu', 'quan_tri', (c) => dt.doanhThu(c.tim)],
  ['GET', '/api/qt/doanh-thu.csv', 'quan_tri', (c) => { ghiNhatKy(c.toi, 'Xuất bảng doanh thu'); return { csv: qt.thanhCsv(dt.doanhThuCsv(c.tim)), ten: tenTep('doanh-thu', c.tim) }; }],
  ['GET', '/api/qt/chi', 'quan_tri', (c) => dt.dsChi(c.tim)],
  ['GET', '/api/qt/chi.csv', 'quan_tri', (c) => { const csv = qt.thanhCsv(dt.chiCsv(c.tim)); ghiNhatKy(c.toi, 'Xuất khoản chi'); return { csv, ten: tenTep('khoan-chi', c.tim) }; }],
  ['POST', '/api/qt/chi', 'quan_tri', (c) => { c.ma = 201; return dt.ghiChi(c.toi, null, c.than); }],
  ['PATCH', '/api/qt/chi/:id', 'quan_tri', (c) => dt.ghiChi(c.toi, so(c.p.id), c.than)],
  ['DELETE', '/api/qt/chi/:id', 'quan_tri', (c) => dt.xoaChi(c.toi, so(c.p.id))],
  ['GET', '/api/qt/doi-soat', 'quan_tri', (c) => dt.doiSoat(c.tim)],
  ['GET', '/api/qt/doi-soat/cac-buoi', 'quan_tri', (c) => dt.cacBuoiDoiSoat(c.tim)],
  ['GET', '/api/qt/doi-soat.csv', 'quan_tri', (c) => { const csv = qt.thanhCsv(dt.nopTienCsv(c.tim)); ghiNhatKy(c.toi, 'Xuất bảng tiền nộp'); return { csv, ten: tenTep('tien-nop', c.tim) }; }],
  ['PUT', '/api/qt/doi-soat/:id', 'quan_tri', (c) => dt.ghiNopTien(c.toi, so(c.p.id), c.than)],
  ['GET', '/api/qt/thuc-don', 'quan_tri', () => qt.xemThucDon()],
  ['POST', '/api/qt/mon', 'quan_tri', (c) => { c.ma = 201; return qt.themMon(c.toi, c.than); }],
  ['PATCH', '/api/qt/mon/:id', 'quan_tri', (c) => qt.suaMon(c.toi, c.p.id, c.than)],
  ['DELETE', '/api/qt/mon/:id', 'quan_tri', (c) => qt.xoaMon(c.toi, c.p.id)],
  ['POST', '/api/qt/anh-mon', 'quan_tri', (c) => { c.ma = 201; return qt.taiAnh(c.toi, c.tho); }, 'anh'],
  ['POST', '/api/qt/muc-suat', 'quan_tri', (c) => { c.ma = 201; return qt.ghiMuc(c.toi, null, c.than); }],
  ['PATCH', '/api/qt/muc-suat/:id', 'quan_tri', (c) => qt.ghiMuc(c.toi, c.p.id, c.than)],
  ['DELETE', '/api/qt/muc-suat/:id', 'quan_tri', (c) => qt.xoaMuc(c.toi, c.p.id)],
  ['GET', '/api/qt/diem', 'quan_tri', () => qt.dsDiem()],
  ['POST', '/api/qt/diem', 'quan_tri', (c) => { c.ma = 201; return qt.ghiDiem(c.toi, null, c.than); }],
  ['PATCH', '/api/qt/diem/:id', 'quan_tri', (c) => qt.ghiDiem(c.toi, c.p.id, c.than)],
  ['DELETE', '/api/qt/diem/:id', 'quan_tri', (c) => qt.xoaDiem(c.toi, c.p.id)],
  ['GET', '/api/qt/tai-khoan', 'quan_tri', (c) => qt.dsTaiKhoan(c.tim)],
  ['POST', '/api/qt/tai-khoan', 'quan_tri', (c) => { c.ma = 201; return qt.taoTaiKhoan(c.toi, c.than); }],
  ['PATCH', '/api/qt/tai-khoan/:id', 'quan_tri', (c) => qt.suaTaiKhoan(c.toi, so(c.p.id), c.than)],
  ['POST', '/api/qt/tai-khoan/:id/mat-khau', 'quan_tri', (c) => qt.datLaiMatKhau(c.toi, so(c.p.id))],
  ['GET', '/api/qt/cai-dat', 'quan_tri', () => ({ caiDat: caiDat(), coGuiThu: thu.coGuiThu() })],
  ['PATCH', '/api/qt/cai-dat', 'quan_tri', (c) => qt.suaCaiDat(c.toi, c.than)],
  ['GET', '/api/qt/gui-thu', 'quan_tri', () => thu.xemGuiThu()],
  ['PUT', '/api/qt/gui-thu', 'quan_tri', (c) => thu.ghiGuiThu(c.toi, c.than)],
  ['POST', '/api/qt/gui-thu/thu', 'quan_tri', (c) => { gioiHan(`thu:${c.toi.id}`, 10, 10); return thu.thuGuiThu(c.toi, c.than); }],
  ['GET', '/api/qt/danh-gia', 'quan_tri', (c) => qt.dsDanhGia(c.tim)],
  ['PATCH', '/api/qt/danh-gia/:id', 'quan_tri', (c) => qt.anDanhGia(c.toi, so(c.p.id), c.than)],
  ['GET', '/api/qt/nhat-ky', 'quan_tri', (c) => qt.dsNhatKy(c.tim)],
  ['POST', '/api/qt/sao-luu', 'quan_tri', async (c) => { const ten = await saoLuu(); ghiNhatKy(c.toi, 'Sao lưu dữ liệu', ten); return { ten }; }],
].map(([cach, mau, quyen, viec, kieu = 'json']) => ({ cach, quyen, viec, kieu, mau: new RegExp(`^${mau.replace(/\./g, '\\.').replace(/:id/g, '(?<id>[\\w.-]{1,80})')}$`) }));

const TOI_DA = { json: 64 * 1024, anh: 3 * 1024 * 1024 };
async function docThan(req, kieu) {
  const manh = [];
  let dai = 0;
  for await (const m of req) {
    dai += m.length;
    // Quá cỡ thì đọc nốt rồi bỏ, vì ngắt ngang là trình duyệt chỉ thấy mất mạng chứ không thấy câu báo lỗi
    if (dai <= TOI_DA[kieu]) manh.push(m);
    else if (dai > TOI_DA[kieu] * 8) break;
  }
  if (dai > TOI_DA[kieu]) throw new Loi(413, kieu === 'anh' ? 'Hình nặng quá 3 MB.' : 'Nội dung gửi lên quá dài.');
  return Buffer.concat(manh);
}

/** Chặn trang web khác mượn phiên đăng nhập của người dùng để gửi lệnh. */
function kiemNguon(req) {
  const nguon = req.headers.origin;
  if (nguon) {
    let may = '';
    try { may = new URL(nguon).host; } catch { /* origin là "null" */ }
    if (may === req.headers.host) return;
  } else if (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin') return;
  throw new Loi(403, 'Yêu cầu không đến từ trang Khay Xanh.', { ma: 'sai-nguon' });
}

const MIEN_DOI_MK = new Set(['/api/toi', '/api/toi/mat-khau', '/api/khoi-dau']);
/** Nhà mạng cấp cho mỗi nhà cả dải IPv6 /64, tức là đổi địa chỉ thoải mái, nên đếm lượt thử theo cả dải. */
const theoDai = (ip) => {
  if (!isIPv6(ip) || ip.includes('.')) return ip;
  const [dau, cuoi] = ip.toLowerCase().split('::').map((s) => (s ? s.split(':') : []));
  return [...dau, ...Array(8 - dau.length - (cuoi?.length ?? 0)).fill('0'), ...(cuoi ?? [])].slice(0, 4).map((s) => Number.parseInt(s, 16).toString(16)).join(':');
};
const mayGoi = (req) => {
  const that = req.socket.remoteAddress ?? '';
  const mayNay = ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(that); // chỉ tin tiêu đề của Cloudflare khi cloudflared chạy ngay trên máy này
  return theoDai((mayNay && chuoi(req.headers['cf-connecting-ip'], 60)) || that);
};

function tra(res, ma, du) {
  const tho = Buffer.from(JSON.stringify(du));
  const nen = tho.length > 2000 && /\bgzip\b/.test(res.req.headers['accept-encoding'] ?? ''); // bảng việc của bếp nặng tới vài chục KB và được hỏi lại liên tục
  const body = nen ? gzipSync(tho, { level: 4 }) : tho;
  res.writeHead(ma, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Accept-Encoding', ...(nen && { 'Content-Encoding': 'gzip' }), 'Content-Length': body.length }).end(body);
}

export async function xuLyApi(req, res) {
  const url = new URL(req.url, 'http://x');
  try {
    const cung = TUYEN.filter((t) => t.mau.test(url.pathname));
    if (!cung.length) throw new Loi(404, 'Không có địa chỉ này.');
    const t = cung.find((x) => x.cach === req.method);
    if (!t) { res.setHeader('Allow', cung.map((x) => x.cach).join(', ')); throw new Loi(405, 'Cách gọi không đúng.'); }
    if (req.method !== 'GET') kiemNguon(req);
    const xetQuyen = () => {
      const toi = aiDangGoi(req);
      kiemQuyen(toi, t.quyen);
      if (t.quyen && toi.phai_doi_mk && !MIEN_DOI_MK.has(url.pathname)) throw new Loi(403, 'Đổi mật khẩu tạm trước khi dùng tiếp.', { ma: 'phai-doi-mat-khau' });
      return toi;
    };
    const c = { req, res, toi: xetQuyen(), p: t.mau.exec(url.pathname).groups ?? {}, tim: url.searchParams, ip: mayGoi(req), ma: 200, than: {} };
    if (req.method !== 'GET') {
      c.tho = await docThan(req, t.kieu);
      c.toi = xetQuyen(); // nội dung có thể tới rất chậm, trong lúc đó tài khoản vừa bị khoá hay rút quyền
      if (t.kieu === 'json' && c.tho.length) {
        if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new Loi(415, 'Nội dung gửi lên phải là JSON.');
        try { c.than = JSON.parse(c.tho.toString('utf8')); } catch { throw new Loi(400, 'Nội dung gửi lên không đọc được.'); }
        if (!c.than || typeof c.than !== 'object' || Array.isArray(c.than)) throw new Loi(400, 'Nội dung gửi lên không đọc được.');
      }
    }
    const kq = await t.viec(c);
    if (kq.csv !== undefined) {
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${kq.ten}"`, 'Cache-Control': 'no-store' }).end(kq.csv);
      return;
    }
    tra(res, c.ma, kq);
  } catch (e) {
    if (!(e instanceof Loi) && e.code !== 'ECONNRESET') console.error(`[${new Date().toISOString()}] ${req.method} ${url.pathname}`, e);
    if (res.headersSent || req.socket.destroyed) { res.destroy(); return; } // người gọi đã bỏ đi giữa chừng
    if (e instanceof Loi) {
      if (e.trangThai === 413) res.setHeader('Connection', 'close');
      tra(res, e.trangThai, e.than);
      return;
    }
    tra(res, 500, { loi: 'Máy chủ gặp trục trặc. Thử lại sau ít phút.' });
  }
}
