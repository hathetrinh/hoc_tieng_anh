# T04 — Hôm nay và My English Life

[Tình trạng toàn dự án](TINH-TRANG.md) · Tầm nhìn [§1](../tam-nhin-daylish.md#phan-1) · [§2](../tam-nhin-daylish.md#phan-2) · [§5](../tam-nhin-daylish.md#phan-5) · [§10](../tam-nhin-daylish.md#phan-10) · [§11](../tam-nhin-daylish.md#phan-11)

**Kết quả cần đạt** — Người bận tự bắt đầu bài ba phút bằng tên tùy chọn và tiếp tục đúng chỗ.

**Hiện trạng ban đầu** — Đã có Hôm nay, chọn lộ trình, bài hai câu và nhập vai.

| Thông số | Giá trị |
|---|---|
| Ưu tiên | P0 |
| Trạng thái | Chờ phụ thuộc |
| Tiến độ | 3/4 · 75% |
| Phụ thuộc | [T01](01-muc-tieu.md), [T02](02-du-lieu.md) |
| Phụ trách | Codex |
| Bắt đầu / hoàn thành | 2026-12-26 / — |
| Cập nhật gần nhất | 2026-12-26 |
| Vướng mắc ngoài phụ thuộc | Chrome dừng khi khởi động, chưa xác nhận trên thiết bị thật |
| Bước tiếp theo | Kiểm tra luồng tiếp tục trên điện thoại và máy tính, nghiệm thu cùng T01 |
| Minh chứng nghiệm thu | [Luồng Hôm nay](../daylish.md) · [Kiểm thử mô phỏng](../../tests/today.cjs) |

## Rà soát ngày 2026-12-25

**Nhận xét** — Đã có màn hình Hôm nay nhưng bài thường hiện mẫu trước khi thử.

Chốt với T03 cách ghi mốc đầu. Thử cả trường hợp người học đổi từ nói sang gõ giữa bài.

## Điều kiện hoàn thành

- [x] Thiết kế màn hình một nhiệm vụ với lý do, thời lượng, nút bắt đầu và đổi bài
- [x] Cho tự thử trước mẫu hoặc nghe mẫu trước, ghi đúng trạng thái mốc đầu
- [x] Cho dùng tên giả, gõ khi không tiện nói và tiếp tục khi từ chối mic
- [ ] Thử trên điện thoại và máy tính việc dừng giữa bài, tải lại, đổi thời lượng rồi tiếp tục

## Nhật ký thực hiện

| Ngày | Trạng thái | Tiến độ | Thay đổi và minh chứng |
|---|---|---|---|
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Khởi tạo từ tầm nhìn và đối chiếu tính năng hiện có. |
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Rà soát phạm vi và phụ thuộc. Đã có màn hình Hôm nay nhưng bài thường hiện mẫu trước khi thử. |
| 2026-12-26 | Chờ phụ thuộc | 3/4 | Đã triển khai 1 và 3 phút, tự thử, nghe mẫu, đổi chế độ và lưu vị trí. Đã thử từ chối mic và tải lại bằng mô phỏng. |
| 2026-12-26 | Chờ phụ thuộc | 3/4 | Mô phỏng mở lại hôm sau giữ đúng bước học. Còn thiếu kiểm tra đổi thời lượng trên thiết bị thật. |
| 2026-12-26 | Chờ phụ thuộc | 3/4 | T02 đã đủ tiêu chí. Còn chờ T01 và xác minh giao diện trên thiết bị. |
| 2026-12-26 | Chờ phụ thuộc | 3/4 | Thêm tạm dừng và nhãn bước đang dở. Kiểm thử DOM xác nhận hủy, xóa bản nháp, tải lại, đổi thời lượng và tiếp tục. Chờ đối chiếu trên điện thoại và máy tính thật. |
