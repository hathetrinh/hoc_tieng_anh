const pathways = (() => {
  const tabs = ['Hôm nay', 'Lộ trình', 'Luyện tập', 'Khám phá', 'Của tôi'];
  const blank = () => ({
    events: [],
    seen: [],
    visits: [],
    saved: [],
    stage: 0,
    skill: 0,
    minutes: 5,
    hard: false
  });
  const data = () => (state.pathways ??= blank());
  const int = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  function valid(p) {
    return (
      p &&
      Object.keys(p).every((k) => Object.hasOwn(blank(), k)) &&
      Array.isArray(p.seen) &&
      p.seen.every(
        (s) =>
          typeof s === 'string' &&
          /^(cafe|room|recall|transfer|story|stage)-[0-7]-[0-9]{1,2}$/.test(s)
      ) &&
      Array.isArray(p.visits) &&
      p.visits.every(
        (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
      ) &&
      int(p.stage, 9) &&
      int(p.skill, 7) &&
      [3, 5, 15].includes(p.minutes) &&
      typeof p.hard === 'boolean' &&
      Array.isArray(p.saved) &&
      p.saved.every((n) => int(n, library.length - 1)) &&
      Array.isArray(p.events) &&
      p.events.every(
        (e) =>
          e &&
          Object.keys(e).length === 7 &&
          /^(room|cafe|stage|story|recall|transfer)$/.test(e.kind) &&
          int(e.id, 27) &&
          int(e.skill, 7) &&
          int(e.at, 8640000000000000) &&
          int(e.seconds, 86400) &&
          typeof e.help === 'boolean' &&
          ['pass', 'fail', 'self', 'retry', 'seen', 'unknown'].includes(
            e.result
          )
      )
    );
  }
  const action = (label, code, style = 'light') =>
    button(label, 'pathways.' + code, style);
  const go = (n) => {
    page = 5 + n;
    render();
  };
  function set(key, value) {
    const p = data();
    if (!valid({ ...p, [key]: value })) return;
    p[key] = value;
    save();
  }
  const options = (key, items) =>
    `<select aria-label="${key === 'skill' ? 'Kỹ năng' : 'Chặng'}" onchange="pathways.set('${key}',Number(this.value))">${items.map((t, i) => `<option value="${i}" ${data()[key] === i ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  let sessionTask;
  function begin(kind, id, skill) {
    const key = [kind, skill, id].join('-');
    const p = data();
    const help = p.seen.includes(key);
    if (!help) {
      p.seen.push(key);
      persist();
    }
    sessionTask = { kind, id, skill, at: Date.now(), help };
  }
  function log(result) {
    if (!sessionTask) return;
    const now = Date.now();
    const event = {
      ...sessionTask,
      result,
      at: now,
      seconds: Math.min(
        86400,
        Math.max(0, Math.round((now - sessionTask.at) / 1000))
      )
    };
    sessionTask = null;
    data().events.push(event);
    if (!state.dates.includes(day())) state.dates.push(day());
    save();
    return event;
  }
  const history = (kind, id) =>
    data().events.filter((e) => e.kind === kind && e.id === id);
  const independent = (e) => e.result === 'pass' && !e.help;
  const dueCafe = () => {
    const last = data()
      .events.filter((e) => e.kind === 'cafe')
      .at(-1);
    return last && attemptDay(last.at) < day();
  };
  const goal = (e) =>
    e.kind === 'cafe' ? 'drinks.order' : e.kind + '.' + e.skill + '.' + e.id;
  function report(events, start, end) {
    const first = new Set();
    const counts = rooms.map(() => ({
      total: 0,
      pass: 0,
      self: 0,
      newGoals: 0
    }));
    for (const e of [...events].sort((a, b) => a.at - b.at)) {
      const fresh = independent(e) && !first.has(goal(e));
      if (fresh) first.add(goal(e));
      if (attemptDay(e.at) < start || attemptDay(e.at) > end) continue;
      const row = counts[e.skill];
      row.total++;
      if (independent(e)) row.pass++;
      if (e.result === 'self') row.self++;
      if (fresh) row.newGoals++;
    }
    return { counts, profiles: Number(counts.some((x) => x.total)) };
  }
  function recommend(p) {
    const unique = new Map();
    for (const e of p.events)
      if (
        e.skill === p.skill &&
        e.kind === 'room' &&
        ['pass', 'fail'].includes(e.result) &&
        !unique.has(e.id)
      )
        unique.set(e.id, e);
    // Compare short and longer utterances separately within each room.
    const band = (id) => cardsBySlot[id].en.split(' ').length <= 5;
    const target = band(stages[p.stage][5]);
    const rows = [...unique.values()]
      .filter((e) => band(e.id) === target)
      .slice(-10);
    const ratio = rows.filter(independent).length / Math.max(1, rows.length);
    const slow = rows.filter((e) => e.seconds > 30).length > rows.length / 2;
    const advice =
      rows.length < 5
        ? 'Giữ mức hiện tại · cần 5 câu cùng kỹ năng khác nhau.'
        : ratio < 0.5
          ? 'Chia nhỏ câu và nghe mẫu trước.'
          : ratio < 0.7
            ? 'Luyện thêm với gợi ý.'
            : slow
              ? 'Giữ mức và dành thêm thời gian để nhớ.'
              : ratio < 0.85
                ? 'Thử một câu tương đương.'
                : ratio <= 0.95
                  ? 'Thử ẩn gợi ý.'
                  : 'Thử vượt chặng với đề mới.';
    return `${rooms[p.skill]} · ${p.minutes} phút · ${rows.length} câu. ${advice}`;
  }
  function home(p) {
    return `<section class="path-intro"><em>GỢI Ý HÔM NAY</em><h1>${stages[p.stage][0]}</h1>
      <p>${recommend(p)}</p>${action('Luyện ngay →', 'room(' + p.skill + ')', 'primary')}
      ${action('Đổi đề xuất', 'go(2)')}</section>
      <section><em>Ở QUÁN · ${dueCafe() ? 'ĐẾN HẠN ÔN' : 'GỌI VÀ ĐỔI MÓN'}</em>
      <h2>Gọi một ly, đổi một món</h2><p>Làm hai lượt trước khi xem mẫu. Đề cuối tuần được giữ riêng đến ngày 7.</p>
      ${action('Vào quán', 'order()', 'primary')} ${action('Truyện tại quán', 'story(0,0)')}
      ${action('Xem lại bài gốc', 'legacy(0)')}</section>`;
  }
  function legacy(n) {
    page = n;
    render();
  }
  function order(force) {
    const first = history('cafe', 0)[0];
    const id =
      force ??
      (!first
        ? 0
        : attemptDay(first.at) <= day(-6) && !history('cafe', 2).length
          ? 2
          : history('cafe', 2).length && !history('cafe', 3).length
            ? 3
            : 1);
    const [cue, task] = cafe[id];
    begin('cafe', id, 3);
    sessionTask.help ||= history('cafe', id).length > 0;
    modal(
      'Gọi đồ uống',
      `<em>${sessionTask.help ? 'LUYỆN LẠI' : ['MỐC ĐẦU', 'LUYỆN TẬP', 'ĐỐI CHIẾU', 'VẬN DỤNG'][id]}</em>
      <p class="bubble" lang="en">${cue}</p><p>${task}</p>
      <form onsubmit="event.preventDefault();pathways.gradeOrder(this)">
      ${id === 3 ? '' : '<label>Lượt gọi món<input required name="drink" maxlength="120"></label>'}
      <label>Lượt đổi món<input required name="change" maxlength="120"></label>
      <button class="primary">Kiểm tra</button></form>`
    );
  }
  function drinkMatch(text, drink, change) {
    const s = norm(text);
    const base =
      "(?:i'd like |i would like |can i (?:get|have) |could i (?:get|have) |may i have )?(?:a |some |a cup of |a glass of )?" +
      drink;
    const pattern = change
      ? '^(?:actually |sorry )?(?:(?:can|could) i (?:switch|change) (?:it )?to |make (?:it|that) )' +
        drink +
        '(?: please)?$'
      : null;
    if (change && new RegExp(pattern).test(s)) return true;
    return new RegExp(
      '^' +
        (change ? '(?:actually |sorry )?' : '') +
        base +
        (change ? ' instead' : '') +
        '(?: please)?$'
    ).test(s);
  }
  function gradeOrder(form) {
    if (sessionTask?.kind !== 'cafe') return;
    const id = sessionTask.id;
    const [, , a, b] = cafe[id];
    const first = id === 3 || drinkMatch(form.elements.drink.value, a, false);
    const second = drinkMatch(form.elements.change.value, b, true);
    const ok = first && second;
    log(ok ? 'pass' : 'unknown');
    modal(
      ok ? 'Đủ ý' : 'Cần đối chiếu',
      `<p>${id === 3 ? 'Quán hết món đầu.' : first ? 'Đã nhận ra món đầu.' : 'Chưa nhận ra món đầu.'} ${second ? 'Đã nhận ra yêu cầu đổi.' : 'Thử nêu món mới cùng từ instead.'}</p>
    <p class="bubble">${id === 3 ? '' : "I'd like " + a + ', please. '}Can I have ${b} instead?</p>
    ${action(id === 2 ? 'Thử khi quán hết món' : 'Luyện tiếp', id === 2 ? 'order(3)' : 'order(1)')}`
    );
  }
  function mapView(p) {
    return (
      '<h2>Mười chặng giao tiếp</h2><div class="path-grid">' +
      stages
        .map(
          ([name, task], i) =>
            `<section><em>CHẶNG ${i + 1} · ${history('stage', i).some((e) => e.result === 'self') ? 'TỰ ĐÁNH GIÁ ĐỦ Ý' : 'TỰ THỬ'}</em><h3>${name}</h3><p>${task}</p>
      ${action(p.stage === i ? 'Đã chọn' : 'Chọn', "set('stage'," + i + ')')}${action('Thử vượt chặng', 'stage(' + i + ')')}${i === 2 ? action('Gọi món', 'order()') : ''}</section>`
        )
        .join('') +
      '</div>'
    );
  }
  function stage(i) {
    begin('stage', i, 3);
    const [name, task, model, a, b] = stages[i];
    modal(
      name,
      `<p>${task}</p><textarea aria-label="Bài tự viết" rows="4" placeholder="Viết bằng tiếng Anh…"></textarea>
      <details><summary>Đối chiếu bài của bạn</summary><p>${model}</p><p>① ${a}<br>② ${b}</p>
      ${action('Tự thấy đủ hai ý', "finish('self')")}${action('Cần luyện thêm', "finish('retry')")}</details><small>Tự đánh giá. Bài viết không được lưu.</small>`
    );
  }
  function finish(result) {
    if (!sessionTask) return;
    const field = box.querySelector?.('textarea');
    if (field && !field.value.trim()) {
      field.setCustomValidity('Hãy viết câu trả lời trước khi tự đánh giá.');
      field.oninput = () => field.setCustomValidity('');
      field.reportValidity();
      return;
    }
    const event = log(result);
    const more =
      event.kind === 'room' && roomStep < Math.ceil(data().minutes / 3);
    modal(
      'Đã ghi tự đánh giá',
      (more
        ? action('Câu tiếp', 'room(' + event.skill + ',' + (roomStep + 1) + ')')
        : '') + button('Hoàn tất', 'box.close()', 'primary')
    );
  }
  function training(p) {
    return `<section><h2>Chọn buổi luyện</h2><p>${recommend(p)}</p>
      <label>Chủ đề${options(
        'stage',
        stages.map((s) => s[0])
      )}</label>
      <label>Ưu tiên${options('skill', rooms)}</label>
      ${[3, 5, 15].map((n) => action(n + ' phút', "set('minutes'," + n + ')', p.minutes === n ? 'active' : 'light')).join('')}
      <p>Mỗi buổi gợi ý ${Math.ceil(p.minutes / 3)} câu. Bạn có thể dừng bất cứ lúc nào.</p></section>
      <div class="path-grid">${rooms
        .map(
          (r, i) => `<section><em>PHÒNG 0${i + 1}</em><h3>${r}</h3>
      ${action('Vào luyện →', 'room(' + i + ')', 'primary')}</section>`
        )
        .join('')}</div>`;
  }
  let roomStep = 1;
  function room(skill, step = 1) {
    roomStep = step;
    const p = data();
    const start = stages[p.stage][5];
    const tried = p.events.filter(
      (e) => e.kind === 'room' && e.skill === skill
    );
    const pool = course.map((_, n) => (start + n) % course.length);
    // Revisit a missed item once on a later day before introducing new material.
    const recent = new Map(tried.map((e) => [e.id, e]));
    const review = pool.find((id) => {
      const e = recent.get(id);
      return (
        e && ['fail', 'retry'].includes(e.result) && attemptDay(e.at) < day()
      );
    });
    const k =
      review ??
      pool.find((id) => !p.seen.includes('room-' + skill + '-' + id)) ??
      pool[tried.length % pool.length];
    const card = cardsBySlot[k];
    const phrase = card.en;
    const words = phrase.split(' ');
    const other = cardsBySlot[(k + 3) % course.length];
    const voice = skill === 1 || skill === 4;
    begin('room', k, skill);
    sessionTask.help ||= tried.some((e) => e.id === k);
    const play =
      skill === 0
        ? action('▶ Nghe', 'listen()')
        : button('▶ Nghe', 'playTrack(' + k + ')');
    const choices = (a, b) =>
      (Math.random() < 0.5 ? [a, b] : [b, a])
        .map((value) =>
          action(value, 'answer(' + (value === a) + ',' + step + ')', 'choice')
        )
        .join('');
    const body = [
      () =>
        play + '<p>Chọn nghĩa câu vừa nghe.</p>' + choices(card.vi, other.vi),
      () => '<p>' + card.cue + '</p>',
      () => '<p>' + phrase + '</p>' + choices(card.vi, other.vi),
      () => '<p>' + card.vi + '</p>' + entry(step),
      () =>
        '<p>' +
        phrase +
        '</p>' +
        play +
        '<p>Nghe và nhắc lại. Đối chiếu âm cuối và nhịp câu.</p>',
      () => '<p>' + card.vi + '</p>' + choices(phrase, other.en),
      () =>
        '<p>Viết lại theo đúng trật tự.</p><p>' +
        words.reverse().join(' / ') +
        '</p>' +
        entry(step),
      () =>
        '<p>Đáp nhanh theo mẫu đã học.</p><p>' +
        card.cue +
        '</p><p>' +
        card.vi +
        '</p>' +
        entry(step)
    ][skill]();
    modal(
      rooms[skill],
      `<em>CÂU ${step}/${Math.ceil(p.minutes / 3)} · ${sessionTask.help ? 'LUYỆN LẠI' : 'LƯỢT ĐẦU'}</em>
    <p id="audio" role="status"></p>${body}
    ${
      voice
        ? button('● Thu âm', 'record(this)') +
          `<audio id="preview" controls hidden></audio><p>Bản thu sẽ bị xóa khi rời lượt.</p>
      <details><summary>Tự đối chiếu</summary><p>${phrase}</p>${play}
      ${action('Tự thấy đạt', "finish('self')")}${action('Thử lại sau', "finish('retry')")}</details>`
        : action('Gợi ý', 'hint(this)')
    }`
    );
  }
  function entry(step) {
    return `<form onsubmit="event.preventDefault();pathways.answer(this.elements.reply.value,${step})"><input aria-label="Viết câu theo mẫu" required name="reply"><button class="primary">Kiểm tra</button></form>`;
  }
  function hint(btn) {
    if (!sessionTask) return;
    sessionTask.help = true;
    const c = cardsBySlot[sessionTask.id];
    btn.textContent = sessionTask.skill === 0 ? c.en : c.en.split(' ')[0] + '…';
  }
  let heard;
  function listen() {
    const task = sessionTask;
    playTrack(task.id, 1, 'kok', () => {
      heard = task;
    });
  }
  function answer(value, step) {
    if (sessionTask?.kind !== 'room') return;
    if (sessionTask.skill === 0 && heard !== sessionTask) {
      document.querySelector('#audio').textContent =
        'Nghe câu trước khi chọn đáp án.';
      return;
    }
    const { skill, id } = sessionTask;
    const c = cardsBySlot[id];
    const ok = typeof value === 'boolean' ? value : norm(value) === norm(c.en);
    const event = log(ok ? 'pass' : 'fail');
    modal(
      ok ? 'Khớp mẫu' : 'Cùng xem lại',
      `<p>${c.en}</p><p>${c.vi}</p>
      <small>${event.seconds} giây · ${event.help ? 'Có gợi ý hoặc luyện lại' : 'Tự thử'}</small>
      <p>${step < Math.ceil(data().minutes / 3) ? action('Câu tiếp', 'room(' + skill + ',' + (step + 1) + ')') : ''}
      ${button('Dừng tại đây', 'box.close()')}</p>`
    );
  }
  function visit() {
    if (!data().visits.includes(day())) data().visits.push(day());
    save();
  }
  function explore(p) {
    return `<section><h2>Khám phá</h2><p>Chọn một truyện. Mỗi tập có một câu đố và điểm dừng riêng.</p>
      ${p.visits.includes(day()) ? '<p>Đã ghi nhận hôm nay bạn tự chọn quay lại.</p>' : action('Tôi tự quay lại hôm nay', 'visit()')}
      <p>Chỉ chọn nếu bạn tự mở lại để học, không theo lời nhắc.</p>
      ${action('Có chú thích', "set('hard',false)", p.hard ? 'light' : 'active')}
      ${action('Ẩn chú thích', "set('hard',true)", p.hard ? 'active' : 'light')}</section>
      <div class="path-grid">${library
        .map((book, i) => {
          const first = history('story', i * 2)[0];
          const reviewDue = (dueCafe() && i === 0) || due().includes(book.slot);
          return `<section><em>${reviewDue ? 'ĐẾN HẠN ÔN' : 'TRUYỆN HAI TẬP'}</em><h3>${book.title}</h3>
          ${book.parts.map((part, j) => action('Tập ' + (j + 1) + ' · ' + part[0], 'story(' + i + ',' + j + ')')).join('')}
          ${first && attemptDay(first.at) <= day(-7) ? action('Nhớ sau 7 ngày', 'probe(' + i + ',false)') : ''}
          ${first && attemptDay(first.at) <= day(-30) ? action('Vận dụng sau 30 ngày', 'probe(' + i + ',true)') : ''}
          </section>`;
        })
        .join('')}</div>`;
  }
  function story(i, j) {
    const book = library[i];
    const [title, line, question, choices, correct] = book.parts[j];
    begin('story', i * 2 + j, 2);
    sessionTask.help ||= !data().hard || history('story', i * 2 + j).length > 0;
    modal(
      title,
      `<p class="bubble">${line}</p>${data().hard ? '' : '<p>' + book.phrase + '</p>'}
      <p>${question}</p>${choices.map((choice, n) => action(choice, 'resolve(' + (correct === n) + ',' + i + ')', 'choice')).join('')}`
    );
  }
  function resolve(ok, i) {
    if (!sessionTask) return;
    const event = log(ok ? 'pass' : 'fail');
    modal(
      ok ? 'Đúng rồi!' : 'Cùng đọc lại',
      `<p>${library[i].phrase}</p>
      ${action(data().saved.includes(i) ? 'Bỏ lưu' : 'Lưu cụm từ', 'bookmark(' + i + ',this)')}
      ${event.kind === 'story' && event.id % 2 === 0 ? action('Tập 2', 'story(' + i + ',1)') : ''}
      ${button('Dừng tại đây', 'box.close()')}`
    );
  }
  function bookmark(i, btn) {
    const p = data();
    set(
      'saved',
      p.saved.includes(i) ? p.saved.filter((x) => x !== i) : [...p.saved, i]
    );
    btn.textContent = p.saved.includes(i) ? 'Bỏ lưu' : 'Lưu cụm từ';
  }
  function probe(i, transfer) {
    const book = library[i];
    const kind = transfer ? 'transfer' : 'recall';
    begin(kind, i, transfer ? 3 : 2);
    sessionTask.help ||= history(kind, i).length > 0;
    const [cue, task, choices, key] = book[kind];
    modal(
      sessionTask.help ? 'Luyện lại' : transfer ? 'Vận dụng' : 'Thử trí nhớ',
      `<p>${cue}</p>` +
        (transfer
          ? `<textarea aria-label="Câu trả lời"></textarea><details><summary>Đối chiếu</summary><p>${task}</p>
      ${action('Tự thấy đạt', "finish('self')")}${action('Cần luyện', "finish('retry')")}</details>`
          : '<p>' +
            task +
            '</p>' +
            choices
              .map((x, n) =>
                action(x, 'resolve(' + (key === n) + ',' + i + ')')
              )
              .join(''))
    );
  }
  function profile(p) {
    const result = report(p.events, day(-6), day());
    const first = history('cafe', 0)[0],
      later = history('cafe', 2)[0];
    const label = (e) =>
      !e
        ? 'Chưa đo'
        : e.help
          ? 'Luyện lại'
          : e.result === 'pass'
            ? 'Đủ ý'
            : 'Cần đối chiếu';
    return `<section><h2>Bảy ngày gần nhất</h2><p>${result.profiles} hồ sơ hoạt động trên trình duyệt này · Chỉ tính bài thử mở rộng.</p>
    ${result.counts.map((r, i) => `<p><b>${rooms[i]}</b> · ${r.total} lượt · ${r.pass} tự đạt · ${r.self} tự đánh giá đạt · ${r.newGoals} mục tiêu đạt lần đầu</p>`).join('')}
    ${action('Đối chiếu ngày 30, 60, 90', 'timeline()')}
    ${action('Tiến độ và sao lưu', 'legacy(3)')}</section>
    <section><h2>Gọi món</h2><p>Đầu kỳ · ${label(first)}<br>Ngày 7 trở đi · ${label(later)}<br>Vận dụng · ${label(history('cafe', 3)[0])}</p></section>
    <section><h2>Thói quen khám phá</h2>
    <p>${new Set(p.visits).size} ngày tự báo quay lại.</p>
    ${library
      .map(
        (
          book,
          i
        ) => `<p><b>${book.title}</b> · Nhớ sau 7 ngày · ${history('recall', i)[0]?.result === 'fail' ? 'Chưa đạt' : label(history('recall', i)[0])}
    · Vận dụng sau 30 ngày · ${{ self: 'Tự thấy đạt', retry: 'Cần luyện' }[history('transfer', i)[0]?.result] ?? 'Chưa đo'}</p>`
      )
      .join('')}</section>
    <section><h2>Cụm từ đã lưu</h2>${p.saved.map((i) => action(library[i].phrase, 'story(' + i + ',0)')).join('') || 'Chọn Lưu cụm từ ở cuối một tập truyện.'}</section>`;
  }
  function timeline() {
    openMachine();
  }
  function renderPreview(n) {
    document.querySelector('#lab-nav').innerHTML =
      '<small>BẢN THỬ · Hồ sơ riêng</small><div>' +
      tabs
        .map((t, i) => action(t, 'go(' + i + ')', n === 5 + i ? 'active' : ''))
        .join('') +
      '</div>';
    document.querySelector('nav').hidden = n >= 5;
    if (n < 5) return false;
    main.innerHTML =
      '<div class="pathways">' +
      [home, mapView, training, explore, profile][n - 5](data()) +
      '</div>';
    return true;
  }
  return {
    render: renderPreview,
    visit,
    listen,
    valid,
    go,
    legacy,
    set,
    room,
    order,
    stage,
    story,
    finish,
    answer,
    hint,
    probe,
    bookmark,
    resolve,
    timeline,
    gradeOrder,
    drinkMatch,
    report,
    recommend
  };
})();
