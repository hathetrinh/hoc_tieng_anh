# Daylish V7 · Góc tự học trên trang chính

Ngày 27/12/2026 · [Review V6](daylish-v6-ux-review.md) · [Kịch bản UX](../../skills/design-learning-ui/references/ux-audit.md)

## Kết luận

Ưu tiên giữ phiên học khi chuyển trang. Việc chuyển giữa các mục trong Góc tự học và việc rời hẳn trang qua liên kết Trang chính hiện có kết quả khác nhau. Danh sách từ đã lưu còn sau khi quay lại, còn bản nháp và kết quả ba câu chỉ tồn tại khi trang đang mở. Chưa có bằng chứng cho thấy mất XP hoặc tiến độ lộ trình.

## Phát hiện theo mức ưu tiên

### Cao · Rời trang làm mất bản nháp và kết quả tự học

Làm đủ ba câu, mở tổng kết, chuyển sang Giọng đọc và nhập một bản nháp. Chọn Trang chính rồi mở lại Góc tự học. Trên cả sáu khung nhìn, bài trở về câu 1/3 và Bản nháp trống. Giới hạn này có trong README nhưng không có lời nhắc ngay khi rời trang.

Cân nhắc lưu tạm theo phiên và hồ sơ, gồm câu đang làm, nội dung, trạng thái tổng kết, mục hiện tại và các bản sửa giọng đọc. Nếu không thể lưu, thông báo trước khi rời trang có nội dung chưa lưu. Kiểm tra thêm trường hợp đổi tài khoản và chủ động luyện lại từ đầu. [Khởi tạo bài](../../src/tutor/demo/demo.js#L708) · [Bản nháp](../../src/tutor/demo/demo.js#L669)

### Vừa · Đường về không giữ mục xuất phát

Từ Lộ trình chọn Góc tự học rồi Trang chính. Mục Hôm nay được mở ở cả sáu kích thước. Lưu mục xuất phát và khôi phục cả vị trí đọc khi quay về. Nếu mở trực tiếp Góc tự học, cho về Hôm nay. [Liên kết trở về](../../scripts/build_tutor_demo.py#L21)

### Vừa · Hai khoảng trắng làm mất kết quả đúng

Ở câu 2, gõ `I  drank water yesterday.` với hai khoảng trắng sau I. Trang hiện cảnh báo ngoài mẫu. Xóa một khoảng trắng thì câu được chấp nhận. Bộ kiểm tra chia chuỗi theo từng dấu cách. Khi cho phép khoảng trắng linh hoạt, phải tính vùng chọn từ vị trí thật trong bản gốc. Thử cả `I  drink water yesterday.` và kiểm tra chỉ từ drink được chọn. [Kiểm tra câu](../../src/tutor/demo/demo.js#L72)

### Vừa · Lỗi nghe đè lên nút tra từ

Với khung 320 × 568, mở thẻ yesterday rồi bấm Nghe khi trình duyệt báo lỗi phát âm thanh. Vùng thông báo chồng khoảng 18 px lên nút Xem đầy đủ. Đo bằng lỗi giả lập. Cho thông báo chiếm chỗ trong bố cục và tính lại vị trí thẻ. Kiểm tra cả trạng thái nghe, dừng và lỗi. [CSS trạng thái](../../src/tutor/demo/style.css#L1573)

### Cần thử với người học · Chưa rõ nhiệm vụ khi vào bài

Trang hỏi “What did you do yesterday?” nhưng chỉ chấp nhận sửa động từ trong câu mẫu. Máy tính hiện cả đáp án trước khi thử. Ở 320 × 568, người dùng thấy câu mẫu và nút Kiểm tra câu trước khi thấy phần gợi ý ở dưới. Thử đặt chỉ dẫn “Đổi động từ trong câu mẫu sang quá khứ” cạnh ô nhập và cho mở đáp án khi cần. Quan sát xem người học có tự xác định được nhiệm vụ ngay từ lần đầu.

## Bằng chứng và giới hạn

- Kiểm tra gói tĩnh cục bộ trong Chrome headless ở 1200 × 680, 900 × 600, 801 × 600, 768 × 1024, 360 × 740 và 320 × 568. Không thấy tràn ngang trang Ngữ pháp khi mới vào. Mở được tổng kết trên cả sáu khung.
- [Kiểm thử tích hợp](../../tests/self-study.cjs) và [kiểm thử đóng gói](../../tests/pages.cjs) đều đạt. Các ca bổ sung ở trên được thử riêng, chưa đưa vào bộ kiểm thử tự động của dự án.
- Dùng hồ sơ tạm và mô phỏng API giọng đọc. Chưa xác minh chất lượng âm thanh, bàn phím ảo, thiết bị thật, đồng bộ tài khoản hay trang công khai. Không gọi model.
