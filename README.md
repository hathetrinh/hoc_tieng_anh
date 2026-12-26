# Daylish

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

Chọn **Từ điển** để tra một từ hoặc cụm từ. Chạm vào từ trong câu hỏi, câu gốc hoặc câu gợi ý để gửi kèm ngữ cảnh. API POST /dictionary dùng chung khóa với /practice và nhận hai trường JSON `word`, `context`. [Danh mục bài học](assets/tutor/words.json) cung cấp IPA, từ loại, nghĩa và ví dụ song ngữ. Ngoài danh mục, Qwen trên Mac gợi ý nghĩa và ví dụ, có thể sai. Nút nghe dùng giọng tiếng Anh của trình duyệt nếu có. Nút lưu chỉ ghi từ vào localStorage của từng trình duyệt theo địa chỉ và cổng, không đồng bộ giữa hai bản. Chạy `python3 -m unittest discover -s tests -p test_dictionary.py` để kiểm tra từ điển.

[Ảnh từ điển trên màn hình điện thoại](docs/tutor/2026-12-26/dictionary.png)

Mỗi mục có thể chứa nhiều nghĩa trong `senses`. Mỗi nghĩa gồm từ loại, nghĩa tiếng Việt, định nghĩa tiếng Anh, ví dụ kèm bản dịch và hai danh sách từ đồng nghĩa, trái nghĩa. Hai danh sách có thể trống. 45 mục biên soạn sẵn có tổng cộng 75 nghĩa. Thử tra **light** để so sánh ánh sáng, nhẹ và thắp lửa. Với từ ngoài danh mục, AI gợi ý tối đa ba nghĩa và có thể nhầm từ loại hoặc dịch sai. Các trường ở cấp ngoài của JSON giữ nghĩa đầu tiên để tương thích với phiên bản cũ.

Trên bản 0.6B, khi AI trả về dữ liệu thiếu hoặc không đọc được, từ điển thử lại một lần bằng Qwen3 4B trên cùng Mac để lấy một nghĩa. Cần có cả hai model trong Ollama để dùng bước dự phòng. Tên model xuất hiện trên mục từ do AI gợi ý. Từ có sẵn vẫn tra tại chỗ và chức năng chấm câu giữ nguyên model đã chọn.
