// Spoken prompt, reply with a gap, accepted completions, explanation
// Permanent numeric keys preserve the original audio and error IDs.
const missions = Object.values({
  0: [
    'Chuyến bay bị hủy',
    [
      "I'm afraid the last flight has been cancelled due to heavy fog.",
      'Would it be possible to ___ me on the first flight tomorrow?',
      'rebook|put',
      'Rebook someone on a flight là đặt lại chuyến cho ai đó.'
    ],
    [
      "There's a seat at six, but you'd have to change planes in Denver.",
      "I'd rather ___ a direct flight, even if it leaves later.",
      'take|book|catch',
      'Sau would rather dùng động từ nguyên mẫu không có to.'
    ],
    [
      'The next direct flight leaves at noon. Shall I confirm it?',
      "Yes, as long as I won't be ___ any extra fees.",
      'charged',
      'Be charged a fee là bị tính phí. As long as nêu điều kiện.'
    ]
  ],
  1: [
    'Khách sạn hết phòng',
    [
      "We can't find your booking. Could it be under a different name?",
      "It should be under Tran. Here's the email you sent to ___ it.",
      'confirm|verify',
      'To confirm diễn tả mục đích xác nhận đặt phòng.'
    ],
    [
      "I see the problem. We've accidentally given your room to another guest.",
      'Had I known earlier, I would ___ booked somewhere else.',
      'have',
      'Had I known = If I had known. Mệnh đề kết quả dùng would have + phân từ.'
    ],
    [
      'We can move you to our sister hotel across town.',
      'Would you mind ___ the cost of the taxi?',
      'covering|paying',
      'Mind đi với V-ing. Cover the cost nghĩa là chi trả.'
    ]
  ],
  2: [
    'Thương lượng hạn chót',
    [
      'The client wants the entire dashboard ready by Friday instead of next Tuesday.',
      'We could meet that deadline provided ___ we cut the scope.',
      'that',
      'Provided that diễn tả điều kiện để cam kết có hiệu lực.'
    ],
    [
      'Which features would you suggest leaving out of the first release?',
      "I'd recommend ___ the export feature until next week.",
      'postponing|delaying|deferring',
      'Recommend + V-ing. Defer nghĩa là hoãn lại.'
    ],
    [
      'All right, but what if the client insists on keeping everything?',
      "In that case, we'll have to push the deadline ___ by two days.",
      'back',
      'Push back a deadline là lùi hạn chót.'
    ]
  ],
  3: [
    'Xử lý khiếu nại',
    [
      'My account was charged twice, even though I only placed one order.',
      "I'm sorry about that. Let me look ___ it right away.",
      'into',
      'Look into là tìm hiểu nguyên nhân.'
    ],
    [
      'Your colleague promised a refund last week, but nothing has shown up yet.',
      'The refund appears to ___ been sent to your old card.',
      'have',
      'To have been sent diễn tả hành động bị động xảy ra trước thời điểm nói.'
    ],
    [
      'I no longer have access to that card. What happens now?',
      "I'll get in touch with the bank and keep you ___ of any changes.",
      'informed|notified|advised',
      'Keep someone informed of something là cập nhật tình hình cho ai đó.'
    ]
  ]
});

// UI
// Permanent numeric keys preserve the original audio and error IDs.
const repairs = Object.values({
  0: [
    'If I would have known, I would have called.',
    'If I had known, I would have called.',
    'Điều kiện trái với quá khứ dùng if + had + phân từ.'
  ],
  1: [
    'I look forward to hear from you.',
    'I look forward to hearing from you.',
    'To trong look forward to là giới từ, theo sau là V-ing.'
  ],
  2: [
    'She suggested to postpone the meeting.',
    'She suggested postponing the meeting.',
    'Suggest đi với V-ing khi đề xuất một hành động.'
  ],
  3: [
    'Not only he missed the train, but he also lost his ticket.',
    'Not only did he miss the train, but he also lost his ticket.',
    'Not only đứng đầu mệnh đề cần đảo trợ động từ lên trước chủ ngữ.'
  ],
  4: [
    "I'd rather you don't tell anyone.",
    "I'd rather you didn't tell anyone.",
    'Would rather + chủ ngữ khác + quá khứ đơn diễn đạt mong muốn hiện tại.'
  ],
  5: [
    'By Friday, we will have finish the report.',
    'By Friday, we will have finished the report.',
    'Tương lai hoàn thành dùng will have + phân từ.'
  ],
  6: [
    'Despite of the rain, we left on time.',
    'Despite the rain, we left on time.|In spite of the rain, we left on time.',
    'Dùng despite hoặc in spite of.'
  ],
  7: [
    'Could you tell me where is the station?',
    'Could you tell me where the station is?',
    'Câu hỏi gián tiếp dùng trật tự chủ ngữ rồi động từ.'
  ],
  8: [
    'The equipment need to be replaced.',
    'The equipment needs to be replaced.',
    'Equipment không đếm được, động từ chia số ít.'
  ],
  9: [
    "It's high time we leave.",
    "It's high time we left.",
    "Sau it's high time dùng quá khứ đơn để nói việc nên làm ngay."
  ],
  10: [
    'No sooner had we arrived when it started raining.',
    'No sooner had we arrived than it started raining.',
    'No sooner đi cùng than.'
  ],
  11: [
    "I wish I didn't send that email yesterday.",
    "I wish I hadn't sent that email yesterday.|I wish I had not sent that email yesterday.",
    'Nuối tiếc một việc đã xảy ra dùng wish + quá khứ hoàn thành.'
  ]
});
const turns = missions.flatMap((m) => m.slice(1));
const reply = (i) => turns[i][1].replace('___', turns[i][2].split('|')[0]);
const bank = {};
turns.forEach(([prompt, line, answer, why], i) => {
  bank['m' + i] = {
    title: missions[Math.floor(i / 3)][0],
    sound: 56 + i * 2,
    question: line,
    answer,
    why,
    prompt,
    full: reply(i)
  };
  for (const side of [0, 1]) {
    const sound = 56 + i * 2 + side;
    bank['d' + sound] = {
      title: 'Chép chính tả',
      sound,
      question: 'Nghe và viết lại toàn bộ câu.',
      answer: side ? reply(i) : prompt,
      why
    };
  }
});
repairs.forEach(
  ([question, answer, why], i) =>
    (bank['r' + i] = { title: 'Sửa lỗi', question, answer, why })
);
const range = (prefix, n, base = 0) =>
  Array.from({ length: n }, (_, i) => prefix + (base + i));
const shuffled = (keys) =>
  keys
    .map((key) => [Math.random(), key])
    .sort((a, b) => a[0] - b[0])
    .map((pair) => pair[1]);
const mistakes = () => Object.keys(state.errors || {}).filter((id) => bank[id]);
function challengeHub() {
  const best = state.best || {};
  const cards = [
    ['Chép chính tả', '6 câu dài ngẫu nhiên · 24 bản thu', 'dict'],
    ['Sửa lỗi ngữ pháp', 'Viết lại nguyên câu · 12 câu', 'repair'],
    ['Thi tổng hợp', '9 câu · Hội thoại, nghe và viết', 'exam'],
    ['Sổ lỗi', mistakes().length + ' câu cần luyện lại', 'retry']
  ];
  return `<section class="arena"><em>THỬ THÁCH NÂNG CAO</em><h1>Bạn xử lý thế nào?</h1><p>Nghe tình huống, tự viết câu trả lời và xem giải thích sau mỗi lượt.</p>
 <div class="modes">${cards
   .map(([name, desc, mode]) =>
     button(
       `<b>${name}</b><small>${desc}</small>${
         best[mode] ? 'Kỷ lục ' + best[mode] : ''
       }`,
       "launch('" + mode + "')",
       'mode'
     )
   )
   .join('')}</div></section>
 <section><h2>Hội thoại ba lượt</h2>${missions
   .map(([name], i) =>
     button(
       `<i>0${i + 1}</i><span>${name}<small>${
         best[i] ? 'Kỷ lục ' + best[i] : 'Nghe và điền từ còn thiếu'
       }</small></span> →`,
       'launch(' + i + ')',
       'item'
     )
   )
   .join('')}</section>`;
}
let round;
function launch(mode) {
  const priority = (id) => Number(isNewItem('challenge.' + id));
  const newest = (ids) =>
    shuffled(ids).sort((a, b) => priority(b) - priority(a));
  const d = newest(range('d', 24, 56)),
    r = newest(range('r', 12));
  const count = (i) =>
    range('m', 3, i * 3).reduce((n, k) => n + priority(k), 0);
  const mission = shuffled([0, 1, 2, 3]).sort((a, b) => count(b) - count(a))[0];
  const keys =
    typeof mode === 'number'
      ? range('m', 3, mode * 3)
      : mode === 'retry'
        ? mistakes()
        : mode === 'dict'
          ? d.slice(0, 6)
          : mode === 'repair'
            ? r
            : [...range('m', 3, mission * 3), ...r.slice(0, 3)];
  if (mode === 'exam')
    keys.push(
      ...d
        .filter(
          (id) =>
            !keys.includes('m' + Math.floor((Number(id.slice(1)) - 56) / 2))
        )
        .slice(0, 3)
    );
  if (!keys.length) return modal('Sổ lỗi', 'Bạn chưa có câu sai cần ôn.');
  round = { mode, keys, pos: 0, score: 0 };
  challengeStep();
}
function challengeStep() {
  const { pos, keys, score, mode } = round;
  if (pos === keys.length) {
    if (mode !== 'retry') {
      state.best ??= {};
      state.best[mode] =
        Math.max(parseInt(state.best[mode]) || 0, score) + '/' + keys.length;
      save();
    }
    return modal(
      'Kết quả',
      `<h1>${score}/${keys.length} câu đúng</h1><p>${
        mistakes().length
      } câu còn trong sổ lỗi.</p>${
        mistakes().length
          ? button('Luyện lỗi sai', "launch('retry')", 'primary')
          : ''
      } ${button('Làm lại', 'launch(round.mode)')}`
    );
  }
  const id = keys[pos],
    q = bank[id];
  round.answered = false;
  round.fresh = expose('challenge.' + id);
  modal(
    q.title,
    `<em>${round.fresh ? 'ĐỀ MỚI' : 'LUYỆN LẠI'} · LƯỢT ${pos + 1}/${keys.length} · ${score} ĐÚNG</em><progress max="${
      keys.length
    }" value="${pos}"></progress>
 ${
   q.sound != null
     ? button('▶ Nghe', 'playTrack(' + q.sound + ')') +
       ' ' +
       button('0.8×', 'playTrack(' + q.sound + ',.8)')
     : ''
 }
 <p id="audio"></p><h3>${q.question}</h3>
 <form onsubmit="event.preventDefault();grade(this.elements.answer.value)">
 <textarea name="answer" aria-label="Đáp án" autocomplete="off" spellcheck="false" rows="3" placeholder="${
   q.full
     ? 'Điền từ còn thiếu'
     : q.sound
       ? 'Chép lại câu vừa nghe'
       : 'Viết lại cả câu đã sửa'
 }" required></textarea>
 <button class="primary">Chấm bài</button> <button type="button" onclick="grade('')">Bỏ qua</button></form>`
  );
}
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.,?!]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
// Align the learner's words to the model so one omission does not flag the whole sentence.
function highlight(target, value) {
  const expected = target.split(' '),
    actual = norm(value).split(' ').slice(0, 100);
  const rows = Array.from({ length: expected.length + 1 }, () =>
    Array(actual.length + 1).fill(0)
  );
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j <= actual.length; j++) {
      rows[i][j] =
        norm(expected[i - 1]) === actual[j - 1]
          ? rows[i - 1][j - 1] + 1
          : Math.max(rows[i - 1][j], rows[i][j - 1]);
    }
  let i = expected.length,
    j = actual.length;
  while (i) {
    if (j && norm(expected[i - 1]) === actual[j - 1]) {
      i--;
      j--;
    } else if (j && rows[i][j - 1] > rows[i - 1][j]) j--;
    else {
      i--;
      expected[i] = '<mark>' + expected[i] + '</mark>';
    }
  }
  return expected.join(' ');
}
function grade(value) {
  if (round.answered) return;
  round.answered = true;
  const id = round.keys[round.pos++],
    q = bank[id];
  const ok = q.answer.split('|').some((a) => norm(a) === norm(value));
  logAttempt(
    'challenge.' + id,
    'write',
    !value.trim() ? 'skipped' : ok ? 'correct' : 'incorrect',
    q.sound == null ? 'text' : q.full ? 'mixed' : 'audio',
    'none',
    1,
    round.fresh
  );
  state.errors ??= {};
  if (ok) {
    round.score++;
    delete state.errors[id];
    if (!state.dates.includes(day())) state.dates.push(day());
  } else state.errors[id] = true;
  save();
  modal(
    ok ? 'Chính xác!' : 'Chưa khớp đáp án',
    foxReaction(ok ? 'happy' : 'thinking', ok ? 'Bạn làm được rồi!' : 'Cùng xem lại nhé!') + `
 ${q.prompt ? '<p>' + q.prompt + '</p>' : ''}
 <div class="bubble mine">${
   q.full ||
   (ok ? q.answer.split('|')[0] : highlight(q.answer.split('|')[0], value))
 }</div>
 <small>Bạn viết</small><p id="written"></p>
 ${
   q.full || q.answer.includes('|')
     ? '<p>Đáp án mẫu · ' + q.answer.split('|').join(' / ') + '</p>'
     : ''
 }
 <p>${q.why}</p><p id="audio"></p>
 ${
   q.sound
     ? button(
         '▶ Nghe mẫu',
         'playTrack(' + (q.full ? q.sound + 1 : q.sound) + ')'
       )
     : ''
 }
 ${button(
   round.pos === round.keys.length ? 'Kết quả' : 'Tiếp theo →',
   'challengeStep()',
   'primary'
 )}`
  );
  document.querySelector('#written').textContent = value || 'Đã bỏ qua';
}
