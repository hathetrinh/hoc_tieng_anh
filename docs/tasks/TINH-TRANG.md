# Daylish — Tình trạng toàn bộ task

Cập nhật gần nhất **2026-12-26** · [Quy trình cập nhật và review](README.md)

**1/14 task hoàn thành · 42/56 điều kiện đã xác nhận.**
Tỷ lệ đo theo checklist mới, không biểu thị khối lượng code đã có hay thời gian còn lại.

Sẵn sàng **0** · Đang làm **2** · Chờ nghiệm thu **1** · Bị chặn **0** · Chờ phụ thuộc **10** · Hoàn thành **1**

## Tiến độ và phụ thuộc

| Task | Ưu tiên | Trạng thái | Tiến độ | Phụ thuộc | Phụ trách | Cập nhật |
|---|---|---|---|---|---|---|
| [T00](00-nen-tang.md) Nền tảng Daylish trên GitHub Pages | P0 | Đang làm | 2/4 · 50% | Không | Codex | 2026-12-26 |
| [T01](01-muc-tieu.md) Soạn bài làm quen và tiêu chí đánh giá | P0 | Chờ nghiệm thu | 3/4 · 75% | Không | Codex | 2026-12-26 |
| [T02](02-du-lieu.md) Bảo toàn tiến độ và ghi từng lần thử | P0 | Hoàn thành | 4/4 · 100% | Không | Codex | 2026-12-26 |
| [T03](03-danh-gia.md) Chấm theo ý và quản lý đề mới | P0 | Chờ phụ thuộc | 4/4 · 100% | [T01](01-muc-tieu.md), [T02](02-du-lieu.md) | Codex | 2026-12-26 |
| [T04](04-hom-nay.md) Hôm nay và My English Life | P0 | Chờ phụ thuộc | 3/4 · 75% | [T01](01-muc-tieu.md), [T02](02-du-lieu.md) | Codex | 2026-12-26 |
| [T05](05-gia-su.md) Personal Teacher và lịch ôn | P0 | Chờ phụ thuộc | 4/4 · 100% | [T03](03-danh-gia.md), [T04](04-hom-nay.md) | Codex | 2026-12-26 |
| [T06](06-phieu-luu.md) Daily Adventure với truyện tìm chìa khóa | P0 | Chờ phụ thuộc | 4/4 · 100% | [T03](03-danh-gia.md), [T04](04-hom-nay.md) | Codex | 2026-12-26 |
| [T07](07-time-machine.md) Time Machine và bằng chứng tiến bộ | P0 | Chờ phụ thuộc | 3/4 · 75% | [T03](03-danh-gia.md), [T04](04-hom-nay.md) | Codex | 2026-12-26 |
| [T08](08-thu-nghiem.md) Chạy thử bảy ngày và quyết định mở rộng | P0 | Chờ phụ thuộc | 1/4 · 25% | [T05](05-gia-su.md), [T06](06-phieu-luu.md), [T07](07-time-machine.md) | Codex | 2026-12-26 |
| [T09](09-goi-mon.md) Lặp lại vòng học với gọi đồ uống | P1 | Chờ phụ thuộc | 2/4 · 50% | [T08](08-thu-nghiem.md) | Codex | 2026-12-26 |
| [T10](10-lo-trinh.md) Mở rộng lộ trình và các phòng kỹ năng | P1 | Chờ phụ thuộc | 4/4 · 100% | [T09](09-goi-mon.md) | Codex | 2026-12-26 |
| [T11](11-ca-nhan-hoa.md) Cá nhân hóa dài hạn và báo cáo tiến bộ | P1 | Chờ phụ thuộc | 4/4 · 100% | [T09](09-goi-mon.md) | Codex | 2026-12-26 |
| [T12](12-kham-pha.md) Thư viện khám phá và duy trì dài hạn | P2 | Chờ phụ thuộc | 2/4 · 50% | [T10](10-lo-trinh.md), [T11](11-ca-nhan-hoa.md) | Codex | 2026-12-26 |
| [T13](13-tai-khoan.md) Đăng nhập Google và đồng bộ tiến độ | P1 | Đang làm | 2/4 · 50% | [T02](02-du-lieu.md) | Claude | 2026-12-26 |

## Bàn giao công việc

| Task | Nhật ký gần nhất | Bước tiếp theo | Vướng mắc khác |
|---|---|---|---|
| T00 | Thêm [kiểm tra sau deploy](../../tests/live-pages.cjs) cho HTTPS, mã commit, tài nguyên, từ chối mic và nhập bản sao giữa hai hồ sơ. Các ca mô phỏng đạt. Chờ Actions và thiết bị thật. | Xem kết quả verify và ảnh sau deploy, sau đó kiểm tra trên điện thoại và máy tính thật khi từ chối mic | Không mở được cổng localhost hoặc chạy Chrome trong môi trường hiện tại |
| T01 | Đã đối chiếu yêu cầu từng đề và đo chín MP3. Có [phiếu nghe duyệt](../meet.md#nghe-duyệt-t01) để kiểm tra tên, tốc độ và độ rõ trước khi đóng task. | Nghe duyệt 9 tệp MP3 và thử hộp thoại trên trình duyệt thật | Chưa ghi nhận |
| T02 | Đạt kiểm thử 24 lượt trên jsdom và IndexedDB mô phỏng. Đã kiểm tra bấm lặp, tải lại, phân trang, lọc bỏ qua và chưa chấm, hủy xóa và xóa toàn bộ. | Theo dõi kiểm thử hồi quy trên Chrome trong GitHub Actions | Chưa chạy Chrome tại máy này. Kiểm tra thiết bị thật theo T00. |
| T03 | T02 đã đủ tiêu chí. Còn chờ T01 và xác minh giao diện trên thiết bị. | Nghiệm thu T01 rồi chạy tests/smoke.cjs trên Chrome trước khi đóng T03, chấp nhận các biến thể đã duyệt | Chrome dừng khi khởi động, chưa kiểm tra UI thật |
| T04 | Thêm tạm dừng và nhãn bước đang dở. Kiểm thử DOM xác nhận hủy, xóa bản nháp, tải lại, đổi thời lượng và tiếp tục. Chờ đối chiếu trên điện thoại và máy tính thật. | Kiểm tra luồng tiếp tục trên điện thoại và máy tính, nghiệm thu cùng T01 | Chrome dừng khi khởi động, chưa xác nhận trên thiết bị thật |
| T05 | Đã xác nhận có mục ôn vào ngày 2 sau khi thiếu ý hỏi tên ở ngày 1. Chờ nghiệm thu luồng giao diện. | Nghiệm thu T03, T04 và kiểm tra các nút gợi ý, hoãn ôn trên trình duyệt thật | Chrome thoát khi khởi động, chưa xác minh giao diện thật |
| T06 | Mô phỏng ngày 3–6 giữ từng tin và hoàn thành truyện. FFmpeg giải mã đủ 10 tệp. Chưa có quan sát người học tự kể lại. | Nghiệm thu T03, T04, nghe duyệt hai nhánh và kiểm tra tiếp tục trên thiết bị thật | Chrome dừng khi khởi động, còn chờ nghe duyệt và kiểm tra giao diện thật |
| T07 | Chọn hai lượt riêng và giữ lịch sử đề khi nhập bản sao cũ. Đạt kiểm thử ba bài cùng ngày và cặp ngày 7–30. Chờ kiểm tra phát lại trên thiết bị thật. | Kiểm tra lưu, phát lại và xóa trên thiết bị thật, nghiệm thu cùng T03 và T04 | Chrome thoát khi khởi động. Cần kiểm tra phát lại bằng mic và IndexedDB thật. |
| T08 | Thêm [phiếu ngoại tuyến](../pilot.md) có đồng hồ, ba đề và xuất CSV. Kiểm tra đọc lại CSV, ẩn đề khỏi Pages và tách dữ liệu cá nhân. Còn chờ chạy Chrome và quan sát thật. | Nghiệm thu T05–T07 rồi quan sát nhóm tự nguyện theo [phiếu bảy ngày](../pilot.md) | Chưa có dữ liệu nhóm thử |
| T09 | Bản thử có cặp đề, đổi món, nhắc ôn và truyện. Đã kiểm tra mã mục tiêu chung giữa hai lộ trình. Chưa chạy nhóm thật. | Chờ quyết định T08 rồi chạy vòng gọi món với nhóm thử. | Chỉ mở khi [kết luận T08](../pilot.md) cho phép mở rộng |
| T10 | Đã thử 10 chặng, 8 phòng và điều hướng trong mô phỏng. Tự đánh giá vượt chặng không cấp CEFR. | Nghe duyệt audio, thử các phòng trên thiết bị và nghiệm thu sau T09. | Chưa ghi nhận |
| T11 | Mô phỏng đủ và thiếu mẫu, hỗ trợ, tốc độ và báo cáo theo kỹ năng. Chưa có dữ liệu dài hạn thật. | Đánh giá độ phù hợp của quy tắc sau T09 và thu thập quan sát ngày 30, 60, 90. | Chưa ghi nhận |
| T12 | Hai truyện có lựa chọn trợ giúp, câu đố và lưu cụm từ. Đã thử mốc đo giả lập. Chưa có nhóm theo dõi. | Sau nghiệm thu T10 và T11, ghi ngày bắt đầu, theo dõi ngày 7, 30 và phỏng vấn sau sáu tháng. | Chưa ghi nhận |
| T13 | Có mã gộp, hồ sơ, đồng bộ và giao diện tài khoản, đang tắt vì cấu hình trống. Đã thử trên Chrome với cloud giả. Chưa kết nối Supabase thật. | Làm theo [hướng dẫn](../account.md) rồi kiểm tra quyền truy cập và hai thiết bị thật | Chưa thêm thư viện supabase-js, chưa có project Supabase |

Bảng được tạo bằng `python3 scripts/task_status.py`. Hãy sửa các file task gốc.
