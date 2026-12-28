# Phát triển và kiểm thử

## Thành phần

- `index.html` chứa thanh điều hướng, vùng nội dung và hộp thoại.
- `style.css` và `trail.svg` định dạng giao diện và minh họa.
- `app.js` điều khiển luồng luyện tập và lịch ôn. `scenes.js` sắp xếp các câu theo slot. Thư mục `assets/lessons/` chứa 28 mã câu, lời dẫn và vị trí âm thanh cố định. Có thể đổi thứ tự dòng nếu giữ nguyên mã và slot.

## Tiến độ

Xem [quy trình chuyển đổi và khôi phục](progress.md). IndexedDB lưu tiến độ trên trình duyệt. Dữ liệu không tự đồng bộ giữa thiết bị hoặc giữa bản mở từ tệp và bản web.

Sau lần đúng đầu tiên, ôn sau 1 ngày. Trả lời đúng khi đến hạn tăng khoảng cách lần lượt lên 3, 7, 14 và tối đa 30 ngày. Nếu từng sai hoặc cần gợi ý trong lượt đó, lịch trở về 1 ngày khi trả lời đúng.

- `src/merge.js` gộp hai bản tiến độ. `src/sync.js` đồng bộ với cloud. `src/account.js` lo đăng nhập và giao diện tài khoản, đang tắt khi `src/account-config.js` trống. Xem [hướng dẫn](account.md).

## Kiểm tra từ thư mục gốc

Chạy `python3 scripts/build_lessons.py` trước khi kiểm thử. Dùng Node.js 24. Chạy `node --check app.js` và `node tests/flow.cjs` để kiểm tra cú pháp, lưu và khôi phục, thứ tự ôn và hoàn thành cả ba lộ trình.

Kiểm tra giao diện cần Google Chrome và Playwright. Cài bằng `npm install --no-save --package-lock=false playwright` rồi chạy `node tests/smoke.cjs`. Workflow Daylish browser checks chạy riêng trên Chrome, dùng mic giả ở độ rộng 375 và 1280 px. Kiểm tra thủ công quyền mic và giọng đọc trên điện thoại và máy tính vì giọng khả dụng tùy thiết bị.

Kiểm thử lịch sử dùng jsdom và IndexedDB mô phỏng. Chạy `npm install --no-save --package-lock=false jsdom@16.7.0` rồi `node tests/history-dom.cjs`. Ca này tải lại ứng dụng từ cùng kho, kiểm tra phân trang, lọc kết quả, bấm lặp, hủy và xác nhận xóa.

## Phát hành

1. Chạy các lệnh trong [README](../README.md#bản-github-pages). Thư mục `dist/daylish` được tạo lại, chỉ chứa tệp trong danh sách của `scripts/package_site.py`. Không lưu thủ công dữ liệu vào đây.
2. Cả bản HTTP và ngoại tuyến dùng dữ liệu tạo từ JSON. Kiểm tra lời đọc khi đổi mẫu.
3. Kiểm tra bằng hai hồ sơ trình duyệt. Học một câu, tải lại, xuất bản sao, nhập ở hồ sơ mới và kiểm tra câu tiếp theo. Thử hủy xác nhận, nhập sai tệp và từ chối mic. `tests/pages.cjs` mô phỏng đường dẫn con và bộ nhớ hai hồ sơ bằng Node, chưa kiểm tra hộp thoại tải tệp thật.
4. Khi push lên main, quy trình [Deploy Daylish](../.github/workflows/pages.yml) đóng gói từ chính commit đó, ghi mã commit vào thẻ meta daylish-revision và triển khai bằng GitHub Actions. Chỉ thư mục dist/daylish được phát hành.
5. Sau triển khai, xem bước **verify**. Bước này đối chiếu HTTPS, mã commit, một số tệp JS, CSS, SVG và âm thanh với bản trong kho. Nếu tài nguyên chưa đồng bộ, hệ thống thử lại tối đa năm lần. Chrome mở hai hồ sơ tạm, từ chối mic, chuyển sang viết, tải lại và chuyển bản sao từ màn hình 1280 px sang 375 px. Tải ảnh trong **daylish-pages-screens** ở trang lần chạy trong vòng bảy ngày. Đây là mô phỏng kích thước màn hình, cần kiểm tra thêm trên điện thoại thật.
6. Nếu verify lỗi, bản deploy có thể đã công khai. Xem nhật ký và ảnh trước khi quyết định sửa. Để quay lại bản ổn định, tạo commit hoàn tác các thay đổi gây lỗi trên main và chạy lại quy trình. Giữ nguyên địa chỉ để bảo toàn bộ nhớ trình duyệt. Quay lại phiên bản cũ không phục hồi dữ liệu đã mất.

Để chạy lại kiểm tra trên phiên bản đang phát hành, dùng đúng mã nguồn đã triển khai, cài Chrome và Playwright theo hướng dẫn trên, sau đó chạy

```sh
DAYLISH_URL=https://hathetrinh.github.io/hoc_tieng_anh/ GITHUB_SHA=$(git rev-parse HEAD) node tests/live-pages.cjs
```

`src/progress.js` đọc bản sao v1 và v2, xuất bản v2 bao gồm lịch sử. Chạy `node tests/progress.cjs` khi thay đổi lưu trữ.

## Giọng đọc

Trang phát MP3 tĩnh. Chạy từ gốc với Node.js và Python 3.12 có soundfile, kokoro 0.9.4, vieneu 3.8.3 và trọng số tương ứng. Chạy `python scripts/voices.py kok`, `python scripts/voices.py vi` hoặc `python scripts/voices.py vie`. Tệp đã có sẽ được bỏ qua. Khi sửa câu, di chuyển tệp tương ứng trước khi tạo lại.

- kok-0 đến kok-27 là lời đáp af_heart. kok-28 đến kok-55 là lời dẫn am_michael theo scenes.js. Cả hai ở 24 kHz.
- vi-0 đến vi-27 là nghĩa tiếng Việt do VieNeu v3 Turbo đọc bằng giọng Mai Anh ở 48 kHz. Tiền tố vie dành cho 7 mẫu tiếng Anh thử nghiệm.
- Đối chiếu bằng nhận dạng tiếng nói chỉ giúp phát hiện sai lệch lớn. Nghe kiểm tra trước khi phát hành, nhất là khi đổi mô hình.

- `audio/words/us-<từ>.mp3` là gần 5.000 từ thông dụng của từ điển, đọc bằng af_heart. Tạo bằng `python scripts/word_voice.py` với kokoro 0.9.4 và torch 2.7.1 (bản torch mới hơn không chạy được). Tệp đã có được bỏ qua; ghi thêm tên từ để tạo lại từ đó, ví dụ `python scripts/word_voice.py mouth fish`. Có thể chạy song song với `--part 0/4` đến `--part 3/4`.
- `audio/lines/us-<mã>.mp3` là câu ví dụ có nút nghe của các từ đó. Tạo bằng `python scripts/line_voice.py`, cùng các tùy chọn trên; ghi thêm một phần câu để tạo lại câu đó. Mã lấy từ nội dung câu, nên sửa câu thì phải tạo tệp mới và xóa tệp cũ.
- Kokoro đọc nhòe âm đầu và âm cuối của từ đứng một mình, nên script đọc từ trong câu rồi cắt ra. Từ có hai cách đọc khác nghĩa như live, record được đọc cả hai theo thứ tự phiên âm. Trang tự học dùng giọng thiết bị cho từ chưa có tệp, giọng Anh – Anh và khi không tải được tệp.

Mic dùng MediaRecorder trong trình duyệt, cần quyền truy cập mic. Khi thử nên dùng localhost hoặc HTTPS. Kiểm tra việc dừng sau 12 giây và khi đóng hộp thoại.

## Thử thách

Nạp challenges.js trước app.js. Chạy `python scripts/mission_voice.py` để tạo các tệp Kokoro 56–79 còn thiếu. Mỗi lượt có một lời dẫn và một câu đáp. Giữ nguyên thứ tự để bảo toàn mã lỗi đã lưu. Chạy `node tests/flow.cjs` để kiểm tra chấm điểm, lưu lỗi, luyện lại và loại nội dung hội thoại trùng khỏi phần chính tả trong bài thi.

## Daily Adventure

- Nội dung trong `assets/lessons/adventures/`, luồng chơi trong `src/adventure.js`. Dùng môi trường Kokoro đã nêu ở trên, chạy `python scripts/adventure_voice.py` để tạo lại 10 MP3. Tệp cũ cùng tên sẽ bị ghi đè. Mỗi nhánh có một lời chào, ba tin nhắn và một mẫu kể lại.
- Chạy `python3 scripts/package_site.py` rồi `node tests/adventure.cjs`. Kiểm tra tệp tĩnh, tiến độ sau tải lại, phản hồi theo ý, giới hạn dữ liệu được lưu và tách đề đánh giá. Nghe duyệt tên riêng và các manh mối trên thiết bị trước phát hành.
- Chỉ lời chào được chấm theo từng ý. Bản sao v2 có thể chứa `stories` với `stage` từ 0 đến 6 và `misses` cho từng nhánh. Một tin được đánh dấu đã gặp khi bắt đầu phát thành công hoặc mở lời thoại. Việc phát không xác nhận đã nghe hết. Khi chơi lại, các tin đã gặp vẫn được đánh dấu.
