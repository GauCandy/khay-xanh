# Khay Xanh

Web đặt cơm căng tin trường, bán trưa và tối từ thứ Hai tới thứ Bảy. Khách không cần tài khoản: chọn món vào khay trước, lúc đặt chỉ nhập email nhận hóa đơn, tự ra quầy lấy hoặc nhờ ship trong trường, nhận cơm rồi mới trả tiền. Địa chỉ: https://khayxanh.gatecat.net

| Trang | Địa chỉ | Dành cho |
|---|---|---|
| Đặt cơm | `/` | Sinh viên, giáo viên, khách không có tài khoản |
| Nhân viên | `/nhan-vien/` | Bếp và người giao cơm, cũng là chỗ lên món mỗi ngày |
| Quản trị | `/quan-tri/` | Quản lý căng tin: đơn, thực đơn, tài khoản, cài đặt |

Lần chạy đầu web có sẵn kho món, giá và tên tòa nhà để khỏi gõ lại từ đầu. Sai chỗ nào thì sửa ngay trong trang Quản trị, không phải sửa mã.

## Bản gộp có gì mới

Bản này ghép Khay Xanh với web CTECH Canteen của bạn cùng nhóm. Khung, cách bán theo suất và khay 3D là của Khay Xanh. Những thứ dưới đây lấy từ web kia hoặc làm thêm lúc ghép:

**Người đặt**

- Ly nước chọn được đá hay nóng, độ ngọt và món gọi thêm như trân châu, kem muối. Nước nào cũng có ảnh và lời tả.
- Tự ra quầy lấy thì không mất tiền ship. Giao tận phòng thì chạm vào tên phòng hay giao là điền xong.
- Đặt lộn chỗ hay lộn số điện thoại thì sửa ngay trong đơn, không phải huỷ rồi đặt lại.
- Đặt hộ nhiều người thì ghi tên từng khay. Bỏ nhầm món thì bấm Hoàn tác.
- Web nhớ nơi nhận lần trước. Cuối trang có địa chỉ căng tin và lời khen chê của khách.

**Nhân viên**

- Món hết giữa chừng thì gọi khách và ghi món thay ngay trên phiếu, tem và đơn của khách tự đổi theo.
- Chụp món vừa nấu bằng điện thoại, khách xem được ngay.
- Giao xong bấm một cái. Bấm nhầm thì tự gỡ trong 2 phút, không phải gọi quản trị.
- Khách ra quầy lấy có nhóm riêng, đưa cơm là xong.
- Nghỉ nhận đơn hôm nay bằng một nút, sang ngày sau web tự mở lại.

**Quản trị**

- Kho món cho biết món nào đang bán trưa nay, tối nay. Thêm món xong là bán được ngay.
- Lọc đơn theo ngày, buổi, trạng thái rồi tải về Excel.

## Giá và nơi nhận

| | |
|---|---|
| Suất 30.000đ | 3 món mặn, 1 rau, kèm cơm và canh |
| Suất 35.000đ | 4 món mặn, 1 rau, kèm cơm và canh |
| Cơm trắng | Khách chọn 1 hay 2 phần, hoặc không lấy, không tính thêm tiền |
| Canh | Khách tự chọn một loại, để trống là không lấy |
| Tự ra quầy lấy | Không mất tiền ship. Quầy ở tầng 1 nhà N05 |
| Nhận ở sảnh | 3.000đ một suất. Sảnh nhà N01 tới N05, quảng trường Hoa Sen, sân bóng đá |
| Giao tận phòng | 8.000đ một suất. Nhà N01 tới N04, ký túc xá ở tầng 3 nhà N02, thư viện và văn phòng khoa ở nhà N05 |
| Nước | 3.000đ tới 27.000đ, gọi thêm trân châu, thạch 5.000đ, kem muối 6.000đ |

Giá không cố định, quản trị đổi trong mục Thực đơn, thẻ Suất và giá. Web không ghi mỗi món mấy quả, mấy miếng, vì người ở quầy tự múc theo suất.

Văn phòng khoa chỉ giao cho giáo viên đã được xác nhận. Giá, tên nhà, danh sách phòng gợi ý đều sửa trong trang Quản trị: suất ở Thực đơn, mục Suất và giá; nước ở Thực đơn, mục Nước; nơi nhận ở Cài đặt, mục Nơi giao.

## Hai buổi mỗi ngày

| | Buổi trưa | Buổi tối |
|---|---|---|
| Chốt đơn | 10:30 | 16:00 |
| Giao cơm | 11:15 đến 12:45 | 17:00 đến 18:00 |
| Số suất nhận | 120 | 120 |

Căng tin nghỉ Chủ nhật và những ngày lễ đã ghi. Sửa các số này trong trang Quản trị, mục Cài đặt. Chỉ bán một buổi thì tắt buổi kia ở cùng chỗ đó.

Hôm nào nghỉ đột xuất thì bấm Nghỉ nhận đơn hôm nay ở màn Lên món, hoặc Thôi nhận đơn ở trang Quản trị. Khách chuyển sang đặt cho ngày bán kế tiếp, đơn đã nhận vẫn phải làm, qua ngày là web tự mở lại.

Mỗi buổi có số phiếu đếm từ 1, món đã lên, món hết và số suất riêng. Trong mã, một buổi viết gọn là `2026-12-28-trua` hay `2026-12-28-toi`, các hàm nằm trong `may-chu/gio.mjs`.

## Lên món

Món nằm sẵn trong kho, nhưng hôm nào có món gì thì nhân viên lên món đó. Mở trang Nhân viên, mục Lên món:

- **Món mặn, rau, canh** bán theo từng buổi. Bấm vào món là lên quầy cho buổi đang xem, bấm lần nữa là cất đi. Có ít nhất một món mặn thì khách mới đặt được buổi đó. Chưa có thì khách không thấy món nào.
- **Lấy như buổi trước** chép lại món của buổi gần nhất cùng ca, rồi thêm bớt vài món là xong.
- **Hình máy ảnh** cạnh món để chụp món thật vừa nấu. Khách bấm vào là xem được ảnh.
- **Nước** không lên theo buổi. Bật thì bán ở mọi buổi, hết mùa thì tắt, tới mùa bật lại.
- **Báo hết**, với nước là **Hết buổi này**, dùng khi bán giữa chừng mà hết, chỉ tính cho buổi đó.

Cất món hay tắt nước không đụng tới đơn đã đặt. Báo hết thì bếp được nhắc gọi khách của từng phiếu còn chờ món đó, gọi xong bấm Đổi món. Qua giờ chốt là web mở buổi kế tiếp, nên lên món cho buổi đó sớm một chút để khách đặt được ngay.

Thêm món mới, đổi giá, đổi hình hay ngừng hẳn một món thì làm trong trang Quản trị, mục Thực đơn. Ở đó quản trị cũng chọn được món bán trưa nay, tối nay ngay trong hộp sửa món. Với nước thì bật tắt được bốn thứ khách chọn: đá, uống nóng, độ ngọt, gọi thêm; và sửa danh sách món gọi thêm.

## Chạy

Cần Node.js 24 trở lên, không phải cài thêm gói nào.

```powershell
npm start
```

Mở `http://localhost:3000`. Máy chủ chỉ nghe trên IPv6; tên miền chạy qua Cloudflare Tunnel trỏ về cổng này.

**Có hai chế độ:**

| Lệnh | Khi nào dùng |
|---|---|
| `npm start` | Kiểm thử. Web có một số lỗi cố ý để tester tìm, xem `tai-lieu/dap-an-loi.md` |
| `npm run ban-that` | Bán cơm thật. Tắt hết lỗi cố ý |

Cửa sổ lệnh in ra đang ở chế độ nào.

### Lần đầu chạy

Máy chủ tự tạo cơ sở dữ liệu và một tài khoản quản trị. Tên đăng nhập và mật khẩu tạm nằm trong `du-lieu/tai-khoan-dau.txt`. Vào `/quan-tri/`, đổi mật khẩu rồi xoá tệp đó.

### Trình bày trước hội đồng

```powershell
npm run trinh-dien
```

Dữ liệu mẫu nằm riêng trong `du-lieu-trinh-dien`, chờ chừng nửa phút rồi mở `http://localhost:3100`. Thêm `-- --moi` để làm lại từ đầu sau khi tập dượt, `-- --trua` để trong web là 9:00 sáng. Mạch trình bày sáu phút và cách phòng trục trặc ghi ở `tai-lieu/trinh-bay.md`.

### Dữ liệu để thử

Đặt dữ liệu thử ở một thư mục riêng, đừng trộn vào dữ liệu thật:

```powershell
$env:DU_LIEU = "$HOME\khay-xanh-thu"; $env:PORT = "3100"
npm run mau-thu
npm start
```

Lệnh `mau-thu` thêm 9 tài khoản đủ các quyền và khoảng 420 đơn trưa và tối trong sáu tuần gần đây, mật khẩu ghi vào `tai-khoan-thu.txt` trong thư mục dữ liệu. Buổi trưa và buổi tối gần nhất được lên món sẵn. Chỉ thêm khi chưa có đơn nào. Muốn xoá sạch làm lại thì chạy `npm run mau-thu -- --lam-lai` (có sao lưu trước).

Dữ liệu mẫu tạo từ hồi web chỉ bán buổi trưa thì thêm đơn buổi tối bằng lệnh dưới đây. Đơn trưa, tài khoản và mật khẩu đã phát giữ nguyên, có sao lưu trước, chạy lại lần nữa cũng không thêm trùng.

```powershell
npm run mau-thu -- --them-toi
```

### Dọn dữ liệu mẫu

Web đã lỡ chạy với dữ liệu mẫu mà giờ bán thật thì chạy lệnh này, không cần tắt máy chủ:

```powershell
npm run xoa-mau
```

Lệnh bỏ đơn mẫu, món mẫu đã lên, khoản chi mẫu, tiền nộp của đơn mẫu và các khách mẫu. Đơn đặt bằng tài khoản thử (đuôi `@khayxanh.test`) cũng bị bỏ. Khách thật, đơn thật, khoản chi ghi từ trang Quản trị, kho món và cài đặt thì giữ nguyên. Đơn thử đặt bằng tài khoản Google thật thì web không phân biệt được, quản trị tự huỷ.

Các tài khoản thử vẫn còn sau lệnh trên. Cấp quyền Quản trị cho tài khoản thật của bạn trước, rồi bỏ nốt chúng bằng:

```powershell
npm run xoa-mau -- --ca-tai-khoan
```

Tài khoản thử nào đã làm đơn thật hay ghi khoản chi thật thì chỉ bị khoá lại, để sổ sách còn tên người. Chưa có quản trị thật thì lệnh từ chối và không đụng vào gì.

Mỗi lần chạy đều chép cả dữ liệu vào `du-lieu/sao-luu` trước, tên tệp bắt đầu bằng `truoc-khi-xoa-mau-`. Bản chép này không bị tự dọn, muốn quay lại thì khôi phục như mục Sao lưu.

### Lên bản mới

Tắt máy chủ, chép mã mới vào, giữ nguyên thư mục `du-lieu`, rồi chạy lại. Dữ liệu cũ tự nâng cấp ngay lúc bật. Có bảy lần nâng cấp, thiếu lần nào web chạy lần đó:

1. Tạo các bảng.
2. Tách buổi trưa và buổi tối. Mọi đơn, thực đơn và tiền nộp cũ thành buổi trưa.
3. Ghép với web CTECH Canteen:
   - Thêm chỗ ghi cách nhận của đơn, tuỳ chọn của ly nước, tên người ăn từng khay, lời tả và ảnh chụp của món. Đơn cũ không đổi gì.
   - 13 loại nước có sẵn được điền lời tả, ảnh và phần khách chọn được.
   - Còn nguyên ba suất tạm 25.000đ, 30.000đ, 35.000đ thì web ngừng bán ba suất đó và mở hai suất 30.000đ, 35.000đ. Đã tự sửa giá hay thêm suất thì web để yên, bạn đổi giá trong Suất và giá.
   - Còn nơi nhận mang tên tạm (Sảnh nhà A, KTX khu 1, Văn phòng thầy cô...) thì cất đi và thêm 15 nơi mang tên nhà thật. Nơi bạn đã tự đặt tên thì giữ nguyên. Đơn cũ vẫn ghi nơi cũ.
4. Thêm chỗ ghi món thay khi món khách đặt vừa hết, và dấu phiếu đã in tem.
5. Thêm chỗ ghi lời đánh giá đã ẩn khỏi trang chủ. Câu hỏi của Văn phòng khoa còn nguyên "Phòng nào?" thì đổi thành "Khoa hoặc phòng nào?".
6. Bỏ chỗ ghi khẩu phần từng món. Giá suất 32.400đ, 37.400đ thành 30.000đ, 35.000đ.
7. Thêm chỗ ghi email của khách không có tài khoản, và hóa đơn của đơn nào đã gửi.

Trước đây web mặc định nghỉ cả thứ Bảy, giờ chỉ nghỉ Chủ nhật. Chưa ai sửa ô này thì lên bản mới xong là web nhận đơn cho thứ Bảy. Không bán thứ Bảy thì bỏ chọn trong Cài đặt, mục Ngày nghỉ.

Bản trước coi buổi chưa chọn món là bán mọi món, bản này thì buổi đó chưa nhận đơn. Nên bật bản mới xong là vào lên món ngay cho các buổi đang nhận đơn.

Trước khi nâng cấp, máy chủ chép dữ liệu cũ vào `du-lieu/sao-luu`, tên tệp bắt đầu bằng `truoc-nang-cap-`. Bản chép này không bị tự dọn, thấy web chạy ổn vài hôm thì xoá tay. Nâng cấp hỏng giữa chừng thì máy chủ dừng lại và dữ liệu vẫn như cũ.

Muốn quay về bản cũ thì chép lại mã cũ, rồi khôi phục từ bản chép đó như mục Sao lưu bên dưới. Đơn đặt sau khi nâng cấp sẽ không còn.

### Trước khi bán thật

1. Đã có khách thật trong web thì dọn dữ liệu mẫu như mục trên rồi chạy `npm run ban-that`. Chưa có ai thì tắt máy chủ, đổi tên thư mục `du-lieu` để giữ lại dữ liệu thử, rồi chạy `npm run ban-that`: web bắt đầu với dữ liệu trống và một tài khoản quản trị mới.
2. Trong trang Quản trị: sửa món, giá, tên tòa nhà, giờ và số suất của từng buổi, số điện thoại căng tin, tài khoản nhận chuyển khoản.
3. Tạo tài khoản riêng cho từng nhân viên. Đừng dùng chung một tài khoản, vì đơn ghi tên người giao.
4. Lên món cho buổi trưa và buổi tối đầu tiên, tắt các loại nước chưa tới mùa.
5. Chép thư mục `du-lieu/sao-luu` sang ổ khác hoặc máy khác mỗi ngày.

### Biến môi trường

Đặt trong PowerShell trước khi chạy, có tác dụng tới khi đóng cửa sổ đó:

```powershell
$env:PORT = "3100"
```

| Tên | Ý nghĩa |
|---|---|
| `PORT` | Cổng, mặc định 3000 |
| `HOST` | `::1` thì chỉ máy này mở được. Mặc định `::`, mọi địa chỉ IPv6 của máy |
| `DU_LIEU` | Nơi để cơ sở dữ liệu, mặc định là thư mục `du-lieu` |
| `LOI_CO_Y` | `tat` thì tắt hết lỗi cố ý |
| `GIO_GIA` | Giờ giả để thử lúc giao thời, ví dụ `2026-12-28T10:28`. `npm run ban-that` bỏ qua biến này |
| `GOOGLE_CLIENT_ID` | Client ID để hiện nút đăng nhập Google. Không đặt thì nút này ẩn |
| `SMTP_USER`, `SMTP_PASS` | Hộp thư gửi hóa đơn. Đặt hai biến này thì trang Quản trị không sửa được hộp thư nữa |
| `SMTP_HOST`, `SMTP_PORT` | Máy chủ thư, mặc định là Gmail: `smtp.gmail.com`, cổng `465` |
| `BAN_CU` | `1` thì mở lại hai giao diện cũ |

## Quyền

| | Khách | Sinh viên, giáo viên | Nhân viên | Quản trị |
|---|---|---|---|---|
| Xem thực đơn | Có | Có | Có | Có |
| Chọn món vào khay | Có | Có | Có | Có |
| Đặt, xem, sửa nơi nhận, huỷ đơn của mình | Nhập email lúc đặt | Có | Có | Có |
| Lên món, chụp ảnh món, bật tắt nước, báo hết, nghỉ nhận đơn hôm nay, đóng hộp, giao cơm | | | Có | Có |
| Xem và lọc mọi đơn, thực đơn, tài khoản, cài đặt | | | | Có |

Giáo viên tự đăng ký thì chờ quản trị xác nhận mới nhận cơm ở Văn phòng khoa được. Quyền kiểm tra ở máy chủ cho từng địa chỉ, danh sách nằm trong `may-chu/tuyen.mjs`.

## Tiền tính thế nào

- Giá, tiền ship và tổng tiền luôn tính ở máy chủ. Trình duyệt chỉ gửi lên món đã chọn.
- Tiền ship = số suất nhân tiền ship của nơi nhận. Tự ra quầy lấy thì bằng 0. Đơn chỉ có nước tính như một suất.
- Ly nước = giá nước cộng các món gọi thêm. Ví dụ Trà Thái 11.000đ thêm trân châu 5.000đ là 16.000đ một ly.
- Khách trả tiền lúc nhận cơm. Người giao thấy số tiền phải thu trên phiếu, web không ghi khách trả bằng gì.
- Web không có mục doanh thu, khoản chi hay nộp tiền, để cho gọn. Phần tính ở máy chủ vẫn còn trong `may-chu/doanh-thu.mjs` nhưng không trang nào mở tới.

Luật đầy đủ nằm trong `tai-lieu/cho-tester.md`.

## Sao lưu

Mỗi giờ, nếu có gì thay đổi, máy chủ chép cơ sở dữ liệu và hình món vào `du-lieu/sao-luu`. Giữ 14 bản mới nhất và bản cuối của 14 ngày gần nhất. Trang Quản trị có nút sao lưu ngay; nên bấm trước khi chép sang nơi khác.

Khôi phục: tắt máy chủ, xoá ba tệp `khay-xanh.db`, `khay-xanh.db-wal`, `khay-xanh.db-shm` trong `du-lieu`, chép bản lưu muốn dùng vào đó và đổi tên thành `khay-xanh.db`, rồi chạy lại. Hình món tự lấy lại từ `sao-luu/anh-mon`. Chuyển sang máy khác thì chép cả thư mục `du-lieu`.

## Khách và hóa đơn qua email

Khách chọn món thoải mái, tới lúc bấm Đặt cơm mới phải có email. Đặt xong là có một phiên riêng trên trình duyệt đó. Email này không được xác minh, nên nhập email của người khác cũng không xem được tài khoản hay đơn của họ. Tên và số điện thoại không bắt buộc. Tạo tài khoản hay đăng nhập sau đó thì đơn vừa đặt theo về tài khoản. Tắt chế độ này trong Cài đặt, mục Khách và hóa đơn.

Muốn web gửi được hóa đơn thì điền một hộp thư Gmail cũng ở mục đó:

1. Bật xác minh hai bước cho tài khoản Google của hộp thư.
2. Vào https://myaccount.google.com/apppasswords, tạo mật khẩu ứng dụng tên Khay Xanh.
3. Dán địa chỉ Gmail và 16 chữ vừa có vào trang Quản trị, bấm Lưu rồi bấm Gửi thư thử.

Hộp thư nằm trong `du-lieu/gui-thu.json`. Bản sao lưu tự động không kèm tệp này, và trang Quản trị không bao giờ hiện lại mật khẩu. Chưa điền thì khách vẫn đặt được, web nói rõ là chưa có hóa đơn qua email. Thư hỏng thì web tự gửi lại trong một ngày. Mỗi địa chỉ nhận nhiều nhất 12 thư một ngày, và Gmail thường giới hạn khoảng 500 thư một ngày.

## Đăng nhập Google

Đặt biến môi trường `GOOGLE_CLIENT_ID`, hoặc điền Client ID trong trang Quản trị, mục Cài đặt. Ghi trong Cài đặt thì lấy theo Cài đặt. Máy chủ kiểm tra chữ ký của Google nên không cần Client secret (`may-chu/google.mjs`).

Trong Google Cloud Console, mục Authorized JavaScript origins phải có `https://khayxanh.gatecat.net`. Muốn thử trên máy mình thì thêm `http://localhost` và `http://localhost:3000`. Mục Authorized redirect URIs để trống. Muốn mọi người đăng nhập được thì vào mục Audience, bấm Publish app.

## Mã nguồn

| Chỗ | Việc |
|---|---|
| `server.mjs` | Khởi động, trả trang và tệp |
| `may-chu/tuyen.mjs` | Mọi địa chỉ `/api` kèm quyền |
| `may-chu/gio.mjs` | Giờ Việt Nam, buổi trưa và buổi tối, buổi nào đang nhận đơn |
| `may-chu/don-hang.mjs`, `doanh-thu.mjs`, `nhan-vien.mjs`, `quan-tri.mjs`, `nguoi-dung.mjs` | Nghiệp vụ |
| `public/js/chung/do-uong.js` | Tuỳ chọn của ly nước, máy chủ và trang khách dùng chung để hai bên tính tiền như nhau |
| `may-chu/csdl.mjs` | Cơ sở dữ liệu SQLite có sẵn trong Node. Đổi cấu trúc thì thêm một phần tử vào cuối `NANG_CAP` |
| `may-chu/cai-dat.mjs` | Các cài đặt và giá trị mặc định |
| `may-chu/mau.mjs`, `mau-thu.mjs`, `trinh-dien.mjs`, `xoa-mau.mjs` | Kho món lúc chạy lần đầu, tạo dữ liệu mẫu, bật bản trình bày, dọn dữ liệu mẫu |
| `public/js/cang-tin/` | Trang đặt cơm. `dieu-khien.js`, `kho.js`, `don.js`, `tai-khoan.js` là phần chạy chung, `ung-dung.js` và các tệp `xem-*.js` là giao diện máy tính. `hop-ly.js` (chọn ly nước), `sua-noi.js` (sửa nơi nhận) và `chuyen-dong.js` (chuyển động, đi cùng `css/chuyen-dong.css`) dùng cho cả hai loại máy |
| `public/dien-thoai/`, `public/js/dien-thoai/`, `public/css/dien-thoai.css` | Giao diện điện thoại của trang đặt cơm |
| `public/js/nhan-vien/`, `quan-tri/`, `chung/` | Trang nhân viên, trang quản trị và phần dùng chung |
| `kiem-thu/` | Bài thử tự động, chạy bằng `npm test`, khoảng một phút |

Sửa giao diện xong thì tải lại trang là thấy: máy chủ tự đổi địa chỉ của js và css mỗi khi tệp thay đổi, nên trình duyệt và Cloudflare không giữ bản cũ. Sửa mã trong `may-chu/` thì phải chạy lại máy chủ.

## Máy tính và điện thoại

Trang đặt cơm có hai giao diện riêng, cùng ở địa chỉ `/`:

- **Máy tính và máy tính bảng:** `public/index.html`, `css/cang-tin.css`, `js/cang-tin/ung-dung.js`.
- **Điện thoại:** `public/dien-thoai/index.html`, `css/dien-thoai.css`, `js/dien-thoai/`. Khay nằm ở đáy màn, chạm vào chậu là lấy món, phiếu kéo lên từ đáy.

Máy chủ nhìn loại máy để gửi đúng trang. Kéo cửa sổ hẹp dưới 700px thì trang tự đổi sang bản điện thoại (`js/chung/man.js`). Muốn xem bản điện thoại trên máy tính thì mở `/dien-thoai/`.

Luật đặt cơm, giờ chốt, tính tiền và gửi đơn chỉ viết một lần trong `js/cang-tin/`. Thêm nút hay đổi bố cục cho khách thì làm ở cả hai bên.

## Logo và phông chữ

Logo là cái khay chia ngăn, vách ngăn thành chữ K, có một ngăn trứng và một ngăn lá.

- Trong web: `public/img/khay-xanh.svg` cho nền sáng, `public/img/khay-xanh-sang.svg` cho nền xanh.
- Để dán vào báo cáo hay slide: các tệp PNG nền trong suốt trong `public/img/logo/`.
- Cả web dùng phông Be Vietnam Pro, tiêu đề là nét đậm 800. Muốn đổi riêng phông tiêu đề thì sửa `--chu-bien` trong `css/cang-tin.css`, `css/dien-thoai.css`, `css/noi-bo.css` và dòng tải phông ở đầu các trang HTML.

## Hình món

Món, khay và chậu inox là hình 3D dựng bằng mã trong `tools/mon-3d/`, nền trong suốt, mỗi hình đúng một phần ăn. Món, bát, khay và chậu nhìn từ cùng một góc (riêng cốc nước nhìn ngang hơn) nên đặt món vào ngăn khay nào cũng khớp; chỗ từng ngăn tính sẵn trong `public/js/cang-tin/khay-mon.js`.

- Sửa hay thêm món: `man_1.py`, `man_2.py` (món mặn), `rau.py`, `com_canh.py` (cơm, canh, nước), `khay.py` (khay, chậu). Tên hình và cỡ khung nằm trong `dung.py`; thêm nước mới thì ghi tên vào cả `NUOC` trong tệp đó.
- Thay hình trong `img` là người xem thấy ngay, không phải làm gì thêm. Riêng `chau.webp` gọi từ css thì tăng số sau `?v=`.
- Dựng lại cần Blender (đang dùng bản 5.2) và Python có Pillow, NumPy:

```
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup -P tools/mon-3d/dung.py -- hinh-tam 90 256 xuc-xich
python tools/mon-3d/nen-anh.py hinh-tam public/img/phan 640 xuc-xich
```

- Dùng ảnh chụp thật cũng được, miễn là ảnh đã tách nền, lưu dạng `.webp`, chụp từ trên xuống hơi chếch, món nằm giữa và chừa trống quanh mép.

Thêm món mới ngay trong trang Quản trị cũng được: tải lên hình đã tách nền, một phần ăn, nhìn từ trên xuống hơi chếch.

## Ảnh chụp món và nước

Ngoài hình 3D, mỗi món có thêm một ảnh chụp thật. Nhân viên chụp ở màn Lên món, quản trị tải lên trong hộp sửa món. Ảnh được thu nhỏ ngay trên máy người chụp rồi mới gửi, nằm trong `du-lieu/anh-mon`.

13 loại nước có sẵn ảnh trong `public/img/nuoc`, mỗi loại hai cỡ: `ten.webp` 880 x 1100 cho hộp chọn ly, `ten-nho.webp` 360 x 360 cho danh sách. Ảnh lấy từ Unsplash, tên người chụp ghi ở trang `public/nguon-anh.html`. Có ảnh ly nước thật của căng tin thì nên tải lên thay dần.

## Ảnh căng tin và trang trí theo mùa

- Ảnh đầu trang, ảnh nhà ăn, bếp, quầy nước ở cuối trang, cây thông, cành đào, biển quán cà phê đều làm từ ảnh chụp căng tin. Làm lại bằng `python tools/anh-cang-tin.py <thư mục ảnh gốc>`.
- Trang trí Giáng sinh tắt sau ngày ghi trong Cài đặt, sau đó là cành đào Tết tới hết 21/2/2027. Xem thử bằng `/?noel=1`, `/?tet=1`, `/?noel=0&tet=0`.

## Hai giao diện cũ

Bản đầu tiên vẫn giữ lại để tham khảo, không dùng tới và mặc định không mở được từ ngoài. Muốn xem lại thì đặt `BAN_CU=1` trước khi chạy máy chủ.

| | Máy tính | Điện thoại |
|---|---|---|
| Thư mục | `public/pc/` | `public/m/` |
| Mở thẳng | `/pc/?ban=pc` | `/m/?ban=m` |

Đang ở một trong hai bản thì `js/thiet-bi.js` tự chuyển theo bề rộng màn hình (mốc 820px). Hai bản không dùng chung HTML, bố cục hay CSS giao diện.

Phần dùng chung nằm ngoài hai thư mục đó:

- `public/js/menu.js`: món, giá, quầy, điểm nhận, giờ nhận, mã giảm giá của hai bản cũ.
- `public/js/store.js`: khay, tính tiền, tìm và lọc món, đơn hàng. Lưu trong `localStorage`. Khi có máy chủ thật, thay phần đọc và ghi trong file này.
- `public/js/khay.js`, `public/css/khay.css`: hình khay inox 5 ngăn.
- `public/css/tokens.css`: màu và phông chữ.

## Ảnh món ăn

Hai giao diện cũ dùng ảnh WebP trong `public/img/mon/`, mỗi món ba cỡ: `nho/` cho danh sách, `vua/` cho thẻ món, `lon/` cho trang chi tiết.

Ảnh hiện tại là ảnh chụp thật từ Wikimedia Commons, liệt kê trong `tools/anh-that.json` kèm tác giả, giấy phép và khung cắt. Phần lớn giấy phép yêu cầu ghi tên tác giả, nên giữ trang `public/nguon-anh.html`. Lệnh dưới viết lại cả trang đó, chạy xong nhớ chép lại phần Ảnh căng tin và Ảnh nước uống từ bản cũ.

```
node tools/anh-that.mjs
node tools/anh-that.mjs --only pho-bo-tai
```

Muốn dùng ảnh của bạn: đặt ảnh vào `public/img/anh-that/` rồi thêm `image: 'img/anh-that/ten-anh.jpg'` cho món đó trong `menu.js`. Sau khi đổi ảnh, tăng `PHIEN_BAN_ANH` trong `menu.js` để trình duyệt không hiện ảnh cũ.

Bộ tranh vẽ ban đầu vẫn còn trong `tools/art/`. Chạy `node tools/build-art.mjs` rồi `node tools/anh-webp.mjs` để dùng lại tranh vẽ. Các lệnh xử lý ảnh cần Node 22 trở lên và Edge hoặc Chrome có sẵn trên máy.
