# Ưu tiên bàn phím

Dùng khi thêm phím tắt, thêm hành động mới hoặc thiết kế màn hình được dùng lặp lại mỗi ngày. Bàn phím là đường chính trên laptop. Chuột và cảm ứng vẫn làm được mọi việc.

Trong tài liệu này, **phím đơn** là chữ cái, số hoặc dấu bấm không kèm ⌘, Ctrl hay Alt. **Danh sách lệnh** là dữ liệu thiết kế. **Bảng trợ giúp** là hộp thoại người học nhìn thấy.

## Bắt đầu từ danh sách lệnh

Tìm phím đang dùng trên toàn sản phẩm trước khi chọn phím mới. Với Daylish, đọc thêm [Mẫu Daylish](daylish.md) và đối chiếu với mã của bản đang sửa. Nếu không xem được mã, ghi danh sách là tạm thời và nêu phần cần đối chiếu. Bản thiết kế mở đầu bằng một danh sách lệnh có đủ các cột sau, gồm cả lệnh cũ.

| Cột | Nội dung |
|---|---|
| ID | Tên ổn định theo ý nghĩa, ví dụ `word.save` |
| Nhãn | Chữ trên nút và trong bảng trợ giúp |
| Phím | Phím chính, hoặc “qua bảng trợ giúp” nếu ít dùng |
| Phạm vi | Toàn ứng dụng, một màn hình hoặc một vùng focus |
| Điều kiện | Khi nào chạy được và báo gì khi không chạy được |
| Hoàn tác | Cách đảo ngược, bắt buộc với lệnh xóa hoặc ghi đè |

Trong mã, giữ danh sách này thành một mảng dữ liệu. Bộ xử lý phím, nhãn `<kbd>`, `aria-keyshortcuts` và bảng trợ giúp đều đọc từ đó. Nút và phím gọi cùng hàm. Với sản phẩm đang có nhiều bộ xử lý rời, đưa các lệnh thuộc phạm vi đang sửa vào danh sách trước, tránh viết lại toàn bộ.

## Chọn phím

Đi theo thứ tự này và dừng ở lựa chọn đầu tiên phù hợp.

1. Phím gốc của trình duyệt và phần tử HTML. Tab, Enter, Space, mũi tên và Esc giữ nghĩa quen thuộc.
2. Phím sản phẩm đã dùng cho cùng ý nghĩa.
3. Phím số cho các lựa chọn đang hiện theo thứ tự, ví dụ đáp án 1 đến 3.
4. ⌘ hoặc Ctrl cho lệnh mà người học cần ngay giữa câu đang gõ, không rời ô. Tránh tổ hợp trình duyệt, hệ điều hành và trình đọc màn hình đang dùng.
5. Một chữ cái cho việc lặp nhiều lần khi không gõ. Theo ngôn ngữ mà các phím chữ hiện có đang dùng. Nếu chưa có, lấy chữ đầu của nhãn tiếng Việt.
6. Bảng trợ giúp cho việc còn lại.

Một phím chữ hoặc tổ hợp ⌘, Ctrl mang một ý nghĩa trên mọi màn hình. Phím gốc và phím số được đổi theo vùng focus, miễn là vẫn đúng vai trò quen thuộc như mở, chọn, di chuyển hoặc thoát. Nếu `D` là “Đã biết” ở màn ôn tập, màn khác không dùng `D` để xóa. Phím xóa cần khác hẳn phím dùng liên tục và luôn có hoàn tác. Giữ hoàn tác ít nhất đến khi rời màn hình. Trong ô nhập, ⌘ Z chỉ sửa chữ. Không dùng Backspace đơn để xóa mục, vì một số bộ gõ tiếng Việt có thể tự gửi phím này khi ghép dấu.

## Phím đơn và ô nhập

- Trong ô nhập, mọi chữ là văn bản. Bỏ qua phím đơn khi focus ở `input`, `textarea`, `select` hoặc vùng `contenteditable`, và khi `isComposing` đang bật.
- Nếu màn hình tự đặt focus vào ô nhập, cho thấy cách rời ô để dùng phím đơn và cách quay lại đúng con trỏ. Nếu Esc đã có nghĩa khác tại đó, dùng một nút nhìn thấy được.
- Có công tắc tắt toàn bộ phím đơn, gồm cả `?`, để người điều khiển bằng giọng nói tránh kích hoạt nhầm. Đặt công tắc trong bảng trợ giúp và lưu trên máy. Nút mở bảng luôn dùng được.
- Hộp thoại đang mở nhận phím trước. Trang nền không phản ứng.

## Giúp người học nhớ phím

- Hiện phím cạnh nhãn của hành động thường dùng. Khi vùng focus đổi, làm nổi các phím dùng được tại đó.
- Phím `?` và một nút nhìn thấy được mở bảng trợ giúp, xếp lệnh của màn hiện tại lên đầu.
- Khi có nhiều lệnh hơn số phím dễ nhớ, cho tìm và chạy lệnh ngay trong bảng này. Kiểm tra ⌘ K trước khi gán cho bảng này. Với Daylish, ⌘ K đã mở từ điển.
- Ẩn gợi ý phím trên điện thoại và giữ đủ nút.

## Kiểm tra trước khi bàn giao

- [ ] Mỗi hành động có một dòng trong danh sách lệnh và làm được bằng chạm. Di chuyển và thoát có thể là chạm vào mục hoặc nút Đóng.
- [ ] Test tự động báo lỗi khi hai lệnh cùng phạm vi trùng phím hoặc một phím chữ đổi nghĩa giữa các màn.
- [ ] Gõ Telex và VNI trong mọi ô nhập, không phím đơn nào kích hoạt lệnh và Enter không gửi khi đang ghép chữ. Thử phím đơn ngoài ô khi bộ gõ đang bật.
- [ ] Giữ phím không lặp lệnh ghi, xóa hoặc gửi.
- [ ] Phím sao chép, tìm trong trang và tải lại của trình duyệt vẫn hoạt động.
- [ ] Tắt phím đơn rồi hoàn thành luồng chính bằng Tab, Enter và nút.
- [ ] Đi hết luồng không dùng chuột, theo [Đo hiệu quả bàn phím](ux-audit.md#đo-hiệu-quả-bàn-phím).
