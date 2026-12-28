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
         pausedAt(mode) || (best[mode] ? 'Kỷ lục ' + best[mode] : '')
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
         pausedAt(i) ||
         (best[i] ? 'Kỷ lục ' + best[i] : 'Nghe và điền từ còn thiếu')
       }</small></span> →`,
       'launch(' + i + ')',
       'item'
     )
   )
   .join('')}</section>`;
}
let round;
// Unfinished rounds, kept until the page closes. Mistakes have their own list.
const rounds = {};
function paused(mode) {
  const kept = rounds[mode];
  return kept?.pos && !kept.finished && mode !== 'retry' ? kept : undefined;
}
function pausedAt(mode) {
  const kept = paused(mode);
  if (!kept) return '';
  return kept.pos === kept.keys.length
    ? 'Đang dở · chờ xem kết quả'
    : `Đang dở · câu ${kept.pos + 1}/${kept.keys.length}`;
}
function resumeRound(mode) {
  round = rounds[mode];
  challengeStep();
}
function restartRound(mode) {
  delete rounds[mode];
  launch(mode);
}
function launch(mode) {
  const kept = paused(mode);
  if (kept) {
    const { pos, keys, score } = kept;
    const key = typeof mode === 'number' ? mode : "'" + mode + "'";
    return modal(
      'Bạn đang làm dở',
      `<p>Đã trả lời ${pos}/${keys.length} câu, đúng ${score} câu.</p>
      <div class="daily-options">${button(
        pos === keys.length
          ? 'Xem kết quả'
          : `Làm tiếp câu ${pos + 1}/${keys.length}`,
        'resumeRound(' + key + ')',
        'primary'
      )} ${button('Làm lại từ đầu', 'restartRound(' + key + ')')}</div>`
    );
  }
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
  round = rounds[mode] = { mode, keys, pos: 0, score: 0 };
  challengeStep();
}
function challengeStep() {
  const { pos, keys, score, mode } = round;
  if (pos === keys.length) {
    round.finished = true;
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
 <button class="primary">Chấm bài</button>${submitHint()} <button type="button" onclick="grade('')">Bỏ qua</button></form>`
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
