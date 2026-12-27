# Daylish Nano · Thiết kế

Ngày 26/12/2026. Trạng thái: chờ duyệt.

## Mục đích

Người học mở Daylish trên điện thoại, viết một câu tiếng Anh và nhận câu sửa kèm lời giải thích tiếng Việt, không cần bật Mac và không gửi bài viết đi đâu. Sau lần tải đầu, tính năng này dùng được khi mất mạng.

Hiện nay gia sư ([server.py](../../../src/tutor/server.py)) cần Mac chạy Ollama trên cùng Wi-Fi, và chỉ có câu hỏi "What did you do yesterday?".

### Mục tiêu

- Một model khoảng 360 triệu tham số, tệp tải tối đa 390 MB, chỉ để chấm và sửa câu tiếng Anh trình độ A1–B1.
- Chạy trong trình duyệt điện thoại, từ trang GitHub Pages hiện có.
- Từ điển Anh–Việt dùng tệp dữ liệu soạn trước, không để model nano tự nghĩ ra nghĩa.
- Chấm được nhiều câu hỏi, không chỉ câu về hôm qua.

### Không làm trong bản này

- Trò chuyện tự do, chấm phát âm, chấm bài viết nhiều câu.
- Ứng dụng iOS/Android riêng.
- Ghi kết quả của Nano vào tiến độ học hoặc đồng bộ. Câu trả lời không được lưu.

### Coi là thất bại

- Sửa sai những câu vốn đã đúng. Với người học, lỗi này hại hơn bỏ sót lỗi.
- Tự bịa ý người học không viết.
- Làm chậm hoặc hỏng trang Daylish đối với người không dùng Nano.

## Các cách đã cân nhắc

| Cách | Đánh đổi |
|---|---|
| Thầy Qwen3 4B dạy trò 0.6B | Có sẵn cả hai, nhưng trò học luôn lỗi của thầy. 4B chỉ đạt cả câu và ngữ cảnh 84,4% trên bộ 96 câu cũ |
| Chỉ sửa prompt và thêm luật | Nhanh, nhưng mỗi câu hỏi mới phải chỉnh lại và vẫn cần Mac |
| **Thầy lớn + lỗi tạo bằng luật → trò 360M** | Tốn công làm dữ liệu, đổi lại đáp án đáng tin hơn và model đủ nhỏ để thử trên điện thoại |

Người dùng đã chọn: model cỡ 360M và chạy thẳng trên điện thoại, không cần Mac. Các quyết định còn lại trong tài liệu là đề xuất.

## Kiến trúc

```
Điện thoại
  nano.html
   ├─ lọc ngôn ngữ (luật JS)
   ├─ model nano trong Web Worker ──► câu sửa + ngữ cảnh + nhóm lỗi
   ├─ bộ lọc an toàn, so sánh từng từ, mẫu giải thích tiếng Việt
   └─ từ điển (JSON soạn trước)

Mac (chỉ khi làm model)
  soạn câu → tạo lỗi → lọc → train → chấm điểm → xuất GGUF
```

### Model

- **Trò:** SmolLM2-360M-Instruct, giấy phép Apache 2.0, chủ yếu biết tiếng Anh. Điều này chấp nhận được vì mọi lời giải thích tiếng Việt đều lấy từ mẫu.
- **Thầy:** Qwen3 14B qua Ollama, chạy trên Mac 32 GB. Tải khoảng 9 GB.
- **Đầu vào:** câu hỏi, mốc thời gian mong đợi và câu của người học.
- **Đầu ra:** một dòng `ngữ cảnh|nhóm lỗi|câu sửa`. Ngắn hơn JSON nên sinh nhanh hơn trên điện thoại. Dòng sai định dạng được coi là `unsure`.
- **Ngữ cảnh:** `fit` (trả lời đúng câu hỏi), `time` (sai mốc thời gian), `unrelated` (lạc đề), `unsure` (chưa rõ ý). `fit` thay cho `past` để dùng được với nhiều câu hỏi.
- **Câu sửa theo ngữ cảnh:** `fit` thì sửa lỗi. `time` thì chỉ sửa ngữ pháp, không đổi thì của câu, và trang gợi ý mốc thời gian cần dùng. Ví dụ với câu hỏi về hôm qua, "I go to work." được giữ nguyên kèm gợi ý, vì đổi thành "I went to work." là đoán ý người học. `unrelated` và `unsure` giữ nguyên câu.
- **Nhóm lỗi:** giữ danh sách `REASONS` trong [skills.py](../../../src/tutor/skills.py).

### Chạy trên điện thoại

- Dùng [wllama](https://github.com/ngxson/wllama), bản llama.cpp cho trình duyệt, đọc trực tiếp GGUF. Thư viện được chép vào `assets/vendor/`, không tải từ CDN.
- Trang riêng `nano.html`, không nạp gì thêm vào `index.html`. Người học tự bấm **Tải gia sư (khoảng 390 MB)**. Trang nhắc nên dùng Wi-Fi, có tiến độ tải và nút xóa model.
- Tệp model đặt ở GitHub Releases, không commit vào git vì git trên GitHub giới hạn 100 MB mỗi tệp. Khi deploy, workflow tải model từ bản Release đã ghim, kiểm tra SHA-256, cắt thành các phần nhỏ và đưa vào gói Pages. Trang tải các phần từ cùng địa chỉ với app.
- GitHub Pages giới hạn 1 GB mỗi trang và băng thông mềm 100 GB mỗi tháng, tức khoảng 250 lượt tải model. Đường dẫn model nằm ở một hằng số để chuyển sang nơi khác khi đông người dùng.
- Safari có thể xóa dữ liệu đã lưu khi lâu không mở trang. Trang phát hiện thiếu model và mời tải lại, đồng thời hướng dẫn thêm vào Màn hình chính.
- Câu trả lời của người học không rời khỏi điện thoại. Trang nói rõ điều này.
- Service worker chỉ phục vụ `nano.html` và tài nguyên của nó để mở được khi mất mạng.
- GitHub Pages không cho đặt header COOP/COEP, nên mặc định WebAssembly chỉ chạy một luồng. Giai đoạn 0 đo xem như vậy có đủ nhanh không, hay cần service worker thêm header.

### Phần logic chuyển sang JS

Chuyển `normalize`, `safe_suggestion` và phần tìm vị trí thay đổi trong `edits` từ `skills.py` sang `src/nano/grade.js`. Ba phần này phải cho cùng kết quả ở Python và Node trên một tệp ca mẫu chung.

Lời giải thích của Nano là bộ mẫu riêng, không cần giống bản Mac. Mẫu hiện tại gắn với "hôm qua" và thiếu nhiều nhóm lỗi. Bộ mới chọn lời giải thích theo mốc thời gian của câu hỏi, và thêm "s" số nhiều, "s" ngôi thứ ba, "to be" và "will + động từ". Gia sư trên Mac không đổi.

`is_english` hiện dùng `osascript` của macOS nên không dùng được trên điện thoại. Bản JS dùng luật: chữ có dấu tiếng Việt (trừ tên riêng sau giới từ) và danh sách từ tiếng Việt không dấu thường gặp. Các ngôn ngữ khác chỉ bị chặn khi dùng chữ không phải Latin. Bộ lọc nghiêng về cho qua, để câu sai chính tả như "I played fotball." không bị chặn.

### Từ điển

- Khoảng 3.000 từ A1–B1, giữ định dạng của [words.json](../../../assets/tutor/words.json). 45 mục biên soạn sẵn được giữ nguyên.
- Nghĩa lấy từ nguồn Anh–Việt có giấy phép cho dùng lại, theo [quyết định đã ghi](../../tutor/README.md). Chưa tìm được nguồn đạt yêu cầu. Kiểm tra Wiktionary trước. Thầy chỉ viết định nghĩa dễ hiểu và ví dụ. Từ nào không có nguồn thì thầy soạn nghĩa, gắn nhãn AI và chỉ phát hành sau khi có người duyệt.
- Mục mới được kiểm tra bằng `validate_senses`, không áp dụng cho 45 mục cũ vì chúng dùng nhãn từ loại chi tiết hơn. Phiên âm lấy từ CMUdict, không để model đoán.
- Mục do AI soạn có nhãn. Kiểm tra tay 100 mục ngẫu nhiên, nếu hơn 5 mục sai nghĩa thì soạn lại trước khi phát hành.
- Từ không có trong tệp hiện "Chưa có trong từ điển".

## Dữ liệu

Khoảng 30 câu hỏi A1–B1, chia đều cho quá khứ, thói quen, hiện tại, tương lai và ý kiến. Tổng khoảng 8.000 cặp:

| Loại | Tỷ lệ | Nguồn đáp án |
|---|---:|---|
| Câu đúng, giữ nguyên | 35% | Thầy viết, qua bộ lọc |
| Câu có 1–3 lỗi | 45% | Luật làm sai câu đúng, đáp án là câu gốc |
| Sai mốc thời gian, lạc đề, mơ hồ | 20% | Thầy viết theo nhãn, sau đó chấm lại độc lập. Bỏ câu không khớp nhãn |

Lỗi tạo theo các lỗi người Việt hay mắc: thiếu hoặc thừa mạo từ, không chia thì, `didn't went`, thiếu "s" số nhiều và ngôi thứ ba, thiếu "to be", sai giới từ, sai trật tự từ, lỗi chính tả. Mỗi loại có câu đúng tương phản để model không sửa quá tay.

**Bộ kiểm tra mới:** 300 câu, gồm 5 câu hỏi không xuất hiện khi train. Gồm 120 câu đúng, 120 câu có lỗi và 60 câu sai mốc thời gian, lạc đề hoặc mơ hồ. Ít nhất một nửa số câu có lỗi được viết riêng, không qua luật tạo lỗi, để đo trên lỗi giống thực tế. Nếu có câu của người học thật và họ đồng ý, ưu tiên dùng. Mỗi câu có danh sách đáp án được chấp nhận, thầy đề xuất và người dùng duyệt trước khi train. Câu sửa phải trùng một đáp án trong danh sách. Mọi câu sinh ra từ cùng một câu gốc nằm trọn trong một tập. 120 câu cũ không đem train, chỉ dùng để phát hiện thụt lùi, sau khi bỏ 10 câu ngoài tiếng Anh, đổi `past` thành `fit` và sửa đáp án nhóm `time` theo quy tắc mới.

## Train và chấm

- Train LoRA bằng MLX trong môi trường `uv` riêng, gộp trọng số, rồi chuyển sang GGUF bằng công cụ của llama.cpp.
- Chấm đúng tệp GGUF sẽ phát hành, vì nén có thể làm giảm điểm. Thử Q8 (khoảng 386 MB) và Q4. Chọn Q4 nếu điểm giảm không quá 1 điểm phần trăm.
- So trên cùng 300 câu với Qwen3 0.6B và 4B dùng prompt hiện tại, đã mở rộng cho nhiều câu hỏi.

### Điều kiện phát hành

| Tiêu chí | Ngưỡng |
|---|---|
| Đúng cả câu và ngữ cảnh | Ít nhất 84%, và không thấp hơn 4B quá 3 điểm phần trăm trên bộ mới |
| Sửa nhầm câu đúng | Không quá 5%, tức tối đa 6 trên 120 câu |
| Lời giải thích | Đọc tay 50 lời giải thích, ít nhất 45 lời đúng chỗ sai và đúng lý do |
| Thời gian phản hồi trên điện thoại thử, sau khi nạp | Trung vị không quá 5 giây |
| Độ ổn định | 20 câu liên tiếp, trang không bị tải lại |

Với 300 câu, sai số khoảng ±4 điểm phần trăm, nên cho phép chênh 3 điểm so với 4B. Ngưỡng 84% là mức tối thiểu để phát hành bản đầu. Mốc 90% trong [tài liệu đánh giá](../../tutor-evaluation.md) vẫn là mục tiêu về sau.

## Các giai đoạn

0. **Thử trên điện thoại thật.** Chạy SmolLM2-360M gốc, chưa train, trên iPhone 12 của người dùng (chip A14, RAM 4 GB), bằng Safari. Đo thời gian nạp, tốc độ và độ ổn định với Q8 và Q4. Đây là bản thử bỏ đi.
1. **Dữ liệu và bộ kiểm tra.** Người dùng duyệt 300 câu.
2. **Train và chấm.** Dừng lại báo kết quả.
3. **Trang Nano.** Logic JS, model và chế độ mất mạng.
4. **Từ điển 3.000 từ.**
5. **Phát hành.** Đưa `nano.html` lên trang nhưng chưa có liên kết từ trang chính. Thêm liên kết khi người dùng đã thử và đồng ý. Tạo bản Release chứa model sau khi người dùng đồng ý.

Giai đoạn 0 làm trước vì đây là rủi ro lớn nhất. Đã có [báo cáo](https://dev.to/garciadiazjaime/running-language-models-directly-in-the-browser-2c3e) về model SmolLM2 360M vượt giới hạn bộ nhớ đệm trên iPhone khi dùng một thư viện khác. Nếu cả hai bản nén đều không chạy ổn, dừng lại và chọn giữa model 135M hoặc ứng dụng riêng. Không tự chuyển hướng.

Nếu giai đoạn 2 không đạt ngưỡng, bổ sung dữ liệu cho nhóm lỗi yếu nhất và train lại tối đa hai lần. Vẫn không đạt thì train Qwen3 0.6B trên cùng dữ liệu để biết vấn đề nằm ở cỡ model hay ở dữ liệu. Khi đã dùng lỗi trên bộ kiểm tra để chỉnh, cần bộ kiểm tra mới.

## Tích hợp vào kho mã

- Mã làm dữ liệu và train: `scripts/nano/`. Dữ liệu trung gian và trọng số được gitignore. Bộ kiểm tra và bảng điểm được commit.
- `nano.html` và các tệp chạy kèm phải có trong danh sách của `scripts/package_site.py` khi phát hành. Test Node mới thêm vào `pages.yml`.
- CI chạy Linux, nên test mới không được phụ thuộc `osascript`, Ollama hay model thật.
- Gia sư trên Mac giữ nguyên làm mốc so sánh.

## Để người làm quyết định

Cấu hình LoRA, số vòng train, cách chia tệp model, câu chữ giao diện, danh sách 30 câu hỏi (người dùng xem cùng bộ kiểm tra).

## Cần người dùng cung cấp

Phiên bản iOS trên iPhone 12, khoảng 25 GB ổ trống, và thời gian duyệt 300 câu.
