// Đổi tranh SVG thành WebP. Chạy lệnh này sẽ thay ảnh chụp thật bằng tranh vẽ.
//   node tools/anh-webp.mjs [--only id,id]
// Mỗi món có ba cỡ trong public/img/mon/: nho/ (240px), vua/ (480px), lon/ (900px).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moTrinhDuyet } from './trinh-duyet.mjs';

const SVG = fileURLToPath(new URL('./art/svg/', import.meta.url));
const RA = fileURLToPath(new URL('../public/img/mon/', import.meta.url));
const CO = [[240, 'nho', 0.8], [480, 'vua', 0.72], [900, 'lon', 0.68]];

const co = process.argv.indexOf('--only');
const chi = co > 0 ? new Set(process.argv[co + 1].split(',')) : null;
const ids = readdirSync(SVG).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).filter((id) => !chi || chi.has(id));
for (const [, ten] of CO) mkdirSync(join(RA, ten), { recursive: true });

const web = await moTrinhDuyet();
try {
  for (const id of ids) {
    const nguon = `data:image/svg+xml;base64,${readFileSync(join(SVG, `${id}.svg`)).toString('base64')}`;
    for (const [px, ten, chatLuong] of CO) {
      const kq = await web.chay(`(async () => {
        const i = new Image(${px}, ${px}); i.src = ${JSON.stringify(nguon)}; await i.decode();
        const c = document.createElement('canvas'); c.width = c.height = ${px};
        c.getContext('2d').drawImage(i, 0, 0, ${px}, ${px});
        return c.toDataURL('image/webp', ${chatLuong});
      })()`);
      writeFileSync(join(RA, ten, `${id}.webp`), Buffer.from(kq.split(',')[1], 'base64'));
    }
  }
  console.log(`Đã đổi ${ids.length} tranh sang WebP.`);
} finally {
  await web.dong();
}
