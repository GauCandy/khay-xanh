// Máy chủ của Khay Xanh: trả trang web và xử lý /api. Chỉ nghe trên IPv6, không cần cài thêm gói nào.
//   node server.mjs                 -> http://[::]:3000 (mọi địa chỉ IPv6 của máy)
//   HOST=::1 node server.mjs        -> chỉ máy này mở được
//   PORT=8080 node server.mjs       -> đổi cổng
//   DU_LIEU=/noi/khac node server.mjs -> đổi chỗ để cơ sở dữ liệu (mặc định là thư mục du-lieu)
//   node server.mjs --ban-that     -> tắt mọi lỗi cố ý để lại cho tester, dùng khi bán cơm thật
//   BAN_CU=1 node server.mjs        -> mở lại hai giao diện cũ /pc và /m
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, relative, sep } from 'node:path';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { THU_MUC, THU_MUC_ANH, banLuuMoiNhat, db, saoLuu } from './may-chu/csdl.mjs';
import { gieoLanDau } from './may-chu/mau.mjs';
import { GIO_GIA } from './may-chu/gio.mjs';
import { loi } from './may-chu/loi-co-y.mjs';
import { xuLyApi } from './may-chu/tuyen.mjs';
import { batGuiThu } from './may-chu/thu.mjs';

if (process.argv.includes('--ban-that')) process.env.LOI_CO_Y = 'tat';

const nen = promisify(gzip);
const daNen = new Map(); // đường dẫn -> { etag, body }

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const [TRANG_CHU, TRANG_DT, TRANG_LAC] = [join(ROOT, 'index.html'), join(ROOT, 'dien-thoai', 'index.html'), join(ROOT, 'khong-thay.html')];
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '::';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const BAN_CU = process.env.BAN_CU === '1';
const HINH_TAI_LEN = /^\/anh-mon\/([0-9a-f]{18}\.(?:webp|png|jpg))$/;

async function resolveFile(urlPath) {
  let path;
  try {
    path = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (path.includes('\0')) return null;
  const hinh = HINH_TAI_LEN.exec(path)?.[1];
  if (hinh) { const full = join(THU_MUC_ANH, hinh); try { return { full, info: await stat(full) }; } catch { return null; } }
  const full = normalize(join(ROOT, path));
  // Không cho đi ra ngoài thư mục public, không trả file ẩn. Windows coi "pc." là "pc" và "a.js:x" là luồng phụ của a.js nên chặn luôn.
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null;
  const phan = full.slice(ROOT.length).split(sep).filter(Boolean);
  if (phan.some((part) => part.startsWith('.') || /[. ]$|:/.test(part))) return null;
  if (!BAN_CU && /^(pc|m)$/i.test(phan[0] ?? '')) return null;
  try {
    const info = await stat(full);
    if (info.isFile()) return { full, info };
    if (info.isDirectory()) {
      const index = join(full, 'index.html');
      const indexInfo = await stat(index);
      if (indexInfo.isFile()) return { full: index, info: indexInfo };
    }
  } catch {
    // không có file
  }
  return null;
}

// Cloudflare và trình duyệt giữ js, css, ảnh lại nhiều giờ. Vì vậy trang gọi chúng qua /_<mã>/js/..., mã đổi mỗi khi có file đổi,
// nên sửa xong là người mở trang nhận bản mới ngay, còn chưa sửa thì khỏi tải lại.
const DUONG_BAN = /^\/_[0-9a-f]{10}(?=\/)/;
const dauTep = (tt) => `${tt.size}:${tt.mtimeMs}`;
/** Trả về { ma, dau } với dau là dấu của từng tệp lúc tính mã. */
async function tinhMaBan() {
  const bam = createHash('sha256');
  const dau = new Map();
  for (const muc of ['js', 'css', 'img']) {
    const tep = await readdir(join(ROOT, muc), { recursive: true, withFileTypes: true }).catch(() => []);
    for (const f of tep.filter((x) => x.isFile())) {
      const full = join(f.parentPath, f.name);
      const tt = await stat(full).catch(() => null); // tệp vừa bị xoá giữa lúc đang đọc
      if (!tt) continue;
      dau.set(full, dauTep(tt));
      bam.update(`${full}:${dauTep(tt)};`);
    }
  }
  return { ma: bam.digest('hex').slice(0, 10), dau };
}
let ban = { tinh: null, luc: -Infinity };
/** Tính lại nhiều nhất hai giây một lần. Nhiều người mở cùng lúc thì chờ chung một lần tính. */
const maBan = () => { if (performance.now() - ban.luc >= 2000) ban = { tinh: tinhMaBan(), luc: performance.now() }; return ban.tinh; };
/** Người mở đã có đúng bản này. Cloudflare nén lại thì đổi mã thành dạng W/"...". */
const daCo = (req, etag) => (req.headers['if-none-match'] ?? '').split(',').some((x) => x.trim().replace(/^W\//, '') === etag);

// Trang chỉ chạy mã của chính nó, của nút đăng nhập Google và phần thống kê Cloudflare tự chèn, và không cho trang khác nhúng vào khung.
const AN_TOAN = {
  'Content-Security-Policy': [
    "default-src 'self'", "script-src 'self' https://accounts.google.com/gsi/client https://static.cloudflareinsights.com", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style",
    'font-src https://fonts.gstatic.com', "img-src 'self' data: blob: https://img.vietqr.io", "connect-src 'self' https://accounts.google.com/gsi/ https://cloudflareinsights.com",
    'frame-src https://accounts.google.com/gsi/', "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups', // cửa sổ đăng nhập của Google cần gửi kết quả về trang
  // Nút đăng nhập Google cần biết trang gọi nó. Google yêu cầu đúng giá trị này khi chạy ở http://localhost.
  'Referrer-Policy': 'no-referrer-when-downgrade',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

async function traTrang(req, res, full, them, trangThai = 200) {
  const { ma } = await maBan();
  const body = Buffer.from((await readFile(full, 'utf8'))
    .replace(/\b(?:href|src|srcset)="[^"]*"/g, (o) => o.replace(/(?<="|, *)\/?(?=(?:js|css|img)\/)/g, `/_${ma}/`)));
  const etag = `"${createHash('sha256').update(body).digest('hex').slice(0, 16)}"`;
  const headers = { 'Content-Type': TYPES['.html'], ETag: etag, 'Cache-Control': 'no-cache', ...AN_TOAN, ...them };
  if (trangThai === 200 && daCo(req, etag)) { res.writeHead(304, headers).end(); return; }
  res.writeHead(trangThai, { ...headers, 'Content-Length': body.length }).end(req.method === 'HEAD' ? undefined : body);
}

/** Trang đặt cơm có giao diện riêng cho điện thoại, nằm cùng địa chỉ "/". Đoán theo loại máy; public/js/chung/man.js ghi cookie man khi đoán sai. */
function laDienThoai({ headers: h }) {
  const chon = /(?:^|;\s*)man=(dt|mt)(?:;|$)/.exec(h.cookie ?? '')?.[1];
  if (chon) return chon === 'dt';
  return h['sec-ch-ua-mobile'] ? h['sec-ch-ua-mobile'] === '?1' : /iPhone|iPod|Android.+Mobile|Mobile;.+Firefox/i.test(h['user-agent'] ?? '');
}

async function handle(req, res) {
  if (req.url.startsWith('/api/')) { await xuLyApi(req, res); return; }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const duong = req.url.split(/[?#]/, 1)[0];
  const maGoi = DUONG_BAN.exec(duong)?.[0].slice(2);
  const file = await resolveFile(duong.replace(DUONG_BAN, ''));
  if (!file) {
    if (req.headers.accept?.includes('text/html')) { await traTrang(req, res, TRANG_LAC, {}, 404); return; } // người gõ nhầm địa chỉ thì thấy một trang có lối về
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Không tìm thấy trang này.');
    return;
  }
  const { full, info } = file;
  if (full === TRANG_CHU) { await traTrang(req, res, laDienThoai(req) ? TRANG_DT : full, { Vary: 'Cookie, User-Agent, Sec-CH-UA-Mobile' }); return; }
  if (/\.html$/i.test(full) && !/^\/(pc|m)(\/|$)/i.test(duong)) {
    // Mở /quan-tri thì chuyển sang /quan-tri/. Địa chỉ mới tính từ thư mục thật, vì chép lại cái người ta gõ thì "//trang-khac/..." đẩy sang web khác.
    if (/[\\/]index\.html$/i.test(full) && !/\/(index\.html)?$/i.test(duong)) {
      res.writeHead(301, { Location: `/${relative(ROOT, dirname(full)).split(sep).map(encodeURIComponent).join('/')}/${/\?[^#]*/.exec(req.url)?.[0] ?? ''}` }).end();
      return;
    }
    await traTrang(req, res, full);
    return;
  }
  const type = TYPES[extname(full).toLowerCase()] || 'application/octet-stream';
  const etag = `"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}"`;
  const isImage = type.startsWith('image/');
  const banNay = maGoi ? await maBan() : null;
  const dungBan = banNay?.ma === maGoi && banNay?.dau.get(full) === dauTep(info); // mã cũ, mã bịa hay tệp vừa đổi sau lúc tính mã thì đừng để ai giữ lâu
  const headers = {
    'Content-Type': type,
    ETag: etag,
    // Địa chỉ có mã bản thì giữ hẳn một năm. Ảnh giữ một giờ. Còn lại hỏi lại mỗi lần, private để Cloudflare không giữ hộ.
    'Cache-Control': dungBan ? 'public, max-age=31536000, immutable' : isImage ? 'public, max-age=3600' : 'private, no-cache',
    'X-Content-Type-Options': 'nosniff',
    // Nút đăng nhập Google cần biết trang gọi nó. Google yêu cầu đúng giá trị này khi chạy ở http://localhost.
    'Referrer-Policy': 'no-referrer-when-downgrade',
    Vary: 'Accept-Encoding',
  };
  if (daCo(req, etag)) {
    res.writeHead(304, headers).end();
    return;
  }
  if (/^text\/|json|svg/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
    let ban = daNen.get(full);
    if (ban?.etag !== etag) {
      ban = { etag, body: await nen(await readFile(full)) };
      if (daNen.size >= 300) daNen.clear(); // Windows không phân biệt hoa thường nên một tệp có rất nhiều cách viết
      daNen.set(full, ban);
    }
    res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Content-Length': ban.body.length });
    res.end(req.method === 'HEAD' ? undefined : ban.body);
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Length': info.size });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  pipeline(createReadStream(full), res, () => {}); // người mở bỏ đi giữa chừng thì tệp cũng được đóng lại
}

await gieoLanDau();

const server = createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Cổng ${PORT} đang bị dùng, có thể web đang chạy ở cửa sổ khác. Muốn chạy thêm một bản thì đổi cổng, ví dụ:\n  ${process.platform === 'win32' ? `$env:PORT = "${PORT + 1}"; npm start` : `PORT=${PORT + 1} npm start`}`);
  } else {
    console.error(err.message);
  }
  process.exit(1);
});

const IPV4 = process.env.NGHE_IPV4 === '1'; // chỉ bật lúc trình bày, để điện thoại cùng wifi vào được
server.listen({ port: PORT, host: HOST, ipv6Only: !IPV4 }, () => {
  console.log(`Khay Xanh đang chạy${IPV4 ? '' : ' (chỉ IPv6)'}`);
  console.log(loi('*') ? '  Chế độ:        kiểm thử, có lỗi cố ý cho tester. Bán thật thì chạy: npm run ban-that' : '  Chế độ:        bán thật, đã tắt mọi lỗi cố ý');
  console.log(`  Dữ liệu:       ${THU_MUC}`);
  if (GIO_GIA) console.log(`  Giờ giả:       ${GIO_GIA} lúc bắt đầu chạy`);
  console.log(`  Máy này:       http://[::1]:${PORT}`);
  if (HOST !== '::') return;
  if (IPV4) for (const { address, family, internal } of Object.values(networkInterfaces()).flat()) if (family === 'IPv4' && !internal) console.log(`  Cùng wifi:     http://${address}:${PORT}`);
  const seen = new Set();
  for (const list of Object.values(networkInterfaces())) {
    for (const item of list ?? []) {
      const isGlobal = /^[23]/.test(item.address) && !item.address.startsWith('2001:0:');
      if (item.family !== 'IPv6' || item.internal || !isGlobal || seen.has(item.address)) continue;
      seen.add(item.address);
      console.log(`  Thiết bị khác: http://[${item.address}]:${PORT}`);
    }
  }
});

// Mỗi giờ chép dữ liệu ra du-lieu/sao-luu một lần nếu có gì thay đổi, nên máy hỏng thì mất nhiều nhất một giờ
let daLuu = null;
const luuNeuCan = async () => {
  const { doi } = db.prepare('SELECT total_changes() AS doi').get();
  const homNay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  if (daLuu === null && banLuuMoiNhat().includes(homNay)) daLuu = doi; // vừa bật lại máy trong ngày thì chưa cần thêm bản nữa
  if (doi === daLuu) return;
  try { await saoLuu(); daLuu = doi; } catch (e) { console.error('Không sao lưu được dữ liệu:', e.message); }
};
batGuiThu();
setTimeout(luuNeuCan, 5000).unref();
setInterval(luuNeuCan, 3600e3).unref();

// Tắt êm: không nhận thêm người, chờ các yêu cầu đang làm dở nhiều nhất 3 giây rồi đóng dữ liệu. SIGHUP là lúc đóng cửa sổ lệnh trên Windows.
let dangTat = false;
const tatHan = () => { try { db.close(); } catch { /* đã đóng */ } process.exit(0); };
for (const tin of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(tin, () => {
  if (dangTat) tatHan();
  dangTat = true;
  server.close(tatHan);
  setInterval(() => server.closeIdleConnections(), 100);
  setTimeout(tatHan, 3000);
});
