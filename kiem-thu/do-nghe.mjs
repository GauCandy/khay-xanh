// Đồ nghề chung: bật một máy chủ riêng trên dữ liệu tạm rồi gọi API như trình duyệt. Không đụng tới dữ liệu thật.
import { spawn } from 'node:child_process';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after } from 'node:test';

process.env.LOI_CO_Y ??= 'tat'; // bài thử kiểm luật đúng, nên chạy khi đã tắt các lỗi cố ý. Riêng loi-co-y.test.mjs bật lên

export const GOC = join(import.meta.dirname, '..');
export const THU_HAI = '2026-12-28'; // một ngày bán bình thường, có đủ hai buổi
export const TRUA = `${THU_HAI}-trua`;
export const TOI = `${THU_HAI}-toi`;
export const thuMucTam = () => mkdtempSync(join(tmpdir(), 'khay-xanh-thu-'));
export const ngu = (ms) => new Promise((xong) => setTimeout(xong, ms));
export const xoaThuMuc = (t) => rmSync(t, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });

// Windows không gửi được SIGTERM êm cho tiến trình con, nên nhờ chính nó tự phát tín hiệu khi nhận tin.
const NGHE_TIN = `data:text/javascript,${encodeURIComponent("process.on('message', (tin) => process.emit(tin)); process.on('disconnect', () => process.exit()); process.channel?.unref();")}`;

const dangChay = new Set();
after(() => { for (const con of dangChay) con.kill(); }); // bài thử hỏng giữa chừng để lại máy chủ đang chạy thì cả lượt thử treo mãi

/** Chạy server.mjs. Trả về { ma, nhatKy } nếu nó thoát trước khi mở được cổng. */
export function batTienTrinh({ duLieu, cong, gio, env = {}, goc = GOC }) {
  const con = spawn(process.execPath, ['--import', NGHE_TIN, 'server.mjs'], {
    cwd: goc, stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    env: { ...process.env, NODE_TEST_CONTEXT: '', SMTP_HOST: '127.0.0.1', SMTP_PORT: '1', HOST: '::1', PORT: String(cong), DU_LIEU: duLieu, GIO_GIA: gio ?? '', ...env },
  });
  dangChay.add(con);
  const tt = { con, nhatKy: '' };
  tt.thoat = new Promise((xong) => { con.on('exit', (ma) => { dangChay.delete(con); tt.ma = ma; xong(ma); }); });
  tt.san = new Promise((xong) => {
    for (const d of [con.stdout, con.stderr]) d.setEncoding('utf8').on('data', (m) => { tt.nhatKy += m; if (tt.nhatKy.includes('Máy này:')) xong(true); });
    tt.thoat.then(() => xong(false));
  });
  return tt;
}

/** Mức suất và nơi giao cố định cho bài thử, để đổi giá hay tên nhà lúc bán thật thì bài thử không hỏng theo. */
export function gieoMauThu(duLieu) {
  const db = new DatabaseSync(join(duLieu, 'khay-xanh.db'), { timeout: 4000 });
  db.exec(`DELETE FROM muc_suat; INSERT INTO muc_suat (id, gia, man, rau) VALUES ('s25', 25000, 2, 1), ('s30', 30000, 3, 1), ('s35', 35000, 3, 2);
    DELETE FROM diem_giao; INSERT INTO diem_giao (id, kieu, ten, hoi, vi_du, danh_cho, thu_tu) VALUES
      ('nha-a', 'sanh', 'Sảnh nhà A', '', '', 'tat_ca', 0), ('nha-b', 'sanh', 'Sảnh nhà B', '', '', 'tat_ca', 1), ('nha-c', 'sanh', 'Sảnh nhà C', '', '', 'tat_ca', 2),
      ('thu-vien', 'sanh', 'Sảnh thư viện', '', '', 'tat_ca', 3), ('sanh-ktx-1', 'sanh', 'Sảnh KTX khu 1', '', '', 'tat_ca', 4), ('sanh-ktx-2', 'sanh', 'Sảnh KTX khu 2', '', '', 'tat_ca', 5),
      ('ktx-1', 'phong', 'KTX khu 1', 'Phòng số mấy?', '304', 'tat_ca', 6), ('ktx-2', 'phong', 'KTX khu 2', 'Phòng số mấy?', '215', 'tat_ca', 7),
      ('van-phong', 'phong', 'Văn phòng thầy cô', 'Văn phòng nào?', 'nhà A, phòng 205', 'giao_vien', 8), ('quay', 'quay', 'Quầy căng tin', '', '', 'tat_ca', 9);
    INSERT INTO cai_dat (khoa, gia_tri) VALUES ('goiY', '{"ten":"Trứng cút, chả cá, xúc xích","muc":"s30","mon":["trung-cut","cha-ca","xuc-xich","rau-muong"],"canh":"canh-trung"}') ON CONFLICT DO NOTHING;
    INSERT INTO cai_dat (khoa, gia_tri) VALUES ('nghiTuan', '[0,6]') ON CONFLICT DO NOTHING;`);
  db.close();
}

/** Lên sẵn mọi món ăn trong kho cho cả hai buổi, từ ngày `tu` tới `them` ngày sau đó, như nhân viên đã bấm từng món. */
export function lenHet(duLieu, tu = THU_HAI, them = 14) {
  const db = new DatabaseSync(join(duLieu, 'khay-xanh.db'), { timeout: 4000 });
  db.prepare(`WITH RECURSIVE n(i) AS (SELECT 0 UNION ALL SELECT i + 1 FROM n WHERE i < ?)
    INSERT INTO lich_mon (ngay, ca, mon_id) SELECT date(?, '+' || i || ' days'), c.value, m.id FROM n, json_each('["trua", "toi"]') c, mon m WHERE m.loai <> 'nuoc' AND m.da_xoa = 0 ON CONFLICT DO NOTHING`).run(them, tu);
  db.close();
}

/** lenMon: false khi bài thử cần buổi chưa lên món nào. */
export async function moMay({ mauThu = true, gio = `${THU_HAI}T09:00`, duLieu = thuMucTam(), env, goc, lenMon = true } = {}) {
  let tt;
  let cong;
  const daCo = existsSync(join(duLieu, 'khay-xanh.db')); // mở lại dữ liệu cũ thì để nguyên
  // Các tệp thử chạy song song nên có thể bốc trùng cổng, trùng thì bốc lại
  for (let lan = 0; ; lan++) {
    cong = 3151 + randomInt(49);
    tt = batTienTrinh({ duLieu, cong, gio, env, goc });
    if (await tt.san) break;
    if (lan > 30 || !tt.nhatKy.includes('đang bị dùng')) throw new Error(`Máy chủ thử không chạy được:\n${tt.nhatKy}`);
  }
  if (mauThu && !daCo) gieoMauThu(duLieu);
  if (lenMon) lenHet(duLieu, (gio || new Date().toISOString()).slice(0, 10));
  const may = {
    cong, duLieu, tt, U: `http://[::1]:${cong}`,
    nhatKy: () => tt.nhatKy,
    khach: () => new Nguoi(may),
    /** Đọc hay sửa thẳng cơ sở dữ liệu, dùng khi cần dựng tình huống mà API không cho làm. */
    db: () => (may.csdl ??= new DatabaseSync(join(duLieu, 'khay-xanh.db'), { timeout: 4000 })),
    async tat(tin = 'SIGTERM') { may.csdl?.close(); may.csdl = null; if (tt.con.connected) tt.con.send(tin); return tt.thoat; },
    async dong() { await may.tat(); xoaThuMuc(duLieu); },
  };
  return may;
}

/** Mở máy, đổi mật khẩu quản trị đầu tiên, tạo sẵn hai nhân viên và hai sinh viên. */
export async function moQuan(tuyChon) {
  const may = await moMay(tuyChon);
  const quanTri = may.khach();
  const tam = /Mật khẩu tạm:\s+(\S+)/.exec(readFileSync(join(may.duLieu, 'tai-khoan-dau.txt'), 'utf8'))[1];
  await quanTri.vao('quantri', tam);
  await quanTri.doiMatKhau(tam);
  const [bep, ship, an, ha] = await Promise.all([taoNhanVien(quanTri, 'bep', 'Cô Hạnh'), taoNhanVien(quanTri, 'ship', 'Tuấn Anh'), taoNguoi(may, 'an@truong.edu.vn'), taoNguoi(may, 'ha@truong.edu.vn')]);
  return { ...may, may, quanTri, bep, ship, an, ha };
}
export async function taoNhanVien(quanTri, email, ten = 'Nhân viên', vaiTro = 'nhan_vien') {
  const { ma, than } = await quanTri.goi('POST', '/api/qt/tai-khoan', { email, ten, vaiTro, sdt: '0900000001' });
  if (ma !== 201) throw new Error(JSON.stringify(than));
  const ai = quanTri.may.khach();
  await ai.vao(email, than.matKhauTam);
  await ai.doiMatKhau(than.matKhauTam);
  return ai;
}
export async function taoNguoi(may, email, them = {}) {
  const ai = may.khach();
  ai.matKhau = randomBytes(9).toString('hex');
  const { ma, than } = await ai.goi('POST', '/api/dang-ky', { email, matKhau: ai.matKhau, ten: 'Nguyễn Văn An', sdt: '0912345678', loai: 'sinh_vien', maSo: 'SV001', donVi: 'CNTT 1', ...them });
  if (ma !== 201) throw new Error(JSON.stringify(than));
  return Object.assign(ai, { email, id: than.toi.id });
}

/** Một người dùng trình duyệt: giữ cookie và có địa chỉ mạng riêng. */
export class Nguoi {
  constructor(may) {
    this.may = may;
    this.cookie = '';
    this.ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;
  }

  /** than: đối tượng gửi dạng JSON, chuỗi hoặc Buffer thì gửi nguyên. Trả về { ma, than, dau }. */
  async goi(cach, duong, than, dau = {}) {
    const tho = typeof than === 'string' || Buffer.isBuffer(than);
    const tl = await fetch(this.may.U + duong, {
      method: cach, redirect: 'manual', body: tho || than === undefined ? than : JSON.stringify(than),
      headers: { 'cf-connecting-ip': this.ip, ...(this.cookie && { cookie: this.cookie }), ...(than !== undefined && { 'content-type': 'application/json' }), ...dau },
    });
    const moi = tl.headers.getSetCookie().find((c) => c.startsWith('kx_phien='));
    if (moi) this.cookie = moi.split(';')[0].endsWith('=') ? '' : moi.split(';')[0];
    const chu = await tl.text();
    let kq = chu;
    if (tl.headers.get('content-type')?.includes('json')) kq = JSON.parse(chu);
    return { ma: tl.status, than: kq, dau: tl.headers };
  }

  async vao(email, matKhau) {
    const r = await this.goi('POST', '/api/dang-nhap', { email, matKhau });
    if (r.ma === 200) Object.assign(this, { email, matKhau, id: r.than.toi.id });
    return r;
  }

  async doiMatKhau(cu, moi = randomBytes(9).toString('hex')) {
    const r = await this.goi('POST', '/api/toi/mat-khau', { cu, moi });
    if (r.ma === 200) this.matKhau = moi;
    return r;
  }

  /** Buổi đang nhận đơn của một ca, không nói ca nào thì là buổi gần nhất. */
  buoi = async (ca) => (await this.goi('GET', '/api/khoi-dau')).than.cacBuoi.find((b) => !ca || b.ca === ca);

  /** Phiếu đặt cơm đúng, tự tính tiền như trang web. ca: 'trua' hay 'toi', trống là buổi gần nhất. doi: phần muốn khác đi. */
  async phieu({ ca, ...doi } = {}) {
    const { than: kd } = await this.goi('GET', '/api/khoi-dau');
    const b = kd.cacBuoi.find((x) => !ca || x.ca === ca);
    const yc = { khoa: randomUUID(), buoi: b?.ma, khay: [khay()], nuoc: {}, diemId: 'nha-a', phong: '', meId: b?.meGiao[0].id, ten: 'Nguyễn Văn An', sdt: '0912 345 678', ghiChu: '', ...doi };
    const mon = new Map((b?.nhom ?? []).flatMap((n) => n.mon).map((m) => [m.id, m]));
    const phi = kd.noiNhan.find((n) => n.diem.some((d) => d.id === yc.diemId))?.phi ?? 0;
    yc.tong ??= yc.khay.reduce((t, k) => t + (kd.mucSuat.find((m) => m.id === k.muc)?.gia ?? 0), 0)
      + Object.entries(yc.nuoc).reduce((t, [id, sl]) => t + (mon.get(id)?.gia ?? 0) * sl, 0) + Math.max(1, yc.khay.length) * phi;
    return yc;
  }

  dat = async (doi) => this.goi('POST', '/api/don', await this.phieu(doi));
  chuyen = (id, tu, den, them) => this.goi('POST', `/api/nv/don/${id}/trang-thai`, { tu, den, ...them });
}
export const khay = (muc = 's25', mon = ['thit-kho', 'rau-muong'], canh = 'canh-trung') => ({ muc, mon, canh });

/** Đưa một đơn mới đi tới cuối đường. */
export async function giaoXong(bep, ship, id, thanhToan = 'tien_mat') {
  await bep.chuyen(id, 'moi', 'dang_lam');
  await bep.chuyen(id, 'dang_lam', 'cho_giao');
  await ship.chuyen(id, 'cho_giao', 'dang_giao');
  return ship.chuyen(id, 'dang_giao', 'xong', { thanhToan });
}

/** Nhân viên bấm từng món cho tới khi quầy của buổi có đúng các món ăn này. */
export async function lenDung(ai, buoi, ids) {
  const { than: { mon } } = await ai.goi('GET', `/api/nv/mon?buoi=${buoi}`);
  for (const m of mon.filter((x) => x.loai !== 'nuoc' && x.ban !== ids.includes(x.id))) {
    const { ma, than } = await ai.goi('PUT', `/api/nv/mon/${m.id}/ban`, { buoi, ban: !m.ban });
    if (ma !== 200) throw new Error(`${m.id}: ${JSON.stringify(than)}`);
  }
}

/** Đọc tệp CSV do máy chủ xuất thành mảng các dòng. */
export const docCsv = (s) => s.replace(/^\ufeff/, '').trimEnd().split('\r\n').map((d) => [...d.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map((m) => m[1].replace(/""/g, '"')));

/** Làm nhiều việc cùng lúc, mỗi đợt 40 việc. */
export async function songSong(ds, viec) {
  const cho = [...ds];
  await Promise.all(Array.from({ length: 40 }, async () => { while (cho.length) await viec(cho.shift()); }));
}

/** Gửi yêu cầu với đường dẫn nguyên văn. fetch tự rút gọn ../ nên không thử được việc này. */
export const goiTho = (may, duong, { method = 'GET', headers = {}, body } = {}) => new Promise((xong, hong) => {
  const yc = request({ host: '::1', port: may.cong, path: duong, method, headers, agent: false }, (tl) => {
    const manh = [];
    tl.on('data', (m) => manh.push(m)).on('end', () => xong({ ma: tl.statusCode, dau: tl.headers, tho: Buffer.concat(manh), than: Buffer.concat(manh).toString('utf8') }));
  });
  yc.on('error', hong);
  yc.end(body);
});

/** Mọi dòng của bảng TUYEN trong may-chu/tuyen.mjs, đọc từ mã nguồn để thêm địa chỉ mới là bị thử ngay. */
export const TUYEN = [...readFileSync(join(GOC, 'may-chu/tuyen.mjs'), 'utf8').matchAll(/^ {2}\['(GET|POST|PUT|PATCH|DELETE)', '(\/api[^']*)', '([a-z_]*)',/gm)].map(([, cach, mau, quyen]) => ({ cach, mau, quyen }));
