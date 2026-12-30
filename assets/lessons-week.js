// Each slot pairs an existing recorded cue with the learner's reply.
// Each quiz lists the correct answer first. The view varies its position.
const starterWeek = [
  {
    title: 'My first morning', vi: 'Chào đồng nghiệp mới', slot: 0,
    words: [['morning', 'buổi sáng'], ['team', 'nhóm'], ['welcome', 'chào mừng']],
    listen: ['Sam đang làm gì?', 'Chào đón bạn vào nhóm', 'Hỏi giờ làm', 'Chào tạm biệt'],
    story: 'It is my first morning at work. Sam says, “Welcome to the team!” We have tea together before our first meeting.',
    read: ['What do they do before the meeting?', 'Have tea', 'Go home', 'Buy lunch'],
    write: ['Chào buổi sáng', 'Giới thiệu tên', 'Bày tỏ niềm vui khi gặp nhóm'],
    sample: 'Good morning! My name is Mai. I’m happy to meet the team.',
    tip: 'Dùng “My name is” trước tên của bạn.'
  },
  {
    title: 'A little about me', vi: 'Giới thiệu bản thân', slot: 3,
    words: [['from', 'đến từ'], ['live', 'sống'], ['city', 'thành phố']],
    listen: ['Người kia muốn biết gì?', 'Quê bạn ở đâu', 'Bạn tên gì', 'Bạn làm nghề gì'],
    story: 'I am from Hue. I now live in a big city called Da Nang. On Sundays I take the train back to Hue to see my family.',
    read: ['Where does the writer live now?', 'Da Nang', 'Hue', 'Hanoi'],
    write: ['Bạn đến từ đâu?', 'Hiện sống ở đâu?', 'Bạn thích gì ở nơi đó?'],
    sample: 'I’m from Hue. I live in Da Nang. I love the beach here.',
    tip: '“From” chỉ nơi xuất thân, “live in” chỉ nơi đang sống.'
  },
  {
    title: 'At the café', vi: 'Gọi đồ uống', slot: 4,
    words: [['coffee', 'cà phê'], ['milk', 'sữa'], ['sugar', 'đường']],
    listen: ['Nhân viên đang hỏi gì?', 'Bạn muốn gọi gì', 'Bạn trả bằng thẻ không', 'Bạn đến từ đâu'],
    story: 'I order a coffee with milk. Sam wants tea with sugar. We sit outside and watch the buses go by.',
    read: ['What does Sam add to his tea?', 'Sugar', 'Milk', 'Coffee'],
    write: ['Chào nhân viên', 'Gọi một đồ uống', 'Nói bạn muốn thêm gì'],
    sample: 'Hello! I’d like a coffee, please. Can I have some milk?',
    tip: '“I’d like” là cách gọi món lịch sự.'
  },
  {
    title: 'At the market', vi: 'Hỏi giá và thanh toán', slot: 7,
    words: [['card', 'thẻ'], ['cash', 'tiền mặt'], ['pay', 'thanh toán']],
    listen: ['Món hàng giá bao nhiêu?', '12 đô la', '20 đô la', '2 đô la'],
    story: 'I buy a bag for twelve dollars. I want to pay by card, but the shop only takes cash. Sam lends me the money.',
    read: ['How does the writer pay?', 'In cash', 'By card', 'By phone'],
    write: ['Nói bạn thích món đồ nào', 'Hỏi giá', 'Hỏi có thể trả bằng thẻ không'],
    sample: 'I like this bag. How much is it? Can I pay by card?',
    tip: 'Dùng “by card” khi trả bằng thẻ và “in cash” khi trả tiền mặt.'
  },
  {
    title: 'Finding my way', vi: 'Hỏi đường đến nhà ga', slot: 9,
    words: [['station', 'nhà ga'], ['park', 'công viên'], ['past', 'qua khỏi']],
    listen: ['Địa điểm cần tìm ở đâu?', 'Ngay qua công viên', 'Trong công viên', 'Cạnh khách sạn'],
    story: 'Walk past the park. You will see a small café on the left. The station is next to the café, across from a bank.',
    read: ['What is next to the station?', 'A café', 'A school', 'A hotel'],
    write: ['Gọi người đi đường một cách lịch sự', 'Hỏi nhà ga ở đâu', 'Hỏi có xa không'],
    sample: 'Excuse me. Where is the station? Is it far from here?',
    tip: 'Bắt đầu với “Excuse me” khi cần hỏi người lạ.'
  },
  {
    title: 'At the hotel', vi: 'Nhận phòng khách sạn', slot: 11,
    words: [['room', 'phòng'], ['key', 'chìa khóa'], ['breakfast', 'bữa sáng']],
    listen: ['Nhân viên đưa bạn vật gì?', 'Chìa khóa phòng', 'Hóa đơn', 'Thực đơn'],
    story: 'I get the key to my room at six in the evening. Breakfast starts at seven in the morning. I set my alarm for half past six.',
    read: ['When does breakfast start?', '7 a.m.', '6 p.m.', '6:30 a.m.'],
    write: ['Chào lễ tân', 'Nói bạn đã đặt phòng', 'Hỏi giá phòng có gồm bữa sáng không'],
    sample: 'Hi! I have a reservation. Is breakfast included?',
    tip: '“I have a reservation” nghĩa là bạn đã đặt chỗ trước.'
  },
  {
    title: 'Making plans', vi: 'Hẹn giờ gọi điện', slot: 17,
    words: [['call', 'cuộc gọi'], ['free', 'rảnh'], ['tomorrow', 'ngày mai']],
    listen: ['Người kia muốn bạn đề xuất gì?', 'Giờ hẹn', 'Địa điểm', 'Chủ đề'],
    story: 'Sam is free tomorrow morning. We plan a call at ten. After the call, I will write a short email to the team.',
    read: ['What will the writer do after the call?', 'Write an email', 'Meet Sam', 'Buy a phone'],
    write: ['Đề nghị gọi điện', 'Hỏi người kia có rảnh ngày mai không', 'Đề xuất một giờ cụ thể'],
    sample: 'Let’s have a call. Are you free tomorrow? Does ten work for you?',
    tip: '“Does ten work for you?” hỏi xem 10 giờ có thuận tiện không.'
  }
];

// The blank marks the target word. Keep examples independent of the lesson quiz.
const recallExamples = {
  morning: 'I walk to work every ___.',
  team: 'Our ___ has five people.',
  welcome: 'We ___ new students every Monday.',
  from: 'Where are you ___?',
  live: 'I ___ near the river.',
  city: 'Hanoi is a busy ___.',
  coffee: 'Would you like tea or ___?',
  milk: 'Do you want ___ in your tea?',
  sugar: 'This cake needs a little more ___.',
  card: 'Can I use my credit ___?',
  cash: 'I only have coins. Can I pay in ___?',
  pay: 'How much should I ___?',
  station: 'Meet me at the train ___.',
  park: 'We have a picnic in the ___.',
  past: 'Walk ___ the bank and turn left.',
  room: 'I booked a ___ for two nights.',
  key: 'I need a ___ to open the door.',
  breakfast: 'I eat ___ at seven every morning.',
  call: 'I missed a ___ from my sister.',
  free: 'Are you ___ after work?',
  tomorrow: 'I can’t come today. How about ___?'
};
