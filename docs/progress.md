# T02 — Tiến độ và lịch sử

## Dùng trên thiết bị

Trong **Tiến độ → Lịch sử luyện tập**, xem tối đa 20 lượt mới nhất. **Tải bản sao** lưu toàn bộ lịch sử cùng lịch ôn, lựa chọn học, điểm cao và sổ lỗi. Câu gõ, tên cá nhân và bản ghi mic không được ghi vào lịch sử. **Xóa toàn bộ tiến độ** có bước xác nhận và xóa cả bản cũ trong trình duyệt. Tệp đã tải xuống vẫn do người dùng quản lý.

Khi chuyển máy hoặc đổi từ file sang HTTPS, hãy tải bản sao trước và nhập ở địa chỉ mới. Nhập thành công sẽ thay thế tiến độ hiện tại. Trước khi nhập nên tải một bản dự phòng.

## Chuyển đổi và khôi phục

1. Khi mở lần đầu, đọc bản lưu trong IndexedDB `daylish-progress`, kho `profiles`, khóa `current`. Chỉ khi chưa có bản này mới đọc localStorage `daylish2` hoặc `daylish1`. Nếu môi trường không cung cấp IndexedDB, dùng `daylish2`.
2. Chuyển mã số cũ sang mã câu, giữ nguyên cấp, ngày ôn, ngày hoạt động, điểm cao và lỗi thử thách. Trường cũ thiếu được bổ sung từ mặc định. Không suy diễn lịch sử cũ. Bản sao v1 vẫn nhập được.
3. Ghi bản v2 trong một giao dịch. Kiểm tra số phiên bản lưu để từ chối ghi đè từ tab cũ. Khi có cảnh báo, tải bản sao từ tab cần giữ rồi đóng các tab khác và tải lại. Lỗi mở IndexedDB không tự chuyển sang một hồ sơ trống.
4. Khi còn dữ liệu `daylish1` hợp lệ, **Tải bản trước chuyển đổi** xuất dữ liệu đó ở định dạng v2 để có thể nhập lại. Nếu bản lưu hỏng, màn hình khôi phục cho phép chọn bản sao. Không xóa dữ liệu trang trước khi sao lưu.

## Quy ước mã

| Phạm vi | Mã và phiên bản | Liên kết âm thanh |
|---|---|---|
| 28 câu cơ bản | [Danh mục](../scenes.js) chứa mã mục tiêu và biến thể, ví dụ `greet.morning`, cùng `version`. Giữ nguyên `slot` khi đổi vị trí dòng. | Với slot k, đáp án kok-k, lời dẫn kok-(28+k), nghĩa vi-k. |
| Làm quen | [Nội dung](../assets/lessons/meet.js) dùng `meet.exchange-names` và biến thể welcome hoặc partner. | meet-{biến thể}-{cue, sample, followUp} |
| Thử thách | [Ngân hàng](../challenges.js) dùng challenge.m0–m11, challenge.d56–d79, challenge.r0–r11, phiên bản 1. Giữ các khóa số và thứ tự lượt trong từng hội thoại. | Lượt mN bắt đầu ở kok-(56+2N). Chính tả dN dùng kok-N. |

Một lượt có mã riêng, thời gian mili giây, mã nội dung, phiên bản, dạng đầu vào, cách trả lời, hỗ trợ, độ mới, nguồn chấm và kết quả. Đúng, sai, bỏ qua và chưa chấm là bốn kết quả riêng. Khi mở mẫu T01, ứng dụng chỉ ghi một lượt tự luyện chưa chấm. Không suy ra người học đã nói. Trường `fresh` lưu trạng thái trước khi giới thiệu đề. Bản sao v2 bổ sung `seen` để giữ các đề đã mở kể cả khi chưa trả lời và `parts` cho kết quả từng ý. Hai trường này là tùy chọn để đọc được bản sao cũ. Không thể khôi phục những lần chỉ mở đề trước T03 nếu chưa có lịch sử. Lời thoại chung giữa phần học và bài làm quen, cũng như hội thoại và chính tả cùng lượt, được tính chung khi xác định đề mới.

Chọn đúng chỉ chứng minh nhận ra đáp án. Phần viết tách lượt có hỗ trợ, tự nhớ và dùng được trong tình huống mới. Mốc còn nhớ dùng ngưỡng thử nghiệm 24 giờ giữa hai lượt viết đúng cùng nội dung, phiên bản và đầu vào. Lượt mới cần độc lập. Tự nói hoặc ghi âm chưa xác nhận khả năng nói.

Hiện mỗi lần lưu ghi lại toàn bộ hồ sơ. Theo dõi dung lượng và thời gian ghi khi lịch sử dài. Các tab không tự hợp nhất. Chống ghi đè theo phiên bản chỉ áp dụng cho IndexedDB.

## Vị trí bài Hôm nay

Bản sao v2 có thể chứa trường `today` với bài đang chọn, thời lượng, lượt tiếp theo, chế độ, trạng thái đã xem mẫu và kết quả phân loại lần thử đầu. Bản sao cũ thiếu trường này vẫn mở được. Mốc viết độc lập có thể là câu đúng hoặc sai, miễn là tự thử trên câu mới và chấm được. Nếu đã xem mẫu hoặc gặp đề, lượt đó chỉ phục vụ luyện tập. Tự nói cần người nghe xác nhận, còn câu viết ngoài bộ quy tắc cần được đối chiếu. Không tự nâng hai loại kết quả này thành mốc đã chấm.

## Gợi ý ôn tập

Bản sao v2 có thể chứa ngày xem gợi ý (`hints`) và ngày người học chọn hoãn (`deferred`), theo mã câu. Mỗi lượt có thể thêm mã lỗi `issue` và cờ bắt nhịp `warmup`. Chỉ lưu mã lỗi, không lưu tên hoặc câu trả lời thô.

[Quy tắc ôn](../src/teacher.js) dùng ngày địa phương. Một lần sửa đúng ngay trong ngày vẫn giữ gợi ý cho hôm sau. Đáp đúng độc lập vào ngày sau sẽ gỡ gợi ý lỗi tương ứng. Tiêu chí “còn nhớ sau 24 giờ” vẫn đo theo thời gian thực. Lượt bắt nhịp được ghi trong lịch sử riêng với lịch ôn thẻ.

## Kiểm thử

- `node tests/teacher.cjs` mô phỏng ngày hôm sau, chuyển lộ trình, hoãn và hoàn tác, từ tối sang sáng, nghỉ một tuần, bài bắt nhịp và giữ nguyên độ khó.

- `node tests/progress.cjs` mô phỏng giao dịch, đảo thứ tự 28 câu, tải lại, nhập v1, dữ liệu thiếu hoặc lỗi, xung đột giữa tab, lỗi ghi, xem và xóa.
- `node tests/flow.cjs` kiểm tra luồng cũ và trường hợp sai rồi thoát.
- `node tests/smoke.cjs` dùng Playwright và Chrome để kiểm tra giao diện, hai hồ sơ độc lập, tải tệp, khôi phục và xóa. Cần chạy riêng trên trình duyệt thật để xác nhận IndexedDB.
