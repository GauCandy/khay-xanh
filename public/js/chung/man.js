// Trang đặt cơm có hai giao diện riêng: máy tính (index.html) và điện thoại (dien-thoai/index.html), cùng nằm ở địa chỉ "/".
// Máy chủ đoán theo loại máy (server.mjs). Đoán sai, hay cửa sổ bị kéo hẹp lại, thì tệp này ghi lại lựa chọn đúng rồi mở lại trang.
// Khay đang chọn nằm trong máy nên mở lại không mất. Muốn xem bản điện thoại trên máy tính thì mở thẳng /dien-thoai/.
(() => {
  if (!/^\/(index\.html)?$/.test(location.pathname)) return;
  const dangMo = document.documentElement.dataset.man;
  const hep = matchMedia('(max-width: 699px)');
  const cham = matchMedia('(pointer: coarse)');
  const xem = () => {
    const nen = hep.matches || (cham.matches && Math.min(screen.width, screen.height) < 600) ? 'dt' : 'mt'; // điện thoại xoay ngang vẫn là điện thoại
    if (nen === dangMo) return;
    document.cookie = `man=${nen};path=/;samesite=lax`;
    if (!document.cookie.includes(`man=${nen}`)) return; // không ghi được thì thôi, kẻo mở lại mãi
    location.reload();
  };
  xem();
  // Đợi người dùng kéo xong hãy đổi. In trang hay chụp cả trang làm bề ngang đổi thoáng qua rồi về như cũ, lúc đó thì thôi.
  let cho;
  hep.addEventListener('change', () => { clearTimeout(cho); cho = setTimeout(xem, 400); });
})();
