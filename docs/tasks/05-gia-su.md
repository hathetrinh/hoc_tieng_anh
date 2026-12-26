# T05 — Personal Teacher và lịch ôn

[Tình trạng toàn dự án](TINH-TRANG.md) · Tầm nhìn [§2](../tam-nhin-daylish.md#phan-2) · [§8](../tam-nhin-daylish.md#phan-8) · [§9](../tam-nhin-daylish.md#phan-9) · [§14](../tam-nhin-daylish.md#phan-14)

**Kết quả cần đạt** — Người học biết vì sao sai, vì sao cần thử lại và ngày mai nên ôn gì.

**Hiện trạng ban đầu** — Đã có lịch ôn 1–30 ngày, gợi ý và sổ lỗi thử thách.

| Thông số | Giá trị |
|---|---|
| Ưu tiên | P0 |
| Trạng thái | Chờ phụ thuộc |
| Tiến độ | 4/4 · 100% |
| Phụ thuộc | [T03](03-danh-gia.md), [T04](04-hom-nay.md) |
| Phụ trách | Codex |
| Bắt đầu / hoàn thành | 2026-12-26 / — |
| Cập nhật gần nhất | 2026-12-26 |
| Vướng mắc ngoài phụ thuộc | Chrome thoát khi khởi động, chưa xác minh giao diện thật |
| Bước tiếp theo | Nghiệm thu T03, T04 và kiểm tra các nút gợi ý, hoãn ôn trên trình duyệt thật |
| Minh chứng nghiệm thu | [Quy tắc ôn](../../src/teacher.js) · [Kiểm thử mô phỏng](../../tests/teacher.cjs) |

## Rà soát ngày 2026-12-25

**Nhận xét** — Đã có lịch ôn, chưa giải thích được lỗi theo ý định giao tiếp.

Dùng lỗi do T03 xác định để chọn phản hồi. Kiểm tra hoãn ôn không làm mất ngày đến hạn cũ.

## Điều kiện hoàn thành

- [x] Viết phản hồi riêng cho nhầm tên với quê quán và sai cấu trúc
- [x] Ẩn mẫu sau gợi ý, giải thích lượt thử lại và giữ dấu vết đã được giúp
- [x] Đề xuất ôn ngày hai theo lỗi, giải thích câu đến hạn từ lộ trình khác và cho hoãn
- [x] Mô phỏng nghỉ một tuần, xác nhận bài bắt nhịp ngắn giữ lịch cũ và không tự nâng mức từ hai câu

## Nhật ký thực hiện

| Ngày | Trạng thái | Tiến độ | Thay đổi và minh chứng |
|---|---|---|---|
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Khởi tạo từ tầm nhìn và đối chiếu tính năng hiện có. |
| 2026-12-25 | Chờ phụ thuộc | 0/4 | Rà soát phạm vi và phụ thuộc. Đã có lịch ôn, chưa giải thích được lỗi theo ý định giao tiếp. |
| 2026-12-26 | Chờ phụ thuộc | 4/4 | Đã kiểm tra phản hồi theo lỗi, ẩn mẫu, ôn ngày sau, hoãn và bắt nhịp bằng mô phỏng. Chờ T03, T04 và kiểm tra giao diện. |
| 2026-12-26 | Chờ phụ thuộc | 4/4 | Đã xác nhận có mục ôn vào ngày 2 sau khi thiếu ý hỏi tên ở ngày 1. Chờ nghiệm thu luồng giao diện. |
