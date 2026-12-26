# Review tầm nhìn Daylish qua ba góc nhìn

Đối chiếu [tầm nhìn](tam-nhin-daylish.md), [lộ trình](daylish.md) và mã hiện tại. Đây là đánh giá thiết kế và luồng xử lý. Các dự đoán về hành vi người học cần được kiểm chứng bằng quan sát thực tế.

**Quyết định đề xuất** — Giữ một nhiệm vụ chính mỗi ngày, lịch ôn và mục “Tôi đã làm được”. Trước khi mở thêm phòng luyện, hãy thử trọn một tuần với một mục tiêu nhỏ. Người học nghe được câu hỏi tên và tự giới thiệu bằng tên mình chọn khi cách hỏi thay đổi.

Lý do chọn bài này là Daylish đã có lời thoại, mẫu câu và chức năng nhập vai. Chỉ qua hai câu cũng thấy rõ ba việc khác nhau mà sản phẩm cần phân biệt. Người học có thể nhận ra mẫu, tự tạo lời đáp hoặc dùng lời đáp đúng lúc. Mỗi việc cần bằng chứng riêng.

## 1. Người học — Tôi có làm được việc của mình không?

### Lần đầu mở ứng dụng

Phần 1 bao quát nhiều người, phần 5 có bảy mức thời gian, phần 7 đề xuất đánh giá sáu mặt. Nếu đưa tất cả vào lần đầu, người chỉ có ba phút có thể hết giờ trước khi được thử. Đề xuất thử trước với người Việt đã đọc hiểu câu đơn giản nhưng còn ngập ngừng khi nghe hỏi. Người mới hoàn toàn vẫn cần đường vào qua mẫu có hướng dẫn.

- Hiện ngay “Trong 3 phút, thử chào đồng nghiệp mới và giới thiệu tên bạn”. Cho nghe câu hỏi và chọn “Tự thử” hoặc “Nghe mẫu trước”.
- Dùng lần tự thử đầu làm mốc nếu chưa lộ mẫu. Người chọn nghe mẫu vẫn học tiếp bình thường. Ghi “chưa có mốc độc lập” cho đến khi có bài phù hợp.
- Khi không tiện nói, cho gõ hoặc chọn. Cuối buổi ghi đúng hoạt động đã làm. Hẹn thử nói khi thuận tiện, không buộc bật mic để đi tiếp.

### Khi trả lời khác mẫu

Trong bài giới thiệu, người học thấy “Tên tôi là Anna” rồi gõ “I'm Anna”. Bộ chấm chỉ so với “My name is Anna” sau chuẩn hóa (`app.js:513–547`). Thông báo “Chưa khớp mẫu câu” chính xác về kỹ thuật nhưng chưa giúp họ biết câu mình viết có dùng được không.

Tách rõ hai yêu cầu trên màn hình. Với “Nhớ lại đúng mẫu”, chỉ ra phần cần luyện “Thử dùng My name is …”. Với “Giới thiệu mình”, cho dùng tên giả và chấp nhận nhiều cách đáp. Không yêu cầu khai tên thật. Nếu ứng dụng chưa đánh giá được một câu, cho đối chiếu và tự nhận xét.

### Khi quay lại

Sau khi xem gợi ý, nhập đúng sẽ mở lại cùng câu mà không giải thích (`app.js:530–551`). Thêm lời dẫn “Giờ thử lại một lần khi đã ẩn mẫu”. Cuối buổi có thể ghi “Bạn đã giới thiệu tên sau khi xem mẫu. Ngày mai thử nghe câu hỏi mới và tự đáp.”

Khi nghỉ một tuần, ưu tiên một câu quen và một lần tự thử. Nếu vừa đổi sang Công việc, giải thích vì sao còn câu Du lịch đến hạn và cho hoãn. Hiện `due()` lấy thẻ của mọi lộ trình và `quick()` ưu tiên thẻ cũ nhất (`app.js:195–199,312–319`). Giữ lịch chung hữu ích cho câu dùng ở nhiều nơi, nhưng người học cần hiểu lựa chọn đó.

**Kiểm chứng** — Để người học tự mở bài, dừng sau một câu, quay lại và giải thích mình đã làm được gì. Nếu người chỉ chọn đáp án nghĩ ứng dụng đã xác nhận khả năng nói, cần sửa cách trình bày kết quả.

## 2. Người dạy — Bài tập có đo đúng mục tiêu không?

Phần 5 yêu cầu cuối chặng “Tự giới thiệu và hỏi lại người đối diện”. Hai mẫu hiện có dạy nói tên và quê hương (`app.js:11–18`). Cần bổ sung lượt chủ động hỏi lại trước khi xác nhận cả chặng. Cũng cần làm rõ “hỏi lại” nghĩa là hỏi tên đối phương hay yêu cầu họ nhắc lại. Dưới đây chọn nghĩa thứ nhất.

| Thời điểm | Nhiệm vụ | Kết luận được phép ghi |
|---|---|---|
| Trước mẫu | Nghe “What's your name?” rồi tự đáp | Mốc ban đầu theo cách trả lời, nếu có |
| Trong bài | Chọn câu phù hợp giữa các câu đều liên quan đến giới thiệu | Nhận ra lời đáp |
| Sau khi ẩn mẫu | Tự viết hoặc nói tên, rồi hỏi tên người kia | Tạo được lời đáp theo từng phương thức và mức hỗ trợ |
| Hôm sau | Nghe lại câu cũ trước khi hiện chữ | Nhớ sau một ngày nếu tự đáp đúng |
| Sau 7 ngày | Trong buổi gặp nhóm mới, nghe “Hi, I'm Jo. And you?” rồi đáp | Vận dụng vào lời dẫn mới nếu hiểu và đáp phù hợp |

Trong bài sau 7 ngày, Jo đã tự giới thiệu. Hỏi lại tên Jo sẽ thiếu tự nhiên. Để kiểm tra riêng khả năng hỏi tên, thêm một lượt với người chưa xưng tên. Đây là lý do cần duyệt cả hội thoại trước khi dùng một câu làm tiêu chí chấm.

### Hướng dẫn chấm cho người soạn bài

- “I'm Minh” và “My name's Minh” đều đạt ý giới thiệu tên. “Minh” có thể đủ trong hội thoại ngắn. Nếu mục tiêu là tạo câu đầy đủ, ghi riêng tiêu chí ấy.
- “I from Hanoi” khi được hỏi tên vừa lệch ý vừa thiếu động từ. Sửa ý trước bằng cách hướng người học nghe từ *name*. Khi luyện quê quán mới tập trung vào *I'm from …*.
- Người học nghe lại âm thanh, xem chữ và xem đáp án cần được ghi riêng. Xem chữ làm thay đổi điều có thể kết luận về nghe. Đã xem đáp án thì lượt đó thuộc phần luyện.
- Với lời nói, người nghe đánh giá xem có hiểu tên và ý định hỏi hay không. Tự nghe lại được ghi là tự đánh giá. Chỉ bật mic hoặc lưu bản ghi chưa đủ xác nhận độ rõ.

### Chất lượng bài và phép đo

Hiện đáp án nhiễu được lấy theo vị trí cộng 1 và 5 (`app.js:515–517`). Có thể loại một câu khác chủ đề mà chưa hiểu câu hỏi. Người soạn nên ghi lỗi mà từng đáp án nhiễu muốn phát hiện, chẳng hạn nhầm tên với nơi ở. Loại câu có hai đáp án hợp lý nếu giao diện chỉ cho chọn một.

Giữ riêng các đề kiểm tra chưa xuất hiện ở cả lộ trình, luyện tập và khám phá. Ghép cặp đề theo ý định, độ dài, tốc độ, từ mới và mức hỗ trợ. “And you?” đòi hỏi suy ra ý từ ngữ cảnh nên phù hợp để thử vận dụng, chưa đủ tương đương để kết luận phản xạ nhanh hơn. Nếu muốn so tốc độ, dùng hai câu hỏi trực tiếp tương đương và cùng cách trả lời.

Tạm hoãn ngưỡng tăng độ khó ở phần 8. Với hai mẫu, chỉ một câu đã làm kết quả đổi 50 điểm phần trăm. Khi chưa đủ dữ liệu, đề xuất bước nhỏ theo lỗi quan sát được và cho người học đổi bài.

## 3. Người code — Dữ liệu hiện có trả lời được câu hỏi nào?

| Ưu tiên | Phát hiện | Thay đổi nhỏ nhất có thể kiểm tra |
|---|---|---|
| P0 | `app.js:552–558` lưu mức và hạn ôn khi trả lời đúng. Lượt sai rồi thoát không đi qua đoạn lưu này. | Ghi kết quả từng lần thử trước khi chuyển màn hình. Giữ lịch ôn hiện tại độc lập với kết luận về năng lực. |
| P0 | `app.js:305–307,367–375,516` dùng chỉ số mảng cho tiến độ, âm thanh và lựa chọn. Thêm bài có thể làm lệch liên kết. | Cấp mã ổn định cho mục tiêu, câu và biến thể. Lập bảng ánh xạ 28 câu cũ trước khi sắp xếp lại. |
| P0 | `challenges.js:221–243` tránh trùng một số câu trong cùng đề, chưa kiểm tra các lần đã gặp trước đó. | Đánh dấu đã tiếp xúc ngay khi hiện hoặc phát đề. Khi hết đề mới, ghi “luyện lại”. |
| P1 | `app.js:132–149` dùng bộ nhớ trình duyệt. Không có định danh xuyên thiết bị để đếm người duy nhất toàn sản phẩm. | Báo cáo cục bộ theo hồ sơ. Thử nghiệm nhóm nhỏ bằng mã tự nguyện, công bố rõ đơn vị đếm. |
| P1 | Phần 10 muốn cá nhân hóa, phần 5 muốn lưu giọng nói. | Mặc định chỉ lưu kết quả cần thiết. Tách quyền dùng mic khỏi lựa chọn giữ bản ghi. Cho xem và xóa dữ liệu đã lưu. |

Một lượt thử tối thiểu cần có mã lượt, mục tiêu, biến thể, phiên bản nội dung, thời điểm, kiểu đầu vào, cách trả lời, hỗ trợ đã dùng, trạng thái mới/cũ trước lượt, kết quả và nguồn đánh giá. Tách “chưa đánh giá”, “bỏ qua” và “sai”. Không cần lưu tên người học, câu trả lời thô hay âm thanh để tính lịch ôn.

**Kiểm thử hồi quy cần thêm trước khi mở rộng**

1. Đổi thứ tự bài sau chuyển đổi dữ liệu vẫn phát đúng lời dẫn, giữ đúng ngày ôn. Chạy chuyển đổi lần hai không tạo thẻ trùng.
2. Sai rồi thoát, tải lại vẫn có bằng chứng lần sai. Xem đáp án rồi nhập đúng chỉ tính là luyện có hỗ trợ.
3. Chọn đúng hoặc gõ đúng không mở thành tích nói. Từ chối mic vẫn hoàn tất phần viết.
4. Đề đã nghe ở Khám phá không còn là đề mới trong bài đánh giá. Tải lại màn hình kết quả không cộng thêm thành tích.
5. Hai lộ trình dùng chung một mục tiêu chỉ ghi nhận lần đạt đầu tiên cho mục tiêu đó.

## 4. Quyết định chung cho vòng thử đầu

**Chỉnh cách đọc chỉ số chính ở phần 12.** Người đã biết giới thiệu tên trước khi vào Daylish vẫn có thể vượt qua một đề chưa gặp. Gọi kết quả này là “lần đầu ghi nhận”. Để báo cáo “mới làm được”, cần mốc ban đầu chưa đạt và lần sau đạt độc lập trên đề mới tương đương, cùng kỹ năng và tiêu chí. Kết quả này cho thấy thay đổi quan sát được, chưa xác định nguyên nhân.

Trong nhóm thử, báo ba số cùng nhau. Có bao nhiêu người ban đầu chưa đạt, bao nhiêu người trong nhóm đó quay lại kiểm tra, bao nhiêu người đạt độc lập. Ví dụ giả định, 10 người chưa đạt, 6 người quay lại và 4 người đạt. Báo cả 4/6 ở nhóm được kiểm tra lại và 4/10 đã xác nhận trong nhóm ban đầu. Bốn người vắng mặt chưa có kết quả. Tách tự đánh giá khỏi kết quả có người nghe xác nhận.

**Thứ tự làm đề xuất**

1. Người dạy soạn một mục tiêu, các cách đáp hợp lệ, lỗi cần phản hồi và hai đề tương đương. Dành riêng một tình huống khác để thử vận dụng.
2. Người code bảo toàn tiến độ cũ, ghi lượt thử và tách kết quả theo phương thức. Người học được biết lý do thử lại và có thể bỏ qua mic.
3. Quan sát buổi đầu, hôm sau và ngày thứ bảy. Nếu chọn đúng nhiều nhưng tự đáp ít, thử giảm dần gợi ý. Nếu tự đáp được câu cũ nhưng vướng câu mới, kiểm tra độ khó của đề và bổ sung biến thể khi luyện. Nếu ít người quay lại, tìm nguyên nhân trước khi kết luận về chất lượng dạy.
4. Khi đã phân biệt được ba trường hợp trên, lặp lại với mục tiêu khác như gọi đồ uống. Sau đó mới quyết định có cần mở rộng phòng luyện, trò chơi hay cá nhân hóa tự động.

Giữ tầm nhìn dài hạn ở cả 15 phần. Trong lần chỉnh tài liệu tiếp theo, ưu tiên ghi rõ nhóm thử ở phần 1, bằng chứng được chấp nhận ở phần 7, mẫu số ở phần 12 và điều kiện hoàn thành vòng thử ở phần 13.
