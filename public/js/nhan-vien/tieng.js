// Tiếng "tinh" khi có đơn mới. Trình duyệt chỉ cho phát sau khi người dùng đã chạm vào trang ít nhất một lần.
const KHOA = 'kx-nv-tieng';
let ngu = null;
let nhoTieng = null; // null là máy này chưa ai chọn bật hay tắt
try { nhoTieng = localStorage.getItem(KHOA); } catch { /* trình duyệt chặn lưu, coi như tắt */ }
let bat = nhoTieng === '1';

const mo = () => { ngu ??= new AudioContext(); if (ngu.state !== 'running') ngu.resume(); };
addEventListener('click', () => { if (bat) mo(); }); // màn cảm ứng: lúc mới đặt ngón tay xuống trình duyệt chưa cho phát tiếng

export const coTieng = () => bat;
/** Chuông đang tắt mà chưa ai bấm tắt: người đứng bếp có thể không biết là máy sẽ im. */
export const chuaChonTieng = () => nhoTieng === null;
export function doiTieng(moi = !bat) {
  bat = moi;
  nhoTieng = bat ? '1' : '0';
  try { localStorage.setItem(KHOA, nhoTieng); } catch { /* không nhớ được thì lần sau bật lại */ }
  if (bat) { mo(); tinh(); }
  return bat;
}
export function tinh() {
  if (!bat || !ngu || ngu.state === 'closed') return;
  const t = ngu.currentTime + 0.02;
  for (const [tan, to, lau] of [[1568, 0.22, 0.9], [3136, 0.08, 0.5]]) {
    const o = ngu.createOscillator();
    const g = ngu.createGain();
    o.frequency.value = tan;
    g.gain.setValueAtTime(to, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lau);
    o.connect(g).connect(ngu.destination);
    o.start(t);
    o.stop(t + lau);
  }
}
