# Đăng nhập Google và đồng bộ tiến độ qua Supabase

Ngày 2026-12-26 · Trạng thái: đã duyệt

## Mục đích

Tiến độ Daylish hiện nằm riêng trong từng trình duyệt. Người học chuyển từ máy tính sang điện thoại sẽ thấy như mới bắt đầu, trừ khi tự chuyển tệp JSON. Tính năng này cho phép đăng nhập Google để học tiếp trên máy khác.

**Đạt khi:** học trên máy tính, đăng nhập cùng tài khoản trên điện thoại thì thấy đúng tiến độ. Học trên cả hai máy, kể cả lúc mất mạng, thì không mất lượt nào.

## Đã được chủ dự án quyết định

- Đăng nhập Google qua Supabase. Trang vẫn là site tĩnh trên GitHub Pages.
- Tự gộp tiến độ khi hai máy khác nhau.
- Cách A: mỗi người học một bản tiến độ trên cloud. Quy tắc gộp ở phần dưới đã được đưa ra và chấp nhận.

Các mục ghi **(đề xuất)** là lựa chọn của người thiết kế, chủ dự án có thể sửa khi duyệt.

## Phạm vi

**Có:** đăng nhập, đăng xuất, đồng bộ tự động, gộp, xóa tiến độ trên cloud, xóa tài khoản.

**Không có trong bản đầu:** email và mật khẩu, trang giáo viên xem tiến độ, đồng bộ Time Machine, đồng bộ bản thử `preview.html`, cập nhật tức thời khi hai máy cùng mở.

**Không được xảy ra:**
- Bắt đăng nhập mới được học, hoặc lỗi mạng làm gián đoạn bài học.
- Tiến độ của người này lẫn vào tài khoản người khác trên máy dùng chung.
- Bài viết, bản thu, tên hoặc lời đáp thô bị gửi lên cloud.
- Dữ liệu cloud hỏng hoặc mới hơn phiên bản ứng dụng ghi đè dữ liệu tốt trên máy.

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| **A. Một bản tiến độ mỗi người (đã chọn)** | Dùng lại `encode`/`decode`, một bảng, dễ kiểm thử | Mỗi lần đồng bộ gửi cả bản, nặng dần theo lịch sử |
| B. Mỗi lượt luyện một dòng | Nhẹ khi lịch sử dài, dễ làm thống kê | Nhiều bảng, phải theo dõi lượt đã gửi |

A đủ cho việc học trên nhiều máy. Có thể chuyển sang B sau vì mỗi lượt đã có mã riêng.

## Người học thấy gì

Thêm khu vực **Tài khoản** đầu trang **Tiến độ** (đề xuất):

```
Chưa đăng nhập
┌──────────────────────────────────────────────┐
│ Học tiếp trên máy khác                       │
│ Tiến độ được lưu vào tài khoản của bạn.      │
│ Bài viết và bản thu Time Machine ở lại máy.  │
│ [ Lưu tiến độ với Google ]   Dữ liệu gì được lưu? │
└──────────────────────────────────────────────┘

Đã đăng nhập
┌──────────────────────────────────────────────┐
│ linh@example.com                             │
│ Đã đồng bộ lúc 20:15                         │
│ [ Đồng bộ ngay ]  [ Đăng xuất ]  Xóa tài khoản │
└──────────────────────────────────────────────┘
```

Dòng trạng thái có bốn dạng: đang đồng bộ, đã đồng bộ lúc…, chưa có mạng (đã lưu trên máy), cần đăng nhập lại. Câu “Tiến độ chỉ lưu trên trình duyệt này” đổi theo trạng thái đăng nhập.

Mục “Dữ liệu gì được lưu?” nêu rõ: email, tên và ảnh đại diện từ Google, tiến độ học, nơi lưu (Supabase), việc người quản trị Daylish có thể truy cập dữ liệu trên máy chủ, và cách xóa.

Ẩn khu vực này khi mở bằng `file://`, trong bản thử, hoặc khi chưa cấu hình Supabase.

## Hồ sơ trên máy

- Hồ sơ khách giữ nguyên IndexedDB `daylish-progress`. Mỗi tài khoản có cơ sở dữ liệu riêng `daylish-progress-<user_id>`, cùng hai kho `profiles` và `memories`. Tách cả cơ sở dữ liệu để Time Machine cũng không lẫn.
- Lưu mã tài khoản đang dùng trong localStorage. Khi khởi động, chọn hồ sơ theo mã này, không chờ mạng hay phiên Supabase. Nhờ vậy vẫn mở đúng hồ sơ khi mất mạng hoặc phiên hết hạn.
- Khi đổi tài khoản hoặc đăng xuất, tải lại trang. Các tab khác nhận biết mã đã đổi, ngừng ghi và tải lại, để không ghi vào hồ sơ cũ.
- Cần IndexedDB để đăng nhập. Nếu không có, chỉ dùng được chế độ khách.

**Đăng nhập trên máy đã có tiến độ khách:** hỏi “Máy này có tiến độ N ngày học chưa thuộc tài khoản nào. Đây là của bạn?”
- **Của tôi:** gộp vào tài khoản, chuyển bài Time Machine sang hồ sơ tài khoản trên máy, rồi làm trống hồ sơ khách. Chỉ làm trống sau khi hồ sơ tài khoản đã ghi xong. Nếu bị ngắt giữa chừng, làm lại vẫn an toàn vì phép gộp không tạo bản trùng.
- **Không phải:** để nguyên hồ sơ khách và mở tiến độ của tài khoản. Lần đăng nhập sau của tài khoản đó chỉ hỏi lại nếu hồ sơ khách đã có thay đổi (đề xuất).

**Đăng xuất (đề xuất):** thử đồng bộ lần cuối rồi hỏi:
- **Giữ trên máy này (mặc định):** ẩn đi, đăng nhập lại sẽ thấy, kể cả Time Machine. Dữ liệu vẫn nằm trong trình duyệt và không được mã hóa.
- **Xóa khỏi máy này:** dành cho máy dùng chung. Cảnh báo số bài Time Machine sẽ mất hẳn, và cảnh báo nếu còn tiến độ chưa đồng bộ.

Sau đó quay về hồ sơ khách.

## Dữ liệu đồng bộ

Gửi nội dung `progress.encode()`, tức định dạng bản sao v2 vốn không chứa lời đáp thô, sau khi bỏ các dấu `memory.*` trong `seen`. Time Machine tính mốc riêng trên từng máy, nên dấu đề của nó cũng ở lại máy (đề xuất). Đổi lại, một đề có thể được coi là mới trên cả hai máy. Thêm hai trường tùy chọn **ở cấp ngoài cùng**, cạnh `attempts` và `seen`, vì `decode` hiện tại bỏ qua trường lạ ở cấp này nên bản cũ vẫn đọc được:

- `stamps`: thời điểm đổi cài đặt (`settings`, gồm `goal` và `hard`) và bài Hôm nay (`today`), thời điểm bấm chơi lại từng truyện (`stories`, theo mã truyện) và thời điểm hoãn hoặc hủy hoãn từng câu (`deferred`, theo mã câu), tính bằng mili giây.
- `resetAt`: thời điểm xóa toàn bộ tiến độ gần nhất.

`encode`/`decode` kiểm tra chặt hai trường này. Bản cũ thiếu trường được coi là 0.

### Quy tắc gộp

`mergeProgress(a, b)` là hàm thuần, không đụng DOM hay mạng. Kết quả không phụ thuộc thứ tự hai bên, và gộp lại nhiều lần không đổi.

| Trường | Quy tắc |
|---|---|
| `attempts` | Hợp theo `id`, sắp theo `at` rồi `id` |
| `dates`, `seen`, `studio` | Hợp |
| `cards` | Theo bên có lượt mới nhất của câu đó, không tính lượt `warmup` và `order`. Nếu bằng hoặc không có lượt, lấy ngày ôn sớm hơn, rồi cấp thấp hơn. Câu chỉ có ở một bên thì giữ |
| `errors` | Hợp, rồi bỏ câu có lượt mới nhất sau khi gộp là đúng |
| `best` | Điểm cao hơn |
| `stories` | Bên chơi lại gần hơn theo `stamps`. Nếu bằng, `stage` cao hơn, rồi `misses` lớn hơn. Xem lại tin trước không làm lùi mốc xa nhất |
| `hints` | Ngày muộn hơn |
| `deferred` | Theo `stamps` mới hơn, kể cả khi bên đó đã hủy hoãn. Nếu bằng, ngày muộn hơn |
| `goal` + `hard`, `today` | Theo `stamps` mới hơn. Nếu bằng, theo bên có lượt luyện mới hơn, rồi so theo chuỗi JSON để luôn ra cùng kết quả |
| `stamps`, `resetAt` | Giá trị lớn hơn |

Nếu `resetAt` khác nhau, trước khi gộp phải lọc bên có `resetAt` nhỏ hơn. Chỉ giữ lượt có `at` sau mốc xóa, ngày học, câu, đề đã gặp và sổ lỗi có lượt tương ứng trong số đó. Bỏ các trường còn lại. Cài đặt chỉ giữ nếu dấu thời gian sau mốc xóa. Nhờ vậy máy cũ không đẩy dữ liệu đã xóa lên lại, còn bài học sau lần xóa vẫn được giữ. Dấu `memory.*` trong `seen` luôn được giữ trên máy như cách nhập bản sao hiện nay.

**Thêm dữ liệu ngoài vào tài khoản** (nhận tiến độ khách, nhập bản sao) dùng cùng quy tắc nhưng bỏ qua `resetAt` của dữ liệu thêm vào và không lọc theo mốc xóa. Kết quả giữ `resetAt` của tài khoản. Vì vậy người học lỡ xóa vẫn khôi phục được từ bản sao, và bản sao không thể xóa tiến độ trong tài khoản. Các máy khác giữ được dữ liệu vừa khôi phục, vì bước lọc chỉ áp dụng cho bên có `resetAt` nhỏ hơn. Tệp tải về không chứa `resetAt`.

Quy tắc dựa vào đồng hồ thiết bị. Đồng hồ sai có thể chọn nhầm lịch ôn hoặc cài đặt, nhưng không làm mất lượt luyện, trừ lượt nằm quanh một lần xóa toàn bộ. Chấp nhận giới hạn này.

### Khi nào đồng bộ

- Khi mở trang, khi có mạng lại, khi trang được mở lại, và khi bấm **Đồng bộ ngay**.
- Sau khi lưu bài: chờ 10 giây không có thay đổi mới, tối đa 60 giây (đề xuất). Khi rời trang chỉ cố gửi, không trông chờ. Phần chưa gửi được đánh dấu trên máy và gửi ở lần mở sau.

Mỗi thời điểm một tab chỉ chạy một lượt:

1. Tải bản cloud cùng `revision`, rồi `decode`. Nếu không đọc được, dừng, giữ nguyên cả hai bên và nhắc tải lại trang để cập nhật.
2. Gộp với trạng thái trên máy.
3. Nếu bản trên máy đổi, ghi qua giao dịch `revision` hiện có rồi mới thay `state` và vẽ lại. **Không thay `state` khi hộp thoại bài học đang mở**, mà chờ đóng rồi gộp lại với trạng thái mới nhất.
4. Nếu bản cloud cần đổi, cập nhật với điều kiện `revision` chưa đổi. Nếu máy khác đã ghi trước, quay lại bước 1, tối đa 3 lần, sau đó để lượt sau.

**Nhiều tab cùng tài khoản:** nếu tab khác đã ghi trước, tab hiện tại đọc lại bản mới, gộp rồi ghi lại, thay vì báo lỗi bộ nhớ. Nhờ vậy việc đồng bộ ở một tab không làm hỏng bài đang học ở tab kia. Hồ sơ khách giữ cách từ chối ghi đè như hiện nay (đề xuất).

Bài học luôn lưu trên máy trước. Lỗi đồng bộ chỉ hiện ở dòng trạng thái, không dùng cảnh báo lỗi bộ nhớ.

### Thao tác liên quan khi đã đăng nhập

- **Nhập bản sao (đề xuất):** gộp vào tiến độ hiện tại thay vì thay thế, vì thay thế trên máy sẽ bị bản cloud gộp ngược lại. Câu xác nhận đổi theo. Chế độ khách vẫn thay thế như cũ.
- **Xóa toàn bộ tiến độ:** đặt `resetAt`, xóa trên máy và trên cloud. Nếu mất mạng, cloud được xóa ở lần đồng bộ sau và giao diện nói rõ điều đó. Bài Time Machine trên máy khác không bị xóa.
- **Xóa tài khoản:** cần mạng. Xóa người dùng, hàng tiến độ và hồ sơ tài khoản trên máy này. Máy khác bị đăng xuất ở lần kết nối sau, vẫn giữ bản trên máy và cho chọn tải bản sao hoặc xóa.

## Phía Supabase

Lưu SQL trong `supabase/schema.sql` và hướng dẫn cài trong `docs/account.md`.

- Bảng `progress`: `user_id uuid` khóa chính, tham chiếu `auth.users` với `on delete cascade`; `snapshot jsonb`; `revision bigint`; `updated_at timestamptz`. Giới hạn kích thước `snapshot` 5 MB (đề xuất).
- Bật Row Level Security. Chỉ vai trò `authenticated` được đọc, thêm và sửa hàng có `user_id = auth.uid()`. Vai trò `anon` không có quyền nào.
- Hàm `delete_account()` dạng `security definer`, cố định `search_path`, chỉ xóa `auth.uid()`, chỉ `authenticated` được gọi.
- Đăng nhập dùng PKCE. Danh sách chuyển hướng chỉ gồm `https://hathetrinh.github.io/hoc_tieng_anh/` và địa chỉ localhost trong README.

Chủ dự án tự tạo project Supabase, OAuth client trên Google và xuất bản màn hình đồng ý. Gói miễn phí tạm dừng project sau khoảng một tuần không hoạt động và giới hạn cơ sở dữ liệu 500 MB. Khi bị tạm dừng, người học vẫn học được trên máy, chỉ không đồng bộ.

## Phía ứng dụng

- `src/merge.js`: hàm gộp thuần.
- `src/account.js`: phiên đăng nhập, đồng bộ, giao diện tài khoản.
- `src/account-config.js`: URL và publishable key. Hai giá trị này được phép công khai. Không bao giờ đưa khóa `secret` hoặc `service_role` vào repo. Để trống thì tính năng tắt.
- `supabase-js` là một tệp cố định phiên bản trong `assets/vendor/`, không dùng CDN. Chỉ tải khi bấm đăng nhập, khi quay về từ Google hoặc khi máy đã có tài khoản, để người học không đăng nhập không phải tải thêm.
- `src/progress.js` nhận tên hồ sơ và thêm hai trường mới. Hồ sơ tài khoản có thêm bước đọc lại và gộp khi xung đột. Hồ sơ khách và di chuyển dữ liệu cũ giữ nguyên. Các chỗ đổi cài đặt, bài Hôm nay, chơi lại truyện và hoãn ôn phải ghi `stamps`.
- Thêm tệp mới vào `index.html`, `preview.html` khi cần, danh sách của `scripts/package_site.py` và các kiểm thử liệt kê script bằng tay.

## Kiểm thử

- **Gộp:** từng dòng trong bảng, đổi thứ tự hai bên, gộp lặp, xóa rồi máy cũ quay lại, xóa rồi khôi phục bản sao, chơi lại truyện, hủy hoãn, bản sao v1 và v2 cũ.
- **Hồ sơ:** hai tài khoản và khách trên cùng máy không thấy dữ liệu của nhau, kể cả Time Machine. Ngắt giữa lúc chuyển hồ sơ khách. Mở lại khi mất mạng.
- **Đồng bộ với Supabase giả lập:** hai máy ghi cùng lúc, hai tab cùng mở, mất mạng, phiên hết hạn, dữ liệu cloud hỏng, hộp thoại đang mở.
- **Riêng tư:** nội dung gửi đi không chứa bài viết, bản thu hoặc lời đáp thô.
- **Trên project Supabase thử nghiệm, làm tay:** tài khoản này không đọc hoặc sửa được hàng của tài khoản khác, `anon` không đọc được gì, đăng nhập thật trên máy tính và điện thoại.
- Các kiểm thử hiện có vẫn đạt khi chưa cấu hình tài khoản.

## Phát hành

Mã có thể lên `main` khi cấu hình còn trống, tính năng chưa hiện. Chỉ điền cấu hình sau khi kiểm tra trên project thử nghiệm và hai thiết bị thật.

Đợt thử T08 quy định không thu thông tin liên hệ, nên người tham gia học ở chế độ khách. Cập nhật `docs/pilot.md`, `docs/progress.md`, `docs/development.md`, `README.md` và `CLAUDE.md`. Thêm task T13 vào bảng theo dõi và vào `BRIEFS` trong `scripts/web_report.py`.

## Để người làm quyết định

Tên hàm, cách chia giao diện, câu chữ chi tiết, cách giả lập Supabase trong kiểm thử, phiên bản `supabase-js`.
