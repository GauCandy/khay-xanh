# Đáp án các lỗi cố ý

**Chỉ trưởng nhóm đọc. Đừng gửi tệp này cho tester.**

Web có 18 lỗi cố ý để đội tester tìm. Không lỗi nào làm lộ thông tin, vượt quyền, mất dữ liệu hay làm khách trả sai tiền.

- `npm start`: có đủ 18 lỗi, dùng khi kiểm thử.
- `npm run ban-that`: tắt hết, dùng khi bán cơm thật.

Muốn bỏ hẳn một lỗi khi tester đã tìm ra: tìm mã lỗi trong thư mục `may-chu` (ví dụ `loiCoY('L08')`), xoá phần đó, giữ lại cách tính đúng. Năm lỗi có phần ở trang khách (L01, L04, L05, L09, L14) nằm sau chữ `THU` trong `public/js/cang-tin/`. Bài thử `kiem-thu/loi-co-y.test.mjs` kiểm từng lỗi, nên nhớ xoá cả dòng tương ứng ở đó, và sửa số lỗi ghi ở đầu tệp này.

## Dễ

| Mã | Ở đâu | Lỗi | Phải là | Luật | Mức |
|---|---|---|---|---|---|
| L01 | Trang đặt cơm, mục Nước uống | Thêm được 11 ly nước, cộng mọi loại | Dừng ở 10 ly | K4 | Vừa |
| L02 | Đăng ký, sửa thông tin | Nhận số điện thoại 11 chữ số | Chỉ nhận 10 chữ số | T3 | Vừa |
| L03 | Đơn đã giao, sửa đánh giá | Đổi sao thì được, đổi lời nhắn thì vẫn là lời cũ | Đổi được cả hai | D7 | Vừa |
| L04 | Hộp hỏi khi huỷ đơn | Viết "trã tiền" | "trả tiền" | Chính tả | Nhẹ |
| L05 | Số cạnh chữ Đơn ở đầu trang | Huỷ đơn xong số vẫn như cũ, tải lại trang mới đúng | Giảm ngay | D5 | Nhẹ |

## Vừa

| Mã | Ở đâu | Lỗi | Phải là | Luật | Mức |
|---|---|---|---|---|---|
| L06 | Quản trị, Hôm nay, câu "Đã thu … từ … đơn đã giao" | Số đơn đếm cả đơn khách không nhận, số tiền vẫn đúng | Chỉ đếm đơn đã giao, khớp với danh sách đơn | Q1 | Vừa |
| L07 | Quản trị, Đơn hàng, nút Tải Excel | Cột Đặt lúc sớm hơn 7 tiếng | Giờ Việt Nam | Q6, G4 | Vừa |
| L08 | Đặt cơm | Đặt rồi huỷ 3 đơn của một buổi thì không đặt thêm cho buổi đó được nữa | Đơn đã huỷ không tính | D4 | Nặng |
| L09 | Đơn cũ, nút Đặt lại hoặc Đặt lại món này | Thiếu nước uống mà không báo gì. Đơn chỉ có nước thì báo đã đưa vào mà phiếu trống | Có đủ cả nước | D9 | Vừa |
| L10 | Nhân viên, Bếp, bảng Món phải nấu, bấm Cả buổi | Đơn 4 ly nước cam pha như nhau thì cột Cả buổi chỉ tính là 1, cột Còn làm vẫn đúng | Cả hai cột đều là 4 | N1 | Nặng |
| L11 | Lời nhắn cho căng tin lúc đặt đơn | Lời nhắn dài hơn 100 ký tự bị cắt cụt, không báo | Đủ 120 ký tự | D8 | Vừa |
| L12 | Quản trị, Người dùng, ô tìm | Gõ tên có dấu thì không ra ai, gõ không dấu mới ra | Cách nào cũng ra | Q7 | Vừa |
| L18 | Quản trị, Tiền, Doanh thu, dòng Thu mỗi đơn | Chia cho cả đơn khách không nhận nên thấp hơn thật | Chỉ chia cho đơn đã giao | R10 | Vừa |

## Khó

| Mã | Ở đâu | Lỗi | Phải là | Luật | Mức |
|---|---|---|---|---|---|
| L13 | Đơn của tôi | Quá giờ chốt 15 phút vẫn huỷ và sửa nơi nhận được: đơn trưa tới 10:45, đơn tối tới 16:15 | Đơn trưa hết huỷ, hết sửa từ 10:30, đơn tối từ 16:00 | D5, D11 | Nặng |
| L14 | Đặt cơm khi buổi trưa hay buổi tối sắp hết suất | Còn 1 suất vẫn nhận đơn nhiều khay | Không nhận đơn vượt số còn lại | D6 | Nặng |
| L15 | Buổi đang nhận đơn | Qua giờ chốt ngày 31/12 thì nhận đơn cho 1/1 là ngày nghỉ, cả trưa lẫn tối | Nhận cho thứ Bảy 2/1/2027 | G2 | Nặng |
| L16 | Nhân viên, Giao cơm | A nhận giao rồi để lại quầy, B nhận tiếp thì đơn vẫn mang tên A, B không bấm Đã giao được | Đơn thuộc về B | N4, N6 | Nặng |
| L17 | Quản trị, Tiền, Doanh thu, bấm Tuần | Tuần bắt đầu từ Chủ nhật | Từ thứ Hai | R4 | Vừa |

## Lỗi cố ý gặp tính năng mới

Bản gộp thêm vài việc đi qua cùng chỗ với lỗi cố ý. Tester báo những chuyện dưới đây thì trả lời như sau:

- **Sửa nơi nhận mà lời nhắn giữ đủ 120 ký tự:** đúng luật. L11 chỉ cắt lúc đặt đơn, sửa đơn thì không cắt.
- **Sửa nơi nhận được lúc 10:40:** cùng một lỗi L13, tính là tìm ra L13.
- **Hai ly nước cam pha khác nhau trong một đơn, cột Cả buổi tính là 2:** vẫn là L10. Lỗi này tính mỗi dòng nước là 1, mà pha khác nhau là hai dòng.
- **Bị L08 chặn mà trang vẫn để nút Đặt cơm, không mời sang buổi tối:** vẫn là L08. Trang khách đếm đúng, chỉ máy chủ đếm cả đơn đã huỷ.
- **Dòng nhỏ dưới tên nước ở bảng Món phải nấu ghi đúng số ly từng kiểu pha:** đúng, L10 chỉ sai ở con số cột Cả buổi.

## Cách dựng lại nhanh các lỗi khó

Chạy một bản riêng như hướng dẫn trong `cho-tester.md`, đổi `GIO_GIA`. Buổi nào ghi chưa lên món thì chưa đặt được: vào trang Nhân viên bằng tài khoản `bep`, mục Lên món, bấm Lấy như buổi trước rồi hãy thử.

- **L08:** đặt rồi huỷ 3 đơn trưa, đặt đơn trưa thứ tư thì bị chặn. Lúc đó vẫn đặt được đơn tối, chỗ này web làm đúng.
- **L06, L18:** cần ít nhất một đơn khách không nhận. L06 phải là đơn của hôm nay: đặt một đơn tự ra quầy lấy, bếp đóng xong, sang màn Giao cơm chạm vào dòng món của phiếu đó rồi bấm Khách không lấy.
- **L09:** lấy đơn cũ có loại nước đang bán. Nước đã bị tắt mà không đưa vào phiếu thì web làm đúng.
- **L10:** đặt một đơn 4 ly nước cam cùng kiểu pha, vào Bếp bấm Cả buổi.
- **L13:** `2026-12-28T10:27`, đặt cho trưa nay, chờ qua 10:30 rồi mở đơn. Nút Huỷ đơn và Sửa thông tin nhận vẫn còn và bấm được, tới 10:45 mới mất. Buổi tối thì dùng `2026-12-28T15:57`, đặt cho tối nay, chờ qua 16:00, nút còn tới 16:15.
- **L14:** Quản trị đặt số suất của một buổi bằng số buổi đó đã nhận cộng 1, rồi khách đặt đơn 2 khay cho đúng buổi đó. Trưa và tối là hai ô riêng.
- **L15:** `2026-12-31T11:00`, mở trang đặt cơm, buổi trưa kế tiếp ghi là trưa mai, trong khi mai là mùng 1 Tết dương lịch, căng tin nghỉ. Đúng ra phải là trưa thứ Bảy 2/1. Với `2026-12-31T17:00` thì cả trưa lẫn tối đều sai. Nhìn tên buổi là đủ thấy lỗi. Buổi của ngày nghỉ đó chưa có món, muốn đặt hẳn một đơn thì lên món cho nó trước.
- **L16:** hai trình duyệt, hai tài khoản nhân viên khác nhau.
- **L17:** Tiền, Doanh thu, chọn Tháng này rồi bấm Tuần, nhìn ngày đầu của các tuần. Tuần cuối tháng 12/2026 ghi 27/12, là Chủ nhật; đúng ra phải là 28/12.
