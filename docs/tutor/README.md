# Daylish · Nhật ký gia sư và từ điển Anh–Việt

**Mốc 26/12/2026.** Mục tiêu là giúp người Việt luyện giao tiếp tiếng Anh trên điện thoại, hiểu vì sao câu cần sửa và tra từ ngay trong bài học. Bản thử chạy trên Mac M2 32 GB qua Wi-Fi. Điện thoại dùng trình duyệt, còn Mac thực hiện suy luận. Ứng dụng chạy hoàn toàn trên điện thoại vẫn là hướng phát triển.

## Đọc tiếp từ đâu

| Nội dung | Tài liệu |
|---|---|
| Kế hoạch V8 | [Từ ý muốn nói đến câu tự viết được](daylish-v8-plan.md) |
| Đo chất lượng gia sư, cách chấm và lệnh chạy lại | [Báo cáo thử nghiệm](../tutor-evaluation.md) · [336 kết quả](2026-12-26/scores.csv) |
| Dữ liệu kiểm thử | [24 câu chỉnh prompt](2026-12-26/dev.txt) · [32 câu đánh giá riêng](2026-12-26/holdout.txt) · [64 câu thử thêm](2026-12-26/stress.txt) |
| Cấu hình tại mốc này | [Ba prompt chấm câu](2026-12-26/prompts.json) · [Hai prompt từ điển và cấu trúc JSON](2026-12-26/dictionary-prompts.json) |
| Từ điển | [Bản lưu 45 mục, 75 nghĩa](2026-12-26/words.json) · [Dữ liệu đang dùng](../../assets/tutor/words.json) |
| Trải nghiệm trên Chrome ở chiều rộng điện thoại | [Phản hồi câu](2026-12-26/mobile.png) · [Tra từ light](2026-12-26/dictionary.png) |
| Mã nguồn | [Trang học](../../src/tutor/index.html) · [Server](../../src/tutor/server.py) · [Chấm câu](../../src/tutor/skills.py) · [Từ điển](../../src/tutor/dictionary.py) |
| Quy trình | [Cài đặt và chạy](../../README.md) · [Tinh chỉnh prompt](../../skills/daylish-tutor/SKILL.md) · [Chương trình đánh giá](../../scripts/eval_tutor.py) |

## Các quyết định và lý do

1. **Thử trên Mac trước.** Đã cân nhắc API đám mây như DeepInfra, máy chủ GPU và chạy trực tiếp trên điện thoại. Chọn Ollama trên máy sẵn có để thử nghiệm cục bộ. Chưa có kết quả đo trên thiết bị di động thật. Các ước tính chi phí API, RAM điện thoại và số người dùng đồng thời chỉ dùng để lập kế hoạch.
2. **Giữ hai bản để so sánh.** Qwen3 0.6B ở cổng 8766 và Qwen3 4B ở 8765. Ollama từng báo lần lượt 810 MB và 2,9 GB khi nạp model với cửa sổ 4.096 token. Đây là số liệu từng model, chưa tính toàn bộ ứng dụng. Các lần thử ban đầu cho tốc độ khác nhau do độ dài phản hồi và trạng thái nạp model. Xem cột Giây trong CSV khi so sánh các ca tương đương.
3. **Tránh học thuộc câu thử.** Bản đầu dùng regex và đáp án riêng cho một số câu do người học nhập. Vì vậy, 13 bài kiểm thử đạt lúc đó không chứng minh model chấm đúng câu mới. Đã chuyển các mẫu này sang bộ đánh giá. Mọi câu qua bước nhận diện tiếng Anh đều đi qua model. Ứng dụng vẫn có quy tắc chuẩn hóa, lọc đề xuất và giải thích thay đổi bằng tiếng Việt.
4. **Đo riêng ngữ cảnh và câu sửa.** Bài A2 hỏi “What did you do yesterday?”. Một câu có thể đúng ngữ pháp nhưng trả lời sai thời điểm. Prompt có ví dụ đạt điểm cao nhất trên nhóm phát triển của cả hai model. Trên 96 câu còn lại, 0.6B đạt 72/96 và 4B đạt 81/96 theo cả hai tiêu chí. Kết quả gồm ảnh hưởng của bộ nhận diện ngôn ngữ macOS. Chưa chấm độ chính xác của lời giải thích hoặc nghĩa từ bằng bộ 120 câu này.
5. **Ưu tiên nội dung đã biên soạn.** Danh mục ban đầu có 24 mục, sau đó tăng lên 40 mục, rồi tách từ loại thành 62 nghĩa. Bản hiện tại có 45 mục và 75 nghĩa. Từ ngoài danh mục dùng AI có nhãn nguồn. Không dùng câu trả lời của AI làm dữ liệu chuẩn tự động.

## Phản hồi người học cần nhận

Trang nhắc lại nguyên văn câu nhập, đánh dấu phần cần xem lại bằng màu đỏ và phần gợi ý bằng xanh. Các thẻ bên dưới nêu vị trí, cách sửa và lý do. Nút **Viết lại câu** cho phép tự thử lại. Các ví dụ dưới đây là tiêu chí khi đánh giá thủ công, không bảo đảm model luôn trả đúng.

| Câu thử | Điều cần kiểm tra |
|---|---|
| yesterday i go not to schools | Viết hoa, dùng did not go, giải thích go to school nếu ý là đi học. Giữ số nhiều khi người học thực sự ghé nhiều trường. |
| tôi đang hát · I đang hát | Báo sai ngôn ngữ. Cẩn thận với tên riêng trong “I live in Hà Nội.” |
| i am learning english | Giải thích thì hiện tại tiếp diễn và mốc hôm qua. “I studied English yesterday.” là một phương án. |
| I yesterday went to hotel. | Vị trí tự nhiên của yesterday và lựa chọn a hotel hoặc the hotel. |
| I yesterday went to hotels. | Giữ số nhiều. Có thể gợi ý some hotels hoặc several hotels. Không bắt buộc thêm mạo từ trước mọi danh từ số nhiều. |
| i do some drunk yesteday | Sửa yesterday. Phân biệt “I had a few drinks” với “I got drunk” để tránh đoán sai ý. |
| I was reading a book. · I did not play football. | Chấp nhận quá khứ tiếp diễn và giữ phủ định. |
| My name is Sam. · I will travel next week. | Phân biệt câu lạc đề với câu sai mốc thời gian. Đây vẫn là nhóm dễ bị bỏ sót. |

## Từ điển và lỗi trên bản nhẹ

Chạm từ trong câu hỏi, câu gốc hoặc gợi ý để tra kèm ngữ cảnh. Ô tìm kiếm nhận từ hoặc cụm từ tiếng Anh tối đa 60 ký tự. Mỗi nghĩa có từ loại, nghĩa tiếng Việt, định nghĩa tiếng Anh, ví dụ, bản dịch và từ đồng nghĩa, trái nghĩa khi phù hợp. Ví dụ, **light** có thể là ánh sáng, nhẹ hoặc thắp lửa. Các nghĩa có quan hệ từ vựng khác nhau. **Book** và **drunk** có một số quy tắc sắp thứ tự nghĩa theo câu. Chưa phân giải tự động mọi từ đa nghĩa.

Nút nghe dùng giọng tiếng Anh của trình duyệt nếu có. Nút lưu ghi từ vào localStorage theo trình duyệt, địa chỉ và cổng. Đổi phiên truy cập trên cùng địa chỉ và cổng vẫn giữ danh sách nếu dữ liệu trình duyệt còn nguyên. Hai cổng không tự đồng bộ.

**Sự cố “Chưa có mục từ đủ thông tin”.** Tái hiện với big và love. API trả HTTP 200 nhưng không có nghĩa vượt qua bộ kiểm tra. Các lần thử trước còn cho thấy model có thể trả nghĩa quá rộng cho apple hoặc nhầm peach với loại quả khác. Bộ lọc kiểm tra hình thức chỉ loại được một phần các lỗi này.

| Trường hợp | Xử lý hiện tại |
|---|---|
| Có trong danh mục | Đọc JSON trực tiếp, có IPA. Không gọi Ollama. |
| Ngoài danh mục | Model đang chọn thử tạo tối đa ba nghĩa. Kiểm tra trường bắt buộc, từ loại, nghĩa và định nghĩa không trùng nhau, ví dụ chứa đúng từ. |
| 0.6B trả rỗng, thiếu thông tin hoặc dữ liệu không đọc được | Thử lại một lần với 4B trên cùng Mac, dùng prompt rút gọn cho một nghĩa. Hiện tên model thực sự trả kết quả. Cần tải cả hai model. |
| Không có nghĩa hợp lệ sau khi thử lại | Báo chưa xác minh được nghĩa. Lỗi kết nối Ollama được xử lý riêng. |
| Chấm câu ở bản nhẹ | Vẫn dùng 0.6B. Bước dự phòng chỉ áp dụng khi tra từ. |

Sau khi sửa, Chrome nhận được big → lớn và love → yêu qua 4B. Với love, nhãn danh từ đi cùng bản dịch “yêu” chưa thật khớp, nên vẫn phải rà nghĩa và từ loại. Bản nhẹ có thể dùng thêm bộ nhớ khi gọi 4B. Không dùng lượt tra có dự phòng để kết luận về hiệu năng riêng của model 0.6B.

## Vận hành và kiểm chứng

Dùng Python 3.11+ trên macOS và Ollama. Chạy từ thư mục dự án. Chỉ mở HTTP trên Wi-Fi tin cậy. Không ghi khóa truy cập hoặc liên kết có khóa vào tài liệu.

```sh
ollama pull qwen3:0.6b
ollama pull qwen3:4b
TEST_OLLAMA=1 python3 tests/test_tutor.py
python3 -m unittest discover -s tests -p test_dictionary.py
```

[10 kiểm thử gia sư](../../tests/test_tutor.py) và [6 kiểm thử từ điển](../../tests/test_dictionary.py) đã đạt trong các lần chạy sau sửa lỗi. Chrome ở chiều rộng 375 px đã kiểm tra chấm câu, tra từ trong câu, lưu từ qua tải lại trang và hiển thị nhiều nghĩa. Đây là kiểm thử chức năng. Chưa xác nhận chất lượng âm thanh trên điện thoại thật.

Hai dịch vụ nền của phiên thử dùng nhãn `local.daylish.tutor` và `local.daylish.lite`. Kiểm tra bằng `launchctl list local.daylish.tutor`, `launchctl list local.daylish.lite` và `ollama ps`. Không khởi chạy thêm server trên cổng đã dùng. Nếu cần dừng phiên nền, chạy `launchctl remove local.daylish.tutor` hoặc `launchctl remove local.daylish.lite`. Khởi chạy lại theo README và mở URL đầy đủ in ra trên Mac. Khóa thay đổi sau mỗi lần khởi động.

Tại lần kiểm tra CPU cao, benchmark đã kết thúc, hai server Python ở 0% CPU và FFmpeg của dự án video khác đang dùng gần 10 nhân. Đây là kết quả tại thời điểm kiểm tra. Nếu tái diễn, kiểm tra lại tiến trình đang chạy trước khi xử lý.

## Việc còn mở

- Ưu tiên cơ sở dữ liệu Anh–Việt có nguồn và giấy phép phù hợp. Xem xét SQLite cho tra cứu offline, tách nghĩa chuẩn khỏi nội dung AI. Xây bộ đánh giá riêng về từ loại, nghĩa, ngữ cảnh, ví dụ và quan hệ từ vựng.
- Mục tiêu đề xuất cho gia sư là đạt đồng thời hai tiêu chí trên ít nhất 90% câu của tập mới. Bổ sung đánh giá thủ công lời giải thích, câu lạc đề, sai thì, lỗi chính tả và câu mơ hồ. Không đưa đáp án thử vào mã xử lý.
- Có thể thử Qwen3 1.7B, LanguageTool và spaCy. Chưa triển khai các lựa chọn này. Mở rộng bài học sang các dạng câu hỏi khác sau khi có tiêu chí đánh giá.
- Hướng mobile từng thảo luận gồm Flutter, llama.cpp, Whisper hoặc whisper.cpp, Kokoro qua ONNX, SQLite và FSRS. Có thể tạo trước nội dung trên Mac, tải theo chủ đề và đo độ trễ, RAM, pin trên thiết bị thật. Cần thay bước nhận diện ngôn ngữ phụ thuộc macOS. Chưa có ứng dụng native, chấm phát âm từng âm, đồng bộ từ đã lưu hoặc ôn tập FSRS trong bản thử.
