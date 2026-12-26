# Bản thử T09–T12

Chạy `python3 scripts/build_lessons.py` rồi mở [preview.html](../preview.html) ở thư mục gốc. Hoặc chạy `python3 scripts/package_preview.py`, giải nén toàn bộ `dist/preview.zip` rồi mở preview.html. Có thể dùng máy chủ HTTP cục bộ trong README. Chrome cần quyền mic để thu giọng. Trình duyệt hạn chế lưu trữ khi mở tệp trực tiếp có thể không giữ được hồ sơ.

Bản thử dùng kho riêng cho tiến độ, bài viết và bản thu. Khi thử sao lưu, chỉ nhập bản sao có dữ liệu mở rộng vào bản thử. Tệp không chứa câu người học viết, giọng nói hoặc đề T01. Bản Pages chính chưa có các màn hình này. Chờ [quyết định T08](pilot.md) trước khi phát hành cho học viên.

## T09 · Gọi món

Vào **Hôm nay → Vào quán**. Nhập hai lượt, ví dụ “Tea, please” rồi “Can I have coffee instead?”. Chấp nhận “Could I switch to coffee?” hoặc “Make that coffee, please”. Câu ngoài mẫu cần đối chiếu, không kết luận người học nói sai.

Bộ đề gồm lượt đầu, luyện tập, đề trực tiếp khác từ ngày 7 và lượt vận dụng khi quán hết món. Đề đã mở được ghi nhận cả khi đóng giữa chừng. Sau khi hoàn thành, hôm sau có nhắc ôn và gợi ý truyện Quán góc phố. Xem kết quả trong Của tôi. Đổi lộ trình không tạo mục tiêu mới. Mã drinks.order dùng chung cho các biến thể. Khi soạn chủ đề khác, dùng lại cách tách đề, lưu lần tiếp xúc, chấm theo từng ý và tách báo cáo vận dụng.

Cần thử với nhóm đã đồng ý sau T08. Đo trước và sau cùng phương thức. Ghi riêng trường hợp gọi đúng nhưng chưa diễn đạt được yêu cầu thay đổi.

## T10 · Mười chặng và tám phòng

[Bản đồ nội dung](../assets/lessons/preview/stages/) chứa tên, tình huống cuối chặng, ví dụ, hai tiêu chí tự đánh giá và số thứ tự câu luyện liên quan. Chọn **Thử vượt chặng** để viết rồi tự đối chiếu. Đây là bài thử, chưa xác nhận năng lực hoặc cấp chứng chỉ.

| Phòng | Tiêu chí quan sát |
|---|---|
| Nghe | Phát câu rồi chọn đúng nghĩa |
| Nói | Tự đáp lời dẫn, nghe lại và tự so với mẫu |
| Đọc | Chọn đúng nghĩa của câu |
| Viết | Viết khớp câu đã học |
| Phát âm | So nhịp và âm cuối với bản thu, tự đánh giá |
| Từ vựng | Nhận ra cụm từ theo nghĩa tiếng Việt |
| Ngữ pháp | Khôi phục trật tự từ theo mẫu |
| Phản xạ | Đáp theo mẫu và ghi thời gian, không đặt hạn cứng |

### Quy trình soạn và duyệt

1. Chọn chặng và hai ý quan sát được. Soạn tình huống có gợi ý, lượt độc lập và biến thể vận dụng riêng. Ghi cả câu ngắn hợp lệ và lỗi dễ nhầm.
2. Nối câu mẫu với slot cố định của scenes.js. Tệp kok-N là câu trả lời, kok-(28+N) là lời dẫn. Người duyệt nghe ở 1× trước khi xem chữ, kiểm tra thứ tự, tên riêng, trọng âm và chỗ ngắt. Ghi vào biên bản theo mẫu “ngày / chặng / slot / người duyệt / khớp lời / tốc độ / sửa gì”.
3. Chạy `node tests/pathways.cjs` và kiểm tra từng phòng trên thiết bị. Chỉ phát hành khi có biên bản và đủ phụ thuộc. Các phòng đang dùng ngân hàng 28 câu chung. Câu liên quan được ưu tiên trước, chưa có giáo trình độc lập cho từng chặng.

## T11 · Đề xuất và báo cáo

Chọn kỹ năng, chặng, 3, 5 hoặc 15 phút. Gợi ý lần lượt 1, 2 hoặc 5 câu. Quy tắc thử nghiệm lấy tối đa 10 lượt đầu trên các câu khác nhau, cùng kỹ năng và cùng nhóm độ dài với câu đại diện của chặng (đến 5 từ hoặc dài hơn). Đây chỉ là cách ước lượng độ khó. Dưới 5 câu thì giữ mức. Khi hơn nửa số lượt kéo dài trên 30 giây, ưu tiên thêm thời gian trước khi tăng độ khó. Lượt có hỗ trợ không tính tự đạt. Các mức 50%, 70%, 85%, 95% chỉ dùng trong bản thử. Người học có thể đổi gợi ý, không tự chuyển trình độ.

Của tôi tổng hợp 7 ngày theo lịch địa phương. Mỗi mục tiêu chỉ có một lần đạt đầu tiên trên toàn lịch sử. Mỗi hồ sơ hoạt động được đếm một lần trong cửa sổ báo cáo. Không suy ra số người trên nhiều thiết bị. Time Machine vẫn tính ngày 30, 60, 90 từ bài riêng đầu tiên đã lưu của từng phương thức.

## T12 · Thử nghiệm dài hạn

Chọn truyện, bật hoặc ẩn chú thích, làm câu đố, lưu cụm từ và dừng sau mỗi tập. Ghi nhận tự quay lại bằng nút tự nguyện. Từ ngày đầu hoàn thành tập 1, sau 7 ngày có câu hỏi nhớ lại và sau 30 ngày có bài vận dụng trong tình huống khác. Bài viết vận dụng được tự đánh giá.

Chưa có ngày bắt đầu thực địa. Khi tuyển nhóm, ghi ngày tham gia, ngày hẹn +7 ngày, +30 ngày, +6 tháng theo lịch và quyền rút dữ liệu. Sau sáu tháng hỏi người học tự chọn hoạt động tiếng Anh nào, gần nhất khi nào, điều gì khiến họ quay lại và họ có muốn trao đổi với ai không. Chỉ quyết định thử cộng đồng tự nguyện sau khi tổng hợp câu trả lời ẩn danh.

## Kiểm thử

Sau khi tạo phiếu bằng `python3 scripts/pilot.py --form`, chạy `node tests/pathways.cjs` để mô phỏng các mốc học. Cài jsdom bằng `npm install --no-save --package-lock=false jsdom@16.7.0` rồi chạy `node tests/preview-dom.cjs` để kiểm tra thao tác trên HTML. Kiểm tra này chưa xác nhận bố cục, mic và thao tác chạm trên thiết bị thật.
