let meetFresh;
function hearMeet(id) {
  const fresh = expose(meetLesson.goal + '.' + id);
  meetFresh ??= fresh;
  playTrack(id + '-cue', 1, 'meet');
}

function meet(index = 0, reveal = false) {
  if (!reveal) meetFresh = undefined;
  const turn = meetLesson.practice[index];
  if (reveal) {
    const fresh = expose(meetLesson.goal + '.' + turn.id);
    logAttempt(
      meetLesson.goal + '.' + turn.id,
      'self',
      'ungraded',
      'mixed',
      'sample',
      meetLesson.version,
      meetFresh ?? fresh
    );
    save();
  }
  const listen = (field, label) =>
    button('▶ ' + label, "playTrack('" + turn.id + '-' + field + "',1,'meet')");
  const example = (field) => `<div class="bubble" lang="en">${turn[field]}
    ${listen(field, field === 'sample' ? 'Nghe mẫu' : 'Nghe hồi đáp')}</div>`;
  const nextTurn =
    index + 1 < meetLesson.practice.length
      ? button('Gặp người tiếp theo →', 'meet(' + (index + 1) + ')', 'primary')
      : button('Kết thúc luyện tập', 'box.close()', 'primary');
  modal(
    'Làm quen với đồng nghiệp',
    `
    <em>Tình huống ${index + 1}/${meetLesson.practice.length} · Tự luyện</em>
    <p>Hãy đáp bằng tên bạn chọn. Khi kết thúc, cả hai cần biết tên nhau.</p>
    ${button('▶ Nghe đồng nghiệp', "hearMeet('" + turn.id + "')")}
    <p id="audio" role="status"></p>
    ${
      reveal
        ? `
      <p lang="en">${turn.cue}</p>
      <p>${turn.tip}</p>
      <small>Ví dụ với tên Linh</small>
      ${example('sample')}${example('followUp')}
      ${button('Thử lại khi ẩn mẫu', 'meet(' + index + ')')}
      ${button('Thử viết lời đáp', 'writeMeet(' + index + ',true)')}
      ${nextTurn}`
        : `
      <p>Tự nói rồi đối chiếu với mẫu, hoặc viết để nhận phản hồi theo từng ý.</p>
      ${button('Viết lời đáp', 'writeMeet(' + index + ')', 'primary')}
      ${button('Xem hội thoại mẫu', 'meet(' + index + ',true)')}`
    }
  `
  );
}

let writing;
function writeMeet(
  index,
  afterSample = false,
  daily = false,
  storyTurn = null
) {
  const turn = storyTurn ?? meetLesson.practice[index] ?? meetLesson.transfer;
  const item = meetLesson.goal + '.' + turn.id;
  const fresh = expose(item);
  const recentSample = state.attempts.some(
    (row) =>
      row.item === item &&
      (row.support === 'sample' || row.result === 'ungraded') &&
      attemptDay(row.at) === day()
  );
  writing = {
    daily,
    item,
    index,
    turn,
    fresh: turn === meetLesson.transfer ? fresh : (meetFresh ?? fresh),
    help: afterSample || recentSample ? 'sample' : 'none'
  };
  meetFresh = undefined;
  modal(
    turn.story?.title ?? 'Viết lời đáp',
    `
    <em>${writing.fresh ? 'Tình huống mới' : 'Luyện lại'} · Đọc và viết</em>
    ${
      turn.story
        ? `<p>${turn.story.intro}</p>
      ${button('▶ Nghe lời chào', "playTrack('" + turn.id + "-0',1,'story')")}
      <p id="audio" role="status"></p>`
        : ''
    }
    <p>Hãy để cả hai biết tên nhau. Có thể dùng tên giả.</p>
    ${daily && writing.help === 'sample' ? '<small>Đã xem mẫu · Lượt này là luyện tập có hỗ trợ.</small>' : ''}
    <p class="bubble" lang="en">${turn.cue}</p>
    <form class="meet-response" onsubmit="event.preventDefault();scoreMeet(this)">
      <label>Tên bạn chọn<input name="alias" value="Linh" maxlength="50" required autocomplete="off"></label>
      <label>Lời đáp bằng tiếng Anh<textarea name="answer" rows="2" maxlength="240" required autocomplete="off"></textarea></label>
      <small>Tên và lời đáp chỉ dùng để kiểm tra lần này. Đóng cửa sổ sẽ xóa bản nháp.</small>
      <div><button class="primary">Kiểm tra từng ý</button>${submitHint()}</div>
    </form>
    <div id="meet-result" role="status"></div>
    ${daily ? `<div id="today-switch">${button('Chuyển sang nói', 'todaySpeak()')}${button('Xem mẫu', 'todaySample(true)')}${button('Tạm dừng', 'pauseToday()')}</div>` : ''}`
  );
}

function scoreMeet(form) {
  if (writing.done) return;
  const { item, turn, index, help, fresh } = writing;
  const result = assessIntroduction(
    turn,
    form.elements.alias.value,
    form.elements.answer.value
  );
  const panel = document.querySelector('#meet-result');
  if (!result) {
    panel.textContent = 'Điền cả tên và lời đáp trước khi kiểm tra.';
    return;
  }
  logAttempt(
    item,
    'write',
    result.result,
    'text',
    help,
    meetLesson.version,
    fresh,
    result.parts,
    result.issue
  );
  if (writing.daily) todayResult(result.result);
  writing.fresh = false;
  const storyNext = turn.story
    ? storyGreetingResult(turn, result.result)
    : null;
  writing.help = help === 'sample' ? help : 'retry';
  save();
  const title = {
    correct: 'Đủ ý',
    incorrect: 'Thử lại nhé',
    ungraded: 'Cần tự đối chiếu'
  };
  const next =
    storyNext ??
    (writing.daily
      ? result.result === 'correct'
        ? todayNext()
        : '<small>' + firstLabels[state.today.first] + '</small>'
      : index < meetLesson.practice.length - 1
        ? button('Gặp người tiếp theo →', 'meet(' + (index + 1) + ')')
        : index < meetLesson.practice.length
          ? button(
              'Thử tình huống khác →',
              'writeMeet(' + meetLesson.practice.length + ')'
            )
          : button('Hoàn tất', 'box.close()'));
  const mood = result.result === 'correct'
    ? writing.daily && state.today.step === 2 ? 'celebrate' : 'happy'
    : 'thinking';
  panel.innerHTML = `${foxReaction(mood, title[result.result])}
    ${result.feedback.map((text) => '<p>' + text + '</p>').join('')}
    ${result.result === 'ungraded' ? '<p>Ví dụ với tên Linh</p><p lang="en">' + turn.sample + '</p>' : ''}
    ${result.issue || help === 'sample' ? '<small>Ngày mai bạn sẽ được gợi ý tự viết lại câu này.</small>' : ''}
    ${next}`;
  if (result.result === 'correct') {
    writing.done = true;
    if (writing.daily) document.querySelector('#today-switch').hidden = true;
    form.querySelector('button').disabled = true;
    // The disabled button had the focus.
    (panel.querySelector?.('.primary') ?? panel.querySelector?.('button'))?.focus?.();
  }
  if (result.result === 'ungraded') writing.help = 'sample';
}
