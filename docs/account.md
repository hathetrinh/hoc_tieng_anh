# Đăng nhập Google và đồng bộ tiến độ

[Thiết kế](superpowers/specs/2026-12-26-google-login-sync-design.md) · [Tiến độ và lịch sử](progress.md)

Tính năng đang **tắt** vì [cấu hình](../src/account-config.js) còn trống. Người học không thấy nút đăng nhập và ứng dụng không gọi mạng. Làm lần lượt các bước dưới đây để bật.

## 1. Thêm thư viện Supabase

Từ thư mục gốc, khi máy vào được npm, tải bản 2.x ổn định vào thư mục tạm mới:

```sh
tmp=$(mktemp -d)
npm pack @supabase/supabase-js@2 --pack-destination "$tmp"
tar -xzf "$tmp"/*.tgz -C "$tmp"
mkdir -p assets/vendor
cp "$tmp/package/dist/umd/supabase.js" assets/vendor/supabase.js
grep '"version"' "$tmp/package/package.json"
shasum -a 256 assets/vendor/supabase.js
```

Ghi lại kết quả vào bảng này. Nếu gói không còn tệp trên, tìm bản dành cho trình duyệt tạo biến toàn cục `supabase` có hàm `createClient`. Không tải thư viện từ CDN khi chạy.

| Phiên bản | SHA-256 | Giấy phép | Ngày thêm |
|---|---|---|---|
| Chưa thêm | | MIT | |

## 2. Tạo project Supabase

1. Tạo project tại supabase.com, chọn vùng gần người học.
2. Mở **SQL Editor**, chạy toàn bộ [schema.sql](../supabase/schema.sql) một lần.
3. Trong **Authentication → URL Configuration**, đặt Site URL là `https://hathetrinh.github.io/hoc_tieng_anh/`. Thêm đúng ba địa chỉ vào Redirect URLs, không dùng dấu `*`:
   - `https://hathetrinh.github.io/hoc_tieng_anh/`
   - `http://127.0.0.1:8080/`
   - `http://127.0.0.1:8080/daylish/`

Gói miễn phí tạm dừng project sau khoảng một tuần không hoạt động. Khi đó người học vẫn học được trên máy và thấy “Chưa đồng bộ được”. Mở bảng điều khiển để khôi phục project.

## 3. Tạo đăng nhập Google

1. Trong Google Cloud Console, tạo project và cấu hình màn hình đồng ý. Chỉ cần quyền email và hồ sơ cơ bản.
2. Tạo OAuth client loại **Web application**. Đặt Authorized redirect URI là `https://<ref>.supabase.co/auth/v1/callback`, với `<ref>` là mã project Supabase.
3. Trong Supabase, mở nhà cung cấp Google và dán Client ID cùng Client Secret. Client Secret chỉ nằm ở Supabase, không đưa vào repo.
4. Xuất bản màn hình đồng ý. Ở chế độ thử, chỉ các tài khoản được thêm vào danh sách mới đăng nhập được.

## 4. Điền cấu hình

Chép Project URL và publishable key (hoặc `anon` key) vào `src/account-config.js`. Hai giá trị này được phép công khai vì quyền truy cập do Row Level Security kiểm soát. **Không bao giờ dùng khóa `secret` hoặc `service_role`.** Sau đó chạy `python3 scripts/package_site.py` và `node tests/account.cjs`.

## 5. Kiểm tra trước khi phát hành

Dùng project thử nghiệm và hai tài khoản Google. Sau khi cả hai đã đồng bộ, lấy `user_id` trong bảng `progress` rồi chạy trong SQL Editor, thay `<A>` và `<B>`:

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"<A>","role":"authenticated"}', true);
select user_id from public.progress;                                  -- chỉ có <A>
update public.progress set revision = revision where user_id = '<B>'; -- 0 hàng
rollback;

begin;
set local role anon;
select user_id from public.progress;                                  -- lỗi permission denied
rollback;
```

- [ ] A không đọc hoặc sửa được hàng của B, `anon` không đọc được
- [ ] Đăng nhập trên máy tính rồi điện thoại, thấy cùng tiến độ
- [ ] Tắt mạng ở cả hai máy, học hai câu khác nhau, bật mạng, cả hai câu đều còn
- [ ] Bấm hủy ở màn hình Google, vẫn học được và tiến độ không đổi
- [ ] Đăng xuất với **Xóa khỏi máy này**, đăng nhập lại, tiến độ được tải về
- [ ] Xóa toàn bộ tiến độ trên máy này, máy kia cũng trống sau khi đồng bộ
- [ ] Xóa tài khoản, hàng trong `progress` và người dùng đều không còn

## Dữ liệu được lưu

Supabase giữ email, tên và ảnh đại diện từ Google, cùng tiến độ học. Người quản trị project có thể đọc dữ liệu này. Bài viết và bản thu Time Machine, lời đáp thô và tên dùng trong bài không được gửi đi. Người học có thể tự xóa tài khoản trong trang **Tiến độ**.
