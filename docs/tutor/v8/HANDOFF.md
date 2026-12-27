# Bàn giao Daylish V8 · 27/12/2026

**Bắt đầu từ [checklist 20/30](../daylish-v8-tasks.md) và [giao tiếp với model](model.md).** Code đang ở thư mục làm việc, gồm cả file chưa được Git theo dõi. Giữ các thay đổi đang có khi tiếp tục. Bản chính vẫn là V7. V8 chưa phát hành.

## Mở lại bản hiện tại

Chạy từ thư mục gốc với Python 3.11+. Mở trực tiếp file HTML, không cần chạy máy chủ. Khi xem UI, giữ demo ngoại tuyến để máy còn tài nguyên cho việc làm model.

~~~sh
python3 scripts/build_tutor_demo.py --v8
python3 scripts/build_tutor_demo.py --v8 --voice
open dist/daylish-demo-v8.html
~~~

- [Trang chủ](home1366.png) có phím 1–6 cho Viết câu, Giao tiếp, Khám phá, Từ điển, Luyện nghe và Ôn tập. Esc đóng lớp hiện tại. Ưu tiên bàn phím, focus rõ và quay lại đúng chỗ đang viết.
- Bản cập nhật cuối nhúng 8 MP3 từ kho học liệu. Nhấn 5 để thử [bài nghe 5 câu](listening360.png), R nghe lại, T xem lời thoại. Thoát rồi vào lại giữ câu đang học trong bộ nhớ trang. Tải lại sẽ bắt đầu lại bài nghe.
- Viết câu dùng ba tình huống mẫu. Ngoài các MP3 nhúng, demo mô phỏng phát âm. File dist/daylish-voice-v8.html dùng giọng trình duyệt theo yêu cầu. Dữ liệu V8 riêng theo hồ sơ, chưa đồng bộ tiến độ với V7.

## Chỗ sửa

- [Script dựng HTML](../../../scripts/build_tutor_demo.py) ghép [mã nguồn](../../../src/tutor/demo/). Chỉnh home.* cho Home và hoạt động, workspace.* cho màn viết và lưu câu. demo.js, page.html và style.css dùng chung với V7. Các HTML trong dist là đầu ra được tạo lại.
- [Dữ liệu viết mẫu](../../../assets/tutor/workspace-v8.json) · [kiểm thử](../../../tests/tutor-v8.cjs) · [kế hoạch](../daylish-v8-plan.md). Trang src/tutor/index.html phục vụ bản gia sư riêng trên Mac.
- Chrome ngoại tuyến đã đạt ở 320, 360, 768 và 1366 px, gồm phát MP3 và chuyển nhanh giữa các hộp thoại. Demo V7 đã qua kiểm thử hồi quy. Chưa kiểm tra loa, điện thoại thật hay chất lượng model trong V8.

Dùng Node.js 24, Chrome và Playwright theo [README](../../../README.md). Nếu Playwright ở vị trí khác, thay NODE_PATH theo máy.

~~~sh
python3 scripts/build_tutor_demo.py
NODE_PATH=/tmp/daylish-test/node_modules node tests/tutor-v8.cjs
NODE_PATH=/tmp/daylish-test/node_modules node tests/tutor-demo.cjs
~~~

## Việc tiếp theo

1. Task 23 có thể tiếp tục ngay. Đối chiếu hợp đồng dữ liệu với model hiện tại, đặc biệt cách xử lý nhiều lỗi và tác vụ diễn đạt từ tiếng Việt. Bản server đã xem có /practice và /dictionary. Chưa xác nhận API diễn đạt tiếng Việt. Task 24–25 mới thử với phản hồi giả.
2. Task 17 cần điện thoại thật. Dùng [phiếu quan sát](observe.md) để kiểm tra bàn phím, focus, bản nháp và âm thanh trước các task 19–22. Chưa có kết quả người học.
3. Theo checklist, task 26 và 28–30 còn chờ kiểm chứng và tích hợp. Chưa gọi model từ V8 hay thay trang chính.
