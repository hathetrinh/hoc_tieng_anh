# V8 · Dữ liệu phản hồi

Việc 23, cập nhật ngày 27/12/2026. **Trạng thái: đã chốt ba quyết định ở cuối. V8 đã hiển thị theo dạng dữ liệu này.** Đối chiếu bằng mã nguồn và câu trả lời model giả. Bộ chuyển đổi cho Nano đã chạy trong bản thử riêng với model thật (mục **Bản thử Nano**).

## Kết luận

- **Kiểm tra câu** nối được với cả gia sư trên Mac và Nano qua một bộ chuyển đổi. V8 đã nhận danh sách chỗ sửa.
- **Gợi ý cách nói** từ tiếng Việt chưa có nguồn nào hỗ trợ. Ẩn nút này khi dùng model. Bản demo vẫn dùng câu mẫu.

## Các nguồn hiện có

| | Gia sư trên Mac | Nano |
|---|---|---|
| Mã | [server.py](../../../src/tutor/server.py), [skills.py](../../../src/tutor/skills.py) | [wire.py](../../../scripts/nano/wire.py), [thiết kế](../../superpowers/specs/2026-12-26-daylish-nano-design.md) |
| Tình trạng | Chạy được trên Mac có Ollama | Đang làm, chưa có trang chạy trên điện thoại |
| Câu hỏi | Chỉ “What did you do yesterday?” | Nhiều câu hỏi, gửi kèm mốc thời gian |
| Đầu vào | Văn bản thuần, 1–500 ký tự, tối đa 2000 byte | Câu hỏi, mốc thời gian, câu trả lời |
| Trả lời đúng câu hỏi | `past` | `fit` |
| Nhãn khác | `time`, `unrelated`, `unsure`, `language` | `time`, `unrelated`, `unsure`. Lọc ngôn ngữ nằm ở trang |
| Vị trí chỗ sửa | Có trong `edits` | Trang tự tính bằng `src/nano/grade.js` theo thiết kế |

Cả hai trả về cả câu đã sửa. Nhóm lỗi `kind` chỉ là nhãn chính của câu, không phải của từng chỗ sửa.

## Phản hồi thật khác bản mẫu ở đâu

Ví dụ với “yesterday i go to park and eat a ice cream”, câu sửa là “Yesterday I went to the park and ate an ice cream.” Bộ chấm trả về năm chỗ sửa.

| Trước | Sau | Tên | Điểm cần lưu ý |
|---|---|---|---|
| yesterday | Yesterday | Viết hoa | Không phải lỗi động từ |
| i go | I went | Cách diễn đạt | Hai từ, và mất lời giải thích về thì |
| (trống) | the | Mạo từ | Chỉ thêm từ, không có gì để bôi trong câu gốc |
| eat a | ate an | Cách diễn đạt | Hai lỗi gộp làm một |
| (trống) | . | Dấu câu | Lỗi nhỏ, không nên chiếm chỗ của lỗi thì |

V8 trước đây chỉ nhận một từ `before` và tìm từ đó trong câu. Giờ V8 dùng vị trí nên hiển thị được các dòng trên và không nhầm khi một từ lặp lại. Các chỗ gộp vẫn mang tên “Cách diễn đạt” cho tới khi bộ chấm tách chúng.

## Dạng dữ liệu V8 dùng

Bộ chuyển đổi của từng nguồn trả về cùng một dạng.

~~~json
{
  "kind": "repair",
  "answer": "Yesterday I went to work.",
  "edits": [
    {
      "start": 12, "end": 14,
      "before": "go", "after": "went",
      "title": "Thì quá khứ",
      "reason": "Câu hỏi nhắc đến hôm qua. Dùng dạng quá khứ của động từ để kể việc đã xảy ra."
    }
  ]
}
~~~

- `start` và `end` là vị trí trong câu người học viết, theo cách đếm của `selectionStart`. Python đếm theo điểm mã Unicode nên phải đổi. Ví dụ trong “I went 😀 to park”, chỗ thêm `the` ở vị trí 12 của Python là 13 trong JavaScript.
- `start` bằng `end` nghĩa là thêm từ. Đặt con trỏ vào đó thay vì bôi chữ.
- `after` rỗng nghĩa là bỏ từ.
- `edits` xếp theo thứ tự trong câu và không chồng nhau. V8 báo lỗi và cho **Thử lại** nếu `before` không khớp câu gốc.
- `hint` là tùy chọn, dùng khi câu chỉ có một chỗ sửa. Không để lộ đáp án trong đó.
- Không dùng `topic` cho phản hồi từ model. Câu hỏi viết tiếp do trang tự chọn, model không cần trả về.

### Đổi nhãn sang màn hình

| Điều kiện từ nguồn | `kind` trong V8 | Người học thấy |
|---|---|---|
| `past` hoặc `fit`, không có chỗ sửa | `correct` | “Gia sư chưa phát hiện lỗi”. Không khẳng định câu đúng tuyệt đối |
| `past` hoặc `fit`, có chỗ sửa | `repair` | Gợi ý trước, đáp án khi bấm **Xem đáp án** |
| `time` | `time` mới | Nhắc mốc thời gian của câu hỏi. Nếu có chỗ sửa thì hiện như gợi ý phụ |
| `unrelated` | `unrelated` mới | Nhắc lại câu hỏi, giữ bài viết |
| `unsure` | `unsure` mới | Nói rõ gia sư chưa chắc, không hiện là đúng |
| `language` | `vietnamese` | Mời viết bằng tiếng Anh, bỏ nút gợi ý khi nguồn không hỗ trợ. Nhãn này cũng gồm ngôn ngữ khác và câu Anh bị nhận nhầm |
| Dữ liệu thiếu hoặc sai dạng | lỗi | Giữ bài và cho **Thử lại** |

`time` khác nhau giữa hai nguồn. Mac có thể đổi thì trong câu sửa, Nano chỉ sửa ngữ pháp và giữ nguyên thì. Vì vậy màn hình `time` không gọi câu sửa là đáp án.

### Nhiều chỗ sửa

1. Chỉ khác viết hoa hoặc dấu câu cuối thì hiện một dòng nhắc nhẹ, vẫn cho **Viết tiếp**.
2. Các chỗ còn lại hiện theo thứ tự trong câu. **Tự sửa** đưa tới chỗ đầu tiên.
3. Gợi ý lần đầu chỉ hiện tên lỗi và vị trí, ví dụ “Mạo từ · trước park”. Lý do có thể chứa đáp án, như “Dùng the khi…”, nên để sau **Xem đáp án**.
4. Khi người học đang sửa, các chỗ còn lại vẫn hiện và dời theo chữ vừa gõ. Sửa xong thì gửi lại cả câu. Không tự gửi khi đang gõ.

### Lỗi kết nối với gia sư trên Mac

| Mã | Cách xử lý |
|---|---|
| 400 | Báo câu quá dài hoặc trống, giữ bài |
| 403 | Mời mở lại đường dẫn đầy đủ từ Mac |
| 429, 503 hoặc mất mạng | Giữ bài, cho **Thử lại**, không tự gửi lại |

Token nằm sau dấu `#` trong đường dẫn do server in ra. Không nhúng vào trang tĩnh hoặc ghi vào kho mã. Trang GitHub Pages dùng HTTPS nên không gọi được server HTTP trên Mac trong mạng nhà. V8 dùng Mac phải do chính server phục vụ, còn Nano chạy được từ trang tĩnh.

## Việc trong mã

- Xong: [workspace.js](../../../src/tutor/demo/workspace.js) dùng `edits`, có ba trạng thái mới, câu mẫu cùng dạng.
- Xong: [grade.js](../../../src/nano/grade.js) đổi câu trả lời của Nano sang `edits` và [tutor.js](../../../src/nano/tutor.js) chạy model trong trang.
- Bộ chấm: tách “i go → I went” thành viết hoa và thì, “eat a → ate an” thành thì và mạo từ. Thêm `ate`, `went` khi đứng trong cụm vào phần nhận biết thì. Nếu không tách, người học chỉ thấy “Cách diễn đạt”.
- Kiểm thử: dùng chung một tệp ca mẫu cho Python và Node, gồm từ lặp, chỉ thêm từ, biểu tượng cảm xúc, `time` có và không có chỗ sửa.

## Bản thử Nano

~~~sh
python3 scripts/build_tutor_demo.py --v8 --voice --nano ĐƯỜNG_DẪN/q4.gguf
python3 -m http.server 8790 --bind 127.0.0.1 --directory dist/daylish-nano
~~~

Mở http://127.0.0.1:8790, vào **Viết câu** và bấm **Tải gia sư**. Thay model bằng cách dựng lại với file khác. Trang không gọi ra ngoài, trình duyệt giữ model cho lần sau.

- Thử ngày 27/12/2026 trên MacBook M2 Pro, Chrome, một luồng CPU, khi máy đang train: 49/50 câu lấy đều từ `test2.jsonl` cho kết quả giống Ollama, trung vị 1,0 giây, chậm nhất 1,5 giây.
- Python và JavaScript dùng chung [ca kiểm thử](../../../tests/nano/edits.json). Đối chiếu thêm 2.726 cặp câu, không có khác biệt ngoài cách hiển thị từ đổi chỗ.
- Nano lần 3 chưa đạt ngưỡng phát hành, mới sửa đúng 60/120 câu có lỗi. Không đưa lên trang chính ở mức này.
- [three.js](../../../src/nano/three.js) là luồng “Ba câu về tôi”: mỗi ngày một câu về việc đã qua, một câu về thói quen và một câu về ngày mai, chỉ lấy câu hỏi thuộc nhóm đã huấn luyện. Lượt đang viết nằm trong `sessionStorage`. Câu kế hoạch chỉ vào `localStorage` (`daylish.v8.plan.<hồ sơ>`) khi người học bấm **Nhớ đến mai**, không đồng bộ, và bị xóa khi kể xong hoặc ở lần mở đầu tiên sau ngày hôm sau.
- Ngày 27/12/2026, Nano 4 (q4 và q8) đúng 35/35 câu trong [three.jsonl](../../../tests/nano/three.jsonl). Các câu này ngắn, lỗi phổ biến và dễ hơn bộ 300 câu, nên không thay cho mốc 84%.
- Trang gửi câu hỏi và mốc thời gian trong `nanoQuestion`, mặc định là “What did you do yesterday?”, kể cả khi viết tiếp. Lời giải thích đổi theo mốc thời gian, vì phần so sánh dùng chung với Python chỉ viết cho câu hỏi về hôm qua.
- Safari cần bản wllama dự phòng. Thêm `--compat ĐƯỜNG_DẪN/wllama-compat.wasm` khi dựng. Đã thử bằng Chrome giả lập, chưa thử trên Safari thật.

- [mistakes.js](../../../src/nano/mistakes.js) là “Sổ lỗi của tôi”. Mỗi lần kiểm tra câu, trang cộng số lần theo loại lỗi vào `localStorage` (`daylish.v8.mistakes.<hồ sơ>`), không ghi câu, không đồng bộ. Kiểm tra lại cùng một câu không cộng thêm. Loại lỗi gặp 3 lần thì từ hôm sau trang chủ Góc tự học mời luyện 4 câu soạn sẵn trong [drills.json](../../../assets/tutor/drills.json), không dùng model để ra đề. Các loại chung như Chọn từ, Thiếu từ chỉ được đếm, chưa có bài luyện.
- [report.js](../../../src/nano/report.js) thêm nút **Nano chấm sai?** dưới nhận xét của Nano. Người học xem, sửa rồi tự chép ghi chú gồm câu hỏi, câu của mình và câu trả lời của Nano. Trang không gửi hay lưu ghi chú. Câu thật gom được chỉ dùng làm đề thi, không đem đi train.

### Nano trong Góc tự học

Từ ngày 28/12/2026, theo quyết định của chủ dự án, Nano nằm trong Góc tự học (`self-study.html`) và được ghi là bản thử. Địa chỉ cũ `/nano/` tự chuyển sang trang này. Workflow Pages tải model từ bản phát hành `nano-test-3`, kiểm tra theo [model.sha256](../../../src/nano/model.sha256), đặt trong thư mục `nano/` rồi dựng trang. Bản đóng gói không có biến `NANO_MODEL` thì Góc tự học chỉ có câu mẫu. `self-study-sw.js` chỉ giữ trang Góc tự học để dùng khi mất mạng, không giữ khóa học. Đây là Nano 9, train hai chặng, đạt 81,3% (195/240) trên một bộ câu mới. Bản trước, Nano 7, đạt 76,3% trên cùng bộ đó. Con số 82,5% của Nano 7 là trên một bộ khác, dễ hơn. Nano 9 vẫn dưới ngưỡng phát hành 84%. Trên three.jsonl, Nano 9 đúng 35/35. Trang thay tên người, địa danh và món ăn Việt bằng tên quen thuộc trước khi hỏi model, rồi đặt lại tên của người học.

Để đổi model: tạo bản phát hành mới, sửa mã SHA-256 và tên bản phát hành trong `pages.yml`. Giấy phép và nguồn dữ liệu nằm ở [licenses.txt](../../../src/nano/licenses.txt).

## Quyết định đã chốt ngày 27/12/2026

1. **Nối Nano trước,** vì chạy được từ trang tĩnh và trên điện thoại. Mac dùng làm mốc so sánh.
2. **Chưa làm gợi ý cách nói từ tiếng Việt.** Model 360M chủ yếu biết tiếng Anh và thiết kế Nano không gồm dịch.
3. **Tách chỗ sửa gộp** ở phần so sánh câu dùng chung cho cả hai nguồn, không bắt model trả về từng chỗ.
