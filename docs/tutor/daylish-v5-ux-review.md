# Daylish V5 · Đánh giá trải nghiệm người học

**Ngày đánh giá 27/12/2026** · [Tiêu chí thiết kế](../../skills/design-learning-ui/SKILL.md) · [Kiểm tra mạch học](../../skills/design-learning-ui/references/learning-flow.md)

**Ưu tiên cho V6 là giữ nội dung và vị trí đang học.** Ba thao tác có thể làm người học mất mạch gồm chuyển qua Đã lưu, sửa một từ trong câu và chuyển câu sang Giọng đọc. Nên giữ phong cách V5 và xử lý ba vấn đề này trước khi thêm hiệu ứng.

## Phạm vi và giới hạn

Đã thử bản demo ngoại tuyến `dist/daylish-demo-v5.html` bằng Chrome headless ở 1200 × 680 và 360 × 740, với hồ sơ trình duyệt tạm. Tệp demo nằm trong thư mục đầu ra cục bộ và có thể không có trong bản sao mới của repo.

Phần chấm câu dùng dữ liệu mẫu, nút nghe mô phỏng phát âm. Không gọi API hoặc model. Chưa kiểm tra âm thanh thật, bàn phím ảo trên thiết bị thật hay phiên học dài. Nhận xét về cảm xúc và động lực là giả thuyết cần kiểm chứng với người học.

## 1. Đánh giá tổng thể

Điểm trung bình **7,2/10**, tính đều tám tiêu chí và làm tròn đến một chữ số thập phân. Đây là đánh giá của người review, chưa có dữ liệu khảo sát.

| Tiêu chí | Điểm / 10 | Nhận xét |
|---|---:|---|
| Thẩm mỹ | 8,5 | Màu sắc dễ chịu, có bản sắc |
| Phân cấp thông tin | 8 | Nội dung chính dễ nhận ra |
| Thao tác bàn phím | 9 | Tra từ và chuyển nghĩa thuận tiện |
| Khả năng tập trung | 7 | Hộp thoại từ điển che gần hết bài đang viết |
| Duy trì mạch suy nghĩ | 6,5 | Một số thao tác làm mất vị trí hoặc bản nháp |
| Trải nghiệm cảm xúc | 6 | Phản hồi còn chung chung |
| Trải nghiệm điện thoại | 7 | Cụm nút lọc và chuyển từ còn chật |
| Động lực học tiếp | 5,5 | Thiếu bước tiếp theo sau khi trả lời đúng |

### Những điểm nên giữ

- Cả 45 từ và 75 nghĩa đều vừa khung từ điển ở hai kích thước đã thử.
- Khi mở từ điển từ ô viết câu rồi nhấn Esc, con trỏ trở về đúng vị trí đã thử giữa câu.
- Phím mũi tên chuyển nghĩa hoạt động tốt. Viền focus giúp phân biệt vùng nhận phím với mục đang chọn.
- Bố cục hai cột trên laptop giúp đối chiếu câu viết với nhận xét. Bố cục một cột trên điện thoại giữ câu hỏi và ô nhập gần nhau.

## 2. Ba vấn đề đã tái hiện

### P0 · Mất từ khóa và nghĩa khi quay lại từ Đã lưu

1. Gõ `light`, nhấn Enter rồi → để xem nghĩa thứ hai, “nhẹ”.
2. Lưu từ bằng ⌘ Enter. Nhấn ⌘ Shift Enter để mở Đã lưu rồi nhấn lại để quay về Tất cả.
3. Quan sát ô tìm kiếm và nghĩa đang chọn.

**Kết quả V5.** Ô tìm kiếm bị xóa. Từ “light” hiện lại ở nghĩa đầu tiên, “ánh sáng”.

**Điều kiện đạt.** Hai danh sách nhớ riêng từ khóa, từ đang chọn và nghĩa đang xem. Khi quay về, người học vẫn thấy “nhẹ”. Nếu mục vừa bị xóa, chọn mục hợp lệ gần nhất hoặc cho thấy cách thoát khỏi danh sách trống.

### P0 · Viết lại câu chọn toàn bộ nội dung

1. Kiểm tra câu mẫu “I go to school yesterday.”
2. Bấm **Viết lại câu** và quan sát vùng chọn trước khi nhập.

**Kết quả V5.** Cả 25 ký tự được chọn. Gõ “went” lúc này sẽ thay cả câu.

**Điều kiện đạt.** Với lỗi mẫu, chỉ chọn “go”. Gõ “went” phải cho kết quả “I went to school yesterday.” và giữ nguyên dấu câu. Khi có nhiều lỗi, cho phép chọn lỗi cần sửa.

### P0 · Luyện đọc ghi đè bản nháp

1. Nhập một đoạn riêng trong **Giọng đọc**.
2. Quay về **Ngữ pháp** và bấm **Luyện đọc** dưới câu mẫu.
3. Kiểm tra nội dung ô đọc và khả năng trở lại đoạn tự nhập.

**Kết quả V5.** Câu mẫu thay thế đoạn tự nhập. Giao diện không có thao tác khôi phục đoạn trước.

**Điều kiện đạt.** Tách bản nháp tự nhập khỏi câu chuyển từ bài học. Sau khi luyện câu mẫu, người học có thể quay lại đúng đoạn đang soạn mà không cần nhập lại.

## 3. Tra từ mà vẫn nhìn thấy câu đang viết

Hộp thoại V5 phù hợp khi so sánh nhiều nghĩa. Với nhu cầu tra nhanh, thử hai mức hiển thị.

- **Tra nhanh tại chỗ.** Khi chọn “yesterday”, hiện một thẻ nhỏ gần từ gồm phiên âm, nghĩa “hôm qua”, nút nghe, lưu và **Xem đầy đủ**. Tránh che câu đang viết.
- **Tra chuyên sâu.** Giữ từ điển V5 khi nhấn ⌘ K hoặc chọn **Xem đầy đủ**. Chuyển tiếp từ và nghĩa đang xem.

Kiểm tra bằng cách đặt con trỏ giữa câu, tra từ, đóng bằng Esc rồi gõ tiếp một ký tự. Ký tự phải xuất hiện đúng chỗ. Khi mở từ nút riêng, trả focus về nút đó. Trên Windows và Linux, thử Ctrl thay cho ⌘ và kiểm tra xung đột với trình duyệt.

## 4. Phản hồi ngữ pháp và động lực học tiếp

### Khi cần sửa

Đặt lời giải thích cạnh từ sai và cho người học tự sửa. Chỉ ghi nhận điều hệ thống có đủ căn cứ để xác nhận.

> I ~~go~~ **went** to school yesterday.
>
> “Yesterday” cho biết việc đã xảy ra hôm qua. Thử đổi “go” thành “went” nhé.
>
> **Tự sửa lại** · **Nghe câu đúng**

### Khi trả lời đúng

V5 báo “Gia sư chưa phát hiện lỗi trong câu này” rồi vẫn mời **Viết lại câu**. Khi đã xác minh được điểm ngữ pháp, có thể phản hồi cụ thể hơn.

> **Bạn đã dùng đúng “went” để kể chuyện hôm qua.**
>
> I went to school yesterday.
>
> **Thử câu tiếp theo** · **Luyện nói** · **Kết thúc**

Giữ kết quả trên màn hình đến khi người học chọn bước tiếp theo. Nếu hệ thống chưa chắc chắn hoặc mất kết nối, giữ câu gốc và phân biệt rõ sự cố kỹ thuật với lỗi kiến thức.

## 5. Luồng học đề xuất

1. Đọc câu hỏi và bắt đầu viết.
2. Khi gặp từ lạ, tra nhanh rồi tiếp tục viết đúng vị trí cũ.
3. Kiểm tra câu. Nếu cần sửa, nhận một gợi ý cụ thể và thử lại ngay tại lỗi.
4. Khi hoàn thành, xem điểm đã làm đúng và nghe lại nếu muốn.
5. Chủ động chọn câu tiếp theo, luyện nói hoặc nghỉ.

## 6. Danh sách ưu tiên V6

| Ưu tiên | Khu vực | Việc cần làm |
|---|---|---|
| P0 | Từ điển | Khôi phục từ khóa, từ và nghĩa khi chuyển danh sách |
| P0 | Ngữ pháp | Chọn đúng phần cần sửa |
| P0 | Giọng đọc | Giữ bản nháp riêng khi nhận câu từ bài học |
| P1 | Từ điển | Thử tra nhanh tại chỗ và giữ đường mở bản đầy đủ |
| P1 | Ngữ pháp | Giải thích cụ thể, cho tự sửa và chọn bước tiếp theo |
| P2 | Điện thoại | Chỉnh khoảng cách cụm nút, thử với bàn phím ảo thật |
| P2 | Giọng đọc | Hiển thị tiến trình khi có âm thanh thật |
| P2 | Toàn trang | Dùng chuyển động nhẹ để báo thay đổi và hỗ trợ giảm chuyển động |

**Cách kiểm chứng sau khi sửa.** Chạy lại ba ca P0 bằng bàn phím và chuột hoặc cảm ứng. So sánh số lần phải nhập lại, đặt lại con trỏ và cuộn tìm chỗ cũ. Trong buổi thử 15–30 phút với người học, quan sát họ có tự sửa được câu tiếp theo hay không và hỏi lúc nào họ bị mất mạch. Ghi riêng hành vi quan sát được và cảm nhận do người học chia sẻ.
