// Bấm đúp vào nút có mở hộp: cú đầu mở hộp, cú sau rơi ra nền mờ làm hộp đóng ngay, hoặc rơi trúng một nút trong hộp. Người bấm chỉ thấy nút như không chạy.
// Nên cú bấm nào vừa làm hộp hiện ra thì cú kế tiếp ở đúng chỗ đó trong nửa giây bị bỏ qua. Bấm bằng phím thì detail là 0, không tính.
let truoc = null; // cú bấm vừa rồi: lúc nào, ở đâu, khi ấy hộp nào đang mở
addEventListener('click', (e) => {
  const hop = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (e.detail && hop && truoc && hop !== truoc.hop && e.timeStamp - truoc.luc < 500 && Math.hypot(e.clientX - truoc.x, e.clientY - truoc.y) < 30) { e.stopImmediatePropagation(); e.preventDefault(); return; }
  truoc = { luc: e.timeStamp, x: e.clientX, y: e.clientY, hop };
}, true);
