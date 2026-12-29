const placement = (() => {
  const questions = placementSections.flatMap(({ items }, section) =>
    items.map((item, n) => ({ section, n, item })));
  const total = questions.length;
  const ratings = ['Chưa nói được', 'Cần gợi ý', 'Tự trả lời được'];
  const storageKey = () => 'daylish.placement.v1.' + (progress.owner()?.id ?? 'guest');
  const temporary = new Map();
  let data, activeKey;

  function read() {
    const key = storageKey();
    if (temporary.has(key)) return temporary.get(key);
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      if (stored && Array.isArray(stored.answers) && Number.isInteger(stored.index) &&
          stored.index >= 0 && stored.index <= total) return stored;
    } catch {}
    return { answers: [], index: 0 };
  }

  function store(refresh = true) {
    if (activeKey !== storageKey()) return;
    try {
      localStorage.setItem(activeKey, JSON.stringify(data));
      temporary.delete(activeKey);
    } catch {
      temporary.set(activeKey, data);
    }
    if (refresh) {
      const panel = main.querySelector('.placement-invite');
      if (panel) panel.outerHTML = invite();
    }
    const note = box.querySelector('.placement-note');
    if (note) note.textContent = notice();
  }

  function notice() {
    return temporary.has(storageKey()) ? 'Không lưu được. Đừng tải lại trang.' :
      'Lưu trên trình duyệt này. Bản thu chỉ dùng để nghe lại trong câu hiện tại.';
  }

  function score(answers) {
    const rows = placementSections.slice(0, 4).map(({ name, items }, section) => {
      const missed = [];
      let correct = 0, skipped = 0;
      questions.forEach(({ section: group, item }, i) => {
        if (group !== section) return;
        if (answers[i] == null) skipped++;
        else if (answers[i] === item[2]) correct++;
        else missed.push(i);
      });
      return { name, section, correct, skipped, missed, size: items.length, ratio: correct / items.length };
    });
    const complete = rows.filter(row => !row.skipped);
    const priority = complete.filter(row => row.missed.length).sort((a, b) => a.ratio - b.ratio)[0];
    const points = rows.reduce((sum, row) => sum + row.correct, 0);
    const level = complete.length < 4 ? 'Chưa đủ dữ liệu' :
      points < 13 ? 'A1' : points < 22 ? 'A2' : 'B1 trở lên';
    return { rows, priority, points, level };
  }

  function invite() {
    const saved = read();
    const done = saved.index === total;
    const result = done && score(saved.answers);
    const title = done ? (result.priority ? 'Ưu tiên luyện ' + result.priority.name.toLowerCase() :
      result.level === 'Chưa đủ dữ liệu' ? result.level : 'Thử sức với bài nâng cao') :
      saved.started ? 'Đang làm câu ' + (saved.index + 1) + '/' + total : 'Chưa biết bắt đầu từ đâu?';
    return `<div class="placement-invite"><div><b>${title}</b>
      <small>${done ? 'Đánh giá đầu vào · ' + result.level : 'Đánh giá tự chọn · 31 câu · Khoảng 10 phút'}</small></div>
      ${button(done ? 'Xem kết quả' : saved.started ? 'Tiếp tục đánh giá' : 'Kiểm tra trình độ', 'placement.open()')}</div>`;
  }

  function tip(step, dayIndex = 0) {
    const saved = read();
    if (saved.index !== total) return '';
    const { priority } = score(saved.answers);
    if (!priority || [1, 5, 2, 4][priority.section] !== step) return '';
    const index = priority.missed[dayIndex % priority.missed.length];
    const [prompt, options, answer, extra] = questions[index].item;
    return `<aside class="placement-tip"><b>Ôn lại · ${priority.name}</b>
      <p>${placementSections[priority.section].tip}</p>
      ${priority.section === 2 ? button('▶ Nghe lại câu đã sai', 'playTrack(' + extra + ')') :
        priority.section === 3 ? '<p>' + extra + '</p>' : ''}
      <details><summary>${prompt}</summary>Đáp án · ${options[answer]}</details></aside>`;
  }

  function open() {
    activeKey = storageKey();
    data = read();
    if (data.index === total) return report();
    if (data.started) return show();
    modal('Đánh giá đầu vào', `<p>Khoảng 10 phút · Có thể tạm dừng.</p>
      <p>8 câu từ vựng, 8 câu ngữ pháp, 5 câu nghe và 5 câu đọc được chấm tự động.</p>
      <p>3 câu viết để xem lại và 2 câu nói tự đánh giá. Hai phần này không tính vào mức ước lượng.</p>
      <p>Chuẩn bị tai nghe nếu có. Chọn “Chưa biết” khi không chắc.</p>
      <small>${notice()}</small><div>${button('Bắt đầu đánh giá', 'placement.start()', 'primary')}
      ${button('Để sau', 'closeDialog()')}</div>`);
  }

  function start() {
    data = { started: true, answers: [], index: 0 };
    store();
    render();
    show();
  }

  function show() {
    const i = data.index;
    const { section, n, item } = questions[i];
    const group = placementSections[section];
    const value = data.answers[i];
    const audio = '<p id="audio" role="status"></p>';
    let body;
    if (section === 4) {
      body = `<label>${item}<input name="answer" maxlength="250" autocomplete="off" oninput="placement.write(this.value)"></label>
        <small>Chưa chấm điểm. Bạn có thể xem lại sau.</small>`;
    } else {
      const speaking = section === 5;
      const options = speaking ? ratings : [...item[1], 'Chưa biết'];
      body = speaking ? `<h3 lang="en">${item}</h3>
        ${button('● Thu âm', 'record(this)')}<audio controls hidden id="preview"></audio>${audio}
        <p>Nói trong 12 giây, nghe lại rồi tự đánh giá. Nếu không có mic, hãy tự nói.</p>` :
        (section === 2 ? button('▶ Nghe câu hỏi', 'playTrack(' + item[3] + ')') + audio : '') +
        (section === 3 ? '<p class="passage" lang="en">' + item[3] + '</p>' : '') +
        '<h3>' + item[0] + '</h3>';
      body += options.map((text, j) =>
        `<button class="choice" aria-pressed="${value === j}" onclick="placement.select(${j})">${text}</button>`
      ).join('');
    }
    modal(group.name + ' · ' + (n + 1) + '/' + group.items.length,
      `<div class="week-task placement"><small>Câu ${i + 1}/${total}</small>
      <progress aria-label="Tiến độ đánh giá" value="${i + 1}" max="${total}"></progress>
      ${body}<div role="alert"></div>
      ${button(i === total - 1 ? 'Xem kết quả' : 'Tiếp tục →', 'placement.move(1)', 'primary')}
      ${i ? button('← Trước', 'placement.move(-1)') : ''}
      ${section >= 2 && section !== 3 ? button(section === 2 ? 'Không nghe được' : 'Bỏ qua', 'placement.move(1,true)') : ''}
      ${button('Tạm dừng', 'closeDialog()')}
      <small class="placement-note">${notice()}</small></div>`);
    const field = box.querySelector('input');
    if (field) field.value = value ?? '';
    else (box.querySelector('.choice[aria-pressed=true]') ?? box.querySelector('.placement button')).focus();
    box.scrollTop = 0;
  }

  function write(text) {
    data.answers[data.index] = text;
    store(false);
  }
  function select(j) {
    write(j);
    box.querySelectorAll('.choice').forEach((el, k) => el.setAttribute('aria-pressed', j === k));
    box.querySelector('[role=alert]').textContent = '';
  }
  function move(delta, skip = false) {
    const i = data.index;
    const value = data.answers[i];
    const alert = box.querySelector('[role=alert]');
    if (recorder?.state === 'recording') {
      alert.textContent = 'Dừng thu trước khi chuyển câu.';
      return;
    }
    if (delta > 0 && !skip && (value == null || (questions[i].section === 4 && !/[a-z]/i.test(value)))) {
      alert.textContent = questions[i].section === 4 ? 'Viết một câu tiếng Anh hoặc chọn Bỏ qua.' : 'Chọn một đáp án để tiếp tục.';
      return;
    }
    if (skip && questions[i].section === 4 && value?.trim() &&
        !confirm('Bỏ câu này và xóa phần bạn vừa viết?')) return;
    if (skip) data.answers[i] = null;
    data.index += delta;
    store();
    if (data.index === total) {
      render();
      report();
    }
    else show();
  }

  function report() {
    const { rows, priority, points, level } = score(data.answers);
    const incomplete = rows.some(row => row.skipped);
    const challenge = !priority && !incomplete;
    const details = rows.map(row => `<p>${row.name} · ${row.skipped ?
      'Thiếu ' + row.skipped + ' câu' : row.correct + '/' + row.size + ' đúng'}
      <progress aria-label="${row.name}" value="${row.correct}" max="${row.size}"></progress></p>`).join('');
    const stage = priority && ['Từ vựng', 'Viết', 'Nghe', 'Đọc'][priority.section];
    const next = priority ? 'Ưu tiên ' + priority.name.toLowerCase() +
      '. Bạn sẽ ôn lại câu đã sai ở bước “' + stage + '” trong tuần học.' :
      rows.some(row => row.skipped) ? 'Làm lại khi có thể nghe đủ 5 câu.' : 'Thử thực hành tự do trong mục Thử thách.';
    modal('Kết quả đầu vào', `<div class="week-task placement">
      <h3>${level}</h3><small>Ước lượng từ bài trắc nghiệm ngắn, không phải chứng nhận CEFR.</small>
      <aside class="placement-tip">${next}</aside>
      ${button(challenge ? 'Vào Thử thách →' : 'Bắt đầu lộ trình của tôi →', 'placement.begin(' + challenge + ')', 'primary')}
      ${details}
      <details><summary>Cách tính mức</summary>0–12 câu đúng gợi ý A1, 13–21 gợi ý A2, 22–26 gợi ý B1 trở lên.
      ${rows.some(row => row.skipped) ? 'Không xếp mức nếu thiếu âm thanh.' : 'Bạn đúng ' + points + '/26 câu.'}</details>
      <details><summary>Viết · ${globalThis.courseNano ? 'Xem gợi ý Nano' : 'Chưa chấm'}</summary><ol id="placement-lines"></ol></details>
      <details><summary>Nói · Tự đánh giá</summary>${questions.map(({ section, item }, i) =>
        section === 5 ? '<p>' + item + ' · ' + (ratings[data.answers[i]] ?? 'Đã bỏ qua') + '</p>' : '').join('')}</details>
      ${button('Làm lại đánh giá', 'placement.retake()')}
      <small class="placement-note">${notice()}</small></div>`);
    questions.forEach(({ section }, i) => {
      if (section !== 4) return;
      const li = document.createElement('li');
      if (!data.answers[i]) li.dataset.skipped = 'true';
      li.textContent = data.answers[i] || 'Đã bỏ qua';
      box.querySelector('#placement-lines').append(li);
    });
    globalThis.courseNano?.mount(box.querySelector('#placement-lines'));
    box.scrollTop = 0;
  }
  function retake() {
    if (confirm('Thay kết quả và câu viết cũ bằng bài mới? Tiến độ tuần học vẫn giữ nguyên.')) start();
  }
  function begin(challenge) {
    box.close();
    if (challenge) {
      page = 4;
      render();
      document.querySelector('nav .active').focus();
      return;
    }
    main.querySelector('.starter .primary').click();
  }
  return { read, invite, open, start, move, write, select, retake, begin, tip, score };
})();
