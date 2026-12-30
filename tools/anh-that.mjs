// Tải ảnh chụp thật từ Wikimedia Commons, cắt vuông quanh món ăn và xuất WebP ba cỡ.
//   node tools/anh-that.mjs [--only id,id]
// Danh sách ảnh ở tools/anh-that.json. Mỗi món: url, trang (nguồn), tacGia, giayPhep và khung cắt:
//   x, y: tâm khung cắt (0 đến 1); rong: cạnh khung so với cạnh ngắn của ảnh (1 là lấy hết).
// Ảnh gốc giữ trong tools/anh-goc/ để lần sau không tải lại. Trang ghi nguồn public/nguon-anh.html cũng được viết lại.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DISH_BY_ID } from '../public/js/menu.js';
import { moTrinhDuyet } from './trinh-duyet.mjs';

const DAY = fileURLToPath(new URL('.', import.meta.url));
const GOC = join(DAY, 'anh-goc');
const RA = join(DAY, '../public/img/mon');
const CO = [[240, 'nho', 0.8], [480, 'vua', 0.78], [900, 'lon', 0.76]];

const ds = JSON.parse(readFileSync(join(DAY, 'anh-that.json'), 'utf8'));
const co = process.argv.indexOf('--only');
const ids = co > 0 ? process.argv[co + 1].split(',') : Object.keys(ds);
mkdirSync(GOC, { recursive: true });
for (const [, ten] of CO) mkdirSync(join(RA, ten), { recursive: true });

const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
async function tai(url) {
  for (let lan = 0; lan < 6; lan++) {
    await nghi(700); // tải từ từ, đúng quy định của Wikimedia
    const r = await fetch(url, { headers: { 'User-Agent': 'image-fetch-script/1.0' } });
    if (r.ok && r.headers.get('content-type')?.startsWith('image/')) return Buffer.from(await r.arrayBuffer());
    if (r.status !== 429 && r.status < 500) throw new Error(`HTTP ${r.status}`);
    await nghi((Number(r.headers.get('retry-after')) || 10) * 1000 + 1000);
  }
  throw new Error('máy chủ ảnh đang bận');
}

const web = await moTrinhDuyet();
const loi = [];
const tong = {};
try {
  for (const id of ids) {
    const { url, x = 0.5, y = 0.5, rong = 1 } = ds[id];
    const tep = join(GOC, `${id}${/\.png$/i.test(url) ? '.png' : '.jpg'}`);
    try {
      if (!existsSync(tep) || !existsSync(`${tep}.txt`) || readFileSync(`${tep}.txt`, 'utf8') !== url) {
        writeFileSync(tep, await tai(url));
        writeFileSync(`${tep}.txt`, url);
      }
      const nguon = `data:image/${tep.endsWith('.png') ? 'png' : 'jpeg'};base64,${readFileSync(tep).toString('base64')}`;
      const kq = await web.chay(`(async () => {
        const i = new Image(); i.src = ${JSON.stringify(nguon)}; await i.decode();
        const canh = Math.min(i.naturalWidth, i.naturalHeight) * ${rong};
        const kep = (v, max) => Math.max(0, Math.min(v, max));
        const sx = kep(i.naturalWidth * ${x} - canh / 2, i.naturalWidth - canh), sy = kep(i.naturalHeight * ${y} - canh / 2, i.naturalHeight - canh);
        return ${JSON.stringify(CO)}.map(([px, , q]) => {
          const c = document.createElement('canvas'); c.width = c.height = px;
          const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
          g.drawImage(i, sx, sy, canh, canh, 0, 0, px, px);
          return c.toDataURL('image/webp', q);
        });
      })()`);
      kq.forEach((d, k) => {
        const b = Buffer.from(d.split(',')[1], 'base64');
        writeFileSync(join(RA, CO[k][1], `${id}.webp`), b);
        (tong[CO[k][1]] ??= []).push(b.length);
      });
    } catch (e) {
      loi.push(`${id}: ${e.message}`);
    }
  }
} finally {
  await web.dong();
}
const e = (s) => String(s).replace(/[&<>"]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[k]);
const hang = Object.entries(ds).filter(([id]) => DISH_BY_ID.has(id)).map(([id, a]) => `    <li><img src="img/mon/nho/${id}.webp?v=2" alt="" width="64" height="64" loading="lazy"><div><b>${e(DISH_BY_ID.get(id).name)}</b><span>${e(a.tacGia)}, ${e(a.giayPhep)}</span><a href="${e(a.trang)}" target="_blank" rel="noopener">Xem ảnh gốc</a></div></li>`);
writeFileSync(join(DAY, '../public/nguon-anh.html'), `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Nguồn ảnh, Khay Xanh</title>
  <link rel="icon" href="img/khay-xanh.svg" type="image/svg+xml">
  <link rel="stylesheet" href="css/tokens.css">
  <style>
    main { max-width: 1040px; margin: 0 auto; padding: 32px 20px 56px; }
    h1 { font-size: 2rem; line-height: 1.2; }
    p { margin: 8px 0 24px; max-width: 65ch; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px 24px; }
    li { display: flex; gap: 14px; align-items: center; min-width: 0; }
    img { border-radius: 14px; flex: none; }
    div { min-width: 0; display: grid; line-height: 1.35; overflow-wrap: anywhere; }
    span { font-size: .9375rem; color: var(--chu-phu); }
    a { color: var(--la-vua); font-size: .9375rem; }
  </style>
</head>
<body>
  <main>
    <h1>Nguồn ảnh món ăn</h1>
    <p>Ảnh lấy từ Wikimedia Commons theo giấy phép ghi bên dưới, đã cắt và đổi kích thước. Ảnh chỉ minh hoạ, món thật ở quầy có thể khác. Hình món ở trang đặt cơm là hình dựng 3D, không phải ảnh chụp. <a href="./">Quay lại Khay Xanh</a></p>
    <p>Ảnh quầy, cây thông, ô bếp, bảng phấn và nhà ăn chụp tại Ctech Canteen, đã cắt và chỉnh màu. Hậu cảnh ảnh nhà ăn đã làm mờ.</p>
    <ul>
${hang.join('\n')}
    </ul>
  </main>
</body>
</html>
`);
for (const [ten, v] of Object.entries(tong)) console.log(`${ten}: ${v.length} ảnh, trung bình ${(v.reduce((a, b) => a + b, 0) / v.length / 1024).toFixed(1)} KB`);
if (loi.length) { console.error(`Lỗi ${loi.length} món:\n${loi.join('\n')}`); process.exitCode = 1; }
