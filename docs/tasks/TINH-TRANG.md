# Daylish — Tình trạng toàn bộ task

Cập nhật gần nhất **2026-12-26** · [Quy trình cập nhật và review](README.md)

**0/13 task hoàn thành · 27/52 điều kiện đã xác nhận.**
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
| [T07](07-time-machine.md) Time Machine và bằng chứng tiến bộ | P0 | Chờ phụ thuộc | 3/4 · 75% | [T03](03-danh-gia.md), [T04](04-hom-nay.md) | Codex | 2026-12-26 |
| [T08](08-thu-nghiem.md) Chạy thử bảy ngày và quyết định mở rộng | P0 | Chờ phụ thuộc | 1/4 · 25% | [T05](05-gia-su.md), [T06](06-phieu-luu.md), [T07](07-time-machine.md) | Codex | 2026-12-26 |
| [T09](09-goi-mon.md) Lặp lại vòng học với gọi đồ uống | P1 | Chờ phụ thuộc | 0/4 · 0% | [T08](08-thu-nghiem.md) | Chưa phân công | 2026-12-26 |
| [T10](10-lo-trinh.md) Mở rộng lộ trình và các phòng kỹ năng | P1 | Chờ phụ thuộc | 0/4 · 0% | [T09](09-goi-mon.md) | Chưa phân công | 2026-12-26 |
| [T11](11-ca-nhan-hoa.md) Cá nhân hóa dài hạn và báo cáo tiến bộ | P1 | Chờ phụ thuộc | 0/4 · 0% | [T09](09-goi-mon.md) | Chưa phân công | 2026-12-26 |
| [T12](12-kham-pha.md) Thư viện khám phá và duy trì dài hạn | P2 | Chờ phụ thuộc | 0/4 · 0% | [T10](10-lo-trinh.md), [T11](11-ca-nhan-hoa.md) | Chưa phân công | 2026-12-26 |

## Bàn giao công việc

| Task | Nhật ký gần nhất | Bước tiếp theo | Vướng mắc khác |
|---|---|---|---|
| T00 | Thêm [kiểm tra sau deploy](../../tests/live-pages.cjs) cho HTTPS, mã commit, tài nguyên, từ chối mic và nhập bản sao giữa hai hồ sơ. Các ca mô phỏng đạt. Chờ Actions và thiết bị thật. | Xem kết quả verify và ảnh sau deploy, sau đó kiểm tra trên điện thoại và máy tính thật khi từ chối mic | Không mở được cổng localhost hoặc chạy Chrome trong môi trường hiện tại |
| T01 | Đã đối chiếu yêu cầu từng đề và đo chín MP3. Có [phiếu nghe duyệt](../meet.md#nghe-duyệt-t01) để kiểm tra tên, tốc độ và độ rõ trước khi đóng task. | Nghe duyệt 9 tệp MP3 và thử hộp thoại trên trình duyệt thật | Chưa ghi nhận |
| T02 | Kiểm thử lưu và mở lại qua bảy ngày mô phỏng đạt. Còn chờ kiểm tra nhập, xóa trên trình duyệt. | Chạy tests/smoke.cjs trên Chrome để xác nhận lưu, phục hồi và xóa trên trình duyệt | Chrome thoát khi khởi động trong môi trường hiện tại |
| T03 | Sửa nhận diện lời chào có tên người đối thoại và ba cách hỏi tên. [Kiểm thử](../../tests/assessment.cjs) phân biệt chào người kia với tự giới thiệu. | Nghiệm thu T01 và T02 rồi chạy tests/smoke.cjs trên Chrome trước khi đóng T03, chấp nhận các biến thể đã duyệt | Chrome dừng khi khởi động, chưa kiểm tra UI thật |
| T04 | Mô phỏng mở lại hôm sau giữ đúng bước học. Còn thiếu kiểm tra đổi thời lượng trên thiết bị thật. | Kiểm tra luồng tiếp tục trên điện thoại và máy tính, nghiệm thu cùng T01 và T02 | Chrome dừng khi khởi động, chưa xác nhận trên thiết bị thật |
| T05 | Đã xác nhận có mục ôn vào ngày 2 sau khi thiếu ý hỏi tên ở ngày 1. Chờ nghiệm thu luồng giao diện. | Nghiệm thu T03, T04 và kiểm tra các nút gợi ý, hoãn ôn trên trình duyệt thật | Chrome thoát khi khởi động, chưa xác minh giao diện thật |
| T06 | Mô phỏng ngày 3–6 giữ từng tin và hoàn thành truyện. FFmpeg giải mã đủ 10 tệp. Chưa có quan sát người học tự kể lại. | Nghiệm thu T03, T04, nghe duyệt hai nhánh và kiểm tra tiếp tục trên thiết bị thật | Chrome dừng khi khởi động, còn chờ nghe duyệt và kiểm tra giao diện thật |
| T07 | Kiểm thử mô phỏng đạt. Đã thêm ca Chrome dùng mic giả để lưu, tải lại, phát và xóa. Chưa chạy được Chrome. | Kiểm tra lưu, phát lại và xóa trên thiết bị thật, nghiệm thu cùng T03 và T04 | Chrome thoát khi khởi động. Cần kiểm tra phát lại bằng mic và IndexedDB thật. |
| T08 | Thêm [phiếu ngoại tuyến](../pilot.md) có đồng hồ, ba đề và xuất CSV. Kiểm tra đọc lại CSV, ẩn đề khỏi Pages và tách dữ liệu cá nhân. Còn chờ chạy Chrome và quan sát thật. | Nghiệm thu T05–T07 rồi quan sát nhóm tự nguyện theo [phiếu bảy ngày](../pilot.md) | Chưa có dữ liệu nhóm thử |
| T09 | Chưa có quyết định mở rộng trong [biên bản T08](../pilot.md). Giữ nguyên bài hiện có, chưa mở vòng gọi món. | Xác nhận nghiệm thu [T08](08-thu-nghiem.md), sau đó xác nhận quyết định mở rộng từ báo cáo tuần đầu | Chỉ mở khi [kết luận T08](../pilot.md) cho phép mở rộng |
| T10 | Đã rà phạm vi. Khi T09 đạt, cần đối chiếu 14 bài với 10 chặng và thử từng phòng trước khi mở rộng. | Xác nhận nghiệm thu [T09](09-goi-mon.md), sau đó lập bản đồ 10 chặng với nhiệm vụ cuối chặng và tiêu chí cho từng kỹ năng | Chưa ghi nhận |
| T11 | Time Machine đã có mốc 30, 60, 90. Chưa có báo cáo tuần theo kỹ năng hoặc đủ mẫu để điều chỉnh độ khó. | Xác nhận nghiệm thu [T09](09-goi-mon.md), sau đó xác định số mẫu tương đương cần có và trường hợp giữ mức khi thiếu dữ liệu | Chưa ghi nhận |
| T12 | Đã có truyện và trò chơi riêng. Chưa có thử nghiệm tự chọn gắn lịch ôn, chưa bắt đầu theo dõi sáu tháng. | Xác nhận nghiệm thu [T10](10-lo-trinh.md), [T11](11-ca-nhan-hoa.md), sau đó thử nội dung ngắn, truyện nhiều tập và trò chơi gắn với mục tiêu đến hạn ôn | Chưa ghi nhận |

Bảng được tạo bằng `python3 scripts/task_status.py`. Hãy sửa các file task gốc.
