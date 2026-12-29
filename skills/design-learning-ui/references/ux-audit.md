# Kịch bản kiểm tra UX

Chọn một nhiệm vụ cụ thể và xác định lúc nào người dùng thật sự hoàn tất. Với mỗi ca, ghi trạng thái đầu, thao tác, kết quả quan sát, tác động và điều kiện đạt. Đánh dấu ca chưa thử hoặc không áp dụng. Dùng hồ sơ thử riêng khi thao tác có thể thay đổi dữ liệu.

| Ca | Thao tác | Dấu hiệu cần kiểm tra |
|---|---|---|
| Làm đúng | Hoàn tất ngay lần đầu | Tiến độ cập nhật một lần, bước tiếp theo dễ tìm |
| Làm sai | Nhập một đáp án gần đúng | Hướng dẫn sát lỗi và giữ phần đúng |
| Sai lặp lại | Thử cùng lỗi, lỗi mới rồi sửa đúng | Gợi ý đổi theo câu mới và biến mất khi đã sửa |
| Bị gián đoạn | Mở công cụ phụ khi đang viết hoặc chờ kết quả | Nội dung cũ không ghi đè bản mới |
| Quay lại | Đóng bằng nút và Esc, gõ tiếp một ký tự | Đúng vùng, vị trí, lựa chọn và bộ lọc |
| Trạng thái trống | Xóa mục cuối rồi thử bộ lọc không khớp trên danh sách có dữ liệu | Phân biệt hai tình huống và thoát được bằng một hành động rõ ràng |
| Hoàn thành | Đi tới bước cuối, dừng, xem lại và thử lại | Có thể giữ kết quả và chủ động bắt đầu lượt mới |
| Chỉ bàn phím | Đi từ đầu tới cuối, gồm nhánh sửa, bỏ qua và kết thúc | Đếm thao tác thật, kiểm tra phím tắt có thể tìm thấy và focus không bị che |
| Phiên dài | Lặp nhiều lượt với dữ liệu thay đổi | Theo dõi gợi ý lặp, bước thừa tích lũy và trạng thái cũ. Hỏi người học trước khi kết luận về mệt mỏi |

## Đo hiệu quả bàn phím

Chốt cùng điểm bắt đầu và đích khi so sánh hai phiên bản. Ghi riêng số lần Tab, tổ hợp phím và lần phải dùng chuột. Thử cả khi chưa biết phím tắt. Nếu phải đi qua từng từ của câu để đến nút kết thúc, thử sắp lại thứ tự điều khiển hoặc thêm đường tắt dễ thấy. Giữ khả năng tra từng từ bằng bàn phím. Tránh ngưỡng số phím cố định cho mọi tác vụ.

Ưu tiên lỗi mất dữ liệu hoặc chặn hoàn thành, sau đó đến lỗi gây hiểu nhầm và thao tác thừa lặp lại. Khi báo cáo, phân biệt số đo thật, rủi ro dự đoán và giới hạn của bản mô phỏng.

## Sau review

Đối chiếu phát hiện với quy tắc đã có. Nếu đã được bao phủ, bổ sung ca hồi quy ở dự án khi thuộc phạm vi công việc. Nếu có nguyên tắc mới, ghi một đề xuất ngắn gồm bằng chứng, điều kiện áp dụng, nguyên tắc và phép thử có thể xác nhận. Giữ nhãn nút, tổ hợp phím và số đo riêng của sản phẩm trong tài liệu dự án.

Ví dụ, việc một nút bị đẩy xuống khi phát âm thanh gợi ý kiểm tra độ ổn định của điều khiển khi trạng thái thay đổi. Thử thêm với thông báo lưu hoặc lỗi để xác định phạm vi. Không cần tạo một quy tắc riêng cho mỗi nút.
