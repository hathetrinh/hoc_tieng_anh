# Từ điển Anh–Việt

Góc tự học tra theo ba lớp, lớp trên được ưu tiên:

1. [words.json](../../assets/tutor/words.json) và demo-words.json, 46 mục soạn tay.
2. [lesson-words.txt](../../assets/tutor/lesson-words.txt), 372 từ bài học và từ thông dụng do AI soạn.
3. [wiktionary-en-vi.txt.xz](../../assets/tutor/wiktionary-en-vi.txt.xz), 118.795 mục từ Wiktionary tiếng Việt, trong đó 19.445 dạng biến đổi trỏ về từ gốc.

## Từ điển đầy đủ

- **Nguồn:** [Wiktionary tiếng Việt](https://vi.wiktionary.org), bản trích của [kaikki.org](https://kaikki.org/viwiktionary/rawdata.html) tải ngày 27/12/2026, đã rút gọn. Dữ liệu này theo giấy phép [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.vi), kể cả bản nén trong repo. Mỗi mục trong app ghi nguồn và dẫn về trang gốc.
- **Nén:** 2,5 MB trong repo. `build_lessons.py` tách thành khoảng 500 tệp trong `dictionary/` theo hai chữ cái đầu. Trang chỉ tải phần đang tra, dùng được cả khi mở từ đĩa. Trên web, từ chưa tải cần có mạng.
- **Cập nhật:** `python3 scripts/build_dictionary.py raw-wiktextract-data.jsonl.gz cmudict.dict en_50k.txt`
- **Thứ tự:** từ thông dụng đứng trước, theo [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (CC BY-SA 4.0, phụ đề phim). Gõ sai thì gợi ý tối đa ba từ gần nhất có cùng hai chữ cái đầu.
- **Độ phủ:** 99,8% lượt từ trong câu huấn luyện Nano.
- **Phiên âm:** giọng Mỹ từ CMU, thiếu thì lấy của Wiktionary. Khoảng một nửa số mục có phiên âm, chủ yếu thiếu ở từ hiếm. Tính theo lượt từ trong câu huấn luyện Nano là 99,99%. Từ có hai cách đọc rõ rệt như live hiện cả hai.
- **Giới hạn:** nghĩa chưa được duyệt từng mục, nhiều ví dụ có văn phong cũ, thứ tự nghĩa không theo mức phổ biến, không có định nghĩa tiếng Anh. Còn thiếu nhiều cụm động từ. Các bản demo một tệp chỉ có lớp 1 và 2.

## Từ bài học

[lesson-words.txt](../../assets/tutor/lesson-words.txt) có 330 từ gốc xuất hiện trong bài học mà words.json chưa có, và 42 từ thông dụng mà Wiktionary thiếu. Nghĩa, định nghĩa và ví dụ do AI soạn, **chưa có người duyệt**. App ghi "Mục từ do AI soạn" ở các mục này.

## Cách lưu

~~~
buy|baɪ
 v|mua|To get something by paying money.|I want to buy a new bag.|Tôi muốn mua một chiếc túi mới.
~~~

- Dòng đầu là từ và phiên âm. Mỗi dòng sau, bắt đầu bằng dấu cách, là một nghĩa: từ loại, nghĩa, định nghĩa, ví dụ, câu dịch.
- [words.js](../../src/tutor/demo/words.js) mở gói khi trang chạy. Cách này chiếm khoảng một nửa dung lượng so với JSON.
- Chỉ lưu dạng gốc. `baseWord` tự đưa "friends" về "friend"; dạng bất quy tắc nằm trong [word-forms.json](../../assets/tutor/word-forms.json).
- Sửa xong, chạy `python3 scripts/build_lessons.py` và `node tests/words.cjs`. Test báo lỗi khi mục thiếu phần hoặc bài học có từ chưa tra được.

## Đối chiếu Wiktionary, 27/12/2026

So 328 nghĩa tiếng Việt (không tính dạng rút gọn và hai nghĩa quá khứ của lost, left) với bản dịch trên Wiktionary tiếng Anh: 272 nghĩa khớp ít nhất một phần. 42 từ bổ sung sau chưa được đối chiếu. Chỉ dùng để kiểm tra, không chép nội dung. Khớp không có nghĩa là đã duyệt.

### Khác cách diễn đạt

| Từ | Từ loại | Nghĩa trong app | Wiktionary |
|---|---|---|---|
| accidentally | trạng từ | vô tình | ngẫu nhiên |
| all | từ hạn định | tất cả | mọi |
| another | từ hạn định | một ... khác, thêm một | nữa |
| blue | tính từ | màu xanh dương | buồn, chán, chán nản, dân chủ, hồ lơ, làm xanh, màu xanh nước biển, nhuộm xanh, thất vọng |
| charge | động từ | tính phí, sạc | nghĩa vụ, nạp, nạp điện, trách nhiệm, điện tích |
| dashboard | danh từ | bảng tổng quan | bảng dữ liệu, bảng điều khiển, bảng đồng hồ |
| forward | trạng từ | về phía trước | gởi tiếp, gửi tiếp, tiếp, đầu |
| hand | danh từ | bàn tay | giúp, đưa, đỡ |
| have | trợ động từ | đã (thì hoàn thành) | có |
| instead | trạng từ | thay vào đó | thay vì |
| meeting | danh từ | cuộc họp | gặp gỡ, hội họp, hội nghị |
| mind | động từ | phiền, ngại | lòng, tinh thần, tâm trí |
| note | danh từ | ghi chú | bút ký, nốt nhạc, âm phù |
| pass | động từ | đi qua, chuyển | giao, qua được, đèo, đèo núi, đỗ |
| queue | danh từ | hàng người chờ | nối đuôi, sắp hàng, tóc đuôi sam |
| refund | danh từ | tiền hoàn lại | bồi hoàn, tiền thối |
| seat | danh từ | chỗ ngồi | ghế |
| shuttle | danh từ | xe đưa đón | thoi |
| suggest | động từ | đề xuất, gợi ý | giới thiệu, đề nghị |
| swap | động từ | đổi, hoán đổi | giao hoán |
| take | động từ | lấy, mất (thời gian) | chầu, cảnh, mẻ, quan điểm, tiền thu |
| thank | động từ | cảm ơn | biết ơn, cám ơn |
| track | danh từ | đường ray, đường chạy | dấu, rãnh, vết |
| wish | động từ | ước | chúc, cầu mong, hy vọng, mong, mong muốn, muốn |

### Wiktionary không có bản dịch Việt để so

| Từ | Từ loại | Nghĩa trong app |
|---|---|---|
| access | danh từ | quyền truy cập, lối vào |
| across | giới từ | qua, bên kia |
| any | từ hạn định | bất kỳ, chút nào |
| anything | đại từ | bất cứ thứ gì |
| anytime | trạng từ | bất cứ lúc nào |
| are | động từ | là, thì, ở | a |
| away | trạng từ | xa, đi khỏi |
| cost | động từ | có giá |
| cost | danh từ | chi phí |
| could | trợ động từ | có thể, đã có thể |
| cycle | động từ | đi xe đạp |
| direct | tính từ | trực tiếp, thẳng |
| does | trợ động từ | trợ động từ của do |
| drummer | danh từ | tay trống |
| due | tính từ | đến hạn |
| else | trạng từ | khác, nữa |
| feature | danh từ | tính năng |
| him | đại từ | anh ấy, ông ấy |
| insist | động từ | khăng khăng, nhất quyết |
| is | động từ | là, thì, ở |
| max | danh từ | mức tối đa |
| out | trạng từ | ra ngoài |
| prop | danh từ | đạo cụ |
| scope | danh từ | phạm vi |
| shall | trợ động từ | sẽ, nhé |
| spite | danh từ | (in spite of) mặc dù |
| teammate | danh từ | đồng đội |
| though | liên từ | mặc dù |
| twice | trạng từ | hai lần |
| usually | trạng từ | thường |
| was | động từ | đã là, đã ở |
| would | trợ động từ | sẽ, muốn (lịch sự) |

## Nguồn phiên âm

Đổi từ [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict) sang IPA giọng Mỹ, sửa tay các từ có nhiều cách đọc như read, close, refund. Phiên âm của 42 từ bổ sung do AI viết. Copyright (C) 1993-2015 Carnegie Mellon University, [giấy phép](cmudict-license.txt).
