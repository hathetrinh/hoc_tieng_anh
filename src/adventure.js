const storyStages = [
  'Làm quen',
  'Tin nhắn 1',
  'Tin nhắn 2',
  'Tin nhắn 3',
  'Chọn người',
  'Kể lại',
  'Đã hoàn tất'
];

function storyPanel() {
  return `<section class="stories">
    <em>DAILY ADVENTURE · NGÀY 3–6</em>
    <h2>Nghe tin nhắn, tìm đúng người</h2>
    <p>Giới thiệu mình, hỏi tên và lần theo ba manh mối.</p>
    <div class="story-list">${Object.entries(adventures)
      .map(([key, story]) => {
        const progress = state.stories?.[key];
        const label = !progress
          ? 'Bắt đầu'
          : progress.stage === 6
            ? 'Xem kết quả'
            : 'Tiếp tục';
        return button(
          `<span aria-hidden="true">${story.icon}</span><span>${story.title}
        <small>${label} · ${progress ? storyStages[progress.stage] : '3–5 phút'}</small></span><span aria-hidden="true">→</span>`,
          "openStory('" + key + "')",
          'story-tile'
        );
      })
      .join('')}</div>
  </section>`;
}

function storyGreeting(key, review = false) {
  const story = adventures[key];
  meetFresh = undefined;
  writeMeet(0, false, false, {
    id: key,
    cue: story.cue,
    required: ['introduce', 'ask'],
    sample: "I'm Linh. What's your name?",
    story,
    review
  });
}

function storyGreetingResult(turn, result) {
  if (result === 'incorrect') return '';
  if (turn.review) return button('Hoàn tất', 'box.close()');
  const key = turn.id;
  if (result === 'correct') state.stories[key].stage = 1;
  const label =
    result === 'correct'
      ? 'Mở tin nhắn đầu tiên →'
      : 'Đã tự đối chiếu · Tiếp tục';
  return button(label, "openStory('" + key + "',1)", 'primary');
}

function playStory(key, number) {
  playTrack(key + '-' + number, 1, 'story', () => {
    expose('story.' + key + '.' + number);
  });
}

function storyTranscript(key, number, details) {
  if (details.open) expose('story.' + key + '.' + number);
}

function storyMessage(key, number, line) {
  return `<div class="bubble">
    ${button('▶ Nghe tin ' + number, "playStory('" + key + "'," + number + ')')}
    <details ontoggle="storyTranscript('${key}',${number},this)"><summary>Xem lời thoại</summary>
      <p lang="en">${line}</p></details></div>`;
}

function openStory(key, stage = state.stories?.[key]?.stage ?? 0) {
  const story = adventures[key];
  state.stories ??= {};
  const record = (state.stories[key] ??= { stage: 0, misses: 0 });
  record.stage = stage;
  save();
  if (!stage) return storyGreeting(key);
  const go = (label, n, style = 'light') =>
    button(label, "openStory('" + key + "'," + n + ')', style);
  const heading = `<em>${storyStages[stage]}</em><p id="audio" role="status"></p>`;
  let body;
  if (stage <= 3) {
    body = `<p>${story.question}</p>
      <progress aria-label="Tin nhắn" value="${stage}" max="3"></progress>
      ${storyMessage(key, stage, story.clues[stage - 1])}
      <p id="story-tip" role="status"></p>
      ${button(stage === 3 ? 'Chọn người →' : 'Tin tiếp theo →', "nextMessage('" + key + "')", 'primary')}
      ${stage > 1 ? go('Tin trước', stage - 1) : ''}`;
  } else if (stage === 4) {
    body = `<h3>${story.question}</h3>
      <div class="daily-options">${story.options
        .map((option, i) =>
          button(option, "choosePerson('" + key + "'," + i + ')')
        )
        .join('')}</div>
      <p role="status" id="story-tip"></p>
      <details><summary>Nghe lại ba tin nhắn</summary>
      ${story.clues.map((line, i) => storyMessage(key, i + 1, line)).join('')}</details>`;
  } else if (stage === 5) {
    body = `<h3>Bạn đã tìm đúng người!</h3><p>${story.prompt}</p>
      <p>Tự nói hoặc viết nháp khi lời thoại đang ẩn. Bản nháp không được lưu.</p>
      <textarea id="story-notes" aria-label="Bản nháp tiếng Anh" placeholder="Có thể để trống" rows="3" autocomplete="off"></textarea>
      ${button('Xem lời giải và đối chiếu', "finishStory('" + key + "')", 'primary')}`;
  } else {
    expose('story.' + key + '.4');
    body = `<h3>${story.answer}</h3><p>${story.ending}</p>
      <p id="story-draft" hidden></p><div class="bubble mine" lang="en">${story.model}</div>
      ${button('▶ Nghe kể lại', "playStory('" + key + "',4)")}
      <p>Đã giải đúng sau ${record.misses + 1} lần chọn. Phần kể lại do bạn tự đối chiếu, chưa chấm kỹ năng nói.</p>
      ${button('Hoàn tất', 'box.close()', 'primary')}
      ${button('Chơi lại', "replayStory('" + key + "')")}`;
  }
  modal(story.title, heading + body);
}

function nextMessage(key) {
  const stage = state.stories[key].stage;
  if (!state.seen?.['story.' + key + '.' + stage]) {
    document.querySelector('#story-tip').textContent =
      'Hãy nghe hoặc mở lời thoại trước khi tiếp tục.';
    return;
  }
  openStory(key, stage + 1);
}

function choosePerson(key, option) {
  const story = adventures[key];
  const record = state.stories[key];
  if (record.stage !== 4) return;
  if (story.options[option] === story.answer) return openStory(key, 5);
  record.misses++;
  document.querySelector('#story-tip').textContent = story.hints[option];
  save();
}

function finishStory(key) {
  if (state.stories[key].stage !== 5) return;
  if (!state.dates.includes(day())) state.dates.push(day());
  const draft = document.querySelector('#story-notes').value?.trim();
  openStory(key, 6);
  if (draft) {
    const note = document.querySelector('#story-draft');
    note.textContent = 'Bạn viết · ' + draft;
    note.hidden = false;
  }
}

function replayStory(key) {
  state.stories[key].misses = 0;
  stamp('stories', key);
  openStory(key, 0);
}
