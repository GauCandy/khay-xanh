// Sinh tranh món ăn: mỗi món một file tools/art/mon/<id>.mjs, xuất default là hàm trả về chuỗi SVG.
//   node tools/build-art.mjs                 vẽ lại tất cả
//   node tools/build-art.mjs --only id,id    chỉ vẽ vài món
// Xong thì chạy tools/anh-webp.mjs để đổi sang WebP cho trang web.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DISHES } from '../public/js/menu.js';

const src = (id) => new URL(`./art/mon/${id}.mjs`, import.meta.url);
const out = (id) => new URL(`./art/svg/${id}.svg`, import.meta.url);
mkdirSync(new URL('./art/svg/', import.meta.url), { recursive: true });

const flag = process.argv.indexOf('--only');
const only = flag > 0 ? process.argv[flag + 1].split(',').map((s) => s.trim()) : null;
const ids = only ?? DISHES.map((d) => d.id);
const missing = [];
let failed = 0;

for (const id of ids) {
  if (!existsSync(fileURLToPath(src(id)))) {
    missing.push(id);
    continue;
  }
  try {
    const svg = (await import(src(id))).default();
    const bad = svg.match(/NaN|undefined|<filter|<image|(?:href|src)="(?!#)/);
    if (!svg.startsWith('<svg') || bad) throw new Error(`SVG không hợp lệ (${bad?.[0] ?? 'thiếu thẻ svg'})`);
    writeFileSync(fileURLToPath(out(id)), svg);
    const kb = Buffer.byteLength(svg) / 1024;
    console.log(`${id}  ${kb.toFixed(1)} KB${kb > 60 ? '  QUÁ NẶNG' : ''}`);
  } catch (err) {
    failed++;
    console.error(`${id}  LỖI: ${err.message}`);
  }
}
if (missing.length) console.warn(`Chưa có tranh (${missing.length}): ${missing.join(', ')}`);
process.exitCode = failed ? 1 : 0;
