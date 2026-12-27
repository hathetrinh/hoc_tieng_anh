# Làm quen với đồng nghiệp

Mở **Lộ trình → Phòng nhập vai → Làm quen với đồng nghiệp**. Nghe câu hỏi, tự nói bằng tên tùy chọn rồi mở mẫu. Dùng **Thử lại khi ẩn mẫu** để tự đáp lần nữa. Đây là phần luyện riêng tư, không ghi âm và không cộng điểm.

## Hướng dẫn người dạy

Mục tiêu `meet.exchange-names`, phiên bản 1. Dùng lời dẫn “Bạn gặp đồng nghiệp mới. Hãy trò chuyện sao cho cả hai biết tên nhau.” Không đưa mẫu hoặc dịch câu hỏi trước lần tự thử đầu. Nếu muốn đo mốc đầu, phát đề trước khi mở bài luyện. Khi đã học mẫu trước, ghi thiếu mốc độc lập.

| Lượt | Mục đích | Tiêu chí |
|---|---|---|
| first, ngày 1 | Mốc đầu | Tự nói tên và hỏi tên đồng nghiệp chưa xưng tên. |
| welcome, luyện | Hai bên chưa biết tên nhau | Chấp nhận cả “Linh. And you?” nếu đủ rõ. |
| partner, luyện | Kim đã nói tên | Tự giới thiệu. Lời chào thêm là tùy chọn. |
| later, ngày 7 | Kiểm tra trực tiếp | Chấm hai ý như ngày 1 trước khi cho phản hồi. |
| jo, ngày 7 | Vận dụng | Hiểu “And you?” trong ngữ cảnh. Chỉ cần giới thiệu mình. |

### Ghi nhận kết quả

- Chấm từng ý theo [bộ đáp án và phản hồi](../assets/assessment/meet.json). Với mỗi ý, phân biệt đạt, chưa đạt, bỏ qua và chưa đánh giá. Ý không yêu cầu thì không đưa vào mẫu số. Câu ngoài danh sách cần được xem xét theo nghĩa.
- “My name Linh” truyền đạt được tên nhưng thiếu động từ. Ghi đạt ý nếu người nghe hiểu, sau đó sửa cấu trúc. “I'm from Hanoi” nói quê quán nên chưa đạt ý giới thiệu tên. Không coi mọi chuỗi đơn lẻ là tên hợp lệ khi chấm tự động.
- Ghi riêng cách đáp, lần nghe lại, phụ đề, gợi ý, nguồn đánh giá. Chỉ người nghe mới xác nhận độ rõ trong vòng thử. Nếu đã xem đáp án, ghi lượt luyện có hỗ trợ. Không dùng kết quả gõ để xác nhận nói.
- Khi đối chiếu trước và sau, giữ cùng phương thức, tốc độ phát 1× và điều kiện hỗ trợ. Đề trực tiếp phải chưa từng phát. Nếu đã lộ đề, ghi luyện lại. Kết quả của Jo được báo riêng, không dùng để tính thay đổi tốc độ.

## Rà soát nội dung

Hai đề trực tiếp cùng hỏi tên bằng “What's your name?”, thay đổi lời chào hai âm tiết. Cùng giọng am_michael, tốc độ tạo 0,94, thời lượng MP3 lần lượt 2,28 và 2,45 giây. Hai đề đo khả năng tự đáp khi lời chào thay đổi nhẹ. Câu Jo dài 2,38 giây và cần suy luận. Độ khó tương đương là giả thuyết cần kiểm tra với người học.

Chạy `node tests/meet.cjs` để kiểm tra yêu cầu từng tình huống, mẫu và dữ liệu đánh giá. Chạy `python3 scripts/package_site.py` rồi `node tests/pages.cjs` để kiểm tra gói phát hành. Khi cần tạo lại 9 tệp MP3, dùng môi trường Kokoro trong [hướng dẫn kỹ thuật](development.md) và chạy `python scripts/meet_voice.py`. Lệnh ghi đè âm thanh T01.

Trước nghiệm thu, nghe từng lượt ở tốc độ thường, kiểm tra tên riêng, độ rõ, nghỉ câu và thứ tự người nói. Kiểm tra hai tình huống trong hộp thoại trên trình duyệt. T03 sẽ xử lý lịch sử tiếp xúc và chấm theo tiêu chí. Đề giữ riêng hiện chỉ dùng cho người tổ chức thử nghiệm.

## T03 — Viết lời đáp theo ý

Trong **Làm quen với đồng nghiệp**, chọn **Viết lời đáp**, điền tên dùng trong tình huống rồi trả lời. Có thể giữ tên Linh hoặc dùng tên giả khác. Ở lượt đầu, thử “I'm Linh.” rồi “I'm Linh. And you?” để thấy hai ý được chấm riêng. Khi Kim đã xưng tên, chỉ cần giới thiệu mình. Sau lượt Kim, chọn **Thử tình huống khác** để gặp Alex. Đây là bài vận dụng khi đọc và viết, tách khỏi ba đề đánh giá dùng trong tuần.

Bộ chấm theo quy tắc đối chiếu tên đã chọn với những cách diễn đạt được duyệt. Khi không nhận diện được, ứng dụng hiển thị mẫu để tự đối chiếu và giữ kết quả chưa chấm. Tên và lời đáp không được đưa vào bản sao. Kết quả từng ý được lưu trong lịch sử. Bài cơ bản vẫn kiểm tra khả năng nhớ đúng mẫu.

Mở đề sẽ đánh dấu đã gặp ngay cả khi đóng giữa chừng. Hệ thống ưu tiên tình huống ít trùng và gắn nhãn luyện lại cho nội dung đã gặp. Việc đếm tiếp xúc có chủ ý thận trọng, mở phòng nhập vai hoặc mở đề nghe cũng được tính, dù chưa phát âm thanh.

## Nghe duyệt T01

Từ thư mục gốc, dùng Python 3.11+, Node.js và FFmpeg để chạy `python3 scripts/review_meet.py`. Mở `pilot/review-meet.html` trên cùng máy, giữ nguyên vị trí tệp để phát audio. Phiếu chứa cả đề riêng, chỉ người duyệt sử dụng. Nghe từng tệp trước khi mở lời thoại, đánh dấu rồi in hoặc lưu PDF trước khi đóng.

Ngày 26/12/2026 đã giải mã chín MP3 riêng biệt. Mỗi tệp dài 2,08–3,05 giây, mức đỉnh từ −11,0 đến −4,6 dBFS. Hai đề trực tiếp dài khoảng 2,27 và 2,45 giây, cùng hỏi tên sau lời chào. Jo đã nói tên và dùng “And you?” nên chỉ cần đáp tên mình. Còn chờ người nghe nhận xét độ rõ, trọng âm và tốc độ ở 1×.

## Câu trả lời có lời chào

Bộ chấm nhận “Hi Kim, I’m Linh” và “I’m Linh. Nice to meet you, Alex!” khi tên được gọi khớp với người đối thoại. Chỉ chào người kia chưa đủ ý tự giới thiệu. Khi cả hai chưa biết tên nhau, có thể hỏi thêm “What about you?”, “What should I call you?” hoặc “May I ask your name?”. Tên và đề của lượt vận dụng cuối tuần chỉ có trong tài liệu đánh giá riêng.
