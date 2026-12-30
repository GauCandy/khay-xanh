// Hiệu ứng nhận diện: ảnh món bay từ chỗ vừa chạm vào đúng ngăn của khay.
export const giamChuyenDong = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const THOI_GIAN = 450;

/**
 * @param {string} src     đường dẫn ảnh
 * @param {DOMRect} tu     khung ảnh lúc chạm
 * @param {DOMRect} toi    khung ngăn khay
 * @param {number} tre     bay sau bao nhiêu ms (khi xếp nhiều món)
 */
export function bay(src, tu, toi, tre = 0) {
  return new Promise((xong) => {
    // Hộp ngoài đi ngang, ảnh bên trong đi dọc: hai nhịp khác nhau tạo thành đường cong.
    // Ảnh thu nhỏ sớm hơn lúc rơi để không che màn hình.
    const hop = document.createElement('div');
    const anh = new Image();
    anh.src = src;
    anh.alt = '';
    hop.className = 'bay';
    Object.assign(hop.style, { left: `${tu.left}px`, top: `${tu.top}px`, width: `${tu.width}px`, height: `${tu.height}px` });
    hop.append(anh);
    document.getElementById('lop-bay').append(hop);

    const ngang = toi.left + toi.width / 2 - (tu.left + tu.width / 2);
    const doc = toi.top + toi.height / 2 - (tu.top + tu.height / 2);
    const co = Math.max(0.05, (toi.height * 1.15) / tu.height);
    const nhip = { duration: THOI_GIAN, delay: tre, fill: 'both' };
    hop.animate([{ transform: 'none' }, { transform: `translateX(${ngang}px)` }], { ...nhip, easing: 'cubic-bezier(0.3, 0.2, 0.6, 1)' });
    anh.animate([{ scale: 1 }, { scale: co }], { ...nhip, easing: 'cubic-bezier(0.25, 0.6, 0.5, 1)' });
    const roi = anh.animate([{ translate: '0 0' }, { translate: `0 ${doc}px` }], { ...nhip, easing: 'cubic-bezier(0.45, -0.32, 0.75, 0.75)' });

    let daXong = false;
    const ket = () => {
      if (daXong) return;
      daXong = true;
      hop.remove();
      xong();
    };
    roi.finished.then(ket, ket);
    setTimeout(ket, THOI_GIAN + tre + 250); // phòng khi trình duyệt tạm dừng hoạt cảnh
  });
}
