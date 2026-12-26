// All prompts ask for the same two intentions, with a written cue and no timer.
const milestones = [1, 7, 30, 60, 90];
const memoryPrompts = [
  "Good morning! What's your name?",
  "Good afternoon! What's your name?",
  "Good evening! What's your name?",
  "Hi there! What's your name?",
  "Nice to meet you! What's your name?",
  "Welcome! What's your name?",
  "Hey! What's your name?",
  "Hi again! What's your name?",
  "Good to see you! What's your name?",
  "Hello there! What's your name?"
];
const resultNames = {
  correct: 'Đủ hai ý',
  incorrect: 'Chưa đủ ý',
  ungraded: 'Chưa đánh giá'
};
const memorySources = {
  rules: 'Chấm theo mẫu',
  self: 'Tự đánh giá',
  listener: 'Người nghe xác nhận',
  none: 'Chưa đánh giá'
};
const memoryURLs = [];
let memoryDraft;
function releaseMemories() {
  memoryDraft = undefined;
  displayedMemories = [];
  for (const url of memoryURLs.splice(0)) URL.revokeObjectURL(url);
  box.classList?.remove('machine-wide');
  // A closed dialog must not keep private text or playable audio in the DOM.
  if (box.querySelector?.('.machine-private')) box.replaceChildren();
}

function memoryDay(start, date) {
  return Math.max(
    1,
    1 + Math.round((Date.parse(date) - Date.parse(start)) / 86400000)
  );
}

function compareMemories(before, after) {
  if (!before)
    return 'Chưa có mốc ban đầu. Hãy tạo một lượt trước khi xem mẫu.';
  if (!after) {
    if (before.number !== 1 || before.help || !before.fresh)
      return 'Chưa có mốc độc lập ngày 1. Bạn vẫn có thể xem lại bài đã lưu.';
    if (before.result === 'correct' && before.source === 'rules')
      return 'Bạn đã làm được ngay từ lần đầu. Hãy thử lại với đề mới từ ngày 7.';
    return 'Chưa đủ hai mốc. Quay lại từ ngày 7 và thử trước khi mở mẫu.';
  }
  if (
    before.kind !== after.kind ||
    before.goal !== after.goal ||
    before.level !== after.level ||
    before.version !== after.version ||
    before.help !== after.help ||
    before.start !== after.start
  )
    return 'Hai lần thử khác kỹ năng, độ khó hoặc mức hỗ trợ. Hãy chọn hai bài tương đương.';
  if (before.help)
    return 'Cả hai lượt đều có mẫu. Hãy thử tự đáp trước khi xem mẫu.';
  if (before.number !== 1)
    return 'Bạn đang so sánh hai lượt sau ngày 1. Để đánh giá thay đổi từ đầu, cần mốc tự thử ngày 1.';
  if (
    after.number < 7 ||
    before.prompt === after.prompt ||
    !before.fresh ||
    !after.fresh
  )
    return 'Đây là lượt luyện lại. Cần hai đề chưa gặp ở hai mốc khác nhau để đánh giá thay đổi.';
  if (before.result === 'ungraded' || after.result === 'ungraded')
    return 'Chưa đủ đánh giá. Hãy đối chiếu xem bạn đã nói tên và hỏi tên người kia chưa.';
  if (
    before.source !== after.source ||
    after.source === 'self' ||
    after.source === 'none'
  )
    return 'Đây là nhận xét để tự đối chiếu. Nhờ người nghe đánh giá cả hai bản thu theo cùng tiêu chí.';
  if (before.result === 'correct')
    return after.result === 'correct'
      ? 'Bạn đã làm được từ ngày đầu. Thử hỏi thêm về công việc của người kia.'
      : 'Bạn đã từng làm được cả hai ý. Hãy thử lại chậm hơn và nhớ hỏi tên người kia.';
  if (after.result !== 'correct' && after.parts?.introduce === 'correct')
    return 'Bạn đã viết được tên mình. Thử thêm một câu hỏi tên người kia.';
  if (after.result !== 'correct')
    return 'Hãy luyện hai bước riêng, giới thiệu tên mình rồi hỏi tên người kia.';
  if (before.parts?.introduce === 'correct' && before.parts.ask === 'incorrect')
    return 'Ở lượt đầu bạn chỉ giới thiệu mình. Lần này bạn đã hỏi thêm tên người kia. Thử hỏi thêm về công việc của họ.';
  return 'Ở lượt đầu bạn chưa đủ hai ý. Lần này bạn đã tự giới thiệu và hỏi tên trên đề mới. Thử tiếp với một đồng nghiệp khác.';
}

function memoryTabs(kind) {
  return ['write', 'voice']
    .map((k) =>
      button(
        k === 'write' ? 'Bài viết' : 'Bản thu',
        "openMachine('" + k + "')",
        k === kind ? 'active' : 'light'
      )
    )
    .join(' ');
}

function memoryCard(entry, index) {
  if (!entry)
    return index === 0
      ? '<section><h3>Ngày 1</h3><p>Lưu lần đầu để bắt đầu.</p></section>'
      : '<section><h3>Ngày 7</h3><p>Chưa có bài để đối chiếu.</p></section>';
  const title =
    'Ngày ' + entry.number + ' · ' + entry.date.split('-').reverse().join('/');
  let content = `<p class="memory-text" id="entry-${index}" lang="en"></p>`;
  if (entry.kind === 'voice') {
    content = `<audio id="entry-${index}" controls preload="none"></audio>`;
  }
  return `<section><h3>${title}</h3><small>${entry.help ? 'Có mẫu' : 'Không mở mẫu'} · ${entry.fresh ? 'Đề mới' : 'Đã gặp'}</small>
    <p lang="en">${memoryPrompts[entry.prompt]}</p>
    ${content}
    <p>${memorySources[entry.source]} · ${resultNames[entry.result]}</p>
    ${
      entry.parts
        ? '<small>' +
          ['introduce', 'ask']
            .map(
              (part) =>
                (part === 'ask' ? 'Hỏi tên' : 'Nói tên') +
                ' · ' +
                {
                  correct: 'Đạt',
                  incorrect: 'Cần luyện',
                  ungraded: 'Chưa chấm'
                }[entry.parts[part]]
            )
            .join('<br>') +
          '</small><br>'
        : ''
    }
    ${button('Xóa bài này', 'deleteMemory(' + index + ')')}</section>`;
}

let displayedMemories = [];
function selectMemoryPair(kind) {
  const before = document.querySelector('#memory-before').value;
  const after = document.querySelector('#memory-after').value;
  return openMachine(
    kind,
    decodeURIComponent(after),
    decodeURIComponent(before)
  );
}

async function openMachine(kind = 'write', selected, baseline) {
  modal('Time Machine', '<p>Đang đọc các mốc đã lưu…</p>');
  const token = session;
  let rows;
  try {
    rows = (await progress.memories())
      .filter((x) => x.kind === kind)
      .sort((a, b) => a.at - b.at);
  } catch {
    if (token === session)
      box.innerHTML =
        '<p>Cần bật IndexedDB để lưu bài riêng trên trình duyệt này.</p>' +
        button('Đóng', 'box.close()');
    return;
  }
  if (session !== token) return;
  const start = rows[0]?.start ?? day();
  const number = memoryDay(start, day());
  const next = milestones.find((n) => n > number);
  const current = rows.find((row) => row.id === selected) ?? rows.at(-1);
  const earlier = rows.slice(0, rows.indexOf(current));
  const initial =
    earlier.find((row) => row.id === baseline) ??
    earlier.find(
      (row) =>
        row.number === 1 &&
        row.fresh &&
        row.help === current.help &&
        row.goal === current.goal &&
        row.level === current.level &&
        row.version === current.version &&
        row.start === current.start
    ) ??
    earlier[0];
  const pair = initial ? [initial, current] : [current];
  const options = (list, chosen) =>
    list
      .map((row, i) => {
        const time = new Date(row.at).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit'
        });
        return `<option value="${encodeURIComponent(row.id)}" ${row === chosen ? 'selected' : ''}>Ngày ${row.number} · ${time} · Lượt ${i + 1} · ${row.help ? 'Có mẫu' : 'Tự thử'}${row.fresh ? '' : ' · Đã gặp'}</option>`;
      })
      .join('');
  const selectors =
    rows.length < 2
      ? ''
      : `
    <div class="memory-grid">
      <label>Lượt trước<select id="memory-before" onchange="selectMemoryPair('${kind}')" ${initial ? '' : 'disabled'}>
        ${initial ? options(earlier, initial) : '<option value="">Đây là lượt đầu tiên</option>'}
      </select></label>
      <label>Lượt sau<select id="memory-after" onchange="selectMemoryPair('${kind}')">
        ${options(rows, current)}
      </select></label>
    </div>`;
  modal(
    'Time Machine',
    `<div class="machine-private">
    <div>${memoryTabs(kind)}</div>
    <p>Giới thiệu mình và hỏi tên người kia · ${kind === 'write' ? 'Đọc và viết' : 'Đọc và nói'}</p>
    <div class="memory-track">${milestones.map((n) => `<span class="${n <= number ? 'reached' : ''}">Ngày ${n}</span>`).join('')}</div>
    ${button('Tạo lượt ngày ' + number, "newMemory('" + kind + "','" + start + "')", 'primary')}
    <p><small>${next ? 'Mốc tiếp theo · ngày ' + next + '. ' : ''}Chỉ lưu trên trình duyệt này. Tệp sao lưu tiến độ không chứa các bài riêng.</small></p>
    ${selectors}
    <div class="memory-grid">${memoryCard(pair[0], 0)}${pair[1] || !current ? memoryCard(pair[1], 1) : ''}</div>
    <p role="status" id="memory-status">${compareMemories(...pair)}</p></div>`
  );
  displayedMemories = pair;
  box.classList.add('machine-wide');
  pair.forEach((entry, i) => {
    if (!entry) return;
    const target = document.querySelector('#entry-' + i);
    if (entry.kind === 'write') target.textContent = entry.content;
    else {
      const url = URL.createObjectURL(entry.content);
      memoryURLs.push(url);
      target.src = url;
    }
  });
}

async function deleteMemory(index) {
  const row = displayedMemories[index];
  if (!row || !confirm('Xóa vĩnh viễn bài này khỏi trình duyệt?')) return;
  const token = session;
  try {
    await progress.memories('delete', row.id);
    if (session === token) await openMachine(row.kind);
  } catch {
    if (session === token)
      document.querySelector('#memory-status').textContent =
        'Không xóa được. Hãy thử lại.';
  }
}

function newMemory(kind, start) {
  const date = day();
  const number = memoryDay(start, date);
  const prompt =
    milestones.findLastIndex((n) => n <= number) +
    (kind === 'voice' ? milestones.length : 0);
  const fresh = expose('memory.' + prompt);
  const write = kind === 'write';
  modal(
    write ? 'Viết lời giới thiệu' : 'Thu lời giới thiệu',
    `<div class="machine-private">
    <em>NGÀY ${number} · ${fresh ? 'ĐỀ MỚI' : 'LUYỆN LẠI'}</em>
    <p>Để cả hai biết tên nhau, hãy trả lời người này bằng tiếng Anh. Bạn có thể dùng tên giả.</p>
    <p class="bubble" lang="en">${memoryPrompts[prompt]}</p>
    ${button('Xem câu mẫu', 'showMemoryHelp(this)')}
    ${
      write
        ? `<label>Tên bạn chọn<input id="memory-name" value="Linh" autocomplete="off" maxlength="50"></label>
      <label>Lời đáp<textarea id="memory-response" maxlength="240" rows="3" autocomplete="off"></textarea></label>`
        : `<div>${button('● Thu âm', 'recordMemory(this)')}
       ${button('Chuyển sang viết', "openMachine('write')")}</div>
       <audio controls hidden id="preview"></audio><small>Tối đa 12 giây. Hãy nghe lại trước khi lưu.</small>
       <p id="audio" role="status"></p>
       <label>Người nghe hiểu tên và nghe rõ câu hỏi tên chưa?
       <select id="memory-rating">
       <option value="none:ungraded">Chưa đánh giá</option>
       <option value="self:correct">Tôi tự đánh giá · Đủ hai ý</option>
       <option value="self:incorrect">Tôi tự đánh giá · Chưa đủ ý</option>
       <option value="listener:correct">Người nghe tại chỗ xác nhận · Đủ hai ý</option>
       <option value="listener:incorrect">Người nghe tại chỗ xác nhận · Chưa đủ ý</option>
       </select></label>
       <small>Chỉ chọn xác nhận khi có người khác thực sự nghe và nhận xét trực tiếp. Daylish không tự chấm giọng nói.</small>`
    }
    <p><small>Chỉ bấm lưu nếu bạn đồng ý giữ ${write ? 'lời đáp' : 'bản thu'} trên thiết bị này. Người dùng chung trình duyệt có thể xem lại.</small></p>
    ${button(write ? 'Lưu bài viết' : 'Lưu bản thu', 'saveMemory(this)', 'primary')}
    ${button('Hủy', "openMachine('" + kind + "')")}
    <p id="memory-status" role="status"></p></div>`
  );
  memoryDraft = {
    kind,
    start,
    date,
    number,
    prompt,
    fresh,
    help: false,
    goal: meetLesson.goal,
    level: 'direct',
    version: 1
  };
}

function showMemoryHelp(btn) {
  memoryDraft.help = true;
  btn.textContent = "I'm Linh. What's your name?";
  btn.disabled = true;
}

function recordMemory(btn) {
  const draft = memoryDraft;
  if (recorder?.state !== 'recording') {
    draft.content = null;
    document.querySelector('#memory-rating').selectedIndex = 0;
  }
  return record(btn, (blob) => {
    draft.content = blob;
  });
}

async function saveMemory(btn) {
  const draft = memoryDraft;
  const status = document.querySelector('#memory-status');
  if (!draft || btn.disabled) return;
  if (draft.kind === 'write') {
    const content = document.querySelector('#memory-response').value.trim();
    const alias = document.querySelector('#memory-name').value;
    const grade = assessIntroduction(
      { required: ['introduce', 'ask'] },
      alias,
      content
    );
    if (!grade) {
      status.textContent = 'Điền tên và lời đáp trước khi lưu.';
      return;
    }
    Object.assign(draft, {
      content,
      parts: grade.parts,
      result: grade.result,
      source: grade.result === 'ungraded' ? 'none' : 'rules'
    });
  } else {
    if (!draft.content?.size || recorder?.state === 'recording') {
      status.textContent = 'Hãy thu âm và dừng thu trước khi lưu.';
      return;
    }
    const [source, result] = document
      .querySelector('#memory-rating')
      .value.split(':');
    Object.assign(draft, { source, result });
  }
  btn.disabled = true;
  const token = session;
  try {
    const at = Date.now();
    const id =
      crypto.randomUUID?.() ??
      Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    await progress.memories('add', { ...draft, at, id });
    if (token === session) await openMachine(draft.kind);
  } catch {
    btn.disabled = false;
    status.textContent = 'Không lưu được. Kiểm tra dung lượng và thử lại.';
  }
}
