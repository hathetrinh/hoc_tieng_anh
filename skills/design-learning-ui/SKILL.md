---
name: design-learning-ui
description: Thiết kế, triển khai hoặc review giao diện web học tập, từ điển và công cụ tra cứu. Dùng khi cần cải thiện bố cục, phong cách, giảm cuộn và thao tác chuột, làm rõ focus, thiết kế phím tắt, giảm tải nhận thức hoặc giữ mạch tập trung và cảm xúc khi người học chuyển tác vụ, gặp lỗi hay nhận phản hồi.
---

# Thiết kế giao diện học tập

Xác định việc người học lặp lại nhiều nhất và cách họ quay về sau một thao tác phụ. Dùng vòng thao tác đó để chọn bố cục. Với Daylish hoặc khi cần mẫu cụ thể, đọc [mẫu Daylish](references/daylish.md).

## Giữ mạch học

Khi thiết kế luồng mới hoặc đánh giá trải nghiệm, xem [cách tìm và kiểm tra điểm gián đoạn](references/learning-flow.md). Với thay đổi nhỏ, áp dụng phần liên quan ngay tại bước đang sửa.

- Mô tả điều người học đang cố làm trước, trong và sau thao tác phụ. Ghi riêng hành vi quan sát được và giả thuyết về cảm xúc. Ưu tiên sửa mất bài, mất vị trí và ngõ cụt trước khi thêm hiệu ứng.
- Cho thấy đủ thông tin để người học làm bước kế tiếp. Đặt hướng dẫn ngắn ngay nơi cần dùng. Cho mở thêm lý do, ngoại lệ hoặc ví dụ khi cần. Giữ đường quay lại và thông tin cần thiết để sửa lỗi luôn dễ thấy.
- Phản hồi tại nơi vừa thao tác. Khi sửa bài, chỉ ra điểm cụ thể, giải thích ngắn và cho thử lại bằng lời của người học. Khi hoàn thành, cho chọn tiếp tục, xem lại hoặc dừng. Tránh tự chuyển bài khi họ còn đang đọc.
- Dùng chuyển động để chỉ ra thay đổi hoặc vị trí mới. Cho thao tác tiếp ngay, tôn trọng `prefers-reduced-motion` và giữ tín hiệu tĩnh tương đương. Tiết chế hiệu ứng lặp lại ở thao tác thường xuyên.

## Chọn hướng dẫn theo vấn đề

- Khi người học thử sai nhiều lần hoặc kết thúc bài, đọc [Phản hồi và mạch cảm xúc](references/emotional-continuity.md). Điều chỉnh gợi ý theo lần thử, giữ phần đã đúng và cho người học nhận ra điều mình vừa làm được.
- Khi nhiều nút, phím tắt hoặc màn hình cùng thay đổi dữ liệu, đọc [Tương tác nhất quán](references/interaction-consistency.md). Đối chiếu kết quả giữa các cách thao tác, làm rõ bộ lọc đang áp dụng và giữ vị trí điều khiển ổn định khi nội dung đổi.
- Khi thêm phím tắt, thêm hành động mới hoặc thiết kế màn hình dùng hằng ngày, đọc [Ưu tiên bàn phím](references/keyboard-first.md). Lập danh sách lệnh chung trước khi chọn phím.
- Khi review toàn bộ, dùng cả ba tài liệu trên và [Kịch bản kiểm tra UX](references/ux-audit.md). Đo số bước tới hành động chính và đường thoát, kể cả khi đã có phím tắt. Với review riêng lẻ, chọn ca sát thay đổi.

## Bắt đầu từ thao tác

- Kiểm tra giao diện đang chạy, quy ước dự án và phím tắt hiện có. Phân biệt bản demo và mã nguồn ứng dụng. Khi người dùng đang duyệt demo offline, giữ dữ liệu mẫu cục bộ, tránh gọi model, tải font ngoài hoặc khởi động backend. Ghi rõ tính năng mô phỏng.
- Đặt nội dung cần đối chiếu cạnh nhau khi đủ rộng. Ví dụ, để câu viết và nhận xét cùng xuất hiện. Khi có nhiều kết quả, cho chuyển mục tại chỗ và giữ vị trí ô tìm kiếm. Tránh đẩy nội dung cần đọc xuống dưới vì banner hay các nhãn lặp.
- Trên màn hình hẹp, ưu tiên thao tác chính và kết quả đang chọn. Giữ nút cảm ứng cho mọi thao tác bàn phím. Cho nội dung dài xuống dòng và cuộn tự nhiên khi cần. Tránh cắt chữ hoặc thu nhỏ chữ để ép vừa màn hình.
- Thiết kế cả chiều đi và về. Giữ bản nháp, vị trí đang học và lựa chọn còn hợp lệ. Khi không có dữ liệu, đưa ra hành động phù hợp như quay lại tất cả hoặc xóa bộ lọc. Nếu có yêu cầu bất đồng bộ, xử lý lỗi, chờ và kết quả về sai thứ tự.

## Phân cấp thị giác

Xác định điểm nhìn đầu tiên, thông tin phụ và hành động tiếp theo. Dùng cỡ chữ, độ đậm và khoảng cách để phân cấp trước khi thêm màu. Dùng chung biến CSS cho màu, khoảng cách, bo góc và trạng thái. Ưu tiên phong cách sản phẩm hiện có. Khi chỉnh nhiều vòng, hợp nhất quy tắc trùng và kiểm tra độ ưu tiên CSS.

Phân biệt rõ ba trạng thái có thể xuất hiện đồng thời.

- **Đang chọn** cho biết nội dung nào đang hiển thị. Dùng nền hoặc gạch chân kèm nét đậm và trạng thái ngữ nghĩa phù hợp.
- **Đang nhận phím** cho biết lần gõ tiếp theo tác động ở đâu. Dùng viền rõ trên cả nền sáng và tối, kể cả khi focus được chuyển bằng mã. Nếu có nhiều vùng, làm nổi bật phím dùng được trong vùng hiện tại.
- **Di chuột** chỉ là phản hồi tạm thời. Khi rời chuột, vẫn nhận ra lựa chọn và focus.

## Điều hướng và kiểm tra

Dùng phần tử HTML gốc, nhãn truy cập được và thứ tự Tab theo luồng. Khi mở hộp thoại, chuyển focus đến thao tác đầu tiên. Khi đóng, trả về nơi mở. Khi dựng lại danh sách, giữ focus ở phần tử tương ứng hoặc đích hợp lý nếu mục vừa bị xóa. Tôn trọng bộ gõ tiếng Việt, thao tác sửa văn bản và phím hệ thống. Hiển thị phím tắt theo nền tảng, gần chức năng liên quan.

Chạy thử luồng chính chỉ bằng bàn phím rồi bằng chuột hoặc mô phỏng cảm ứng. Kiểm tra cả trạng thái trống, dữ liệu dài, quay lại và mở lại. Quan sát phần tử thực sự nhận focus sau mỗi lần chuyển. Xem ảnh chụp ở kích thước laptop và điện thoại để phát hiện chữ chìm, viền bị cắt, vùng tràn và khoảng trắng thừa. Nếu có tự động hóa, kiểm tra hành vi và kích thước thực, tránh chỉ kiểm tra chuỗi HTML. Sửa lỗi quan sát được và chạy lại phần liên quan.

Khi review, mô tả từng phát hiện theo bước tái hiện, trở ngại, thay đổi nhỏ nhất có ích và cách kiểm chứng. Nêu rõ đâu là rủi ro dự đoán nếu chưa có dữ liệu từ người học.

Sau mỗi lần review, xem có bài học nào áp dụng được cho nhiều màn hình hoặc sản phẩm. Nếu có, đề xuất bổ sung theo tiêu chí trong [Kịch bản kiểm tra UX](references/ux-audit.md#sau-review). Chỉ sửa skill khi được yêu cầu.

Bàn giao đúng phạm vi yêu cầu. Nêu bản đã chỉnh, cách xem, phím quan trọng và giới hạn chưa kiểm chứng.
