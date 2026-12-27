# V8 · Dữ liệu phản hồi

Đối chiếu mã nguồn ngày 27/12/2026. Đây là đề xuất phía giao diện, chưa xác nhận với người làm model. Không gửi dữ liệu trong bản demo.

## Máy chủ hiện có

[server.py](../../../src/tutor/server.py) kiểm tra Bearer token. POST /practice nhận văn bản UTF-8 dài 1–500 ký tự, tối đa 2000 byte. [skills.py](../../../src/tutor/skills.py) chấm theo câu hỏi “What did you do yesterday?”. Các trường trả về gồm original, correction, context, kind, edits. Vị trí trong edits tính theo điểm mã Unicode. Quy đổi trước khi dùng với selectionStart của JavaScript.

- context bằng language nghĩa là đầu vào không đạt kiểm tra tiếng Anh. Không dùng /practice để dịch.
- time, unrelated và unsure cần hướng dẫn thêm. Không xem bản sửa trùng đầu vào là bằng chứng đúng.
- /dictionary xử lý từ hoặc cụm từ, không có API diễn đạt câu tiếng Việt được xác nhận.
- Lỗi 400 cần sửa đầu vào, 403 cần kết nối lại, 429 hoặc 503 cho thử lại thủ công. Không nhúng token vào trang tĩnh.

## Giao diện nội bộ cho bản thử

Hàm cung cấp phản hồi nhận hai đối số text và mode (check hoặc suggest), trả đối tượng hoặc Promise. Chỉ gọi khi người học chủ động chọn. Ví dụ đầu vào gồm “Yesterday I go to work.” và check. Kết quả sau khi chuyển đổi có dạng sau.

~~~json
{"kind":"repair","answer":"Yesterday I went to work.","topic":{"before":"go","after":"went","why":"Go có dạng quá khứ là went."}}
~~~

Với “Hôm qua mình đi làm.” và suggest, dữ liệu mẫu trả về như sau.

~~~json
{"kind":"suggest","answer":"I went to work yesterday."}
~~~

correct cần answer và topic.next làm câu hỏi tiếp theo. topic.follow trỏ đến mã ví dụ kế tiếp nếu có. empty, vietnamese và unknown hiển thị hướng dẫn. Trang chỉ dùng matchExample. Kiểm thử truyền hàm giả trả trễ, ném lỗi hoặc trả sai cấu trúc. Phản hồi thuộc lượt cũ không được thay bài mới.

## Cần thống nhất trước khi kết nối

Chốt phương thức cho suggest, trạng thái khi chưa đủ dữ kiện, cách thể hiện nhiều thay đổi và vị trí trong câu có từ lặp. Bản thử chỉ minh họa một động từ. Khi tích hợp cần bộ chuyển đổi từ dữ liệu thực sang giao diện, kiểm tra context, bảo toàn ý và mở rộng loại lỗi. Chưa gọi model và chưa xác nhận khả năng dịch.
