# T07 — Time Machine và bằng chứng tiến bộ

[Tình trạng toàn dự án](TINH-TRANG.md) · Tầm nhìn [§5](../tam-nhin-daylish.md#phan-5) · [§7](../tam-nhin-daylish.md#phan-7) · [§12](../tam-nhin-daylish.md#phan-12)

**Kết quả cần đạt** — Người học đối chiếu hai lần tự làm và biết bước luyện tiếp theo.

**Hiện trạng ban đầu** — Có lịch tuần và phát lại bản ghi trong lượt hiện tại.

| Thông số | Giá trị |
|---|---|
| Ưu tiên | P0 |
| Trạng thái | Chờ phụ thuộc |
| Tiến độ | 3/4 · 75% |
| Phụ thuộc | [T03](03-danh-gia.md), [T04](04-hom-nay.md) |
| Phụ trách | Codex |
| Bắt đầu / hoàn thành | 2026-12-26 / — |
| Cập nhật gần nhất | 2026-12-26 |
| Vướng mắc ngoài phụ thuộc | Chrome thoát khi khởi động. Cần kiểm tra phát lại bằng mic và IndexedDB thật. |
| Bước tiếp theo | Kiểm tra lưu, phát lại và xóa trên thiết bị thật, nghiệm thu cùng T03 và T04 |
| Minh chứng nghiệm thu | [Hướng dẫn](../progress.md#time-machine) · [Kiểm thử mô phỏng](../../tests/time-machine.cjs) |

## Rà soát ngày 2026-12-25

**Nhận xét** — Bản ghi chỉ phát lại trong lượt hiện tại.

Phân biệt quyền bật mic và đồng ý lưu. So sánh hai lượt cùng phương thức, thử xóa và mở lại.

## Điều kiện hoàn thành

- [x] Chọn hai lần thử cùng kỹ năng, độ khó và mức hỗ trợ, ghi rõ nếu thiếu mốc
- [ ] Cho lưu bài viết hoặc âm thanh khi đồng ý riêng, kiểm tra nghe lại và xóa sau tải lại
- [x] Hiển thị kết quả ngày 1 và 7, phân biệt tự đánh giá với người nghe xác nhận
- [x] Kiểm thử thiếu mic, thiếu mốc, chỉ luyện lại và đã biết từ đầu đều không tạo thành tích sai

## Nhật ký thực hiện

| Ngày | Trạng thái | Tiến độ | Thay đổi và minh chứng |
|---|---|---|---|
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Khởi tạo từ tầm nhìn và đối chiếu tính năng hiện có. |
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Rà soát phạm vi và phụ thuộc. Bản ghi chỉ phát lại trong lượt hiện tại. |
| 2026-12-26 | Chờ phụ thuộc | 3/4 | Đã triển khai so sánh và lưu riêng theo lựa chọn. Kiểm thử mô phỏng đạt, chờ xác nhận âm thanh thật sau tải lại. |
| 2026-12-26 | Chờ phụ thuộc | 3/4 | Kiểm thử mô phỏng đạt. Đã thêm ca Chrome dùng mic giả để lưu, tải lại, phát và xóa. Chưa chạy được Chrome. |
| 2026-12-26 | Chờ phụ thuộc | 3/4 | Chọn hai lượt riêng và giữ lịch sử đề khi nhập bản sao cũ. Đạt kiểm thử ba bài cùng ngày và cặp ngày 7–30. Chờ kiểm tra phát lại trên thiết bị thật. |
