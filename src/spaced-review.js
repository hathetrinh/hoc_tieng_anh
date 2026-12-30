// Only IDs and recall history are stored. Prompts come from the original lessons.
const spacedReview = (() => {
  const intervals = [1, 3, 7, 14, 30];
  const key = () => 'daylish.review.v1.' + (progress.owner()?.id ?? 'guest');
  const fallback = new Map();
  let round, total, cursor, hits, fixed, answered, owner;

  function history() {
    if (fallback.has(key())) return fallback.get(key());
    try {
      const rows = JSON.parse(localStorage.getItem(key())) ?? {};
      return Object.fromEntries(Object.entries(rows).filter(([, row]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(row?.date) && Number.isInteger(row.level) &&
        row.level >= 0 && row.level < intervals.length && Number.isInteger(row.tries) &&
        Number.isInteger(row.hits)));
    } catch {
      return {};
    }
  }

  function catalog() {
    const cards = new Map();
    const placementData = placement.read();
    if (placementData.index === placementSections.reduce((sum, group) => sum + group.items.length, 0)) {
      let i = 0;
      for (const group of placementSections.slice(0, 4)) {
        for (const [prompt, options, correct, extra] of group.items) {
          const answer = placementData.answers[i];
          const id = 'placement-' + i++;
          if (answer == null || answer === correct) continue;
          cards.set(id, { id, skill: group.name, prompt, options, correct, extra, missed: true });
        }
      }
    }
    const week = guidedWeek.read();
    starterWeek.forEach((lesson, index) => {
      const entry = week[index];
      if (!entry?.done) return;
      const first = /^\d{4}-\d{2}-\d{2}$/.test(entry.firstReview) ? entry.firstReview : day();
      lesson.words.forEach(([word], n) => {
        const id = 'word-' + index + '-' + n;
        cards.set(id, {
          id, word, lesson: lesson.title, skill: 'Từ vựng', prompt: '“' + word + '” nghĩa là gì?',
          options: lesson.words.map(pair => pair[1]), correct: n, first
        });
      });
      for (const [step, skill, quiz, extra] of [
        [2, 'Nghe', lesson.listen, 28 + lesson.slot],
        [4, 'Đọc', lesson.read, lesson.story]
      ]) {
        if (entry.answers?.[step]?.first !== false) continue;
        const id = 'week-' + index + '-' + step;
        cards.set(id, { id, skill, prompt: quiz[0], options: quiz.slice(1), correct: 0, extra, missed: true });
      }
    });
    // A warm-up repeats a word from the preceding lesson.
    starterWeek.forEach((_, i) => {
      if (!week[i]?.done || week[i].answers?.[0]?.first !== false) return;
      const card = cards.get('word-' + Math.max(0, i - 1) + '-' + i % 3);
      if (card) card.missed = true;
    });
    return [...cards.values()];
  }

  function schedule(old, right) {
    const level = right ? Math.min((old?.level ?? -1) + 1, intervals.length - 1) : 0;
    return { level, date: day(intervals[level]), tries: (old?.tries ?? 0) + 1,
      hits: (old?.hits ?? 0) + Number(right), wrong: !right };
  }

  function list() {
    const saved = history();
    return catalog().map(card => {
      const row = saved[card.id];
      return { ...card, row, due: row?.date ?? (card.missed ? day() : card.first) };
    }).sort((a, b) => a.due.localeCompare(b.due) ||
      Number(b.row?.wrong ?? b.missed) - Number(a.row?.wrong ?? a.missed));
  }

  const pretty = value => value.split('-').reverse().join('/');
  function panel(home) {
    const cards = list();
    const count = cards.filter(card => card.due <= day()).length;
    if (!count && home) return '';
    const title = count ? count + ' câu đến hạn ôn' : 'Ôn tuần đầu và bài đầu vào';
    const subtitle = count ? '5 câu mỗi lượt hoặc ít hơn · Thử lại từ sai cuối lượt · Ưu tiên câu từng sai' :
      cards.length ? 'Lượt tiếp theo từ ' + pretty(cards[0].due) :
      'Hoàn thành một buổi học hoặc bài đầu vào để tạo lịch ôn.';
    return `<div class="recall-panel"><div><b>${title}</b><small>${subtitle}</small></div>
      ${count ? button('Ôn ' + Math.min(count, 5) + ' câu →', 'spacedReview.start()') : ''}</div>` + (home ? '' : library(cards.filter(card => card.word)));
  }

  const ranks = ['Mới học', 'Làm quen', 'Nhận biết', 'Ghi nhớ', 'Vận dụng', 'Thành thạo'];
  const rank = card => Number.isInteger(card.row?.rank) && ranks[card.row.rank] ? card.row.rank : 0;
  const meaning = card => card.options[card.correct];
  const example = card => recallExamples[card.word].replace('___', card.word);
  const difficult = card => card.row?.wrong ?? card.missed;
  let practice;

  function library(words) {
    if (!words.length) return '<p>Hoàn thành buổi học đầu tiên để mở kho từ của bạn.</p>';
    const weak = words.filter(difficult).length;
    return `<section class="word-bank"><h2>Kho từ của tôi · ${words.length}</h2>
      <p>${words.filter(c => rank(c) === 5).length} thành thạo · ${weak} cần luyện lại</p>
      ${button('Luyện nhanh ' + Math.min(5, words.length) + ' từ', "spacedReview.start('quick')")}
      ${weak ? button('Ôn từ từng sai', "spacedReview.start('weak')") : ''}
      <details><summary>Xem từ và lịch ôn</summary>
      <input type="search" aria-label="Tìm từ" placeholder="Tìm từ hoặc nghĩa" oninput="spacedReview.filter(this)">
      ${words.map(c => `<details class="memory-word"><summary><strong lang="en">${c.word}</strong> · ${meaning(c)}
        <small>${rank(c)}/5 · ${ranks[rank(c)]} · ${c.due <= day() ? 'Đến hạn' : pretty(c.due)}</small></summary>
        <p lang="en">${example(c)}</p><small>${c.lesson} · Đúng ${c.row?.hits ?? 0}/${c.row?.tries ?? 0} lượt theo lịch</small>
        ${button('Nghe từ', "spacedReview.listen('" + c.word + "', this)")}
        ${button('Luyện từ này', "spacedReview.start('" + c.id + "')")}</details>`).join('')}
      <p hidden>Không tìm thấy từ.</p></details></section>`;
  }

  function filter(input) {
    let found = false;
    for (const item of input.parentElement.querySelectorAll('.memory-word')) {
      item.hidden = !item.querySelector('summary').textContent.toLowerCase().includes(input.value.trim().toLowerCase());
      if (!item.hidden) found = true;
    }
    input.parentElement.lastElementChild.hidden = found;
  }

  function listen(word, el) {
    const unavailable = () => {
      el.textContent = 'Không phát được âm thanh';
      if (el.id === 'hear-word') box.querySelector('#sound-fallback').hidden = false;
    };
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return unavailable();
    const voice = new SpeechSynthesisUtterance(word);
    voice.lang = 'en-US';
    voice.onerror = () => { if (el.isConnected) unavailable(); };
    speechSynthesis.speak(voice);
  }

  function exercise(card, choices) {
    const step = card.retry ? 2 : rank(card);
    const intro = '<small>Bậc ' + Math.min(step + 1, 5) + '/5 · ' + ranks[Math.min(step + 1, 5)] + '</small>';
    if (!step) return intro + '<h3>' + card.prompt + '</h3>' + choices;
    if (step === 1) return intro + '<h3>Nghe và chọn nghĩa</h3>' +
      `<button class="light" id="hear-word" onclick="spacedReview.listen('${card.word}',this)">▶ Nghe từ</button>
      <button class="light" onclick="this.nextElementSibling.hidden=false">Xem chữ</button>
      <p hidden id="sound-fallback">${card.word}</p>` + choices;
    const sentence = step >= 4;
    const prompt = sentence ? 'Viết một câu tiếng Anh dùng từ có nghĩa là “' + meaning(card) + '”' :
      step === 3 ? recallExamples[card.word] + ' (' + meaning(card) + ')' : 'Viết bằng tiếng Anh · ' + meaning(card);
    return (card.retry ? '' : intro) +
      `<form onsubmit="spacedReview.submit(this);return false">
      <h3><label for="memory-input">${prompt}</label></h3>
      ${sentence ? '<small>Dùng từ gốc đã học, ít nhất 3 từ. Bạn sẽ tự đối chiếu nghĩa và ngữ pháp.</small>' : ''}
      <input id="memory-input" name="answer" autocomplete="off" autocapitalize="off" spellcheck="false" required>
      <button class="primary">Kiểm tra</button></form>
      <button class="light" id="forget" onclick="spacedReview.check(-1,this)">Chưa nhớ</button>`;
  }

  function submit(form) {
    const card = round[cursor];
    const value = form.elements.answer.value.trim().toLowerCase();
    if (!value || answered) return;
    const tokens = value.match(/[a-z]+(?:'[a-z]+)?/g) || [];
    if (!card.retry && rank(card) >= 4 && tokens.length >= 3 && tokens.includes(card.word)) {
      form.elements.answer.disabled = true;
      form.querySelector('button').disabled = true;
      box.querySelector('#forget').disabled = true;
      box.querySelector('#recall-result').innerHTML = '<p>Câu mẫu · ' + example(card) +
        '</p><p>Bạn dùng từ đúng nghĩa và viết đúng câu chưa?</p>' +
        button('Đúng rồi', 'spacedReview.check(' + card.correct + ',this)') +
        button('Cần luyện thêm', 'spacedReview.check(-1,this)');
      return;
    }
    const right = (card.retry || rank(card) < 4) && value === card.word;
    check(right ? card.correct : -1, form.querySelector('button'));
  }

  function stats() {
    const cards = list();
    if (!cards.length) return '';
    const skills = [...new Set(cards.map(card => card.skill))];
    return '<h3>Ôn tuần đầu và bài đầu vào</h3><p>Số lượt trả lời đúng trên tổng lượt ôn ở thiết bị này.</p>' +
      skills.map(skill => {
        const group = cards.filter(card => card.skill === skill);
        const sum = field => group.reduce((n, card) => n + (card.row?.[field] ?? 0), 0);
        return '<p>' + skill + ' · ' + (sum('tries') ? sum('hits') + '/' + sum('tries') : 'Chưa ôn') + '</p>';
      }).join('');
  }

  function start(mode) {
    owner = key();
    practice = Boolean(mode);
    const cards = list();
    const pool = practice ? cards.filter(c => c.word && (mode === 'quick' ||
      (mode === 'weak' ? difficult(c) : c.id === mode))) : cards.filter(c => c.due <= day());
    round = pool.slice(0, 5);
    total = round.length;
    cursor = hits = fixed = 0;
    if (!round.length) return render();
    show();
  }
  function show() {
    answered = false;
    const card = round[cursor];
    const offset = Math.floor(Math.random() * card.options.length);
    const choices = card.options.map((_, i) => {
      const index = (i + offset) % card.options.length;
      return button(card.options[index], 'spacedReview.check(' + index + ',this)', 'choice');
    }).join('');
    const context = typeof card.extra === 'number'
      ? button('▶ Nghe', 'playTrack(' + card.extra + ')') + '<p id="audio" role="status"></p>'
      : card.extra ? '<p class="passage" lang="en">' + card.extra + '</p>' : '';
    modal('Ôn lại · ' + card.skill, `<div class="week-task">
      <em>${card.retry ? 'THỬ LẠI ' + (cursor - total + 1) + '/' + (round.length - total) : 'CÂU ' + (cursor + 1) + '/' + total}</em>
      <progress max="${total}" value="${Math.min(cursor, total)}" aria-label="Đã ôn"></progress>
      ${practice ? '<small>Luyện thêm · Giữ nguyên lịch và cấp độ</small>' : ''}
      ${context}${card.word ? exercise(card, choices) : '<h3>' + card.prompt + '</h3>' + choices}
      <div id="recall-result" role="status"></div>
      ${button('Tạm dừng', 'closeDialog()')}</div>`);
    box.querySelector('.week-task input, .week-task button').focus();
    box.scrollTop = 0;
  }

  function check(index, el) {
    if (answered || key() !== owner) return;
    answered = true;
    const card = round[cursor];
    const right = index === card.correct;
    const saved = history();
    const result = box.querySelector('#recall-result');
    box.querySelectorAll('.choice, .week-task form button, #forget, #memory-input').forEach(item => { item.disabled = true; });
    // A mark on “Kiểm tra” would look like a close button.
    if (el.matches('.choice')) el.prepend(right ? '✓ ' : '× ');
    if (right) card.retry ? fixed++ : hits++;
    const old = saved[card.id];
    if (!right && card.word && !card.retry) round.push({ ...card, retry: true });
    if (!practice && !card.retry && (!old || old.date <= day())) {
      saved[card.id] = schedule(old, right);
      if (card.word) {
        const row = saved[card.id];
        row.rank = Math.max(0, Math.min(5, rank(card) + (right ? 1 : -1)));
        if (right && row.level >= row.rank) {
          row.level = row.rank - 1;
          row.date = day(intervals[row.level]);
        }
      }
      try {
        localStorage.setItem(owner, JSON.stringify(saved));
        fallback.delete(owner);
      } catch {
        fallback.set(owner, saved);
      }
      if (!state.dates.includes(day())) state.dates.push(day());
      save();
    }
    const warning = fallback.has(owner) ? ' Chưa lưu được trên thiết bị.' : '';
    result.innerHTML = '<p>' + (right ? 'Đúng rồi! ' : el.closest('form') ? 'Chưa đúng. Đáp án · ' : 'Đáp án đúng · ') +
      (card.word ? card.word + ' · ' + meaning(card) + '</p><p lang="en">' + example(card) : meaning(card)) +
      '</p>' + (practice ? '' : '<small>Ôn lại ngày ' + pretty(saved[card.id].date) + '.' + warning + '</small>') +
      button(cursor + 1 === round.length ? 'Xem kết quả' : 'Câu tiếp theo →', 'spacedReview.next()', 'primary');
    result.querySelector('button').focus();
  }

  function next() {
    if (!answered || owner !== key()) return;
    answered = false;
    if (++cursor < round.length) return show();
    const remaining = list().filter(card => card.due <= day()).length;
    const retries = round.length - total;
    modal('Đã ôn ' + total + ' câu', '<h3>Đúng ' + hits + '/' + total + ' câu</h3>' +
      (retries ? '<p>Thử lại đúng ' + fixed + '/' + retries + ' từ.</p>' : '') +
      (practice ? '<p>Đã luyện thêm. Lịch ôn và cấp độ được giữ nguyên.</p>' : '<p>Câu sai được hẹn lại ngày mai. Câu đúng được giãn dần theo các mốc 1, 3, 7, 14 và 30 ngày.</p>') +
      (remaining ? button('Còn ' + remaining + ' câu · Ôn tiếp', 'spacedReview.start()', 'primary') : '') +
      button('Xong', 'closeDialog()', remaining ? 'light' : 'primary'));
  }
  return { filter, listen, submit, panel, stats, start, check, next, list, schedule };
})();
