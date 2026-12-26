# T00 — Nền tảng Daylish trên GitHub Pages

[Tình trạng toàn dự án](TINH-TRANG.md) · [Kỹ thuật](../development.md) · [T02 — Dữ liệu](02-du-lieu.md)

**Kết quả cần đạt** — Phiên bản đầu chạy trên GitHub Pages, học và lưu tiến độ ngay trong trình duyệt, không cần máy chủ riêng hoặc tài khoản.

**Hiện trạng ban đầu** — Ứng dụng tĩnh chạy trực tiếp hoặc qua HTTP cục bộ. Dữ liệu bài nằm trong JavaScript, tiến độ lưu ở localStorage với khóa `daylish1`. Chưa xác minh bản phát hành trên Pages.

| Thông số | Giá trị |
|---|---|
| Ưu tiên | P0 |
| Trạng thái | Đang làm |
| Tiến độ | 2/4 · 50% |
| Phụ thuộc | Không |
| Phụ trách | Codex |
| Bắt đầu / hoàn thành | 2026-12-26 / — |
| Cập nhật gần nhất | 2026-12-26 |
| Vướng mắc ngoài phụ thuộc | Không mở được cổng localhost hoặc chạy Chrome trong môi trường hiện tại |
| Bước tiếp theo | Xem kết quả verify và ảnh sau deploy, sau đó kiểm tra trên điện thoại và máy tính thật khi từ chối mic |
| Minh chứng nghiệm thu | [Kiểm thử gói](../../tests/pages.cjs) và [quy trình phát hành](../development.md#phát-hành) |

## Quyết định kiến trúc

- Giữ HTML, CSS và JavaScript thuần. Dùng đường dẫn tương đối cho mã, hình và âm thanh. Phát hành trang tĩnh qua GitHub Pages, có thể tự động hóa bằng GitHub Actions.
- Soạn và kiểm tra nội dung trên máy phát triển. Dùng JSON cho bài học mới và MP3 tạo sẵn. Nếu tải JSON qua HTTP, cập nhật hướng dẫn chạy cục bộ và kiểm tra cách mở trực tiếp hiện có.
- Tách truy cập dữ liệu qua một mô-đun để sau này có thể đồng bộ. T02 triển khai IndexedDB, chuyển dữ liệu cũ và kiểm tra khôi phục. T00 phụ trách luồng xuất nhập tiến độ giữa thiết bị hoặc địa chỉ web. Không tự động chuyển dữ liệu từ localhost sang Pages.
- Dùng MediaRecorder để thu âm tùy chọn. T07 xử lý quyền lưu và xóa bản ghi. Không đưa bản ghi vào tệp sao lưu tiến độ mặc định. Không đưa bí mật, khóa API hoặc dữ liệu học viên lên GitHub.
- Chấm bài và cá nhân hóa tại trình duyệt theo quy tắc. T08 tổng hợp thủ công kết quả nhóm thử theo mã tự nguyện.

## Điều kiện hoàn thành

- [x] Chuẩn bị gói tĩnh chỉ gồm tệp cần phát hành, kiểm tra dung lượng và thử tải bài, hình, MP3 dưới đường dẫn con.
- [x] Kiểm tra một bài JSON mẫu và giao diện đọc, ghi tiến độ dùng chung với T02. Xác nhận tải lại vẫn tiếp tục được bài.
- [ ] Xuất và nhập tiến độ có phiên bản giữa hai hồ sơ trình duyệt. Kiểm tra tệp lỗi không ghi đè dữ liệu và bản sao mặc định không chứa âm thanh.
- [ ] Ghi quy trình phát hành và quay lại bản trước. Khi được phép công khai, kiểm tra URL Pages qua HTTPS trên điện thoại và máy tính, gồm cả trường hợp từ chối mic.

## Phạm vi sau phiên bản đầu

Ưu tiên PWA và học ngoại tuyến ở phiên bản tiếp theo. Chỉ xem xét backend khi cần tài khoản, đồng bộ hoặc gia sư AI trực tiếp. Trước khi mở rộng thư viện hoặc thương mại hóa, đối chiếu [giới hạn GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## Nhật ký thực hiện

| Ngày | Trạng thái | Tiến độ | Thay đổi và minh chứng |
|---|---|---|---|
| 2026-12-25 | Sẵn sàng | 0/4 | Đã chốt GitHub Pages cho phiên bản đầu. Chưa triển khai hoặc xuất bản. |
| 2026-12-26 | Đang làm | 2/4 | Đã kiểm tra gói tĩnh, JSON, tiếp tục bài và sao lưu bằng Node. Chờ thử giao diện thật và HTTPS. |
| 2026-12-26 | Đang làm | 2/4 | Rà soát lại gói Pages và nhập bản sao sau T02. Kiểm thử mô phỏng đạt, chưa xác nhận trên HTTPS. |
| 2026-12-26 | Đang làm | 2/4 | Đã kiểm tra gói Pages. Bổ sung ca nhập JSON hỏng và giữ lịch sử trên Chrome. Chưa chạy được Chrome tại máy này. |
| 2026-12-26 | Đang làm | 2/4 | Thêm [kiểm tra sau deploy](../../tests/live-pages.cjs) cho HTTPS, mã commit, tài nguyên, từ chối mic và nhập bản sao giữa hai hồ sơ. Các ca mô phỏng đạt. Chờ Actions và thiết bị thật. |
