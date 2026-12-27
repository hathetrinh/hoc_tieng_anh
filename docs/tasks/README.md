# Daylish — Bảng theo dõi triển khai

[Daylish V8 · Theo dõi 30 việc triển khai](../tutor/daylish-v8-tasks.md)

Cập nhật ngày 2026-12-26. [Tầm nhìn](../tam-nhin-daylish.md) · [Hiện trạng ứng dụng](../daylish.md) · [Kiểm thử](../development.md)

**Bản chính đến [T07](07-time-machine.md). [Bản thử T09–T12](../preview.md) có hồ sơ riêng và chưa phát hành cho học viên.** Đã chạy mô phỏng [T08](08-thu-nghiem.md) và chuẩn bị [phiếu quan sát](../pilot.md). Cần nghiệm thu trên thiết bị thật trước khi thử với học viên. P0 kiểm chứng trọn vòng học bảy ngày. P1 thử chủ đề thứ hai rồi mở rộng. P2 kiểm chứng khả năng duy trì dài hạn. Các ngày học là mốc trải nghiệm của người học, không phải hạn giao phần mềm.

**[Mở bảng tình trạng của tất cả task](TINH-TRANG.md)**

## Kết quả rà soát ngày 2026-12-25

Đã đối chiếu 12 task T01–T12 với [tầm nhìn](../tam-nhin-daylish.md), [luồng học](../../app.js), [thử thách](../../challenges.js) và [kiểm thử luồng](../../tests/flow.cjs). Lệnh `node tests/flow.cjs` đã đạt. Chưa chạy thử trên thiết bị hoặc với nhóm học viên trong lần rà soát tài liệu này.

- T01 và T02 có thể làm song song nếu thống nhất mã mục tiêu. T03 và T04 dùng chung cách ghi nhận lần tự thử đầu.
- T05, T06 và T07 cùng cần kết quả chấm và lịch sử hỗ trợ. T08 kiểm tra ba phần này trong một tuần học thực tế.
- Hoàn thành báo cáo T08 vẫn có thể dẫn đến quyết định sửa tiếp. Giữ T09 ở trạng thái chờ đến khi báo cáo xác nhận mở rộng.
- T10 có phạm vi rộng, cần ghi tiến độ từng phòng trong nhật ký. Với T11 và T12, phân biệt tính năng đã phát hành với thời gian quan sát thực tế.

## Cách cập nhật sau mỗi lần làm việc

1. Trong file task, đánh dấu các điều kiện đã kiểm chứng. Gắn đường dẫn tới thay đổi, kết quả kiểm thử hoặc báo cáo quan sát đã ẩn thông tin cá nhân. Với thay đổi giao diện, đính kèm ảnh và ghi rõ kiểm tra chưa chạy.
2. Cập nhật người phụ trách, ngày, bước tiếp theo, vướng mắc và trạng thái. Dùng Chờ phụ thuộc → Sẵn sàng → Đang làm → Chờ nghiệm thu → Hoàn thành. Dùng Bị chặn khi phát sinh trở ngại và ghi rõ điều cần gỡ.
3. Thêm một dòng nhật ký, giữ lịch sử cũ. Tính tiến độ bằng số ô hoàn tất chia tổng số ô. Chỉ đóng task khi đủ điều kiện và có minh chứng.
4. Từ thư mục gốc chạy `python3 scripts/task_status.py` với Python 3.11+ để tạo lại bảng. Dùng `python3 scripts/task_status.py --check` để phát hiện bảng cũ hoặc tiến độ sai. Chỉ sửa trong file task gốc, giữ định dạng bảng, tiêu đề và nhật ký. Nhận xét rà soát là mốc lịch sử, dòng nhật ký cuối phản ánh thay đổi mới nhất.
5. Khi đóng một task, kiểm tra và cập nhật trạng thái các task phụ thuộc. Nếu đủ phụ thuộc nhưng còn chờ quyết định, ghi rõ lý do tại mục vướng mắc.
