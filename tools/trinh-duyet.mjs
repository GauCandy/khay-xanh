// Mở Edge hoặc Chrome có sẵn trên máy ở chế độ ẩn để xử lý ảnh. Không cần cài thêm gói. Cần Node 22 trở lên.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DUONG_DAN = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

/** Trả về { chay(bieuThuc), dong() }. chay() tính một biểu thức JavaScript trong trang trống và trả kết quả. */
export async function moTrinhDuyet() {
  const exe = DUONG_DAN.find((p) => p && existsSync(p));
  if (!exe) throw new Error('Không tìm thấy Edge hoặc Chrome. Đặt BROWSER_PATH tới trình duyệt của bạn.');
  const hoSo = mkdtempSync(join(tmpdir(), 'xu-ly-anh-'));
  const may = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${hoSo}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const diaChi = await new Promise((ok) => {
    let b = '';
    may.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
  });
  const ws = new WebSocket(diaChi);
  await new Promise((ok) => { ws.onopen = ok; });
  let so = 0;
  let phien;
  const cho = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (!m.id) return;
    const { ok, loi } = cho.get(m.id);
    cho.delete(m.id);
    if (m.error) loi(new Error(m.error.message)); else ok(m.result);
  };
  const goi = (method, params = {}) => new Promise((ok, loi) => {
    cho.set(++so, { ok, loi });
    ws.send(JSON.stringify({ id: so, method, params, ...(phien && { sessionId: phien }) }));
  });
  const { targetId } = await goi('Target.createTarget', { url: 'about:blank' });
  phien = (await goi('Target.attachToTarget', { targetId, flatten: true })).sessionId;

  return {
    async chay(expression) {
      const { result, exceptionDetails } = await goi('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
    async dong() {
      ws.close();
      const xong = new Promise((ok) => may.once('exit', ok));
      may.kill();
      await xong;
      try { rmSync(hoSo, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows đang giữ file tạm */ }
    },
  };
}
