// Title, final task, model, two observable criteria, linked practice slot.
const stages = [
  [
    'Làm quen',
    'Gặp bạn mới chưa xưng tên. Hãy để cả hai biết tên nhau.',
    "I'm Lan. What’s your name?",
    'Tự giới thiệu',
    'Hỏi tên người kia',
    2
  ],
  [
    'Cuộc sống',
    'Kể về buổi sáng và buổi tối của bạn.',
    'I cycle to work in the morning. I read at night.',
    'Nêu hai hoạt động',
    'Cho biết thời điểm',
    14
  ],
  [
    'Ăn uống',
    'Gọi trà rồi đổi sang cà phê.',
    'Tea, please. Actually, can I have coffee instead?',
    'Chọn đồ uống',
    'Nói rõ món thay thế',
    4
  ],
  [
    'Mua sắm',
    'Hỏi giá chiếc áo và điều kiện trả hàng.',
    'How much is this shirt? Can I return it if it does not fit?',
    'Hỏi giá',
    'Nêu điều kiện trả hàng',
    6
  ],
  [
    'Di chuyển',
    'Hỏi đường ra ga rồi nhờ đặt xe.',
    'How do I get to the station? Can you book a taxi for me?',
    'Nêu điểm đến',
    'Yêu cầu đặt xe',
    8
  ],
  [
    'Du lịch',
    'Hỏi xe từ sân bay rồi nhận phòng ở khách sạn.',
    'Is there a shuttle to the hotel? I have a booking under Lee.',
    'Tìm phương tiện',
    'Xác nhận đặt phòng',
    10
  ],
  [
    'Kết nối',
    'Hỏi thăm cuối tuần và rủ bạn đi chơi.',
    'How was your weekend? Want to go hiking on Sunday?',
    'Hỏi thăm',
    'Đề xuất hoạt động và thời gian',
    14
  ],
  [
    'Công việc',
    'Cập nhật tiến độ và đề xuất bước tiếp theo.',
    'We are on track. Let’s test the app tomorrow.',
    'Nêu tiến độ',
    'Đề xuất hành động',
    22
  ],
  [
    'Xử lý vấn đề',
    'Báo giao sai hàng và thương lượng đổi hàng.',
    'I ordered blue, but this is red. Could you replace it by Friday?',
    'Nêu điều chưa đúng',
    'Đề xuất cách xử lý và hạn',
    20
  ],
  [
    'Diễn đạt',
    'Kể một trải nghiệm và bảo vệ ý kiến của bạn.',
    'I missed the bus twice last week. I prefer cycling because I can leave anytime.',
    'Kể sự việc cụ thể',
    'Nêu ý kiến và lý do',
    25
  ]
];
const rooms = [
  'Nghe',
  'Nói',
  'Đọc',
  'Viết',
  'Phát âm',
  'Từ vựng',
  'Ngữ pháp',
  'Phản xạ'
];
const cafe = [
  [
    'Welcome! What can I get you?',
    'Gọi trà, sau đó đổi sang cà phê.',
    'tea',
    'coffee'
  ],
  [
    'Hi! What would you like to drink?',
    'Gọi cà phê, sau đó đổi sang trà.',
    'coffee',
    'tea'
  ],
  [
    'Anything to drink today?',
    'Gọi trà, sau đó đổi sang nước lọc.',
    'tea',
    'water'
  ],
  [
    'We’re out of coffee. Can I offer you something else?',
    'Bạn vừa gọi cà phê. Hãy đổi sang nước lọc.',
    'coffee',
    'water'
  ]
];
const library = [
  {
    title: 'Quán góc phố',
    slot: 4,
    phrase: 'Can I have tea instead?',
    parts: [
      [
        'The queue',
        'Mai orders coffee. The machine stops. She asks for tea instead.',
        'Mai nhận món nào?',
        ['Coffee', 'Tea'],
        1
      ],
      [
        'One last cup',
        'The last tea is for Ben. Mai orders water and leaves a note for him.',
        'Mai chọn món nào sau cùng?',
        ['Water', 'Tea'],
        0
      ]
    ],
    recall: [
      'No milk today. Can I have juice instead?',
      'Khách muốn gì?',
      ['Juice', 'Milk'],
      0
    ],
    transfer: [
      'The bakery has no bread. Ask for rice instead.',
      'Can I have rice instead?'
    ]
  },
  {
    title: 'Chuyến tàu cuối',
    slot: 8,
    phrase: 'Is it far from here?',
    parts: [
      [
        'The map',
        'Sam walks past the bank. The station is just behind the café.',
        'Ga ở sau đâu?',
        ['The bank', 'The café'],
        1
      ],
      [
        'The shortcut',
        'The bridge is closed. Sam goes through the park and catches the train.',
        'Sam đi qua đâu?',
        ['The park', 'The bridge'],
        0
      ]
    ],
    recall: [
      'Walk past the library. The stop is behind the hotel.',
      'Điểm dừng nằm sau đâu?',
      ['The library', 'The hotel'],
      1
    ],
    transfer: [
      'You need a pharmacy. Ask where it is and how far away it is.',
      'Where is the pharmacy? Is it far from here?'
    ]
  }
];
