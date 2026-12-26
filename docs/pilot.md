# T08 — Phiếu thử bảy ngày

**Ngày 26/12/2026 · Chưa mở T09.** Đã chạy mô phỏng với [bảy ngày giả lập](../tests/week.cjs) và [ca kiểm tra báo cáo](../tests/test_pilot.py). Chưa có người tham gia hoặc kết quả thực địa trong hồ sơ này. Không dùng số liệu mẫu để đánh giá hiệu quả.

## Chuẩn bị

Người tham gia học ở chế độ khách, không đăng nhập Google, vì đợt thử này không thu thông tin liên hệ.

Trước khi mời người học, nghiệm thu T00–T07, nghe duyệt âm thanh và thử khôi phục tiến độ trên hai trình duyệt. Người tham gia tự nguyện, có thể dừng hoặc yêu cầu xóa hàng theo mã. Giải thích mục đích và thống nhất thời hạn xóa trước khi ghi. Không thu tên, thông tin liên hệ, bản ghi âm hay bản sao tiến độ. Dùng tên giả trong bài. Chỉ lưu ví dụ câu đã ẩn danh khi có đồng ý.

### Phiếu ngoại tuyến

Chạy `python3 scripts/pilot.py --form` rồi mở `pilot/observer.html`. Tệp đã chứa ba đoạn âm thanh và không cần mạng. Chỉ người tổ chức giữ tệp, vì người có tệp có thể đọc cả đề và dữ liệu đã nhập từ CSV.

1. Chọn mã và kỹ năng, chọn đúng ngày rồi bấm **Bắt đầu đo**. Với kỹ năng nói, nút đề phát âm thanh. Với viết, nút đề hiện chữ. Ngày 2–6 không có nút đề.
2. Bấm **Dừng đo**, kiểm tra thời lượng, ghi kết quả rồi bấm **Ghi vào nhóm**. Chọn **Thêm hồ sơ** để ghi người tiếp theo. Mỗi cặp mã và kỹ năng chỉ có một hàng.
3. Bấm **Tải CSV cả nhóm** trước khi đóng trang. Kiểm tra tệp tải về và lưu bản mới nhất vào `pilot/week.csv`. Thay đổi chỉ ở trong bộ nhớ cho tới khi tải CSV.
4. Buổi sau chạy `python3 scripts/pilot.py --form pilot/week.csv` để tạo lại phiếu từ tệp mới nhất. Mở lại trang, chọn hồ sơ đã có rồi chọn ngày. Chạy `python3 scripts/pilot.py pilot/week.csv` để tổng hợp.
5. Khi rút đồng ý, xóa hồ sơ, tải lại CSV và thay các bản cũ, kể cả tệp HTML chứa dữ liệu. Lệnh tạo phiếu ghi đè `pilot/observer.html`.

### Nhập trực tiếp bằng bảng tính

Nếu không dùng phiếu ngoại tuyến, tạo tệp mới một lần từ thư mục gốc. Thư mục pilot được loại khỏi Git và gói Pages. Giữ tệp trên thiết bị có kiểm soát truy cập.

```sh
mkdir -p pilot
python3 scripts/pilot.py > pilot/week.csv
```

## Các buổi học

Dùng cùng thiết bị, kỹ năng và cách chấm cho một cặp đo. Người tổ chức giữ riêng [ba đề](../assets/assessment/meet.json) và [hướng dẫn](meet.md). Phát tệp tương ứng trong assets/assessment cho lượt nghe nói, hoặc cho đọc đề khi đo đọc viết. Chỉ ghi lượt đầu. Nếu đã xem đề, nghe mẫu hoặc đổi phương thức, ghi rõ và loại khỏi cặp đo độc lập.

| Buổi | Thao tác | Ghi nhận |
|---|---|---|
| 1 | Trước khi mở bài, dùng first. Sau đó mở Hôm nay, cho chọn mẫu hoặc tự thử. | Thời gian bắt đầu, điểm dừng, người học diễn giải mục tiêu. |
| 2 | Mở lại cùng hồ sơ, nghe trước khi hiện chữ, ôn hỏi tên. | Có giữ tiến độ không, đã dùng trợ giúp nào. |
| 3–6 | Mỗi buổi mở lại truyện chìa khóa hoặc nhánh đời thường. Dừng sau một tin, cuối truyện chọn người và kể lại. | Mốc tiếp tục, chỗ bỏ dở, cách nói hợp lý bị từ chối. |
| 7 | Làm later rồi jo trước khi xem phản hồi. Đối chiếu mốc riêng nếu người học muốn. | Với later cần giới thiệu và hỏi tên. Jo đã xưng tên, chỉ cần giới thiệu. Hỏi người học hiểu kết quả thế nào và người dạy phân biệt hai lượt ra sao. |

## Nhập CSV UTF-8

Mỗi hàng là một người và một kỹ năng. Không cộng số người giữa các nhóm.

- **code** dùng mã ngẫu nhiên như P0381. **skill** là speak hoặc write. **source** là observer khi người khác trực tiếp đánh giá, self khi tự đánh giá.
- **d1…d7** là thời lượng từng buổi tính bằng giây, để trống nếu vắng. Có d1 mới vào nhóm. **stop** ghi ngày và bước bỏ dở, **rejected** ghi ngày và lỗi chấm cần xem lại. Để trống nếu không có. Đặt nội dung có dấu phẩy trong dấu nháy kép.
- **first, later, jo** dùng pass hoặc fail cho đề mới tự làm đã được chấm, help khi có mẫu hoặc gợi ý, seen nếu đề đã gặp, unknown khi vắng hoặc chưa thể chấm. Không suy ra khả năng nói từ bài viết.
- **understood, distinguished, preserved** lần lượt ghi người học hiểu kết quả, người dạy phân biệt vận dụng, tiến độ được bảo toàn. Dùng yes, no hoặc ? nếu chưa biết.

Chạy `python3 scripts/pilot.py pilot/week.csv` để xem báo cáo tổng hợp. Chỉ nhóm fail ban đầu mới vào hai tỷ lệ tiến bộ. Mẫu số thứ nhất là số có lượt đo lại hợp lệ, thứ hai là toàn bộ nhóm fail đầu kỳ. Báo riêng số có mặt và kết quả Jo. Cột nguồn phản ánh cách ghi nhận, công cụ không xác thực danh tính người chấm.

## Biên bản quyết định

Còn thiếu kiểm tra thiết bị, nghe duyệt, quan sát bỏ dở và hai lượt đo ngày 7. Đánh giá lại khi kết thúc ngày 7 của nhóm đầu tiên, chưa có ngày bắt đầu thực tế. Ghi ngày, phiên bản, số liệu tổng hợp theo nguồn và kỹ năng, lỗi đã ẩn danh, việc cần sửa và ngày kiểm tra lại. Nếu mất tiến độ, người học chưa hiểu kết quả, người dạy chưa phân biệt được vận dụng hoặc thiếu bằng chứng, giữ T09 ở trạng thái chờ. Chỉ ghi quyết định mở rộng kèm minh chứng trong T08 và liên kết từ T09 khi đủ điều kiện.
