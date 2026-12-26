# Daylish

Mở [index.html](index.html) bằng trình duyệt hoặc chạy `python3 -m http.server 8080 --bind 127.0.0.1` với Python 3.11+ rồi truy cập http://127.0.0.1:8080. Không cần build. Dùng cùng địa chỉ để giữ tiến độ.

- [Tầm nhìn Daylish và trải nghiệm người học](docs/tam-nhin-daylish.md)
- [Tình trạng toàn bộ task](docs/tasks/TINH-TRANG.md)
- [Danh sách task và tiến độ triển khai](docs/tasks/README.md)
- [Thiết kế sản phẩm và lộ trình](docs/daylish.md)
- [Kỹ thuật và kiểm thử](docs/development.md)
- [Lịch sử và khôi phục tiến độ](docs/progress.md)
- [Đăng nhập Google và đồng bộ](docs/account.md)
- [Bài làm quen và hướng dẫn đánh giá](docs/meet.md)

- [Chạy thử bảy ngày và tổng hợp kết quả](docs/pilot.md) · Tạo phiếu ngoại tuyến bằng `python3 scripts/pilot.py --form`.

- [Bản thử riêng T09–T12](docs/preview.md) · [Mở phòng thử nghiệm](preview.html)

## Báo cáo tiến độ dự án

Chạy `python3 scripts/package_site.py` và mở `dist/daylish/bao-cao.html`. Sau khi deploy, liên kết ở cuối trang chính dẫn tới báo cáo. Số liệu và trạng thái lấy từ Markdown khi đóng gói. Khi phạm vi thay đổi, cập nhật mô tả công khai trong `scripts/web_report.py` và kế hoạch trong `scripts/web_report.html`.

## Bản GitHub Pages

Dùng Python 3.11+ và Node.js 24. Các lệnh sau dùng thư viện chuẩn, chạy từ thư mục gốc.

```sh
python3 scripts/package_site.py
node tests/flow.cjs
node tests/progress.cjs
node tests/meet.cjs
node tests/assessment.cjs
node tests/today.cjs
node tests/teacher.cjs
node tests/pages.cjs
node tests/adventure.cjs
node tests/time-machine.cjs
node tests/week.cjs
node tests/activity.cjs
node tests/pathways.cjs
node tests/merge.cjs
node tests/profiles.cjs
node tests/sync.cjs
node tests/account.cjs
python3 -m unittest discover -s tests
python3 scripts/task_status.py --check
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Mở http://127.0.0.1:8080/daylish/ để thử bản đóng gói. Khi đổi trình duyệt hoặc chuyển từ tệp sang website, vào **Tiến độ → Tải bản sao** ở nơi học cũ rồi chọn **Nhập bản sao** ở nơi mới. Sao lưu dữ liệu hiện tại trước khi xác nhận thay thế. Tệp JSON không chứa bài viết hoặc bản thu Time Machine. Hãy dùng cùng trình duyệt và địa chỉ để xem lại các bài này.
