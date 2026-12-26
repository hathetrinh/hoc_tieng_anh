# T08 — Chạy thử bảy ngày và quyết định mở rộng

[Tình trạng toàn dự án](TINH-TRANG.md) · Tầm nhìn [§7](../tam-nhin-daylish.md#phan-7) · [§12](../tam-nhin-daylish.md#phan-12) · [§13](../tam-nhin-daylish.md#phan-13)

**Kết quả cần đạt** — Có báo cáo quan sát thực tế và quyết định sửa hay thử mục tiêu thứ hai.

**Hiện trạng ban đầu** — Có kiểm thử luồng ứng dụng, chưa có kết quả nhóm thử trong tài liệu.

| Thông số | Giá trị |
|---|---|
| Ưu tiên | P0 |
| Trạng thái | Chờ phụ thuộc |
| Tiến độ | 1/4 · 25% |
| Phụ thuộc | [T05](05-gia-su.md), [T06](06-phieu-luu.md), [T07](07-time-machine.md) |
| Phụ trách | Codex |
| Bắt đầu / hoàn thành | 2026-12-26 / — |
| Cập nhật gần nhất | 2026-12-26 |
| Vướng mắc ngoài phụ thuộc | Chưa có dữ liệu nhóm thử |
| Bước tiếp theo | Nghiệm thu T05–T07 rồi quan sát nhóm tự nguyện theo [phiếu bảy ngày](../pilot.md) |
| Minh chứng nghiệm thu | [Phiếu và biên bản](../pilot.md) · [Công cụ tổng hợp](../../scripts/pilot.py) |

## Rà soát ngày 2026-12-25

**Nhận xét** — Kiểm thử luồng đã đạt, chưa có quan sát người học trong bảy ngày.

Tách báo cáo chạy thử khỏi dữ liệu thật. Nếu chưa đủ bằng chứng, ghi việc cần sửa và ngày đánh giá lại trước khi mở T09.

## Điều kiện hoàn thành

- [x] Chạy thử toàn luồng bằng dữ liệu mẫu, kiểm tra lưu tiến độ và chuẩn bị phiếu quan sát theo mã tự nguyện
- [ ] Quan sát nhóm thử ngày 1, ngày 2 và ngày 3–6, ghi thời lượng, chỗ bỏ dở và câu hợp lệ bị từ chối
- [ ] Ngày 7 đo độc lập và vận dụng riêng, báo số chưa đạt ban đầu, số quay lại, số đạt và hai tỷ lệ tương ứng
- [ ] Ghi quyết định mở rộng khi người học hiểu kết quả, người dạy phân biệt được vận dụng và dữ liệu được bảo toàn, nếu chưa đạt thì lập danh sách sửa

## Nhật ký thực hiện

| Ngày | Trạng thái | Tiến độ | Thay đổi và minh chứng |
|---|---|---|---|
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Khởi tạo từ tầm nhìn và đối chiếu tính năng hiện có. |
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Rà soát phạm vi và phụ thuộc. Kiểm thử luồng đã đạt, chưa có quan sát người học trong bảy ngày. |
| 2026-12-26 | Chờ phụ thuộc | 1/4 | Đã chạy [mô phỏng](../../tests/week.cjs) và kiểm tra [báo cáo](../../tests/test_pilot.py). Chưa có số liệu thực địa. |
| 2026-12-26 | Chờ phụ thuộc | 1/4 | Thêm [phiếu ngoại tuyến](../pilot.md) có đồng hồ, ba đề và xuất CSV. Kiểm tra đọc lại CSV, ẩn đề khỏi Pages và tách dữ liệu cá nhân. Còn chờ chạy Chrome và quan sát thật. |
