# Đánh giá Daylish Nano

Báo cáo cho [kế hoạch train Nano](superpowers/plans/2026-12-27-daylish-nano-model.md), theo tiêu chí trong [bản thiết kế](superpowers/specs/2026-12-26-daylish-nano-design.md). Số liệu lấy từ `scripts/nano/score.py`, bản Q4 chạy qua Ollama trên máy Mac.

## Kết luận

- **Chưa đạt mốc 84%.** Bản đang dùng (lần 9, bản phát hành `nano-test-3`) đúng 195/240 câu, tức 81,3%, trên bộ mới nhất. Vì vậy phần này vẫn ghi là bản thử.
- Trên cùng bộ đó, lần 9 hơn lần 7 (bản chạy trên trang trước đó) 12 câu: đúng thêm 18, sai thêm 6 (p = 0,02).
- Phần yếu nhất là sửa câu có lỗi: 71/110. Trong 39 câu có lỗi mà bản sửa chưa đúng, 3 câu được trả lại nguyên văn và 14 câu chỉ khác đáp án ở dấu câu hoặc chữ hoa, chủ yếu là nối hai câu bằng dấu phẩy.
- Không câu đúng nào bị sửa nhầm trong 65 câu đúng của bộ này.

| Tiêu chí | Ngưỡng | Lần 9 |
| --- | --- | --- |
| Đúng cả câu và ngữ cảnh | Ít nhất 84% | **Không đạt**: 81,3% |
| So với Qwen3 4B trên cùng bộ | Không kém quá 3 điểm | Chưa đo trên test7. Ở test đến test5, 4B đạt 66,3–72,3% |
| Câu đúng bị sửa nhầm | Không quá 6 trên 120 câu | 0 trên 65 câu |
| Tốc độ trên iPhone 12 | Trung vị không quá 5 giây | Chưa đo với model đã train |

## Điểm trên bộ mới của từng lần train

Mỗi dòng là điểm ở bộ chưa được dùng để chỉnh dữ liệu của lần train đó. Các bộ khó dễ khác nhau, nên không so trực tiếp phần trăm giữa hai bộ.

| Model | Bộ | Đúng cả câu và ngữ cảnh | Câu đúng | Câu có lỗi | Ngữ cảnh | Câu đúng bị sửa |
| --- | --- | --- | --- | --- | --- | --- |
| Lần 1 | test | 228/300 (76,0%) | 119/120 | 54/120 | 55/60 | 0 |
| Lần 2 | test2 | 222/300 (74,0%) | 115/120 | 48/120 | 59/60 | 0 |
| Lần 3 | test2 | 235/300 (78,3%) | 117/120 | 60/120 | 58/60 | 2 |
| Lần 4 | test2 | 246/300 (82,0%) | 119/120 | 68/120 | 59/60 | 1 |
| Lần 5 | test3 | 255/300 (85,0%) | 112/120 | 94/120 | 49/60 | 2 |
| Lần 6 | test4 | 108/160 (67,5%) | 37/40 | 53/100 | 18/20 | 1 |
| Lần 7 | test5 | 165/200 (82,5%) | 61/65 | 80/110 | 24/25 | 2 |
| Lần 8 | test6 | 154/200 (77,0%) | 62/65 | 69/110 | 23/25 | 3 |
| **Lần 9 (đang chạy trên trang)** | test7 | 195/240 (81,3%) | 64/65 | 71/110 | 60/65 | 0 |

Lần 4 là lần đầu train hai chặng: 160.000 cặp câu sửa lỗi chung, rồi dữ liệu Daylish. Lần 5 học thêm cặp câu chung nhưng không tốt hơn. Lần 6 đến 9 dùng lại chặng một của lần 4 và chỉ đổi dữ liệu Daylish.

## So trên cùng bộ test7

| Model | Bộ | Đúng cả câu và ngữ cảnh | Câu đúng | Câu có lỗi | Ngữ cảnh | Câu đúng bị sửa |
| --- | --- | --- | --- | --- | --- | --- |
| Lần 7 | test7 | 183/240 (76,3%) | 57/65 | 68/110 | 58/65 | 5 |
| Lần 8 | test7 | 191/240 (79,6%) | 63/65 | 71/110 | 57/65 | 2 |
| Lần 9 | test7 | 195/240 (81,3%) | 64/65 | 71/110 | 60/65 | 0 |

## Model gốc để so sánh

| Model | Bộ | Đúng cả câu và ngữ cảnh | Câu đúng | Câu có lỗi | Ngữ cảnh | Câu đúng bị sửa |
| --- | --- | --- | --- | --- | --- | --- |
| Qwen3 4B | test | 217/300 (72,3%) | 103/120 | 95/120 | 19/60 | 10 |
| Qwen3 4B | test2 | 200/300 (66,7%) | 91/120 | 89/120 | 20/60 | 22 |
| Qwen3 4B | test3 | 214/300 (71,3%) | 95/120 | 101/120 | 18/60 | 14 |
| Qwen3 4B | test4 | 106/160 (66,3%) | 28/40 | 69/100 | 9/20 | 10 |
| Qwen3 4B | test5 | 143/200 (71,5%) | 45/65 | 88/110 | 10/25 | 16 |
| Qwen3 0.6B chưa train | test | 189/300 (63,0%) | 100/120 | 89/120 | 0/60 | 20 |
| Qwen3 0.6B chưa train | test2 | 167/300 (55,7%) | 103/120 | 64/120 | 0/60 | 17 |

## 20 lỗi mẫu của lần 9 trên test7

Chọn từ 45 câu chưa đạt: 1 câu đúng, 5 câu ngữ cảnh và 14 câu có lỗi lấy cách đều.

| Câu hỏi | Câu trả lời | Nano | Đáp án mẫu |
| --- | --- | --- | --- |
| How did you celebrate your last birthday? | I don't usually celebrate my birthday, but last year my wife took me out for dinner. | I don't usually celebrate my birthday, but last year my wife took me out for dinner. (sai thời gian) | I don't usually celebrate my birthday, but last year my wife took me out for dinner. (hợp) |
| What is in your room? | There was a broken mirror behind the door. | There was a broken mirror behind the door. (lạc đề) | There was a broken mirror behind the door. (sai thời gian) |
| Can you describe your best friend? | My best friend was very shy when he was in primary school. | My best friend was very shy when he was in primary school. (hợp) | My best friend was very shy when he was in primary school. (sai thời gian) |
| What is your hometown like? | My hometown was very poor after the war. | My hometown was very poor after the war. (hợp) | My hometown was very poor after the war. (sai thời gian) |
| What are your plans for next summer? | I am taking a swimming course at the moment. | I am taking a swimming course at the moment. (hợp) | I am taking a swimming course at the moment. (sai thời gian) |
| Why is English important? | We painted the kitchen green. | We painted the kitchen green. (sai thời gian) | We painted the kitchen green. (lạc đề) |
| What did you do yesterday? | Yesterday I go to the dentist because my tooth very hurt. | Yesterday I went to the dentist because my tooth was very hurt. (hợp) | Yesterday I went to the dentist because my tooth hurt a lot. (hợp) |
| What did you do last weekend? | We was very tired so we didn't went nowhere. | We were very tired so we didn't go nowhere. (hợp) | We were very tired, so we didn't go anywhere. (hợp) |
| Where did you go on your last holiday? | We go to Ha Long Bay, we stayed in there three day and swam everyday. | We went to Ha Long Bay, we stayed there for three days and swam every day. (hợp) | We went to Ha Long Bay. We stayed there for three days and swam every day. (hợp) |
| How did you celebrate your last birthday? | I didn't do anything special, only eating dinner with my parent. | I didn't do anything special, only eating dinner with my parents. (hợp) | I didn't do anything special. I only ate dinner with my parents. (hợp) |
| How do you go to work or school? | I usually go to school by foot because my house near the school. | I usually go to school by foot because my house is near the school. (hợp) | I usually go to school on foot because my house is near the school. (hợp) |
| What does your mother or father do every day? | My father is a farmer, every day he get up at 5 and feed the pig. | My father is a farmer, every day he gets up at 5 and feeds the pig. (hợp) | My father is a farmer. Every day he gets up at 5 and feeds the pigs. (hợp) |
| What do you usually do on Sundays? | On Sundays I usually go to church and after I have lunch with my family. | On Sundays I usually go to church and after I have lunch with my family. (hợp) | On Sundays I usually go to church, and after that I have lunch with my family. (hợp) |
| Can you describe your best friend? | My best friend name is Lan, she is very kind and always help me. | My best friend's name is Lan, she is very kind and always helps me. (hợp) | My best friend's name is Lan. She is very kind and always helps me. (hợp) |
| What are you wearing today? | I am wearing uniform of my company, it is dark blue and have a small logo on pocket. | I am wearing a uniform of my company, it is dark blue and has a small logo on the pocket. (hợp) | I am wearing my company uniform. It is dark blue and has a small logo on the pocket. (hợp) |
| What is your hometown like? | My hometown is small but very peaceful, the people is friendly. | My hometown is small but very peaceful, the people are friendly. (hợp) | My hometown is small but very peaceful. The people are friendly. (hợp) |
| What job do you want to do in the future? | In the future I would like to working in a big company, so now I am try to improve my English skill. | In the future I would like to work in a big company, so now I try to improve my English skills. (hợp) | In the future I would like to work in a big company, so now I am trying to improve my English skills. (hợp) |
| What are you going to do next Saturday? | I will take part in a English contest, I hope I will can win a prize. | I will take part in an English contest, I hope I will win a prize. (hợp) | I will take part in an English contest. I hope I will win a prize. (hợp) |
| Do you think phones are good for children? | No, I don't think so, because children will addicted games and don't talk with their parent. | No, I don't think so, because children will play games and don't talk with their parents. (hợp) | No, I don't think so, because children will become addicted to games and won't talk with their parents. (hợp) |
| What is your favorite season, and why? | Winter is the season I like most because I can wear nice coat and the weather not hot as summer. | Winter is the season I like most because I can wear nice clothes and the weather is not hot as summer. (hợp) | Winter is the season I like the most because I can wear nice coats and the weather is not as hot as in summer. (hợp) |

## Giới hạn

- Các bộ kiểm tra do AI soạn. Chưa có giáo viên hay người bản ngữ kiểm lại, và chưa có câu của người học thật.
- Mỗi câu chỉ được tính đúng khi khớp một đáp án mẫu, nên vài cách sửa hợp lý khác vẫn bị tính sai.
- Các bộ từ test đến test6 đã được dùng để chọn hướng hoặc bổ sung dữ liệu, nên điểm của lần train sau trên các bộ đó không còn khách quan. Muốn dùng lỗi ở test7 để train tiếp thì cần một bộ mới.
- Các lần train Qwen3 0.6B trên dữ liệu của lần 3 dừng giữa chừng vì lỗi Metal, sau đó được cho dừng hẳn để tập trung vào Nano. Vì vậy chưa biết model lớn hơn có đạt mốc hay không.
