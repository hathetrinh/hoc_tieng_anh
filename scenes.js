// The legacy slot is permanent. It also identifies the original MP3 files.
const course = [
  {"slot": 0, "id": "greet.morning", "version": 1, "cue": "Morning! Welcome to the team.", "en": "Good morning!", "vi": "Chào buổi sáng!"},
  {"slot": 1, "id": "greet.meet", "version": 1, "cue": "I'm Sam, your new teammate.", "en": "Nice to meet you.", "vi": "Rất vui được gặp bạn."},
  {"slot": 2, "id": "introduce.name", "version": 1, "cue": "Hi! What's your name?", "en": "My name is Anna.", "vi": "Tên tôi là Anna."},
  {"slot": 3, "id": "introduce.origin", "version": 1, "cue": "Where are you from?", "en": "I am from Vietnam.", "vi": "Tôi đến từ Việt Nam."},
  {"slot": 4, "id": "drinks.coffee", "version": 1, "cue": "What would you like?", "en": "I'd like a coffee, please.", "vi": "Cho tôi một ly cà phê."},
  {"slot": 5, "id": "drinks.decline", "version": 1, "cue": "Anything else?", "en": "No, thank you.", "vi": "Không, cảm ơn."},
  {"slot": 6, "id": "shop.price", "version": 1, "cue": "I like this one too.", "en": "How much is this?", "vi": "Cái này giá bao nhiêu?"},
  {"slot": 7, "id": "shop.card", "version": 1, "cue": "That's twelve dollars.", "en": "Can I pay by card?", "vi": "Tôi trả bằng thẻ được không?"},
  {"slot": 8, "id": "directions.station", "version": 1, "cue": "You look lost. Can I help?", "en": "Where is the station?", "vi": "Nhà ga ở đâu?"},
  {"slot": 9, "id": "directions.distance", "version": 1, "cue": "It's just past the park.", "en": "Is it far from here?", "vi": "Từ đây đến đó có xa không?"},
  {"slot": 10, "id": "hotel.reservation", "version": 1, "cue": "Welcome! How can I help?", "en": "I have a reservation.", "vi": "Tôi đã đặt phòng."},
  {"slot": 11, "id": "hotel.breakfast", "version": 1, "cue": "Here's your room key.", "en": "Is breakfast included?", "vi": "Giá đã bao gồm bữa sáng chưa?"},
  {"slot": 12, "id": "airport.gate", "version": 1, "cue": "Which gate are you looking for?", "en": "Where is gate five?", "vi": "Cửa số năm ở đâu?"},
  {"slot": 13, "id": "airport.time", "version": 1, "cue": "Your flight leaves at six.", "en": "Is my flight on time?", "vi": "Chuyến bay của tôi có đúng giờ không?"},
  {"slot": 14, "id": "chat.weekend", "version": 1, "cue": "Hey, happy Monday!", "en": "How was your weekend?", "vi": "Cuối tuần của bạn thế nào?"},
  {"slot": 15, "id": "chat.work", "version": 1, "cue": "I'm pretty busy today.", "en": "What are you working on?", "vi": "Bạn đang làm gì vậy?"},
  {"slot": 16, "id": "schedule.free", "version": 1, "cue": "Let's schedule a call.", "en": "Are you free tomorrow?", "vi": "Ngày mai bạn có rảnh không?"},
  {"slot": 17, "id": "schedule.ten", "version": 1, "cue": "Sure. What time?", "en": "Does ten work for you?", "vi": "Mười giờ có tiện cho bạn không?"},
  {"slot": 18, "id": "call.sound", "version": 1, "cue": "Your microphone was off.", "en": "Can you hear me?", "vi": "Bạn nghe thấy tôi không?"},
  {"slot": 19, "id": "call.repeat", "version": 1, "cue": "The deadline is next Thursday.", "en": "Could you say that again?", "vi": "Bạn nói lại được không?"},
  {"slot": 20, "id": "support.file", "version": 1, "cue": "Do you need a hand?", "en": "Could you check this file?", "vi": "Bạn kiểm tra tệp này giúp tôi được không?"},
  {"slot": 21, "id": "support.when", "version": 1, "cue": "I'll email you the report.", "en": "When can you send it?", "vi": "Khi nào bạn gửi được?"},
  {"slot": 22, "id": "status.track", "version": 1, "cue": "How's the project going?", "en": "We are on track.", "vi": "Chúng ta đang đúng tiến độ."},
  {"slot": 23, "id": "status.delay", "version": 1, "cue": "Can you finish by Friday?", "en": "I need another day.", "vi": "Tôi cần thêm một ngày."},
  {"slot": 24, "id": "opinion.agree", "version": 1, "cue": "I think we need more time.", "en": "I see your point.", "vi": "Tôi hiểu ý bạn."},
  {"slot": 25, "id": "opinion.earlier", "version": 1, "cue": "We're running out of time.", "en": "What if we start earlier?", "vi": "Nếu chúng ta bắt đầu sớm hơn thì sao?"},
  {"slot": 26, "id": "close.steps", "version": 1, "cue": "That covers everything.", "en": "What are the next steps?", "vi": "Các bước tiếp theo là gì?"},
  {"slot": 27, "id": "close.summary", "version": 1, "cue": "Who can take notes today?", "en": "I'll send a summary.", "vi": "Tôi sẽ gửi bản tóm tắt."},
];
const topics = {
  greet: ["👋", "Chào hỏi", "Chào một người mới gặp"],
  introduce: ["🙋", "Giới thiệu bản thân", "Nói tên và quê hương"],
  drinks: ["☕", "Gọi đồ uống", "Gọi món và từ chối lịch sự"],
  shop: ["🛍️", "Mua sắm", "Hỏi giá và thanh toán"],
  directions: ["🗺️", "Hỏi đường", "Tìm đường tới nhà ga"],
  hotel: ["🏨", "Nhận phòng", "Trao đổi với lễ tân"],
  airport: ["✈️", "Ở sân bay", "Tìm cửa lên máy bay"],
  chat: ["💬", "Mở lời", "Bắt chuyện với đồng nghiệp"],
  schedule: ["🗓️", "Đặt lịch", "Thống nhất giờ họp"],
  call: ["💻", "Họp trực tuyến", "Xử lý sự cố âm thanh"],
  support: ["📩", "Nhờ hỗ trợ", "Đề nghị đồng nghiệp giúp đỡ"],
  status: ["⏳", "Báo tiến độ", "Trao đổi về hạn chót"],
  opinion: ["💡", "Đưa ra ý kiến", "Góp ý trong cuộc họp"],
  close: ["🤝", "Chốt công việc", "Thống nhất bước tiếp theo"],
};

function buildCourse(rows) {
  const ordered = [...rows].sort((a, b) => a.slot - b.slot);
  if (ordered.length !== 28 || new Set(rows.map(r => r.id)).size !== rows.length ||
      ordered.some((r, k) => r.slot !== k)) throw new Error('Invalid course IDs');
  const lessons = [];
  for (const row of ordered) {
    if (row.slot % 2 === 0) lessons.push([...topics[row.id.split('.')[0]]]);
    lessons.at(-1).push(row.en, row.vi);
  }
  return { ordered, lessons, cues: ordered.map(row => row.cue) };
}
const { ordered: cardsBySlot, lessons, cues } = buildCourse(course);
