# Daylish V8 · Danh sách công việc

[Kế hoạch và tiêu chí quyết định](daylish-v8-plan.md) · [Bảng công việc chung](../tasks/README.md)

**27/12/2026 · 21/30 hoàn thành.** Bản thử đã sẵn sàng. Tiếp theo là 17 trên điện thoại thật và bộ chuyển đổi cho Nano trước 26. Các số sau chữ “cần” là mã việc phải hoàn thành trước.

Phân công đề xuất cho Codex làm giao diện, dữ liệu mẫu và kiểm thử, phối hợp với người làm model ở 23–26. Nhóm sản phẩm phụ trách 18–22. Theo dõi V8 riêng để giữ nguyên số liệu tiến độ cũ.

## V8.0 · Bản xem thử đầu tiên

- [x] **01 · Tách bản dựng**. Thêm tùy chọn vào [script dựng demo](../../scripts/build_tutor_demo.py). Mở dist/daylish-demo-v8.html thấy V8 · Demo. Lệnh cũ vẫn tạo V7, trang chính giữ nguyên.
- [x] **02 · Soạn dữ liệu mẫu**. Tạo ba bộ đi làm, ăn uống, gặp bạn. Mỗi bộ có ý tiếng Việt, câu đúng, câu sai, chỗ sửa, lý do và câu hỏi tiếp nối. Kiểm tra đủ trường và mã không trùng.
- [x] **03 · Dựng màn viết** (cần 01). Mở trang là gõ được dưới gợi ý “Hôm qua bạn đã làm gì?”. Nhìn rõ focus và chọn được ví dụ khi chưa biết viết gì.
- [x] **04 · Ghép câu với mẫu** (cần 02, 03). Câu đúng, sai, trống và ngoài mẫu có kết quả riêng. Bỏ qua khoảng trắng thừa. Không gọi mạng.
- [x] **05 · Gợi ý cách nói** (cần 04). Nhập “Hôm qua mình đi làm.” thấy câu tiếng Anh. Chỉ thay bản gốc khi chọn dùng gợi ý và có thể hoàn tác.
- [x] **06 · Sửa câu tiếng Anh** (cần 04). Với “Yesterday I go to work.” hiển thị go → went và lý do bằng tiếng Việt. Sửa tiếp sẽ đánh dấu phản hồi cũ, gửi lại câu đúng được xác nhận.
- [x] **07 · Mời viết câu thứ hai** (cần 05, 06). Thấy “Bạn đã gặp ai?” sau câu đầu. Có thể viết tiếp hoặc dừng. Thử trọn lượt viết → sửa → viết tiếp khi ngắt mạng.

## V8.0 · Hoàn thiện luồng học

- [x] **08 · Giữ bản nháp** (cần 03). Tải lại trong cùng tab khôi phục nội dung theo hồ sơ. Đổi hồ sơ không lộ bài của người trước.
- [x] **09 · Giao tiếp và Khám phá** (cần 08). Mỗi lối phụ mở được một nội dung mẫu ngoại tuyến. Quay lại đúng bản nháp, vùng chọn và vị trí cuộn.
- [x] **10 · Tra từ khi viết** (cần 03). Chọn went, dùng F2 tra nhanh hoặc Ctrl/⌘ K mở từ điển. Esc đóng từng lớp và trả vùng chọn. Từ không có dữ liệu vẫn quay lại viết được.
- [x] **11 · Lưu từ và mở lại** (cần 10). Ctrl/⌘ Shift Enter đổi giữa danh sách đã lưu và tra từ. Giữ truy vấn, nghĩa đang xem và không lưu trùng.
- [x] **12 · Nghe từ và câu** (cần 05, 10). Mô phỏng nghe, dừng và chuyển nội dung. Hiện rõ đây là mô phỏng, giữ nguyên câu đang viết.
- [x] **13 · Lưu câu** (cần 06, 08). Chọn lưu bản gốc hoặc bản sửa, mở lại và xóa được theo hồ sơ. Tách khỏi danh sách từ. Khi bộ nhớ bị chặn, báo lỗi và giữ bài.
- [x] **14 · Kiểm tra bàn phím** (cần 09–13). Hoàn thành luồng chỉ bằng bàn phím. Tab và Shift Tab đi đúng thứ tự. Ctrl/⌘ Enter chỉ tác động trong lớp đang mở. Gõ tiếng Việt và giữ Enter không gửi nhầm.
- [x] **15 · Chỉnh bố cục** (cần 09–13). Ở 1366×768 xem bài và phản hồi cạnh nhau. Ở 360×800 nút quay lại sửa dễ chạm, không tràn ngang. Lưu ảnh hai kích thước.
- [x] **16 · Kiểm thử tự động** (cần 14, 15, 07). Thêm tests/tutor-v8.cjs kiểm tra luồng chính, lỗi lưu, khôi phục focus và không có yêu cầu mạng. Chạy lại tests/tutor-demo.cjs và tests/self-study.cjs cho V7.
- [ ] **17 · Review UX trên thiết bị thật** (cần 16). Dùng design-learning-ui. Thử bàn phím ảo, ghi thiết bị và ảnh. Sửa và thử lại mọi lỗi mất bài, sai hồ sơ hoặc kẹt focus trước khi mời người học.

## V8.1 · Kiểm chứng với người học

- [x] **18 · Soạn phiếu thử** (cần 07). Chuẩn bị hai câu tương đương cho V7 và V8, đảo thứ tự giữa người thử. Tách phần gợi ý tiếng Việt chỉ có trên V8. Ghi riêng trở ngại do dữ liệu mẫu và âm thanh mô phỏng.
- [ ] **19 · Chuẩn bị nhóm thử** (cần 17, 18). Sau khi được phép mời, xếp lịch 5–8 người gồm người mới và người quen tự học. Dùng mã ẩn danh.
- [ ] **20 · Quan sát buổi đầu** (cần 19). Ghi thời gian sửa đúng, số lần cần giúp, mất vị trí và ai tự viết câu thứ hai khi được quyền dừng.
- [ ] **21 · Kiểm tra hôm sau** (cần 20). Dùng ngữ cảnh mới, ẩn đáp án. Tách người tự quay lại và người quay lại sau lời nhắc.
- [ ] **22 · Quyết định tiếp tục hay sửa** (cần 21). Lưu số đếm và nguyên nhân vào docs/tutor/daylish-v8-pilot.md. Đề xuất đi tiếp khi ít nhất 75% tự hoàn thành, ít nhất 50% tự viết thêm, không mất bài và luồng chung không khó hơn V7. Nếu chưa đạt, ghi việc cần sửa và thử lại.

## V8.2 · Model và trang chính

- [x] **23 · Thống nhất dữ liệu trao đổi**. Đối chiếu [server](../../src/tutor/server.py) với hai tác vụ sửa câu và diễn đạt từ tiếng Việt. Ghi mẫu đầu vào, kết quả, lỗi và khả năng còn thiếu. Làm bằng tài liệu, không gọi model.
- [x] **24 · Tách nguồn phản hồi** (cần 04, 23). Dùng cùng một cách hiển thị cho dữ liệu mẫu và kết quả giả lập từ server. Bản demo luôn dùng mẫu.
- [x] **25 · Xử lý phản hồi chậm** (cần 24). Giả lập mất kết nối, dữ liệu sai định dạng và kết quả về ngược thứ tự. Không ghi đè câu mới, cho thử lại và không tự gửi khi gõ.
- [ ] **26 · Thử model thật** (cần 22 đạt, 25). Khi được phép chạy model, kiểm tra câu đúng, nhiều cách nói hợp lệ, lỗi phổ biến và độ trễ. Ghi kết quả từng tác vụ, chỉ bật phần đã xác minh.
- [x] **27 · Nối giọng đọc trình duyệt** (cần 12). Trong bản tích hợp riêng, nghe và dừng được theo yêu cầu. Thiếu giọng vẫn viết, tra và lưu bình thường.
- [ ] **28 · Thêm lối vào tùy chọn** (cần 26, 27). Báo rõ lúc nào câu được gửi tới máy chủ. Quay về đúng bài gốc. Khi thiếu server vẫn mở được V7. Hiển thị đúng nhãn từng bản.
- [ ] **29 · Đóng gói và thử quay về V7** (cần 28). Chạy python3 scripts/package_site.py và ba bộ test ở 16. Tắt lối vào V8, kiểm tra tiến độ, bản nháp và dữ liệu đã lưu còn nguyên.
- [ ] **30 · Chốt bản phát hành** (cần 29). Ghi kết quả, hạn chế, ảnh và cách quay lại V7. Chỉ cập nhật nhãn trang chính khi phát hành thực tế. Đăng công khai cần quyết định riêng.

## Nhật ký

Khi hoàn thành, tích ô, cập nhật tổng và thêm dòng gồm ngày, mã việc, người thực hiện, minh chứng, phần chưa kiểm tra và việc tiếp theo.

- 27/12/2026 · Codex tách kế hoạch thành 30 việc. Chưa triển khai. Bắt đầu 01, 02 và 23.

- 27/12/2026 · Codex hoàn thành 01–16. [Dữ liệu mẫu](../../assets/tutor/workspace-v8.json) · [Mã giao diện](../../src/tutor/demo/workspace.js) · [Kiểm thử](../../tests/tutor-v8.cjs). Chrome ngoại tuyến đạt ở chiều rộng 320, 360, 768 và 1366 px. Bộ tutor-demo và self-study đạt. Mô phỏng sự kiện bộ gõ, chưa kiểm tra bàn phím thật.
- 27/12/2026 · 17 chờ điện thoại thật. 18 đã có [phiếu thử](v8/observe.md). Chưa mời người học hoặc thu kết quả.
- 27/12/2026 · 23 đã có [đề xuất dữ liệu](v8/model.md), chờ xác nhận. 24–25 dùng phản hồi giả, đã thử sai định dạng, lỗi kết nối, thử lại và đảo thứ tự. 27 có bản thử giọng riêng, kiểm tra bằng đối tượng giả trong Chrome, chưa nghe trên thiết bị. 26 và 28–30 chưa thực hiện.

- 27/12/2026 · Bổ sung Trang chủ V8, sáu lối vào, tiếp tục bản nháp, Sổ tay và tiến độ riêng theo hồ sơ trong bản thử. Luyện chào hỏi hai lượt, giải câu đố chìa khóa và ôn đúng nghĩa đã lưu. Kiểm thử Chrome 320, 360, 768 và 1366 px, kiểm tra hồi quy bản demo V7. Chưa kết nối tiến độ trang chính.

- 27/12/2026 · Thêm bài nghe 5 câu, phát MP3 nhúng từ học liệu có sẵn cho Giao tiếp, Khám phá và Luyện nghe. Kiểm thử Chrome ngoại tuyến xác nhận thời gian phát tăng ở tốc độ thường và 0,75 lần, phím R/T, thoát và tiếp tục, trả lời đủ 5 câu. Đã sửa lỗi sự kiện đóng hộp thoại trước làm mất phím tắt của bài mới. Chưa kiểm tra loa hoặc điện thoại thật.

- 27/12/2026 · Claude review bằng design-learning-ui và sửa màn viết, hộp thoại. Lần sai đầu chỉ gợi ý, bấm Xem đáp án mới hiện câu đúng. Nhận ra dạng sai như goed, giữ câu dùng động từ khác ở ngoài phạm vi. Báo lưu cạnh nút, hoàn tác khi xóa câu và khi thay bản nháp, nút chạm từ 44 px trên màn hình hẹp. Chrome ngoại tuyến đạt ở 320, 360, 768 và 1366 px. Chưa thử điện thoại thật.

- 27/12/2026 · 23 đã viết lại [dữ liệu phản hồi](v8/model.md) theo mã của gia sư trên Mac và Nano. Phản hồi thật có nhiều chỗ sửa, V8 cần đổi trước việc 26. Chờ xác nhận ba câu hỏi. Chưa gọi model.

- 27/12/2026 · Chốt 23: nối Nano trước, chưa gợi ý từ tiếng Việt, tách chỗ sửa gộp ở bộ chấm. V8 hiển thị nhiều chỗ sửa trong một câu, gồm thêm và bỏ từ, danh sách dời theo khi đang sửa. Có câu mẫu bốn lỗi và ba trạng thái time, unrelated, unsure. Thử bằng phản hồi giả trong Chrome ở 320, 360 và 1366 px. Chưa gọi model.

- 27/12/2026 · Chủ dự án quyết định đưa V8 lên Góc tự học ngay vì chưa có người học, trước các việc 17–30. V8 dùng giọng thiết bị, giữ từ đã lưu từ V7, nhớ bản nháp và phần Giọng đọc khi rời trang. Trang chính đổi nhãn V8. Chưa có model, chưa thử điện thoại thật. Các việc 17–30 vẫn giữ trạng thái cũ.

- 27/12/2026 · Bản thử riêng chạy Nano lần 3 trong trình duyệt máy tính, xem [cách mở và kết quả](v8/model.md#bản-thử-nano). Bộ so sánh câu đã tách các lỗi đứng cạnh nhau cho cả Mac và Nano. Chưa đưa lên trang chính, chưa đánh dấu 26 vì model chưa đạt ngưỡng.

### Ảnh bản thử

[Luyện nghe desktop](v8/listening1366.png) · [Luyện nghe màn hình hẹp](v8/listening360.png)

[Trang chủ desktop](v8/home1366.png) · [Trang chủ màn hình hẹp](v8/home360.png)


| Màn hình | Viết | Phản hồi |
|---|---|---|
| Desktop 1366 px | [Viết câu](v8/write1366.png) | [Sửa câu](v8/repair1366.png) |
| Chrome 360 px | [Viết câu](v8/write360.png) | [Sửa câu](v8/repair360.png) |
