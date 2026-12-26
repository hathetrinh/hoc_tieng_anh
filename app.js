const lessons = [
  [
    '👋',
    'Chào hỏi',
    'Chào một người mới gặp',
    'Good morning!',
    'Chào buổi sáng!',
    'Nice to meet you.',
    'Rất vui được gặp bạn.'
  ],
  [
    '🙋',
    'Giới thiệu bản thân',
    'Nói tên và quê hương',
    'My name is Anna.',
    'Tên tôi là Anna.',
    'I am from Vietnam.',
    'Tôi đến từ Việt Nam.'
  ],
  [
    '☕',
    'Gọi đồ uống',
    'Gọi món và từ chối lịch sự',
    "I'd like a coffee, please.",
    'Cho tôi một ly cà phê.',
    'No, thank you.',
    'Không, cảm ơn.'
  ],
  [
    '🛍️',
    'Mua sắm',
    'Hỏi giá và thanh toán',
    'How much is this?',
    'Cái này giá bao nhiêu?',
    'Can I pay by card?',
    'Tôi trả bằng thẻ được không?'
  ],
  [
    '🗺️',
    'Hỏi đường',
    'Tìm đường tới nhà ga',
    'Where is the station?',
    'Nhà ga ở đâu?',
    'Is it far from here?',
    'Từ đây đến đó có xa không?'
  ],
  [
    '🏨',
    'Nhận phòng',
    'Trao đổi với lễ tân',
    'I have a reservation.',
    'Tôi đã đặt phòng.',
    'Is breakfast included?',
    'Giá đã bao gồm bữa sáng chưa?'
  ],
  [
    '✈️',
    'Ở sân bay',
    'Tìm cửa lên máy bay',
    'Where is gate five?',
    'Cửa số năm ở đâu?',
    'Is my flight on time?',
    'Chuyến bay của tôi có đúng giờ không?'
  ],
  [
    '💬',
    'Mở lời',
    'Bắt chuyện với đồng nghiệp',
    'How was your weekend?',
    'Cuối tuần của bạn thế nào?',
    'What are you working on?',
    'Bạn đang làm gì vậy?'
  ],
  [
    '🗓️',
    'Đặt lịch',
    'Thống nhất giờ họp',
    'Are you free tomorrow?',
    'Ngày mai bạn có rảnh không?',
    'Does ten work for you?',
    'Mười giờ có tiện cho bạn không?'
  ],
  [
    '💻',
    'Họp trực tuyến',
    'Xử lý sự cố âm thanh',
    'Can you hear me?',
    'Bạn nghe thấy tôi không?',
    'Could you say that again?',
    'Bạn nói lại được không?'
  ],
  [
    '📩',
    'Nhờ hỗ trợ',
    'Đề nghị đồng nghiệp giúp đỡ',
    'Could you check this file?',
    'Bạn kiểm tra tệp này giúp tôi được không?',
    'When can you send it?',
    'Khi nào bạn gửi được?'
  ],
  [
    '⏳',
    'Báo tiến độ',
    'Trao đổi về hạn chót',
    'We are on track.',
    'Chúng ta đang đúng tiến độ.',
    'I need another day.',
    'Tôi cần thêm một ngày.'
  ],
  [
    '💡',
    'Đưa ra ý kiến',
    'Góp ý trong cuộc họp',
    'I see your point.',
    'Tôi hiểu ý bạn.',
    'What if we start earlier?',
    'Nếu chúng ta bắt đầu sớm hơn thì sao?'
  ],
  [
    '🤝',
    'Chốt công việc',
    'Thống nhất bước tiếp theo',
    'What are the next steps?',
    'Các bước tiếp theo là gì?',
    "I'll send a summary.",
    'Tôi sẽ gửi bản tóm tắt.'
  ]
];
const main = document.querySelector('main'),
  box = document.querySelector('dialog');
const labels = ['Hôm nay', 'Lộ trình', 'Ôn tập', 'Tiến độ', 'Thử thách'];
const state = progress.read() || {
  goal: 0,
  hard: 0,
  dates: [],
  cards: {}
};
let page = 0,
  route,
  next;
const day = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(v => String(v).padStart(2, '0'))
    .join('-');
};
function save() {
  progress.write(state);
  render();
}
const button = (name, action, style = 'light') =>
  `<button class="${style}" onclick="${action}">${name}</button>`;
function modal(title, html) {
  stopAudio();
  box.innerHTML = `<div class="row"><h2>${title}</h2>${button(
    '×',
    'box.close()'
  )}</div>${html}`;
  box.showModal();
}
function settings() {
  const select = (name, key, items) =>
    `<label>${name}<select id="${key}">${items
      .map(
        (s, i) =>
          `<option value="${i}" ${
            state[key] === i ? 'selected' : ''
          }>${s}</option>`
      )
      .join('')}</select></label>`;
  modal(
    'Lộ trình của bạn',
    select('Mục tiêu', 'goal', [
      'Giao tiếp hằng ngày',
      'Du lịch',
      'Công việc'
    ]) +
      select('Cách luyện', 'hard', [
        'Mất gốc · Chọn câu đúng',
        'Nâng cao · Tự viết câu'
      ]) +
      button('Lưu lộ trình', 'applySettings()', 'primary')
  );
}
function applySettings() {
  for (const key of ['goal', 'hard'])
    state[key] = Number(document.getElementById(key).value);
  page = 0;
  box.close();
  save();
}
document.querySelector('#settings').onclick = settings;
const complete = id => [0, 1].every(k => state.cards[id * 2 + k]);
const due = () =>
  Object.keys(state.cards)
    .map(Number)
    .filter(k => state.cards[k].date <= day())
    .sort((a, b) => state.cards[a].date.localeCompare(state.cards[b].date));
function render() {
  route = [
    [0, 1, 2, 3, 4, 5, 6],
    [6, 4, 5, 2, 3, 0, 1],
    [7, 8, 9, 10, 11, 12, 13]
  ][state.goal];
  next = route.find(id => !complete(id));
  const count = route.filter(complete).length;
  document.querySelector('nav').innerHTML = labels
    .map((s, i) =>
      button(s, 'page=' + i + ';render()', page === i ? 'active' : '')
    )
    .join('');
  if (page === 4) {
    main.innerHTML = challengeHub();
    return;
  }
  const list = route.map((id, i) => {
    const [icon, title, goal] = lessons[id];
    return button(
      `<i>${icon}</i><span><small>Bài 0${i + 1} · ${
        complete(id) ? 'Đã học' : id === next ? 'Đang học' : goal
      }</small>${title}</span>${complete(id) ? '✅' : id === next ? '▶' : '›'}`,
      'start(' + id + ')',
      'item ' + (id === next ? 'current' : '')
    );
  });
  const monday = (new Date().getDay() + 6) % 7;
  const week = Array.from(
    { length: 7 },
    (_, i) =>
      `<small class="${i === monday ? 'today' : ''}">${
        i === 6 ? 'CN' : 'T' + (i + 2)
      }<b class="${state.dates.includes(day(i - monday)) ? 'done' : ''}">${
        state.dates.includes(day(i - monday)) ? '✓' : '·'
      }</b></small>`
  ).join('');
  const review = `<h2>⚡ Ôn nhanh</h2><p>${
    due().length
  } câu đến hạn ôn hôm nay.</p>${button(
    'Luyện 1 câu →',
    'quick()',
    'primary'
  )}`;
  const dashboard = `<aside><section class="lab"><em>LUYỆN HỘI THOẠI</em><h2>Phòng nhập vai</h2><p>Nghe, thu âm và ghép câu trả lời.</p><select aria-label="Chọn tình huống" id="scene">${route
    .map(
      id =>
        `<option value="${id * 2}" ${id === next ? 'selected' : ''}>${
          lessons[id][1]
        } · ${[0, 1].filter(n => state.studio?.[id * 2 + n]).length}/2</option>`
    )
    .join('')}</select>${button(
    '▶ Vào luyện nói',
    "studio(+document.querySelector('#scene').value)",
    'primary'
  )}</section><section><h2>Tuần này của bạn</h2><div class="week">${week}</div><small>Đã hoàn thành ${count}/7 bài trong lộ trình</small><progress max="7" value="${count}"></progress></section><section>${review}</section></aside>`;
  const path = `<section><div class="row"><h2>${
    ['Giao tiếp hằng ngày', 'Du lịch', 'Công việc'][state.goal]
  }</h2>${button('Tùy chỉnh', 'settings()')}</div>${list.join('')}</section>`;
  const hero = `<div class="hero"><em>✦ &nbsp; ${
    next == null ? 'HOÀN THÀNH' : 'BÀI 0' + (route.indexOf(next) + 1) + ' / 07'
  } &nbsp; · &nbsp; ${state.hard ? 'TỰ VIẾT' : 'CƠ BẢN'}</em>
  <h1>${next == null ? 'Bạn đã về đích!' : lessons[next][1]}</h1>
  <p>${
    next == null ? 'Cùng ôn lại những câu đã học.' : lessons[next][2] + '.'
  }<br>2 mẫu câu · Khoảng 3 phút</p>
  ${button(
    next == null ? 'Ôn lại →' : 'Bắt đầu học &nbsp; →',
    next == null ? 'quick()' : 'start(next)',
    'primary'
  )} ${button('Thử thách khó ↗', 'page=4;render()', 'hardButton')}</div>`;
  const learned = Object.keys(state.cards).map(Number);
  main.innerHTML =
    page < 2
      ? (page ? '<br>' : hero) + `<div class="grid">${path}${dashboard}</div>`
      : '<br><section>' +
        (page === 2
          ? review +
            due()
              .map(k => button(phrase(k, 1), 'practice(' + k + ')', 'item'))
              .join('')
          : `<h2>Bây giờ mình có thể…</h2><p>${state.dates.length} ngày học · ${
              learned.length
            } câu đã luyện · ${
              Object.keys(state.studio || {}).length
            } lượt ghép đúng</p>` +
            `<h3>Sao lưu tiến độ</h3>
            <p>Tiến độ chỉ lưu trên trình duyệt này. Tải bản sao trước khi đổi thiết bị. Tệp không chứa bản ghi âm.</p>
            <button class="light" onclick="exportProgress()">Tải bản sao</button>
            <button class="light" onclick="document.getElementById('backup-file').click()">Nhập bản sao</button>
            <input hidden id="backup-file" type="file" accept=".json" onchange="importProgress(this)">
            <p id="backup-status" role="status"></p>` +
            lessons
              .filter((_, id) => complete(id))
              .map(l => '<p>✓ ' + l[2] + '</p>')
              .join('') +
            (learned.length
              ? learned
                  .map(k =>
                    button(
                      phrase(k) + ' · ' + phrase(k, 1),
                      'practice(' + k + ')',
                      'item'
                    )
                  )
                  .join('')
              : button('Học bài đầu tiên', 'start(next)'))) +
        '</section>';
}
const phrase = (k, v = 0) => lessons[Math.floor(k / 2)][3 + 2 * (k % 2) + v];
let queue, index, missed, revealed;
function start(id) {
  const keys = [2 * id, 2 * id + 1];
  begin(complete(id) ? keys : keys.filter(k => !state.cards[k]));
}
function practice(k) {
  begin([k], true);
}
function quick() {
  practice(
    due()[0] ??
      (next == null
        ? route[0] * 2
        : [next * 2, next * 2 + 1].find(k => !state.cards[k]))
  );
}
function begin(keys, quiz = false) {
  queue = keys;
  index = 0;
  missed = false;
  quiz ? ask() : study();
}
let player,
  recorder,
  recordingURL,
  session = 0;
function stopAudio() {
  session++;
  if (player) {
    player.pause();
    player = null;
  }
  if (recorder?.state === 'recording') recorder.stop();
  recorder = null;
  if (recordingURL) URL.revokeObjectURL(recordingURL);
  recordingURL = null;
}
box.onclose = stopAudio;
function playTrack(id, rate = 1, lang = 'kok') {
  if (player) player.pause();
  document.querySelector('#preview')?.pause();
  const clip = (player = new Audio('audio/' + lang + '-' + id + '.mp3'));
  clip.playbackRate = rate;
  clip.preservesPitch = true;
  clip.play().catch(() => {
    if (player === clip)
      document
        .querySelector('#audio')
        ?.replaceChildren('Không mở được âm thanh. Kiểm tra thư mục audio.');
  });
}
function extraVoice(k) {
  return [0, 1, 3, 17, 22, 25, 26].includes(k)
    ? button('VieNeu · thử', 'playTrack(' + k + ",1,'vie')")
    : '';
}
function study() {
  const k = queue[index];
  modal(
    'Nghe và nói theo',
    `
    <em>CÂU ${(k % 2) + 1}/2 · ${lessons[Math.floor(k / 2)][1]}</em>
    <div class="bubble"><small>Người đối diện</small><h3>${
      cues[k]
    }</h3>${button('▶ Nghe lời thoại', 'playTrack(' + (28 + k) + ')')}</div>
    <div class="bubble mine"><small>Bạn đáp</small><h2>${phrase(
      k
    )}</h2><p>${phrase(k, 1)}</p>
    ${button('▶ Nghe mẫu', 'playTrack(' + k + ')')} ${button(
      '0.8×',
      'playTrack(' + k + ',.8)'
    )} ${extraVoice(k)}</div>
    <p id="audio"></p>
    ${button('Thử trí nhớ →', 'ask()', 'primary')} ${button(
      'Nhập vai',
      'studio(' + k + ')'
    )}`
  );
}
async function record(btn) {
  if (recorder?.state === 'recording') {
    recorder.stop();
    return;
  }
  const token = session;
  btn.disabled = true;
  try {
    if (!window.MediaRecorder) throw Error();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const release = () => stream.getTracks().forEach(track => track.stop());
    if (token !== session) {
      release();
      return;
    }
    if (player) player.pause();
    const preview = document.querySelector('#preview');
    preview.pause();
    const chunks = [];
    let mic;
    try {
      mic = recorder = new MediaRecorder(stream);
      mic.start();
    } catch (e) {
      release();
      throw e;
    }
    mic.ondataavailable = e => chunks.push(e.data);
    mic.onstop = () => {
      release();
      if (session !== token) return;
      if (recordingURL) URL.revokeObjectURL(recordingURL);
      preview.src = recordingURL = URL.createObjectURL(
        new Blob(chunks, { type: mic.mimeType })
      );
      preview.hidden = false;
      btn.textContent = '● Thu lại';
    };
    btn.textContent = '■ Dừng thu';
    setTimeout(() => {
      if (mic.state === 'recording') mic.stop();
    }, 12000);
  } catch {
    if (session === token)
      document.querySelector('#audio').textContent =
        'Không mở được mic. Hãy cho phép ghi âm hoặc luyện nói trực tiếp.';
  } finally {
    btn.disabled = false;
  }
}
function studio(k) {
  modal(
    'Phòng nhập vai',
    `
  <em>${lessons[Math.floor(k / 2)][1]} · LƯỢT ${(k % 2) + 1}/2</em>
  <div class="bubble"><small>01 · Nghe người đối diện</small>
  <div>${button('▶ Nghe lời thoại', 'playTrack(' + (28 + k) + ')')} ${button(
      '0.8×',
      'playTrack(' + (28 + k) + ',.8)'
    )}</div>
  <details><summary>Xem lời thoại</summary>${cues[k]}</details></div>
  <div class="bubble mine"><small>02 · Nói câu đáp bằng tiếng Anh</small><h3>${phrase(
    k,
    1
  )}</h3>
  ${button('● Thu âm', 'record(this)')} ${button(
      '▶ Tiếng Việt',
      'playTrack(' + k + ",1,'vi')"
    )}
  <audio id="preview" hidden controls></audio><small>Tối đa 12 giây · Xóa khi rời lượt này</small></div>
  <div id="audio"></div>
  <details><summary>03 · So sánh với câu mẫu</summary><h3>${phrase(
    k
  )}</h3>${button('▶ Nghe mẫu', 'playTrack(' + k + ')')} ${button(
      '0.8×',
      'playTrack(' + k + ',.8)'
    )}</details>
  ${button('Ghép câu →', 'puzzle(' + k + ')', 'primary')}`
  );
}
let order, chosen;
function puzzle(k) {
  const words = phrase(k).split(' ');
  order = words.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((n, i) => n === i)) order.reverse();
  chosen = [];
  modal(
    'Ghép câu đáp',
    `<h3>${phrase(k, 1)}</h3>${button(
      '▶ Nghe lại',
      'playTrack(' + k + ')'
    )}<div id="audio"></div>
  <div id="slots" class="bubble mine"></div><div id="bank"></div><p id="result" aria-live="polite"></p>`
  );
  drawWords(k);
}
function drawWords(k) {
  const words = phrase(k).split(' ');
  document.querySelector('#slots').innerHTML =
    chosen
      .map((n, i) =>
        button(words[n], 'chosen.splice(' + i + ',1);drawWords(' + k + ')')
      )
      .join(' ') || 'Chạm từng từ để ghép câu';
  document.querySelector('#bank').innerHTML = order
    .filter(n => !chosen.includes(n))
    .map(n => button(words[n], 'chosen.push(' + n + ');drawWords(' + k + ')'))
    .join(' ');
  const result = document.querySelector('#result');
  result.innerHTML = 'Chạm từ đã chọn để bỏ.';
  if (chosen.length !== words.length) return;
  if (chosen.map(n => words[n]).join(' ') !== phrase(k)) {
    result.innerHTML =
      'Thử đổi thứ tự nhé! ' + button('Làm lại', 'puzzle(' + k + ')');
    return;
  }
  state.studio ??= {};
  state.studio[k] = true;
  if (!state.dates.includes(day())) state.dates.push(day());
  save();
  result.innerHTML =
    '✓ Ghép đúng! ' +
    (k % 2
      ? button('Hoàn tất', 'box.close()', 'primary')
      : button('Lượt tiếp →', 'studio(' + (k + 1) + ')', 'primary'));
}
function ask() {
  revealed = false;
  const k = queue[index],
    options = [k, (k + 1) % 28, (k + 5) % 28];
  options.unshift(...options.splice(Math.floor(Math.random() * 3)));
  modal(
    'Bạn sẽ nói thế nào?',
    `<h3>${phrase(k, 1)}</h3>` +
      (state.hard
        ? '<form onsubmit="event.preventDefault();check(this.answer.value)"><input name="answer" required placeholder="Viết bằng tiếng Anh" autocomplete="off"><button class="primary">Kiểm tra</button></form>'
        : options
            .map(n => button(phrase(n), 'check(phrase(' + n + '))', 'choice'))
            .join('')) +
      '<p id="feedback"></p>' +
      button('Xem gợi ý', 'hint()')
  );
}
function hint() {
  missed = revealed = true;
  document.querySelector('#feedback').textContent = phrase(queue[index]);
}
function check(answer) {
  const k = queue[index];
  const clean = s =>
    s
      .toLowerCase()
      .replace(/[.,!?‘’']/g, '')
      .trim()
      .replace(/\s+/g, ' ');
  if (clean(answer) !== clean(phrase(k))) {
    missed = true;
    document.querySelector('#feedback').textContent =
      'Chưa khớp mẫu câu. Thử lại nhé!';
    return;
  }
  if (revealed) {
    ask();
    return;
  }
  const old = state.cards[k];
  if (missed || !old || old.date <= day()) {
    const level = missed || !old ? 0 : Math.min(old.level + 1, 4);
    state.cards[k] = { level, date: day([1, 3, 7, 14, 30][level]) };
  }
  if (!state.dates.includes(day())) state.dates.push(day());
  save();
  missed = false;
  index++;
  modal(
    'Chính xác!',
    `<h3>${phrase(k)}</h3><p>${phrase(k, 1)}</p><p>Ôn lại ngày ${state.cards[
      k
    ].date
      .split('-')
      .reverse()
      .join('/')}</p>` +
      (index < queue.length
        ? button('Câu tiếp theo →', 'study()', 'primary')
        : button('Hoàn tất', 'box.close()', 'primary'))
  );
}
async function initLessons() {
  try {
    const response = await fetch('assets/lessons/greetings.json');
    if (!response.ok) throw new Error(response.status);
    const lesson = await response.json();
    const fields = [lesson.title, lesson.goal, ...lesson.phrases.flat()];
    if (lesson.id !== 'greetings' || fields.length !== 6 ||
        !fields.every(s => typeof s === 'string' && s.length && !/[<>&]/.test(s)))
      throw new Error('Bài học không hợp lệ');
    lessons[0] = [lessons[0][0], ...fields];
  } catch (error) {
    console.warn('Dùng bài học tích hợp', error);
  }
  render();
}

if (typeof location !== 'undefined' && /^https?:$/.test(location.protocol))
  initLessons();
else render();
