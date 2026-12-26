# Đánh giá gia sư Daylish · 26/12/2026

Bài A2 “What did you do yesterday?” trên macOS, Ollama, nhiệt độ 0, tắt thinking. Đây là kết quả của ứng dụng gồm nhận diện ngôn ngữ, chuẩn hóa, model và bộ lọc. Mỗi tổ hợp chạy một lần. Không suy ra khả năng trên điện thoại hoặc các bài học khác.

## Hồ sơ thử nghiệm

Bản lưu ngày 26/12/2026 nằm trong [thư mục thử nghiệm](tutor/2026-12-26/). Các tệp này giữ nguyên mốc so sánh khi mã nguồn và đề bài tiếp tục thay đổi.

- [Ảnh giao diện trên Chrome ở chiều rộng 375 px](tutor/2026-12-26/mobile.png)
- [336 lượt chấm, đáp án, câu gợi ý và thời gian từng lượt](tutor/2026-12-26/scores.csv)
- [Ba prompt đầy đủ, câu hỏi, cấu trúc JSON và cấu hình suy luận](tutor/2026-12-26/prompts.json)
- Bộ 120 câu gồm [24 câu chỉnh prompt](tutor/2026-12-26/dev.txt), [32 câu đánh giá riêng](tutor/2026-12-26/holdout.txt) và [64 câu thử thêm](tutor/2026-12-26/stress.txt).

Trong tệp đề, dấu `|` phân cách nhóm lỗi, nhãn ngữ cảnh, câu nhập và các đáp án được chấp nhận. Nếu không có đáp án theo sau, giữ nguyên câu, trừ nhóm sai ngôn ngữ. Lọc cột **Đạt cả hai** bằng 0 trong CSV để xem các lượt trượt. Tổng số lượt là 24 × 3 prompt × 2 model cộng 96 × 2 model.

## Phản hồi cho người học

![Giao diện đánh dấu câu gốc, câu gợi ý và lý do sửa](tutor/2026-12-26/mobile.png)

Người học nhập “i yesterday went to hotel”. Bản 4B gợi ý “I went to a hotel yesterday.” Màu đỏ đánh dấu phần gốc, màu xanh đánh dấu phần mới. Từng thẻ giải thích một thay đổi, gồm viết hoa I, chuyển yesterday về cuối câu cho tự nhiên, thêm mạo từ a trước hotel và thêm dấu chấm. Nút **Viết lại câu** chọn lại nội dung để người học tự sửa.

[Server](../src/tutor/server.py) kiểm tra ngôn ngữ bằng Natural Language trên macOS. [Bộ chấm](../src/tutor/skills.py) chuẩn hóa viết hoa, dấu câu và gửi từng câu tiếng Anh kèm câu hỏi tới Ollama. Sau khi kiểm tra đề xuất, ứng dụng so sánh hai câu theo từ và chọn lời giải thích tiếng Việt từ các mẫu chung. [Giao diện](../src/tutor/index.html) hiển thị từng thay đổi theo vị trí. Một số thay đổi chỉ có hướng dẫn chung. Các câu ví dụ trong bộ đề không được tra cứu khi chấm.

## Chọn prompt bằng 24 câu phát triển

| Prompt | Qwen3 0.6B | Qwen3 4B |
|---|---:|---:|
| base · hướng dẫn ngắn | 7/24 | 7/24 |
| review · tiêu chí chi tiết | 12/24 | 19/24 |
| guided · kèm ví dụ | **16/24** | **20/24** |

Chọn guided cho cả hai model dựa trên số câu đạt cả hai tiêu chí. Base là mốc so sánh mới với cùng định dạng JSON. Phiên bản cũ có đáp án viết sẵn cho một số câu nên không dùng để đo hiệu quả prompt.

## Đánh giá guided trên 96 câu ngoài nhóm phát triển

| Tập | Model | Khớp câu | Đúng ngữ cảnh | Cả hai |
|---|---|---:|---:|---:|
| holdout · 32 câu riêng | 0.6B | 27 | 25 | 23 |
| holdout | 4B | 28 | 26 | 24 |
| stress · 64 biến thể và phản ví dụ | 0.6B | 58 | 54 | 49 |
| stress | 4B | 63 | 58 | 57 |

| Tổng 96 câu | Khớp câu | Đúng ngữ cảnh | Đạt cả hai |
|---|---:|---:|---:|
| Qwen3 0.6B | 85/96 (88,5%) | 79/96 (82,3%) | 72/96 (75%) |
| Qwen3 4B | 91/96 (94,8%) | 84/96 (87,5%) | 81/96 (84,4%) |

Stress có các mẫu gần với dev. Holdout là nhóm dành riêng để ước lượng kết quả trên ví dụ mới. Chỉ guided được chạy trên hai tập này. Chưa đo mức tăng so với base ngoài dev.

Điểm khớp câu yêu cầu trùng một đáp án cho phép, kể cả viết hoa và dấu câu. Câu sai ngôn ngữ cần trả lời trống kèm nhãn language. Câu lạc đề hoặc tương lai có thể giữ nguyên văn bản và nhận phản hồi ngữ cảnh riêng. Nhãn past bao gồm câu đang cố kể quá khứ có sai ngữ pháp. Nhãn time chỉ câu trả lời dùng sai mốc thời gian. Nhãn unrelated chỉ câu lạc đề. Nhãn unsure dành cho trường hợp chưa rõ ý. Một câu chỉ đạt chung khi cả hai cột đúng. Lỗi gọi model tính trượt. Điểm không đo chất lượng giải thích tiếng Việt. Đáp án tương đương ngoài danh sách có thể bị tính trượt.

Cả hai bản có lúc chấp nhận câu giới thiệu tên thay cho hoạt động hôm qua. Bộ nhận diện ngôn ngữ của macOS từ chối “I played fotball.” trước khi model có thể sửa lỗi chính tả. 0.6B có lúc làm mất chủ ngữ, còn 4B đôi khi báo sai thì khi chỉ cần chuyển vị trí trạng từ. Ưu tiên kiểm tra thủ công các nhóm này. Với câu mơ hồ, cần kiểm tra xem gợi ý có tự suy diễn ý người học hay không.

## Chạy lại

Dùng macOS, Python 3.11+ và Ollama theo [README](../README.md). Mở Ollama rồi chạy từ thư mục dự án. [Chương trình đánh giá](../scripts/eval_tutor.py) đọc [bộ đề hiện hành](../tests/tutor/). Khi so sánh với mốc này, kiểm tra bộ đề và prompt có còn khớp bản lưu không.

```sh
ollama pull qwen3:0.6b
ollama pull qwen3:4b
TEST_OLLAMA=1 python3 tests/test_tutor.py
python3 scripts/eval_tutor.py --split dev --output /tmp/tutor-dev.jsonl
python3 scripts/eval_tutor.py --split holdout --versions active --output /tmp/tutor-holdout.jsonl
python3 scripts/eval_tutor.py --split stress --versions active --output /tmp/tutor-stress.jsonl
```

Mỗi bản ghi JSONL có câu nhập, đáp án được chấp nhận, phản hồi, hai tiêu chí và thời gian. Thêm biến thể vào PROMPTS trong src/tutor/skills.py, chạy --versions guided ten_moi trên dev rồi chọn ACTIVE. Giữ nguyên các tiêu chí để so sánh công bằng. Khi đã dùng lỗi từ holdout để điều chỉnh, cần dành một tập mới cho lần đánh giá độc lập tiếp theo.


## Mốc tiếp theo

Mục tiêu đề xuất là đạt ít nhất 90% đồng thời đúng câu và ngữ cảnh trên một tập mới. Ưu tiên câu lạc đề, câu sai mốc thời gian và câu có nhiều cách hiểu. Đánh giá riêng bằng tay xem từng lời giải thích có chỉ đúng chỗ sai, nêu cách sửa và lý do phù hợp hay không. Xem [quy trình tinh chỉnh](../skills/daylish-tutor/SKILL.md) và [kiểm thử tự động](../tests/test_tutor.py).
