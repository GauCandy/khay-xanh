// Gửi hóa đơn qua email cho khách đặt không cần tài khoản. Gửi qua SMTP, không cài thêm gói nào.
// Hộp thư gửi điền ở trang Quản trị (Cài đặt, Hóa đơn qua email), nằm trong du-lieu/gui-thu.json: ngoài cơ sở dữ liệu nên bản sao lưu không kèm mật khẩu.
// Đặt SMTP_USER và SMTP_PASS trong biến môi trường thì dùng theo biến. SMTP_HOST, SMTP_PORT mặc định là của Gmail. SMTP_TLS=khong chỉ dùng cho bài thử.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { connect as noiTls } from 'node:tls';
import { randomUUID } from 'node:crypto';
import { THU_MUC, chay, mot, nhieu } from './csdl.mjs';
import { caiDat } from './cai-dat.mjs';
import { motDon } from './don-hang.mjs';
import { bayGio, tenBuoi } from './gio.mjs';
import { Loi, chuoi, loiO } from './loi.mjs';
import { ghiNhatKy } from './nhat-ky.mjs';

const TEP = join(THU_MUC, 'gui-thu.json');
/** Địa chỉ thư dùng được trong lệnh SMTP: không có dấu cách, ngoặc nhọn hay ký tự lạ để không ai chèn thêm lệnh. */
export const laThu = (s) => s.length <= 120 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(s);

let hop; // { email, matKhau } hoặc null
function docHop() {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) return { email: process.env.SMTP_USER, matKhau: process.env.SMTP_PASS };
  if (hop === undefined) try { hop = JSON.parse(readFileSync(TEP, 'utf8')); } catch { hop = null; }
  return hop;
}
export const coGuiThu = () => Boolean(docHop());

// ---------- SMTP ----------
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const chuDau = (s) => `=?UTF-8?B?${b64(s)}?=`;
const gapDong = (s) => s.replace(/.{76}/g, '$&\r\n');
function soanThu({ tu, den, chuDe, chu, html }) {
  const ranh = `kx-${randomUUID()}`;
  const phan = (kieu, noiDung) => `--${ranh}\r\nContent-Type: ${kieu}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${gapDong(b64(noiDung))}\r\n`;
  return [`From: ${chuDau('Khay Xanh')} <${tu}>`, `To: <${den}>`, `Subject: ${chuDau(chuDe)}`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${randomUUID()}@${tu.split('@')[1]}>`,
    'MIME-Version: 1.0', 'Auto-Submitted: auto-generated', `Content-Type: multipart/alternative; boundary="${ranh}"`].join('\r\n') + `\r\n\r\n${phan('text/plain', chu)}${phan('text/html', html)}--${ranh}--\r\n`;
}
/** Gửi một thư. Lỗi ném ra không bao giờ kèm mật khẩu. */
async function guiThu({ email, matKhau }, thu) {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 465;
  const day = process.env.SMTP_TLS === 'khong' ? connect({ host, port }) : noiTls({ host, port, servername: host });
  let dem = '';
  let hong = null;
  let cho = null;
  const traLoi = [];
  const bao = () => { if (!cho || !(traLoi.length || hong)) return; const c = cho; cho = null; if (traLoi.length) c.xong(traLoi.shift()); else c.loi(hong); };
  day.setTimeout(20000, () => day.destroy(new Error('Máy chủ thư trả lời quá chậm.')));
  day.on('data', (x) => {
    dem += x.toString('latin1');
    for (let m; (m = /^(?:\d{3}-[^\n]*\n)*(\d{3})(?: [^\n]*)?\n/.exec(dem));) { dem = dem.slice(m[0].length); traLoi.push(Number(m[1])); }
    bao();
  });
  day.on('error', (e) => { hong ??= new Error(['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'ENETUNREACH', 'EHOSTUNREACH'].includes(e.code) ? 'Không nối được tới máy chủ thư. Kiểm tra mạng.' : e.message); bao(); });
  day.on('close', () => { hong ??= new Error('Máy chủ thư ngắt kết nối giữa chừng.'); bao(); });
  const buoc = async (ten, lenh, can) => {
    if (lenh) day.write(`${lenh}\r\n`);
    const ma = await new Promise((xong, loi) => { cho = { xong, loi }; bao(); });
    if (Math.floor(ma / 100) === can) return;
    throw Object.assign(new Error(ten === 'vào hộp thư' ? 'Hộp thư gửi không nhận mật khẩu này. Với Gmail phải dùng mật khẩu ứng dụng 16 chữ, không phải mật khẩu Gmail.' : ten === 'người nhận' ? 'Máy chủ thư không nhận địa chỉ người nhận này.' : `Máy chủ thư từ chối ở bước ${ten} (mã ${ma}).`), { hanCuoi: ten === 'người nhận' && ma >= 500, matKhau: ten === 'vào hộp thư' });
  };
  try {
    await buoc('chào', '', 2);
    await buoc('chào', 'EHLO khayxanh', 2);
    await buoc('vào hộp thư', `AUTH PLAIN ${b64(`\0${email}\0${matKhau}`)}`, 2);
    await buoc('người gửi', `MAIL FROM:<${email}>`, 2);
    await buoc('người nhận', `RCPT TO:<${thu.den}>`, 2);
    await buoc('nội dung', 'DATA', 3);
    await buoc('nội dung', `${soanThu({ tu: email, ...thu }).replace(/^\./gm, '..')}.`, 2);
    day.write('QUIT\r\n');
  } finally { day.destroy(); }
}

// ---------- Hóa đơn ----------
const SO = new Intl.NumberFormat('vi-VN');
const tien = (n) => `${SO.format(n)}đ`;
const sach = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hoaDau = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Thư hóa đơn của một đơn: có bản chữ thường cho hộp thư không hiện được hình thức. */
export function hoaDon(d) {
  const { diaChi, sdtCangTin } = caiDat();
  const buoi = hoaDau(tenBuoi(d));
  const nhan = d.kieu === 'quay' ? `Tới giờ bạn ra quầy, đọc số phiếu ${d.so} là lấy được cơm.` : `Bạn ship mang tới ${d.noi}. Bạn đọc số phiếu ${d.so} để nhận.`;
  const dong = [...d.dong.map((g) => [g.loai === 'suat' ? `${g.ten}${g.cua ? ` của ${g.cua}` : ''}` : `${g.sl} ${g.ten}`, g.chiTiet, g.gia * g.sl]), ...(d.tienShip ? [['Tiền ship', `${d.suat} suất, ${tien(d.phi)} một suất`, d.tienShip]] : [])];
  const tin = [['Buổi', `${buoi}, khoảng ${d.me.tu} đến ${d.me.den}`], ['Nhận ở', d.noi], ...(d.ghiChu ? [['Lời nhắn', d.ghiChu]] : [])];
  const chan = [diaChi, sdtCangTin && `Điện thoại ${sdtCangTin}`].filter(Boolean);
  const cuoi = 'Bạn trả tiền khi nhận cơm. Đây là thư tự động, bạn không cần trả lời.';
  return {
    chuDe: `Hóa đơn phiếu số ${d.so}, ${tenBuoi(d)}`,
    chu: [`KHAY XANH - HÓA ĐƠN PHIẾU SỐ ${d.so}`, '', ...tin.map(([a, b]) => `${a}: ${b}`), '', ...dong.map(([ten, phu, so]) => `${ten}: ${tien(so)}${phu ? `\n  ${phu}` : ''}`), '', `TỔNG: ${tien(d.tong)}`, '', nhan, cuoi, '', ...chan].join('\n'),
    html: `<!doctype html><html lang="vi"><body style="margin:0;background:#eef3ea;font-family:'Segoe UI',Roboto,Arial,sans-serif;color:#0b3d20">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="padding:18px 24px;background:#0f5a28;border-bottom:5px solid #ffc91f;color:#ffffff;font-size:20px;font-weight:800">Khay Xanh</td></tr>
<tr><td style="padding:22px 24px 6px"><div style="font-size:15px;color:#4d6455">Hóa đơn, phiếu số</div><div style="font-size:46px;line-height:1.1;font-weight:800">${d.so}</div>
${tin.map(([a, b]) => `<div style="margin-top:8px;font-size:15px;line-height:1.45"><span style="color:#4d6455">${a}:</span> <b>${sach(b)}</b></div>`).join('')}</td></tr>
<tr><td style="padding:14px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #d9e2d5">
${dong.map(([ten, phu, so]) => `<tr><td style="padding:12px 12px 12px 0;border-bottom:1px solid #d9e2d5;font-size:15px;line-height:1.45"><b>${sach(ten)}</b>${phu ? `<br><span style="color:#4d6455">${sach(phu)}</span>` : ''}</td><td align="right" valign="top" style="padding:12px 0;border-bottom:1px solid #d9e2d5;font-size:15px;white-space:nowrap">${tien(so)}</td></tr>`).join('')}
<tr><td style="padding:14px 0;font-size:16px;font-weight:700">Trả khi nhận</td><td align="right" style="padding:14px 0;font-size:24px;font-weight:800;white-space:nowrap">${tien(d.tong)}</td></tr></table></td></tr>
<tr><td style="padding:0 24px 22px;font-size:15px;line-height:1.5">${sach(nhan)}<br><span style="color:#4d6455">${cuoi}${chan.length ? `<br>${chan.map(sach).join('<br>')}` : ''}</span></td></tr>
</table></td></tr></table></body></html>`,
  };
}

// ---------- Hàng chờ ----------
// Đơn có email mà thu_luc còn trống là chưa gửi. Máy tắt giữa chừng hay hộp thư điền sau thì bật lên gửi tiếp, trong vòng một ngày.
const CHO = "SELECT id, email FROM don WHERE email <> '' AND thu_luc IS NULL AND trang_thai <> 'huy' AND sua_luc > ?";
const hanGui = () => bayGio() - 864e5;
const thuLai = new Map(); // id đơn -> { lan, sau }: gửi hỏng thì đợi lâu dần rồi thử lại
const MOI_NGAY = 12; // một địa chỉ nhận nhiều nhất chừng này thư một ngày, để không ai mượn web làm đầy hộp thư người khác
const daGui = { ngay: '', dem: new Map() };
function conLuot(email) {
  const nay = new Date().toDateString();
  if (daGui.ngay !== nay) { daGui.ngay = nay; daGui.dem.clear(); }
  return (daGui.dem.get(email) ?? 0) < MOI_NGAY;
}
let nghiDen = 0; // hộp thư không nhận mật khẩu thì nghỉ mười phút mới thử lại, thử dồn thì Google khoá hộp thư
let loiCuoi = '';
let dangGui = false;
let goiLai = false; // đang gửi dở mà có đơn mới thì gửi xong lượt này chạy tiếp lượt nữa, khỏi đợi nhịp sau
export async function guiHangCho() {
  const h = docHop();
  if (!h || nghiDen > Date.now()) return;
  if (dangGui) { goiLai = true; return; }
  dangGui = true;
  goiLai = false;
  try {
    for (const { id, email } of nhieu(`${CHO} ORDER BY id`, hanGui())) {
      const cu = thuLai.get(id);
      if (cu && cu.sau > Date.now()) continue;
      if (!conLuot(email)) { thuLai.set(id, { lan: 0, sau: Date.now() + 36e5 }); continue; }
      const thu = hoaDon(motDon(id, true));
      try {
        await guiThu(h, { den: email, ...thu });
        daGui.dem.set(email, (daGui.dem.get(email) ?? 0) + 1);
        if (hoaDon(motDon(id, true)).chu === thu.chu) chay('UPDATE don SET thu_luc = ? WHERE id = ?', Date.now(), id); // trong lúc gửi mà đơn vừa sửa thì để trống, lượt sau gửi bản mới
        thuLai.delete(id);
        loiCuoi = '';
      } catch (e) {
        loiCuoi = e.message;
        console.error(`Chưa gửi được hóa đơn của đơn ${id}: ${e.message}`);
        if (e.matKhau) { nghiDen = Date.now() + 6e5; break; }
        const lan = (cu?.lan ?? 0) + 1;
        thuLai.set(id, { lan, sau: lan > 6 || e.hanCuoi ? Infinity : Date.now() + Math.min(30, 2 ** lan / 2) * 60000 });
      }
    }
  } finally { dangGui = false; }
  if (goiLai) nhacGui();
}
/** Có đơn mới hay vừa điền hộp thư: gửi luôn, không bắt người đặt chờ. */
export const nhacGui = () => { setImmediate(() => { guiHangCho().catch((e) => console.error('Gửi hóa đơn gặp trục trặc:', e.message)); }); };
export const batGuiThu = () => { setInterval(nhacGui, 30000).unref(); nhacGui(); };

// ---------- Trang Quản trị ----------
export function xemGuiThu() {
  const h = docHop();
  return { email: h?.email ?? '', bat: Boolean(h), tuBien: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS), loi: loiCuoi, cho: mot(`SELECT COUNT(*) AS n FROM (${CHO})`, hanGui()).n };
}
export function ghiGuiThu(toi, yc) {
  if (xemGuiThu().tuBien) throw new Loi(409, 'Hộp thư gửi đang lấy theo biến môi trường SMTP_USER nên không sửa ở đây được.');
  const email = chuoi(yc.email, 121).toLowerCase();
  const cu = docHop();
  const matKhau = typeof yc.matKhau === 'string' ? yc.matKhau.replace(/\s/g, '') : ''; // Google ghi mật khẩu ứng dụng thành bốn cụm cách nhau
  if (!email) { rmSync(TEP, { force: true }); hop = null; ghiNhatKy(toi, 'Tắt gửi hóa đơn qua email'); return xemGuiThu(); }
  const o = {};
  if (!laThu(email)) o.email = 'Nhập địa chỉ Gmail đầy đủ, ví dụ cangtin@gmail.com.';
  if (!matKhau && email !== cu?.email) o.matKhau = 'Nhập mật khẩu ứng dụng của hộp thư này.';
  else if (matKhau.length > 200) o.matKhau = 'Mật khẩu dài quá 200 ký tự.';
  if (Object.keys(o).length) throw loiO(o);
  hop = { email, matKhau: matKhau || cu.matKhau };
  writeFileSync(TEP, JSON.stringify(hop), { mode: 0o600 });
  loiCuoi = '';
  nghiDen = 0;
  thuLai.clear();
  ghiNhatKy(toi, 'Sửa hộp thư gửi hóa đơn', email);
  nhacGui();
  return xemGuiThu();
}
/** Gửi một hóa đơn mẫu để biết hộp thư đã chạy chưa. */
export async function thuGuiThu(toi, { den }) {
  const h = docHop();
  if (!h) throw new Loi(409, 'Điền hộp thư gửi và bấm Lưu trước đã.');
  const nhan = chuoi(den, 121).toLowerCase() || h.email;
  if (!laThu(nhan)) throw loiO({ den: 'Nhập email có dạng ten@gmail.com.' });
  const mau = { so: 1, ngay: '2026-12-28', ca: 'trua', kieu: 'quay', me: { tu: '11:15', den: '12:00' }, noi: 'Quầy căng tin', ghiChu: '', suat: 1, phi: 0, tienShip: 0, tong: 30000, dong: [{ loai: 'suat', ten: 'Khay cơm', cua: '', sl: 1, gia: 30000, chiTiet: 'Cơm trắng, trứng cút kho, rau muống xào tỏi' }] };
  try { await guiThu(h, { den: nhan, ...hoaDon(mau), chuDe: 'Thư thử hóa đơn Khay Xanh' }); } catch (e) { loiCuoi = e.message; throw new Loi(409, e.message); } // không trả 502: Cloudflare đứng giữa sẽ thay bằng trang lỗi của nó
  loiCuoi = '';
  nghiDen = 0;
  nhacGui();
  return { den: nhan };
}
