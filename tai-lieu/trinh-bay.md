# Trình bày web trong khoảng 6 phút

## Chuẩn bị

1. Trên máy sẽ chiếu, mở thư mục web rồi chạy:

```powershell
npm run trinh-dien
```

   Lệnh này dùng dữ liệu mẫu riêng, tắt các lỗi để dành cho tester, và cho web tưởng đang là 14:20: buổi trưa đã giao xong nên có doanh thu, buổi tối còn nhận đơn. Đã tập dượt thì ngay trước giờ trình bày phải chạy `npm run trinh-dien -- --moi` rồi đăng nhập lại các máy, mật khẩu cũng đổi. Quên bước này thì sinhvien1 có thể đã đủ 3 đơn tối nay, không đặt được ngay từ phần đầu.
2. Cửa sổ lệnh in ra địa chỉ "Cùng wifi". Điện thoại bắt cùng wifi thì mở địa chỉ đó. Windows hỏi cho Node.js qua tường lửa thì bấm cho phép mạng riêng.
3. Mật khẩu nằm trong `du-lieu-trinh-dien/tai-khoan-thu.txt`. Đăng nhập sẵn trước giờ trình bày, mỗi vai một trình duyệt hoặc một cửa sổ ẩn danh, vì chung một trình duyệt thì vai sau đẩy vai trước ra.
4. Trang lấy phông chữ từ mạng, nên mở sẵn một lượt lúc còn mạng.
5. Dữ liệu này có sẵn một tài khoản ngân hàng mẫu, số toàn 0, để màn Giao cơm mở được mã chuyển khoản. Đừng chuyển tiền thật vào đó. Mã tải từ trang VietQR nên máy phải có mạng, hãy mở thử một lần trước giờ trình bày.
6. Chuông báo phiếu mới lúc đầu đang tắt. Trên máy chiếu, ở màn Bếp, bấm nút Bật trên dải "Đang tắt tiếng báo phiếu mới", đặt thử một đơn để nghe tiếng và chỉnh loa.

| Máy | Mở trang | Vai |
|---|---|---|
| Điện thoại 1 | `/` | sinhvien1@khayxanh.test |
| Máy chiếu | `/nhan-vien/`, màn Bếp | bep |
| Điện thoại 2 | `/nhan-vien/`, màn Giao cơm | ship |
| Tab thứ hai trên máy chiếu, cửa sổ ẩn danh | `/quan-tri/` | quantri |

## Đi theo mạch này

1. **Đặt cơm (điện thoại 1).** Chọn món vào khay cho đủ suất 30.000đ, món nhảy từ chậu sang khay. Lấy thêm một ly Trà Thái, ít đá, 50% đường, thêm trân châu. Chọn nơi nhận, đặt.
2. **Bếp nhận phiếu (máy chiếu).** Phiếu vàng hiện ra kèm chuông, ly nước ghi đúng kiểu pha. Bấm đóng hộp rồi đóng xong. Điện thoại 1 đổi bước theo.
3. **Giao và thu tiền (điện thoại 2).** Nhận phiếu, thấy nơi nhận và số tiền phải thu, bấm đã giao, thu tiền mặt.
4. **Tiền về sổ (máy chiếu, cửa sổ quản trị).** Chuyển sang cửa sổ quản trị là trang Hôm nay lấy số mới, để yên thì khoảng 5 giây tự đổi. Chỉ vào dòng Đã thu: tăng đúng số vừa thu. Mục Tiền nộp ghi người giao còn cầm bao nhiêu. Dưới tiêu đề hiện chữ mất kết nối, hay đợi 10 giây chưa đổi, thì tải lại trang.
5. **Căng tin đổi món.** Ở màn Lên món, báo hết một món rồi cho xem điện thoại 1: để yên trang chọn món, khoảng 10 giây sau món đó ghi Hết. Đợi một nhịp rồi hãy nói. Chụp ảnh một món đăng lên.

## Phòng khi trục trặc

- Phiếu chưa hiện thì kéo tải lại trang, dữ liệu nằm ở máy chủ nên không mất.
- Điện thoại không vào được địa chỉ cùng wifi thì dùng luôn máy chiếu: thu cửa sổ hẹp lại là trang tự đổi sang giao diện điện thoại.
- Thu nhầm tiền thì bấm Hoàn tác trong hai phút.
- Muốn cho thấy web có thật ngoài mạng thì để tới cuối hãy mở https://khayxanh.gatecat.net. Bản đó chạy giờ thật và dữ liệu thật, nên chỉ mở cho xem, đừng đặt thử.
