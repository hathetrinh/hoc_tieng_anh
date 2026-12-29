# Luyện đọc (bản thử) · thiết kế ngắn

Trạng thái: đã duyệt ngày 28/12/2026. Bước 1 đã lên trang, bước 2 làm xong trên máy ngày 29/12/2026.

## Mục đích

Người học nghe một câu mẫu, tự đọc, rồi biết từ nào nên đọc lại. Hiện app có nghe mẫu và thu âm tự so sánh trong khóa học, nhưng chưa chỉ ra được từ nào nghe chưa rõ.

**Làm:** một hoạt động trong Góc tự học, dùng được ngay khi chưa tải model. Model là phần tự chọn bật.

**Không làm ở bản này:** điểm số, đọc câu tự do, nhận xét nguyên âm, trọng âm và ngữ điệu, bật model trên điện thoại.

**Tính năng coi như hỏng nếu:** người học bị nói chắc là đọc sai khi họ đọc đúng, bản thu rời khỏi máy, hoặc trang tự tải 355 MB khi chưa được đồng ý.

## Người học thấy gì

```text
Luyện đọc (bản thử)                         Câu 3/30
She made rice for lunch.
[▶ Nghe mẫu]  [● Thu]                    [Câu khác]

Sau khi thu:
[▶ Giọng bạn]  [▶ Mẫu]
She made RICE for lunch.          (từ được gạch chân)
“rice” nghe chưa rõ âm cuối /s/. Nghe mẫu rồi thử lại nhé.
[● Thu lại]  [Tiếp tục]
```

1. Vào từ Trang chủ Góc tự học bằng thẻ mới, phím **7**.
2. Nghe mẫu, thu tối đa 8 giây, nghe lại giọng mình cạnh giọng mẫu. Phần này không cần model.
3. Khi chưa bật model, có một dòng mời: "Bật nghe thử phát âm: tải 355 MB một lần, giọng nói không rời máy này." Trang chỉ tải sau khi bấm.
4. Khi đã bật, trang nêu **nhiều nhất hai từ** nên đọc lại. Không thấy gì thì ghi "Không thấy từ nào cần đọc lại", không ghi "phát âm chuẩn".
5. Bản thu quá nhỏ: "Chưa nghe thấy tiếng nói, thu lại nhé". Bản thu lệch hẳn câu mẫu: "Chưa nghe ra câu này", không liệt kê từng từ.
6. Luôn đi tiếp được. Nút Tiếp tục không phụ thuộc kết quả.

**Phím:** L nghe mẫu, R thu và dừng, G nghe giọng mình, N câu khác, Esc quay lại. Khi viết kế hoạch, đối chiếu lại với phím đang dùng và với Vimium.

## Các cách đã xét

| Cách | Được | Mất |
|---|---|---|
| **A. Góc tự học, model tự chọn (đề xuất)** | Có ích ngay khi chưa tải model, tách khỏi điểm khóa học | Người học khóa chính phải sang trang khác |
| B. Gắn vào phần thu âm của khóa học | Đúng lúc đang học | Dễ bị hiểu là chấm điểm nói, trong khi khóa học có nguyên tắc không chấm |
| C. Trang riêng | Dễ làm nhất | Ít người tìm thấy |

## Dữ liệu và cách chạy

- **Câu:** 30 câu, mỗi câu 4–8 từ. Bắt đầu từ 10 câu đã thử, 20 câu mới viết theo các âm người Việt hay vướng. Mỗi câu có phiên âm soạn sẵn, đánh dấu âm nào được xét và âm nào chấp nhận cách đọc khác.
- **Giọng mẫu:** Kokoro `af_heart`, thu sẵn thành MP3.
- **Bộ xét:** dùng lại `compare.js` và `sentences.js` của trang thử. Chỉ xét phụ âm. Không nói người học đã đọc thành âm gì.
- **Model:** `robg/speako-phoneme-recognizer` bản q8, 355 MB, giấy phép Apache-2.0. Đưa lên GitHub Release, kiểm tra SHA-256 khi dựng, rồi phục vụ từ trang của mình như Nano. Thư viện chạy model cũng đặt trên trang mình, không gọi CDN.
- **Bộ nhớ:** model nghe và Nano không mở cùng lúc. Mở cái này thì đóng cái kia và nói rõ trên màn hình. Rời hoạt động thì giải phóng model.
- **Điện thoại:** ẩn lời mời bật model, phần nghe và tự so sánh vẫn dùng được.
- **Riêng tư:** bản thu chỉ nằm trong bộ nhớ trang và mất khi sang câu khác. Chỉ lưu câu đang luyện và lựa chọn bật model. Không lưu kết quả, không tính vào điểm hay thành tích.

## Kiểm chứng

- Mỗi câu mới được đọc bằng Kokoro và ít nhất ba giọng máy khác, mỗi câu một lần đúng và một lần sai. Âm nào hay bị báo oan thì không xét.
- **Ngưỡng để đưa bản thử lên trang:** trên giọng máy, ít nhất 80% câu đọc đúng không bị nêu từ nào, và ít nhất 90% câu đọc sai được bắt. Đo ngày 29/12/2026 với đủ 30 câu và ba giọng không dùng để chỉnh: 76/90 (84%) và 85/90 (94%).
- **Ngưỡng để bỏ chữ "bản thử":** ít nhất năm người Việt đọc thật, có người nghe lại và xác nhận. Con số cụ thể do chủ dự án chốt sau lần thử đầu.
- Kiểm tra tự động trong Chrome ở 360 và 1280 px: chưa có model, từ chối micro, tải lỗi, thu trống, rời trang khi đang thu.

## Các bước

1. **Luyện đọc không cần model:** 30 câu, nghe mẫu, thu, so sánh. Có thể đưa lên trang ngay.
2. **Bật model trên máy tính:** tải, nghe, gợi ý từ cần đọc lại.
3. **Đọc thử với người Việt:** sửa quy tắc, rồi quyết định có mở cho điện thoại hay không.

## Còn để ngỏ

- **Dung lượng:** trang ước tính tăng lên khoảng 730 MB, giới hạn của GitHub Pages là 1 GB. Sau bước 2 sẽ khó thêm model lớn khác.
- **TIMIT:** model gốc được train từ bộ dữ liệu này. Cần xem lại điều khoản nếu sau này bán app.
