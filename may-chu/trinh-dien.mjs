// Bật web để trình bày: npm run trinh-dien
//   Dữ liệu mẫu riêng trong du-lieu-trinh-dien, không đụng dữ liệu thật. Tắt hết lỗi cố ý. Giờ trong web là 14:20 của ngày bán gần nhất:
//   buổi trưa đã giao xong nên có doanh thu, buổi tối còn đang nhận đơn. Muốn trình bày lúc đang nhận cơm trưa thì thêm --trua (9:00 sáng).
//   --moi: tạo lại dữ liệu từ đầu, ví dụ sau khi tập dượt.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = fileURLToPath(new URL('..', import.meta.url));
const duLieu = process.env.DU_LIEU || join(GOC, 'du-lieu-trinh-dien');
mkdirSync(duLieu, { recursive: true });

// Chủ nhật căng tin nghỉ thì trình bày như đang là thứ Hai
const vn = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
let ngay = Date.now();
while (new Date(`${vn(ngay)}T00:00:00Z`).getUTCDay() === 0 || vn(ngay).endsWith('-01-01')) ngay += 864e5;
const gio = process.argv.includes('--trua') ? '09:00' : '14:20';
Object.assign(process.env, { DU_LIEU: duLieu, GIO_GIA: `${vn(ngay)}T${gio}`, LOI_CO_Y: 'tat', NGHE_IPV4: '1', TRINH_DIEN: '1', PORT: process.env.PORT || '3100' });

// Dữ liệu tạo cho hôm trước thì buổi hôm nay trống trơn, nên sang ngày khác là tạo lại
const moc = join(duLieu, 'moc.txt');
const cu = existsSync(moc) ? readFileSync(moc, 'utf8') : '';
if (cu !== process.env.GIO_GIA || process.argv.includes('--moi')) {
  console.log('Đang tạo dữ liệu mẫu cho buổi trình bày, chờ chừng nửa phút.');
  execFileSync(process.execPath, ['may-chu/mau-thu.mjs', ...(existsSync(join(duLieu, 'khay-xanh.db')) ? ['--lam-lai'] : [])], { cwd: GOC, env: process.env, stdio: 'inherit' });
  writeFileSync(moc, process.env.GIO_GIA);
}
await import('../server.mjs');
