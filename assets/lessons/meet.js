const meetLesson = {
  goal: 'meet.exchange-names',
  version: 1,
  transfer: {
    id: 'transfer',
    speaker: 'Alex',
    cue: "Welcome aboard! I'm Alex. What should I call you?",
    required: ['introduce'],
    sample: "You can call me Linh."
  },
  practice: [
    {
      id: 'welcome',
      cue: "Hi! What's your name?",
      named: false,
      required: ['introduce', 'ask'],
      sample: "I'm Linh. What's your name?",
      tip: 'Bạn ấy chưa xưng tên. Sau khi nói tên mình, hãy hỏi tên bạn ấy.',
      followUp: "I'm Ben. Nice to meet you, Linh!"
    },
    {
      id: 'partner',
      speaker: 'Kim',
      cue: "Hi, I'm Kim. What's your name?",
      named: true,
      required: ['introduce'],
      sample: "My name's Linh. Nice to meet you, Kim!",
      tip: 'Kim đã nói tên rồi. Bạn chỉ cần giới thiệu mình, có thể chào thêm.',
      followUp: "Nice to meet you too!"
    }
  ]
};
