# Daylish V8 · Từ ý mình muốn nói đến câu tự viết được

[Daylish V8 · Theo dõi 30 việc triển khai](daylish-v8-tasks.md)

Kế hoạch đề xuất ngày 27/12/2026. Đã có bản thử ngoại tuyến riêng. Chưa đo trên người học.

**Phiên bản hiện tại** — Trang chính và Góc tự học đang ở V7. Đặt nhãn phiên bản cạnh tên Daylish trên cả hai trang. Bản thử V8 dùng nhãn riêng. Chỉ đổi nhãn trang chính khi phát hành bản mới.

**Mục tiêu** — Người Việt đang viết một câu về cuộc sống của mình có thể tìm cách diễn đạt, hiểu một chỗ cần sửa, nghe rồi tự viết tiếp mà không mất vị trí. Ưu tiên đo xem họ có tự viết được câu thứ hai.

## Cảnh dùng để nghiệm thu bản đầu

1. Mở Góc tự học, thấy ngay ô viết và gợi ý “Hôm qua bạn đã làm gì?”. Có thể gõ ngay hoặc chọn một câu mẫu. Giao tiếp và Khám phá là hai lối phụ dẫn đến nội dung hiện có. Người học được quay về bản nháp.
2. Gõ “Hôm qua mình đi làm.” và chọn “Gợi ý cách nói”. Nhận “I went to work yesterday.” Có thể nghe hoặc thử tự viết. Chỉ thay nội dung khi người học chủ động chọn và có thể hoàn tác.
3. Thử viết “Yesterday I go to work.” rồi kiểm tra. Giữ nguyên câu gốc, đánh dấu go → went, giải thích ngắn bằng tiếng Việt. Cho sửa ngay. Khi gõ tiếp, phản hồi cũ phải được nhận biết là dành cho bản trước.
4. Chọn went, tra nghĩa, lưu từ, nghe câu mẫu, đóng bảng. Gõ tiếp đúng chỗ. Khi lưu cả câu, cho biết đã lưu bản nào và mở lại được từ đâu.
5. Gợi ý tùy chọn “Bạn đã gặp ai?”. Để người học tự viết, có thể kết thúc ngay. Không tự chuyển bài.

## Thứ tự triển khai

Các ước lượng dưới đây tính cho một người phát triển, chưa gồm thời gian tuyển người thử, chờ model hoặc sửa theo phản hồi.

### V8.0 · Bản thử ngoại tuyến riêng (3–5 ngày công)

- [x] **01 · Tách bản thử.** Mở rộng [script dựng trang](../../scripts/build_tutor_demo.py) để xuất thêm dist/daylish-demo-v8.html. Tái sử dụng [giao diện V7](../../src/tutor/demo/) và dữ liệu từ điển. Giữ bản V7 làm đối chứng, giữ nguyên self-study.html trên trang chính.
- [x] **02 · Soạn dữ liệu mẫu.** Chuẩn bị ba tình huống đi làm, ăn uống và gặp bạn. Mỗi tình huống có ý tiếng Việt, câu đúng, lỗi thường gặp, giải thích và lời gợi mở câu tiếp theo. Ghi rõ phạm vi demo. Với câu ngoài mẫu, cho giữ bản nháp và chọn ví dụ, tránh chấm sai hoặc giả vờ hiểu.
- [x] **03 · Dựng màn viết.** Mặc định vào ô viết. Cho chọn “Gợi ý cách nói” hoặc “Kiểm tra câu”. Desktop đặt phản hồi cạnh bài, điện thoại đặt ngay dưới câu và có nút trở lại sửa. Hiển thị focus bằng viền rõ. Kiểm tra hai lối phụ với nội dung tĩnh đóng gói sẵn.
- [x] **04 · Nối tra, nghe, lưu và quay lại.** Dùng lại từ điển, danh sách từ và cơ chế giữ phiên của V7. Mô phỏng phát âm có nhãn trong demo. Lưu câu riêng với từ, theo hồ sơ trong trình duyệt, có thao tác xóa. Bản nháp giữ trong phiên cùng tab. Nếu lưu thất bại, giữ nội dung và báo rõ.
- [x] **05 · Kiểm thử trước khi đưa người dùng xem.** Thêm tests/tutor-v8.cjs theo [bài kiểm thử V7](../../tests/tutor-demo.cjs). Chạy lại cả [kiểm thử trang chính](../../tests/self-study.cjs). Kiểm tra không phát sinh yêu cầu API hoặc tải tài nguyên bên ngoài.

**Mốc xem đầu tiên** sau 01–03. Mở được bản HTML độc lập và thử trọn một lượt viết, nhận gợi ý, tự sửa. Sau 04–05 mới đánh giá khả năng giữ mạch học.

| Thao tác | Hành vi cần giữ |
|---|---|
| Ctrl/⌘ K và F2 | Mở từ điển và tra nhanh theo ngữ cảnh như V7 |
| Ctrl/⌘ Shift Enter | Đổi giữa danh sách từ đã lưu và tra từ |
| Ctrl/⌘ Enter | Chạy hành động chính của vùng đang mở, không gửi bài phía sau hộp thoại |
| Esc | Đóng lớp trên cùng, khôi phục focus, vùng chọn và vị trí cuộn |
| Tab, Shift Tab | Đi được đến mọi thao tác, kể cả nghe và lưu câu. Có nút chạm tương đương |

Kiểm tra bàn phím ở 1366×768, giao diện hẹp ở 360×800 và điện thoại thật khi có thiết bị. Thử bộ gõ tiếng Việt, giữ Enter, tra từ không có kết quả, chuyển hồ sơ, tải lại, lưu trùng và tắt quyền lưu trữ. Lỗi mất bài, sai hồ sơ hoặc kẹt focus phải sửa trước khi thử tiếp.

### V8.1 · Kiểm chứng với 5–8 người học (1–2 ngày công điều phối và tổng hợp)

- [ ] Chọn cả người mới và người đã quen tự học. Mỗi người dùng V7 và V8 với hai câu tương đương, đảo thứ tự giữa người tham gia. Chỉ so sánh tác vụ chung là sửa câu, tra từ, nghe và quay lại viết. Đánh giá riêng phần diễn đạt từ tiếng Việt của V8.
- [ ] Không chỉ cách bấm. Ghi thời gian tới lần sửa thành công, số lần cần trợ giúp, thao tác làm mất vị trí và chất lượng câu sau khi sửa. Cuối buổi cho phép dừng, ghi nhận ai tự viết thêm một câu khác. Ghi riêng giới hạn dữ liệu giả.
- [ ] Ngày sau mời thử một câu đổi ngữ cảnh, không hiện đáp án trước. Phân biệt lượt quay lại tự nguyện với lượt có nhắc. Ghi kết quả ẩn danh vào docs/tutor/daylish-v8-pilot.md.

**Ngưỡng quyết định đề xuất** — Tiếp tục nếu ít nhất 3/4 người thử hoàn thành luồng chung không cần trợ giúp, ít nhất một nửa tự viết thêm và không có lỗi mất bài. Nếu từ hai người trở lên mắc ở ô trống, thử phiên bản có câu dẫn trước. Nếu họ chủ yếu sao chép, thử gợi ý từ khóa trước khi hiện cả câu. Nếu thao tác chung khó hơn V7, giữ V7 trên trang chính và sửa điểm gây vướng. Mẫu nhỏ chỉ giúp phát hiện vấn đề.

### V8.2 · Nối model và đưa lên trang chính (ước lượng 2–4 ngày công sau khi thống nhất giao tiếp với model)

- [ ] Có thể làm song song từ bước 02 bằng dữ liệu mẫu. Thống nhất với người làm model hai tác vụ riêng, kiểm tra tiếng Anh và diễn đạt từ tiếng Việt. Đầu vào gồm tác vụ, văn bản và ngữ cảnh cần thiết. Đầu ra gồm trạng thái, câu đề xuất, thay đổi và giải thích tiếng Việt. Có trạng thái chưa đủ thông tin.
- [ ] Đối chiếu [server hiện tại](../../src/tutor/server.py) với dữ liệu mẫu. Xác minh phạm vi /practice và /dictionary trước khi dùng. Khả năng diễn đạt từ tiếng Việt còn cần xác nhận riêng. Nếu chưa sẵn sàng, chỉ mở tác vụ đã kiểm chứng.
- [ ] Khi được phép thử model, kiểm tra câu đúng, nhiều cách diễn đạt hợp lệ, lỗi phổ biến, phản hồi chậm, sai định dạng, mất kết nối và kết quả đến sau khi người học đã sửa câu. Hủy hoặc bỏ qua kết quả cũ. Không tự gửi bản nháp khi gõ.
- [ ] Dùng lại giọng đọc trình duyệt theo yêu cầu. Khi thiếu giọng, vẫn cho tra, viết và lưu. Nêu rõ khi văn bản được gửi tới máy chủ. Trang tĩnh không có máy chủ vẫn dùng được bài tập V7.
- [ ] Sau khi đạt tiêu chí, cho mở V8 từ Góc tự học bằng tùy chọn có thể tắt. Chạy scripts/package_site.py, kiểm tra bản đóng gói, đường quay về bài gốc và dữ liệu V7. Nếu gặp lỗi, tắt lối vào V8 và giữ dữ liệu đã lưu. Phát hành công khai là bước riêng.

## Sau V8

| Thứ tự đề xuất | Hướng | Điều kiện để ưu tiên |
|---|---|---|
| 1 | My Mistakes · luyện lại lỗi trong câu mới | Lỗi lặp lại và gia sư xác định đúng lỗi |
| 2 | My Day · nhật ký từ câu tự lưu | Người học muốn nối nhiều câu và xem lại theo ngày |
| 3 | Daily Adventure · dùng từ đã học trong truyện | Người học tra và lưu nhiều nhưng hiếm khi dùng lại |
| 4 | English Memory · cá nhân hóa dài hạn | Có nhu cầu rõ, cho phép xem, sửa và xóa điều gia sư nhớ |

Để sau các tính năng cần thêm dữ liệu hoặc nội dung dài hạn. Nếu thử nghiệm cho thấy người học thích tình huống có sẵn hơn viết tự do, ưu tiên giao tiếp có hướng dẫn ở lần thử tiếp theo.
