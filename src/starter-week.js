const guidedWeek = (() => {
  const stages = ['Khởi động', 'Từ vựng', 'Nghe', 'Nói', 'Đọc', 'Viết', 'Tổng kết'];
  const key = () => 'daylish.starter.v1.' + (progress.owner()?.id ?? 'guest');
  let lessonIndex, entry, failed = false;
  const memory = new Map();
  function read() {
    if (failed) return memory.get(key()) ?? {};
    try {
      return JSON.parse(localStorage.getItem(key())) ?? {};
    } catch {
      return memory.get(key()) ?? {};
    }
  }
  function saveLesson(refresh = true) {
    const all = { ...read(), [lessonIndex]: entry };
    memory.set(key(), all);
    try {
      localStorage.setItem(key(), JSON.stringify(all));
      failed = false;
    } catch {
      failed = true;
    }
    const note = box.querySelector('#week-note');
    if (note) note.textContent = notice();
    if (!refresh) return;
    const card = main.querySelector?.('.starter');
    if (card) card.outerHTML = home();
  }
  const notice = () => failed ? 'Không lưu được. Hãy giữ trang này mở.' : 'Bài viết và tiến độ tuần này chỉ lưu trên thiết bị.';
  function home() {
    const all = read();
    const count = starterWeek.filter((_, i) => all[i]?.done).length;
    const pending = starterWeek.findIndex((_, i) => all[i] && !all[i].done);
    const next = pending >= 0 ? pending : starterWeek.findIndex((_, i) => !all[i]?.done);
    const current = starterWeek[next];
    const step = all[next]?.step ?? 0;
    const days = starterWeek.map((lesson, i) =>
      `<button onclick="guidedWeek.open(${i})" aria-label="Ngày ${i + 1}, ${lesson.vi}${all[i]?.done ? ', đã xong' : ''}"
        title="${lesson.vi}" ${i === next ? 'aria-current="step"' : ''}>${all[i]?.done ? '✓' : i + 1}</button>`
    ).join('');
    return `<section class="starter">
      <div><em>TUẦN ĐẦU TIÊN · ${current ? 'NGÀY ' + (next + 1) : 'HOÀN THÀNH'}</em>
      <h2>${current?.vi ?? 'Bạn đã hoàn thành 7 buổi!'}</h2>
      <p>${current ? current.title + ' · Khoảng 20 phút' : 'Chọn một ngày để xem lại bài và câu bạn đã viết.'}</p>
      ${button(current ? (all[next] ? 'Tiếp tục · ' + stages[step] : 'Bắt đầu học hôm nay') + ' →' : 'Xem lại tuần học',
        'guidedWeek.open(' + Math.max(0, next) + ')', 'primary')}</div>
      <div><b>Nghe · Nói · Đọc · Viết</b>
      <p>${count}/7 buổi đã xong</p><div class="starter-days">${days}</div></div>
      ${spacedReview.panel(true)}
      ${placement.invite()}
      </section>`;
  }
  function open(i) {
    lessonIndex = i;
    const prior = read()[lessonIndex];
    entry = prior ?? { step: 0, answers: {}, lines: ['', '', ''] };
    show();
    saveLesson();
  }
  const nextButton = () => button('Tiếp tục →', 'guidedWeek.move(1)', 'primary');
  function quiz([question, ...choices], audio = false) {
    const correct = choices[0];
    const offset = (lessonIndex + entry.step + 1) % choices.length;
    const done = entry.answers[entry.step]?.solved;
    return `<h3>${question}</h3>` + choices.map((_, i) => {
      const value = choices[(i + offset) % choices.length];
      return `<button class="choice" onclick="guidedWeek.answer(this,${value === correct})"
        ${done ? 'disabled' : ''}>${done && value === correct ? '✓ ' : ''}${value}</button>`;
    }).join('') + `<div id="week-result" role="status">${done ? 'Đúng rồi! ' + (audio ? cues[starterWeek[lessonIndex].slot] : '') + nextButton() : ''}</div>`;
  }
  function answer(el, right) {
    const result = box.querySelector('#week-result');
    const attempt = entry.answers[entry.step] ??= { first: right };
    attempt.solved = right;
    saveLesson(false);
    if (right) {
      box.querySelectorAll('.choice').forEach((item) => { item.disabled = true; });
      el.prepend('✓ ');
      result.innerHTML = 'Đúng rồi! ' + (entry.step === 2 ? cues[starterWeek[lessonIndex].slot] : '') + nextButton();
      result.querySelector('button').focus();
    } else {
      el.disabled = true;
      result.textContent = ['Thử lại nhé. Mở gợi ý để xem nghĩa.', '', 'Nghe chậm ở tốc độ 0.8× rồi thử lại.', '', 'Đọc lại đoạn văn và tìm từ khóa trong câu hỏi.'][entry.step];
      box.querySelector('.choice:enabled')?.focus();
    }
  }
  function content(lesson) {
    const { words, slot, story, write, sample, tip } = lesson;
    switch (entry.step) {
      case 0: {
        const prev = starterWeek[lessonIndex - 1] ?? lesson;
        const [word, meaning] = prev.words[lessonIndex % 3];
        return `<p>${lessonIndex ? 'Ôn lại · ' + prev.vi : 'Thử đoán nghĩa của từ đầu tiên.'}</p>
          <details><summary>Gợi ý</summary>${word} · ${meaning}</details>` +
          quiz(['“' + word + '” nghĩa là gì?', meaning, ...prev.words.map(pair => pair[1]).filter(x => x !== meaning)]);
      }
      case 1:
        return '<p>Đọc thành tiếng, đoán nghĩa rồi mở từng từ để kiểm tra.</p>' +
          words.map(([word, vi]) => `<details><summary lang="en">${word}</summary>${vi}</details>`).join('') + nextButton();
      case 2:
        return '<p>Nghe lời thoại và chọn ý đúng.</p>' +
          button('▶ Nghe', 'playTrack(' + (28 + slot) + ')', 'primary') +
          button('0.8×', 'playTrack(' + (28 + slot) + ',.8)') +
          `<p id="audio" role="status"></p><details><summary>Xem lời thoại</summary>${cues[slot]}</details>` + quiz(lesson.listen, true);
      case 3:
        return `<p lang="en">${cues[slot]}</p><p>Trả lời bằng tiếng Anh, rồi nghe và so sánh với mẫu.</p>
          <div class="bubble mine">${phrase(slot, 1)}<details><summary>Gợi ý câu đáp</summary>${phrase(slot)}</details></div>
          ${button('● Thu âm', 'record(this)')} ${button('▶ Nghe mẫu', 'playTrack(' + slot + ')')}
          <p id="audio" role="status"></p><audio id="preview" controls hidden></audio>
          <small>Thu tối đa 12 giây. Bản thu sẽ mất khi rời bước này. Bạn cũng có thể tự nói.</small>
          ${button('Tôi đã luyện nói →', 'guidedWeek.move(1)', 'primary')}`;
      case 4: {
        const text = story.replace(/[a-z]+/gi, word => {
          const pair = words.find(([en]) => en === word.toLowerCase());
          return pair ? `<button class="gloss" onclick="this.nextElementSibling.hidden=!this.nextElementSibling.hidden">${word}</button><span hidden> (${pair[1]})</span>` : word;
        });
        return `<small>Chạm từ gạch chân để xem nghĩa.</small><p class="passage" lang="en">${text}</p>` + quiz(lesson.read);
      }
      case 5:
        return '<p>Viết ba câu của bạn bằng tiếng Anh. Sau đó mở mẫu để tự sửa.</p>' +
          '<div id="week-writing">' + write.map((prompt, i) => `<label>${i + 1}. ${prompt}<input name="answer" maxlength="200" autocomplete="off" oninput="guidedWeek.draft(${i},this.value)"></label>`).join('') + '</div>' +
          `<details><summary>Đối chiếu với câu mẫu</summary><p lang="en">${sample}</p>${tip}</details>
          <p role="alert" id="week-error"></p>${button('Xem tổng kết →', 'guidedWeek.move(1)', 'primary')}`;
      case 6:
        return `<h3>${lesson.vi}</h3>
          <p>${[0, 2, 4].map(i => stages[i] + ' · ' + (entry.answers[i]?.first ? 'Đúng lần đầu' : 'Đúng sau khi thử lại')).join('<br>')}</p>
          <p>Đã luyện nói theo mẫu và viết 3 câu.</p><blockquote id="week-lines"></blockquote>
          <p>${tip}</p><p>${starterWeek[lessonIndex + 1] ? 'Buổi sau · ' + starterWeek[lessonIndex + 1].vi : 'Bạn có thể mở lại từng ngày để luyện thêm.'}</p>
          ${button(entry.done ? 'Về hôm nay' : 'Hoàn thành buổi học', 'guidedWeek.finish()', 'primary')}
          ${button('Luyện lại', 'guidedWeek.retry()')}`;
    }
  }
  function show() {
    const lesson = starterWeek[lessonIndex];
    const step = entry.step;
    modal(stages[step], `<div class="week-task"><em>NGÀY ${lessonIndex + 1} · BƯỚC ${step + 1}/7</em>
      <progress aria-label="Bước học" value="${step + 1}" max="7"></progress>
      ${placement.tip(step, lessonIndex)}
      ${content(lesson)}
      <div>${step ? button('← Quay lại', 'guidedWeek.move(-1)') : ''} ${button('Tạm dừng', 'closeDialog()')}</div>
      <small id="week-note">${notice()}</small></div>`);
    box.querySelectorAll('input').forEach((input, i) => { input.value = entry.lines[i]; });
    if (step === 5) globalThis.courseNano?.mount(box.querySelector('#week-writing'), lessonIndex);
    if (step === 6) box.querySelector('#week-lines').textContent = entry.lines.join(' ');
    if ([0, 4].includes(step) && !entry.answers[step]?.solved)
      box.querySelector('.choice').focus();
    if (step === 3) box.querySelector('.week-task button').focus();
    box.scrollTop = 0;
  }
  function draft(i, text) {
    entry.lines[i] = text;
    saveLesson(false);
  }
  function move(delta) {
    if (entry.step === 5 && delta > 0) {
      const missing = entry.lines.findIndex(text => !/[a-z]/i.test(text));
      if (missing >= 0) {
        box.querySelector('#week-error').textContent = 'Viết câu tiếng Anh vào ô ' + (missing + 1) + ' trước khi tiếp tục.';
        box.querySelectorAll('input')[missing].focus();
        return;
      }
    }
    entry.step += delta;
    saveLesson();
    show();
  }
  function retry() {
    entry.step = 0;
    entry.answers = {};
    saveLesson();
    show();
  }
  function finish() {
    entry.done = true;
    entry.firstReview ??= day(1);
    saveLesson(false);
    box.close();
    if (!state.dates.includes(day())) state.dates.push(day());
    save();
    main.querySelector('.starter .primary').focus();
  }
  return { read, home, open, answer, move, draft, retry, finish };
})();
