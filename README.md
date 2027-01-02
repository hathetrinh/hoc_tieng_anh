# Daylish

## Ôn từ mỗi ngày trong Góc tự học

Khi có từ đến hạn, trang chủ của `self-study.html` mời ôn trước rồi mới học bài mới, kèm số từ của từng bài. Bấm **Bắt đầu ôn** (Alt+O). Mỗi lượt 10 từ, mỗi ngày tối đa 30 từ. Khi còn không quá 10 từ đến hạn, app mời học bài mới. Còn nhiều hơn thì app khuyên để bài mới sang mai, nhưng bạn vẫn học được.

Từ quay lại sau 1, 3, 7, 14, 30 rồi 60 ngày, quên thì hẹn ngày mai. Từ trong bài học lần lượt qua tự gõ, nghe và chọn nghĩa, điền từ, đặt câu, sau đó là kỹ năng yếu nhất. Từ lưu trong từ điển và từ của Khám phá bắt đầu bằng chọn nghĩa.

Trong bài học và lượt ôn, nút ← → ở góc trên hoặc phím mũi tên mở lại câu đã làm. Xem lại không đổi kết quả. Bài kiểm tra không có hai nút này.

**Luyện từ này** giữ một từ và chuyển giữa sáu kỹ năng. Lần thử đầu của mỗi kỹ năng được tính, lịch ôn không đổi. Mở từ Kho từ thì ← → chuyển sang từ khác trong danh sách đang lọc. Kiểm thử bằng `node tests/daily-review.cjs`.

## Kho từ trong Góc tự học

Trên `self-study.html`, mở **Từ điển**, chọn nghĩa rồi bấm **Lưu → Kho từ của tôi**. Từ trang chủ chọn **Kho từ của tôi** (Alt+6). Kho dùng lịch ôn của Góc tự học cho từ đã lưu, bài TOEIC và Khám phá. Lịch này độc lập với tuần đầu trên trang chính.

Dùng phím `/` để tìm trong kho và chọn bộ lọc Đến hạn, Cần luyện hoặc Nhớ chắc. Từ được nhóm theo bài, có ô chọn từng bài. Nhớ chắc cần ba lần ôn đúng cách ngày và ít nhất một lần tự gõ hoặc điền đúng. Cần luyện gồm từ đã quên và từ có lỗi trong 5 lượt gần nhất của một kỹ năng, kể cả khi luyện thêm. Phím 1–3 chọn nghĩa, R nghe từ trong bài chọn nghĩa khi con trỏ ở ngoài ô nhập. Khi kết thúc, chọn **Về kho từ** để trở lại danh sách đã lọc.

Chọn **Luyện từ này → Phát âm** để nghe mẫu (L), nghe chậm (S), thu hoặc dừng (R), nghe lại giọng mình (G). Với từ có bản thu mẫu, bấm B để nghe mẫu rồi nghe giọng bạn. Bạn có thể đọc theo mà không cấp quyền micro. Bản thu chỉ nằm trong bộ nhớ tạm và được bỏ khi rời từ. Kết quả phát âm là tự đánh giá. Luyện riêng không đổi lịch ôn.

Mỗi đáp án được lưu khi chấm, kể cả khi thoát trước khi bấm Tiếp tục. Câu tự đặt được ghi nhận khi bạn tự đánh giá. Tổng kết tách những từ nhớ ngay khỏi những từ tự sửa đúng. Mỗi lượt ôn tối đa 10 từ chính. Mở một từ để xem số lần đúng trên số lần thử cho từng kỹ năng, hoặc chọn kỹ năng để luyện riêng. Bài đặt câu do người học tự đánh giá. Không tính lượt hỏi lại cuối buổi vào thống kê kỹ năng. Bài nghe chỉ tính khi đã bấm nghe và không mở chữ. Lịch cũ không được quy đổi thành điểm kỹ năng.

Khi luyện thêm, app ưu tiên kỹ năng vừa sai, xen kẽ kỹ năng chưa thử hoặc lâu chưa luyện và tránh tự chọn cùng một kỹ năng quá hai lần liên tiếp. Nút Luyện điểm yếu ưu tiên tỷ lệ sai cao nhất trong tối đa 5 lượt gần nhất của từng kỹ năng. Khi ví dụ thiếu từ gốc, bài điền từ gợi ý chữ đầu. Trả lời sai ở lượt đến hạn sẽ hẹn ngày mai. Luyện nhanh và luyện từ sai không đổi lịch. Bài kiểm thử `node tests/self-study-memory.cjs` chạy sau khi đóng gói với Nano.

## Kiểm tra câu viết với Nano

Ở bản có Nano, chọn **Kiểm tra với Nano** dưới từng câu trong bước **Viết** của tuần học. Đọc giải thích và chọn **Dùng gợi ý** nếu câu mới giữ đúng ý. Trong **Kết quả đầu vào → Viết**, Nano chỉ nhận xét sau khi nộp, giữ nguyên bài làm và điểm. Câu được xử lý trên thiết bị. Lần đầu mở cần tải model khoảng 270 MB. Vẫn có thể học khi không mở được Nano.

Đóng gói với tệp Q4 và bản tương thích Safari có sẵn trên máy. Dùng máy chủ HTTP để trình duyệt tải được WebAssembly.

```sh
NANO_MODEL=nano-work/daylish-nano8/q4.gguf NANO_COMPAT=nano-work/wllama-compat.wasm python3 scripts/package_site.py
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist/daylish
```

Mở http://127.0.0.1:8080/. Chạy `node tests/nano-course.cjs` với Playwright và Chrome để thử giao diện bằng thư viện giả. Thêm `REAL_NANO=1` để chạy model đã đóng gói. Khi bỏ biến `NANO_MODEL`, bản đóng gói chỉ dùng câu mẫu. GitHub Pages dùng bản phát hành đã cấu hình trong workflow.

## Nói thay vì gõ (bản thử)

Trong **Góc tự học → Viết câu**, bấm **Nói thay vì gõ** để tải phần nghe một lần (35 MB), rồi bấm **Nói** và nói tối đa 30 giây. Chữ nghe được vào ô **Câu của bạn** để sửa lại, app không tự chấm. Câu cũ lấy lại bằng **Hoàn tác**. Bản thu được xử lý trên máy và không được lưu.

Phần này dùng [TinyASR](https://github.com/dkaraush/tinyasr) tiếng Anh. Không dùng nó để chấm phát âm: model có thể tự sửa lỗi, ví dụ “I sink” thành “I think”. Engine nằm trong `assets/vendor/tinyasr/`, commit và mã SHA-256 của model được ghim trong `.github/workflows/pages.yml` và `src/dictation/model.sha256`. Khi đổi bản mới, cập nhật cả engine, model và `src/dictation/licenses.txt`.

Để đóng gói trên máy, tải `models/en.tzf.gz` ở đúng commit đó rồi thêm `DICTATION_MODEL=đường-dẫn` vào lệnh đóng gói có Nano ở trên. Kiểm thử bằng `node tests/dictation.cjs`. Thêm `REAL_VOICE=bản-thu.wav` để chạy model thật.

## Lộ trình TOEIC 30 ngày trong Góc tự học (bản thử)

Mở **Góc tự học**, bấm **⌥ H** (Alt H). Người học nhập điểm gần nhất, mục tiêu, ngày thi và thời gian mỗi ngày, có thể bỏ trống. Bài kiểm tra đầu vào có 25 câu, thêm tối đa 8 câu khó ở phần làm tốt và dừng một phần sau 4 câu sai liên tiếp. Kết quả là mức riêng cho từng phần, không quy đổi ra điểm TOEIC.

**Nhớ từ** (phím 6) cho mọi từ đã học trong bài và từ đã lưu trong từ điển quay lại sau 1, 3, 7, 14, 30 và 60 ngày. Người học tự nhớ nghĩa trước rồi mới xem đáp án. Mỗi ngày xoay quanh một bài đọc, theo thứ tự: ôn câu sai, từ mới, đọc, ngữ pháp, nghe, tự gõ lại từ, đọc to, viết. Mốc đạt là 75% cho đọc, ngữ pháp và nghe, 80% cho gõ từ, làm hết phần ôn, nói và viết. Phần chưa đạt được làm lại riêng. Câu sai quay lại sau 1, 3 và 7 ngày. Ngày 7 là bài kiểm tra tuần. Hiện có nội dung ngày 1–7 cho mức 600 → 750, ngày 8–30 mới có tên bài trong `assets/tutor/plan.json`.

Máy chỉ lưu vị trí, đáp án đã chọn và mã câu sai theo hồ sơ. Câu viết và bản thu không được lưu, tiến độ chưa đồng bộ. **Xuất cho AI** tạo bản tóm tắt điểm, câu sai và câu vừa viết để chép hoặc tải về, trang không tự gửi.

Bài học nằm trong `assets/tutor/toeic/`, màn học trong `src/tutor/demo/course.js`, phần nhập điểm và ngày trong `plan.js`. Giữ nguyên `id` của câu hỏi. Sau khi sửa lời đọc, chạy `python scripts/course_voice.py` trong môi trường Kokoro để thu câu mới, rồi xóa MP3 cũ mà `tests/test_course.py` báo thừa. Kiểm tra bằng `node tests/course.cjs` và `node tests/plan.cjs` sau khi đóng gói với `NANO_MODEL`.

## Ôn theo lịch

**Hôm nay** hiện nút ôn khi có câu đến hạn. **Ôn tập** cho biết ngày ôn tiếp theo. Mỗi lượt có tối đa 5 câu chính. Từ trả lời sai được hỏi lại một lần ở cuối lượt. Lần thử lại không thay đổi lịch hoặc cấp độ.

**Ôn tập → Kho từ của tôi** mở sau khi hoàn thành một buổi trong tuần đầu. Tìm theo từ hoặc nghĩa, nghe giọng đọc của thiết bị, xem câu mẫu và luyện thêm mà không đổi lịch. Khi ôn đúng hạn, mỗi lần đúng tăng một bậc, sai giảm một bậc. Năm bước lần lượt là chọn nghĩa, nghe chọn nghĩa (có thể xem chữ), tự gõ, điền vào câu và đặt câu. Bước cuối kiểm tra từ gốc và độ dài tối thiểu, người học tự đánh giá nghĩa và ngữ pháp. Các lượt cũ giữ ngày hẹn và thống kê, bắt đầu từ bậc đầu tiên. Kiểm thử bằng `node tests/word-memory.cjs` với Chrome và Playwright.

Trả lời xong một câu có thể đóng mà không mất kết quả. **Tiến độ** tổng hợp số lượt đúng theo nhóm của bài đầu vào hiện tại và tuần học.

Câu sai trong bài đầu vào và câu nghe, đọc sai lần đầu trong buổi đã hoàn thành được đưa vào lịch ôn ngay. Từ vựng bắt đầu vào ngày hôm sau, trừ từ đã sai lúc khởi động. Các buổi cũ chưa có ngày hẹn bắt đầu ngay. Câu đúng tăng khoảng cách ôn theo các mốc 1, 3, 7, 14 và 30 ngày. Câu sai quay về mốc 1 ngày. Lịch này lưu theo hồ sơ trong trình duyệt, chưa đồng bộ hoặc đưa vào bản sao tiến độ. Chạy `node tests/spaced-review.cjs` sau khi đóng gói để kiểm tra với Chrome và Playwright.

## Kiểm tra trình độ đầu vào

Trong **Hôm nay**, chọn **Kiểm tra trình độ** để làm bài tự chọn 31 câu. Chọn đáp án bằng chuột hoặc phím 1–4. Có thể tạm dừng và tiếp tục trên cùng trình duyệt, cùng hồ sơ. Bản thu không được lưu. Khi làm lại, kết quả và câu viết trước đó sẽ được thay thế sau khi xác nhận.

App chấm 8 câu từ vựng, 8 câu ngữ pháp, 5 câu nghe và 5 câu đọc. Mức A1 (0–12), A2 (13–21) hoặc B1 trở lên (22–26) chỉ để định hướng, chưa được chuẩn hóa theo CEFR. “Chưa biết” tính là sai. Nếu chọn “Không nghe được”, app không ước lượng mức tổng thể. Ba câu viết và hai câu nói tự đánh giá không tính điểm.

Tuần học thêm câu ôn theo ngày từ nhóm có tỷ lệ đúng thấp nhất trong các nhóm đã làm đủ. Nếu đúng hết, app gợi ý mục Thử thách. Kiểm tra trên Chrome sau khi đóng gói bằng `node tests/placement.cjs` với Playwright như trong `docs/development.md`.

## Bắt đầu tuần học đầu tiên

Trong **Hôm nay**, chọn **Bắt đầu học hôm nay**. Mỗi buổi có 7 bước, từ ôn từ đến nghe, tự thu âm, đọc, viết ba câu và xem lại. Bấm **Tạm dừng** để tiếp tục lần sau trên cùng trình duyệt. Bấm **Hoàn thành buổi học** để đánh dấu ngày học và mở bài kế tiếp.

Bản thu chỉ dùng để nghe lại tại bước nói. Người học tự đối chiếu bài viết với mẫu. Bài viết và bước đang học lưu riêng theo hồ sơ trên thiết bị. Ngày học được tính vào lịch chung. Sửa nội dung tuần trong `assets/lessons-week.js`.


[Nhật ký phát triển gia sư và từ điển · 26/12/2026](docs/tutor/README.md)

Chạy `python3 scripts/build_lessons.py` với Python 3.11+ sau khi tải mã nguồn và sau mỗi lần sửa JSON. Không cần cài thư viện ngoài. Bước đóng gói tự chạy lệnh này.

Mở [index.html](index.html) bằng trình duyệt hoặc chạy `python3 -m http.server 8080 --bind 127.0.0.1` với Python 3.11+ rồi truy cập http://127.0.0.1:8080. Dùng cùng địa chỉ để giữ tiến độ.

- [Tầm nhìn Daylish và trải nghiệm người học](docs/tam-nhin-daylish.md)
- [Tình trạng toàn bộ task](docs/tasks/TINH-TRANG.md)
- [Danh sách task và tiến độ triển khai](docs/tasks/README.md)
- [Thiết kế sản phẩm và lộ trình](docs/daylish.md)
- [Kỹ thuật và kiểm thử](docs/development.md)
- [Lịch sử và khôi phục tiến độ](docs/progress.md)
- [Đăng nhập Google và đồng bộ](docs/account.md)
- [Bài làm quen và hướng dẫn đánh giá](docs/meet.md)

- [Chạy thử bảy ngày và tổng hợp kết quả](docs/pilot.md) · Tạo phiếu ngoại tuyến bằng `python3 scripts/pilot.py --form`.

- [Bản thử riêng T09–T12](docs/preview.md) · [Mở phòng thử nghiệm](preview.html)

## Sửa bài học

Mở [assets/lessons](assets/lessons). Mỗi bài giao tiếp có một tệp như [greetings.json](assets/lessons/greetings.json). Sửa `title`, `goal`, lời dẫn `cue`, câu trả lời `en` hoặc nghĩa `vi`. Giữ nguyên `id` và `slot` để tiến độ và MP3 vẫn khớp. Bộ âm thanh hiện hỗ trợ 14 bài, mỗi bài hai câu. Khi sửa lời thoại, cần cập nhật cả MP3 tương ứng theo [hướng dẫn âm thanh](docs/development.md).

- `meet.json` chứa bài làm quen. Mỗi truyện nằm trong một tệp ở `adventures/`.
- `missions/` chứa từng hội thoại thử thách. `repairs.json` chứa bộ câu sửa lỗi.
- `preview/stages/` chứa từng chặng thử nghiệm. Các tệp còn lại trong `preview/` cung cấp hoạt động dùng chung.

Sau khi tạo lại dữ liệu, tải lại trang. Hai tệp `src/lesson-data.js` và `src/preview-data.js` được tạo tự động để trình duyệt có thể mở ngoại tuyến.

## Báo cáo tiến độ dự án

Chạy `python3 scripts/package_site.py` và mở `dist/daylish/bao-cao.html`. Sau khi deploy, liên kết ở cuối trang chính dẫn tới báo cáo. Số liệu và trạng thái lấy từ Markdown khi đóng gói. Khi phạm vi thay đổi, cập nhật mô tả công khai trong `scripts/web_report.py` và kế hoạch trong `scripts/web_report.html`.

## Bản GitHub Pages

Dùng Python 3.11+ và Node.js 24. Các lệnh sau dùng thư viện chuẩn, chạy từ thư mục gốc.

```sh
python3 scripts/package_site.py
node tests/flow.cjs
node tests/progress.cjs
node tests/meet.cjs
node tests/assessment.cjs
node tests/today.cjs
node tests/teacher.cjs
node tests/pages.cjs
node tests/adventure.cjs
node tests/time-machine.cjs
node tests/week.cjs
node tests/activity.cjs
node tests/pathways.cjs
node tests/merge.cjs
node tests/profiles.cjs
node tests/sync.cjs
node tests/account.cjs
python3 -m unittest discover -s tests
python3 scripts/task_status.py --check
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Mở http://127.0.0.1:8080/daylish/ để thử bản đóng gói. Khi đổi trình duyệt hoặc chuyển từ tệp sang website, vào **Tiến độ → Tải bản sao** ở nơi học cũ rồi chọn **Nhập bản sao** ở nơi mới. Sao lưu dữ liệu hiện tại trước khi xác nhận thay thế. Tệp JSON không chứa bài viết hoặc bản thu Time Machine. Hãy dùng cùng trình duyệt và địa chỉ để xem lại các bài này.

## Gia sư thử trên Wi-Fi

Cài Ollama trên macOS, mở Ollama và chạy `ollama pull qwen3:4b`.
Dùng Python 3.11+ với thư viện chuẩn. Chạy
`python3 src/tutor/server.py "$(ipconfig getifaddr en0)"`
(nếu Wi-Fi dùng cổng khác, thay en0). Mở URL đầy đủ trên điện thoại cùng mạng.
Chỉ dùng trên Wi-Fi tin cậy vì HTTP không mã hóa. Mỗi câu được xử lý riêng.
Ctrl+C để dừng. Chạy `python3 tests/test_tutor.py` để kiểm tra API với model giả lập.
Chạy `TEST_OLLAMA=1 python3 tests/test_tutor.py` để thử thêm cách sửa câu với Qwen3 trên Mac.
Bước kiểm tra ngôn ngữ dùng Natural Language trên macOS qua `osascript`. Câu quá ngắn hoặc có tên riêng có thể bị nhận diện nhầm.

Để thử bản nhẹ song song trên cổng 8766, chạy `ollama pull qwen3:0.6b` rồi `python3 src/tutor/server.py "$(ipconfig getifaddr en0)" --lite`.

### Chấm theo câu hỏi

Hai bản dùng chung [bộ chấm](src/tutor/skills.py) cho “What did you do yesterday?”. Mọi câu vượt qua nhận diện ngôn ngữ đều gửi tới Ollama sau khi chuẩn hóa viết hoa và dấu câu. Phản hồi JSON từ POST /practice gồm câu gốc, câu gợi ý, ngữ cảnh, nhóm lỗi và vị trí từng thay đổi. Màu đỏ đánh dấu phần gốc, màu xanh chỉ phần sửa. Mỗi thẻ giải thích một thay đổi bằng tiếng Việt.

Xem [kết quả và cách chạy lại 120 ca](docs/tutor-evaluation.md) và [quy trình tinh chỉnh](skills/daylish-tutor/SKILL.md). Tải cả hai model trước khi bật TEST_OLLAMA.

### Từ điển trên trang gia sư

Góc tự học có [từ điển đầy đủ khoảng 99.000 từ](docs/tutor/lesson-words.md) từ Wiktionary tiếng Việt (CC BY-SA 4.0), tải từng phần khi tra và tự tìm về dạng gốc. Mỗi động từ có V1, V2, V3 và V-ing. Khung **Dạng từ** xếp họ từ theo danh từ, động từ, tính từ, trạng từ, kèm chỗ đứng trong câu và ví dụ của chính từ điển. Từ nào từ điển không có ví dụ thì chỉ hiện quy tắc. V2, V3 bất quy tắc nằm trong `assets/tutor/verb-forms.json`; động từ chưa chắc cách viết thì không hiện.

Chọn **Từ điển** để tra một từ hoặc cụm từ. Chạm vào từ trong câu hỏi, câu gốc hoặc câu gợi ý để gửi kèm ngữ cảnh. API POST /dictionary dùng chung khóa với /practice và nhận hai trường JSON `word`, `context`. [Danh mục bài học](assets/tutor/words.json) cung cấp IPA, từ loại, nghĩa và ví dụ song ngữ. Ngoài danh mục, Qwen trên Mac gợi ý nghĩa và ví dụ, có thể sai. Nút nghe dùng giọng tiếng Anh của trình duyệt nếu có. Nút lưu chỉ ghi từ vào localStorage của từng trình duyệt theo địa chỉ và cổng, không đồng bộ giữa hai bản. Chạy `python3 -m unittest discover -s tests -p test_dictionary.py` để kiểm tra từ điển.

[Ảnh từ điển trên màn hình điện thoại](docs/tutor/2026-12-26/dictionary.png)

Mỗi mục có thể chứa nhiều nghĩa trong `senses`. Mỗi nghĩa gồm từ loại, nghĩa tiếng Việt, định nghĩa tiếng Anh, ví dụ kèm bản dịch và hai danh sách từ đồng nghĩa, trái nghĩa. Hai danh sách có thể trống. 45 mục biên soạn sẵn có tổng cộng 75 nghĩa. Thử tra **light** để so sánh ánh sáng, nhẹ và thắp lửa. Với từ ngoài danh mục, AI gợi ý tối đa ba nghĩa và có thể nhầm từ loại hoặc dịch sai. Các trường ở cấp ngoài của JSON giữ nghĩa đầu tiên để tương thích với phiên bản cũ.

Trên bản 0.6B, khi AI trả về dữ liệu thiếu hoặc không đọc được, từ điển thử lại một lần bằng Qwen3 4B trên cùng Mac để lấy một nghĩa. Cần có cả hai model trong Ollama để dùng bước dự phòng. Tên model xuất hiện trên mục từ do AI gợi ý. Từ có sẵn vẫn tra tại chỗ và chức năng chấm câu giữ nguyên model đã chọn.

### Góc tự học A2 trên trang gia sư

- **Ngữ pháp** · Nghe câu hỏi về hôm qua, mở hướng dẫn quá khứ đơn nếu cần, viết câu và bấm **Kiểm tra câu**. So sánh hai phiên bản, đọc lý do và thử viết lại.
- **Từ điển** · Chạm vào từ trong câu để tra theo ngữ cảnh. Nghe từ và ví dụ, lưu từ rồi đóng từ điển để tiếp tục viết.
- **Giọng đọc** · Chọn **Luyện đọc** dưới câu sửa hoặc nhập đoạn riêng. Chọn giọng Mỹ hoặc Anh và tốc độ, nghe rồi đọc theo. Trở lại **Ngữ pháp** vẫn giữ bài đang viết. Cài đặt nghe dùng chung trong phiên mở trang. Trình duyệt quyết định giọng có sẵn.

Kiểm tra giao diện với Node.js 24 và Google Chrome bằng hai lệnh sau. Bài thử mô phỏng API và giọng đọc ở chiều rộng 360 px.

```sh
npm install --prefix /tmp/daylish-test playwright
NODE_PATH=/tmp/daylish-test/node_modules node tests/tutor-ui.cjs
```

### Góc tự học trên trang chính

Chạy `python3 scripts/build_lessons.py` rồi mở `index.html` và chọn **Góc tự học** cạnh nút cài đặt. Lệnh này cũng tạo `self-study.html` từ V8, gồm Viết câu, Giao tiếp, Khám phá, Từ điển, Luyện nghe và Nhớ từ. Phần Viết câu có bài mở đầu và 108 bài theo mẫu (18 hoạt động × 6 thì). Chọn chủ đề hoặc thì để chuyển nhanh. Câu chưa khớp mẫu sẽ quay lại sau hai câu khác khi bấm Câu tiếp theo. Tiến độ lưu trên trình duyệt theo hồ sơ. Bộ chấm ngoại tuyến chỉ nhận các mẫu hỗ trợ. Kiểm thử bằng `NODE_PATH=/tmp/daylish-test/node_modules node tests/writing.cjs`. Bấm **Khóa học** để trở về mục xuất phát. Bài tự học độc lập với XP và lộ trình. Từ đã lưu trong V7 được giữ lại. Từ, câu đã lưu và số bài đã xong nằm trong trình duyệt, tách theo hồ sơ. Bản nháp và tùy chọn giọng đọc giữ trong tab, đóng tab có thể mất. Muốn quay lại V7, bỏ `v8=True` trong `scripts/build_lessons.py`, đổi nhãn trong `index.html` và khôi phục `tests/self-study.cjs` cũ từ Git.

Chạy `python3 scripts/package_site.py` để tạo gói trang chính. Kiểm thử luồng vào học và quay lại bằng `NODE_PATH=/tmp/daylish-test/node_modules node tests/self-study.cjs` với Chrome, Node.js 24 và Playwright đã cài theo hướng dẫn bên trên.

### Demo V7 ngoại tuyến

Dùng Python 3.11+ chạy `python3 scripts/build_tutor_demo.py`, sau đó mở `dist/daylish-demo-v7.html` trong trình duyệt. Tệp HTML đã chứa dữ liệu từ điển và không cần máy chủ. Bản này chỉ kiểm tra động từ trong ba câu mẫu. Âm thanh và tiến trình nghe đều được mô phỏng.

- Trong Ngữ pháp, nhấn ⌘ Enter để chọn động từ cần sửa, gõ từ thay thế rồi nhấn Enter trong ô viết để kiểm tra. Khi đã đúng, ⌘ Enter chuyển sang câu tiếp theo hoặc mở tổng kết sau câu cuối. Tab từ nút Câu tiếp theo để kết thúc sớm. Shift Enter xuống dòng.
- Bấm vào từ trong câu hỏi hoặc dùng **Tra nhanh** hay F2 trong ô viết để tra vùng chọn hoặc từ tại con trỏ. Esc quay lại. ⌘ K mở từ điển đầy đủ.
- Nếu dùng tiện ích Vimium, hãy giữ thêm ⌥ (Windows dùng Alt) với mọi phím chữ và phím số, cả ở Trang chủ, bài nghe và phần nhận xét. Vimium chặn các phím đó khi bấm riêng. Khi con trỏ đang ở ô nhập, Vimium dùng lần bấm Esc đầu để rời ô, nên cần bấm Esc lần nữa để đóng.
- Từ có bản thu hiện mức thông dụng, từ ●○○ đến ●●●, theo tần suất phụ đề phim. Tab **Gần đây** giữ 100 từ mở xem gần nhất, riêng theo hồ sơ trên máy và không đồng bộ. **Xóa lịch sử** có thể hoàn tác ngay.
- Trên máy tính, ở bất kỳ chỗ nào trong từ điển: ⌥ L nghe từ, ⌥ S lưu hoặc bỏ lưu, ⌥ A xem thêm nghĩa, ⌥ V nghe ví dụ, ⌥ 1–9 mở từ liên quan (Windows dùng Alt), ⌘ K về ô tìm. Khi con trỏ không ở ô tìm, các phím này chạy không cần ⌥, Backspace quay lại từ trước. Trong thẻ tra nhanh, L nghe từ và ← → đổi nghĩa.
- ⌘ Enter lưu hoặc bỏ lưu, ⌘ Shift Enter đổi danh sách. Trên Windows và Linux dùng Ctrl thay cho ⌘. Mỗi tệp demo có thể có bộ nhớ lưu từ riêng tùy trình duyệt.
- Trong Giọng đọc, chuyển giữa **Bản nháp** và **Câu bài học**. Bản nháp và bản sửa của từng câu được giữ trong phiên mở trang. Dùng danh sách Câu đã luyện để quay lại bản sửa trước.

Sửa giao diện trong `src/tutor/demo/`, rồi chạy lại lệnh tạo HTML. Chạy kiểm thử sau khi tạo tệp bằng Node.js 24 và Chrome với Playwright đã cài theo hướng dẫn bên trên.

```sh
NODE_PATH=/tmp/daylish-test/node_modules node tests/tutor-demo.cjs
```

### Bản thử V8 riêng

Dùng Python 3.11+ trong thư mục dự án. Hai lệnh đầu tạo bản mô phỏng và bản thử giọng trình duyệt riêng. Bài kiểm thử cần cả hai file cùng Node.js và Playwright như hướng dẫn V7.

~~~sh
python3 scripts/build_tutor_demo.py --v8
python3 scripts/build_tutor_demo.py --v8 --voice
NODE_PATH=/tmp/daylish-test/node_modules node tests/tutor-v8.cjs
~~~

Mở `dist/daylish-demo-v8.html` trực tiếp. Trang chủ hỗ trợ các phím **1–6** để mở Viết câu, Giao tiếp, Khám phá, Từ điển, Luyện nghe và Ôn tập. Esc đóng hộp thoại hoặc trở về Trang chủ. Chọn **Viết câu → Đi làm → Thử sửa lỗi → Kiểm tra câu → Tự sửa**. Thay go bằng went rồi nhấn Enter. Thử F2 trên từ đã chọn, Esc trở lại. Chọn Viết tiếp để giữ câu trước. Phần Viết câu dùng ba tình huống mẫu. Giao tiếp, Khám phá và Luyện nghe có sẵn MP3 nhúng, phát ngoại tuyến. Nhấn **5** từ Trang chủ, **R** để nghe lại và **T** để ẩn hoặc hiện lời thoại. Chọn Nghe chậm để phát ở tốc độ 0,75 lần. Khi rời bài rồi vào lại trong cùng tab, tiếp tục từ câu chưa trả lời. Các câu tự nhập ngoài bản ghi và từ điển dùng âm thanh mô phỏng trong demo. Không gọi model. File `dist/daylish-voice-v8.html` dùng giọng trình duyệt khi bấm nghe. Hỗ trợ giọng tùy thiết bị.

[Xem tiến độ V8 và ảnh kiểm thử](docs/tutor/daylish-v8-tasks.md)
