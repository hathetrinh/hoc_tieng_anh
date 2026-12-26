# T02 — Bảo toàn tiến độ và ghi từng lần thử

[Tình trạng toàn dự án](TINH-TRANG.md) · Tầm nhìn [§7](../tam-nhin-daylish.md#phan-7) · [§12](../tam-nhin-daylish.md#phan-12) · [§13](../tam-nhin-daylish.md#phan-13)

**Kết quả cần đạt** — Đổi thứ tự bài vẫn giữ đúng lịch, âm thanh và lịch sử từng kỹ năng.

**Hiện trạng ban đầu** — Có 28 câu, âm thanh và lịch ôn daylish1 theo vị trí mảng.

| Thông số | Giá trị |
|---|---|
| Ưu tiên | P0 |
| Trạng thái | Chờ nghiệm thu |
| Tiến độ | 3/4 · 75% |
| Phụ thuộc | Không |
| Phụ trách | Codex |
| Bắt đầu / hoàn thành | 2026-12-26 / — |
| Cập nhật gần nhất | 2026-12-26 |
| Vướng mắc ngoài phụ thuộc | Chrome thoát khi khởi động trong môi trường hiện tại |
| Bước tiếp theo | Chạy tests/smoke.cjs trên Chrome để xác nhận lưu, phục hồi và xóa trên trình duyệt |
| Minh chứng nghiệm thu | [Thiết kế và khôi phục](../progress.md) · [Kiểm thử giao dịch](../../tests/progress.cjs) |

## Rà soát ngày 2026-12-25

**Nhận xét** — Lịch ôn và âm thanh vẫn phụ thuộc thứ tự câu.

Kiểm tra cả lỗi thử thách, dữ liệu cũ bị thiếu và trường hợp từ chối lưu bản ghi. Tách lịch ôn khỏi lịch sử trả lời.

## Điều kiện hoàn thành

- [x] Lập bảng mã ổn định cho mục tiêu, câu, biến thể, phiên bản và audio
- [x] Chuyển dữ liệu cũ có phương án khôi phục, kiểm tra chạy hai lần và đổi thứ tự 28 câu
- [x] Lưu mã lượt, thời điểm, đầu vào, cách đáp, hỗ trợ, độ mới, nguồn chấm và kết quả kể cả sai rồi thoát
- [ ] Kiểm thử tải lại, chống ghi trùng, phân biệt bỏ qua với chưa chấm và cho xem, xóa dữ liệu

## Nhật ký thực hiện

| Ngày | Trạng thái | Tiến độ | Thay đổi và minh chứng |
|---|---|---|---|
| 2026-12-25 | Sẵn sàng | 0/4 | Khởi tạo từ tầm nhìn và đối chiếu tính năng hiện có. |
| 2026-12-25 | Sẵn sàng | 0/4 | Rà soát phạm vi và phụ thuộc. Lịch ôn và âm thanh vẫn phụ thuộc thứ tự câu. |
| 2026-12-26 | Chờ nghiệm thu | 3/4 | Đã triển khai IndexedDB, bản sao v2 và lịch sử. Các ca mô phỏng đã đạt, chờ kiểm thử trên Chrome. |
| 2026-12-26 | Chờ nghiệm thu | 3/4 | Kiểm thử lưu và mở lại qua bảy ngày mô phỏng đạt. Còn chờ kiểm tra nhập, xóa trên trình duyệt. |
