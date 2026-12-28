// Choice indices are stable so a learner can resume on another page load.
const placementSections = [
  {
    name: 'Từ vựng', tip: 'Đoán nghĩa trước khi mở từng từ. Dùng một từ mới trong câu của bạn.',
    items: [
      ['“Window” nghĩa là gì?', ['Cửa sổ', 'Sàn nhà', 'Trần nhà'], 0],
      ['I’m thirsty. I need some ___.', ['bread', 'water', 'sleep'], 1],
      ['“Cheap” trái nghĩa với từ nào?', ['Small', 'Easy', 'Expensive'], 2],
      ['You can borrow books from a ___.', ['library', 'kitchen', 'factory'], 0],
      ['The street is crowded. What does that mean?', ['It is empty.', 'It is closed.', 'There are many people.'], 2],
      ['“Please return the key.” Bạn cần làm gì?', ['Giữ chìa khóa', 'Trả lại chìa khóa', 'Tìm chìa khóa'], 1],
      ['The meeting was postponed until Friday. It was ___.', ['moved to a later date', 'cancelled', 'held early'], 0],
      ['“The bus is reliable.” What can you expect?', ['It is always free.', 'It usually runs on time.', 'It has no seats.'], 1]
    ]
  },
  {
    name: 'Ngữ pháp', tip: 'Khi viết, xác định chủ ngữ và mốc thời gian trước khi chọn dạng động từ.',
    items: [
      ['They ___ my friends.', ['am', 'is', 'are'], 2],
      ['She ___ coffee every morning.', ['drinks', 'drink', 'drinking'], 0],
      ['We meet ___ Monday.', ['at', 'on', 'in'], 1],
      ['Yesterday I ___ to the park.', ['go', 'gone', 'went'], 2],
      ['He didn’t ___ my message.', ['see', 'saw', 'seen'], 0],
      ['This bag is ___ than mine.', ['heavy', 'heavier', 'heaviest'], 1],
      ['I have lived here ___ 2020.', ['for', 'during', 'since'], 2],
      ['If I had more time, I ___ another language.', ['would learn', 'will learning', 'have learn'], 0]
    ]
  },
  {
    name: 'Nghe', tip: 'Nghe lần đầu ở tốc độ thường, kể lại ý chính rồi nghe ở 0.8× để kiểm tra.',
    items: [
      ['Người nói hỏi điều gì?', ['Tuổi', 'Tên', 'Địa chỉ'], 1, 30],
      ['Bạn đang được hỏi về điều gì?', ['Cổng cần tìm', 'Giờ khởi hành', 'Số ghế'], 0, 40],
      ['Chuyến bay khởi hành lúc nào?', ['4 giờ', '5 giờ', '6 giờ'], 2, 41],
      ['Hạn cuối là khi nào?', ['Thứ Ba tuần tới', 'Thứ Năm tuần tới', 'Thứ Năm tuần trước'], 1, 47],
      ['Người nói muốn ai đó làm gì hôm nay?', ['Ghi chép', 'Gửi báo cáo', 'Đặt phòng'], 0, 55]
    ]
  },
  {
    name: 'Đọc', tip: 'Đọc câu hỏi trước. Tìm câu chứa bằng chứng rồi mới chọn đáp án.',
    items: [
      ['Where is the cat?', ['In the garden', 'On the bed', 'Under the table'], 2, 'My cat sleeps under the table. My dog likes the garden.'],
      ['When can you buy bread?', ['Sunday', 'Saturday', 'Monday'], 1, 'Bakery hours · Open Tuesday to Saturday. Closed Sunday and Monday.'],
      ['How did Mia get to work today?', ['By bus', 'By bike', 'On foot'], 0, 'Mia usually cycles to work. It was raining this morning, so she took the bus instead.'],
      ['What time should you arrive?', ['At six', 'At five thirty', 'At five forty-five'], 2, 'The show starts at six. Please arrive fifteen minutes early to collect your tickets.'],
      ['Why did Jo leave a note?', ['To cancel dinner', 'To explain where the food was', 'To ask for a lift'], 1, 'Jo had to leave before her brother got home. She put his dinner in the fridge and left a note so he would know where to find it.']
    ]
  },
  {
    name: 'Viết', items: [
      'Giới thiệu bản thân bằng một câu tiếng Anh.',
      'Kể một việc bạn đã làm hôm qua.',
      'Viết một dự định cho ngày mai và nêu lý do.'
    ]
  },
  {
    name: 'Nói', items: [
      'What do you usually do in the morning?',
      'Tell me about your last weekend.'
    ]
  }
];
