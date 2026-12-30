# Tài liệu cho tester

Tài liệu này ghi web **phải** chạy thế nào. Thấy web làm khác đi là một lỗi, báo theo mẫu ở cuối.

## Bắt đầu

| Trang | Địa chỉ | Ai vào được |
|---|---|---|
| Đặt cơm | `/` | Mọi người. Bấm đặt mới cần đăng nhập |
| Nhân viên | `/nhan-vien/` | Nhân viên, Quản trị |
| Quản trị | `/quan-tri/` | Quản trị |

**Web trên mạng, khayxanh.gatecat.net, giờ chạy dữ liệu thật.** Đơn đặt ở đó là đơn căng tin phải nấu, tiền ở đó là tiền phải thu. Đừng đặt đơn thử trên đó.

Muốn thử thì chạy một bản riêng trên máy mình với dữ liệu mẫu. `DU_LIEU` là nơi để dữ liệu riêng, `PORT` là cổng riêng, `GIO_GIA` là giờ giả của máy chủ. Ba lệnh dưới đây chạy trong cùng một cửa sổ PowerShell:

```powershell
$env:DU_LIEU = "$HOME\khay-xanh-thu"; $env:PORT = "3100"; $env:GIO_GIA = "2026-12-28T10:28"
npm run mau-thu
npm start
```

Mở `http://localhost:3100`. Với giờ giả như trên thì hai phút sau là tới giờ chốt đơn trưa, tiện để thử lúc giao thời. Muốn thử buổi tối thì đặt `2026-12-28T15:58`.

- Tên đăng nhập và mật khẩu của các tài khoản thử nằm trong `tai-khoan-thu.txt` ở thư mục dữ liệu riêng đó.
- Làm lại dữ liệu từ đầu: `npm run mau-thu -- --lam-lai`. Lệnh này xoá sạch mọi đơn và tài khoản đang có, nên chỉ chạy trong cửa sổ đã đặt `DU_LIEU`. Đừng bao giờ chạy trên máy đang chạy web thật.

**Trước khi thử đặt cơm thì phải lên món.** Dữ liệu mẫu lên sẵn món cho buổi trưa và buổi tối gần nhất tính từ lúc chạy lệnh. Qua giờ chốt là web mở buổi mới, buổi đó chưa có món nên khách chưa đặt được. Lúc đó đăng nhập trang Nhân viên bằng tài khoản `bep`, vào Lên món, bấm nút Lấy như buổi trước hoặc tự chọn món, nhớ có ít nhất một món mặn. Trang đặt cơm ghi chưa lên món là đúng luật K9, đừng báo lỗi.

Ảnh ly nước ở mục Nước uống là ảnh minh hoạ lấy trên mạng, ly thật có thể khác. Chữ tiếng Anh trên biển quầy nước là biển thật của căng tin. Hai chỗ đó đừng báo lỗi.

## Ai làm được gì

| Việc | Khách chưa đăng nhập | Sinh viên | Giáo viên | Nhân viên | Quản trị |
|---|---|---|---|---|---|
| Xem thực đơn, chọn món | Có | Có | Có | Có | Có |
| Đặt cơm, xem, sửa nơi nhận, huỷ đơn của mình | Không | Có | Có | Có | Có |
| Nhận cơm ở Văn phòng khoa | Không | Không | Khi đã được xác nhận | Có | Có |
| Xem mọi đơn của một buổi, đóng hộp, giao cơm | Không | Không | Không | Có | Có |
| Lên món cho từng buổi, chụp ảnh món, bật tắt nước, báo hết món | Không | Không | Không | Có | Có |
| Nghỉ nhận đơn hôm nay, mở lại trong ngày | Không | Không | Không | Có | Có |
| Gỡ đơn mình vừa giao xong | Không | Không | Không | Trong 2 phút, chưa nộp tiền | Lúc nào cũng được, đơn của ai cũng được |
| Doanh thu, khoản chi, thực đơn, nơi giao, tài khoản, cài đặt, ẩn lời đánh giá khỏi trang chủ | Không | Không | Không | Không | Có |

## Luật hoạt động

Ghi mã luật vào báo cáo lỗi, ví dụ "sai luật D4".

### Tài khoản

- **T1.** Đăng ký cần: sinh viên hay giáo viên, họ tên, mã số, email đúng dạng, mật khẩu từ 8 ký tự. Số điện thoại và lớp hoặc khoa không bắt buộc.
- **T2.** Một email chỉ có một tài khoản, không phân biệt chữ hoa chữ thường.
- **T3.** Số điện thoại có đúng 10 chữ số và bắt đầu bằng 0. Gõ kèm dấu cách, dấu chấm hay `+84` thì web tự sửa về dạng này.
- **T4.** Giáo viên tự đăng ký thì ở trạng thái chờ xác nhận. Vẫn đặt cơm được, nhưng chưa nhận ở Văn phòng khoa.
- **T5.** Sai mật khẩu quá 8 lần trong 10 phút thì phải chờ.
- **T6.** Tài khoản bị khoá không đăng nhập được. Đang đăng nhập thì bấm việc gì cũng bị từ chối ngay, trang đang mở tự thoát trong vòng vài phút.
- **T7.** Tài khoản do quản trị tạo hoặc vừa được đặt lại mật khẩu thì phải đổi mật khẩu trước khi làm việc khác.
- **T8.** Đổi mật khẩu xong thì các máy khác bị đăng xuất, máy đang dùng thì không.
- **T9.** Đăng nhập Google lần đầu thì web hỏi là sinh viên hay giáo viên trước khi cho đặt cơm.
- **T10.** Quên mật khẩu thì đăng nhập bằng Google cùng email, hoặc nhờ quản trị đặt lại, nhận mật khẩu tạm rồi theo luật T7. Web không gửi email.

### Khay cơm và tiền

- **K1.** Mỗi khay là một suất. Suất 30.000đ có 3 món mặn và 1 rau, suất 35.000đ có 4 món mặn và 1 rau. Cơm trắng và một loại canh có sẵn, không lấy canh cũng được. Quản trị thêm bớt suất thì trang đặt cơm đổi theo. Web không ghi mỗi món mấy quả, mấy miếng, vì người ở quầy tự múc theo suất; thấy chỗ nào còn ghi là lỗi.
- **K2.** Chọn quá số món của suất thì web không thêm, mà gợi ý lên suất cao hơn hoặc thêm khay. Hạ suất thì bỏ các món chọn sau cùng và nói rõ đã bỏ món nào.
- **K3.** Khay chưa chọn đủ món thì lúc bấm đặt web hỏi một câu. Chọn nốt thì được đưa tới chỗ món còn thiếu, Đặt vậy luôn thì đặt được, giá vẫn là giá suất. Số món đang có vừa một suất rẻ hơn thì web mời đổi xuống suất đó. Khay trống trơn không tính vào đơn.
- **K4.** Một đơn có nhiều nhất 5 khay và nhiều nhất 10 ly nước, cộng mọi loại nước.
- **K5.** Tiền ship tính theo số khay: tự ra quầy lấy 0đ, nhận ở sảnh 3.000đ một suất, giao tận phòng 8.000đ một suất. Nước không tính tiền ship. Đơn chỉ có nước thì tính ship như một suất.
- **K6.** Tổng tiền = tiền các suất + tiền nước + tiền ship. Số tiền phải giống nhau ở phiếu lúc đặt, trang đơn, trang nhân viên, trang quản trị và tệp xuất ra.
- **K7.** Món đã hết thì vẫn thấy trên quầy nhưng không thêm được. Món đang nằm trong khay mà vừa hết thì phải đổi món khác mới đặt được.
- **K8.** Mỗi buổi chỉ bán những món nhân viên đã lên cho đúng buổi đó, và có danh sách món hết riêng. Buổi trưa hết gà rán thì buổi tối vẫn bán gà rán, nếu buổi tối có lên món đó. Đổi sang buổi khác mà trong khay có món buổi đó không bán thì phải đổi món mới đặt được.
- **K9.** Buổi chưa có món mặn nào thì chưa đặt được gì, kể cả chỉ đặt nước. Mới lên rau hay canh cũng vẫn là chưa. Khách vẫn xem trước được các món căng tin hay có, và trang phải ghi rõ là chưa lên món. Lên món xong là đặt được.
- **K10.** Nước không theo buổi. Loại nào đang bật thì buổi nào cũng có, loại nào hết mùa bị tắt thì buổi nào cũng không có.
- **K11.** Mỗi loại nước cho chọn những thứ quản trị đã bật: đá (đá vừa, ít đá, không đá), nóng, độ ngọt (ngọt vừa, 70%, 50%, không đường), gọi thêm. Đá hay nóng chỉ chọn được một, độ ngọt chọn một, gọi thêm chọn bao nhiêu món cũng được. Không chọn gì thì là đá vừa, ngọt vừa. Đá, nóng và độ ngọt không đổi giá.
- **K12.** Giá một ly = giá nước cộng giá các món gọi thêm, rồi mới nhân số ly. Ví dụ 2 ly Trà Thái 11.000đ thêm trân châu đen 5.000đ là 32.000đ.
- **K13.** Hai ly cùng loại mà pha khác nhau thì nằm hai dòng, pha giống nhau thì gộp một dòng. Cách pha phải hiện giống nhau ở phiếu, trang đơn, phiếu bếp, tem và trang quản trị. Nước pha như thường thì không ghi gì thêm.
- **K14.** Đơn từ 2 khay thì ghi được tên người ăn từng khay, dài nhất 30 ký tự, không bắt buộc. Tên phải theo khay sang trang đơn, phiếu bếp và tệp xuất ra. Đơn 1 khay thì không hỏi.
- **K15.** Bỏ món, bỏ ly nước hay bỏ khay thì web báo kèm nút Hoàn tác, bấm vào là phiếu về đúng như trước.

### Giờ nhận đơn

Mỗi ngày bán có hai buổi. Quản trị sửa được các giờ này trong Cài đặt.

| | Buổi trưa | Buổi tối |
|---|---|---|
| Chốt đơn | 10:30 | 16:00 |
| Giao cơm | 11:15 đến 12:45 | 17:00 đến 18:00 |

- **G1.** Đặt trước giờ chốt thì cơm giao đúng buổi đó trong ngày. Từ đúng 10:30 trở đi thì hết nhận đơn trưa nay, từ đúng 16:00 thì hết nhận đơn tối nay.
- **G2.** Căng tin bán từ thứ Hai tới thứ Bảy. Chủ nhật và các ngày nghỉ ghi trong Cài đặt thì nghỉ cả hai buổi. Buổi kế tiếp phải bỏ qua mọi ngày nghỉ, kể cả nhiều ngày nghỉ liền nhau.
- **G3.** Trang mở từ trước giờ chốt mà bấm đặt sau giờ chốt thì web báo đơn sẽ chuyển sang buổi khác và chờ bấm lại, không tự đặt.
- **G4.** Mọi giờ hiện ra là giờ Việt Nam, dù máy đang mở đặt múi giờ nào.
- **G5.** Khi bán cả hai buổi thì lúc nào cũng có một buổi trưa và một buổi tối đang nhận đơn, buổi nào đã lên món thì đặt được. Web chọn sẵn buổi gần nhất đã có món. Trước 10:30 là trưa nay và tối nay, từ 10:30 là tối nay và trưa mai, từ 16:00 là trưa mai và tối mai.
- **G6.** Khung giờ nhận cơm là của riêng từng buổi. Đơn trưa không chọn được giờ của buổi tối và ngược lại.
- **G7.** Quản trị tắt được một trong hai buổi. Buổi đã tắt thì không nhận đơn mới, đơn lỡ nhận rồi thì nhân viên vẫn thấy để làm. Không tắt được cả hai.
- **G8.** Cài đặt không cho hai buổi chồng giờ: giờ chốt phải trước mọi khung giờ giao của buổi đó, buổi tối phải chốt sau buổi trưa và chỉ bắt đầu giao khi buổi trưa đã giao xong.
- **G9.** Nhân viên hoặc quản trị bấm nghỉ nhận đơn hôm nay thì các buổi của hôm nay thôi nhận đơn ngay, khách đặt sang ngày bán kế tiếp. Đơn đã nhận vẫn phải làm. Mở lại được trong ngày, còn không thì sang ngày sau web tự nhận đơn lại. Khác với tạm ngừng trong trang Quản trị: tạm ngừng thì không buổi nào đặt được cho tới khi có người bấm mở.

### Đơn hàng

- **D1.** Đơn đi lần lượt qua các bước dưới đây. Cùng một bước, khách và nhân viên thấy chữ khác nhau là đúng.

  | Bước | Khách thấy | Khách tự ra quầy thấy | Nhân viên và quản trị thấy |
  |---|---|---|---|
  | 1 | Đã đặt | Đã đặt | Mới đặt |
  | 2 | Căng tin đang đóng hộp | Căng tin đang đóng hộp | Đang đóng hộp |
  | 3 | Đã xong, chờ bạn ship | Xong rồi, mời bạn ra quầy lấy | Chờ giao |
  | 4 | Đang mang tới chỗ bạn | Không có bước này | Đang giao |
  | 5 | Đã nhận cơm | Đã nhận cơm | Đã giao |
  | Bỏ dở | Đơn đã huỷ | Đơn đã huỷ | Đã huỷ |
  | Bỏ dở | Không giao được | Không giao được | Không nhận |

- **D2.** Số phiếu đếm từ 1 cho mỗi buổi, không trùng trong cùng một buổi. Trưa và tối đếm riêng nên một ngày có hai phiếu số 3 là đúng.
- **D3.** Bấm Đặt cơm nhiều lần liền nhau, hoặc mất mạng rồi bấm lại, chỉ ra một đơn.
- **D4.** Mỗi người có nhiều nhất 3 đơn cho một buổi. Đơn đã huỷ không tính. Đủ 3 đơn trưa rồi vẫn đặt được 3 đơn tối.
- **D5.** Người đặt tự huỷ được khi đơn còn ở bước Đã đặt và chưa tới giờ chốt của buổi đó: 10:30 ngày giao với đơn trưa, 16:00 ngày giao với đơn tối. Quá mức đó thì muốn huỷ phải gọi căng tin.
- **D6.** Mỗi buổi nhận nhiều nhất 120 suất, trưa và tối đếm riêng, sửa riêng trong Cài đặt. Đơn làm vượt số này thì không nhận, và web nói còn bao nhiêu suất.
- **D7.** Đơn đã giao thì chấm được từ 1 đến 5 sao kèm lời nhắn, sửa lại được cả sao lẫn lời.
- **D8.** Lời nhắn cho căng tin dài nhất 120 ký tự, và bếp phải đọc được đủ cả 120 ký tự.
- **D9.** Đặt lại món của đơn cũ thì khay mới có đủ khay, món và nước như đơn cũ, nước pha đúng như lần trước, trừ món mà buổi đang chọn không bán. Suất cũ không còn bán thì web đổi sang suất đang bán và nói rõ.
- **D10.** Chỗ nào ghi số phiếu kèm ngày thì phải ghi cả buổi trưa hay buổi tối.
- **D11.** Còn huỷ được theo luật D5 thì sửa được nơi nhận, giờ nhận, tên, số điện thoại và lời nhắn. Món và buổi thì không sửa được, muốn đổi phải huỷ rồi đặt lại. Số phiếu giữ nguyên.
- **D12.** Sửa sang cách nhận khác thì tiền ship tính lại theo K5 và khách thấy tổng mới trước khi bấm lưu. Vẫn cùng cách nhận, ví dụ từ sảnh này sang sảnh kia, thì giữ tiền ship lúc đặt dù giá ship đã đổi.
- **D13.** Chạm vào tên phòng gợi ý thì tên đó điền vào ô phòng, sửa thêm được. Ô phòng để trống thì không đặt được.
- **D14.** Lời khen chê ở trang đặt cơm lấy từ các lần chấm trong ba tháng qua, chỉ ghi tên gọi, không có họ hay số điện thoại. Chưa đủ 5 lượt chấm thì không hiện. Lời quản trị đã ẩn thì không hiện nữa, người viết có sửa lại cũng vậy, còn số sao vẫn tính vào điểm trung bình.

### Nhân viên

- **N1.** Số phần phải nấu của mỗi món = tổng số phần món đó trong mọi đơn chưa huỷ của buổi. Một đơn 2 ly nước cam thì tính là 2, pha kiểu nào cũng là nước cam.
- **N2.** Đi từng bước một, lùi lại được một bước khi bấm nhầm. Không nhảy cóc. Riêng đơn khách tự ra quầy lấy thì từ Chờ giao sang thẳng Đã giao hoặc Không nhận.
- **N3.** Hai người cùng bấm một đơn thì người bấm sau được báo là đơn vừa đổi.
- **N4.** Bấm Nhận thì đơn thuộc về người đó. Bấm Không giao được rồi chọn Để lại quầy thì đơn không còn thuộc về ai, người khác nhận là của người khác.
- **N5.** Giao xong phải chọn khách trả tiền mặt hay chuyển khoản. Không nhận hoặc huỷ thì phải ghi lý do.
- **N6.** Tiền phải nộp cuối ca của mỗi người = tổng tiền các đơn chính người đó đã giao và thu tiền mặt trong buổi đó. Tiền trưa và tiền tối là hai sổ riêng.
- **N7.** Trang nhân viên tự mở buổi đang làm: buổi trưa tới hết giờ giao trưa 12:45, sau đó là buổi tối. Còn đơn trưa chưa xong thì trang ở lại buổi trưa, muộn nhất tới 16:00. Muốn xem buổi khác thì tự chọn.
- **N8.** Báo hết món chỉ có tác dụng trong buổi đang xem. Món đã cất đi rồi lên lại thì không còn dấu báo hết cũ.
- **N9.** Ở mục Lên món, bấm món nào thì món đó bán cho đúng buổi đang xem, bấm lần nữa là cất đi. Lên cho buổi trưa thì buổi tối cùng ngày không đổi.
- **N10.** Cất một món thì khách không đặt thêm được món đó. Đơn đã đặt vẫn giữ nguyên, bếp vẫn thấy để làm và giao như thường.
- **N11.** Nước bật hay tắt một lần là áp cho mọi buổi, giữ tới khi có người đổi. Nhật ký ghi lại ai bật, ai tắt.
- **N12.** Nút Lấy như buổi trước chép đúng các món ăn của buổi đó: món đang có trên quầy mà buổi đó không bán thì cất đi, món đã xoá hay đang ngừng bán thì bỏ qua. Buổi trưa thì web gợi ý trưa gần nhất đã lên món, buổi tối thì gợi ý tối gần nhất, chưa có thì mới lấy ca kia.
- **N13.** Buổi của những ngày đã qua chỉ xem lại được, không lên hay cất món.
- **N14.** Hai người cùng lên món một lúc thì không mất món của ai.
- **N15.** Vừa bấm Đã giao hay Không nhận mà nhầm thì chính người đó gỡ được trong 2 phút, đơn về lại Đang giao, tiền phải nộp trừ đi ngay. Đơn tự ra quầy thì về Chờ giao. Quá 2 phút, đơn của người khác, hoặc đã nộp tiền buổi đó thì không gỡ được, phải nhờ quản trị.
- **N16.** Đơn tự ra quầy nằm nhóm riêng ở màn Giao cơm. Ai bấm thu tiền thì tiền đó tính cho người đó.
- **N17.** Ảnh chụp món thay được bất cứ lúc nào, khách tải lại trang là thấy ảnh mới, dưới ảnh ghi đúng ngày chụp. Bỏ ảnh thì món về hình có sẵn.

- **N18.** Báo hết một món thì phiếu nào chờ món đó cũng nhắc gọi khách. Bấm Đổi món rồi chọn món cùng loại đang bán, ghi là khách không lấy món thay, hoặc ghi là bếp vẫn còn phần. Phiếu, bảng Nấu, tem và đơn của khách đổi theo ngay, máy nào cũng thấy như nhau. Bán lại món cũ thì phiếu đã đổi vẫn giữ món thay.
- **N19.** Đổi món trong khay không đổi tiền. Đổi ly nước thì tổng tiền tính lại theo giá ly mới.
- **N20.** In tem xong thì phiếu ghi Đã in tem. Sau đó phiếu có gì khác với tem thì ghi phải in lại, khách huỷ thì báo bỏ tem.

### Quản trị

- **Q1.** Câu "Đã thu … từ … đơn đã giao" ở mục Hôm nay là của riêng hôm nay, cả tiền lẫn số đơn phải khớp với mục Đơn hàng khi lọc hôm nay và Đã giao.
- **Q2.** Đổi giá không làm đổi các đơn đã đặt.
- **Q3.** Xoá món thì đơn cũ vẫn còn tên món.
- **Q4.** Quản trị không tự khoá hay tự hạ quyền mình được.
- **Q5.** Mật khẩu tạm chỉ hiện một lần.
- **Q6.** Tệp xuất ra có đúng những đơn đang lọc, có cột Buổi, giờ đặt là giờ Việt Nam. Đơn đã huỷ vẫn có trong tệp nhưng không tính vào dòng Cộng. Cột Đã thu chỉ có số ở đơn đã giao, cộng lại bằng doanh thu.
- **Q7.** Tìm kiếm không cần gõ dấu và không phân biệt chữ hoa chữ thường.
- **Q8.** Mọi thay đổi quản trị làm ở trang Quản trị, cùng việc chốt, huỷ, mở lại đơn và báo hết món, đều có trong Nhật ký. Các bước khác của đơn thì xem ở mốc giờ trong phiếu của đơn đó. Lên và cất món ăn từng buổi thì không ghi, chỉ bật tắt nước là có ghi.
- **Q9.** Danh sách đơn lọc được theo buổi. Đơn trưa cộng đơn tối phải bằng số đơn của cả hai buổi.
- **Q10.** Trang Quản trị giữ kho món: thêm, sửa, xoá, ngừng bán. Còn hôm nào bán món gì thì quản trị cũng lên món ở trang Nhân viên như nhân viên. Ngừng bán một món ăn thì nhân viên không lên được món đó nữa, buổi nào đã lên cũng thôi bán. Không xoá được món mặn duy nhất đang bán của một buổi sắp tới.
- **Q11.** Đơn đã huỷ không tính vào số đơn ở bất cứ màn nào, chỉ ghi riêng là có thêm mấy đơn đã huỷ.
- **Q12.** Chữ Trưa nay, Tối nay dưới tên món ở mục Thực đơn là những buổi khách đang đặt được món đó, phải khớp với màn Lên món.
- **Q13.** Giá suất, giá nước và giá món gọi thêm ghi bằng đồng. Gõ 4 thay cho 4.000 thì web không lưu mà hỏi lại. Đổi giá từ ba lần trở lên, tăng hay giảm, cũng phải hỏi lại rồi mới lưu.
- **Q14.** Bỏ một món gọi thêm hay đổi thứ khách được chọn của ly nước thì đơn đã đặt vẫn ghi như lúc đặt.
- **Q15.** Nơi nhận kiểu tự ra quầy luôn có tiền ship 0đ, không sửa được. Tắt một nơi thì khách không chọn được nơi đó nữa, đơn đã đặt tới đó vẫn giao. Phải còn ít nhất một nơi đang bật.
- **Q16.** Hai món cùng nhóm, hai món gọi thêm, hai nơi giao cùng kiểu nhận không được trùng tên. Khác chữ hoa chữ thường hay thừa dấu cách vẫn tính là trùng, khác dấu thì không.
- **Q17.** Hộp sửa món, suất, nơi giao, khoản chi đang sửa dở mà bấm dấu X, Thôi hay phím Esc thì web hỏi trước khi bỏ. Chưa sửa gì thì đóng luôn.
- **Q18.** Trang Hôm nay để mở thì tự đổi số trong khoảng 5 giây sau khi có đơn mới, đổi bước hay thu tiền. Đang mở một hộp thì chờ đóng hộp mới đổi.

### Doanh thu, khoản chi, đối soát

- **R1.** Doanh thu chỉ tính đơn đã giao xong. Đơn đang chờ, đã huỷ, khách không nhận đều không tính.
- **R2.** Doanh thu ghi vào ngày và buổi giao, không phải lúc đặt. Đơn đặt chiều thứ Sáu để giao thứ Hai là tiền của thứ Hai.
- **R3.** Tổng thu = tiền suất cơm + tiền nước + tiền ship = tiền mặt + chuyển khoản = thu buổi trưa + thu buổi tối.
- **R4.** Cùng một khoảng ngày thì gộp theo ngày, tuần hay tháng đều ra cùng một tổng. Tuần bắt đầu từ thứ Hai.
- **R5.** Thu trừ chi = tổng thu trừ mọi khoản chi trong cùng khoảng ngày. Khoản chi đã xoá không tính.
- **R6.** Số suất là số khay cơm thật. Đơn chỉ có nước tính 0 suất, dù vẫn trả tiền ship như một suất.
- **R7.** So với kỳ trước, xét lần lượt: từ 7 ngày trở xuống thì so với đúng những thứ đó của tuần trước; trọn một tháng thì so với trọn tháng trước; từ mùng 1 tới giữa tháng thì so với cùng số ngày đầu của tháng trước; còn lại thì so với khoảng liền trước, dài bằng nhau. So bằng tiền thu trung bình mỗi ngày bán, không tính hôm nay khi còn đang bán. Một bên bán quá ít ngày thì web nói số ngày chứ không ghi phần trăm. Trang luôn ghi rõ đang so với khoảng nào.
- **R8.** Tiền mặt phải nộp của mỗi người giao = tổng các đơn người đó giao xong trong buổi và khách trả tiền mặt. Nộp tiền theo từng buổi, nộp cho buổi trưa thì buổi tối vẫn ghi là chưa nộp. Nộp lệch thì phải ghi lý do. Nộp thiếu thì phần còn thiếu vẫn nằm trong số chưa nộp ở mục Tiền nộp và ở trang Hôm nay, tới khi nhận nốt.
- **R9.** Quản trị mở lại một đơn đã giao thì doanh thu và số phải nộp giảm đi ngay, dù trước đó đã ghi nhận nộp tiền.
- **R10.** Thu mỗi đơn = tổng thu chia cho số đơn đã giao.
- **R11.** Số tiền trên màn hình, trong tệp xuất ra và cộng tay từ danh sách đơn phải giống nhau.
- **R12.** Khoản chi ghi theo ngày, không tách trưa tối, vì đi chợ một lần thường nấu cho cả hai buổi.
- **R13.** Số buổi đã bán đếm từng buổi có đơn giao xong. Một ngày giao đủ trưa và tối tính là 2.
- **R14.** Thẻ Thứ trong tuần và ngày thu cao nhất, thấp nhất không tính hôm nay, vì còn đang bán.
- **R15.** Từ mùng 1 tới mùng 10, mục Doanh thu mở ra là 30 ngày qua. Các ngày còn lại mở ra là tháng này.

## Chia việc cho nhiều người

1. Tài khoản: đăng ký, đăng nhập, Google, đổi và đặt lại mật khẩu, khoá.
2. Đặt cơm: chọn suất, khay, ly nước đủ kiểu pha, tên khay, Hoàn tác, tính tiền, lúc buổi chưa lên món. Điện thoại và máy tính là hai giao diện khác nhau nên phải thử cả hai.
3. Giờ giấc: chốt đơn trưa, chốt đơn tối, đổi qua lại hai buổi, Chủ nhật, ngày lễ, nghỉ hôm nay, tắt một buổi (dùng `GIO_GIA`).
4. Đơn hàng: sửa nơi nhận, huỷ, đặt lại, đánh giá, giới hạn số đơn và số suất.
5. Trang nhân viên: lên món, bật tắt nước, chép món buổi trước, chụp ảnh món, bếp, giao cơm, khách ra quầy lấy, gỡ bấm nhầm, tiền cuối ca, hai người cùng làm.
6. Trang quản trị: tìm kiếm, kho món, nước và món gọi thêm, nơi giao, tài khoản, cài đặt.
7. Tiền: doanh thu trưa và tối, khoản chi, đối soát từng buổi, xuất tệp. Nên có một bạn cộng tay bằng bảng tính để so.
8. Quyền: thử vào những trang mình không được vào, sửa địa chỉ, gọi thẳng `/api`.
9. Hiển thị: điện thoại nhỏ 360px, điện thoại xoay ngang, máy tính bảng, máy tính; bàn phím; chữ dài; chính tả.

Thử theo luật xong thì thử phá: để trống, nhập đúng mức giới hạn, nhập quá một đơn vị, bấm đúp, bấm quay lại, mở hai tab, tắt mạng giữa chừng. Việc gì thử ở buổi trưa rồi thì thử lại ở buổi tối, và xem buổi này có lẫn sang buổi kia không.

## Mẫu báo lỗi

```
Tiêu đề:      (ở đâu, chuyện gì) Phiếu cơm tính thiếu tiền ship khi có 2 khay
Mức độ:       Nặng / Vừa / Nhẹ
Sai luật:     K5
Buổi:         trưa hay tối, lúc mấy giờ
Tài khoản:    sinh viên
Thiết bị:     Chrome trên Android, màn 390px
Các bước:     1. ...
              2. ...
Kết quả thật: 3.000đ
Phải là:      6.000đ
Ảnh hoặc video:
```

- **Nặng**: sai tiền, mất đơn, sai quyền, không đặt được cơm.
- **Vừa**: việc chính vẫn xong nhưng sai luật hoặc phải đi đường vòng.
- **Nhẹ**: chữ, căn lề, màu, câu báo khó hiểu.

Thấy lỗi về bảo mật (xem được đơn người khác, vào được trang không có quyền) thì nhắn riêng trưởng nhóm, đừng đăng lên nhóm chung.
