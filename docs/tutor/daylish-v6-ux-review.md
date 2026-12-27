# Daylish V6 · Review trải nghiệm học

**27/12/2026** · [Đối chiếu V5](daylish-v5-ux-review.md) · [Tiêu chí giữ mạch học](../../skills/design-learning-ui/references/learning-flow.md) · [Mã nguồn demo](../../src/tutor/demo/)

**Kết luận.** V6 đã xử lý được ba tình huống ưu tiên cao của V5. Có thể giữ bố cục và bảng màu. Ưu tiên tiếp theo là bảo vệ nội dung đang sửa và giúp người học biết làm gì sau một lần thử chưa đúng.

## Phạm vi

Đánh giá bản demo HTML ngoại tuyến trên Chrome headless với hồ sơ tạm. Đã chạy [kiểm thử hồi quy](../../tests/tutor-demo.cjs) và thử thêm các tình huống ngoài bộ test. Không gọi API hoặc model. Kết quả đo được trên giao diện mô phỏng, chưa thử bàn phím ảo, bộ gõ tiếng Việt thật, trình đọc màn hình, âm thanh thật hoặc người học thực tế.

| Khung nhìn | Nghĩa tràn ngang | Nghĩa cần cuộn dọc trong từ điển |
|---|---:|---:|
| 1200 × 680 | 0/76 | 0/76 |
| 768 × 1024 | 0/76 | 0/76 |
| 360 × 740 | 0/76 | 0/76 |
| 320 × 568 | 0/76 | 72/76 |

Đếm theo kích thước vùng cuộn của hộp thoại với từng nghĩa. Cần cuộn không đồng nghĩa với mất nội dung. Ở màn hình thấp, ưu tiên giữ từ, nghĩa và ví dụ dễ đọc hơn việc ép mọi thứ vừa một màn hình.

## Những gì đã hoạt động

- Gõ “light”, chọn nghĩa “nhẹ”, lưu rồi đổi danh sách hai lần. Từ khóa và nghĩa được giữ. Bỏ lưu mục cuối vẫn có đường về Tất cả.
- Chọn Tự sửa lại chỉ bôi chọn động từ. Có thể làm cả ba câu bằng ⌘ Enter, gõ từ và Enter. F2 tra từ ở con trỏ. Esc trả về đúng vị trí đã thử.
- Xem đầy đủ từ thẻ tra nhanh giữ đúng nghĩa đã chọn. Focus ở ô tra và vùng xem nghĩa phân biệt được bằng viền.
- Bản nháp riêng vẫn còn sau khi mở Luyện đọc từ Ngữ pháp. Nút nghe thử hiện và dừng tiến trình mô phỏng.
- Hai cột trên laptop giúp đối chiếu câu và gợi ý. Trên điện thoại, phần phản hồi cuộn vào tầm nhìn khi gửi câu.

## Phát hiện và tiêu chí sửa

### P0 · Bảo vệ nội dung chỉnh sửa trong Giọng đọc

Trong Giọng đọc, nhập nội dung vào Bản nháp. Sang Câu bài học, chỉnh nội dung ở đó, trở về Ngữ pháp và bấm Luyện đọc. Bản nháp vẫn còn nhưng phần đã sửa trong Câu bài học bị thay ngay. Điều này khác lỗi mất Bản nháp của V5.

Cho phép khôi phục phiên bản đã sửa hoặc để câu nguồn chỉ đọc với nút sao chép sang bản nháp có bảo vệ nội dung cũ. Kiểm tra bằng hai chuỗi khác nhau và xác nhận không mất chữ khi đổi bài. [Xem switchView và chooseText](../../src/tutor/demo/demo.js#L577).

### P1 · Thử sai lần thứ hai bị mất gợi ý

Chọn “go” rồi nhập “goed” và Enter. Trang cảnh báo về giới hạn demo và hiện lại “I go to school yesterday.”, dù người học chỉ thay động từ. Tiếp tục sửa chỉ đưa focus về ô nhập. [Xem checkAnswer](../../src/tutor/demo/demo.js#L26).

Với ba mẫu hiện có, nếu phần còn lại của câu khớp, giữ nguyên câu người học và chọn lại đúng từ vừa nhập. Gợi ý “Go là động từ bất quy tắc. Quá khứ của go là went.” Chỉ báo ngoài phạm vi khi cấu trúc khác mẫu. Thử cả “drinked” và “studyed”. Đây là giới hạn xử lý mẫu cục bộ, chưa đánh giá model.

### P1 · Cùng mở từ điển nhưng đến hai từ khác nhau

Tra “light”, đóng từ điển, chạm “yesterday” rồi nhấn ⌘ K. Trang mở “light”. Bấm Xem đầy đủ từ cùng thẻ lại mở đúng “yesterday”. [Xem xử lý phím](../../src/tutor/demo/demo.js#L294).

Khi thẻ tra nhanh đang mở, dùng chung hành động cho ⌘ K và Xem đầy đủ. Thử với nghĩa thứ hai và cả hai cách mở. Khi không có thẻ, giữ hành vi phục hồi lần tra trước.

### P1 · Từ vừa lưu bị bộ lọc cũ che

Trong Đã lưu, lọc “light” rồi bỏ lưu từ cuối. Quay lại Tất cả, lưu “yesterday” rồi mở Đã lưu. Bộ lọc “light” vẫn còn, danh sách báo không tìm thấy dù “yesterday” đã được lưu.

Giữ bộ lọc theo ý người học. Khi không có kết quả, hiển thị số từ thực sự đã lưu và nút Xóa bộ lọc. Phân biệt danh sách trống với không có kết quả khớp. Kiểm tra thao tác này bằng cả bàn phím và cảm ứng.

### P1 · Kết thúc bằng bàn phím cần nhiều bước

Sau khi gõ “went” và Enter trong ô viết, phải nhấn Tab 12 lần để đến Kết thúc trong cấu hình đã thử. Các từ tra được trong câu cũng nhận Tab. Ở câu thứ ba, ⌘ Enter lập tức quay về câu đầu theo nhãn Luyện lại từ đầu.

Đề xuất đưa lựa chọn tiếp theo và kết thúc gần ô nhập trong thứ tự focus. Ở câu cuối, ưu tiên tổng kết và để người học chủ động luyện lại. Giữ khả năng tra từng từ bằng bàn phím. Kiểm tra không cần đi qua cả câu để kết thúc và phím tắt không đổi nghĩa ngoài dự kiến.

### P2 · Trạng thái nghe và màn hình thấp

Ở 360 × 740, bấm Nghe trong thẻ “yesterday” làm thông báo mô phỏng xuống dòng, đẩy nút Lưu và che từ đang tra. Dành sẵn một dòng trạng thái hoặc rút gọn nhãn và tính lại vị trí sau khi thẻ đổi chiều cao. Kiểm tra trước, trong và sau khi nghe.

Ở 320 × 568, ưu tiên thu gọn khoảng trống phía trên từ điển và giữ cách đóng dễ tiếp cận khi cuộn. Tránh giảm cỡ chữ hoặc kích thước nút để đạt mục tiêu không cuộn.

## Kiểm tra lại sau khi sửa

Chạy các lệnh demo trong [README](../../README.md#demo-v6-ngoại-tuyến). Bổ sung các ca trên vào bộ kiểm thử trước khi coi là đã khắc phục. Với người học thực tế, quan sát họ có tự sửa được sau lần thử sai, tìm thấy từ vừa lưu và dừng bài đúng lúc hay không. Chưa có dữ liệu để chấm điểm cảm xúc hoặc mức độ muốn học tiếp.
