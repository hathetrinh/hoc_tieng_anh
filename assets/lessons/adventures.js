const adventures = {
  key: {
    title: 'Chìa khóa trước giờ diễn',
    icon: '🗝️',
    intro:
      'Còn ba phút nữa là mở màn. Cửa phòng đạo cụ vẫn khóa. Một thành viên trong đoàn gửi cho bạn lời nhắn.',
    cue: "Hi! You're new here, right? What do I call you?",
    question: 'Bạn sẽ tìm ai để lấy chìa khóa phòng đạo cụ?',
    voices: ['af_heart', 'am_michael', 'af_heart'],
    clues: [
      "I'm Mia. I gave the prop room key to the person with the red bag.",
      "I'm Noah. The red bag is mine. I just passed the key to the drummer.",
      "I'm Ruby. I play the drums. I'll be by the stage door until the show starts."
    ],
    options: ['Noah', 'Ruby', 'Mia'],
    hints: [
      'Noah từng nhận chìa. Nghe tiếp xem bạn ấy vừa chuyển chìa cho ai.',
      '',
      'Mia đã đưa chìa cho người đeo túi đỏ. Hãy tìm người đó trước.'
    ],
    answer: 'Ruby',
    prompt:
      'Ai đã chuyển chìa cho ai? Hãy kể lại bằng tiếng Anh, rồi nói bạn sẽ đến đâu.',
    model:
      "Mia gave Noah the key. He passed it to Ruby, the drummer. She's by the stage door.",
    ending:
      'Ruby đưa bạn chìa khóa bên cửa sân khấu. Bạn kịp mang đạo cụ ra trước khi màn kéo lên.'
  },
  lunch: {
    title: 'Bữa trưa đầu tiên',
    icon: '🥪',
    intro:
      'Hôm nay bạn mới vào công ty. Một đồng nghiệp rủ bạn ăn trưa. Bạn cần tìm người phụ trách đặt món cho nhóm.',
    cue: 'Welcome to our team! Can I get your name?',
    question: 'Bạn cần nhắn lựa chọn món ăn cho ai?',
    voices: ['am_michael', 'af_heart', 'am_michael'],
    clues: [
      "I'm Ben. The person at the window seat takes our lunch orders today.",
      "I'm Lily. I usually sit by the window, but today I swapped seats with Max.",
      "I'm Max. I'm sitting by the window today. Send me a message before noon."
    ],
    options: ['Lily', 'Ben', 'Max'],
    hints: [
      'Lily thường ngồi gần cửa sổ. Hôm nay có gì thay đổi?',
      'Ben cho biết vị trí của người đặt món. Nghe xem hôm nay ai ngồi ở đó.',
      ''
    ],
    answer: 'Max',
    prompt:
      'Ai ngồi gần cửa sổ hôm nay? Hãy kể lại bằng tiếng Anh và nói khi nào cần nhắn tin.',
    model:
      "Lily swapped seats with Max. He's by the window today. I'll message him before noon.",
    ending:
      'Max nhận được tin nhắn trước giờ chốt đơn. Đến trưa, cả nhóm đã chừa cho bạn một chỗ.'
  }
};
