# T02 — Tiến độ và lịch sử

## Dùng trên thiết bị

Trong **Tiến độ → Lịch sử luyện tập**, xem 20 lượt mỗi trang, mới nhất trước. Chọn **Cũ hơn** hoặc **Mới hơn** để chuyển trang. Có thể lọc riêng Đúng, Sai, Bỏ qua hoặc Chưa chấm. Thay đổi bộ lọc đưa bạn về trang đầu. Bộ lọc không ảnh hưởng đến tệp xuất hay phạm vi xóa. **Tải bản sao** lưu toàn bộ lịch sử cùng lịch ôn, lựa chọn học, điểm cao và sổ lỗi. Lịch sử luyện tập không lưu lời đáp hoặc âm thanh. Time Machine giữ riêng bài viết và bản thu khi bạn chủ động chọn lưu. **Xóa toàn bộ tiến độ** có bước xác nhận và xóa cả bản cũ trong trình duyệt. Tệp đã tải xuống vẫn do người dùng quản lý.

Khi chuyển máy hoặc đổi từ file sang HTTPS, hãy tải bản sao trước và nhập ở địa chỉ mới. Nhập thành công sẽ thay thế tiến độ hiện tại. Trước khi nhập nên tải một bản dự phòng.

## Chuyển đổi và khôi phục

1. Khi mở lần đầu, đọc bản lưu trong IndexedDB `daylish-progress`, kho `profiles`, khóa `current`. Chỉ khi chưa có bản này mới đọc localStorage `daylish2` hoặc `daylish1`. Nếu môi trường không cung cấp IndexedDB, dùng `daylish2`. Nếu còn bản tạm `daylish-unsaved` do trang bị tải lại hoặc đóng trước khi lưu xong, áp dụng lại bản đó, trừ khi thẻ khác đã lưu bản mới hơn.
2. Chuyển mã số cũ sang mã câu, giữ nguyên cấp, ngày ôn, ngày hoạt động, điểm cao và lỗi thử thách. Trường cũ thiếu được bổ sung từ mặc định. Không suy diễn lịch sử cũ. Bản sao v1 vẫn nhập được.
3. Ghi bản v2 trong một giao dịch. Kiểm tra số phiên bản lưu để từ chối ghi đè từ tab cũ. Khi có cảnh báo, tải bản sao từ tab cần giữ rồi đóng các tab khác và tải lại. Lỗi mở IndexedDB không tự chuyển sang một hồ sơ trống.
4. Khi còn dữ liệu `daylish1` hợp lệ, **Tải bản trước chuyển đổi** xuất dữ liệu đó ở định dạng v2 để có thể nhập lại. Nếu bản lưu hỏng, màn hình khôi phục cho phép chọn bản sao. Không xóa dữ liệu trang trước khi sao lưu.

## Quy ước mã

| Phạm vi | Mã và phiên bản | Liên kết âm thanh |
|---|---|---|
| 28 câu cơ bản | [Danh mục](../assets/lessons/) chứa mã mục tiêu và biến thể, ví dụ `greet.morning`, cùng `version`. Giữ nguyên `slot` khi đổi vị trí dòng. | Với slot k, đáp án kok-k, lời dẫn kok-(28+k), nghĩa vi-k. |
| Làm quen | [Nội dung](../assets/lessons/meet.json) dùng `meet.exchange-names` và biến thể welcome hoặc partner. | meet-{biến thể}-{cue, sample, followUp} |
| Thử thách | [Ngân hàng](../assets/lessons/missions/) dùng challenge.m0–m11, challenge.d56–d79, challenge.r0–r11, phiên bản 1. Giữ các khóa số và thứ tự lượt trong từng hội thoại. | Lượt mN bắt đầu ở kok-(56+2N). Chính tả dN dùng kok-N. |

Một lượt có mã riêng, thời gian mili giây, mã nội dung, phiên bản, dạng đầu vào, cách trả lời, hỗ trợ, độ mới, nguồn chấm và kết quả. Đúng, sai, bỏ qua và chưa chấm là bốn kết quả riêng. Khi mở mẫu T01, ứng dụng chỉ ghi một lượt tự luyện chưa chấm. Không suy ra người học đã nói. Trường `fresh` lưu trạng thái trước khi giới thiệu đề. Bản sao v2 bổ sung `seen` để giữ các đề đã mở kể cả khi chưa trả lời và `parts` cho kết quả từng ý. Hai trường này là tùy chọn để đọc được bản sao cũ. Không thể khôi phục những lần chỉ mở đề trước T03 nếu chưa có lịch sử. Lời thoại chung giữa phần học và bài làm quen, cũng như hội thoại và chính tả cùng lượt, được tính chung khi xác định đề mới.

Chọn đúng chỉ chứng minh nhận ra đáp án. Phần viết tách lượt có hỗ trợ, tự nhớ và dùng được trong tình huống mới. Mốc còn nhớ dùng ngưỡng thử nghiệm 24 giờ giữa hai lượt viết đúng cùng nội dung, phiên bản và đầu vào. Lượt mới cần độc lập. Tự nói hoặc ghi âm chưa xác nhận khả năng nói.

Hiện mỗi lần lưu ghi lại toàn bộ hồ sơ. Theo dõi dung lượng và thời gian ghi khi lịch sử dài. Các tab không tự hợp nhất. Chống ghi đè theo phiên bản chỉ áp dụng cho IndexedDB.

## Vị trí bài Hôm nay

Bản sao v2 có thể chứa trường `today` với bài đang chọn, thời lượng, lượt tiếp theo, chế độ, trạng thái đã xem mẫu và kết quả phân loại lần thử đầu. Bản sao cũ thiếu trường này vẫn mở được. Mốc viết độc lập có thể là câu đúng hoặc sai, miễn là tự thử trên câu mới và chấm được. Nếu đã xem mẫu hoặc gặp đề, lượt đó chỉ phục vụ luyện tập. Tự nói cần người nghe xác nhận, còn câu viết ngoài bộ quy tắc cần được đối chiếu. Không tự nâng hai loại kết quả này thành mốc đã chấm.

## Gợi ý ôn tập

Bản sao v2 có thể chứa ngày xem gợi ý (`hints`) và ngày người học chọn hoãn (`deferred`), theo mã câu. Mỗi lượt có thể thêm mã lỗi `issue` và cờ bắt nhịp `warmup`. Chỉ lưu mã lỗi, không lưu tên hoặc câu trả lời thô.

[Quy tắc ôn](../src/teacher.js) dùng ngày địa phương. Một lần sửa đúng ngay trong ngày vẫn giữ gợi ý cho hôm sau. Đáp đúng độc lập vào ngày sau sẽ gỡ gợi ý lỗi tương ứng. Tiêu chí “còn nhớ sau 24 giờ” vẫn đo theo thời gian thực. Lượt bắt nhịp được ghi trong lịch sử riêng với lịch ôn thẻ.

## Time Machine

Mở **Tiến độ → Mở Time Machine** và chọn **Bài viết** hoặc **Bản thu**. Hai kỹ năng có lịch riêng. Ngày tạo bài được lưu đầu tiên là ngày 1. Ứng dụng hiển thị số ngày thực tế theo lịch địa phương. Từ ngày 7, 30, 60 và 90, bạn sẽ gặp câu hỏi khác về cùng nhiệm vụ giới thiệu mình và hỏi tên. Các mốc hiện dùng câu hỏi viết, không đo nghe hiểu.

1. Bấm tạo lượt. Bạn có thể dùng tên giả. Chọn xem mẫu sẽ đánh dấu bài có hỗ trợ. Đóng mà không lưu sẽ bỏ bản nháp, nhưng ứng dụng vẫn nhớ đã hiển thị đề.
2. Với bài viết, bộ chấm đối chiếu hai ý và cho biết phần còn thiếu. Với giọng nói, thu tối đa 12 giây rồi nghe lại. Có thể để trống đánh giá, tự đánh giá hoặc ghi nhận nhận xét của người nghe trực tiếp. Ứng dụng không tự xác thực danh tính hoặc tự chấm phát âm.
3. Chọn **Lưu bài viết** hoặc **Lưu bản thu** nếu đồng ý giữ nội dung trên thiết bị. Cấp quyền mic không đồng nghĩa với lưu. Các bài bình thường ngoài Time Machine vẫn không tự lưu lời đáp hoặc âm thanh.
4. Chọn **Lượt sau** rồi chọn **Lượt trước**. Mỗi lựa chọn hiển thị ngày học, giờ, số thứ tự, mức hỗ trợ và dấu đã gặp đề. Danh sách lượt trước chỉ hiện các bài sớm hơn lượt sau. Có thể đặt bài ngày 7 cạnh ngày 30 để xem lại. Kết luận thay đổi từ đầu vẫn cần mốc ngày 1. Nếu thiếu mốc, đã mở mẫu, dùng lại đề hoặc chỉ tự đánh giá, hệ thống giới hạn kết luận. Nếu đã đạt từ đầu, giữ kết quả đó làm mốc. Các đề được thiết kế cùng cấu trúc nhưng chưa được kiểm định độ khó với người học.
5. **Xóa bài này** xóa riêng một bài sau xác nhận. Xóa bài không xóa dấu đã gặp đề. **Xóa toàn bộ tiến độ** xóa cả bài riêng và lịch sử. Người dùng chung trình duyệt có thể xem các bài đã lưu.

IndexedDB `daylish-progress` phiên bản 2 bổ sung kho `memories`, tách khỏi `profiles`. Bản sao JSON không chứa kho này. Nhập tiến độ không xóa hay phục hồi bài riêng. Ứng dụng giữ dấu đề Time Machine đã gặp trên thiết bị khi nhập bản sao cũ. Xóa dữ liệu trình duyệt hoặc mất thiết bị có thể làm mất toàn bộ bản thu và bài viết. Nếu IndexedDB không khả dụng, Time Machine báo lỗi và không lưu sang localStorage.

## Tài khoản và đồng bộ

Tính năng này đang tắt cho đến khi [cấu hình](account.md) được điền. Hồ sơ khách giữ nguyên cơ sở dữ liệu `daylish-progress`. Mỗi tài khoản có cơ sở dữ liệu riêng `daylish-progress-<mã>`, gồm cả bài Time Machine. Khóa localStorage `daylish-account` cho biết hồ sơ đang mở, nên ứng dụng vẫn mở đúng hồ sơ khi mất mạng.

Bản v2 có thêm hai trường tùy chọn ở cấp ngoài cùng. `stamps` ghi thời điểm đổi cài đặt, bài Hôm nay, chơi lại truyện và hoãn ôn. `resetAt` ghi lần xóa toàn bộ gần nhất của tài khoản. Tệp tải về không chứa `resetAt`, và bản gửi lên cloud không chứa dấu đề `memory.*`.

Khi hai bản khác nhau, `mergeProgress` trong [merge.js](../src/merge.js) gộp theo [bảng quy tắc](superpowers/specs/2026-12-26-google-login-sync-design.md#quy-tắc-gộp). Hồ sơ tài khoản gộp ở mỗi lần ghi, nên nhiều tab không ghi đè nhau. Hồ sơ khách vẫn từ chối ghi khi tab khác đã thay đổi.

Khi đã đăng nhập, **Nhập bản sao** thêm dữ liệu vào tài khoản thay vì thay thế. Thao tác này và việc nhận tiến độ khách cần có mạng, để biết tài khoản đã từng bị xóa ở máy khác hay chưa.

Nếu không đọc được hồ sơ tài khoản trên máy, trang khôi phục cho phép tải lại bản trên tài khoản, nhập tệp sao lưu hoặc đăng xuất. Tải lại chỉ thay bản tiến độ bị lỗi, giữ nguyên bài Time Machine. Khi xóa khỏi máy thất bại, tài khoản vẫn được chọn để người học thử xóa lại.

## Kiểm thử

- `node tests/merge.cjs`, `node tests/profiles.cjs`, `node tests/sync.cjs` và `node tests/account.cjs` mô phỏng gộp, hồ sơ, đồng bộ và giao diện tài khoản.

- `node tests/time-machine.cjs` mô phỏng nâng cấp dữ liệu, lưu và xóa từng bài, tải lại, từ chối mic, ngày 1 và 7, đề lặp lại và đánh giá từ nguồn khác nhau.

- `node tests/teacher.cjs` mô phỏng ngày hôm sau, chuyển lộ trình, hoãn và hoàn tác, từ tối sang sáng, nghỉ một tuần, bài bắt nhịp và giữ nguyên độ khó.

- `node tests/progress.cjs` mô phỏng giao dịch, đảo thứ tự 28 câu, tải lại, nhập v1, dữ liệu thiếu hoặc lỗi, xung đột giữa tab, lỗi ghi, xem và xóa.
- `node tests/flow.cjs` kiểm tra luồng cũ và trường hợp sai rồi thoát.
- `node tests/smoke.cjs` dùng Playwright và Chrome để kiểm tra giao diện, hai hồ sơ độc lập, tải tệp, khôi phục và xóa. Cần chạy riêng trên trình duyệt thật để xác nhận IndexedDB.

## Chuỗi ngày học và XP

Mỗi ngày trong lịch học được 10 XP, kể cả những ngày đã lưu trước bản cập nhật. Học thêm trong ngày hoặc chuyển lộ trình vẫn giữ nguyên điểm. Chuỗi tính từ hôm nay nếu đã học, hoặc từ hôm qua nếu hôm nay chưa học. Một ngày trống trọn vẹn sẽ ngắt chuỗi. Ngày trùng và ngày tương lai được bỏ qua.

Ứng dụng tính lại từ trường `dates` theo lịch địa phương khi hiển thị. Khôi phục bản sao cũng khôi phục chuỗi và điểm tương ứng. XP phản ánh số ngày hoạt động, không tham gia chấm kỹ năng hoặc điều chỉnh lịch ôn.

## Tạm dừng bài làm quen

Trong **Hôm nay**, chọn **Tạm dừng** khi đang viết, tự nói hoặc đối chiếu với mẫu. Khi có lời đáp đang viết, nút tạm dừng, dấu × và phím Escape đều cho phép hủy thao tác để tiếp tục viết. Đóng hộp thoại xóa tên và bản nháp trong biểu mẫu. Tải lại trang cũng bỏ bản nháp và bản thu tạm.

Màn hình Hôm nay ghi bước đang dở. Có thể đổi thời lượng rồi bấm **Tiếp tục**. Quay lại bước đối chiếu không ghi thêm lượt. Đề đã hiện vẫn tính là đã gặp. Kiểm tra thông báo lỗi lưu trữ trước khi rời trang.
