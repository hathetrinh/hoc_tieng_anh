# T13 — Đăng nhập Google và đồng bộ tiến độ

[Tình trạng toàn dự án](TINH-TRANG.md) · [Thiết kế](../superpowers/specs/2026-12-26-google-login-sync-design.md) · [Hướng dẫn bật tính năng](../account.md)

**Kết quả cần đạt** — Người học đăng nhập Google để học tiếp trên máy khác. Không đăng nhập vẫn học như cũ.

**Hiện trạng ban đầu** — Tiến độ nằm riêng trong từng trình duyệt và chỉ chuyển được bằng tệp JSON.

| Thông số | Giá trị |
|---|---|
| Ưu tiên | P1 |
| Trạng thái | Đang làm |
| Tiến độ | 2/4 · 50% |
| Phụ thuộc | [T02](02-du-lieu.md) |
| Phụ trách | Claude |
| Bắt đầu / hoàn thành | 2026-12-26 / — |
| Cập nhật gần nhất | 2026-12-26 |
| Vướng mắc ngoài phụ thuộc | Chưa thêm thư viện supabase-js, chưa có project Supabase |
| Bước tiếp theo | Làm theo [hướng dẫn](../account.md) rồi kiểm tra quyền truy cập và hai thiết bị thật |
| Minh chứng nghiệm thu | [Kiểm thử gộp](../../tests/merge.cjs) · [Hồ sơ](../../tests/profiles.cjs) · [Đồng bộ](../../tests/sync.cjs) · [Tài khoản](../../tests/account.cjs) |

## Điều kiện hoàn thành

- [x] Gộp tiến độ và tách hồ sơ theo tài khoản có kiểm thử, kể cả máy dùng chung và máy vắng mặt khi xóa tiến độ
- [x] Đồng bộ có kiểm thử khi mất mạng, hai máy cùng ghi và dữ liệu lỗi, nội dung gửi đi không chứa bài riêng
- [ ] Kiểm tra trên project Supabase thử nghiệm rằng mỗi tài khoản chỉ đọc và sửa được dữ liệu của mình
- [ ] Đăng nhập, học và gộp tiến độ trên máy tính và điện thoại thật

## Nhật ký thực hiện

| Ngày | Trạng thái | Tiến độ | Thay đổi và minh chứng |
|---|---|---|---|
| 2026-12-26 | Đang làm | 2/4 | Có mã gộp, hồ sơ, đồng bộ và giao diện tài khoản, đang tắt vì cấu hình trống. Đã thử trên Chrome với cloud giả. Chưa kết nối Supabase thật. |
