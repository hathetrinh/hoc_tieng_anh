# T03 — Chấm theo ý và quản lý đề mới

[Tình trạng toàn dự án](TINH-TRANG.md) · Tầm nhìn [§3](../tam-nhin-daylish.md#phan-3) · [§7](../tam-nhin-daylish.md#phan-7) · [§12](../tam-nhin-daylish.md#phan-12)

**Kết quả cần đạt** — Kết quả phản ánh đúng thứ đã thử và mức trợ giúp.

**Hiện trạng ban đầu** — Bài cơ bản so một mẫu, thử thách có danh sách đáp án.

| Thông số | Giá trị |
|---|---|
| Ưu tiên | P0 |
| Trạng thái | Chờ phụ thuộc |
| Tiến độ | 4/4 · 100% |
| Phụ thuộc | [T01](01-muc-tieu.md), [T02](02-du-lieu.md) |
| Phụ trách | Codex |
| Bắt đầu / hoàn thành | 2026-12-26 / — |
| Cập nhật gần nhất | 2026-12-26 |
| Vướng mắc ngoài phụ thuộc | Chrome dừng khi khởi động, chưa kiểm tra UI thật |
| Bước tiếp theo | Nghiệm thu T01 rồi chạy tests/smoke.cjs trên Chrome trước khi đóng T03, chấp nhận các biến thể đã duyệt |
| Minh chứng nghiệm thu | [Cách chấm](../meet.md) · [Kiểm thử T03](../../tests/assessment.cjs) |

## Rà soát ngày 2026-12-25

**Nhận xét** — Chấm một mẫu có thể từ chối lời đáp tự nhiên. Đề thi mới chỉ tránh trùng trong một lượt.

Dùng chung lịch sử tiếp xúc giữa học, nhập vai và thi. Giữ nguyên tình trạng mới hay cũ ngay trước lần phát đề.

## Điều kiện hoàn thành

- [x] Tách bài nhớ đúng mẫu khỏi bài đạt ý giao tiếp, chấp nhận các biến thể đã duyệt
- [x] Ghi nhận đề đã gặp ngay khi nghe hoặc xem ở mọi khu vực, hết đề mới thì chuyển sang luyện lại
- [x] Tách nhận ra, tự nhớ, còn nhớ và vận dụng theo từng kỹ năng, câu ngoài bộ chấm được đối chiếu thủ công
- [x] Kiểm thử chọn đúng không đạt nói, xem mẫu không tính tự đáp và đề đã nghe không tính mới

## Nhật ký thực hiện

| Ngày | Trạng thái | Tiến độ | Thay đổi và minh chứng |
|---|---|---|---|
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Khởi tạo từ tầm nhìn và đối chiếu tính năng hiện có. |
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Rà soát phạm vi và phụ thuộc. Chấm một mẫu có thể từ chối lời đáp tự nhiên. Đề thi mới chỉ tránh trùng trong một lượt. |
| 2026-12-26 | Chờ phụ thuộc | 4/4 | Đã triển khai và kiểm thử mô phỏng bốn tiêu chí. Chờ T01, T02 và kiểm thử giao diện trước khi đóng. |
| 2026-12-26 | Chờ phụ thuộc | 4/4 | Kiểm thử phân biệt thiếu câu hỏi tên ở đề trực tiếp và đủ ý với Jo đạt. Chờ T01 và T02. |
| 2026-12-26 | Chờ phụ thuộc | 4/4 | Sửa nhận diện lời chào có tên người đối thoại và ba cách hỏi tên. [Kiểm thử](../../tests/assessment.cjs) phân biệt chào người kia với tự giới thiệu. |
| 2026-12-26 | Chờ phụ thuộc | 4/4 | T02 đã đủ tiêu chí. Còn chờ T01 và xác minh giao diện trên thiết bị. |
