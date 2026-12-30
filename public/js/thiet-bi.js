// Chọn giao diện theo màn hình. Nạp dạng script thường ở đầu trang để chuyển trước khi vẽ.
// Người dùng tự chọn bằng ?ban=pc hoặc ?ban=m thì giữ lựa chọn đó trong phiên.
(function () {
  var KEY = 'khay-xanh:ban';
  var params = new URLSearchParams(location.search);
  var chosen = params.get('ban');
  try {
    if (chosen === 'pc' || chosen === 'm') sessionStorage.setItem(KEY, chosen);
    else if (chosen === 'tu-dong') sessionStorage.removeItem(KEY);
    chosen = sessionStorage.getItem(KEY);
  } catch (e) { /* trình duyệt chặn lưu trữ: chỉ dùng tham số trên địa chỉ */ }

  var here = document.documentElement.dataset.ban || '';
  function wanted() {
    if (chosen === 'pc' || chosen === 'm') return chosen;
    return matchMedia('(max-width: 820px)').matches ? 'm' : 'pc';
  }
  function go() {
    var next = wanted();
    if (next === here) return;
    location.replace(new URL((here ? '../' : './') + next + '/', location.href.split(/[?#]/)[0]).href + location.hash);
  }
  go();
  var timer;
  addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(go, 250);
  });
})();
