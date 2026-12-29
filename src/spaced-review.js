// Only IDs and recall history are stored. Prompts come from the original lessons.
const spacedReview = (() => {
  const intervals = [1, 3, 7, 14, 30];
  const key = () => 'daylish.review.v1.' + (progress.owner()?.id ?? 'guest');
  const fallback = new Map();
  let round, cursor, hits, answered, owner;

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
          id, skill: 'Từ vựng', prompt: '“' + word + '” nghĩa là gì?',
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
    const subtitle = count ? 'Mỗi lượt tối đa 5 câu · Ưu tiên câu từng sai' :
      cards.length ? 'Lượt tiếp theo từ ' + pretty(cards[0].due) :
      'Hoàn thành một buổi học hoặc bài đầu vào để tạo lịch ôn.';
    return `<div class="recall-panel"><div><b>${title}</b><small>${subtitle}</small></div>
      ${count ? button('Ôn ' + Math.min(count, 5) + ' câu →', 'spacedReview.start()') : ''}</div>`;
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

  function start() {
    owner = key();
    round = list().filter(card => card.due <= day()).slice(0, 5);
    cursor = hits = 0;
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
      <em>CÂU ${cursor + 1}/${round.length}</em>
      <progress max="${round.length}" value="${cursor}" aria-label="Đã ôn"></progress>
      ${context}<h3>${card.prompt}</h3>${choices}
      <div id="recall-result" role="status"></div>
      ${button('Tạm dừng', 'closeDialog()')}</div>`);
    box.querySelector('.week-task button').focus();
    box.scrollTop = 0;
  }

  function check(index, el) {
    if (answered || key() !== owner) return;
    answered = true;
    const card = round[cursor];
    const right = index === card.correct;
    const saved = history();
    const result = box.querySelector('#recall-result');
    box.querySelectorAll('.choice').forEach(item => { item.disabled = true; });
    el.prepend(right ? '✓ ' : '× ');
    if (right) hits++;
    const old = saved[card.id];
    if (!old || old.date <= day()) {
      saved[card.id] = schedule(old, right);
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
    result.innerHTML = '<p>' + (right ? 'Đúng rồi! ' : 'Đáp án đúng · ') + card.options[card.correct] +
      '</p><small>Ôn lại ngày ' + pretty(saved[card.id].date) + '.' + warning + '</small>' +
      button(cursor + 1 === round.length ? 'Xem kết quả' : 'Câu tiếp theo →', 'spacedReview.next()', 'primary');
    result.querySelector('button').focus();
  }

  function next() {
    if (!answered) return;
    answered = false;
    if (++cursor < round.length) return show();
    const remaining = list().filter(card => card.due <= day()).length;
    modal('Đã ôn ' + cursor + ' câu', '<h3>Đúng ' + hits + '/' + cursor + ' câu</h3>' +
      '<p>Câu sai được hẹn lại ngày mai. Câu đúng được giãn dần theo các mốc 1, 3, 7, 14 và 30 ngày.</p>' +
      (remaining ? button('Còn ' + remaining + ' câu · Ôn tiếp', 'spacedReview.start()', 'primary') : '') +
      button('Xong', 'closeDialog()', remaining ? 'light' : 'primary'));
  }
  return { panel, stats, start, check, next, list, schedule };
})();
