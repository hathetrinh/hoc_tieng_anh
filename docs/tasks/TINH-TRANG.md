# Daylish — Tình trạng toàn bộ task

Cập nhật gần nhất **2026-12-26** · [Quy trình cập nhật và review](README.md)

**0/13 task hoàn thành · 23/52 điều kiện đã xác nhận.**
Tỷ lệ đo theo checklist mới, không biểu thị khối lượng code đã có hay thời gian còn lại.

Sẵn sàng **0** · Đang làm **1** · Chờ nghiệm thu **2** · Bị chặn **0** · Chờ phụ thuộc **10** · Hoàn thành **0**

## Tiến độ và phụ thuộc

| Task | Ưu tiên | Trạng thái | Tiến độ | Phụ thuộc | Phụ trách | Cập nhật |
|---|---|---|---|---|---|---|
| [T00](00-nen-tang.md) Nền tảng Daylish trên GitHub Pages | P0 | Đang làm | 2/4 · 50% | Không | Codex | 2026-12-26 |
| [T01](01-muc-tieu.md) Soạn bài làm quen và tiêu chí đánh giá | P0 | Chờ nghiệm thu | 3/4 · 75% | Không | Codex | 2026-12-26 |
| [T02](02-du-lieu.md) Bảo toàn tiến độ và ghi từng lần thử | P0 | Chờ nghiệm thu | 3/4 · 75% | Không | Codex | 2026-12-26 |
| [T03](03-danh-gia.md) Chấm theo ý và quản lý đề mới | P0 | Chờ phụ thuộc | 4/4 · 100% | [T01](01-muc-tieu.md), [T02](02-du-lieu.md) | Codex | 2026-12-26 |
| [T04](04-hom-nay.md) Hôm nay và My English Life | P0 | Chờ phụ thuộc | 3/4 · 75% | [T01](01-muc-tieu.md), [T02](02-du-lieu.md) | Codex | 2026-12-26 |
| [T05](05-gia-su.md) Personal Teacher và lịch ôn | P0 | Chờ phụ thuộc | 4/4 · 100% | [T03](03-danh-gia.md), [T04](04-hom-nay.md) | Codex | 2026-12-26 |
| [T06](06-phieu-luu.md) Daily Adventure với truyện tìm chìa khóa | P0 | Chờ phụ thuộc | 4/4 · 100% | [T03](03-danh-gia.md), [T04](04-hom-nay.md) | Codex | 2026-12-26 |
| [T07](07-time-machine.md) Time Machine và bằng chứng tiến bộ | P0 | Chờ phụ thuộc | 0/4 · 0% | [T03](03-danh-gia.md), [T04](04-hom-nay.md) | Chưa phân công | 2026-12-25 |
| [T08](08-thu-nghiem.md) Chạy thử bảy ngày và quyết định mở rộng | P0 | Chờ phụ thuộc | 0/4 · 0% | [T05](05-gia-su.md), [T06](06-phieu-luu.md), [T07](07-time-machine.md) | Chưa phân công | 2026-12-25 |
| [T09](09-goi-mon.md) Lặp lại vòng học với gọi đồ uống | P1 | Chờ phụ thuộc | 0/4 · 0% | [T08](08-thu-nghiem.md) | Chưa phân công | 2026-12-25 |
| [T10](10-lo-trinh.md) Mở rộng lộ trình và các phòng kỹ năng | P1 | Chờ phụ thuộc | 0/4 · 0% | [T09](09-goi-mon.md) | Chưa phân công | 2026-12-25 |
| [T11](11-ca-nhan-hoa.md) Cá nhân hóa dài hạn và báo cáo tiến bộ | P1 | Chờ phụ thuộc | 0/4 · 0% | [T09](09-goi-mon.md) | Chưa phân công | 2026-12-25 |
| [T12](12-kham-pha.md) Thư viện khám phá và duy trì dài hạn | P2 | Chờ phụ thuộc | 0/4 · 0% | [T10](10-lo-trinh.md), [T11](11-ca-nhan-hoa.md) | Chưa phân công | 2026-12-25 |

## Bàn giao công việc

| Task | Nhật ký gần nhất | Bước tiếp theo | Vướng mắc khác |
|---|---|---|---|
| T00 | Rà soát lại gói Pages và nhập bản sao sau T02. Kiểm thử mô phỏng đạt, chưa xác nhận trên HTTPS. | Thử xuất nhập trên hai hồ sơ trình duyệt thật, sau đó kiểm tra Pages khi được phép | Không mở được cổng localhost hoặc chạy Chrome trong môi trường hiện tại |
| T01 | Kiểm thử lại tách đề và hai tình huống. Mở mẫu chỉ ghi tự luyện chưa chấm. Còn chờ nghe duyệt. | Nghe duyệt 9 tệp MP3 và thử hộp thoại trên trình duyệt thật | Chưa ghi nhận |
| T02 | Đã triển khai IndexedDB, bản sao v2 và lịch sử. Các ca mô phỏng đã đạt, chờ kiểm thử trên Chrome. | Chạy tests/smoke.cjs trên Chrome để xác nhận lưu, phục hồi và xóa trên trình duyệt | Chrome thoát khi khởi động trong môi trường hiện tại |
| T03 | Đã triển khai và kiểm thử mô phỏng bốn tiêu chí. Chờ T01, T02 và kiểm thử giao diện trước khi đóng. | Nghiệm thu T01 và T02 rồi chạy tests/smoke.cjs trên Chrome trước khi đóng T03, chấp nhận các biến thể đã duyệt | Chrome dừng khi khởi động, chưa kiểm tra UI thật |
| T04 | Đã triển khai 1 và 3 phút, tự thử, nghe mẫu, đổi chế độ và lưu vị trí. Đã thử từ chối mic và tải lại bằng mô phỏng. | Kiểm tra luồng tiếp tục trên điện thoại và máy tính, nghiệm thu cùng T01 và T02 | Chrome dừng khi khởi động, chưa xác nhận trên thiết bị thật |
| T05 | Đã kiểm tra phản hồi theo lỗi, ẩn mẫu, ôn ngày sau, hoãn và bắt nhịp bằng mô phỏng. Chờ T03, T04 và kiểm tra giao diện. | Nghiệm thu T03, T04 và kiểm tra các nút gợi ý, hoãn ôn trên trình duyệt thật | Chrome thoát khi khởi động, chưa xác minh giao diện thật |
| T06 | Đã kiểm tra hai nhánh bằng mô phỏng và giải mã 10 MP3 bằng FFmpeg. Chưa nghe duyệt hoặc chạy giao diện thật. | Nghiệm thu T03, T04, nghe duyệt hai nhánh và kiểm tra tiếp tục trên thiết bị thật | Chrome dừng khi khởi động, còn chờ nghe duyệt và kiểm tra giao diện thật |
| T07 | Rà soát phạm vi và phụ thuộc. Bản ghi chỉ phát lại trong lượt hiện tại. | Xác nhận nghiệm thu [T03](03-danh-gia.md), [T04](04-hom-nay.md), sau đó chọn hai lần thử cùng kỹ năng, độ khó và mức hỗ trợ, ghi rõ nếu thiếu mốc | Chưa ghi nhận |
| T08 | Rà soát phạm vi và phụ thuộc. Kiểm thử luồng đã đạt, chưa có quan sát người học trong bảy ngày. | Xác nhận nghiệm thu [T05](05-gia-su.md), [T06](06-phieu-luu.md), [T07](07-time-machine.md), sau đó chạy thử toàn luồng bằng dữ liệu mẫu, kiểm tra lưu tiến độ và chuẩn bị phiếu quan sát theo mã tự nguyện | Chưa ghi nhận |
| T09 | Rà soát phạm vi và phụ thuộc. Hai lộ trình dùng chung bài gọi đồ uống, chưa kiểm chứng khả năng vận dụng. | Xác nhận nghiệm thu [T08](08-thu-nghiem.md), sau đó xác nhận quyết định mở rộng từ báo cáo tuần đầu | Chưa ghi nhận |
| T10 | Rà soát phạm vi và phụ thuộc. Có 14 bài và ba lộ trình, chưa có bản đồ mười chặng. | Xác nhận nghiệm thu [T09](09-goi-mon.md), sau đó lập bản đồ 10 chặng với nhiệm vụ cuối chặng và tiêu chí cho từng kỹ năng | Chưa ghi nhận |
| T11 | Rà soát phạm vi và phụ thuộc. Lịch ôn theo câu chưa đủ để điều chỉnh độ khó theo kỹ năng. | Xác nhận nghiệm thu [T09](09-goi-mon.md), sau đó xác định số mẫu tương đương cần có và trường hợp giữ mức khi thiếu dữ liệu | Chưa ghi nhận |
| T12 | Rà soát phạm vi và phụ thuộc. Đã có bài ghép từ và chính tả, chưa có dữ liệu duy trì sáu tháng. | Xác nhận nghiệm thu [T10](10-lo-trinh.md), [T11](11-ca-nhan-hoa.md), sau đó thử nội dung ngắn, truyện nhiều tập và trò chơi gắn với mục tiêu đến hạn ôn | Chưa ghi nhận |

Bảng được tạo bằng `python3 scripts/task_status.py`. Hãy sửa các file task gốc.
